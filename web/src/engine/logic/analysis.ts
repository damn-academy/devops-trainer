// Measurements of a circuit: parts, CMOS transistors, and the critical path
// (the longest chain of gates between inputs or registers and outputs or
// registers), both as a number of gate levels and as a sum of delays.

import type { Netlist } from './flatten';
import { PRIMS, transistors } from './primitives';
import { compile, opInputs, opOutputs } from './program';
import type { ChipDef } from './types';

export interface PathInfo {
  /** Gate levels on the longest path. */
  depth: number;
  /** Sum of delays on the slowest path. */
  delay: number;
  /** Parts on the slowest path, from its start to its end. */
  path: string[];
  /** The circuit has a combinational loop, so no path length is defined. */
  loop: boolean;
}

/** Parts that count against a limit: everything except I/O devices. */
export function countParts(def: ChipDef): number {
  return def.parts.filter((p) => {
    const fam = PRIMS[p.type]?.family;
    return fam !== 'source' && fam !== 'sink';
  }).length;
}

export function countTransistors(nl: Netlist): number {
  let n = 0;
  for (const c of nl.cells) n += c.model ? ((c.model as { transistors?: number }).transistors ?? 0) : transistors(c.part);
  return n;
}

export function criticalPath(nl: Netlist): PathInfo {
  const P = compile(nl);
  const nOps = P.opAt.length;
  const writer = new Int32Array(P.V.length).fill(-1);
  for (let op = 0; op < nOps; op++) for (const s of opOutputs(P, op)) writer[s] = op;
  const preds: number[][] = Array.from({ length: nOps }, (_, op) => [...new Set(opInputs(P, op).comb.map((s) => writer[s]).filter((w) => w >= 0))]);
  const cost = (op: number) => {
    const ci = P.opCell[op];
    if (ci < 0) return { lv: 0, dl: 0 };
    const c = nl.cells[ci];
    const fam = PRIMS[c.type]?.family;
    if (fam === 'wiring') return { lv: 0, dl: c.delay };
    // A register output starts a path: its clock-to-output time is not a gate level.
    if (c.type === 'dff' || c.type === 'keyboard' || c.type === 'framebuffer' || c.model?.clock) return { lv: 0, dl: 0 };
    return { lv: 1, dl: c.delay };
  };
  const lv = new Int32Array(nOps).fill(-1);
  const dl = new Float64Array(nOps).fill(-1);
  const from = new Int32Array(nOps).fill(-1);
  const state = new Uint8Array(nOps);
  let loop = false;
  const visit = (root: number) => {
    const stack: [number, number][] = [[root, 0]];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [op, i] = top;
      if (i === 0) {
        if (state[op] === 2) { stack.pop(); continue; }
        state[op] = 1;
      }
      if (i < preds[op].length) {
        top[1]++;
        const p = preds[op][i];
        if (state[p] === 1) { loop = true; continue; }
        if (state[p] === 0) stack.push([p, 0]);
        continue;
      }
      const c = cost(op);
      let bl = 0;
      let bd = 0;
      let bf = -1;
      for (const p of preds[op]) {
        if (state[p] !== 2) continue;
        if (lv[p] > bl) bl = lv[p];
        if (dl[p] > bd) { bd = dl[p]; bf = p; }
      }
      lv[op] = bl + c.lv;
      dl[op] = bd + c.dl;
      from[op] = bf;
      state[op] = 2;
      stack.pop();
    }
  };
  for (let op = 0; op < nOps; op++) visit(op);
  if (loop) return { depth: 0, delay: 0, path: [], loop: true };
  let end = -1;
  let depth = 0;
  for (let op = 0; op < nOps; op++) {
    if (lv[op] > depth) depth = lv[op];
    if (end < 0 || dl[op] > dl[end]) end = op;
  }
  const path: string[] = [];
  for (let op = end; op >= 0; op = from[op]) if (P.opCell[op] >= 0) path.unshift(nl.cells[P.opCell[op]].path);
  return { depth, delay: end >= 0 ? dl[end] : 0, path, loop: false };
}
