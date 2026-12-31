// The pure mathematics of the living models of module 15: projections onto a
// line and a plane, the least-squares line and the line that minimises the
// perpendicular distances, Gram–Schmidt step by step and QR of small
// matrices. Everything here is plain arithmetic on number arrays, so the
// tests can check it against hand computations.

export type V3 = [number, number, number];
export type V2 = [number, number];

export const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
export const len = (u: number[]) => Math.sqrt(dot(u, u));
export const sub = <T extends number[]>(u: T, v: T): T => u.map((x, i) => x - v[i]) as T;
export const add = <T extends number[]>(u: T, v: T): T => u.map((x, i) => x + v[i]) as T;
export const scale = <T extends number[]>(k: number, u: T): T => u.map((x) => k * x) as T;
export const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
/** The angle between two nonzero vectors in degrees. */
export const angle = (u: number[], v: number[]) => (Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v))))) * 180) / Math.PI;

/** The projection of b onto the line through a: (a·b / a·a) a. */
export const projLine = <T extends number[]>(b: T, a: T): T => scale(dot(a, b) / dot(a, a), a);

/** The projection of b onto the plane spanned by a1, a2 (solved through the normal equations of the 3 × 2 matrix). */
export function projPlane(b: V3, a1: V3, a2: V3): V3 {
  const g11 = dot(a1, a1), g12 = dot(a1, a2), g22 = dot(a2, a2);
  const r1 = dot(a1, b), r2 = dot(a2, b);
  const d = g11 * g22 - g12 * g12;
  const x1 = (r1 * g22 - r2 * g12) / d, x2 = (g11 * r2 - g12 * r1) / d;
  return add(scale(x1, a1), scale(x2, a2));
}

/** The point straight below b on the plane, moving only along the z axis (the broken «vertical shadow»). */
export function dropVertical(b: V3, n: V3): V3 {
  if (Math.abs(n[2]) < 1e-12) return b;
  const z = -(n[0] * b[0] + n[1] * b[1]) / n[2];
  return [b[0], b[1], z];
}

/** The least-squares line y = c + d·t through the points, from the normal equations. */
export function fitLine(ts: number[], ys: number[]): { c: number; d: number } {
  const n = ts.length;
  const st = ts.reduce((s, x) => s + x, 0), sy = ys.reduce((s, x) => s + x, 0);
  const stt = dot(ts, ts), sty = dot(ts, ys);
  const det = n * stt - st * st;
  return { c: (stt * sy - st * sty) / det, d: (n * sty - st * sy) / det };
}

/** The line through the centre of the points that minimises the sum of squared perpendicular distances. */
export function fitPerp(ts: number[], ys: number[]): { c: number; d: number } {
  const n = ts.length;
  const mt = ts.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, x) => s + x, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  ts.forEach((t, i) => { const a = t - mt, b = ys[i] - my; sxx += a * a; syy += b * b; sxy += a * b; });
  // The direction angle that maximises the spread along the line.
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const d = Math.tan(th);
  return { c: my - d * mt, d };
}

/** The sum of squared vertical distances from the points to y = c + d·t. */
export const energyVert = (ts: number[], ys: number[], c: number, d: number) => ts.reduce((s, t, i) => s + (ys[i] - c - d * t) ** 2, 0);
/** The sum of squared perpendicular distances from the points to y = c + d·t. */
export const energyPerp = (ts: number[], ys: number[], c: number, d: number) => energyVert(ts, ys, c, d) / (1 + d * d);
/** The foot of the perpendicular from (t, y) to y = c + d·t. */
export function footPerp(t: number, y: number, c: number, d: number): V2 {
  const s = (t + d * (y - c)) / (1 + d * d);
  return [s, c + d * s];
}

export interface GsStep {
  /** The orthonormal vectors built so far. */
  qs: V3[];
  /** The vector being straightened, after the subtraction (or null between vectors). */
  w: V3 | null;
  /** The projections subtracted at this step. */
  shadows: V3[];
  /** Which original vector is being worked on (0, 1, 2). */
  k: number;
  kind: 'start' | 'normalise' | 'subtract';
}

/**
 * Gram–Schmidt as a list of steps: normalise a1; subtract from a2 its projection on q1, normalise; subtract
 * from a3 its projections on q1 and q2, normalise. With `raw` the projections are taken on the original
 * vectors without dividing by their length, which is the broken model.
 */
export function gramSchmidt(a: V3[], raw = false): GsStep[] {
  const steps: GsStep[] = [{ qs: [], w: null, shadows: [], k: 0, kind: 'start' }];
  const qs: V3[] = [];
  for (let k = 0; k < a.length; k++) {
    let w = a[k];
    if (k > 0) {
      const shadows = qs.map((q, i) => (raw ? scale(dot(a[i], a[k]), a[i]) : scale(dot(q, a[k]), q)));
      w = shadows.reduce((acc, s) => sub(acc, s), a[k]);
      steps.push({ qs: [...qs], w, shadows, k, kind: 'subtract' });
    }
    qs.push(scale(1 / len(w), w));
    steps.push({ qs: [...qs], w: null, shadows: [], k, kind: 'normalise' });
  }
  return steps;
}

/** QR of a matrix given by its columns: Q from Gram–Schmidt, R = QᵀA (upper triangular). */
export function qr(cols: number[][]): { q: number[][]; r: number[][] } {
  const q: number[][] = [];
  for (const a of cols) {
    let w = a;
    for (const e of q) w = sub(w, scale(dot(e, a), e));
    q.push(scale(1 / len(w), w));
  }
  const r = cols.map((_, i) => cols.map((a, j) => (j < i ? 0 : dot(q[i], a))));
  return { q, r };
}
