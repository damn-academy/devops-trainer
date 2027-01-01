// Pure vector arithmetic of the living models of module 13. The models draw
// what these functions compute, and tests/csmath-m13-models.test.ts checks
// them, because the lesson text and the predictions rest on their results.

export type Vec = number[];

export const add = (u: Vec, v: Vec): Vec => u.map((x, i) => x + v[i]);
export const sub = (u: Vec, v: Vec): Vec => u.map((x, i) => x - v[i]);
export const scale = (k: number, v: Vec): Vec => v.map((x) => k * x);
/** a·u + b·v. */
export const combo = (a: number, u: Vec, b: number, v: Vec): Vec => add(scale(a, u), scale(b, v));
export const dot = (u: Vec, v: Vec): number => u.reduce((s, x, i) => s + x * v[i], 0);
export const len = (v: Vec): number => Math.sqrt(dot(v, v));

/** The ℓp norm; p = Infinity gives the largest absolute value. For p < 1 the formula is computed, although it is no longer a norm. */
export function lp(v: Vec, p: number): number {
  if (p === Infinity) return Math.max(...v.map(Math.abs));
  return v.reduce((s, x) => s + Math.abs(x) ** p, 0) ** (1 / p);
}

/** The cosine of the angle between two nonzero vectors, or NaN when one of them is zero. */
export function cosine(u: Vec, v: Vec): number {
  const d = len(u) * len(v);
  return d === 0 ? NaN : Math.max(-1, Math.min(1, dot(u, v) / d));
}

/** The angle between two nonzero vectors in degrees. */
export const angleDeg = (u: Vec, v: Vec): number => (Math.acos(cosine(u, v)) * 180) / Math.PI;

/** The signed length of the shadow of u on the direction of v: u·v / |v|. */
export const shadowLen = (u: Vec, v: Vec): number => dot(u, v) / len(v);

/** The foot of the shadow of u on the line of v: (u·v / v·v)·v. */
export const shadowFoot = (u: Vec, v: Vec): Vec => scale(dot(u, v) / dot(v, v), v);

/** The number of independent vectors among the given ones (Gaussian elimination with a tolerance). */
export function rank(vs: Vec[], eps = 1e-9): number {
  const m = vs.map((v) => [...v]);
  let r = 0;
  const cols = m[0]?.length ?? 0;
  for (let c = 0; c < cols && r < m.length; c++) {
    let piv = r;
    for (let i = r + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[piv][c])) piv = i;
    if (Math.abs(m[piv][c]) < eps) continue;
    [m[r], m[piv]] = [m[piv], m[r]];
    for (let i = 0; i < m.length; i++) {
      if (i === r) continue;
      const f = m[i][c] / m[r][c];
      for (let j = c; j < cols; j++) m[i][j] -= f * m[r][j];
    }
    r++;
  }
  return r;
}

/** Coefficients a, b with a·u + b·v = w in the plane, or null when u and v lie on one line. */
export function coords2(u: Vec, v: Vec, w: Vec): [number, number] | null {
  const d = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(d) < 1e-12) return null;
  return [(w[0] * v[1] - w[1] * v[0]) / d, (u[0] * w[1] - u[1] * w[0]) / d];
}

/** A seeded sequence of numbers in [lo, hi): the spray of the paint model is the same on every run. */
export function sprayCoefs(n: number, lo = -3, hi = 3): [number, number][] {
  let a = 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, () => [lo + (hi - lo) * next(), lo + (hi - lo) * next()] as [number, number]);
}

/** Point of the ℓp unit circle at the parameter t (for drawing): |x|^p + |y|^p = 1. */
export function lpCircle(p: number, t: number): [number, number] {
  const c = Math.cos(t), s = Math.sin(t);
  if (p === Infinity) {
    const m = Math.max(Math.abs(c), Math.abs(s));
    return [c / m, s / m];
  }
  const r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (1 / p);
  return [c / r, s / r];
}

/**
 * The point of the line a·x + b·y = c closest to the origin in the ℓp norm
 * (p = 1, 2 or ∞), with the smallest radius: where the growing unit ball
 * first touches the line. For p = 1 it is a corner on an axis.
 */
export function touch(p: number, a: number, b: number, c: number): { at: [number, number]; r: number } {
  if (p === 1) {
    // The corner on the axis of the larger coefficient: x = c/a or y = c/b.
    return Math.abs(a) >= Math.abs(b) ? { at: [c / a, 0], r: Math.abs(c / a) } : { at: [0, c / b], r: Math.abs(c / b) };
  }
  if (p === Infinity) {
    // The corner (t·sign a, t·sign b) with t = |c| / (|a| + |b|).
    const t = c / (Math.abs(a) + Math.abs(b));
    return { at: [t * Math.sign(a), t * Math.sign(b)], r: Math.abs(t) };
  }
  // The general p > 1: the dual exponent q, and the closest point x_i = sign(a_i)|a_i|^(q−1) scaled.
  const q = p / (p - 1);
  const k = c / (Math.abs(a) ** q + Math.abs(b) ** q);
  const x = Math.sign(a) * Math.abs(a) ** (q - 1) * k;
  const y = Math.sign(b) * Math.abs(b) ** (q - 1) * k;
  return { at: [x, y], r: lp([x, y], p) };
}

/** A number for a caption: rounded to two places, Russian or English decimal mark. */
export const num = (v: number, lang: 'ru' | 'en', places = 2): string => {
  const r = Math.round(v * 10 ** places) / 10 ** places;
  const s = String(Object.is(r, -0) ? 0 : r);
  return (lang === 'ru' ? s.replace('.', ',') : s).replace('-', '−');
};

/** A vector for a caption: (2; −1) in both languages, decimals by language. */
export const vec = (v: Vec, lang: 'ru' | 'en'): string => `(${v.map((x) => num(x, lang)).join('; ')})`;
