// Points, lines and polygons on the unit sheet. EPS = 1e-9 sheet units.

import type { Vec2 } from '../types';

export const EPS = 1e-9;
/** Tolerance for "the same point" after several folds (accumulated rounding). */
export const NEAR = 1e-7;

export const add = (a: Vec2, b: Vec2): Vec2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Vec2, s: number): Vec2 => [a[0] * s, a[1] * s];
export const dot = (a: Vec2, b: Vec2): number => a[0] * b[0] + a[1] * b[1];
export const cross = (a: Vec2, b: Vec2): number => a[0] * b[1] - a[1] * b[0];
export const len = (a: Vec2): number => Math.hypot(a[0], a[1]);
export const dist = (a: Vec2, b: Vec2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unit = (a: Vec2): Vec2 => {
  const l = len(a);
  return l < EPS ? [1, 0] : [a[0] / l, a[1] / l];
};
export const perp = (a: Vec2): Vec2 => [-a[1], a[0]];
export const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const mid = (a: Vec2, b: Vec2): Vec2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const near = (a: Vec2, b: Vec2, eps = NEAR): boolean => Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps;

/** An infinite line: a point on it and a unit direction. */
export interface Line {
  p: Vec2;
  d: Vec2;
}

export const lineThrough = (a: Vec2, b: Vec2): Line => ({ p: a, d: unit(sub(b, a)) });
/** Signed distance of q from the line (positive on the left of d). */
export const side = (l: Line, q: Vec2): number => cross(l.d, sub(q, l.p));
export const project = (l: Line, q: Vec2): Vec2 => add(l.p, mul(l.d, dot(sub(q, l.p), l.d)));
export const reflect = (l: Line, q: Vec2): Vec2 => {
  const f = project(l, q);
  return [2 * f[0] - q[0], 2 * f[1] - q[1]];
};
export const lineAngle = (l: Line): number => {
  // Angle of the undirected line in [0, π).
  let a = Math.atan2(l.d[1], l.d[0]);
  if (a < 0) a += Math.PI;
  if (a >= Math.PI - 1e-12) a -= Math.PI;
  return a;
};
export const sameLine = (a: Line, b: Line, eps = NEAR): boolean => Math.abs(cross(a.d, b.d)) < eps && Math.abs(side(a, b.p)) < eps;

export function intersectLines(a: Line, b: Line): Vec2 | null {
  const c = cross(a.d, b.d);
  if (Math.abs(c) < 1e-12) return null;
  const t = cross(sub(b.p, a.p), b.d) / c;
  return add(a.p, mul(a.d, t));
}

/** Signed area (positive when counter-clockwise). */
export function area(poly: Vec2[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) s += cross(poly[i], poly[(i + 1) % poly.length]);
  return s / 2;
}

export function centroid(poly: Vec2[]): Vec2 {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const c = cross(p, q);
    a += c;
    cx += (p[0] + q[0]) * c;
    cy += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-15) {
    const s = poly.reduce((m, p) => add(m, p), [0, 0] as Vec2);
    return mul(s, 1 / poly.length);
  }
  return [cx / (3 * a), cy / (3 * a)];
}

/** A point strictly inside a simple polygon (the centroid of its largest ear). */
export function interiorPoint(poly: Vec2[]): Vec2 {
  const P = area(poly) < 0 ? [...poly].reverse() : poly;
  const c = centroid(P);
  if (pointInPolygon(c, P) && edgeDistance(c, P) > 1e-6) return c;
  let best: Vec2 | null = null;
  let bestA = -Infinity;
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n];
    const b = P[i];
    const d = P[(i + 1) % n];
    const ar = cross(sub(b, a), sub(d, a));
    if (ar <= 0) continue;
    let ok = true;
    for (const q of P) {
      if (q === a || q === b || q === d) continue;
      if (cross(sub(b, a), sub(q, a)) >= 0 && cross(sub(d, b), sub(q, b)) >= 0 && cross(sub(a, d), sub(q, d)) >= 0) {
        ok = false;
        break;
      }
    }
    if (ok && ar > bestA) {
      bestA = ar;
      best = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3];
    }
  }
  return best ?? c;
}

export function pointInPolygon(q: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function segDistance(q: Vec2, a: Vec2, b: Vec2): number {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  if (l2 < 1e-24) return dist(q, a);
  const t = Math.max(0, Math.min(1, dot(sub(q, a), ab) / l2));
  return dist(q, add(a, mul(ab, t)));
}

export function edgeDistance(q: Vec2, poly: Vec2[]): number {
  let m = Infinity;
  for (let i = 0; i < poly.length; i++) m = Math.min(m, segDistance(q, poly[i], poly[(i + 1) % poly.length]));
  return m;
}

/** Inside or on the boundary (within eps). */
export function pointInOrOn(q: Vec2, poly: Vec2[], eps = NEAR): boolean {
  return pointInPolygon(q, poly) || edgeDistance(q, poly) <= eps;
}

/** The part of a convex polygon on the left (sign > 0) or right (sign < 0) of a line. */
export function clipConvex(poly: Vec2[], l: Line, sign: 1 | -1): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sa = side(l, a) * sign;
    const sb = side(l, b) * sign;
    if (sa >= -EPS) out.push(a);
    if ((sa > EPS && sb < -EPS) || (sa < -EPS && sb > EPS)) {
      const t = sa / (sa - sb);
      out.push(lerp(a, b, t));
    }
  }
  return dedupe(out);
}

export function dedupe(poly: Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  for (const p of poly) if (!out.length || !near(out[out.length - 1], p, 1e-12)) out.push(p);
  if (out.length > 1 && near(out[0], out[out.length - 1], 1e-12)) out.pop();
  return out;
}

/** Intersection of two convex polygons (Sutherland–Hodgman). */
export function intersectConvex(a: Vec2[], b: Vec2[]): Vec2[] {
  let out = area(a) < 0 ? [...a].reverse() : a;
  const B = area(b) < 0 ? [...b].reverse() : b;
  for (let i = 0; i < B.length && out.length; i++) out = clipConvex(out, lineThrough(B[i], B[(i + 1) % B.length]), 1);
  return out;
}

/** The segment of a line inside a convex polygon, or null. */
export function clipLineToConvex(l: Line, poly: Vec2[]): [Vec2, Vec2] | null {
  let t0 = -Infinity;
  let t1 = Infinity;
  const P = area(poly) < 0 ? [...poly].reverse() : poly;
  for (let i = 0; i < P.length; i++) {
    const a = P[i];
    const e = lineThrough(a, P[(i + 1) % P.length]);
    // inside: side(e, x) >= 0; x = l.p + t l.d
    const s0 = side(e, l.p);
    const ds = cross(e.d, l.d);
    // An edge that runs along the line (both directions are unit vectors, so ds is the sine of
    // the angle between them) bounds nothing: after several folds a collinear edge carries
    // rounding of about 1e-16, and dividing by it would cut the segment at an arbitrary place.
    if (Math.abs(ds) < EPS) {
      if (s0 < -EPS) return null;
      continue;
    }
    const t = -s0 / ds;
    if (ds > 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  if (t1 - t0 < 1e-9) return null;
  return [add(l.p, mul(l.d, t0)), add(l.p, mul(l.d, t1))];
}

/** A 2D affine map x' = [a c; b d] x + [e f]. */
export type Affine = [number, number, number, number, number, number];
export const applyA = (m: Affine, p: Vec2): Vec2 => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const detA = (m: Affine): number => m[0] * m[3] - m[1] * m[2];
export function composeA(m: Affine, n: Affine): Affine {
  // m ∘ n
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}
export function invertA(m: Affine): Affine {
  const d = detA(m);
  const a = m[3] / d;
  const b = -m[1] / d;
  const c = -m[2] / d;
  const dd = m[0] / d;
  return [a, b, c, dd, -(a * m[4] + c * m[5]), -(b * m[4] + dd * m[5])];
}
/** The isometry that maps p0→q0 and p1→q1, with the orientation given (reflect = mirror). */
export function isometry(p0: Vec2, p1: Vec2, q0: Vec2, q1: Vec2, reflectIt: boolean): Affine {
  const u = unit(sub(p1, p0));
  const v = unit(sub(q1, q0));
  // R maps u to v; with reflection, first mirror across u.
  const cos = dot(u, v);
  const sin = cross(u, v);
  let m: Affine = [cos, sin, -sin, cos, 0, 0];
  if (reflectIt) {
    // Mirror across the line along u through the origin: M = 2uuᵀ − I.
    const mir: Affine = [2 * u[0] * u[0] - 1, 2 * u[0] * u[1], 2 * u[0] * u[1], 2 * u[1] * u[1] - 1, 0, 0];
    m = composeA(m, mir);
  }
  const t = sub(q0, applyA(m, p0));
  m[4] = t[0];
  m[5] = t[1];
  return m;
}
/** The affine map of a face from three non-collinear paper points to their folded positions. */
export function affineFrom(p: [Vec2, Vec2, Vec2], q: [Vec2, Vec2, Vec2]): Affine {
  const [p0, p1, p2] = p;
  const [q0, q1, q2] = q;
  const P: Affine = [p1[0] - p0[0], p1[1] - p0[1], p2[0] - p0[0], p2[1] - p0[1], p0[0], p0[1]];
  const Q: Affine = [q1[0] - q0[0], q1[1] - q0[1], q2[0] - q0[0], q2[1] - q0[1], q0[0], q0[1]];
  return composeA(Q, invertA(P));
}

export function bbox(points: Vec2[]): [Vec2, Vec2] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of points) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return [
    [x0, y0],
    [x1, y1],
  ];
}

/** Convex hull (monotone chain), counter-clockwise. */
export function hull(points: Vec2[]): Vec2[] {
  // Snap to 1e-9 first: float noise in x would otherwise break the monotone order.
  const seen = new Set<string>();
  const P: Vec2[] = [];
  for (const p of points) {
    const q: Vec2 = [Math.round(p[0] * 1e9) / 1e9, Math.round(p[1] * 1e9) / 1e9];
    const k = `${q[0]},${q[1]}`;
    if (!seen.has(k)) {
      seen.add(k);
      P.push(q);
    }
  }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const lower: Vec2[] = [];
  for (const p of P) {
    while (lower.length >= 2 && cross(sub(lower[lower.length - 1], lower[lower.length - 2]), sub(p, lower[lower.length - 2])) <= 1e-12) lower.pop();
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    while (upper.length >= 2 && cross(sub(upper[upper.length - 1], upper[upper.length - 2]), sub(p, upper[upper.length - 2])) <= 1e-12) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

export const round = (x: number, k = 1e9): number => Math.round(x * k) / k;
