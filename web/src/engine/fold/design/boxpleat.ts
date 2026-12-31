// Box pleating (Lang, Origami Design Secrets, ch. 12; the uniaxial box
// pleating of Lang and the 22.5° designs of the Japanese school): all creases
// lie on a square grid and its 45° diagonals. A flap of length L becomes a
// square of half-side L round its leaf point, and rivers become square rings,
// so the packing condition uses the Chebyshev distance:
// max(|dx|, |dy|) ≥ u·d_ij, with u grid cells per tree unit.

import { cheb, packingReport } from './packing';
import { leafPairs, leaves } from './tree';
import type { LeafPlacement, PackingReport, Tree, Vec } from './types';

/** Placement in grid cells (integers 0..N) → placement on the unit sheet. */
export function gridToSheet(place: LeafPlacement, n: number): LeafPlacement {
  return Object.fromEntries(Object.entries(place).map(([k, v]) => [k, [v[0] / n, v[1] / n] as Vec]));
}

/** The report of a grid placement at `unit` cells per tree unit (overlaps, active pairs), in grid units. */
export function gridReport(t: Tree, place: LeafPlacement, n: number, unit: number): PackingReport & { unit: number; sheetScale: number } {
  const r = packingReport(t, gridToSheet(place, n), unit / n, 'cheb');
  const outside = leaves(t).filter((id) => {
    const q = place[id];
    return !q || q[0] < 0 || q[1] < 0 || q[0] > n || q[1] > n || !Number.isInteger(q[0]) || !Number.isInteger(q[1]);
  });
  return { ...r, outside, unit, sheetScale: unit / n };
}

/** The largest unit (in steps of `step`) for which the placement has no overlaps. */
export function bestUnit(t: Tree, place: LeafPlacement, step = 0.5): number {
  let u = Infinity;
  for (const p of leafPairs(t)) u = Math.min(u, cheb(place[p.a], place[p.b]) / p.d);
  return Math.floor(u / step + 1e-9) * step;
}

/**
 * Search for a grid placement with `unit` cells per tree unit: backtracking
 * over grid vertices, boundary first (flaps from the edge of the sheet use
 * less paper), with a node budget. Returns null when none is found.
 */
export function gridPlace(t: Tree, n: number, unit: number, budget = 200000): LeafPlacement | null {
  const ids = leaves(t);
  const pairs = leafPairs(t);
  const d = new Map<string, number>();
  for (const p of pairs) { d.set(`${p.a}|${p.b}`, p.d); d.set(`${p.b}|${p.a}`, p.d); }
  const cand: Vec[] = [];
  for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) cand.push([x, y]);
  const edgeDist = (p: Vec) => Math.min(p[0], p[1], n - p[0], n - p[1]);
  const corner = (p: Vec) => (p[0] === 0 || p[0] === n) && (p[1] === 0 || p[1] === n);
  cand.sort((a, b) => edgeDist(a) - edgeDist(b) || Number(corner(b)) - Number(corner(a)) || a[1] - b[1] || a[0] - b[0]);
  // most constrained leaves first: the longest leaf edges
  const order = [...ids].sort((a, b) => sumD(b) - sumD(a));
  function sumD(id: string) { return pairs.filter((p) => p.a === id || p.b === id).reduce((s, p) => s + p.d, 0); }
  const P: LeafPlacement = {};
  let nodes = 0;
  const ok = (id: string, q: Vec) => {
    for (const o of order) {
      if (!(o in P)) continue;
      if (cheb(P[o], q) < unit * d.get(`${id}|${o}`)! - 1e-9) return false;
    }
    return true;
  };
  const rec = (k: number): boolean => {
    if (k === order.length) return true;
    if (++nodes > budget) return false;
    for (const q of cand) {
      if (!ok(order[k], q)) continue;
      P[order[k]] = q;
      if (rec(k + 1)) return true;
      delete P[order[k]];
    }
    return false;
  };
  return rec(0) ? { ...P } : null;
}

/** The largest unit (steps of 0.5 up to `maxUnit`) for which gridPlace finds a placement. */
export function maxGridUnit(t: Tree, n: number, budget = 60000): { unit: number; placement: LeafPlacement | null } {
  let best: { unit: number; placement: LeafPlacement | null } = { unit: 0, placement: null };
  for (let u = 0.5; u <= n; u += 0.5) {
    const p = gridPlace(t, n, u, budget);
    if (!p) break;
    best = { unit: u, placement: p };
  }
  return best;
}

/** Grid lines of an N×N box-pleating grid with 45° diagonals, and optionally the 22.5° lines through the grid vertices on the edges. */
export function gridLines(n: number, with225 = false): { a: Vec; b: Vec; kind: 'grid' | 'diag' | 'd225' }[] {
  const out: { a: Vec; b: Vec; kind: 'grid' | 'diag' | 'd225' }[] = [];
  for (let i = 1; i < n; i++) {
    out.push({ a: [i / n, 0], b: [i / n, 1], kind: 'grid' });
    out.push({ a: [0, i / n], b: [1, i / n], kind: 'grid' });
  }
  out.push({ a: [0, 0], b: [1, 1], kind: 'diag' }, { a: [1, 0], b: [0, 1], kind: 'diag' });
  if (with225) {
    const tan = Math.tan(Math.PI / 8);
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [1, 0, -1, 1], [1, 1, -1, -1], [0, 1, 1, -1]] as const) {
      out.push({ a: [cx, cy], b: [cx + sx, cy + sy * tan], kind: 'd225' });
      out.push({ a: [cx, cy], b: [cx + sx * tan, cy + sy], kind: 'd225' });
    }
  }
  return out;
}
