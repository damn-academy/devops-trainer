// The pure mathematics behind the living models of module 16: the real
// eigenvalues and eigenvectors of a 2 × 2 matrix, the singular value
// decomposition of a 2 × 2 matrix as «turn, stretch, turn», the one-sided
// Jacobi SVD of a small image, its best rank-k approximation, and the
// intersection of two lines for the conditioning model. The model tests
// (tests/csmath-m16-models.test.ts) check every function on known cases.

import type { M2, V2 } from '../m14/logic';

const EPS = 1e-9;
const hyp = (v: V2) => Math.hypot(v[0], v[1]);
const unit = (v: V2): V2 => { const n = hyp(v); return [v[0] / n, v[1] / n]; };
export const rot90 = (v: V2): V2 => [-v[1], v[0]];

export interface Eig2 {
  /** Real eigenvalues exist. */
  real: boolean;
  /** Every vector is an eigenvector (A = λI). */
  all: boolean;
  /** The eigenvalues, the larger first (empty when not real). */
  l: number[];
  /** Unit eigenvectors, one per distinct direction. */
  v: V2[];
}

/** The real eigenvalues and eigen directions of a 2 × 2 matrix [a b; c d]. */
export function eig2(m: M2): Eig2 {
  const [a, b, c, d] = m;
  const tr = a + d, dt = a * d - b * c;
  const disc = (tr * tr) / 4 - dt;
  if (disc < -EPS) return { real: false, all: false, l: [], v: [] };
  const r = Math.sqrt(Math.max(0, disc));
  const l = [tr / 2 + r, tr / 2 - r];
  if (Math.abs(b) < EPS && Math.abs(c) < EPS && Math.abs(a - d) < EPS) return { real: true, all: true, l, v: [[1, 0], [0, 1]] };
  const dir = (x: number): V2 => {
    if (Math.abs(b) > EPS) return unit([b, x - a]);
    if (Math.abs(c) > EPS) return unit([x - d, c]);
    return Math.abs(x - a) < EPS ? [1, 0] : [0, 1];
  };
  const v = r < EPS ? [dir(l[0])] : [dir(l[0]), dir(l[1])];
  return { real: true, all: false, l, v };
}

export interface Svd2 {
  /** Singular values, the larger first. */
  s: [number, number];
  /** Right singular vectors (columns of V); V is a turn. */
  v: [V2, V2];
  /** Left singular vectors (columns of U); U is a turn, or a mirror when det A < 0. */
  u: [V2, V2];
}

/** The SVD of a 2 × 2 matrix through the eigenvectors of AᵀA. */
export function svd2(m: M2): Svd2 {
  const [a, b, c, d] = m;
  const g: M2 = [a * a + c * c, a * b + c * d, a * b + c * d, b * b + d * d];
  const e = eig2(g);
  const v1: V2 = e.all ? [1, 0] : e.v[0];
  const v2 = rot90(v1);
  const s1 = Math.sqrt(Math.max(0, e.l[0])), s2 = Math.sqrt(Math.max(0, e.l[1]));
  const av = (v: V2): V2 => [a * v[0] + b * v[1], c * v[0] + d * v[1]];
  const u1: V2 = s1 > EPS ? unit(av(v1)) : [1, 0];
  const u2: V2 = s2 > EPS ? unit(av(v2)) : rot90(u1);
  return { s: [s1, s2], v: [v1, v2], u: [u1, u2] };
}

// ── the image of the compression model ───────────────────────────────────

/** One-sided Jacobi SVD of an m × n matrix (m ≥ n): A = U diag(s) Vᵀ, singular values sorted, the larger first. */
export function svdJacobi(a: number[][]): { s: number[]; u: number[][]; v: number[][] } {
  const m = a.length, n = a[0].length;
  const w = a.map((r) => [...r]);
  const v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let al = 0, be = 0, ga = 0;
        for (let i = 0; i < m; i++) { al += w[i][p] * w[i][p]; be += w[i][q] * w[i][q]; ga += w[i][p] * w[i][q]; }
        if (Math.abs(ga) < 1e-12 * Math.sqrt(al * be) || Math.abs(ga) < 1e-15) continue;
        off = Math.max(off, Math.abs(ga) / Math.sqrt(al * be));
        const zeta = (be - al) / (2 * ga);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
        for (let i = 0; i < m; i++) { const x = w[i][p], y = w[i][q]; w[i][p] = cs * x - sn * y; w[i][q] = sn * x + cs * y; }
        for (let i = 0; i < n; i++) { const x = v[i][p], y = v[i][q]; v[i][p] = cs * x - sn * y; v[i][q] = sn * x + cs * y; }
      }
    }
    if (off < 1e-12) break;
  }
  const s = Array.from({ length: n }, (_, j) => Math.sqrt(w.reduce((acc, r) => acc + r[j] * r[j], 0)));
  const order: number[] = s.map((x, j): [number, number] => [x, j]).sort((x, y) => y[0] - x[0]).map(([, j]) => j);
  const u = w.map((r) => order.map((j) => (s[j] > 1e-12 ? r[j] / s[j] : 0)));
  return { s: order.map((j) => s[j]), u, v: v.map((r) => order.map((j) => r[j])) };
}

/** The best rank-k approximation from a computed SVD: the sum of the first k terms σᵢ uᵢ vᵢᵀ. */
export function lowRank(d: { s: number[]; u: number[][]; v: number[][] }, k: number): number[][] {
  const m = d.u.length, n = d.v.length;
  const out = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let r = 0; r < Math.min(k, d.s.length); r++) {
    const sr = d.s[r];
    for (let i = 0; i < m; i++) {
      const ui = d.u[i][r] * sr;
      if (ui === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += ui * d.v[j][r];
    }
  }
  return out;
}

// A 5 × 7 bitmap font for the letters of the picture.
const FONT: Record<string, string[]> = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
};

/** The generated grey picture of the compression model, values 0…1: a gradient, a disc, a tilted bar, a chequered patch and the text SVD. */
export function picture(size = 64): number[][] {
  const img = Array.from({ length: size }, () => Array.from({ length: size }, (_, j) => 0.25 + 0.35 * (j / (size - 1))));
  const c = size * 0.7, r = size * 0.18;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if ((i - size * 0.3) ** 2 + (j - c) ** 2 < r * r) img[i][j] = 0.95;
      // A bar tilted at 30°: hard for a low rank, because it is not aligned with rows or columns.
      const u = (j - size * 0.3) * Math.cos(Math.PI / 6) + (i - size * 0.35) * Math.sin(Math.PI / 6);
      const w = -(j - size * 0.3) * Math.sin(Math.PI / 6) + (i - size * 0.35) * Math.cos(Math.PI / 6);
      if (Math.abs(u) < size * 0.2 && Math.abs(w) < size * 0.04) img[i][j] = 0.08;
      if (i >= size * 0.08 && i < size * 0.08 + 16 && j >= size * 0.06 && j < size * 0.06 + 16) img[i][j] = ((Math.floor((i - size * 0.08) / 4) + Math.floor((j - size * 0.06) / 4)) % 2) ? 0.9 : 0.15;
    }
  }
  const scaleF = Math.max(1, Math.floor(size / 32));
  const top = Math.round(size * 0.68), left = Math.round(size * 0.12);
  ['S', 'V', 'D'].forEach((ch, k) => {
    FONT[ch].forEach((row, y) => [...row].forEach((bit, x) => {
      if (bit !== '1') return;
      for (let dy = 0; dy < scaleF; dy++) for (let dx = 0; dx < scaleF; dx++) {
        const i = top + y * scaleF + dy, j = left + (k * 6 + x) * scaleF + dx;
        if (i < size && j < size) img[i][j] = 0.02;
      }
    }));
  });
  return img;
}

/** The squared Frobenius norm of the difference of two matrices. */
export const frob2 = (a: number[][], b: number[][]) => a.reduce((s, r, i) => s + r.reduce((t, x, j) => t + (x - b[i][j]) ** 2, 0), 0);

// ── two lines for the conditioning model ─────────────────────────────────

/** The intersection of a₁x + b₁y = c₁ and a₂x + b₂y = c₂ by Cramer's rule, or null for parallel lines. */
export function meet(r1: [number, number, number], r2: [number, number, number]): V2 | null {
  const dt = r1[0] * r2[1] - r1[1] * r2[0];
  if (Math.abs(dt) < 1e-12) return null;
  return [(r1[2] * r2[1] - r1[1] * r2[2]) / dt, (r1[0] * r2[2] - r1[2] * r2[0]) / dt];
}

/** The condition number σ₁ / σ₂ of a 2 × 2 matrix (Infinity when it is singular). */
export function cond2(m: M2): number {
  const s = svd2(m).s;
  return s[1] < 1e-12 ? Infinity : s[0] / s[1];
}
