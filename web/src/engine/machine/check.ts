// Checking a program by facts after it stops. A task lists cases: inputs for
// IN, cells preset before the run (the data a program works on) and a
// predicate over the facts of that run. Generated cases come from the seed
// of the attempt, so a program that hard-codes the answers of the fixed
// cases fails the generated ones. Any program that ends in the right state
// passes: the check never looks at the program text.

import { bi, type Bi } from '../../core/i18n';
import { evaluateCheck } from '../../core/check';
import { assemble, type AsmError } from './asm';
import { createState, run, type HaltReason } from './core';
import { machineFacts } from './facts';
import { profileById } from './profiles';
import { rngFor, type Rng } from './seed';

export interface MachineCase {
  input?: number[];
  /** Cells set before the run, on top of the program: { 20: 7 }. */
  mem?: Record<number, number>;
  /** A predicate over the facts after the run (core/predicate.ts). */
  expect: string;
  /** What the case is about, shown when it fails. */
  label?: Bi;
}

export interface MachineTask {
  id: string;
  profile: string;
  cases: MachineCase[];
  /** Generated cases from the attempt's seed. */
  gen?: (rng: Rng, k: number) => MachineCase;
  genCount?: number;
  /** The step limit of one run; reaching it fails the case. */
  limit: number;
  /** The program must stop by its halt instruction (default true). */
  mustHalt?: boolean;
}

export interface CaseReport {
  pass: boolean;
  steps: number;
  reason: HaltReason;
  input?: number[];
  mem?: Record<number, number>;
  label?: Bi;
  why?: Bi;
}

export interface TaskReport {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
  errors: AsmError[];
  cases: CaseReport[];
}

export function casesOf(task: MachineTask, seed: string): MachineCase[] {
  const out = [...task.cases];
  if (task.gen) for (let k = 0; k < (task.genCount ?? 5); k++) out.push(task.gen(rngFor(seed, `${task.id}/${k}`), k));
  return out;
}

/** Checks a program given as assembly text or as cell values. */
export function checkProgram(task: MachineTask, program: string | number[], seed = 'seed'): TaskReport {
  const p = profileById(task.profile);
  let cells: number[];
  let errors: AsmError[] = [];
  if (typeof program === 'string') {
    const r = assemble(p, program);
    cells = r.cells;
    errors = r.errors;
  } else cells = program;
  const cases = casesOf(task, seed);
  if (errors.length) return { id: task.id, pass: false, passed: 0, total: cases.length, errors, cases: [] };
  const reports = cases.map((cs): CaseReport => {
    const mem = [...cells];
    for (const [k, v] of Object.entries(cs.mem ?? {})) mem[+k] = v;
    const s = createState(p, mem, cs.input ?? []);
    run(s, task.limit);
    const base = { steps: s.steps, reason: s.halted, input: cs.input, mem: cs.mem, label: cs.label };
    if ((task.mustHalt ?? true) && s.halted !== 'halt') {
      const why =
        s.halted === 'limit'
          ? bi(`Программа выполнила предельное число команд (${task.limit}) и не остановилась: похоже, она зациклилась.`, `The program did not stop within ${task.limit} instructions: it seems to loop forever.`)
          : s.halted === 'illegal'
            ? bi('Машина встретила число, которое не является командой, и остановилась: программа ушла в ячейки с данными.', 'The machine met a number that is not an instruction and stopped: the program ran into the data cells.')
            : bi('Программа попросила число на входе, а входные числа закончились.', 'The program asked for an input number, but the input ran out.');
      return { ...base, pass: false, why };
    }
    const ok = evaluateCheck({ when: cs.expect }, machineFacts('check', s)).pass;
    return { ...base, pass: ok, ...(ok ? {} : { why: bi('Программа остановилась, но результат не тот, что нужен.', 'The program stopped, but the result is not the one required.') }) };
  });
  const passed = reports.filter((r) => r.pass).length;
  return { id: task.id, pass: passed === reports.length, passed, total: reports.length, errors, cases: reports };
}
