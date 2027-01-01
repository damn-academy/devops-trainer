// Checking a machine by tapes. A task lists test tapes, fixed and generated
// from the attempt's seed, each with what must hold after the machine stops:
// accepted or rejected, the tape without blank margins, the head position,
// and the step limit. The check runs the same core without animation (the
// fast runner for one tape), so any table that passes every tape counts.
// In the busy beaver mode the check compares the number of steps.

import { bi, type Bi } from '../../core/i18n';
import { finalStates, tapeText, TM, type Outcome, type TMSpec } from './core';
import { runFast } from './fast';
import { parseSpec, type FormatError } from './format';
import { rngFor, type Rng } from '../machine/seed';

export interface TmCase {
  input: string;
  accept?: boolean;
  /** The tape after the halt without blank margins. */
  tape?: string;
  /** Head position relative to the first cell of the input (0). */
  head?: number;
  /** The machine must halt normally (in a final state), not get stuck. */
  halt?: boolean;
}

export interface TmTask {
  id: string;
  mode: 'tm' | 'dfa';
  tapes?: number;
  cases: TmCase[];
  gen?: (rng: Rng, k: number) => TmCase;
  genCount?: number;
  /** Step limit per tape. */
  limit: number;
  /** Busy beaver: the machine has at most `states` states (besides the halt) and halts after exactly `steps` steps on a blank tape. */
  beaver?: { states: number; steps: number; symbols?: number };
}

export interface TmCaseReport {
  input: string;
  pass: boolean;
  outcome: Outcome;
  steps: number;
  tape: string;
  head: number;
  why?: Bi;
  /** For an automaton: where it got stuck (no rule for this state and symbol) or where it ended. */
  dfa?: { state: string; stuck?: string };
}

export interface TmReport {
  id: string;
  pass: boolean;
  passed: number;
  total: number;
  errors: FormatError[];
  cases: TmCaseReport[];
}

export function tmCases(task: TmTask, seed: string): TmCase[] {
  const out = [...task.cases];
  if (task.gen) for (let k = 0; k < (task.genCount ?? 8); k++) out.push(task.gen(rngFor(seed, `${task.id}/${k}`), k));
  return out;
}

/** Walks an automaton over the input: the state it ended in, or the state and symbol it had no rule for. */
export function dfaTrace(spec: TMSpec, input: string): { state: string; stuck?: string } {
  let q = spec.start;
  for (const ch of input) {
    const rule = spec.table[q]?.[ch];
    if (!rule) return { state: q, stuck: ch };
    q = rule.next;
  }
  return { state: q };
}

function runCase(spec: TMSpec, input: string, limit: number): { outcome: Outcome; steps: number; tape: string; head: number } {
  if (spec.tapes === 1) {
    const r = runFast(spec, limit, { input });
    return { outcome: r.outcome, steps: r.steps, tape: tapeText(r.tape, spec.blank), head: r.head };
  }
  const m = new TM(spec, input);
  const outcome = m.run(limit);
  return { outcome, steps: m.steps, tape: m.tapeString(0), head: m.heads[0] };
}

export function checkMachine(task: TmTask, source: string | TMSpec, seed = 'seed'): TmReport {
  let spec: TMSpec;
  if (typeof source === 'string') {
    const r = parseSpec(source);
    if (!r.ok) return { id: task.id, pass: false, passed: 0, total: 0, errors: r.errors, cases: [] };
    spec = r.spec;
  } else spec = source;
  const errors: FormatError[] = [];
  if (spec.mode !== task.mode) errors.push({ line: 1, msg: task.mode === 'dfa' ? bi('Здесь нужен конечный автомат: добавьте строку «mode: dfa».', 'This task needs a finite automaton: add the line “mode: dfa”.') : bi('Здесь нужна машина Тьюринга, а не автомат: уберите строку «mode: dfa».', 'This task needs a Turing machine, not an automaton: remove the line “mode: dfa”.') });
  if ((task.tapes ?? 1) !== spec.tapes) errors.push({ line: 1, msg: bi(`Здесь нужна машина с ${task.tapes ?? 1} лентой.`, `This task needs a machine with ${task.tapes ?? 1} tape(s).`) });
  if (errors.length) return { id: task.id, pass: false, passed: 0, total: 0, errors, cases: [] };

  if (task.beaver) {
    const live = spec.states.filter((q) => !finalStates(spec).includes(q));
    const r = runFast({ ...spec, input: '' }, task.beaver.steps + 1);
    const rep: TmCaseReport = { input: '', pass: false, outcome: r.outcome, steps: r.steps, tape: tapeText(r.tape, spec.blank), head: r.head };
    if (live.length > task.beaver.states) rep.why = bi(`Рабочих состояний у машины ${live.length}, а можно не больше ${task.beaver.states}.`, `The machine has ${live.length} working states, but at most ${task.beaver.states} are allowed.`);
    else if (r.outcome === 'limit') rep.why = bi(`Машина сделала больше ${task.beaver.steps} шагов и не остановилась.`, `The machine did not halt within ${task.beaver.steps} steps.`);
    else if (r.steps !== task.beaver.steps) rep.why = bi(`Число шагов до остановки равно ${r.steps}, а нужно ровно ${task.beaver.steps}.`, `The machine halted after ${r.steps} steps, but exactly ${task.beaver.steps} are needed.`);
    else rep.pass = true;
    return { id: task.id, pass: rep.pass, passed: rep.pass ? 1 : 0, total: 1, errors: [], cases: [rep] };
  }

  const reports = tmCases(task, seed).map((cs): TmCaseReport => {
    const r = runCase(spec, cs.input, task.limit);
    const base = { input: cs.input, ...r };
    if (r.outcome === 'limit') return { ...base, pass: false, why: bi(`Машина сделала предельное число шагов (${task.limit}) и не остановилась.`, `The machine did not halt within ${task.limit} steps.`) };
    if (cs.accept !== undefined && (r.outcome === 'accept') !== cs.accept && spec.mode === 'dfa') return { ...base, pass: false, dfa: dfaTrace(spec, cs.input), why: cs.accept ? bi('Эту строку нужно принять, а автомат её отверг.', 'This string must be accepted, but the automaton rejected it.') : bi('Эту строку нужно отвергнуть, а автомат её принял.', 'This string must be rejected, but the automaton accepted it.') };
    if (cs.accept !== undefined && (r.outcome === 'accept') !== cs.accept) return { ...base, pass: false, why: cs.accept ? bi('Эту строку нужно принять, а машина её отвергла.', 'This string must be accepted, but the machine rejected it.') : bi('Эту строку нужно отвергнуть, а машина её приняла.', 'This string must be rejected, but the machine accepted it.') };
    if (cs.halt && r.outcome !== 'halt') return { ...base, pass: false, why: bi('Машина остановилась, не дойдя до конечного состояния: для того, что она прочитала, в таблице нет правила.', 'The machine stopped before reaching a final state: the table has no rule for what it read.') };
    if (cs.tape !== undefined && r.tape !== cs.tape) return { ...base, pass: false, why: bi(`После остановки на ленте «${r.tape}», а должно быть «${cs.tape}».`, `After the halt the tape holds “${r.tape}”, but it must hold “${cs.tape}”.`) };
    if (cs.head !== undefined && r.head !== cs.head) return { ...base, pass: false, why: bi(`Головка остановилась в клетке ${r.head}, а должна в клетке ${cs.head}.`, `The head stopped in cell ${r.head}, but it must stop in cell ${cs.head}.`) };
    return { ...base, pass: true };
  });
  const passed = reports.filter((r) => r.pass).length;
  return { id: task.id, pass: passed === reports.length && reports.length > 0, passed, total: reports.length, errors: [], cases: reports };
}
