// Circle and river packing (Lang, Origami Design Secrets, ch. 10–11; the
// circle/river method of Toshiyuki Meguro). Every leaf i of the tree stands
// at a point p_i of the square. The base exists with scale m when for every
// pair of leaves the distance on paper is at least m times their distance
// along the tree: |p_i − p_j| ≥ m·d_ij. The largest such m for a placement
// is its scale; pairs where equality holds are the active paths.

import { dist as euclid, sub } from './geom';
import { leafEdge, leafPairs, leaves, pathsFrom } from './tree';
import type { LeafPlacement, PackingReport, Tree, Vec } from './types';

/** Relative tolerance of "touching" (active) pairs. */
export const ACTIVE_TOL = 1e-3;

/** Distance on paper: Euclidean for circle packing, Chebyshev (squares) for box pleating. */
export type Metric = 'euclid' | 'cheb';
export const cheb = (a: Vec, b: Vec): number => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const metricFn = (m: Metric) => (m === 'cheb' ? cheb : euclid);

/** The report of a placement; with `at`, overlaps are computed for that scale, otherwise for the placement's own scale. */
export function packingReport(t: Tree, place: LeafPlacement, at?: number, metric: Metric = 'euclid'): PackingReport {
  const dist = metricFn(metric);
  const pairs = leafPairs(t);
  let scale = Infinity;
  for (const p of pairs) scale = Math.min(scale, dist(place[p.a], place[p.b]) / p.d);
  if (!Number.isFinite(scale)) scale = 0;
  const m = at ?? scale;
  const overlaps: PackingReport['overlaps'] = [];
  const active: PackingReport['active'] = [];
  for (const p of pairs) {
    const have = dist(place[p.a], place[p.b]);
    const need = m * p.d;
    if (have < need * (1 - ACTIVE_TOL)) overlaps.push({ a: p.a, b: p.b, need, have });
    else if (have <= need * (1 + ACTIVE_TOL)) active.push({ a: p.a, b: p.b });
  }
  const outside = leaves(t).filter((id) => {
    const q = place[id];
    return !q || q[0] < -1e-9 || q[0] > 1 + 1e-9 || q[1] < -1e-9 || q[1] > 1 + 1e-9;
  });
  const flapLength: Record<string, number> = {};
  for (const id of leaves(t)) flapLength[id] = m * leafEdge(t, id);
  return { scale: outside.length ? 0 : scale, overlaps, active, outside, flapLength };
}

/** Leaves on a ring along the square's edge, in the order a walk round the tree meets them. */
export function ringPlacement(t: Tree): LeafPlacement {
  const order = leafOrder(t);
  const out: LeafPlacement = {};
  const n = order.length;
  order.forEach((id, i) => {
    out[id] = onSquareEdge((i + 0.5) / n);
  });
  return out;
}

/** The point at fraction s ∈ [0,1) of the square's perimeter, counter-clockwise from the bottom-left corner. */
export function onSquareEdge(s: number): Vec {
  const u = ((s % 1) + 1) % 1 * 4;
  if (u < 1) return [u, 0];
  if (u < 2) return [1, u - 1];
  if (u < 3) return [3 - u, 1];
  return [0, 4 - u];
}

/** Leaves in the cyclic order of a walk round the tree (the order of flaps round the base). */
export function leafOrder(t: Tree): string[] {
  const ls = new Set(leaves(t));
  const start = t.nodes[0].id;
  const out: string[] = [];
  const seen = new Set<string>();
  const nb = (id: string) => {
    const n = t.nodes.find((x) => x.id === id)!;
    return t.edges
      .flatMap((e) => (e.a === id ? [e.b] : e.b === id ? [e.a] : []))
      .map((v) => ({ v, ang: Math.atan2(t.nodes.find((x) => x.id === v)!.at[1] - n.at[1], t.nodes.find((x) => x.id === v)!.at[0] - n.at[0]) }))
      .sort((a, b) => a.ang - b.ang)
      .map((x) => x.v);
  };
  const walk = (u: string) => {
    seen.add(u);
    if (ls.has(u)) out.push(u);
    for (const v of nb(u)) if (!seen.has(v)) walk(v);
  };
  walk(start);
  return out;
}

/** A small deterministic generator, so tests and lessons see the same optimum. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/**
 * Pushes leaves apart until every pair satisfies |p_i − p_j| ≥ m·d_ij, by
 * gradient steps on the squared violations, keeping leaves on the paper.
 * Returns the remaining violation.
 */
function relax(pairs: { a: string; b: string; d: number }[], ids: string[], P: Record<string, Vec>, m: number, iters: number, fixed: Set<string>): number {
  let worst = 0;
  for (let it = 0; it < iters; it++) {
    const g: Record<string, Vec> = {};
    for (const id of ids) g[id] = [0, 0];
    worst = 0;
    for (const p of pairs) {
      const v = sub(P[p.a], P[p.b]);
      const l = Math.hypot(v[0], v[1]) || 1e-9;
      const need = m * p.d;
      const short = need - l;
      if (short > 0) {
        worst = Math.max(worst, short);
        const k = short / l / 2;
        g[p.a][0] += v[0] * k; g[p.a][1] += v[1] * k;
        g[p.b][0] -= v[0] * k; g[p.b][1] -= v[1] * k;
      }
    }
    if (worst < 1e-7) return 0;
    for (const id of ids) {
      if (fixed.has(id)) continue;
      P[id] = [clamp01(P[id][0] + g[id][0] * 0.9), clamp01(P[id][1] + g[id][1] * 0.9)];
    }
  }
  return worst;
}

/**
 * The placement with the largest scale the optimiser finds: bisection on m,
 * relaxation from several starts (the ring, mirrored rings, random). `keep`
 * pins leaves that must not move.
 */
export function optimise(t: Tree, start?: LeafPlacement, o: { seed?: number; starts?: number; keep?: string[] } = {}): { placement: LeafPlacement; scale: number } {
  const ids = leaves(t);
  const pairs = leafPairs(t);
  const fixed = new Set(o.keep ?? []);
  const rand = rng(o.seed ?? 7);
  const seeds: LeafPlacement[] = [start ?? ringPlacement(t)];
  const ring = ringPlacement(t);
  seeds.push(Object.fromEntries(ids.map((id) => [id, [1 - ring[id][0], ring[id][1]] as Vec])));
  for (let k = 0; k < (o.starts ?? 6); k++) seeds.push(Object.fromEntries(ids.map((id) => [id, fixed.has(id) && start ? start[id] : ([rand(), rand()] as Vec)])));
  let best: { placement: LeafPlacement; scale: number } = { placement: seeds[0], scale: packingReport(t, seeds[0]).scale };
  const maxD = Math.max(...pairs.map((p) => p.d));
  for (const s of seeds) {
    let lo = 0, hi = Math.SQRT2 / maxD * 1.0001;
    let good: Record<string, Vec> = { ...s };
    for (let b = 0; b < 22; b++) {
      const mid = (lo + hi) / 2;
      const P: Record<string, Vec> = { ...good };
      if (relax(pairs, ids, P, mid, 300, fixed) < 1e-6) {
        lo = mid;
        good = P;
      } else hi = mid;
    }
    const r = packingReport(t, good).scale;
    if (r > best.scale) best = { placement: good, scale: r };
  }
  return best;
}

/**
 * The river bands of a packing as a field: for a point of the paper, which
 * leaf circle or which inner edge's river it lies in. Used by the renderer,
 * which samples it on a grid. For an inner edge e = (u, v) with leaves S on
 * the side of v, the river of e is the set of points p with
 * 0 ≤ min_{i∈S}(|p − p_i| − m·d(i, v)) < m·len(e).
 */
export function riverField(t: Tree, place: LeafPlacement, m: number, metric: Metric = 'euclid'): (p: Vec) => { kind: 'circle' | 'river' | 'none'; id: string } {
  const dist = metricFn(metric);
  const ls = leaves(t);
  const inner = t.edges.filter((e) => !ls.includes(e.a) && !ls.includes(e.b));
  const sides = inner.map((e) => {
    // leaves on the far side of e from a, with their distance to b
    const fromB = pathsFrom(t, e.b);
    const side = ls.filter((id) => fromB.get(id)!.path.indexOf(e.a) < 0).map((id) => ({ id, d: fromB.get(id)!.d }));
    const fromA = pathsFrom(t, e.a);
    const other = ls.filter((id) => fromA.get(id)!.path.indexOf(e.b) < 0).map((id) => ({ id, d: fromA.get(id)!.d }));
    return { e, side: side.length <= other.length ? side : other };
  });
  return (p) => {
    for (const id of ls) if (dist(p, place[id]) < m * leafEdge(t, id)) return { kind: 'circle', id };
    for (const s of sides) {
      let f = Infinity;
      for (const x of s.side) f = Math.min(f, dist(p, place[x.id]) - m * x.d);
      if (f >= 0 && f < m * s.e.len) return { kind: 'river', id: `${s.e.a}-${s.e.b}` };
    }
    return { kind: 'none', id: '' };
  };
}
