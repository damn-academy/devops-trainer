// Exact rational numbers on BigInt and the linear algebra the families of
// answers need (rank, kernel membership), so a kernel basis is checked
// without rounding.

export interface Q {
  n: bigint;
  d: bigint;
}

const babs = (x: bigint) => (x < 0n ? -x : x);
function bgcd(a: bigint, b: bigint): bigint {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function q(n: bigint | number, d: bigint | number = 1n): Q {
  let N = BigInt(n);
  let D = BigInt(d);
  if (D === 0n) throw new Error('division by zero');
  if (D < 0n) { N = -N; D = -D; }
  const g = bgcd(N, D) || 1n;
  return { n: N / g, d: D / g };
}

export const ZERO = q(0);
export const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
export const div = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
export const isZero = (a: Q) => a.n === 0n;
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
export const toNumber = (a: Q) => Number(a.n) / Number(a.d);
export const show = (a: Q) => (a.d === 1n ? String(a.n) : `${a.n}/${a.d}`);

/** A rational close to a float when the float is exactly a fraction with a small denominator; null otherwise. */
export function fromNumber(x: number, maxDen = 10_000): Q | null {
  if (!Number.isFinite(x)) return null;
  if (Number.isInteger(x)) return q(BigInt(x));
  // Continued fraction.
  let h0 = 1, h1 = 0, k0 = 0, k1 = 1;
  let v = x;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(v);
    [h0, h1] = [a * h0 + h1, h0];
    [k0, k1] = [a * k0 + k1, k0];
    if (k0 > maxDen) return null;
    if (Math.abs(h0 / k0 - x) < 1e-12 * Math.max(1, Math.abs(x))) return q(BigInt(h0), BigInt(k0));
    const frac = v - a;
    if (frac < 1e-15) break;
    v = 1 / frac;
  }
  return null;
}

/** Reduced row echelon form; returns the rank and the matrix. */
export function rref(m: Q[][]): { rank: number; rows: Q[][]; pivots: number[] } {
  const a = m.map((r) => [...r]);
  const rows = a.length;
  const cols = rows ? a[0].length : 0;
  let r = 0;
  const pivots: number[] = [];
  for (let c = 0; c < cols && r < rows; c++) {
    let p = r;
    while (p < rows && isZero(a[p][c])) p++;
    if (p === rows) continue;
    [a[r], a[p]] = [a[p], a[r]];
    const inv = a[r][c];
    a[r] = a[r].map((x) => div(x, inv));
    for (let i = 0; i < rows; i++) {
      if (i === r || isZero(a[i][c])) continue;
      const f = a[i][c];
      a[i] = a[i].map((x, j) => sub(x, mul(f, a[r][j])));
    }
    pivots.push(c);
    r++;
  }
  return { rank: r, rows: a, pivots };
}

export function matVec(m: Q[][], v: Q[]): Q[] {
  return m.map((row) => row.reduce((s, x, j) => add(s, mul(x, v[j])), ZERO));
}
