// Pure logic of the living models of module 0, kept apart from the drawing
// so that tests/csmath-m00-models.test.ts checks it: the closest fraction to
// a number, the fractions that fit into a window of the number line, the
// race of doubling against adding, compound interest, the slide rule, the
// numbers of a toy floating-point format and the unit circle.

/** The fraction p/q with q ≤ maxQ closest to t (the smallest q on a tie). */
export function bestFraction(t: number, maxQ: number): { p: number; q: number; err: number } {
  let best = { p: Math.round(t), q: 1, err: Math.abs(Math.round(t) - t) };
  for (let q = 2; q <= maxQ; q++) {
    const p = Math.round(t * q);
    const err = Math.abs(p / q - t);
    if (err < best.err - 1e-15) best = { p, q, err };
  }
  return best;
}

/** Greatest common divisor, for listing each fraction once. */
function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Fractions p/q in lowest terms with q ≤ maxQ inside [lo, hi], at most `cap` of them (those with the smallest q first). */
export function fractionsIn(lo: number, hi: number, maxQ: number, cap = 300): { p: number; q: number; v: number }[] {
  const out: { p: number; q: number; v: number }[] = [];
  for (let q = 1; q <= maxQ && out.length < cap; q++) {
    for (let p = Math.ceil(lo * q); p <= Math.floor(hi * q) && out.length < cap; p++) {
      if (gcd(p, q) === 1) out.push({ p, q, v: p / q });
    }
  }
  return out;
}

/** Cells after d days: one strip gets one cell a day, the other is multiplied by `factor`. */
export function race(days: number, factor: number): { day: number; add: number; mul: number }[] {
  return Array.from({ length: days + 1 }, (_, d) => ({ day: d, add: 1 + d, mul: factor ** d }));
}

/** The first day on which the multiplied strip is larger than the added one, or −1 within `max` days. */
export function overtakeDay(factor: number, max = 200): number {
  for (let d = 1; d <= max; d++) if (factor ** d > 1 + d) return d;
  return -1;
}

/** A deposit of 1 at 100 % a year with interest added n times a year: the balance after each period. */
export function compound(n: number): number[] {
  const out = [1];
  for (let i = 1; i <= n; i++) out.push(out[i - 1] * (1 + 1 / n));
  return out;
}

/**
 * The slide rule: the start of the upper scale is put over `a` on the lower
 * scale and the answer is read under `b` of the upper scale. With logarithmic
 * scales the distances add as logarithms and the reading is a·b; with evenly
 * spaced scales from 1 to 10 the distances add as numbers and the reading is
 * a + b − 1. A reading beyond 10 runs off the lower scale.
 */
export function slideRead(a: number, b: number, uniform = false): { value: number; off: boolean } {
  const value = uniform ? a + b - 1 : a * b;
  return { value, off: value > 10 + 1e-9 };
}

/** Position of x on a scale of length 1 from 1 to 10: logarithmic (log₁₀ x) or even ((x − 1)/9). */
export function scalePos(x: number, uniform = false): number {
  return uniform ? (x - 1) / 9 : Math.log10(x);
}

/**
 * All non-negative numbers of a toy floating-point format: zero and
 * (1 + f/2^m)·2^E for f = 0…2^m − 1 and E from 2 − 2^e to 1, where m is the
 * number of mantissa bits and e the number of exponent bits.
 */
export function floatValues(m: number, e: number): number[] {
  const out = new Set<number>([0]);
  for (let E = 2 - 2 ** e; E <= 1; E++) for (let f = 0; f < 2 ** m; f++) out.add((1 + f / 2 ** m) * 2 ** E);
  return [...out].sort((a, b) => a - b);
}

/** The representable number nearest to x and the error of storing x there. */
export function nearestFloat(values: number[], x: number): { v: number; err: number } {
  let k = 0;
  values.forEach((v, i) => {
    const d = Math.abs(v - x), db = Math.abs(values[k] - x);
    // On a tie the format keeps the mark with an even mantissa f. In the sorted list
    // zero comes first and every power of two starts a run of 2^m marks, so f is
    // even exactly at the odd positions.
    if (d < db - 1e-15 || (Math.abs(d - db) <= 1e-15 && i % 2 === 1 && k % 2 === 0)) k = i;
  });
  return { v: values[k], err: Math.abs(values[k] - x) };
}

/** The gap between the representable number nearest to x and the next one above it. */
export function gapAt(values: number[], x: number): number {
  const i = values.findIndex((v) => v > x);
  if (i <= 0) return Number.NaN;
  return values[i] - values[i - 1];
}

/** The point of the unit circle at an angle in degrees, with the arc length (the angle in radians). */
export function circlePoint(deg: number): { x: number; y: number; rad: number } {
  const rad = (deg * Math.PI) / 180;
  const clean = (v: number) => (Math.abs(v) < 1e-12 ? 0 : Math.round(v * 1e12) / 1e12);
  return { x: clean(Math.cos(rad)), y: clean(Math.sin(rad)), rad };
}

/** The rules of the function machine, with where each is defined. */
export type MachineRule = 'line' | 'square' | 'root' | 'ln1p';

export function applyRule(rule: MachineRule, x: number, k = 2, b = 1, qa = 1, qb = 0, qc = 0): number | null {
  switch (rule) {
    case 'line':
      return k * x + b;
    case 'square':
      return qa * x * x + qb * x + qc;
    case 'root':
      return x < 0 ? null : Math.sqrt(x);
    case 'ln1p':
      return x <= -1 ? null : Math.log(1 + x);
  }
}
