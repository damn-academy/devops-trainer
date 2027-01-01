// Functions of module 9 «Суммы, рекуррентности и асимптотика», shared by the
// models, the generators and the tests.

/** 1 + 2 + … + n. */
export const gauss = (n: number): number => (n * (n + 1)) / 2;

/** 1 + q + q² + … + qⁿ for an integer q ≠ 1. */
export function geometric(q: number, n: number): number {
  return q === 1 ? n + 1 : (q ** (n + 1) - 1) / (q - 1);
}

/** Hₙ = 1 + 1/2 + … + 1/n. */
export function harmonic(n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += 1 / k;
  return s;
}

/** The harmonic number Hₙ as an exact fraction [numerator, denominator]. */
export function harmonicFrac(n: number): [bigint, bigint] {
  let p = 0n, q = 1n;
  for (let k = 1; k <= n; k++) {
    const K = BigInt(k);
    p = p * K + q;
    q *= K;
    const g = gcd(p, q);
    p /= g; q /= g;
  }
  return [p, q];
}

function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

/**
 * Offsets of n identical books of length 1 stacked with the largest overhang:
 * book k from the top sticks out 1/(2k) beyond the book under it, so the top
 * book reaches Hₙ/2 beyond the table edge. Returned from the top book down:
 * the x of each book's right end, the table edge at x = 0.
 */
export function bookEnds(n: number): number[] {
  const ends: number[] = [];
  let x = 0;
  for (let k = n; k >= 1; k--) {
    x += 1 / (2 * k);
    ends.unshift(x);
  }
  return ends;
}

/** The smallest number of books whose overhang exceeds the length of one book. */
export function booksPastOne(limit = 1): number {
  let n = 0;
  while (harmonic(n) / 2 <= limit) n++;
  return n;
}

/** Ways to tile a path of length n with tiles of length 1 and 2. */
export function tilings(n: number): number {
  let a = 1, b = 1; // n = 0, n = 1
  if (n <= 0) return n === 0 ? 1 : 0;
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}

/** All tilings of a path of length n as lists of tile lengths. */
export function tilingList(n: number): number[][] {
  if (n === 0) return [[]];
  if (n < 0) return [];
  return [...tilingList(n - 1).map((t) => [1, ...t]), ...tilingList(n - 2).map((t) => [2, ...t])];
}

/** Fibonacci numbers F₀ = 0, F₁ = 1. */
export function fib(n: number): number {
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}

/** The first `count` terms of aₙ = c₁aₙ₋₁ + c₂aₙ₋₂ from a₀, a₁. */
export function linear2(c1: number, c2: number, a0: number, a1: number, count: number): number[] {
  const out = [a0, a1];
  while (out.length < count) out.push(c1 * out[out.length - 1] + c2 * out[out.length - 2]);
  return out.slice(0, count);
}

/** Work of every level of the recursion tree of T(n) = aT(n/b) + n^d, n = b^levels. */
export function levelWork(a: number, b: number, d: number, levels: number): number[] {
  const n = b ** levels;
  const out: number[] = [];
  for (let j = 0; j <= levels; j++) out.push(a ** j * (n / b ** j) ** d);
  return out;
}

export type MasterCase = 'leaves' | 'even' | 'root';

/** Which case of the master theorem T(n) = aT(n/b) + Θ(n^d) falls into. */
export function masterCase(a: number, b: number, d: number): MasterCase {
  const e = Math.log(a) / Math.log(b);
  if (Math.abs(e - d) < 1e-9) return 'even';
  return e > d ? 'leaves' : 'root';
}

/** Comparisons of merge sort that splits at len // 2 and merges by comparing heads. */
export function mergeCount(xs: number[]): [number[], number] {
  if (xs.length <= 1) return [xs.slice(), 0];
  const m = Math.floor(xs.length / 2);
  const [l, cl] = mergeCount(xs.slice(0, m));
  const [r, cr] = mergeCount(xs.slice(m));
  const out: number[] = [];
  let i = 0, j = 0, c = cl + cr;
  while (i < l.length && j < r.length) {
    c++;
    if (l[i] <= r[j]) out.push(l[i++]);
    else out.push(r[j++]);
  }
  return [[...out, ...l.slice(i), ...r.slice(j)], c];
}

/** The worst case W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, W(0) = W(1) = 0. */
export function mergeWorst(n: number): number {
  if (n <= 1) return 0;
  const m = Math.floor(n / 2);
  return mergeWorst(m) + mergeWorst(n - m) + n - 1;
}

/** Ways to pay `sum` with coins of the given values, order ignored. */
export function change(sum: number, coins: number[]): number {
  const ways = Array(sum + 1).fill(0);
  ways[0] = 1;
  for (const c of coins) for (let s = c; s <= sum; s++) ways[s] += ways[s - c];
  return ways[sum];
}
