// Technology mapping of a combinational circuit onto the lookup tables of a
// model FPGA (plan §6, module 9, the model «Кристалл ПЛИС»).
//
// A lookup table with k inputs is a small memory of 2^k one-bit words: the
// inputs form the address, and the word at that address is the output, so a
// table can hold the truth table of any function of k inputs (the iCE40
// data sheet says of its LUT4 that it "behaves as a 16 x 1 Read-Only
// Memory"). Mapping turns the learner's gates into such tables:
//
// 1. The circuit is flattened to one bit per node: every gate bit, every
//    multiplexer and decoder output, with splitters and mergers resolved to
//    plain wires and constants folded in.
// 2. Every node gets its k-feasible cuts: sets of at most k nodes through
//    which every path from the inputs to the node passes. A cut is a table
//    candidate: the node as a function of the cut's nodes.
// 3. Each node keeps the cut with the smallest area flow (a table costs 1,
//    and a table feeding several others is shared among them), and the cover
//    walks back from the outputs, placing a table for every node it needs.
// 4. Each table's contents come from evaluating the gates of its cone for
//    every address.
//
// In the model the cuts of a node are all kept up to a limit and the cover is
// chosen once by area flow; in a real flow (ABC, the mappers of the vendors'
// tools) cut enumeration is pruned by priority, the cover is improved by
// several passes that trade area for depth, and the tables are packed into
// logic blocks with their flip-flops and carry chains.
//
// The mapped netlist is then checked against the same spec as the original
// circuit: every table becomes a ROM of 16 one-bit words, exactly the LUT4
// of the data sheet, and the engine's own check runs on that circuit.
//
// Placement puts the tables on a grid of logic blocks, inputs on pads at the
// left edge and outputs at the right edge, first by level, then by swaps
// that shorten the total wire length. A connection is routed on the grid
// horizontally first, then vertically, and passes one switch box per grid
// step, so its length is the number of switch boxes. In the model every
// wire is a Manhattan path through switch boxes without a limit on tracks;
// in a real FPGA the router has a fixed number of tracks of several lengths
// (the iCE40 has spans of two, five and thirteen blocks) and negotiates
// congestion between nets.

import { flatten, type Netlist } from './flatten';
import { checkChip, type CheckResult, type ChipSpec } from './spec';
import { CIRCUIT_SCHEMA, LogicError, type ChipDef, type CircuitFile, type Part, type Wire } from './types';
import type { Library } from './chip';

// ── the bit graph ──

type Node =
  | { k: 'pi'; name: string }
  | { k: 'const'; v: 0 | 1 }
  | { k: 'gate'; ins: number[]; fn: (x: number[]) => number; name: string; part: string };

interface BitGraph {
  nodes: Node[];
  /** Node of each output bit, in the order of the chip's outputs (low bit first). */
  outs: { name: string; node: number }[];
  /** Node of each input bit. */
  ins: { name: string; node: number }[];
}

const fail = (code: string, ru: string, en: string, parts?: string[]): never => {
  throw new LogicError({ code, message: { ru, en }, parts });
};

const bitName = (name: string, w: number, b: number) => (w > 1 ? `${name}[${b}]` : name);

const GATE_FN: Record<string, (x: number[]) => number> = {
  not: (x) => x[0] ^ 1,
  buf: (x) => x[0],
  and: (x) => (x.every((v) => v) ? 1 : 0),
  or: (x) => (x.some((v) => v) ? 1 : 0),
  nand: (x) => (x.every((v) => v) ? 0 : 1),
  nor: (x) => (x.some((v) => v) ? 0 : 1),
  xor: (x) => x.reduce((a, v) => a ^ v, 0),
  xnor: (x) => x.reduce((a, v) => a ^ v, 1),
};

/** Kinds that drive nothing and are left out of the mapping (indicators). */
const SINKS = new Set(['led', 'lamp', 'seg7', 'hex', 'vga']);

function bitGraph(nl: Netlist): BitGraph {
  const nodes: Node[] = [];
  // Driver of each net bit: a node, or an alias of another net bit.
  const drv = new Map<string, number | string>();
  const key = (net: number, b: number) => `${net}:${b}`;
  const add = (n: Node) => nodes.push(n) - 1;
  const ins = nl.inputs.flatMap((p) => Array.from({ length: p.width }, (_, b) => {
    const node = add({ k: 'pi', name: bitName(p.name, p.width, b) });
    drv.set(key(p.net, b), node);
    return { name: bitName(p.name, p.width, b), node };
  }));
  // Input pins are read lazily, after every driver is known.
  const pending: { node: number; pins: [number, number][] }[] = [];
  for (const c of nl.cells) {
    const pin = (name: string) => { const i = c.ports.findIndex((p) => p.name === name); return { net: c.nets[i], width: c.ports[i].width }; };
    const outPins = c.ports.map((p, i) => ({ p, i })).filter((x) => x.p.dir === 'out');
    const name = (pinName: string, b: number, w: number) => bitName(`${c.path}.${pinName}`, w, b);
    if (c.model) fail('fpga-model', `Микросхема ${c.path} работает как готовая модель, и у неё нет вентилей, которые можно разложить по таблицам.`, `Chip ${c.path} runs as a ready model and has no gates to map onto tables.`, [c.path]);
    if (SINKS.has(c.type)) continue;
    if (GATE_FN[c.type]) {
      const y = pin('y');
      const inNames = c.ports.filter((p) => p.dir === 'in').map((p) => p.name);
      for (let b = 0; b < y.width; b++) {
        const node = add({ k: 'gate', ins: [], fn: GATE_FN[c.type], name: name('y', b, y.width), part: c.path });
        pending.push({ node, pins: inNames.map((n) => [pin(n).net, b]) });
        drv.set(key(y.net, b), node);
      }
    } else if (c.type === 'mux') {
      const y = pin('y');
      const s = pin('s');
      const nd = 1 << s.width;
      for (let b = 0; b < y.width; b++) {
        const sw = s.width;
        const node = add({ k: 'gate', ins: [], fn: (x) => { let idx = 0; for (let j = 0; j < sw; j++) idx |= x[j] << j; return x[sw + idx]; }, name: name('y', b, y.width), part: c.path });
        pending.push({ node, pins: [...Array.from({ length: sw }, (_, j) => [s.net, j] as [number, number]), ...Array.from({ length: nd }, (_, k) => [pin(`d${k}`).net, b] as [number, number])] });
        drv.set(key(y.net, b), node);
      }
    } else if (c.type === 'decoder') {
      const s = pin('s');
      const en = c.ports.some((p) => p.name === 'en');
      const sw = s.width;
      for (let k = 0; k < 1 << sw; k++) {
        const y = pin(`y${k}`);
        const node = add({ k: 'gate', ins: [], fn: (x) => { let idx = 0; for (let j = 0; j < sw; j++) idx |= x[j] << j; return idx === k && (!en || x[sw]) ? 1 : 0; }, name: name(`y${k}`, 0, 1), part: c.path });
        pending.push({ node, pins: [...Array.from({ length: sw }, (_, j) => [s.net, j] as [number, number]), ...(en ? [[pin('en').net, 0] as [number, number]] : [])] });
        drv.set(key(y.net, 0), node);
      }
    } else if (c.type === 'split') {
      const a = pin('a');
      let off = 0;
      for (const { p, i } of outPins) {
        for (let b = 0; b < p.width; b++) drv.set(key(c.nets[i], b), key(a.net, off + b));
        off += p.width;
      }
    } else if (c.type === 'merge') {
      const y = pin('y');
      let off = 0;
      for (const p of c.ports.filter((q) => q.dir === 'in')) {
        const src = pin(p.name);
        for (let b = 0; b < p.width; b++) drv.set(key(y.net, off + b), key(src.net, b));
        off += p.width;
      }
    } else if (c.type === 'const') {
      const y = pin('y');
      const v = Number(c.part.params?.value ?? 0);
      for (let b = 0; b < y.width; b++) drv.set(key(y.net, b), add({ k: 'const', v: ((v >>> b) & 1) as 0 | 1 }));
    } else {
      fail('fpga-kind', `Элемент ${c.path} (${c.type}) нельзя разложить по таблицам: в модели ПЛИС таблицы заменяют только вентили, мультиплексоры, дешифраторы, разветвители шин и константы.`, `Part ${c.path} (${c.type}) cannot be mapped onto tables: in the FPGA model tables replace only gates, multiplexers, decoders, bus splitters and constants.`, [c.path]);
    }
  }
  const resolve = (net: number, b: number, seen: string[] = []): number => {
    const k = key(net, b);
    const d = drv.get(k);
    if (d === undefined) {
      const reader = nl.cells.find((c) => c.nets.some((n, i) => n === net && c.ports[i].dir === 'in'));
      return fail('fpga-undriven', `Провод ${nl.nets[net].name} ни к чему не подключён со стороны выхода, поэтому таблице нечего в него записать.`, `Wire ${nl.nets[net].name} has no driver, so there is nothing for a table to put on it.`, reader ? [reader.path] : []);
    }
    if (typeof d === 'number') return d;
    if (seen.includes(k)) fail('fpga-loop', 'Разветвители шин замкнуты в кольцо.', 'Bus splitters form a ring.');
    const [n2, b2] = d.split(':').map(Number);
    return resolve(n2, b2, [...seen, k]);
  };
  for (const p of pending) (nodes[p.node] as Extract<Node, { k: 'gate' }>).ins = p.pins.map(([n, b]) => resolve(n, b));
  const outs = nl.outputs.flatMap((p) => Array.from({ length: p.width }, (_, b) => ({ name: bitName(p.name, p.width, b), node: resolve(p.net, b) })));
  return { nodes, outs, ins };
}

// ── cuts and the cover ──

export interface Lut {
  /** L1, L2… in the order of the signal flow. */
  id: string;
  /** The signal the table computes: an output name or the pin of the gate it replaces (`fa1/x2.y`). */
  signal: string;
  /** The part whose gate output the table produces. */
  part: string;
  /** Signals on inputs i0…i3 (fewer when the function needs fewer). */
  inputs: string[];
  /** The 2^k words of the table: entry a is the output for input i_j = bit j of a. */
  table: number[];
  /** Gate parts folded into this table. */
  covers: string[];
  /** Tables between the inputs and this one, this one included. */
  level: number;
}

export interface Mapping {
  k: number;
  luts: Lut[];
  inputs: string[];
  /** Each output: the table, input or constant that drives it. */
  outputs: { name: string; from: string }[];
  /** Levels of tables on the longest path. */
  depth: number;
}

const MAX_CUTS = 64;

export interface MapOptions { k?: number; library?: Library }

/** Maps the combinational chip `chip` of `file` onto k-input tables (k = 4 by default). */
export function mapToLuts(file: CircuitFile, chip = file.main, opts: MapOptions = {}): Mapping {
  const k = opts.k ?? 4;
  const nl = flatten(file, { library: opts.library }, chip);
  const g = bitGraph(nl);
  const { nodes } = g;
  // The cone of the outputs in topological order (loops are refused).
  const order: number[] = [];
  const state = new Uint8Array(nodes.length);
  const visit = (n: number, path: number[]) => {
    if (state[n] === 2) return;
    if (state[n] === 1) {
      const ring = path.slice(path.indexOf(n)).map((i) => (nodes[i] as { part?: string }).part).filter(Boolean) as string[];
      fail('fpga-loop', `В схеме есть петля через ${[...new Set(ring)].join(', ')}. Таблицы ПЛИС в этой модели раскладывают только схемы без обратной связи.`, `The circuit has a loop through ${[...new Set(ring)].join(', ')}. In this model FPGA tables hold only circuits without feedback.`, ring);
    }
    state[n] = 1;
    const nd = nodes[n];
    if (nd.k === 'gate') for (const i of nd.ins) visit(i, [...path, n]);
    state[n] = 2;
    order.push(n);
  };
  for (const o of g.outs) visit(o.node, []);
  const fanout = new Map<number, number>();
  for (const n of order) { const nd = nodes[n]; if (nd.k === 'gate') for (const i of nd.ins) fanout.set(i, (fanout.get(i) ?? 0) + 1); }
  for (const o of g.outs) fanout.set(o.node, (fanout.get(o.node) ?? 0) + 1);

  type Cut = number[];
  const cuts = new Map<number, Cut[]>();
  const flow = new Map<number, number>();
  const depth = new Map<number, number>();
  const best = new Map<number, Cut>();
  const leafFlow = (c: Cut) => c.reduce((a, l) => a + (nodes[l].k === 'gate' ? (flow.get(l) ?? 0) / Math.max(1, fanout.get(l) ?? 1) : 0), 0);
  const leafDepth = (c: Cut) => c.reduce((a, l) => Math.max(a, nodes[l].k === 'gate' ? depth.get(l) ?? 0 : 0), 0);
  for (const n of order) {
    const nd = nodes[n];
    if (nd.k === 'pi') { cuts.set(n, [[n]]); continue; }
    if (nd.k === 'const') { cuts.set(n, [[]]); continue; }
    // Merge the cuts of the fanins: every combination whose union has at most k nodes.
    let acc: Cut[] = [[]];
    for (const i of nd.ins) {
      const next: Cut[] = [];
      const seen = new Set<string>();
      for (const a of acc) for (const b of cuts.get(i)!) {
        const u = [...new Set([...a, ...b])].sort((x, y) => x - y);
        if (u.length > k) continue;
        const s = u.join(',');
        if (!seen.has(s)) { seen.add(s); next.push(u); }
      }
      acc = next;
    }
    // Drop cuts that contain another cut: the smaller one is never worse.
    acc = acc.filter((c) => !acc.some((d) => d !== c && d.length < c.length && d.every((x) => c.includes(x))));
    if (!acc.length) fail('fpga-wide', `Вентиль ${nd.part} не помещается ни в одну таблицу на ${k} входа.`, `Gate ${nd.part} fits no table of ${k} inputs.`, [nd.part]);
    acc.sort((a, b) => leafFlow(a) - leafFlow(b) || leafDepth(a) - leafDepth(b) || a.length - b.length || a.join(',').localeCompare(b.join(',')));
    const chosen = acc[0];
    best.set(n, chosen);
    flow.set(n, 1 + leafFlow(chosen));
    depth.set(n, 1 + leafDepth(chosen));
    // The node itself is a cut for the nodes above it (it becomes a table output).
    cuts.set(n, [[n], ...acc.slice(0, MAX_CUTS - 1)]);
  }

  // The cover: from the outputs back to the inputs.
  const need: number[] = [];
  const inCover = new Set<number>();
  const want = (n: number) => { if (nodes[n].k === 'gate' && !inCover.has(n)) { inCover.add(n); need.push(n); } };
  for (const o of g.outs) want(o.node);
  for (let i = 0; i < need.length; i++) for (const l of best.get(need[i])!) want(l);
  const coverOrder = order.filter((n) => inCover.has(n));

  // Names of signals: inputs by port, table outputs by the output they drive or the gate pin they replace.
  const outName = new Map<number, string>();
  for (const o of g.outs) if (!outName.has(o.node)) outName.set(o.node, o.name);
  const sigName = (n: number): string => {
    const nd = nodes[n];
    if (nd.k === 'pi') return nd.name;
    if (nd.k === 'const') return String(nd.v);
    return outName.get(n) ?? nd.name;
  };
  const lutId = new Map<number, string>();
  coverOrder.forEach((n, i) => lutId.set(n, `L${i + 1}`));
  const piIndex = new Map(g.ins.map((x, i) => [x.node, i]));
  const luts: Lut[] = coverOrder.map((n) => {
    const nd = nodes[n] as Extract<Node, { k: 'gate' }>;
    // Inputs of the circuit first in port order, then other tables in signal order.
    const leaves = [...best.get(n)!].sort((a, b) => (piIndex.has(a) ? piIndex.get(a)! : 1e6 + coverOrder.indexOf(a)) - (piIndex.has(b) ? piIndex.get(b)! : 1e6 + coverOrder.indexOf(b)));
    const covers = new Set<string>();
    const table = Array.from({ length: 1 << leaves.length }, (_, a) => {
      const memo = new Map<number, number>();
      leaves.forEach((l, j) => memo.set(l, (a >> j) & 1));
      const ev = (m: number): number => {
        const got = memo.get(m);
        if (got !== undefined) return got;
        const x = nodes[m];
        let v: number;
        if (x.k === 'const') v = x.v;
        else if (x.k === 'pi') v = fail('fpga-internal', `Вход ${x.name} не попал в таблицу.`, `Input ${x.name} is missing from a table.`);
        else { covers.add(x.part); v = x.fn(x.ins.map(ev)) & 1; }
        memo.set(m, v);
        return v;
      };
      return ev(n);
    });
    return { id: lutId.get(n)!, signal: sigName(n), part: nd.part, inputs: leaves.map(sigName), table, covers: [...covers].sort(), level: depth.get(n)! };
  });
  const from = (n: number) => (lutId.get(n) ?? sigName(n));
  return {
    k,
    luts,
    inputs: g.ins.map((x) => x.name),
    outputs: g.outs.map((o) => ({ name: o.name, from: from(o.node) })),
    depth: luts.reduce((a, l) => Math.max(a, l.level), 0),
  };
}

// ── the mapped netlist as a circuit ──

/**
 * The mapped netlist as a circuit of the engine: every table is a ROM with a
 * 4-bit address and one-bit words (the LUT4 as a 16 × 1 ROM), its address
 * gathered by a merger from the table's input signals, unused address bits
 * tied to 0. Ports keep the names and widths of the original chip.
 */
export function lutCircuit(m: Mapping, original: ChipDef): CircuitFile {
  const parts: Part[] = [];
  const wires: Wire[] = [];
  const src = new Map<string, string>();
  for (const p of original.inputs) {
    const w = p.width ?? 1;
    if (w === 1) { src.set(p.name, p.name); continue; }
    parts.push({ id: `in_${p.name}`, type: 'split', width: w, params: { parts: Array(w).fill(1) } });
    wires.push([p.name, `in_${p.name}.a`]);
    for (let b = 0; b < w; b++) src.set(`${p.name}[${b}]`, `in_${p.name}.y${b}`);
  }
  let consts = 0;
  const signal = (s: string): string => {
    const lut = m.luts.find((l) => l.id === s || l.signal === s);
    if (lut) return `${lut.id}.d`;
    if (s === '0' || s === '1') { const id = `k${consts++}`; parts.push({ id, type: 'const', params: { value: Number(s) } }); return `${id}.y`; }
    const p = src.get(s);
    if (!p) fail('fpga-internal', `Сигнал ${s} не найден.`, `Signal ${s} was not found.`);
    return p!;
  };
  for (const l of m.luts) {
    const data = Array.from({ length: 16 }, (_, a) => l.table[a & ((1 << l.inputs.length) - 1)]);
    parts.push({ id: l.id, type: 'rom', width: 1, params: { addr: 4, data } });
    parts.push({ id: `${l.id}_addr`, type: 'merge', params: { parts: [1, 1, 1, 1] } });
    wires.push([`${l.id}_addr.y`, `${l.id}.a`]);
  }
  for (const l of m.luts) for (let j = 0; j < 4; j++) wires.push([j < l.inputs.length ? signal(l.inputs[j]) : signal('0'), `${l.id}_addr.a${j}`]);
  for (const p of original.outputs) {
    const w = p.width ?? 1;
    if (w === 1) {
      const from = m.outputs.find((o) => o.name === p.name)!.from;
      const s = signal(from);
      // A port joined straight to an input needs a part between them.
      if (!s.includes('.')) { parts.push({ id: `buf_${p.name}`, type: 'buf' }); wires.push([s, `buf_${p.name}.a`], [`buf_${p.name}.y`, p.name]); }
      else wires.push([s, p.name]);
      continue;
    }
    parts.push({ id: `out_${p.name}`, type: 'merge', params: { parts: Array(w).fill(1) } });
    wires.push([`out_${p.name}.y`, p.name]);
    for (let b = 0; b < w; b++) {
      const s = signal(m.outputs.find((o) => o.name === `${p.name}[${b}]`)!.from);
      if (!s.includes('.')) { const id = `buf_${p.name}_${b}`; parts.push({ id, type: 'buf' }); wires.push([s, `${id}.a`], [`${id}.y`, `out_${p.name}.a${b}`]); }
      else wires.push([s, `out_${p.name}.a${b}`]);
    }
  }
  const id = `${original.id}_luts`;
  return { schema: CIRCUIT_SCHEMA, main: id, chips: [{ id, inputs: original.inputs, outputs: original.outputs, parts, wires }] };
}

// ── the check ──

export interface FpgaCheck {
  pass: boolean;
  mapping?: Mapping;
  /** The check of the mapped netlist against the spec. */
  result?: CheckResult;
  /** Why the check failed, a full sentence. */
  message?: { ru: string; en: string };
  parts?: string[];
}

/**
 * Maps `chip` onto k-input tables and checks that the mapped netlist passes
 * the same tests as the original (the spec without its palette limits, which
 * concern the learner's parts) and uses at most `maxLuts` tables.
 */
export function checkFpga(file: CircuitFile, chip: string, spec: ChipSpec, o: { k?: number; maxLuts: number; seed?: string; library?: Library }): FpgaCheck {
  let mapping: Mapping;
  try {
    mapping = mapToLuts(file, chip, { k: o.k, library: o.library });
  } catch (e) {
    const info = (e as LogicError).info;
    if (!info) throw e;
    return { pass: false, message: info.message, parts: info.parts };
  }
  const def = file.chips.find((c) => c.id === chip)!;
  const lutFile = lutCircuit(mapping, def);
  const result = checkChip(lutFile, lutFile.main, { ...spec, constraints: { noBusConflicts: true } }, { seed: o.seed });
  if (!result.pass) {
    const why = result.mismatch?.message ?? result.error?.message ?? result.violations[0]?.message;
    return { pass: false, mapping, result, message: { ru: `Схема, разложенная по таблицам, не прошла проверку. ${why?.ru ?? ''}`.trim(), en: `The circuit mapped onto tables did not pass the check. ${why?.en ?? ''}`.trim() } };
  }
  const n = mapping.luts.length;
  if (n > o.maxLuts) {
    return {
      pass: false, mapping, result,
      message: {
        ru: `Схема, разложенная по таблицам, проходит все тесты, но занимает таблиц: ${n}, а задание разрешает не больше ${o.maxLuts}. Посмотрите во вкладке «ПЛИС», какие таблицы получились лишними.`,
        en: `The circuit mapped onto tables passes every test, but it takes ${n} tables, and the task allows at most ${o.maxLuts}. Look at the “FPGA” tab to see which tables are extra.`,
      },
    };
  }
  return { pass: true, mapping, result };
}

// ── placement and routing on a grid ──

export interface Site { col: number; row: number }

export interface Route {
  from: string;
  to: string;
  /** The switch boxes the wire passes, in order: corners of the grid, corner (i, j) being the top left corner of block (i, j). */
  switches: Site[];
  length: number;
}

export interface Placement {
  cols: number;
  rows: number;
  /** Site of every table. */
  at: Record<string, Site>;
  /** Pads: inputs at column -1, outputs at column `cols`, rows spread along the edge. */
  pads: Record<string, Site>;
  routes: Route[];
  /** Switch boxes passed by all wires together. */
  length: number;
  /** The longest path from an input pad to an output pad: tables and switch boxes on it. */
  critical: { luts: number; switches: number };
}

/** Corners on one side of a block or a pad that a wire may leave or enter by. */
function sideCorners(s: Site, side: 'left' | 'right', cols: number): Site[] {
  if (s.col < 0) return [{ col: 0, row: Math.round(s.row + 0.5) }];
  if (s.col >= cols) return [{ col: cols, row: Math.round(s.row + 0.5) }];
  const col = side === 'right' ? s.col + 1 : s.col;
  return [{ col, row: s.row }, { col, row: s.row + 1 }];
}

/**
 * The switch boxes of a wire from block (or pad) a to block b: it leaves a by
 * the side that faces b, runs along the channel of its row of corners, then
 * along the column of corners, and enters b by the side that faces a.
 */
export function pathOf(a: Site, b: Site, cols: number): Site[] {
  const right = b.col >= a.col;
  const starts = sideCorners(a, right ? 'right' : 'left', cols);
  const ends = sideCorners(b, b.col > a.col ? 'left' : 'right', cols);
  let best: [Site, Site] = [starts[0], ends[0]];
  for (const x of starts) for (const y of ends) if (Math.abs(x.row - y.row) + Math.abs(x.col - y.col) < Math.abs(best[0].row - best[1].row) + Math.abs(best[0].col - best[1].col)) best = [x, y];
  const [p, q] = best;
  const out: Site[] = [{ ...p }];
  let c = p.col, r = p.row;
  while (c !== q.col) { c += Math.sign(q.col - c); out.push({ col: c, row: r }); }
  while (r !== q.row) { r += Math.sign(q.row - r); out.push({ col: c, row: r }); }
  return out;
}

function connections(m: Mapping): { from: string; to: string }[] {
  const lutOf = new Map(m.luts.map((l) => [l.signal, l.id]));
  const out: { from: string; to: string }[] = [];
  for (const l of m.luts) for (const s of l.inputs) if (s !== '0' && s !== '1') out.push({ from: lutOf.get(s) ?? `in:${s}`, to: l.id });
  for (const o of m.outputs) if (o.from !== '0' && o.from !== '1') out.push({ from: m.luts.some((l) => l.id === o.from) ? o.from : `in:${o.from}`, to: `out:${o.name}` });
  return out;
}

/** Routes every connection of a placement and measures the wires and the longest path. */
export function routePlacement(m: Mapping, cols: number, rows: number, at: Record<string, Site>): Placement {
  const pads: Record<string, Site> = {};
  const spread = (names: string[], col: number) => names.forEach((n, i) => { pads[n] = { col, row: names.length <= 1 ? (rows - 1) / 2 : (i * (rows - 1)) / (names.length - 1) }; });
  spread(m.inputs.map((n) => `in:${n}`), -1);
  spread(m.outputs.map((o) => `out:${o.name}`), cols);
  const site = (id: string) => at[id] ?? pads[id];
  const routes: Route[] = connections(m).map(({ from, to }) => {
    const sw = pathOf(site(from), site(to), cols);
    return { from, to, switches: sw, length: sw.length };
  });
  // The longest path by switch boxes, then tables: a table adds one level.
  const arrive = new Map<string, { luts: number; switches: number }>();
  const better = (a: { luts: number; switches: number }, b?: { luts: number; switches: number }) => !b || a.switches + a.luts * 4 > b.switches + b.luts * 4;
  for (const n of m.inputs) arrive.set(`in:${n}`, { luts: 0, switches: 0 });
  for (const l of m.luts) {
    let worst: { luts: number; switches: number } | undefined;
    for (const r of routes.filter((x) => x.to === l.id)) { const s = arrive.get(r.from)!; const c = { luts: s.luts, switches: s.switches + r.length }; if (better(c, worst)) worst = c; }
    arrive.set(l.id, { luts: (worst?.luts ?? 0) + 1, switches: worst?.switches ?? 0 });
  }
  let critical = { luts: 0, switches: 0 };
  for (const r of routes.filter((x) => x.to.startsWith('out:'))) { const s = arrive.get(r.from)!; const c = { luts: s.luts, switches: s.switches + r.length }; if (better(c, critical)) critical = c; }
  return { cols, rows, at, pads, routes, length: routes.reduce((a, r) => a + r.length, 0), critical };
}

/**
 * Places the tables on a grid: by level (column) first, then swaps and moves
 * that shorten the total wire length until none helps. Deterministic.
 */
export function place(m: Mapping, size?: { cols: number; rows: number }): Placement {
  const byLevel = new Map<number, Lut[]>();
  for (const l of m.luts) byLevel.set(l.level, [...(byLevel.get(l.level) ?? []), l]);
  const cols = size?.cols ?? Math.max(3, m.depth + 1);
  const rows = size?.rows ?? Math.max(3, Math.max(...[...byLevel.values()].map((x) => x.length), 1) + 1);
  if (cols * rows < m.luts.length) fail('fpga-full', `На кристалле ${cols} × ${rows} блоков не помещается ${m.luts.length} таблиц.`, `A die of ${cols} × ${rows} blocks cannot hold ${m.luts.length} tables.`);
  const at: Record<string, Site> = {};
  const used = new Set<string>();
  const k = (s: Site) => `${s.col},${s.row}`;
  for (const [lvl, list] of [...byLevel].sort((a, b) => a[0] - b[0])) {
    list.forEach((l, i) => {
      let s: Site = { col: Math.min(cols - 1, lvl - 1), row: Math.min(rows - 1, i + Math.floor((rows - list.length) / 2)) };
      for (let t = 0; used.has(k(s)); t++) s = { col: (s.col + Math.floor((s.row + 1) / rows)) % cols, row: (s.row + 1) % rows };
      at[l.id] = s;
      used.add(k(s));
    });
  }
  let cur = routePlacement(m, cols, rows, at);
  for (let pass = 0; pass < 20; pass++) {
    let improved = false;
    for (const l of m.luts) {
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const trial = moveLut(cur, m, l.id, { col: c, row: r });
        if (trial.length < cur.length) { cur = trial; improved = true; }
      }
    }
    if (!improved) break;
  }
  return cur;
}

/** Moves a table to another site (swapping with the table there, if any) and routes again: «мои ручные правки». */
export function moveLut(p: Placement, m: Mapping, id: string, to: Site): Placement {
  const at = { ...p.at };
  const from = at[id];
  if (!from) return p;
  const other = Object.keys(at).find((x) => x !== id && at[x].col === to.col && at[x].row === to.row);
  at[id] = { ...to };
  if (other) at[other] = { ...from };
  return routePlacement(m, p.cols, p.rows, at);
}
