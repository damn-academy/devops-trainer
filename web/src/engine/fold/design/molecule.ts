// From a packing to a crease pattern, for the simple cases the course needs
// (plan §12.2): the active paths split the square into polygons; a triangle
// gets the rabbit-ear molecule (ridges along the angle bisectors, which meet
// at the incentre, hinges dropped perpendicular to the sides), and a convex
// polygon with more sides gets the universal molecule (Lang 1996): its sides
// move inwards at equal speed, the vertices travel along the bisectors and
// leave ridge creases; when a reduced path between two vertices becomes
// active the polygon splits along it (a gusset), when a side shrinks to
// nothing two vertices merge, and each part goes on until it collapses.

import { add, angleOf, convex, cross, dist, foot, mul, norm, segX, sub } from './geom';
import { leafPairs } from './tree';
import { ACTIVE_TOL } from './packing';
import type { Crease, CreasePattern, LeafPlacement, Tree, Vec } from './types';

export interface ActivePolygon {
  /** Leaf ids round the polygon, counter-clockwise. */
  leaves: string[];
  pts: Vec[];
  supported: boolean;
}

/** The active paths of a placement as segments between leaf points. */
export function activeSegments(t: Tree, place: LeafPlacement, m: number): { a: string; b: string; d: number }[] {
  return leafPairs(t).filter((p) => Math.abs(dist(place[p.a], place[p.b]) - m * p.d) <= m * p.d * ACTIVE_TOL * 2);
}

/**
 * Faces of the planar graph of active paths: for every directed edge, walk
 * "next edge clockwise" until back. Crossing active paths are dropped (a
 * valid packing has none). Returns bounded faces only.
 */
export function activePolygons(t: Tree, place: LeafPlacement, m: number): ActivePolygon[] {
  const segs = activeSegments(t, place, m).filter((s, i, all) => !all.some((o, j) => j !== i && o.a !== s.a && o.a !== s.b && o.b !== s.a && o.b !== s.b && segX(place[s.a], place[s.b], place[o.a], place[o.b]) !== null));
  const adj = new Map<string, string[]>();
  for (const s of segs) {
    adj.set(s.a, [...(adj.get(s.a) ?? []), s.b]);
    adj.set(s.b, [...(adj.get(s.b) ?? []), s.a]);
  }
  for (const [u, vs] of adj) vs.sort((x, y) => angleOf(sub(place[x], place[u])) - angleOf(sub(place[y], place[u])));
  const used = new Set<string>();
  const out: ActivePolygon[] = [];
  for (const s of segs)
    for (const [u0, v0] of [[s.a, s.b], [s.b, s.a]]) {
      if (used.has(`${u0}>${v0}`)) continue;
      const face: string[] = [];
      let u = u0, v = v0, guard = 0;
      while (!used.has(`${u}>${v}`) && guard++ < 100) {
        used.add(`${u}>${v}`);
        face.push(u);
        const around = adj.get(v)!;
        const i = around.indexOf(u);
        const next = around[(i - 1 + around.length) % around.length]; // turn left: previous in ccw order
        u = v;
        v = next;
      }
      const pts = face.map((id) => place[id]);
      let a = 0;
      for (let i = 0; i < pts.length; i++) a += cross(pts[i], pts[(i + 1) % pts.length]);
      if (face.length >= 3 && a > 1e-9) out.push({ leaves: face, pts, supported: convex(pts) });
    }
  return out;
}

interface MolResult {
  creases: Crease[];
  /** Points where the polygon collapsed (the top of the flaps' common hinge). */
  apexes: Vec[];
}

/**
 * The universal molecule of a convex polygon `P` (counter-clockwise) whose
 * paper distances must be at least `D[i][j]`; sides are active (|P_i P_{i+1}| = D).
 */
export function universalMolecule(P: Vec[], D: number[][], depth = 0): MolResult {
  const n = P.length;
  const creases: Crease[] = [];
  if (n < 2 || depth > 12) return { creases, apexes: P.slice(0, 1) };
  if (n === 2) {
    if (dist(P[0], P[1]) > 1e-9) creases.push({ a: P[0], b: P[1], assign: 'M', role: 'ridge' });
    return { creases, apexes: [P[0], P[1]] };
  }
  // bisector directions and cotangents of half-angles
  const bis: Vec[] = [], cot: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], a = norm(sub(P[(i - 1 + n) % n], p)), b = norm(sub(P[(i + 1) % n], p));
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
    bis.push(mul(norm(add(a, b)), 1 / Math.sin(half)));
    cot.push(1 / Math.tan(half));
  }
  const at = (i: number, h: number): Vec => add(P[i], mul(bis[i], h));
  const red = (i: number, j: number, h: number) => D[i][j] - h * (cot[i] + cot[j]);
  // edge events: a side shrinks to zero
  let hEdge = Infinity;
  for (let i = 0; i < n; i++) hEdge = Math.min(hEdge, dist(P[i], P[(i + 1) % n]) / (cot[i] + cot[(i + 1) % n]));
  // diagonal events: a reduced path becomes active
  let hDiag = Infinity, di = -1, dk = -1;
  for (let i = 0; i < n; i++)
    for (let k = i + 2; k < n; k++) {
      if (i === 0 && k === n - 1) continue;
      const f = (h: number) => dist(at(i, h), at(k, h)) - red(i, k, h);
      if (f(0) <= 1e-9) { hDiag = 0; di = i; dk = k; continue; }
      const steps = 64;
      let prev = 0;
      for (let s = 1; s <= steps; s++) {
        const h = (hEdge * s) / steps;
        if (f(h) <= 0) {
          let lo = prev, hi = h;
          for (let b = 0; b < 50; b++) { const mid = (lo + hi) / 2; if (f(mid) <= 0) hi = mid; else lo = mid; }
          if (hi < hDiag) { hDiag = hi; di = i; dk = k; }
          break;
        }
        prev = h;
      }
    }
  const h = Math.min(hEdge, hDiag);
  const Q = P.map((_, i) => at(i, h));
  for (let i = 0; i < n; i++) if (dist(P[i], Q[i]) > 1e-9) creases.push({ a: P[i], b: Q[i], assign: 'M', role: 'ridge' });
  const Dh = D.map((row, i) => row.map((_, j) => (i === j ? 0 : red(i, j, h))));
  if (hDiag < hEdge - 1e-12 && di >= 0) {
    creases.push({ a: Q[di], b: Q[dk], assign: 'V', role: 'gusset' });
    const A: number[] = [], B: number[] = [];
    for (let i = di; i <= dk; i++) A.push(i);
    for (let i = dk; i !== di; i = (i + 1) % n) B.push(i);
    B.push(di);
    const sub1 = universalMolecule(A.map((i) => Q[i]), A.map((i) => A.map((j) => Dh[i][j])), depth + 1);
    const sub2 = universalMolecule(B.map((i) => Q[i]), B.map((i) => B.map((j) => Dh[i][j])), depth + 1);
    return { creases: [...creases, ...sub1.creases, ...sub2.creases], apexes: [...sub1.apexes, ...sub2.apexes] };
  }
  // merge vertices whose side vanished
  const keep: number[] = [];
  for (let i = 0; i < n; i++) if (dist(Q[i], Q[(i + 1) % n]) > 1e-7) keep.push(i);
  if (keep.length <= 1) return { creases, apexes: [Q[0]] };
  return (() => {
    const sub3 = universalMolecule(keep.map((i) => Q[i]), keep.map((i) => keep.map((j) => Dh[i][j])), depth + 1);
    return { creases: [...creases, ...sub3.creases], apexes: sub3.apexes };
  })();
}

/** The polygon after its sides moved inwards by h, up to the molecule's first event (for the «Сдвиг сторон» slider). */
export function insetPolygon(P: Vec[], D: number[][], h: number): { pts: Vec[]; hMax: number } {
  const n = P.length;
  const bis: Vec[] = [], cot: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], a = norm(sub(P[(i - 1 + n) % n], p)), b = norm(sub(P[(i + 1) % n], p));
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
    bis.push(mul(norm(add(a, b)), 1 / Math.sin(half)));
    cot.push(1 / Math.tan(half));
  }
  let hMax = Infinity;
  for (let i = 0; i < n; i++) hMax = Math.min(hMax, dist(P[i], P[(i + 1) % n]) / (cot[i] + cot[(i + 1) % n]));
  for (let i = 0; i < n; i++)
    for (let k = i + 2; k < n; k++) {
      if (i === 0 && k === n - 1) continue;
      for (let s2 = 1; s2 <= 64; s2++) {
        const hh = (hMax * s2) / 64;
        if (dist(add(P[i], mul(bis[i], hh)), add(P[k], mul(bis[k], hh))) <= D[i][k] - hh * (cot[i] + cot[k])) { hMax = hh; break; }
      }
    }
  const hh = Math.min(h, hMax);
  return { pts: P.map((p, i) => add(p, mul(bis[i], hh))), hMax };
}

/** Crease pattern of a packing: axial creases along active paths, molecules inside supported polygons, hinges from the apexes. */
export function creasesFromPacking(t: Tree, place: LeafPlacement, m: number): { cp: CreasePattern; polygons: ActivePolygon[]; unsupported: number } {
  const polys = activePolygons(t, place, m);
  const pairs = leafPairs(t);
  const dOf = (a: string, b: string) => (a === b ? 0 : pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))!.d);
  const creases: Crease[] = [];
  const seen = new Set<string>();
  for (const poly of polys) {
    for (let i = 0; i < poly.leaves.length; i++) {
      const a = poly.leaves[i], b = poly.leaves[(i + 1) % poly.leaves.length];
      const key = [a, b].sort().join('|');
      if (!seen.has(key)) { seen.add(key); creases.push({ a: place[a], b: place[b], assign: 'V', role: 'axial' }); }
    }
    if (!poly.supported || poly.leaves.length > 6) continue;
    const D = poly.leaves.map((a) => poly.leaves.map((b) => m * dOf(a, b)));
    const mol = universalMolecule(poly.pts, D);
    creases.push(...mol.creases);
    for (const ap of mol.apexes)
      for (let i = 0; i < poly.pts.length; i++) {
        const A = poly.pts[i], B = poly.pts[(i + 1) % poly.pts.length];
        const f = foot(ap, A, B);
        const t0 = ((f[0] - A[0]) * (B[0] - A[0]) + (f[1] - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2);
        if (t0 > 1e-6 && t0 < 1 - 1e-6 && dist(ap, f) > 1e-9 && !crossesRidge(ap, f, mol.creases)) creases.push({ a: ap, b: f, assign: 'U', role: 'hinge' });
      }
  }
  return { cp: { boundary: [[0, 0], [1, 0], [1, 1], [0, 1]], creases }, polygons: polys, unsupported: polys.filter((p) => !p.supported).length };
}

function crossesRidge(a: Vec, b: Vec, cs: Crease[]): boolean {
  for (const c of cs) {
    const x = segX(a, b, c.a, c.b);
    if (x && x.t > 1e-6 && x.t < 1 - 1e-6 && x.u > 1e-6 && x.u < 1 - 1e-6) return true;
  }
  return false;
}
