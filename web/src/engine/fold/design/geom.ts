// Plane geometry of fold.design. Self-contained so that the design tools run
// before and apart from the folding kernel; eps matches the kernel (1e-9).

import type { Vec } from './types';

export const EPS = 1e-9;

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1];
export const cross = (a: Vec, b: Vec): number => a[0] * b[1] - a[1] * b[0];
export const len = (a: Vec): number => Math.hypot(a[0], a[1]);
export const dist = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const norm = (a: Vec): Vec => {
  const l = len(a);
  return l < EPS ? [0, 0] : [a[0] / l, a[1] / l];
};
export const perp = (a: Vec): Vec => [-a[1], a[0]];
export const lerp = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const near = (a: Vec, b: Vec, tol = 1e-7): boolean => dist(a, b) <= tol;
export const angleOf = (a: Vec): number => Math.atan2(a[1], a[0]);

/** Signed area, positive when counter-clockwise. */
export function area(poly: Vec[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) s += cross(poly[i], poly[(i + 1) % poly.length]);
  return s / 2;
}

export const ccw = (poly: Vec[]): Vec[] => (area(poly) < 0 ? [...poly].reverse() : poly);

export function centroid(poly: Vec[]): Vec {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const c = cross(p, q);
    a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < EPS) return mul(poly.reduce((s, p) => add(s, p), [0, 0] as Vec), 1 / poly.length);
  return [x / (3 * a), y / (3 * a)];
}

/** Point strictly inside a simple polygon (even-odd rule). */
export function inside(p: Vec, poly: Vec[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

export function convex(poly: Vec[]): boolean {
  const n = poly.length;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const c = cross(sub(poly[(i + 1) % n], poly[i]), sub(poly[(i + 2) % n], poly[(i + 1) % n]));
    if (Math.abs(c) < EPS) continue;
    const s = Math.sign(c);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return true;
}

/** Proper or touching intersection point of segments ab and cd, or null. */
export function segX(a: Vec, b: Vec, c: Vec, d: Vec): { p: Vec; t: number; u: number } | null {
  const r = sub(b, a), s = sub(d, c);
  const den = cross(r, s);
  if (Math.abs(den) < EPS) return null;
  const t = cross(sub(c, a), s) / den;
  const u = cross(sub(c, a), r) / den;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { p: add(a, mul(r, t)), t, u };
}

/** Intersection of the infinite lines through ab and cd. */
export function lineX(a: Vec, b: Vec, c: Vec, d: Vec): Vec | null {
  const r = sub(b, a), s = sub(d, c);
  const den = cross(r, s);
  if (Math.abs(den) < EPS) return null;
  return add(a, mul(r, cross(sub(c, a), s) / den));
}

/** Distance from p to the segment ab. */
export function segDist(p: Vec, a: Vec, b: Vec): number {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  const t = l2 < EPS ? 0 : Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  return dist(p, add(a, mul(ab, t)));
}

/** Foot of the perpendicular from p to the line ab. */
export function foot(p: Vec, a: Vec, b: Vec): Vec {
  const ab = sub(b, a);
  return add(a, mul(ab, dot(sub(p, a), ab) / dot(ab, ab)));
}

/** Reflection of p in the line ab. */
export function reflect(p: Vec, a: Vec, b: Vec): Vec {
  const f = foot(p, a, b);
  return [2 * f[0] - p[0], 2 * f[1] - p[1]];
}

/** Clip the infinite line through p with direction d to the convex polygon; null if it misses. */
export function clipLine(p: Vec, d: Vec, poly: Vec[]): [Vec, Vec] | null {
  let t0 = -Infinity, t1 = Infinity;
  const P = ccw(poly);
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const n = perp(sub(b, a)); // inward normal for ccw
    const den = dot(n, d);
    const num = dot(n, sub(p, a));
    if (Math.abs(den) < EPS) {
      if (num < -EPS) return null;
      continue;
    }
    const t = -num / den;
    if (den > 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  if (t0 > t1 - EPS) return null;
  return [add(p, mul(d, t0)), add(p, mul(d, t1))];
}

/** Clip a ray from p in direction d to a convex polygon: the far end, or null. */
export function rayEnd(p: Vec, d: Vec, poly: Vec[]): Vec | null {
  const s = clipLine(p, d, poly);
  if (!s) return null;
  const t1 = dot(sub(s[1], p), d) / dot(d, d);
  return t1 > EPS ? s[1] : null;
}

export const SQUARE: Vec[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Round for stable output and snapshots. */
export const r6 = (x: number): number => Math.round(x * 1e6) / 1e6;
export const rv = (p: Vec): Vec => [r6(p[0]), r6(p[1])];
