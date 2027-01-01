// Checking a program by facts: every case builds a fresh machine, loads the
// program, puts the case's hidden inputs in (UART text, keys, registers,
// memory, the stepper's starting angle, GPIO inputs), runs it within the
// step limit and judges the facts of the end state with a predicate.
// Generated cases come from the seed of the attempt, so a program that
// hard-codes the answers of the fixed cases fails the generated ones. Any
// program that ends in the right state passes: the check never reads the
// program text.

import type { Bi } from '../../core/i18n';
import { evaluateCheck } from '../../core/check';
import { makeRng, hash32, type Rng } from '../code/rng';
import { assemble, loadProgram, type AsmError } from './asm';
import { ElfError, loadElf } from './elf';
import { explainHalt } from './explain';
import { regNumber } from './isa';
import { Machine, type MachineConfig } from './machine';
import { rvlabFacts, type MemWindow } from './facts';

export interface RvlabCase {
  label?: Bi;
  /** Text the UART receives; with `at`, at that model time. */
  uart?: string | { text: string; at: number }[];
  /** Keys pressed before the run, or at model times. */
  keys?: string | { key: number | string; at: number }[];
  /** Registers of hart 0 set before the run: { a0: 5 }. */
  regs?: Record<string, number>;
  /** Memory set before the run, by symbol or address: { input: [3, 1, 2] } writes words. */
  mem?: Record<string, number[] | string>;
  /** The stepper's starting position in half-steps (0 is the zero mark). */
  stepperPos?: number;
  /** GPIO input pins driven from outside (bit mask). */
  gpioInputs?: number;
  /** A predicate over the facts after the run (core/predicate.ts). */
  expect: string;
}

export interface RvlabTask {
  id: string;
  cases: RvlabCase[];
  gen?: (rng: Rng, k: number) => RvlabCase;
  genCount?: number;
  /** The step limit of one case; reaching it fails the case. */
  limit: number;
  config?: MachineConfig;
  /** The program must stop by itself: exit or ebreak (default true). */
  mustHalt?: boolean;
  /** Memory windows the facts show under rvlab.mem, by symbol or address. */
  watch?: Record<string, Omit<MemWindow, 'addr'> & { at: string | number }>;
}

export interface CaseReport {
  pass: boolean;
  steps: number;
  reason: string;
  label?: Bi;
  why?: Bi;
  facts?: Record<string, unknown>;
}

export interface TaskReport {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
  errors: AsmError[];
  cases: CaseReport[];
}

export function casesOf(task: RvlabTask, seed: string): RvlabCase[] {
  const out = [...task.cases];
  if (task.gen) for (let k = 0; k < (task.genCount ?? 5); k++) out.push(task.gen(makeRng(hash32(`${seed}/${task.id}/${k}`)), k));
  return out;
}

/** Runs one case and returns the machine after the run. */
export function runCase(task: RvlabTask, program: string | Uint8Array, cs: RvlabCase): { m: Machine; symbols: Record<string, number>; errors: AsmError[] } {
  const m = new Machine({ ...task.config });
  let symbols: Record<string, number> = {};
  if (typeof program === 'string') {
    const r = assemble(program);
    if (!r.ok) return { m, symbols: r.symbols, errors: r.errors };
    loadProgram(m, r);
    symbols = r.symbols;
  } else {
    try {
      symbols = loadElf(m, program).symbols;
    } catch (e) {
      if (e instanceof ElfError) return { m, symbols, errors: [{ line: 0, msg: e.text }] };
      throw e;
    }
  }
  const addr = (k: string | number): number => {
    if (typeof k === 'number') return k;
    if (k in symbols) return symbols[k];
    if (/^(0x[0-9a-f]+|\d+)$/i.test(k)) return Number(k);
    throw new Error(`rvlab check: unknown symbol ${k}`);
  };
  for (const [k, v] of Object.entries(cs.regs ?? {})) m.harts[0].x[regNumber(k)] = v | 0;
  for (const [k, v] of Object.entries(cs.mem ?? {})) {
    const a = addr(k);
    const bytes = typeof v === 'string' ? new TextEncoder().encode(v + '\0') : new Uint8Array(new Int32Array(v).buffer);
    m.loadBytes(a, bytes);
  }
  if (typeof cs.uart === 'string') m.uart.input(m, cs.uart);
  else for (const u of cs.uart ?? []) m.uart.input(m, u.text, u.at);
  if (typeof cs.keys === 'string') m.kbd.press(m, cs.keys);
  else for (const k of cs.keys ?? []) m.kbd.press(m, typeof k.key === 'string' ? k.key : [k.key], k.at);
  if (cs.stepperPos !== undefined) m.gpio.stepper.pos = cs.stepperPos;
  if (cs.gpioInputs !== undefined) m.gpio.inputs = cs.gpioInputs;
  m.run(task.limit);
  return { m, symbols, errors: [] };
}

/** Checks a program given as assembly text or as an ELF file. */
export function checkProgram(task: RvlabTask, program: string | Uint8Array, seed = 'seed'): TaskReport {
  const cases = casesOf(task, seed);
  const reports: CaseReport[] = [];
  for (const cs of cases) {
    const { m, symbols, errors } = runCase(task, program, cs);
    if (errors.length) return { id: task.id, pass: false, passed: 0, total: cases.length, errors, cases: [] };
    const watch: Record<string, MemWindow> = {};
    for (const [k, w] of Object.entries(task.watch ?? {})) watch[k] = { ...w, addr: typeof w.at === 'number' ? w.at : symbols[w.at] };
    const facts = rvlabFacts('check', m, watch);
    const base = { steps: m.harts.reduce((n, h) => n + h.steps, 0), reason: m.halted?.reason ?? 'limit', label: cs.label };
    const stopped = m.halted && (m.halted.reason === 'exit' || m.halted.reason === 'ebreak');
    if ((task.mustHalt ?? true) && !stopped) {
      const why = !m.halted
        ? { ru: `Программа выполнила предельное число команд (${task.limit}) и не остановилась: похоже, она зациклилась или ждёт того, что не придёт.`, en: `The program did not stop within ${task.limit} instructions: it seems to loop forever or to wait for something that never comes.` }
        : explainHalt(m.halted, m.peek(m.halted.pc ?? 0));
      reports.push({ ...base, pass: false, why, facts: facts.rvlab as Record<string, unknown> });
      continue;
    }
    const ok = evaluateCheck({ when: cs.expect }, facts).pass;
    reports.push({
      ...base,
      pass: ok,
      facts: facts.rvlab as Record<string, unknown>,
      ...(ok ? {} : { why: { ru: 'Программа остановилась, но конечное состояние машины не то, что требует задание.', en: 'The program stopped, but the final state of the machine is not the one the task requires.' } }),
    });
  }
  const passed = reports.filter((r) => r.pass).length;
  return { id: task.id, pass: passed === reports.length, passed, total: reports.length, errors: [], cases: reports };
}
