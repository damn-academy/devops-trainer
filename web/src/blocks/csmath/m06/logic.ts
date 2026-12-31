// The pure mathematics behind the living models and generators of module 6:
// arithmetic on a dial, the multiplication table modulo n, necklaces of p
// beads, fast exponentiation by the bits of the exponent, the walk over the
// torus of remainders and the buckets of a hash table. tests/csmath-m06-
// models.test.ts checks every function against brute force.

import { egcd, gcd } from '../m05/logic';

export { egcd, gcd };

export const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** The inverse of a modulo n, or null when gcd(a, n) > 1. */
export function inverse(a: number, n: number): number | null {
  const e = egcd(mod(a, n), n);
  return e.g === 1 ? mod(e.x, n) : null;
}

/** Euler's φ(n) by counting. */
export function phi(n: number): number {
  let c = 0;
  for (let k = 1; k <= n; k++) if (gcd(k, n) === 1) c++;
  return c;
}

/** a^e mod n with BigInt, by repeated squaring. */
export function powmod(a: bigint, e: bigint, n: bigint): bigint {
  let r = 1n, b = ((a % n) + n) % n;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % n;
    b = (b * b) % n;
    e >>= 1n;
  }
  return r % n;
}

/** One step of left-to-right exponentiation: square, then multiply if the bit is 1. */
export interface PowStep {
  bit: 0 | 1;
  /** The exponent read so far (the prefix of the bits). */
  prefix: number;
  value: number;
  squarings: number;
  multiplications: number;
}

/** Left-to-right square-and-multiply on the bits of e, with the running counts of multiplications. */
export function powSteps(a: number, e: number, n: number): PowStep[] {
  const bits = e.toString(2).split('').map((b) => Number(b) as 0 | 1);
  const out: PowStep[] = [];
  let v = 1, prefix = 0, sq = 0, mul = 0;
  bits.forEach((bit, i) => {
    if (i > 0) { v = (v * v) % n; sq++; }
    prefix = prefix * 2 + bit;
    if (bit) { v = i === 0 ? a % n : (v * a) % n; if (i > 0) mul++; }
    out.push({ bit, prefix, value: v, squarings: sq, multiplications: mul });
  });
  return out;
}

/** The number of multiplications square-and-multiply needs for e ≥ 1: (bits − 1) squarings plus (ones − 1). */
export const fastCount = (e: bigint): number => {
  const s = e.toString(2);
  return s.length - 1 + (s.split('1').length - 2);
};

/** The solution of x ≡ r₁ (mod m₁), x ≡ r₂ (mod m₂) in [0, m₁m₂), or null if the moduli share a factor and it does not exist. */
export function crt2(r1: number, m1: number, r2: number, m2: number): number | null {
  const g = gcd(m1, m2);
  if ((r2 - r1) % g !== 0) return null;
  if (g !== 1) {
    const L = (m1 / g) * m2;
    for (let x = mod(r1, m1); x < L; x += m1) if (mod(x, m2) === mod(r2, m2)) return x;
    return null;
  }
  const inv = inverse(m1, m2)!;
  return mod(r1 + m1 * mod((r2 - r1) * inv, m2), m1 * m2);
}

/** Necklaces of p beads in a colours as strings; each with its class of rotations. */
export function necklaces(p: number, a: number): { word: string; cls: string }[] {
  const out: { word: string; cls: string }[] = [];
  const total = a ** p;
  for (let k = 0; k < total; k++) {
    let w = '', x = k;
    for (let i = 0; i < p; i++) { w = String(x % a) + w; x = Math.floor(x / a); }
    let min = w;
    for (let r = 1; r < p; r++) { const t = w.slice(r) + w.slice(0, r); if (t < min) min = t; }
    out.push({ word: w, cls: min });
  }
  return out;
}

/** Which cells of the m × n torus the token visits from (0, 0) stepping one diagonal cell at a time. */
export function torusVisits(m: number, n: number): number[][] {
  const at: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(-1));
  for (let k = 0; ; k++) {
    const r = k % m, c = k % n;
    if (at[r][c] >= 0) break;
    at[r][c] = k;
  }
  return at;
}

/** Bucket loads of keys start, start + step, … (count keys) in a table of m buckets. */
export function bucketLoads(m: number, step: number, count: number, start = 0): number[] {
  const loads = new Array<number>(m).fill(0);
  for (let i = 0; i < count; i++) loads[mod(start + i * step, m)]++;
  return loads;
}

export const usedBuckets = (m: number, step: number): number => m / gcd(m, step);
