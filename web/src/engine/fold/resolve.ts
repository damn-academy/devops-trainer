// Resolves references (§4) against a folded state: where a paper point is
// now, which line a Huzita–Justin operation gives, which faces a flap is.

import { axiom1, axiom2, axiom3, axiom4, axiom5, axiom6, axiom7 } from './axioms';
import { add, clipLineToConvex, dist, intersectLines, type Line, lineThrough, mul, near, pointInPolygon, reflect, side, sub } from './geom';
import { facesAt, foldedPoly, paperPoly, paperToFolded } from './state';
import { type Corner, type EdgeName, FoldError, type FlatState, type LineRef, type PointRef, type Vec2 } from './types';

/** A resolved line: infinite, with a segment when the reference has two ends. */
export interface RLine extends Line {
  seg?: [Vec2, Vec2];
}

function sheetEdge(s: FlatState, e: EdgeName): [Vec2, Vec2] {
  const P = s.sheet;
  if (e[0] === 'e') {
    const i = Number(e.slice(1));
    if (!Number.isInteger(i) || i < 0 || i >= P.length) throw new FoldError(`edge '${e}' does not exist: the sheet has ${P.length} edges`);
    return [P[i], P[(i + 1) % P.length]];
  }
  let best = 0;
  let bestV = -Infinity;
  for (let i = 0; i < P.length; i++) {
    const a = P[i];
    const b = P[(i + 1) % P.length];
    const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const v = e === 'bottom' ? -m[1] : e === 'top' ? m[1] : e === 'left' ? -m[0] : m[0];
    if (v > bestV + 1e-12) {
      bestV = v;
      best = i;
    }
  }
  const a = P[best];
  const b = P[(best + 1) % P.length];
  // bottom/top run left to right, left/right bottom to top.
  const horizontal = e === 'bottom' || e === 'top';
  const swap = horizontal ? a[0] > b[0] : a[1] > b[1];
  return swap ? [b, a] : [a, b];
}

function corner(s: FlatState, c: Corner): Vec2 {
  if (c[0] === 'v') {
    const i = Number(c.slice(1));
    if (!Number.isInteger(i) || i < 0 || i >= s.sheet.length) throw new FoldError(`corner '${c}' does not exist: the sheet has ${s.sheet.length} corners`);
    return s.sheet[i];
  }
  const sx = c[1] === 'r' ? 1 : -1;
  const sy = c[0] === 't' ? 1 : -1;
  let best = s.sheet[0];
  let bv = -Infinity;
  for (const p of s.sheet) {
    const v = sx * p[0] + sy * p[1];
    if (v > bv + 1e-12) {
      bv = v;
      best = p;
    }
  }
  return best;
}

/** The paper point a paper reference names (undefined for references computed in the folded state). */
export function paperPoint(s: FlatState, p: PointRef): Vec2 | undefined {
  switch (p.k) {
    case 'corner':
      return corner(s, p.c);
    case 'mid': {
      const [a, b] = sheetEdge(s, p.e);
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
    case 'center': {
      const xs = s.sheet.map((q) => q[0]);
      const ys = s.sheet.map((q) => q[1]);
      return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    }
    case 'frac': {
      const [a, b] = sheetEdge(s, p.e);
      const t = p.num / p.den;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    case 'paper':
      return [p.x, p.y];
    case 'vertex': {
      const t = s.tags[p.tag];
      if (t?.kind === 'vertex') return t.p;
      return undefined;
    }
    case 'on': {
      // On a line of the flat sheet (an edge, a diagonal, or through two paper points): a paper point.
      const l = paperLine(s, p.line);
      if (!l) return undefined;
      return [l[0][0] + (l[1][0] - l[0][0]) * p.t, l[0][1] + (l[1][1] - l[0][1]) * p.t];
    }
    case 'intersect': {
      const a = paperLine(s, p.a);
      const b = paperLine(s, p.b);
      if (!a || !b) return undefined;
      return intersectLines(lineThrough(a[0], a[1]), lineThrough(b[0], b[1])) ?? undefined;
    }
    default:
      return undefined;
  }
}

/** The paper segment a line of the flat sheet names: an edge, a diagonal, or the line through two paper points. */
export function paperLine(s: FlatState, l: LineRef): [Vec2, Vec2] | undefined {
  switch (l.k) {
    case 'edge':
      return sheetEdge(s, l.e);
    case 'diag':
      return l.d === 'a' ? [corner(s, 'bl'), corner(s, 'tr')] : [corner(s, 'br'), corner(s, 'tl')];
    case 'O1': {
      const a = paperPoint(s, l.p);
      const b = paperPoint(s, l.q);
      return a && b ? [a, b] : undefined;
    }
    default:
      return undefined;
  }
}

export function resolvePoint(s: FlatState, p: PointRef): Vec2 {
  const pp = paperPoint(s, p);
  if (pp) return paperToFolded(s, pp);
  switch (p.k) {
    case 'now':
      return [p.x, p.y];
    case 'on': {
      const l = resolveLine(s, p.line);
      const seg = l.seg ?? clipToSilhouette(s, l);
      if (!seg) throw new FoldError('the line of P.on() does not cross the paper');
      return add(seg[0], mul(sub(seg[1], seg[0]), p.t));
    }
    case 'intersect': {
      const x = intersectLines(resolveLine(s, p.a), resolveLine(s, p.b));
      if (!x) throw new FoldError('P.intersect(): the two lines are parallel');
      return x;
    }
    case 'tip': {
      const t = s.tags[p.flap];
      if (!t || t.kind !== 'flap') throw new FoldError(`P.tip('${p.flap}'): no flap is tagged with that name`);
      return paperToFolded(s, t.tip);
    }
    case 'vertex':
      throw new FoldError(`P.vertex('${p.tag}'): no vertex is tagged with that name`);
    case 'reflect':
      return reflect(resolveLine(s, p.line), resolvePoint(s, p.p));
    default:
      throw new FoldError(`unknown point reference ${(p as { k: string }).k}`);
  }
}

/** The part of a line over the folded paper (the extreme points over all faces). */
export function clipToSilhouette(s: FlatState, l: Line): [Vec2, Vec2] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let f = 0; f < s.FV.length; f++) {
    const seg = clipLineToConvex(l, foldedPoly(s, f));
    if (!seg) continue;
    for (const q of seg) {
      const t = (q[0] - l.p[0]) * l.d[0] + (q[1] - l.p[1]) * l.d[1];
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
  }
  if (!(hi > lo)) return null;
  return [add(l.p, mul(l.d, lo)), add(l.p, mul(l.d, hi))];
}

const pick = <T>(ls: T[], i: number | undefined, what: string): T => {
  if (!ls.length) throw new FoldError(`${what} has no solution in this state`);
  const k = i ?? 0;
  if (k < 0 || k >= ls.length) throw new FoldError(`${what} has ${ls.length} solution(s); pick ${k} does not exist`);
  return ls[k];
};

/**
 * How far a fold line may pass from a folded vertex and still be taken as running through it.
 * A line given by rounded coordinates (five decimals) misses a flap tip by a few millionths,
 * which leaves a sliver crease next to the tip that cannot fold flat (P1, item 18).
 */
const LINE_SNAP = 1e-5;

/** Moves a line onto the folded vertices it nearly passes through. */
function snapLine(s: FlatState, l: RLine): RLine {
  const near: Vec2[] = [];
  let off = false;
  for (const q of s.Vf) {
    const d = Math.abs(side(l, q));
    if (d >= LINE_SNAP) continue;
    if (d > 1e-9) off = true;
    near.push(q);
  }
  if (!off) return l;
  const t = (q: Vec2) => (q[0] - l.p[0]) * l.d[0] + (q[1] - l.p[1]) * l.d[1];
  near.sort((x, y) => t(x) - t(y));
  const a = near[0];
  const b = near[near.length - 1];
  let ln: Line;
  // Two snapped points close together would turn the line too far elsewhere, so they only shift it.
  if (dist(a, b) > 0.1) {
    ln = lineThrough(a, b);
    if (ln.d[0] * l.d[0] + ln.d[1] * l.d[1] < 0) ln = { p: ln.p, d: [-ln.d[0], -ln.d[1]] };
  } else ln = { p: a, d: l.d };
  const onto = (q: Vec2): Vec2 => add(ln.p, mul(ln.d, (q[0] - ln.p[0]) * ln.d[0] + (q[1] - ln.p[1]) * ln.d[1]));
  return l.seg ? { ...ln, seg: [onto(l.seg[0]), onto(l.seg[1])] } : ln;
}

let snapping = false;

/**
 * Runs `f` with fold lines snapped onto the folded vertices they nearly pass through.
 * The kernel uses it only to retry an operation that failed with the exact lines.
 */
export function withLineSnap<T>(f: () => T): T {
  const was = snapping;
  snapping = true;
  try {
    return f();
  } finally {
    snapping = was;
  }
}

export function resolveLine(s: FlatState, l: LineRef): RLine {
  const r = resolveLineExact(s, l);
  return snapping ? snapLine(s, r) : r;
}

function resolveLineExact(s: FlatState, l: LineRef): RLine {
  switch (l.k) {
    case 'edge':
    case 'diag': {
      let a: Vec2;
      let b: Vec2;
      if (l.k === 'edge') [a, b] = sheetEdge(s, l.e);
      else {
        a = corner(s, l.d === 'a' ? 'bl' : 'br');
        b = corner(s, l.d === 'a' ? 'tr' : 'tl');
      }
      // A folded edge is broken into straight runs: take the run that holds the most of it.
      const K = 16;
      const pts: Vec2[] = [];
      for (let i = 0; i <= K; i++) pts.push(paperToFolded(s, [a[0] + ((b[0] - a[0]) * i) / K, a[1] + ((b[1] - a[1]) * i) / K]));
      let best: [number, number] = [0, K];
      let bestN = -1;
      for (let i = 0; i <= K; i++)
        for (let j = i + 1; j <= K; j++) {
          if (dist(pts[i], pts[j]) < 1e-6) continue;
          const ln = lineThrough(pts[i], pts[j]);
          let n = 0;
          for (const q of pts) if (Math.abs(side(ln, q)) < 1e-7) n++;
          if (n > bestN) {
            bestN = n;
            best = [i, j];
          }
        }
      // Extend to the extreme samples on that line.
      const ln = lineThrough(pts[best[0]], pts[best[1]]);
      const on = pts.filter((q) => Math.abs(side(ln, q)) < 1e-7);
      const tt = (q: Vec2) => (q[0] - ln.p[0]) * ln.d[0] + (q[1] - ln.p[1]) * ln.d[1];
      on.sort((x, y) => tt(x) - tt(y));
      return { ...ln, seg: [on[0], on[on.length - 1]] };
    }
    case 'crease': {
      const t = s.tags[l.tag];
      if (!t || t.kind !== 'crease') throw new FoldError(`L.crease('${l.tag}'): no crease is tagged with that name`);
      // Where the crease's first segment is now.
      const [a, b] = t.segs[0];
      const fa = paperToFolded(s, a);
      let fb = paperToFolded(s, b);
      // Both ends of the first segment can land on one point: a diagonal of a blintzed sheet has its
      // two corners folded to the centre. The crease then runs to the farthest image of a vertex on it.
      const images: Vec2[] = [];
      for (const [c, d] of t.segs) {
        for (const v of [c, d, ...s.V.filter((v) => onSegment(v, c, d))]) images.push(paperToFolded(s, v));
      }
      const degenerate = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]) < 1e-9;
      if (degenerate) {
        let best = 0;
        for (const q of images) {
          const dq = Math.hypot(q[0] - fa[0], q[1] - fa[1]);
          if (dq > best) {
            best = dq;
            fb = q;
          }
        }
        if (best < 1e-9) throw new FoldError(`L.crease('${l.tag}'): the crease has folded down to a single point`);
      }
      let lo = fa;
      let hi = fb;
      const ln = lineThrough(fa, fb);
      for (const [c, d] of t.segs.slice(1)) {
        for (const q of [paperToFolded(s, c), paperToFolded(s, d)]) {
          if (Math.abs(side(ln, q)) > 1e-6) continue;
          const tq = (q[0] - fa[0]) * ln.d[0] + (q[1] - fa[1]) * ln.d[1];
          const tl = (lo[0] - fa[0]) * ln.d[0] + (lo[1] - fa[1]) * ln.d[1];
          const th = (hi[0] - fa[0]) * ln.d[0] + (hi[1] - fa[1]) * ln.d[1];
          if (tq < tl) lo = q;
          if (tq > th) hi = q;
        }
      }
      for (const q of degenerate ? images : []) {
        if (Math.abs(side(ln, q)) > 1e-6) continue;
        const tq = (q[0] - fa[0]) * ln.d[0] + (q[1] - fa[1]) * ln.d[1];
        if (tq < (lo[0] - fa[0]) * ln.d[0] + (lo[1] - fa[1]) * ln.d[1]) lo = q;
        if (tq > (hi[0] - fa[0]) * ln.d[0] + (hi[1] - fa[1]) * ln.d[1]) hi = q;
      }
      return { ...ln, seg: [lo, hi] };
    }
    case 'now':
      return { ...lineThrough(l.a, l.b), seg: [l.a, l.b] };
    case 'O1': {
      const p = resolvePoint(s, l.p);
      const q = resolvePoint(s, l.q);
      const r = pick(axiom1(p, q), 0, 'O1');
      return { ...r, seg: [p, q] };
    }
    case 'O2':
      return pick(axiom2(resolvePoint(s, l.p), resolvePoint(s, l.q)), 0, 'O2');
    case 'O3':
      return pick(axiom3(resolveLine(s, l.l1), resolveLine(s, l.l2)), l.pick, 'O3');
    case 'O4':
      return pick(axiom4(resolvePoint(s, l.p), resolveLine(s, l.l)), 0, 'O4');
    case 'O5':
      return pick(axiom5(resolvePoint(s, l.p), resolveLine(s, l.l), resolvePoint(s, l.q)), l.pick, 'O5');
    case 'O6':
      return pick(axiom6(resolvePoint(s, l.p1), resolveLine(s, l.l1), resolvePoint(s, l.p2), resolveLine(s, l.l2)), l.pick, 'O6');
    case 'O7':
      return pick(axiom7(resolvePoint(s, l.p), resolveLine(s, l.l1), resolveLine(s, l.l2)), 0, 'O7');
  }
}

/** Every solution of an axiom line in the state (for fold.construct and for documentation of `pick`). */
export function lineSolutions(s: FlatState, l: LineRef): Line[] {
  switch (l.k) {
    case 'O3':
      return axiom3(resolveLine(s, l.l1), resolveLine(s, l.l2));
    case 'O5':
      return axiom5(resolvePoint(s, l.p), resolveLine(s, l.l), resolvePoint(s, l.q));
    case 'O6':
      return axiom6(resolvePoint(s, l.p1), resolveLine(s, l.l1), resolvePoint(s, l.p2), resolveLine(s, l.l2));
    default:
      return [resolveLine(s, l)];
  }
}

/** Faces of a flap tag in this state. */
export function flapFaces(s: FlatState, name: string): number[] {
  const t = s.tags[name];
  if (!t || (t.kind !== 'flap' && t.kind !== 'region')) throw new FoldError(`no flap or region is tagged '${name}'`);
  const out: number[] = [];
  for (let f = 0; f < s.FV.length; f++) {
    const ip = innerPaper(s, f);
    if (t.polys.some((poly) => pointInPolygon(ip, poly))) out.push(f);
  }
  return out;
}

const innerCache = new WeakMap<FlatState, Vec2[]>();
export function innerPaper(s: FlatState, f: number): Vec2 {
  let c = innerCache.get(s);
  if (!c) {
    c = s.FV.map((_, i) => centroidSafe(paperPoly(s, i)));
    innerCache.set(s, c);
  }
  return c[f];
}

function centroidSafe(poly: Vec2[]): Vec2 {
  // Faces of a crease pattern on a convex sheet are convex: the vertex mean is inside.
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p[0];
    y += p[1];
  }
  return [x / poly.length, y / poly.length];
}

/** Topmost face under a folded point, or -1. */
export function topFaceAt(s: FlatState, q: Vec2): number {
  const fs = facesAt(s, q);
  return fs.length ? fs[0] : -1;
}

export const samePoint = (a: Vec2, b: Vec2): boolean => near(a, b, 1e-7);

/** Whether the point v lies on the segment c–d, strictly between its ends. */
function onSegment(v: Vec2, c: Vec2, d: Vec2): boolean {
  const ex = d[0] - c[0];
  const ey = d[1] - c[1];
  const len2 = ex * ex + ey * ey;
  if (len2 < 1e-18) return false;
  const cross = (v[0] - c[0]) * ey - (v[1] - c[1]) * ex;
  if (Math.abs(cross) > 1e-9 * Math.sqrt(len2)) return false;
  const t = ((v[0] - c[0]) * ex + (v[1] - c[1]) * ey) / len2;
  return t > 1e-9 && t < 1 - 1e-9;
}
