// The logic of the gate editor «Вентили» (csintro.gates, lessons 4.3, 4.4 and
// lab 4.L), kept apart from the drawing so the tests can run it.
//
// A circuit has named inputs on the left, named outputs (lamps) on the
// right, optional constant sources and gates. A wire joins a source (an
// input `in:A`, a constant `k:0`, or output k of a gate `g3.k`) to a sink
// (input k of a gate `g3:k`, or an output lamp `out:S`); a sink takes one
// wire, a source feeds any number. The editor refuses a wire that would
// close a loop: memory made of gates with feedback is shown in the lesson
// separately and is not part of these tasks.
//
// A task gives the target outputs for every combination of inputs; the
// check runs the circuit on all of them (256 for the four-bit adder), so a
// circuit passes only when it computes the function, not when it happens
// to light the right lamps for the combination on the switches.

export type GateKind = 'AND' | 'OR' | 'NOT' | 'NAND' | 'XOR' | 'FA';

export const PINS: Record<GateKind, { ins: number; outs: number }> = {
  AND: { ins: 2, outs: 1 },
  OR: { ins: 2, outs: 1 },
  NOT: { ins: 1, outs: 1 },
  NAND: { ins: 2, outs: 1 },
  XOR: { ins: 2, outs: 1 },
  FA: { ins: 3, outs: 2 },
};

export interface Gate {
  id: string;
  kind: GateKind;
}

export interface Circuit {
  inputs: string[];
  outputs: string[];
  consts?: ('0' | '1')[];
  gates: Gate[];
  /** sink → source. */
  wires: Record<string, string>;
}

export type Env = Record<string, boolean>;
export type Sig = boolean | null;

export function gateOut(kind: GateKind, x: boolean[]): boolean[] {
  switch (kind) {
    case 'AND': return [x[0] && x[1]];
    case 'OR': return [x[0] || x[1]];
    case 'NOT': return [!x[0]];
    case 'NAND': return [!(x[0] && x[1])];
    case 'XOR': return [x[0] !== x[1]];
    case 'FA': {
      const n = Number(x[0]) + Number(x[1]) + Number(x[2]);
      return [n % 2 === 1, n >= 2];
    }
  }
}

const gateOfSink = (sink: string) => (sink.startsWith('g') ? sink.slice(0, sink.indexOf(':')) : null);
const gateOfSource = (src: string) => (src.startsWith('g') ? src.slice(0, src.indexOf('.')) : null);

/** The value of every source and output for one combination of inputs; an unconnected or looping path is null. */
export function simulate(c: Circuit, env: Env): { sources: Record<string, Sig>; outs: Record<string, Sig> } {
  const byId = new Map(c.gates.map((g) => [g.id, g]));
  const memo = new Map<string, Sig[]>();
  const busy = new Set<string>();
  const gateValues = (id: string): Sig[] => {
    const hit = memo.get(id);
    if (hit) return hit;
    const g = byId.get(id);
    if (!g || busy.has(id)) return [null, null];
    busy.add(id);
    const ins = Array.from({ length: PINS[g.kind].ins }, (_, k) => source(c.wires[`${id}:${k}`]));
    busy.delete(id);
    const v = ins.some((x) => x === null) ? Array<Sig>(PINS[g.kind].outs).fill(null) : gateOut(g.kind, ins as boolean[]);
    memo.set(id, v);
    return v;
  };
  const source = (src: string | undefined): Sig => {
    if (!src) return null;
    if (src.startsWith('in:')) return env[src.slice(3)] ?? null;
    if (src.startsWith('k:')) return src === 'k:1';
    const id = gateOfSource(src)!;
    return gateValues(id)[Number(src.slice(id.length + 1))] ?? null;
  };
  const sources: Record<string, Sig> = {};
  for (const i of c.inputs) sources[`in:${i}`] = source(`in:${i}`);
  for (const k of c.consts ?? []) sources[`k:${k}`] = k === '1';
  for (const g of c.gates) for (let k = 0; k < PINS[g.kind].outs; k++) sources[`${g.id}.${k}`] = source(`${g.id}.${k}`);
  const outs: Record<string, Sig> = {};
  for (const o of c.outputs) outs[o] = source(c.wires[`out:${o}`]);
  return { sources, outs };
}

/** True when the gate `upstream` feeds the gate `id`, directly or through other gates. */
function feeds(c: Circuit, upstream: string, id: string, seen = new Set<string>()): boolean {
  if (upstream === id) return true;
  if (seen.has(id)) return false;
  seen.add(id);
  const g = c.gates.find((x) => x.id === id);
  if (!g) return false;
  for (let k = 0; k < PINS[g.kind].ins; k++) {
    const s = c.wires[`${id}:${k}`];
    const up = s ? gateOfSource(s) : null;
    if (up && feeds(c, upstream, up, seen)) return true;
  }
  return false;
}

/** Whether joining `source` to `sink` would close a loop of gates. */
export function closesLoop(c: Circuit, sink: string, source: string): boolean {
  const to = gateOfSink(sink), from = gateOfSource(source);
  return !!to && !!from && feeds(c, to, from);
}

/** Join a source to a sink (replacing the sink's old wire); refused when it would close a loop. */
export function connect(c: Circuit, sink: string, source: string): Circuit | null {
  if (closesLoop(c, sink, source)) return null;
  return { ...c, wires: { ...c.wires, [sink]: source } };
}

export function disconnect(c: Circuit, sink: string): Circuit {
  const wires = { ...c.wires };
  delete wires[sink];
  return { ...c, wires };
}

export function addGate(c: Circuit, kind: GateKind): Circuit {
  let n = 1;
  while (c.gates.some((g) => g.id === `g${n}`)) n++;
  return { ...c, gates: [...c.gates, { id: `g${n}`, kind }] };
}

export function removeGate(c: Circuit, id: string): Circuit {
  const wires: Record<string, string> = {};
  for (const [sink, src] of Object.entries(c.wires)) if (gateOfSink(sink) !== id && gateOfSource(src) !== id) wires[sink] = src;
  return { ...c, gates: c.gates.filter((g) => g.id !== id), wires };
}

/** Columns for drawing: inputs are column 0, a gate stands one column right of the furthest gate that feeds it. */
export function columns(c: Circuit): Record<string, number> {
  const col: Record<string, number> = {};
  const busy = new Set<string>();
  const of = (id: string): number => {
    if (col[id] !== undefined) return col[id];
    if (busy.has(id)) return 1;
    busy.add(id);
    const g = c.gates.find((x) => x.id === id)!;
    let m = 0;
    for (let k = 0; k < PINS[g.kind].ins; k++) {
      const s = c.wires[`${id}:${k}`];
      const up = s ? gateOfSource(s) : null;
      if (up && c.gates.some((x) => x.id === up)) m = Math.max(m, of(up));
    }
    busy.delete(id);
    return (col[id] = m + 1);
  };
  for (const g of c.gates) of(g.id);
  return col;
}

/** Every combination of the inputs, the first input most significant. */
export function inputCombos(inputs: string[]): Env[] {
  return Array.from({ length: 2 ** inputs.length }, (_, k) => Object.fromEntries(inputs.map((nm, j) => [nm, ((k >> (inputs.length - 1 - j)) & 1) === 1])));
}

export interface TaskSpec {
  inputs: string[];
  outputs: string[];
  consts?: ('0' | '1')[];
  kinds: GateKind[];
  /** Most gates allowed (a goal of its own). */
  limit?: number;
  target?: (env: Env) => Env;
}

export interface CheckResult {
  /** The circuit computes the target on every combination. */
  works: boolean;
  /** works, and the gate count is within the limit. */
  ok: boolean;
  rows: number;
  matched: number;
  /** The first combination where an output differs or is not connected. */
  bad?: { env: Env; got: Record<string, Sig>; want: Env };
  gates: number;
  overLimit: boolean;
  /** Outputs with no wire. */
  unwired: string[];
  /** Gates of a kind the task does not allow (a circuit loaded from an old save). */
  foreign: string[];
}

export function check(c: Circuit, t: TaskSpec): CheckResult {
  const all = inputCombos(t.inputs);
  let matched = 0;
  let bad: CheckResult['bad'];
  for (const env of all) {
    const { outs } = simulate(c, env);
    const want = t.target ? t.target(env) : {};
    const same = t.outputs.every((o) => outs[o] !== null && outs[o] === want[o]);
    if (same) matched++;
    else if (!bad) bad = { env, got: outs, want };
  }
  const foreign = c.gates.filter((g) => !t.kinds.includes(g.kind)).map((g) => g.id);
  const works = !!t.target && matched === all.length && foreign.length === 0;
  const overLimit = t.limit !== undefined && c.gates.length > t.limit;
  return { works, ok: works && !overLimit, rows: all.length, matched, ...(bad ? { bad } : {}), gates: c.gates.length, overLimit, unwired: t.outputs.filter((o) => !c.wires[`out:${o}`]), foreign };
}

const b = (n: number) => n === 1;
const num = (env: Env, names: string[]) => names.reduce((s, nm) => s * 2 + Number(env[nm]), 0);

/** The tasks of the module by id: the lessons and the lab name them in the widget's props. */
export const TASKS: Record<string, TaskSpec> = {
  sandbox: { inputs: ['A', 'B'], outputs: ['Y'], kinds: ['AND', 'OR', 'NOT', 'NAND', 'XOR'], target: (e) => ({ Y: e.A !== e.B }) },
  'nand-not': { inputs: ['A'], outputs: ['Y'], kinds: ['NAND'], target: (e) => ({ Y: !e.A }) },
  'nand-and': { inputs: ['A', 'B'], outputs: ['Y'], kinds: ['NAND'], target: (e) => ({ Y: e.A && e.B }) },
  'nand-or': { inputs: ['A', 'B'], outputs: ['Y'], kinds: ['NAND'], target: (e) => ({ Y: e.A || e.B }) },
  'half-adder': { inputs: ['A', 'B'], outputs: ['S', 'C'], kinds: ['AND', 'OR', 'NOT', 'XOR'], target: (e) => ({ S: e.A !== e.B, C: e.A && e.B }) },
  'full-adder': {
    inputs: ['A', 'B', 'Cin'],
    outputs: ['S', 'Cout'],
    kinds: ['AND', 'OR', 'NOT', 'XOR'],
    target: (e) => { const n = Number(e.A) + Number(e.B) + Number(e.Cin); return { S: n % 2 === 1, Cout: n >= 2 }; },
  },
  adder4: {
    inputs: ['A3', 'A2', 'A1', 'A0', 'B3', 'B2', 'B1', 'B0'],
    outputs: ['S3', 'S2', 'S1', 'S0', 'C4'],
    consts: ['0'],
    kinds: ['FA'],
    target: (e) => {
      const s = num(e, ['A3', 'A2', 'A1', 'A0']) + num(e, ['B3', 'B2', 'B1', 'B0']);
      return { S3: b((s >> 3) & 1), S2: b((s >> 2) & 1), S1: b((s >> 1) & 1), S0: b(s & 1), C4: b((s >> 4) & 1) };
    },
  },
  light: {
    inputs: ['P', 'D', 'M', 'G'],
    outputs: ['L'],
    kinds: ['AND', 'OR', 'NOT', 'NAND', 'XOR'],
    limit: 6,
    target: (e) => ({ L: ((e.P && e.D) || e.M) && !e.G }),
  },
};

export function emptyCircuit(t: TaskSpec): Circuit {
  return { inputs: t.inputs, outputs: t.outputs, ...(t.consts ? { consts: t.consts } : {}), gates: [], wires: {} };
}
