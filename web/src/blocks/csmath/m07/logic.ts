// The arithmetic of module 7 «Криптография на числах»: XOR tapes and the
// 32 × 32 pictures for the two-time pad, Diffie–Hellman with paints and with
// numbers, textbook RSA with its four attacks, point addition on an elliptic
// curve over the reals and over a small prime field, and Babai rounding on a
// two-dimensional lattice. Models, generators and tests all use these
// functions, so every number a lesson quotes is computed in one place.

import { egcd, gcd, inverse, mod, powmod } from '../m06/logic';

export { egcd, gcd, inverse, mod, powmod };

// ── XOR and the one-time pad ──────────────────────────────────────────────

/** A small deterministic generator (mulberry32), so a key is the same on every screen. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const xorBits = (a: number[], b: number[]): number[] => a.map((x, i) => x ^ b[i]);

export const randomBits = (n: number, seed: number): number[] => {
  const r = rng(seed);
  return Array.from({ length: n }, () => (r() < 0.5 ? 1 : 0));
};

/** The 8 bits of a character code, high bit first. */
export const charBits = (ch: string): number[] => [...Array(8).keys()].map((k) => (ch.charCodeAt(0) >> (7 - k)) & 1);

export const bitsToChar = (b: number[]): string => String.fromCharCode(b.reduce((v, x) => v * 2 + x, 0));

export const SIDE = 32;

/** Two pictures of 32 × 32 pixels: a ring and a cross inside a square frame. */
export function picture(kind: 'ring' | 'cross'): number[] {
  const px: number[] = [];
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const cx = x - 15.5, cy = y - 15.5;
      if (kind === 'ring') {
        const r = Math.hypot(cx, cy);
        px.push(r > 7 && r < 12.5 ? 1 : 0);
      } else {
        const frame = x === 3 || x === 28 || y === 3 || y === 28;
        const inside = x > 3 && x < 28 && y > 3 && y < 28;
        const bar = inside && (Math.abs(cx) < 2.5 || Math.abs(cy) < 2.5);
        px.push((frame && x >= 3 && x <= 28 && y >= 3 && y <= 28) || bar ? 1 : 0);
      }
    }
  return px;
}

// ── Diffie–Hellman ────────────────────────────────────────────────────────

export type RGB = [number, number, number];

/** A mixture is a list of paints; its colour is the average of their colours. */
export const mixColour = (paints: RGB[]): RGB => {
  const s = paints.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]] as RGB, [0, 0, 0] as RGB);
  return s.map((v) => Math.round(v / paints.length)) as RGB;
};

export const sameColour = (a: RGB, b: RGB): boolean => a.every((v, i) => Math.abs(v - b[i]) <= 1);

export interface DhNumbers {
  p: number;
  g: number;
  a: number;
  b: number;
  A: number;
  B: number;
  /** What Alice computes from B and what Bob computes from A. */
  kA: number;
  kB: number;
}

export function dh(p: number, g: number, a: number, b: number): DhNumbers {
  const pw = (x: number, e: number) => Number(powmod(BigInt(x), BigInt(e), BigInt(p)));
  const A = pw(g, a), B = pw(g, b);
  return { p, g, a, b, A, B, kA: pw(B, a), kB: pw(A, b) };
}

/** Mallory sits in the middle with her own secret m and talks to each side separately. */
export function dhMitm(p: number, g: number, a: number, b: number, m: number): { M: number; kAlice: number; kBob: number } {
  const pw = (x: number, e: number) => Number(powmod(BigInt(x), BigInt(e), BigInt(p)));
  const M = pw(g, m);
  return { M, kAlice: pw(M, a), kBob: pw(M, b) };
}

/** The smallest x ≥ 1 with g^x ≡ h (mod p), by trying x = 1, 2, …; null if there is none below p. */
export function discreteLog(g: number, h: number, p: number): number | null {
  let v = 1;
  for (let x = 1; x < p; x++) {
    v = (v * g) % p;
    if (v === h % p) return x;
  }
  return null;
}

/** Whether g generates all of 1 … p − 1 modulo the prime p. */
export function isGenerator(g: number, p: number): boolean {
  const seen = new Set<number>();
  let v = 1;
  for (let k = 1; k < p; k++) {
    v = (v * g) % p;
    seen.add(v);
  }
  return seen.size === p - 1;
}

// ── RSA ───────────────────────────────────────────────────────────────────

export interface RsaKey {
  p: number;
  q: number;
  n: number;
  phi: number;
  e: number;
  d: number;
}

/** A textbook key from two primes and e; null when e shares a divisor with φ(n). */
export function rsaKey(p: number, q: number, e: number): RsaKey | null {
  const n = p * q, phi = (p - 1) * (q - 1);
  const d = inverse(e, phi);
  return d === null ? null : { p, q, n, phi, e, d };
}

export const rsaEnc = (m: bigint, e: bigint, n: bigint): bigint => powmod(m, e, n);

/** The powers m, m², …, m^k modulo n: the orbit of the hand on the dial of n marks. */
export function orbit(m: number, k: number, n: number): number[] {
  const out: number[] = [];
  let v = 1;
  for (let i = 1; i <= k; i++) {
    v = (v * m) % n;
    out.push(v);
  }
  return out;
}

/** The integer k-th root of x when x is an exact k-th power, else null (BigInt, Newton's method). */
export function exactRoot(x: bigint, k: number): bigint | null {
  if (x < 0n) return null;
  if (x < 2n) return x;
  const K = BigInt(k);
  let r = 1n << BigInt(Math.ceil(x.toString(2).length / k) + 1);
  for (;;) {
    const next = ((K - 1n) * r + x / r ** (K - 1n)) / K;
    if (next >= r) break;
    r = next;
  }
  while (r ** K > x) r--;
  while ((r + 1n) ** K <= x) r++;
  return r ** K === x ? r : null;
}

/** Chinese remainder theorem for any number of pairwise coprime moduli (BigInt). */
export function crtBig(rs: bigint[], ms: bigint[]): bigint {
  const M = ms.reduce((a, b) => a * b, 1n);
  let x = 0n;
  ms.forEach((m, i) => {
    const Mi = M / m;
    x += rs[i] * Mi * invBig(Mi % m, m);
  });
  return ((x % M) + M) % M;
}

export function egcdBig(a: bigint, b: bigint): { g: bigint; x: bigint; y: bigint } {
  let [r0, r1, x0, x1, y0, y1] = [a, b, 1n, 0n, 0n, 1n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [x0, x1] = [x1, x0 - q * x1];
    [y0, y1] = [y1, y0 - q * y1];
  }
  return { g: r0, x: x0, y: y0 };
}

export function invBig(a: bigint, n: bigint): bigint {
  const { g, x } = egcdBig(((a % n) + n) % n, n);
  if (g !== 1n) throw new Error('not invertible');
  return ((x % n) + n) % n;
}

/** Håstad's broadcast attack: the same m sent with e = 3 to three moduli. */
export function hastad(cs: bigint[], ns: bigint[]): bigint | null {
  return exactRoot(crtBig(cs, ns), cs.length);
}

/** The same m encrypted with coprime e1 and e2 under one modulus n. */
export function commonModulus(c1: bigint, c2: bigint, e1: bigint, e2: bigint, n: bigint): bigint {
  const { x: s, y: t } = egcdBig(e1, e2);
  const pw = (c: bigint, k: bigint) => (k >= 0n ? powmod(c, k, n) : powmod(invBig(c, n), -k, n));
  return (pw(c1, s) * pw(c2, t)) % n;
}

/** Fermat's method: n = a² − b² with a starting at ⌈√n⌉; the number of tries is returned too. */
export function fermatFactor(n: bigint, limit = 1_000_000): { p: bigint; q: bigint; tries: number } | null {
  let a = sqrtCeil(n);
  for (let t = 1; t <= limit; t++, a++) {
    const b2 = a * a - n;
    const b = exactRoot(b2, 2);
    if (b !== null) return { p: a - b, q: a + b, tries: t };
  }
  return null;
}

export function sqrtCeil(n: bigint): bigint {
  if (n < 2n) return n;
  let r = exactRootFloor(n);
  if (r * r < n) r++;
  return r;
}

export function exactRootFloor(n: bigint): bigint {
  let x = n, y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}

/** The smallest prime factor by trial division (for the «small modulus» attack). */
export function smallestFactor(n: number): number {
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return k;
  return n;
}

// ── Elliptic curves ───────────────────────────────────────────────────────

export type Pt = [number, number] | null;

export const discriminant = (a: number, b: number): number => 4 * a ** 3 + 27 * b ** 2;

/** P + Q on y² = x³ + ax + b over the reals; null is the point at infinity. */
export function ecAddReal(P: Pt, Q: Pt, a: number): Pt {
  if (!P) return Q;
  if (!Q) return P;
  const [x1, y1] = P, [x2, y2] = Q;
  let s: number;
  if (Math.abs(x1 - x2) < 1e-9) {
    if (Math.abs(y1 + y2) < 1e-9) return null;
    s = (3 * x1 * x1 + a) / (2 * y1);
  } else s = (y2 - y1) / (x2 - x1);
  const x3 = s * s - x1 - x2;
  return [x3, s * (x1 - x3) - y1];
}

/** P + Q over the field Z_p. */
export function ecAddMod(P: Pt, Q: Pt, a: number, p: number): Pt {
  if (!P) return Q;
  if (!Q) return P;
  const [x1, y1] = P, [x2, y2] = Q;
  let s: number;
  if (x1 === x2) {
    if (mod(y1 + y2, p) === 0) return null;
    s = mod((3 * x1 * x1 + a) * (inverse(mod(2 * y1, p), p) as number), p);
  } else s = mod((y2 - y1) * (inverse(mod(x2 - x1, p), p) as number), p);
  const x3 = mod(s * s - x1 - x2, p);
  return [x3, mod(s * (x1 - x3) - y1, p)];
}

/** k·P over Z_p by repeated addition (k is small in the model). */
export function ecMul(k: number, P: Pt, a: number, p: number): Pt {
  let R: Pt = null;
  for (let i = 0; i < k; i++) R = ecAddMod(R, P, a, p);
  return R;
}

/** All affine points of y² = x³ + ax + b over Z_p. */
export function ecPoints(a: number, b: number, p: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - (x * x * x + a * x + b), p) === 0) out.push([x, y]);
  return out;
}

/** The order of P: the smallest k ≥ 1 with k·P = O. */
export function ecOrder(P: Pt, a: number, p: number): number {
  let R = P, k = 1;
  while (R && k < 10 * p) {
    R = ecAddMod(R, P, a, p);
    k++;
  }
  return k;
}

// ── Lattices ──────────────────────────────────────────────────────────────

export type V2 = [number, number];

/** Babai rounding: write t in the basis (b1, b2), round both coordinates, map back. */
export function babai(t: V2, b1: V2, b2: V2): { coeffs: V2; point: V2 } {
  const det = b1[0] * b2[1] - b2[0] * b1[1];
  const u = (t[0] * b2[1] - b2[0] * t[1]) / det;
  const v = (b1[0] * t[1] - t[0] * b1[1]) / det;
  const c: V2 = [Math.round(u), Math.round(v)];
  return { coeffs: c, point: [c[0] * b1[0] + c[1] * b2[0], c[0] * b1[1] + c[1] * b2[1]] };
}

/** The lattice point nearest to t, by searching the integer combinations around it. */
export function closest(t: V2, b1: V2, b2: V2, range = 12): V2 {
  let best: V2 = [0, 0], bd = Infinity;
  for (let i = -range; i <= range; i++)
    for (let j = -range; j <= range; j++) {
      const p: V2 = [i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]];
      const d = Math.hypot(p[0] - t[0], p[1] - t[1]);
      if (d < bd - 1e-9) {
        bd = d;
        best = p;
      }
    }
  return best;
}

export const dist = (a: V2, b: V2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
