// Seeded random numbers for the points of a check and for problem
// generators: the same seed always gives the same sequence, so a verdict, a
// generated variant and the CI comparison with SymPy are reproducible.

export type Rng = () => number;

/** FNV-1a hash of a string. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** mulberry32 from a string seed. */
export function rngFrom(seed: string | number): Rng {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helpers a generator uses to pick parameters. */
export interface Pick {
  rng: Rng;
  /** An integer in lo..hi inclusive. */
  int(lo: number, hi: number): number;
  /** An integer in lo..hi other than the excluded values. */
  intNot(lo: number, hi: number, not: number[]): number;
  /** One element of a list. */
  one<T>(xs: readonly T[]): T;
  /** A sign: +1 or −1. */
  sign(): number;
}

export function picker(seed: string | number): Pick {
  const rng = rngFrom(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  return {
    rng,
    int,
    intNot(lo, hi, not) {
      for (let k = 0; k < 1000; k++) {
        const v = int(lo, hi);
        if (!not.includes(v)) return v;
      }
      throw new Error('intNot: no value left');
    },
    one: (xs) => xs[Math.floor(rng() * xs.length)],
    sign: () => (rng() < 0.5 ? -1 : 1),
  };
}
