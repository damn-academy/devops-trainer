// Seeded inputs for the hidden cases of module 5. The programs of this
// module are whole programs (functions come in module 6), so they are
// checked with input lines and expected output; the hidden cases are drawn
// here once from a fixed seed, so a check always runs the same cases and a
// program fitted to the visible ones fails on the hidden ones.

import type { IoCase } from '../../../engine/code/types';

/** A small linear congruential generator: the same seed gives the same numbers in every build. */
export function lcg(seed: number): (lo: number, hi: number) => number {
  let s = seed >>> 0;
  return (lo, hi) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return lo + (s % (hi - lo + 1));
  };
}

/** Hidden io cases from a generator of input lines and a reference that computes the expected output. */
export function hiddenCases(seed: number, count: number, make: (r: (lo: number, hi: number) => number, i: number) => string[], ref: (lines: string[]) => string): IoCase[] {
  const r = lcg(seed);
  return Array.from({ length: count }, (_, i) => {
    const stdin = make(r, i);
    return { stdin, expect: ref(stdin), hidden: true };
  });
}

/** Visible io cases: input lines with the expected output computed by the same reference. */
export function shownCases(inputs: string[][], ref: (lines: string[]) => string): IoCase[] {
  return inputs.map((stdin) => ({ stdin, expect: ref(stdin) }));
}
