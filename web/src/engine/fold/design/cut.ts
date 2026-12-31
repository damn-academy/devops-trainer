// Fold-and-cut by the straight-skeleton method (Demaine, Demaine, Lubiw,
// "Folding and cutting paper", 1998; Bern, Demaine, Eppstein, Hayes, "A
// disk-packing algorithm for an origami magic trick", 1998, for the other
// method). Every edge of the polygon moves inwards (and, on the outer region
// between the polygon and the edge of the sheet, outwards) at unit speed; the
// paths of the corners of this shrinking wavefront are the straight skeleton.
// Folding along the skeleton and along perpendiculars dropped from its
// vertices to the edges brings every edge of the polygon onto one line, which
// a single straight cut then follows.

import { add, area, ccw, dist, dot, foot, mul, norm, perp, segX, sub, SQUARE } from './geom';
import type { Crease, CreasePattern, CutShape, Vec } from './types';

interface Line { a: Vec; d: Vec; n: Vec }
type Ev = { t: number; kind: 'edge'; li: number; i: number } | { t: number; kind: 'split'; li: number; i: number; lj: number; j: number };
interface Vx { p: Vec; ein: number; eout: number; v: Vec; origin: Vec }

const velocity = (lines: Line[], ein: number, eout: number): Vec | null => {
  const n1 = lines[ein].n, n2 = lines[eout].n;
  const den = 1 + dot(n1, n2);
  if (den < 1e-9) return null;
  return mul(add(n1, n2), 1 / den);
};

/**
 * Straight skeleton of a region bounded by loops (counter-clockwise outer
 * loops, clockwise holes): arcs traced by the wavefront's vertices. Simple
 * recompute-all event loop, O(n³) per event, fine for n ≤ 60.
 */
export function straightSkeleton(loops: Vec[][], until = Infinity): { arcs: [Vec, Vec][]; nodes: Vec[]; front: Vec[][] } {
  const lines: Line[] = [];
  let lavs: Vx[][] = loops.map((loop) => {
    const base = lines.length;
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length];
      const d = norm(sub(b, a));
      lines.push({ a, d, n: perp(d) });
    });
    return loop.map((p, i) => {
      const ein = base + ((i - 1 + loop.length) % loop.length), eout = base + i;
      return { p, ein, eout, v: velocity(lines, ein, eout) ?? [0, 0], origin: p };
    });
  });
  const arcs: [Vec, Vec][] = [];
  const nodes: Vec[] = [];
  let now = 0;
  const arc = (a: Vec, b: Vec) => { if (dist(a, b) > 1e-9) arcs.push([a, b]); };
  for (let guard = 0; guard < 500 && lavs.length; guard++) {
    lavs = lavs.filter((L) => {
      if (L.length <= 2) {
        if (L.length === 2) { arc(L[0].origin, L[0].p); arc(L[1].origin, L[1].p); arc(L[0].p, L[1].p); nodes.push(L[0].p, L[1].p); }
        return false;
      }
      return true;
    });
    if (!lavs.length) break;
    let best = null as Ev | null;
    lavs.forEach((L, li) => {
      const n = L.length;
      for (let i = 0; i < n; i++) {
        const A = L[i], B = L[(i + 1) % n];
        const dv = sub(A.v, B.v), dp = sub(A.p, B.p);
        const vv = dot(dv, dv);
        if (vv > 1e-12) {
          const t = -dot(dp, dv) / vv;
          if (t > 1e-12 && dist(add(A.p, mul(A.v, t)), add(B.p, mul(B.v, t))) < 1e-7 * (1 + t) && (!best || t < best.t)) best = { t, kind: 'edge', li, i };
        }
      }
      for (let i = 0; i < n; i++) {
        const V = L[i];
        const reflex = dot(lines[V.ein].d, lines[V.eout].n) > 1e-12; // turning right on a ccw loop
        if (!reflex) continue;
        lavs.forEach((M, lj) => {
          const m = M.length;
          for (let j = 0; j < m; j++) {
            const X = M[j], Y = M[(j + 1) % m];
            if (lj === li && (X === V || Y === V)) continue;
            const E = lines[X.eout];
            const den = 1 - dot(E.n, V.v);
            if (Math.abs(den) < 1e-12) continue;
            const t = dot(E.n, sub(V.p, add(E.a, mul(E.n, now)))) / den;
            if (!(t > 1e-12)) continue;
            const P = add(V.p, mul(V.v, t));
            const Xt = add(X.p, mul(X.v, t)), Yt = add(Y.p, mul(Y.v, t));
            const s = dot(sub(P, Xt), E.d), len = dot(sub(Yt, Xt), E.d);
            if (s < -1e-9 || s > len + 1e-9) continue;
            if (!best || t < best.t - 1e-12) best = { t, kind: 'split', li, i, lj, j };
          }
        });
      }
    });
    const ev = best as Ev | null;
    if (!ev) break;
    if (now + ev.t > until) {
      const dt = until - now;
      return { arcs, nodes, front: lavs.map((L) => L.map((x) => add(x.p, mul(x.v, dt)))) };
    }
    now += ev.t;
    lavs = lavs.map((L) => L.map((x) => ({ ...x, p: add(x.p, mul(x.v, ev.t)) })));
    if (ev.kind === 'split') {
      const L = lavs[ev.li];
      const V = L[ev.i];
      const M = lavs[ev.lj];
      const X = M[ev.j], Y = M[(ev.j + 1) % M.length];
      arc(V.origin, V.p); nodes.push(V.p);
      const v1 = velocity(lines, V.ein, X.eout), v2 = velocity(lines, X.eout, V.eout);
      const V1: Vx = { p: V.p, ein: V.ein, eout: X.eout, v: v1 ?? [0, 0], origin: V.p };
      const V2: Vx = { p: V.p, ein: X.eout, eout: V.eout, v: v2 ?? [0, 0], origin: V.p };
      if (ev.li === ev.lj) {
        const n = L.length;
        const a: Vx[] = [V1];
        for (let k = L.indexOf(Y); k !== ev.i; k = (k + 1) % n) a.push(L[k]);
        const b: Vx[] = [V2];
        for (let k = (ev.i + 1) % n; k !== (L.indexOf(X) + 1) % n; k = (k + 1) % n) b.push(L[k]);
        lavs.splice(ev.li, 1, a, b);
      } else {
        const m = M.length;
        const merged: Vx[] = [];
        for (let k = 0; k < L.length; k++) {
          if (k !== ev.i) { merged.push(L[k]); continue; }
          merged.push(V1);
          for (let s = 0; s < m; s++) merged.push(M[(ev.j + 1 + s) % m]);
          merged.push(V2);
        }
        lavs = lavs.filter((_, k) => k !== ev.li && k !== ev.lj);
        lavs.push(merged);
      }
    }
    // edge events: consecutive vertices that met merge into one (several at once when edges vanish together)
    const next: Vx[][] = [];
    for (const L of lavs) {
      const n = L.length;
      const same = (a: Vx, b: Vx) => dist(a.p, b.p) < 1e-7;
      if (L.every((x) => same(x, L[0]))) {
        for (const x of L) arc(x.origin, x.p);
        nodes.push(L[0].p);
        continue;
      }
      // start at a vertex that differs from its predecessor
      let s0 = 0;
      while (same(L[s0], L[(s0 - 1 + n) % n])) s0++;
      const out: Vx[] = [];
      for (let k = 0; k < n; ) {
        const first = L[(s0 + k) % n];
        let last = first, j = k + 1;
        while (j < n && same(L[(s0 + j) % n], first)) { last = L[(s0 + j) % n]; j++; }
        if (last === first) out.push(first);
        else {
          for (let q = k; q < j; q++) arc(L[(s0 + q) % n].origin, first.p);
          nodes.push(first.p);
          const v = velocity(lines, first.ein, last.eout);
          out.push({ p: first.p, ein: first.ein, eout: last.eout, v: v ?? [0, 0], origin: first.p });
        }
        k = j;
      }
      next.push(...pinch(out));
    }
    lavs = next;
  }
  // whatever is left when no event remains: degenerate loops of zero width
  for (const L of lavs) {
    for (const x of L) arc(x.origin, x.p);
    for (let i = 0; i < L.length; i++) arc(L[i].p, L[(i + 1) % L.length].p);
  }
  // the same arc may be traced from both sides of a degenerate loop
  const uniq: [Vec, Vec][] = [];
  for (const [a, b] of arcs) if (!uniq.some(([c, d]) => (dist(a, c) < 1e-9 && dist(b, d) < 1e-9) || (dist(a, d) < 1e-9 && dist(b, c) < 1e-9))) uniq.push([a, b]);
  arcs.length = 0;
  arcs.push(...uniq);
  const front: Vec[][] = [];

  /**
   * A loop that touches itself (two non-consecutive vertices at one point,
   * as when two parallel edges of an arm meet) splits there into two loops.
   */
  function pinch(L: Vx[]): Vx[][] {
    const n = L.length;
    for (let i = 0; i < n; i++)
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (dist(L[i].p, L[j].p) >= 1e-7) continue;
        arc(L[i].origin, L[i].p); arc(L[j].origin, L[j].p); nodes.push(L[i].p);
        const p = L[i].p;
        const a: Vx = { p, ein: L[j].ein, eout: L[i].eout, v: velocity(lines, L[j].ein, L[i].eout) ?? [0, 0], origin: p };
        const b: Vx = { p, ein: L[i].ein, eout: L[j].eout, v: velocity(lines, L[i].ein, L[j].eout) ?? [0, 0], origin: p };
        const A = [a, ...L.slice(i + 1, j)];
        const B = [b, ...L.slice(j + 1), ...L.slice(0, i)];
        return [...pinch(A), ...pinch(B)];
      }
    return [L];
  }
  return { arcs, nodes, front };
}

/** Polygons the cut mode starts from, on the unit sheet, counter-clockwise. */
export function cutShape(s: CutShape): Vec[] {
  switch (s) {
    case 'square': return [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]];
    case 'triangle': return [[0.25, 0.3], [0.75, 0.3], [0.5, 0.75]];
    case 'star5': {
      const pts: Vec[] = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.12 : 0.3;
        pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]);
      }
      return pts;
    }
    case 'heart': return [[0.5, 0.22], [0.74, 0.46], [0.76, 0.62], [0.68, 0.72], [0.58, 0.71], [0.5, 0.62], [0.42, 0.71], [0.32, 0.72], [0.24, 0.62], [0.26, 0.46]];
    case 'letter-L': return [[0.3, 0.25], [0.7, 0.25], [0.7, 0.4], [0.45, 0.4], [0.45, 0.75], [0.3, 0.75]];
    case 'arrow': return [[0.25, 0.42], [0.55, 0.42], [0.55, 0.3], [0.78, 0.5], [0.55, 0.7], [0.55, 0.58], [0.25, 0.58]];
    case 'house': return [[0.3, 0.25], [0.7, 0.25], [0.7, 0.55], [0.5, 0.75], [0.3, 0.55]];
    default: return [[0.3, 0.3], [0.7, 0.3], [0.6, 0.7], [0.35, 0.65]];
  }
}

/** Simple: no two non-adjacent edges cross. */
export function simplePolygon(p: Vec[]): boolean {
  const n = p.length;
  if (n < 3 || Math.abs(area(p)) < 1e-6) return false;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (segX(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
    }
  return true;
}

export interface FoldAndCut {
  cp: CreasePattern;
  /** The polygon (counter-clockwise), drawn as the cut line. */
  polygon: Vec[];
  skeleton: [Vec, Vec][];
  perpendiculars: [Vec, Vec][];
}

/**
 * The crease pattern of fold-and-cut for one simple polygon on the square
 * sheet: the skeleton inside the polygon, the skeleton of the region between
 * the polygon and the sheet's edge, and the perpendiculars from every
 * skeleton vertex to the polygon edges it sees.
 */
export function foldAndCut(poly: Vec[], sheet: Vec[] = SQUARE): FoldAndCut | null {
  if (!simplePolygon(poly)) return null;
  const P = ccw(poly);
  const inner = straightSkeleton([P]);
  const outer = straightSkeleton([ccw(sheet), [...P].reverse()]);
  // drop the outer arcs that start at the sheet's own corners only if they leave the sheet
  const skeleton = [...inner.arcs, ...outer.arcs];
  const nodes = [...inner.nodes, ...outer.nodes];
  const perpendiculars: [Vec, Vec][] = [];
  const blocked = (a: Vec, b: Vec) => skeleton.some(([c, d]) => {
    const x = segX(a, b, c, d);
    return x && x.t > 1e-6 && x.t < 1 - 1e-6;
  });
  for (const q of nodes)
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length];
      const f = foot(q, A, B);
      const t = dot(sub(f, A), sub(B, A)) / dot(sub(B, A), sub(B, A));
      if (t <= 1e-6 || t >= 1 - 1e-6 || dist(q, f) < 1e-6) continue;
      if (blocked(q, f)) continue;
      if (!perpendiculars.some(([a, b]) => dist(a, q) < 1e-7 && dist(b, f) < 1e-7)) perpendiculars.push([q, f]);
    }
  const creases: Crease[] = [
    ...skeleton.map(([a, b]): Crease => ({ a, b, assign: 'M', role: 'ridge' })),
    ...perpendiculars.map(([a, b]): Crease => ({ a, b, assign: 'V', role: 'hinge' })),
    ...P.map((a, i): Crease => ({ a, b: P[(i + 1) % P.length], assign: 'F', role: 'cut' })),
  ];
  return { cp: { boundary: sheet, creases }, polygon: P, skeleton, perpendiculars };
}
