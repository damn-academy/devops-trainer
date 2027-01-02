// Specifications of chips and the check of a learner's chip against one.
// A spec names the ports, gives the behaviour as a model (the same pure
// function a verified chip runs as), and lists tests: every input
// combination up to 16 input bits, fixed vectors, seeded random vectors
// that always include edge values, and clock sequences for sequential
// chips. The check looks only at behaviour, so any correct circuit passes;
// the first mismatch is reported as a full sentence in both languages.

import type { Bi } from '../../core/i18n';
import { makeRng, hash32, type Rng } from '../code/rng';
import { countParts, countTransistors, criticalPath } from './analysis';
import { portWidth, type ChipModel, type Library } from './chip';
import { CycleSim } from './cycle';
import { EventSim } from './event';
import { SwitchSim } from './switch';
import { findChip, flatten, type FlattenOptions, type Netlist } from './flatten';
import { partTitle, PRIMS } from './primitives';
import { bi, type Conflict, type Oscillation, type Simulator } from './sim';
import { LogicError, type CircuitFile, type EngineError, type PortDecl, type Val } from './types';
import { maskOf, toBits } from './values';

export type Inputs = Record<string, number>;

export interface SeqStep {
  set?: Inputs;
  /** A clock period after setting the inputs (default true). */
  tick?: boolean;
  /**
   * Inputs changed after the rising edge, while the clock is still high (event mode): a flip-flop keeps
   * what it took on the edge, a latch open on the high clock lets the change through.
   */
  high?: Inputs;
}

export interface TestPlan {
  /** Every combination of inputs (default when the inputs have 16 bits or fewer). */
  exhaustive?: boolean;
  vectors?: Inputs[];
  /** Random vectors from the seed (default 64 when not exhaustive). */
  random?: number;
  /** Edge values of every input: 0, all ones, 1, the top bit, 0101…, 1010… (default true). */
  edges?: boolean;
  sequences?: SeqStep[][];
  /** Random clock sequences (default 4 of 16 steps for a sequential chip without sequences). */
  randomSequences?: { count: number; length: number };
}

export interface Constraints {
  /** Allowed part types: primitive kinds, `chip:<id>` or `chip:*`. */
  palette?: string[];
  maxParts?: number;
  maxDepth?: number;
  maxDelay?: number;
  maxTransistors?: number;
  /** The most inputs of one gate (AND, OR, NAND, NOR, XOR, XNOR): a task of two-input gates, as in a real gate package. */
  maxFanIn?: number;
  /** Fail on any bus conflict during the tests (default true). */
  noBusConflicts?: boolean;
  /** Switch mode: fail when any input combination joins power to ground through conducting transistors (default true). */
  noShorts?: boolean;
  /** Switch mode: fail when an output is joined to no source for some input combination and only keeps its old charge (default true). */
  noFloating?: boolean;
}

export interface SliceDecl {
  /** Bits of one slice (1 or 4). */
  bits: number;
  carryIn: string;
  carryOut: string;
  /** Inputs shared by all slices (an ALU operation code). */
  shared?: string[];
  /** Widths the slice may be replicated to. */
  widths?: number[];
}

export interface ChipSpec extends ChipModel {
  id: string;
  name?: Bi;
  tests?: TestPlan;
  constraints?: Constraints;
  slice?: SliceDecl;
  /** Mode of the check: event (default, allows loops such as latches of gates), cycle, or switch (transistors and relay keys, combinational specs only). */
  mode?: 'event' | 'cycle' | 'switch';
  /** CMOS transistors of a library chip, for the counter. */
  transistors?: number;
  /**
   * The learner's library: a chip that passes this spec is saved under the
   * name `chip` (for example `XOR`) and offered as a part in later tasks,
   * with `label` in the palette. The spec is also known under that name, so
   * the saved chip runs as its model once verified. A slice (`slice`) may
   * list `replicate` widths: the engine then also saves the slice replicated
   * to each width as `<chip>x<width>` (see `replicaId`), so a later task can
   * place the 32-bit chip built from the learner's verified slice.
   */
  library?: { chip: string; label: Bi; replicate?: number[] };
  /**
   * The FPGA check of module 9 (fpga.ts): after the circuit passes, it is
   * mapped onto tables of `k` inputs (4 by default), the mapped netlist must
   * pass the same tests, and it may take at most `maxLuts` tables.
   */
  fpga?: { k?: number; maxLuts: number };
  /**
   * Module 11: a processor with the ports of `cpu.rv32.v1` is checked by
   * co-simulation instead of vectors (cosim-run.ts): every program is
   * assembled by rvlab's assembler, run on the circuit and on the rvlab
   * reference side by side, and compared after every completed instruction.
   * The spec's own model is not used for such a check.
   */
  cosim?: CosimTask;
}

/** One test program of a processor check: RV32 assembly that stops with `ebreak`. */
export interface CosimProgram {
  id: string;
  name: Bi;
  source: string;
}

export interface CosimTask {
  programs: CosimProgram[];
  /** Instructions compared per program at most (default 2000). */
  maxInstructions?: number;
  /** A single-cycle processor without `retire`: its outputs that show the register file's write port. */
  regfile?: { we: string; addr: string; data: string };
  /** Where `.data` is placed (default 0x1000); `.text` starts at 0. */
  dataBase?: number;
}

export interface Mismatch {
  /** Index of the failing test, and the clock periods done before it. */
  test: number;
  ticks?: number;
  inputs: Inputs;
  output: string;
  got: Val;
  want: number;
  message: Bi;
}

export interface CheckStats {
  parts: number;
  transistors: number;
  depth: number;
  delay: number;
}

export interface CheckResult {
  spec: string;
  pass: boolean;
  passed: number;
  total: number;
  mismatch?: Mismatch;
  violations: EngineError[];
  conflicts: Conflict[];
  oscillation?: Oscillation;
  error?: EngineError;
  stats?: CheckStats;
  /** Switch mode: the first input combination that joined power to ground, with the transistors and nodes of the path. */
  short?: { inputs: Inputs; transistors: string[]; nodes: string[] };
  /** Switch mode: the first input combination that left an output holding only charge. */
  floating?: { inputs: Inputs; output: string };
}

export interface CheckOptions extends FlattenOptions {
  /** Seed of the attempt: learner × task × attempt. */
  seed?: string;
  mode?: 'event' | 'cycle' | 'switch';
}

const clampW = portWidth;
const EDGE = (w: number) => [0, maskOf(w) >>> 0, 1, (1 << (w - 1)) >>> 0, 0x55555555 & maskOf(w), (0xaaaaaaaa & maskOf(w)) >>> 0].filter((x, i, a) => a.indexOf(x) === i);

/** Inputs of a spec without the clock. */
export const dataInputs = (spec: ChipModel): PortDecl[] => spec.inputs.filter((p) => p.name !== spec.clock);

/** The test vectors of a combinational spec, in a fixed order for a seed. */
export function vectors(spec: ChipSpec, seed = 'spec'): Inputs[] {
  const ins = dataInputs(spec);
  const bits = ins.reduce((a, p) => a + clampW(p), 0);
  const plan = spec.tests ?? {};
  const out: Inputs[] = [];
  if (plan.exhaustive ?? bits <= 16) {
    for (let k = 0; k < 2 ** bits; k++) {
      const v: Inputs = {};
      let off = 0;
      for (const p of ins) { v[p.name] = Math.floor(k / 2 ** off) % 2 ** clampW(p); off += clampW(p); }
      out.push(v);
    }
  } else {
    const rng = makeRng(hash32(`${seed}/${spec.id}`));
    if (plan.edges ?? true) {
      const edges = ins.map((p) => EDGE(clampW(p)));
      const n = Math.max(...edges.map((e) => e.length));
      for (let k = 0; k < n; k++) out.push(Object.fromEntries(ins.map((p, i) => [p.name, edges[i][k % edges[i].length]])));
      ins.forEach((_p, i) => edges[i].forEach((e) => out.push(Object.fromEntries(ins.map((q, j) => [q.name, j === i ? e : rand(rng, clampW(q))])))));
    }
    for (let k = 0; k < (plan.random ?? 64); k++) {
      out.push(Object.fromEntries(ins.map((p) => [p.name, rng.random() < 0.2 ? rng.choice(EDGE(clampW(p))) : rand(rng, clampW(p))])));
    }
  }
  out.push(...(plan.vectors ?? []));
  return out;
}

const rand = (rng: Rng, w: number) => (Math.floor(rng.random() * 2 ** w) & maskOf(w)) >>> 0;

/** Clock sequences of a sequential spec. */
export function sequences(spec: ChipSpec, seed = 'spec'): SeqStep[][] {
  const plan = spec.tests ?? {};
  const out = [...(plan.sequences ?? [])];
  const rs = plan.randomSequences ?? (plan.sequences?.length ? undefined : { count: 4, length: 16 });
  if (rs) {
    const rng = makeRng(hash32(`${seed}/${spec.id}/seq`));
    const ins = dataInputs(spec);
    for (let k = 0; k < rs.count; k++) {
      out.push(Array.from({ length: rs.length }, () => ({ set: Object.fromEntries(ins.map((p) => [p.name, rng.random() < 0.2 ? rng.choice(EDGE(clampW(p))) : rand(rng, clampW(p))])) })));
    }
  }
  return out;
}

/** Runs a model as the reference: outputs for inputs, with state. */
export class Reference {
  readonly ins: Uint32Array;
  readonly outs: Uint32Array;
  readonly state: Uint32Array;
  constructor(readonly m: ChipModel) {
    this.ins = new Uint32Array(m.inputs.length);
    this.outs = new Uint32Array(m.outputs.length);
    this.state = new Uint32Array(Math.max(1, m.state ?? 0));
    m.init?.(this.state);
  }
  set(v: Inputs) {
    this.m.inputs.forEach((p, i) => { if (v[p.name] !== undefined) this.ins[i] = (v[p.name] & maskOf(clampW(p))) >>> 0; });
  }
  tick() {
    this.m.tick?.(this.ins, this.state);
  }
  out(): Inputs {
    this.m.comb(this.ins, this.outs, this.state);
    return Object.fromEntries(this.m.outputs.map((p, i) => [p.name, (this.outs[i] & maskOf(clampW(p))) >>> 0]));
  }
}

/** `0x2A (42)` for wide values, `1` for one bit. */
export function fmt(x: number, w: number): string {
  if (w === 1) return String(x & 1);
  if (w <= 4) return String(x >>> 0);
  return `0x${(x >>> 0).toString(16).toUpperCase().padStart(Math.ceil(w / 4), '0')} (${x >>> 0})`;
}

function fmtGot(g: Val, w: number): Bi {
  const m = maskOf(w);
  if ((g.d & m) === m) return bi(`равен ${fmt(g.v & m, w)}`, `is ${fmt(g.v & m, w)}`);
  if ((g.d & m) === 0 && (g.v & m) === 0) return bi('ни к чему не подключён, и сигнала на нём нет', 'is not driven by anything and carries no signal');
  if (w === 1 || (g.d & m) === 0) return bi('не определён: схема не даёт на нём ни 0, ни 1', 'is undefined: the circuit gives it neither 0 nor 1');
  const b = toBits(g, w);
  const z = b.includes('Z');
  return bi(
    `определён не полностью: его биты ${b}, где X — неизвестное значение${z ? ', а Z — бит без сигнала' : ''}`,
    `is only partly defined: its bits are ${b}, where X is an unknown value${z ? ' and Z a bit with no signal' : ''}`,
  );
}

/** The sentence for the first mismatch. */
export function mismatchMessage(nl: Netlist, spec: ChipModel, inputs: Inputs, output: string, got: Val, want: number, ticks?: number, step?: number): Bi {
  const ins = dataInputs(spec).map((p) => `${p.name} = ${fmt(inputs[p.name] ?? 0, clampW(p))}`).join(', ');
  const port = spec.outputs.find((p) => p.name === output)!;
  const w = clampW(port);
  const g = fmtGot(got, w);
  const when = step !== undefined ? bi(`На шаге ${step} при ${ins}`, `At step ${step}, with ${ins}`) : ticks === undefined ? bi(`При ${ins}`, `With ${ins}`) : ticks === 0 ? bi(`До первого такта при ${ins}`, `Before the first clock, with ${ins}`) : bi(`После такта номер ${ticks} при ${ins}`, `After clock period ${ticks}, with ${ins}`);
  const hint = driverHint(nl, output);
  return bi(
    `${when.ru} ваш выход ${output} ${g.ru}, а по условию должен быть ${fmt(want, w)}. ${hint.ru}`,
    `${when.en} your output ${output} ${g.en}, but the specification requires ${fmt(want, w)}. ${hint.en}`,
  );
}

function driverHint(nl: Netlist, output: string): Bi {
  const top = nl.outputs.find((p) => p.name === output);
  if (!top) return bi('', '');
  const inp = nl.inputs.find((p) => p.net === top.net);
  if (inp) return bi(`Выход ${output} соединён прямо со входом ${inp.name}; проверьте, нужен ли между ними элемент.`, `Output ${output} is wired straight to input ${inp.name}; check whether a part belongs between them.`);
  const c = nl.cells.find((x) => x.ports.some((p, k) => p.dir === 'out' && x.nets[k] === top.net));
  if (!c) return bi(`Внутри схемы выход ${output} ни к чему не подключён.`, `Inside the circuit, output ${output} is not connected to anything.`);
  const t = partTitle(c.type, c.path);
  return bi(`Посмотрите, что получает ${t.ru}, к которому подключён ${output}.`, `Look at what ${t.en}, which drives ${output}, receives.`);
}

/** Checks that the learner's chip has the ports of the spec. */
export function portProblems(file: CircuitFile, chip: string, spec: ChipModel, lib?: Library): EngineError | undefined {
  const def = findChip(file, chip, lib)?.def;
  if (!def) return { code: 'no-chip', message: bi(`Микросхемы ${chip} нет в файле.`, `Chip ${chip} is not in the file.`) };
  for (const [kind, want, have] of [['in', spec.inputs, def.inputs], ['out', spec.outputs, def.outputs]] as const) {
    for (const p of want) {
      const h = have.find((q) => q.name === p.name);
      const what = kind === 'in' ? bi('входа', 'input') : bi('выхода', 'output');
      if (!h) return { code: 'ports', message: bi(`У микросхемы нет ${what.ru} ${p.name}, а по условию он нужен.`, `The chip has no ${what.en} ${p.name}, which the specification requires.`) };
      if (clampW(h) !== clampW(p)) {
        return { code: 'ports', message: bi(`Ширина ${what.ru} ${p.name} — ${clampW(h)} бит, а по условию ${clampW(p)}.`, `${kind === 'in' ? 'Input' : 'Output'} ${p.name} is ${clampW(h)} bits wide, but the specification says ${clampW(p)}.`) };
      }
    }
  }
  return undefined;
}

export function statsOf(file: CircuitFile, chip: string, opts: FlattenOptions): CheckStats {
  const def = findChip(file, chip, opts.library)?.def;
  const gates = flatten(file, { ...opts, behavioural: undefined }, chip);
  // Transistor circuits (switch mode) have no gate levels: their path is not measured.
  const cp = gates.cells.some((c) => PRIMS[c.type]?.family === 'switch') ? { depth: 0, delay: 0 } : criticalPath(gates);
  return { parts: def ? countParts(def) : 0, transistors: countTransistors(gates), depth: cp.depth, delay: cp.delay };
}

export function constraintProblems(file: CircuitFile, chip: string, c: Constraints, stats: CheckStats, opts: FlattenOptions): EngineError[] {
  const out: EngineError[] = [];
  const def = findChip(file, chip, opts.library)?.def;
  if (c.palette && def) {
    const bad = def.parts.filter((p) => !c.palette!.includes(p.type) && !(p.type.startsWith('chip:') && c.palette!.includes('chip:*')));
    if (bad.length) {
      const names = bad.map((p) => (PRIMS[p.type] ? `${p.id} (${PRIMS[p.type].name.ru})` : p.type.startsWith('chip:') ? `${p.id} (микросхему ${p.type.slice(5)})` : p.id));
      const namesEn = bad.map((p) => (PRIMS[p.type] ? `${p.id} (${PRIMS[p.type].name.en})` : p.type.startsWith('chip:') ? `${p.id} (chip ${p.type.slice(5)})` : p.id));
      out.push({ code: 'palette', parts: bad.map((p) => p.id), message: bi(`В этом задании нельзя использовать ${names.join(', ')}: соберите схему из разрешённых элементов.`, `This task does not allow ${namesEn.join(', ')}: build the circuit from the allowed parts.`) });
    }
  }
  if (c.maxFanIn !== undefined && def) {
    const wide = def.parts.filter((p) => ['and', 'or', 'nand', 'nor', 'xor', 'xnor'].includes(p.type) && (p.inputs ?? 2) > c.maxFanIn!);
    for (const p of wide) out.push({ code: 'max-fan-in', parts: [p.id], message: bi(`У вентиля ${p.id} ${p.inputs} ${(p.inputs ?? 2) < 5 ? 'входа' : 'входов'}, а по условию у вентиля может быть не больше ${c.maxFanIn}.`, `Gate ${p.id} has ${p.inputs} inputs, and the task allows at most ${c.maxFanIn} per gate.`) });
  }
  if (c.maxParts !== undefined && stats.parts > c.maxParts) out.push({ code: 'max-parts', message: bi(`В схеме ${stats.parts} элементов, а по условию можно не больше ${c.maxParts}.`, `The circuit has ${stats.parts} parts, and the task allows at most ${c.maxParts}.`) });
  if (c.maxTransistors !== undefined && stats.transistors > c.maxTransistors) out.push({ code: 'max-transistors', message: bi(`Схема стоит ${stats.transistors} транзисторов, а по условию можно не больше ${c.maxTransistors}.`, `The circuit costs ${stats.transistors} transistors, and the task allows at most ${c.maxTransistors}.`) });
  if (c.maxDepth !== undefined && stats.depth > c.maxDepth) out.push({ code: 'max-depth', message: bi(`Самый длинный путь сигнала проходит через ${stats.depth} вентилей подряд, а по условию можно не больше ${c.maxDepth}.`, `The longest signal path goes through ${stats.depth} gates in a row, and the task allows at most ${c.maxDepth}.`) });
  if (c.maxDelay !== undefined && stats.delay > c.maxDelay) out.push({ code: 'max-delay', message: bi(`Сигнал проходит схему за ${stats.delay} единиц времени, а по условию должен успевать за ${c.maxDelay}.`, `A signal takes ${stats.delay} time units to cross the circuit, and the task requires ${c.maxDelay} at most.`) });
  return out;
}

const valEq = (g: Val, want: number, w: number) => ((g.d & maskOf(w)) === maskOf(w) && ((g.v ^ want) & maskOf(w)) === 0);

/** Checks chip `chip` of `file` against `spec`. */
export function checkChip(file: CircuitFile, chip: string, spec: ChipSpec, opts: CheckOptions = {}): CheckResult {
  const res: CheckResult = { spec: spec.id, pass: false, passed: 0, total: 0, violations: [], conflicts: [] };
  const pp = portProblems(file, chip, spec, opts.library);
  if (pp) return { ...res, error: pp };
  let nl: Netlist;
  let sim: Simulator & { tick(n?: number): ReturnType<Simulator['tick']> };
  try {
    nl = flatten(file, opts, chip);
    const mode = opts.mode ?? spec.mode ?? 'event';
    const clocks = spec.clock ? [spec.clock] : [];
    sim = mode === 'switch' ? new SwitchSim(nl) : mode === 'cycle' ? new CycleSim(nl, { ...opts, clocks }) : new EventSim(nl, { ...opts, clocks });
    res.stats = statsOf(file, chip, opts);
  } catch (e) {
    if (e instanceof LogicError) return { ...res, error: e.info };
    throw e;
  }
  const c = spec.constraints ?? {};
  res.violations = constraintProblems(file, chip, c, res.stats, opts);
  const seed = opts.seed ?? 'spec';
  let ref = new Reference(spec);
  const compare = (inputs: Inputs, test: number, ticks?: number, step?: number): boolean => {
    const want = ref.out();
    for (const p of spec.outputs) {
      const g = sim.get(p.name);
      if (!valEq(g, want[p.name], clampW(p))) {
        res.mismatch = { test, ticks, inputs, output: p.name, got: g, want: want[p.name], message: mismatchMessage(nl, spec, inputs, p.name, g, want[p.name], ticks, step) };
        return false;
      }
    }
    return true;
  };
  const apply = (v: Inputs) => { for (const p of dataInputs(spec)) if (v[p.name] !== undefined) sim.set(p.name, v[p.name]); };
  const note = (r: ReturnType<Simulator['settle']>) => {
    const cs = r.conflicts.length ? r.conflicts : sim.activeConflicts();
    if (cs.length && res.conflicts.length < 8) res.conflicts.push(...cs);
    if (r.oscillation && !res.oscillation) res.oscillation = r.oscillation;
  };
  // Switch mode: two facts beyond the outputs, checked at every input combination (plan §9.1, module 4):
  // no path from power to ground through conducting transistors, and no output left holding only its old charge.
  const switchFacts = (inputs: Inputs): boolean => {
    if (!(sim instanceof SwitchSim)) return true;
    const when = dataInputs(spec).map((p) => `${p.name} = ${fmt(inputs[p.name] ?? 0, clampW(p))}`).join(', ');
    if ((c.noShorts ?? true) && sim.shorts.length) {
      const sc = sim.shorts[0];
      res.violations.push({ code: 'short', parts: [...sc.transistors, ...sc.nodes], message: bi(`При ${when}: ${sc.message.ru}`, `With ${when}: ${sc.message.en}`) });
      res.short = { inputs: { ...inputs }, transistors: sc.transistors, nodes: sc.nodes };
      return false;
    }
    if (c.noFloating ?? true) {
      for (const p of spec.outputs) {
        const held = sim.held(p.name).strength;
        if (held === 'charge' || held === 'none') {
          res.violations.push({
            code: 'floating', parts: [p.name],
            message: bi(
              `При ${when} выход ${p.name} не соединён ни с питанием, ни с землёй: все транзисторы между ними закрыты, и выход только хранит заряд, оставшийся от прошлого сочетания входов. В настоящей микросхеме этот заряд со временем стекает, и значение становится неизвестным. Добавьте транзистор, который при таком сочетании входов откроется и подключит выход к питанию или к земле.`,
              `With ${when}, output ${p.name} is connected to neither power nor ground: every transistor between them is off, and the output only keeps the charge left from the previous input combination. In a real chip this charge leaks away, and the value becomes unknown. Add a transistor that turns on for this input combination and connects the output to power or to ground.`,
            ),
          });
          res.floating = { inputs: { ...inputs }, output: p.name };
          return false;
        }
      }
    }
    return true;
  };
  if (!spec.clock && !spec.tick) {
    const vs = vectors(spec, seed);
    res.total = vs.length;
    for (let k = 0; k < vs.length; k++) {
      apply(vs[k]);
      note(sim.settle());
      if (res.oscillation) break;
      if (!switchFacts(vs[k])) break;
      ref.set(vs[k]);
      if (!compare(vs[k], k)) break;
      res.passed++;
    }
  } else {
    const seqs = sequences(spec, seed);
    res.total = seqs.length;
    outer: for (let k = 0; k < seqs.length; k++) {
      // Each sequence starts from the same state: a fresh reference and a fresh circuit.
      if (k > 0) {
        sim = sim.mode === 'switch' ? new SwitchSim(nl) : sim.mode === 'cycle' ? new CycleSim(nl, { ...opts, clocks: spec.clock ? [spec.clock] : [] }) : new EventSim(nl, { ...opts, clocks: spec.clock ? [spec.clock] : [] });
        ref = new Reference(spec);
      }
      let ticks = 0;
      let stepNo = 0;
      const state: Inputs = {};
      for (const step of seqs[k]) {
        stepNo++;
        Object.assign(state, step.set ?? {});
        apply(step.set ?? {});
        ref.set(step.set ?? {});
        note(sim.settle());
        if (!spec.clock) {
          // A level-sensitive element (a latch of gates): its state follows the inputs.
          ref.tick();
        } else if (step.tick ?? true) {
          ref.tick();
          if (step.high && sim instanceof EventSim) {
            sim.set(spec.clock, 1);
            note(sim.settle());
            Object.assign(state, step.high);
            apply(step.high);
            ref.set(step.high);
            note(sim.settle());
            sim.set(spec.clock, 0);
            note(sim.settle());
          } else note(sim.tick());
          ticks++;
        }
        if (res.oscillation) break outer;
        if (!compare({ ...state }, k, spec.clock ? ticks : undefined, spec.clock ? undefined : stepNo)) break outer;
      }
      res.passed++;
    }
  }
  if (c.noBusConflicts ?? true) {
    if (res.conflicts.length) res.violations.push({ code: 'bus-conflict', message: res.conflicts[0].message, parts: res.conflicts[0].drivers });
  }
  res.pass = !res.mismatch && !res.oscillation && res.passed === res.total && res.violations.length === 0;
  return res;
}

/** Runs a spec's own model through its tests (a spec that fails its own tests is a bug). */
export function selfCheck(spec: ChipSpec): boolean {
  try {
    const r = new Reference(spec);
    if (spec.clock || spec.tick) for (const s of sequences(spec)) for (const st of s) { r.set(st.set ?? {}); if (st.tick ?? true) { r.tick(); if (st.high) r.set(st.high); } r.out(); }
    else for (const v of vectors(spec)) { r.set(v); r.out(); }
    return true;
  } catch {
    return false;
  }
}
