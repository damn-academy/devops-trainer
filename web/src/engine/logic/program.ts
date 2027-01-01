// The compiled form of a flat netlist, shared by the event and cycle modes.
// Values live in slots (two Int32Arrays, value and defined masks); the first
// slots are the nets, then come private slots of drivers that share a net
// (a tri-state bus, resolved by a RESOLVE op) and, in event mode, the
// projected outputs of every op. Each cell is one op record in an Int32Array:
//
//   [op, width, nIn, nOut, a1, a2, in slots…, out slots…]
//
// a1 is the offset of the cell's state words, a2 a memory offset, a table
// index or a flag. `exec` runs one record; the cycle mode runs all of them in
// topological order in a tight loop, the event mode runs the records of
// cells whose inputs changed. Both modes therefore compute every primitive
// with the same code.

import { portWidth, type ChipModel } from './chip';
import type { Netlist } from './flatten';
import { PRIMS } from './primitives';
import { LogicError } from './types';
import { maskOf } from './values';

export const HDR = 6;

// Opcodes as local numeric constants: the hot loops compare against
// literals, which is several times faster than reading an imported object
// (measured in tests/logic-perf.test.ts). They equal `Op` in primitives.ts,
// and a test checks that.
const K_NOT = 1;
const K_BUF = 2;
const K_AND = 3;
const K_OR = 4;
const K_NAND = 5;
const K_NOR = 6;
const K_XOR = 7;
const K_XNOR = 8;
const K_TRI = 9;
const K_MUX = 10;
const K_DEC = 11;
const K_SPLIT = 12;
const K_MERGE = 13;
const K_DLATCH = 14;
const K_DFF = 15;
const K_ROM = 16;
const K_RAM = 17;
const K_CELEM = 18;
const K_TOFF = 19;
const K_FRED = 20;
const K_CNOT = 21;
const K_KBD = 22;
const K_FB = 23;
const K_BEHAV = 24;
const K_RESOLVE = 25;
export const OPCODES: Record<string, number> = { NOT: K_NOT, BUF: K_BUF, AND: K_AND, OR: K_OR, NAND: K_NAND, NOR: K_NOR, XOR: K_XOR, XNOR: K_XNOR, TRI: K_TRI, MUX: K_MUX, DEC: K_DEC, SPLIT: K_SPLIT, MERGE: K_MERGE, DLATCH: K_DLATCH, DFF: K_DFF, ROM: K_ROM, RAM: K_RAM, CELEM: K_CELEM, TOFF: K_TOFF, FRED: K_FRED, CNOT: K_CNOT, KBD: K_KBD, FB: K_FB, BEHAV: K_BEHAV, RESOLVE: K_RESOLVE };

export interface BehavRec {
  model: ChipModel;
  ins: Uint32Array;
  outs: Uint32Array;
  state: Uint32Array;
  inW: number[];
  outW: number[];
  /** Index of the clock among the inputs, or -1. */
  clk: number;
  /** Bit mask over inputs: which ones make the outputs combinational. */
  through: boolean[];
}

export interface Program {
  nl: Netlist;
  nNets: number;
  V: Int32Array;
  D: Int32Array;
  slotWidth: Int32Array;
  code: Int32Array;
  /** Offset of each op record. */
  opAt: Int32Array;
  /** Cell of each op, or -1 for a RESOLVE op. */
  opCell: Int32Array;
  /** Net of each RESOLVE op. */
  resolveNet: Int32Array;
  conflicts: Int32Array;
  /** Driver slots of each net. */
  drivers: number[][];
  /** Op of each cell, or -1 (sources, sinks). */
  cellOp: Int32Array;
  /** Output slot of each source cell (switch, button, clock, const), or -1. */
  cellSlot: Int32Array;
  /** Driver slot of each top-level input. */
  inputSlot: Int32Array;
  SV: Int32Array;
  SD: Int32Array;
  memV: Int32Array;
  memD: Int32Array;
  behav: BehavRec[];
  kbd: number[][];
  fb: { w: number; h: number; px: Uint8Array }[];
  /** Cell of each keyboard / framebuffer table entry. */
  kbdCell: number[];
  fbCell: number[];
  /** Event mode: projected slot → the driver slot it feeds (-1 if none). */
  realOf: Int32Array;
}

export interface CompileOptions {
  /** Event mode: every op writes projected outputs, applied after its delay. */
  event?: boolean;
}

const fail = (code: string, ru: string, en: string, parts?: string[]): never => {
  throw new LogicError({ code, message: { ru, en }, parts });
};

export function compile(nl: Netlist, opts: CompileOptions = {}): Program {
  const nNets = nl.nets.length;
  const widths: number[] = nl.nets.map((n) => n.width);
  const drivers: number[][] = nl.nets.map(() => []);
  const driverCount = new Int32Array(nNets);
  for (const inp of nl.inputs) driverCount[inp.net]++;
  for (const c of nl.cells) {
    const fam = PRIMS[c.type]?.family;
    if (fam === 'switch') {
      fail('switch-part', `Элемент ${c.path} — транзистор или питание; такие схемы моделируются в ключевом режиме.`, `Part ${c.path} is a transistor or a supply; such circuits run in switch mode.`, [c.path]);
    }
    c.ports.forEach((p, k) => { if (p.dir === 'out') driverCount[c.nets[k]]++; });
  }
  const newSlot = (w: number) => (widths.push(w), widths.length - 1);
  const driverSlot = (net: number): number => {
    const s = driverCount[net] > 1 ? newSlot(widths[net]) : net;
    drivers[net].push(s);
    return s;
  };
  const inputSlot = new Int32Array(nl.inputs.map((p) => driverSlot(p.net)));

  const code: number[] = [];
  const opAt: number[] = [];
  const opCell: number[] = [];
  const resolveNet: number[] = [];
  const cellOp = new Int32Array(nl.cells.length).fill(-1);
  const cellSlot = new Int32Array(nl.cells.length).fill(-1);
  let stateWords = 0;
  let memWords = 0;
  const behav: BehavRec[] = [];
  const kbd: number[][] = [];
  const kbdCell: number[] = [];
  const fb: Program['fb'] = [];
  const fbCell: number[] = [];
  const mems: { off: number; data: number[] }[] = [];
  const realOfList: [number, number][] = [];

  nl.cells.forEach((c, ci) => {
    const info = PRIMS[c.type];
    const ins: number[] = [];
    const outs: number[] = [];
    c.ports.forEach((p, k) => {
      if (p.dir === 'out') outs.push(driverSlot(c.nets[k]));
      else ins.push(c.nets[k]);
    });
    let op: number | undefined = info?.op;
    let a1 = 0;
    let a2 = 0;
    const width = c.ports.find((p) => p.dir === 'out')?.width ?? c.ports[0]?.width ?? 1;
    const params = c.part.params ?? {};
    if (c.model) {
      op = K_BEHAV;
      const m = c.model;
      const inW = m.inputs.map(portWidth);
      const outW = m.outputs.map(portWidth);
      const clk = m.clock ? m.inputs.findIndex((p) => p.name === m.clock) : -1;
      const seq = clk >= 0;
      const through = m.inputs.map((p, k) => k !== clk && (m.through ? m.through.includes(p.name) : !seq));
      const state = new Uint32Array(Math.max(1, m.state ?? 0));
      m.init?.(state);
      a2 = behav.length;
      behav.push({ model: m, ins: new Uint32Array(inW.length), outs: new Uint32Array(outW.length), state, inW, outW, clk, through });
      a1 = stateWords;
      stateWords += 2; // previous clock, "state unknown" flag
    } else if (info?.family === 'source') {
      cellSlot[ci] = outs[0];
      return;
    } else if (info?.family === 'sink' || op === undefined) {
      return;
    }
    switch (op) {
      case K_DFF: case K_DLATCH: case K_CELEM:
        a1 = stateWords; stateWords += 2;
        a2 = (params.en === true ? 1 : 0) | (params.rst === true ? 2 : 0);
        break;
      case K_RAM: case K_ROM: {
        const aw = typeof params.addr === 'number' ? params.addr : 4;
        a1 = stateWords; stateWords += 2;
        a2 = memWords;
        const data = Array.isArray(params.data) ? (params.data as number[]) : [];
        mems.push({ off: memWords, data });
        memWords += 1 << aw;
        break;
      }
      case K_DEC:
        a2 = params.en === true ? 1 : 0;
        break;
      case K_KBD:
        a1 = stateWords; stateWords += 2;
        a2 = kbd.length; kbd.push([]); kbdCell.push(ci);
        break;
      case K_FB: {
        a1 = stateWords; stateWords += 2;
        a2 = fb.length;
        const xb = typeof params.xbits === 'number' ? params.xbits : 6;
        const yb = typeof params.ybits === 'number' ? params.ybits : 6;
        const W = typeof params.w === 'number' ? params.w : 1 << xb;
        const H = typeof params.h === 'number' ? params.h : 1 << yb;
        fb.push({ w: W, h: H, px: new Uint8Array(W * H) }); fbCell.push(ci);
        break;
      }
    }
    let realOuts = outs;
    if (opts.event) {
      realOuts = outs.map((s) => { const p = newSlot(widths[s]); realOfList.push([p, s]); return p; });
    }
    cellOp[ci] = opAt.length;
    opAt.push(code.length);
    opCell.push(ci);
    resolveNet.push(-1);
    code.push(op, width, ins.length, realOuts.length, a1, a2, ...ins, ...realOuts);
  });

  // Resolution of shared nets.
  let nRes = 0;
  drivers.forEach((ds, net) => {
    if (ds.length < 2) return;
    opAt.push(code.length);
    opCell.push(-1);
    resolveNet.push(net);
    code.push(K_RESOLVE, widths[net], ds.length, 1, nRes++, 0, ...ds, net);
  });

  const nSlots = widths.length;
  const realOf = new Int32Array(nSlots).fill(-1);
  for (const [p, s] of realOfList) realOf[p] = s;
  const V = new Int32Array(nSlots);
  const D = new Int32Array(nSlots);
  // Everything starts unknown except nets nobody drives (Z).
  for (let s = 0; s < nSlots; s++) V[s] = maskOf(widths[s]);
  drivers.forEach((ds, net) => { if (ds.length === 0) V[net] = 0; });
  // Inputs of the circuit start at 0, as switches that are off.
  for (const s of inputSlot) { V[s] = 0; D[s] = -1; }
  const memV = new Int32Array(memWords);
  const memD = new Int32Array(memWords).fill(-1);
  for (const m of mems) m.data.forEach((x, i) => { memV[m.off + i] = x | 0; });
  const SV = new Int32Array(stateWords);
  const SD = new Int32Array(stateWords).fill(-1);
  // Constants and initial flip-flop values.
  nl.cells.forEach((c, ci) => {
    const params = c.part.params ?? {};
    const slot = cellSlot[ci];
    if (slot >= 0) {
      const v = c.type === 'const' || c.type === 'switch' ? Number(params.value ?? 0) : 0;
      V[slot] = v & maskOf(widths[slot]);
      D[slot] = -1;
    }
    const op = cellOp[ci];
    if (op >= 0) {
      const at = opAt[op];
      const kind = code[at];
      if (kind === K_DFF || kind === K_DLATCH || kind === K_CELEM) {
        const s = code[at + 4];
        const init = params.init;
        if (init === 'x') { SV[s] = -1; SD[s] = 0; } else SV[s] = Number(init ?? 0) | 0;
      }
    }
  });
  return {
    nl, nNets, V, D, slotWidth: Int32Array.from(widths), code: Int32Array.from(code), opAt: Int32Array.from(opAt), opCell: Int32Array.from(opCell),
    resolveNet: Int32Array.from(resolveNet), conflicts: new Int32Array(nRes), drivers, cellOp, cellSlot, inputSlot, SV, SD, memV, memD,
    behav, kbd, fb, kbdCell, fbCell, realOf,
  };
}

// Scratch results of the two-input helpers (no allocation in the hot loop).
let RV = 0;
let RD = 0;
function and2(v1: number, d1: number, v2: number, d2: number) {
  const zero = (d1 & ~v1) | (d2 & ~v2);
  const one = d1 & v1 & d2 & v2;
  RD = zero | one;
  RV = one | ~RD;
}
function xor2(v1: number, d1: number, v2: number, d2: number) {
  RD = d1 & d2;
  RV = ((v1 ^ v2) & RD) | ~RD;
}

/** Rising edge of a 1-bit clock input, remembering its previous value at state word `s`. */
function rising(P: Program, clkSlot: number, s: number): boolean {
  const V = P.V;
  const D = P.D;
  const now = D[clkSlot] & 1 ? V[clkSlot] & 1 : -1;
  const prev = P.SD[s] & 1 ? P.SV[s] & 1 : -1;
  P.SV[s] = now === 1 ? 1 : 0;
  P.SD[s] = now === -1 ? 0 : -1;
  return prev === 0 && now === 1;
}

/**
 * Runs the op record at `at`. `ev` is the event mode: sequential elements
 * detect clock edges themselves. In cycle mode they only show their state,
 * and `latch` updates it once per clock.
 */
export function exec(P: Program, at: number, ev: boolean): void {
  const c = P.code;
  const V = P.V;
  const D = P.D;
  const op = c[at];
  const w = c[at + 1];
  const nIn = c[at + 2];
  const i0 = at + HDR;
  const o0 = i0 + nIn;
  const m = w >= 32 ? -1 : (1 << w) - 1;
  switch (op) {
    case K_AND: case K_NAND: {
      let zero = 0;
      let one = -1;
      for (let k = 0; k < nIn; k++) { const s = c[i0 + k]; const v = V[s]; const d = D[s]; zero |= d & ~v; one &= d & v; }
      const dd = (zero | one) & m;
      const o = c[o0];
      D[o] = dd;
      V[o] = ((op === K_AND ? one : zero) | ~dd) & m;
      return;
    }
    case K_OR: case K_NOR: {
      let one = 0;
      let zero = -1;
      for (let k = 0; k < nIn; k++) { const s = c[i0 + k]; const v = V[s]; const d = D[s]; one |= d & v; zero &= d & ~v; }
      const dd = (zero | one) & m;
      const o = c[o0];
      D[o] = dd;
      V[o] = ((op === K_OR ? one : zero) | ~dd) & m;
      return;
    }
    case K_XOR: case K_XNOR: {
      let x = 0;
      let dd = -1;
      for (let k = 0; k < nIn; k++) { const s = c[i0 + k]; x ^= V[s]; dd &= D[s]; }
      if (op === K_XNOR) x = ~x;
      const o = c[o0];
      D[o] = dd & m;
      V[o] = ((x & dd) | ~dd) & m;
      return;
    }
    case K_NOT: {
      const s = c[i0]; const d = D[s]; const o = c[o0];
      D[o] = d & m;
      V[o] = ((~V[s] & d) | ~d) & m;
      return;
    }
    case K_BUF: {
      const s = c[i0]; const d = D[s]; const o = c[o0];
      D[o] = d & m;
      V[o] = (V[s] | ~d) & m;
      return;
    }
    case K_TRI: {
      const a = c[i0]; const e = c[i0 + 1]; const o = c[o0];
      if (D[e] & 1) {
        if (V[e] & 1) { D[o] = D[a] & m; V[o] = (V[a] | ~D[a]) & m; } else { D[o] = 0; V[o] = 0; }
      } else { D[o] = 0; V[o] = m; }
      return;
    }
    case K_MUX: {
      const k = nIn - 1;
      const ss = c[i0 + k];
      const sw = P.slotWidth[ss];
      const sm = (1 << sw) - 1;
      const o = c[o0];
      if ((D[ss] & sm) === sm) {
        const s = c[i0 + (V[ss] & sm)];
        D[o] = D[s] & m;
        V[o] = (V[s] | ~D[s]) & m;
      } else {
        const v0 = V[c[i0]];
        let dd = -1;
        for (let j = 0; j < k; j++) { const s = c[i0 + j]; dd &= D[s] & ~(V[s] ^ v0); }
        dd &= m;
        D[o] = dd;
        V[o] = (v0 & dd) | (~dd & m);
      }
      return;
    }
    case K_DEC: {
      const ss = c[i0];
      const sw = P.slotWidth[ss];
      const sm = (1 << sw) - 1;
      const nOut = c[at + 3];
      let state = (D[ss] & sm) === sm ? 1 : -1; // 1 decode, 0 all zero, -1 unknown
      if (c[at + 5] & 1) {
        const e = c[i0 + 1];
        if (!(D[e] & 1)) state = -1; else if (!(V[e] & 1)) state = 0;
      }
      const sel = V[ss] & sm;
      for (let j = 0; j < nOut; j++) {
        const o = c[o0 + j];
        if (state < 0) { D[o] = 0; V[o] = 1; } else { D[o] = 1; V[o] = state === 1 && j === sel ? 1 : 0; }
      }
      return;
    }
    case K_SPLIT: {
      const s = c[i0];
      const nOut = c[at + 3];
      let off = 0;
      for (let j = 0; j < nOut; j++) {
        const o = c[o0 + j];
        const ow = P.slotWidth[o];
        const om = ow >= 32 ? -1 : (1 << ow) - 1;
        V[o] = (V[s] >>> off) & om;
        D[o] = (D[s] >>> off) & om;
        off += ow;
      }
      return;
    }
    case K_MERGE: {
      let v = 0;
      let d = 0;
      let off = 0;
      for (let j = 0; j < nIn; j++) {
        const s = c[i0 + j];
        const iw = P.slotWidth[s];
        const im = iw >= 32 ? -1 : (1 << iw) - 1;
        v |= (V[s] & im) << off;
        d |= (D[s] & im) << off;
        off += iw;
      }
      const o = c[o0];
      V[o] = v & m;
      D[o] = d & m;
      return;
    }
    case K_DLATCH: {
      const s = c[at + 4];
      const dn = c[i0]; const e = c[i0 + 1];
      if (D[e] & 1) {
        if (V[e] & 1) { P.SV[s] = V[dn] | ~D[dn]; P.SD[s] = D[dn]; }
      } else {
        const same = P.SD[s] & D[dn] & ~(P.SV[s] ^ V[dn]);
        P.SD[s] = same;
        P.SV[s] = (P.SV[s] & same) | ~same;
      }
      const o = c[o0];
      V[o] = P.SV[s] & m;
      D[o] = P.SD[s] & m;
      return;
    }
    case K_CELEM: {
      const s = c[at + 4];
      const a = c[i0]; const b = c[i0 + 1];
      const eq = D[a] & D[b] & ~(V[a] ^ V[b]);
      P.SV[s] = (P.SV[s] & ~eq) | (V[a] & eq);
      P.SD[s] = P.SD[s] | eq;
      const o = c[o0];
      V[o] = (P.SV[s] | ~P.SD[s]) & m;
      D[o] = P.SD[s] & m;
      return;
    }
    case K_DFF: {
      const s = c[at + 4];
      if (ev && rising(P, c[i0 + 1], s + 1)) latchOp(P, at);
      const o = c[o0];
      V[o] = P.SV[s] & m;
      D[o] = P.SD[s] & m;
      return;
    }
    case K_ROM: case K_RAM: {
      if (op === K_RAM && ev && rising(P, c[i0 + 3], c[at + 4])) latchOp(P, at);
      const a = c[i0];
      const aw = P.slotWidth[a];
      const am = aw >= 32 ? -1 : (1 << aw) - 1;
      const o = c[o0];
      if ((D[a] & am) === am) {
        const k = c[at + 5] + (V[a] & am);
        V[o] = P.memV[k] & m;
        D[o] = P.memD[k] & m;
      } else { V[o] = m; D[o] = 0; }
      return;
    }
    case K_TOFF: {
      const a = c[i0]; const b = c[i0 + 1]; const cc = c[i0 + 2];
      and2(V[a], D[a], V[b], D[b]);
      xor2(RV, RD, V[cc], D[cc]);
      const oa = c[o0]; const ob = c[o0 + 1]; const oc = c[o0 + 2];
      V[oa] = (V[a] | ~D[a]) & 1; D[oa] = D[a] & 1;
      V[ob] = (V[b] | ~D[b]) & 1; D[ob] = D[b] & 1;
      V[oc] = RV & 1; D[oc] = RD & 1;
      return;
    }
    case K_FRED: {
      const cc = c[i0]; const a = c[i0 + 1]; const b = c[i0 + 2];
      const oc = c[o0]; const oa = c[o0 + 1]; const ob = c[o0 + 2];
      V[oc] = (V[cc] | ~D[cc]) & 1; D[oc] = D[cc] & 1;
      const va = V[a] | ~D[a]; const vb = V[b] | ~D[b];
      if (D[cc] & 1) {
        const sw = V[cc] & 1;
        V[oa] = (sw ? vb : va) & 1; D[oa] = (sw ? D[b] : D[a]) & 1;
        V[ob] = (sw ? va : vb) & 1; D[ob] = (sw ? D[a] : D[b]) & 1;
      } else {
        const same = D[a] & D[b] & ~(va ^ vb) & 1;
        V[oa] = (va & same) | (~same & 1); D[oa] = same;
        V[ob] = V[oa]; D[ob] = same;
      }
      return;
    }
    case K_CNOT: {
      const a = c[i0]; const b = c[i0 + 1];
      xor2(V[a], D[a], V[b], D[b]);
      const oa = c[o0]; const ob = c[o0 + 1];
      V[oa] = (V[a] | ~D[a]) & 1; D[oa] = D[a] & 1;
      V[ob] = RV & 1; D[ob] = RD & 1;
      return;
    }
    case K_KBD: {
      if (ev && rising(P, c[i0 + 1], c[at + 4])) latchOp(P, at);
      const q = P.kbd[c[at + 5]];
      const od = c[o0]; const oa = c[o0 + 1];
      V[od] = q.length ? q[0] & 255 : 0; D[od] = 255;
      V[oa] = q.length ? 1 : 0; D[oa] = 1;
      return;
    }
    case K_FB: {
      if (ev && rising(P, c[i0 + 4], c[at + 4])) latchOp(P, at);
      return;
    }
    case K_BEHAV: {
      const b = P.behav[c[at + 5]];
      const s = c[at + 4];
      if (ev && b.clk >= 0 && rising(P, c[i0 + b.clk], s)) latchOp(P, at);
      let known = P.SV[s + 1] === 0;
      for (let k = 0; k < nIn; k++) {
        const sl = c[i0 + k];
        const wm = b.inW[k] >= 32 ? -1 : (1 << b.inW[k]) - 1;
        if (b.through[k] && (D[sl] & wm) !== wm) known = false;
        b.ins[k] = V[sl] & wm & D[sl];
      }
      // A level-sensitive model (a latch: `tick` without a clock) follows its inputs at every evaluation.
      if (known && b.clk < 0 && b.model.tick) b.model.tick(b.ins, b.state);
      if (known) b.model.comb(b.ins, b.outs, b.state);
      const nOut = c[at + 3];
      for (let k = 0; k < nOut; k++) {
        const o = c[o0 + k];
        const wm = b.outW[k] >= 32 ? -1 : (1 << b.outW[k]) - 1;
        if (known) { V[o] = b.outs[k] & wm; D[o] = wm; } else { V[o] = wm; D[o] = 0; }
      }
      return;
    }
    case K_RESOLVE: {
      let any0 = 0; let any1 = 0; let anyX = 0;
      for (let k = 0; k < nIn; k++) { const s = c[i0 + k]; const v = V[s]; const d = D[s]; any0 |= d & ~v; any1 |= d & v; anyX |= ~d & v; }
      const conflict = any0 & any1 & m;
      const x = anyX | conflict;
      const o = c[o0];
      V[o] = (any1 | x) & m;
      D[o] = (any0 | any1) & ~x & m;
      P.conflicts[c[at + 4]] = conflict;
      return;
    }
  }
}

/** The clock edge of one sequential op: capture inputs into state or memory. */
export function latchOp(P: Program, at: number): void {
  const c = P.code;
  const V = P.V;
  const D = P.D;
  const op = c[at];
  const i0 = at + HDR;
  const w = c[at + 1];
  const m = w >= 32 ? -1 : (1 << w) - 1;
  switch (op) {
    case K_DFF: {
      const s = c[at + 4];
      const flags = c[at + 5];
      const dn = c[i0];
      let k = i0 + 2;
      let load = 1; // 1 load, 0 hold, -1 unknown
      if (flags & 1) { const en = c[k++]; load = D[en] & 1 ? V[en] & 1 : -1; }
      if (load === 1) {
        P.SV[s] = (V[dn] | ~D[dn]) & m;
        P.SD[s] = D[dn] & m;
      } else if (load === -1) {
        const same = P.SD[s] & D[dn] & ~(P.SV[s] ^ V[dn]);
        P.SV[s] = ((P.SV[s] & same) | ~same) & m;
        P.SD[s] = same & m;
      }
      if (flags & 2) {
        const r = c[k];
        if (D[r] & 1) { if (V[r] & 1) { P.SV[s] = 0; P.SD[s] = -1; } } else { const z = P.SD[s] & ~P.SV[s]; P.SD[s] = z; P.SV[s] = ~z & m; }
      }
      return;
    }
    case K_RAM: {
      const a = c[i0]; const din = c[i0 + 1]; const we = c[i0 + 2];
      const aw = P.slotWidth[a];
      const am = aw >= 32 ? -1 : (1 << aw) - 1;
      if (!(D[we] & 1) || !(V[we] & 1)) return;
      if ((D[a] & am) !== am) return;
      const k = c[at + 5] + (V[a] & am);
      P.memV[k] = V[din] & m;
      P.memD[k] = D[din] & m;
      return;
    }
    case K_KBD: {
      const rd = c[i0];
      if (D[rd] & V[rd] & 1) P.kbd[c[at + 5]].shift();
      return;
    }
    case K_FB: {
      const x = c[i0]; const y = c[i0 + 1]; const col = c[i0 + 2]; const we = c[i0 + 3];
      if (!(D[we] & V[we] & 1)) return;
      const f = P.fb[c[at + 5]];
      const xm = (1 << P.slotWidth[x]) - 1; const ym = (1 << P.slotWidth[y]) - 1; const cm = (1 << P.slotWidth[col]) - 1;
      if ((D[x] & xm) !== xm || (D[y] & ym) !== ym || (D[col] & cm) !== cm) return;
      const X = V[x] & xm; const Y = V[y] & ym;
      if (X < f.w && Y < f.h) f.px[Y * f.w + X] = V[col] & cm;
      return;
    }
    case K_BEHAV: {
      const b = P.behav[c[at + 5]];
      const s = c[at + 4];
      if (!b.model.tick) return;
      const nIn = c[at + 2];
      let ok = true;
      for (let k = 0; k < nIn; k++) {
        if (k === b.clk) continue;
        const sl = c[i0 + k];
        const wm = b.inW[k] >= 32 ? -1 : (1 << b.inW[k]) - 1;
        if ((D[sl] & wm) !== wm) ok = false;
        b.ins[k] = V[sl] & wm & D[sl];
      }
      if (ok) b.model.tick(b.ins, b.state);
      P.SV[s + 1] = ok ? 0 : 1;
      return;
    }
  }
}

/** Slots an op reads, and the subset it reads combinationally (for ordering). */
export function opInputs(P: Program, op: number): { all: number[]; comb: number[] } {
  const at = P.opAt[op];
  const c = P.code;
  const nIn = c[at + 2];
  const all = Array.from(c.subarray(at + HDR, at + HDR + nIn));
  switch (c[at]) {
    case K_DFF: case K_KBD: case K_FB: return { all, comb: [] };
    case K_RAM: return { all, comb: [all[0]] };
    case K_BEHAV: {
      const b = P.behav[c[at + 5]];
      return { all, comb: all.filter((_, k) => b.through[k]) };
    }
    default: return { all, comb: all };
  }
}

export function opOutputs(P: Program, op: number): number[] {
  const at = P.opAt[op];
  const c = P.code;
  const nIn = c[at + 2];
  return Array.from(c.subarray(at + HDR + nIn, at + HDR + nIn + c[at + 3]));
}

export const isSeqOp = (op: number): boolean => op === K_DFF || op === K_RAM || op === K_KBD || op === K_FB || op === K_BEHAV;

/**
 * Runs op records in the given order: the cycle mode's hot loop. Two-input
 * gates and inverters, most of a gate-level processor, are computed inline;
 * everything else goes through `exec`, so the results are the same.
 */
export function runOrder(P: Program, order: Int32Array): void {
  const c = P.code;
  const V = P.V;
  const D = P.D;
  const n = order.length;
  for (let k = 0; k < n; k++) {
    const at = order[k];
    const op = c[at];
    if (op <= K_XNOR && c[at + 2] <= 2) {
      const w = c[at + 1];
      const m = w >= 32 ? -1 : (1 << w) - 1;
      const s1 = c[at + HDR];
      const v1 = V[s1];
      const d1 = D[s1];
      if (op === K_NOT) { const o = c[at + HDR + 1]; D[o] = d1 & m; V[o] = ((~v1 & d1) | ~d1) & m; continue; }
      if (op === K_BUF) { const o = c[at + HDR + 1]; D[o] = d1 & m; V[o] = (v1 | ~d1) & m; continue; }
      const s2 = c[at + HDR + 1];
      const v2 = V[s2];
      const d2 = D[s2];
      const o = c[at + HDR + 2];
      let dd: number;
      let one: number;
      switch (op) {
        case K_AND: case K_NAND: {
          const zero = (d1 & ~v1) | (d2 & ~v2);
          one = d1 & v1 & d2 & v2;
          dd = (zero | one) & m;
          V[o] = ((op === K_AND ? one : zero) | ~dd) & m;
          break;
        }
        case K_OR: case K_NOR: {
          one = (d1 & v1) | (d2 & v2);
          const zero = d1 & ~v1 & d2 & ~v2;
          dd = (zero | one) & m;
          V[o] = ((op === K_OR ? one : zero) | ~dd) & m;
          break;
        }
        default: {
          dd = d1 & d2 & m;
          const x = op === K_XOR ? v1 ^ v2 : ~(v1 ^ v2);
          V[o] = ((x & dd) | ~dd) & m;
        }
      }
      D[o] = dd;
      continue;
    }
    exec(P, at, false);
  }
}
