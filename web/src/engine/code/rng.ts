// Seeds and the seeded generator of test inputs. The seed of a check is the
// learner's id, the task id and the attempt number (as in the `proof`
// engine), so a repeated check of the same attempt gives the same inputs,
// and a new attempt gives new ones that a hard-coded answer cannot know.

/** FNV-1a, 32 bits. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The seed of an attempt. */
export function attemptSeed(learner: string, task: string, attempt: number): string {
  return `${learner}:${task}:${attempt}`;
}

/** An integer seed for one test of a check (Python's random.Random takes it as is). */
export function testSeed(seed: string, testId: string): number {
  return hash32(`${seed}/${testId}`);
}

/** What a JavaScript generator gets as `rng`. */
export interface Rng {
  random(): number;
  /** An integer in [a, b], both ends included (as Python's randint). */
  int(a: number, b: number): number;
  float(a?: number, b?: number): number;
  choice<T>(xs: readonly T[]): T;
  shuffle<T>(xs: T[]): T[];
  sample<T>(xs: readonly T[], k: number): T[];
  /** A string of `n` characters from `alphabet`. */
  str(n: number, alphabet?: string): string;
  /** A list of `n` integers in [a, b]. */
  ints(n: number, a: number, b: number): number[];
}

/** mulberry32 behind the Rng interface. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const r: Rng = {
    random,
    int,
    float: (lo = 0, hi = 1) => lo + random() * (hi - lo),
    choice: (xs) => xs[Math.floor(random() * xs.length)],
    shuffle: (xs) => {
      for (let i = xs.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [xs[i], xs[j]] = [xs[j], xs[i]];
      }
      return xs;
    },
    sample: (xs, k) => r.shuffle([...xs]).slice(0, k),
    str: (n, alphabet = 'abcdefghijklmnopqrstuvwxyz') => Array.from({ length: n }, () => alphabet[Math.floor(random() * alphabet.length)]).join(''),
    ints: (n, lo, hi) => Array.from({ length: n }, () => int(lo, hi)),
  };
  return r;
}
