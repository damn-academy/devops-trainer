// The pure logic of the living models of module 5 (blocks/csmath/m05/
// logic.ts), the runs of the models, the facts the lessons state about them
// and the course goal of every exam task (plan §9).

import { describe, expect, it } from 'vitest';
import { divmod, egcd, egcdTable, euclidSteps, factorize, fibonacci, gcd, isPrime, jugPlan, lcm, PI_TABLE, primeCount, primesUpTo, reachableAmounts, sieve, sieveWaves, slowestPair } from '../src/blocks/csmath/m05/logic';
import { ribbonRun } from '../src/blocks/csmath/m05/ribbon';
import { cutSquares, squaresRun } from '../src/blocks/csmath/m05/squares';
import { jugRun } from '../src/blocks/csmath/m05/jugs';
import { N, sieveRun } from '../src/blocks/csmath/m05/sieve';
import { countRun } from '../src/blocks/csmath/m05/prime-count';
import { M05_EXAM, M05_EXAM_GOALS } from '../src/blocks/csmath/m05/exam';

const run = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => f(p as never, new Set(broken));

describe('division and the gcd', () => {
  it('divmod keeps 0 ≤ r < b and a = bq + r for every sign, as Python does', () => {
    for (let a = -60; a <= 60; a++)
      for (let b = 1; b <= 13; b++) {
        const { q, r } = divmod(a, b);
        expect(a).toBe(b * q + r);
        expect(r >= 0 && r < b).toBe(true);
      }
    expect(divmod(-47, 6)).toEqual({ q: -8, r: 1 });
    expect(divmod(-23, 5)).toEqual({ q: -5, r: 2 });
  });
  it('gcd, lcm and the extended algorithm agree with brute force', () => {
    for (let a = 1; a <= 80; a++)
      for (let b = 1; b <= 80; b++) {
        let g = 1;
        for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) g = d;
        expect(gcd(a, b)).toBe(g);
        expect(lcm(a, b) * g).toBe(a * b);
        const e = egcd(a, b);
        expect(e.g).toBe(g);
        expect(a * e.x + b * e.y).toBe(g);
      }
  });
  it('the numbers in the lessons are right', () => {
    expect(gcd(126, 84)).toBe(42);
    expect(lcm(84, 126)).toBe(252);
    expect(euclidSteps(1071, 462).map((s) => s.r)).toEqual([147, 21, 0]);
    expect(egcdTable(21, 15).map((r) => [r.r, r.x, r.y])).toEqual([[21, 1, 0], [15, 0, 1], [6, 1, -1], [3, -2, 3], [0, 5, -7]]);
    expect(2 * 3 * 5 * 7 * 11 * 13 + 1).toBe(59 * 509);
    expect(gcd(2 ** 3 * 3 * 25, 2 * 9 * 7)).toBe(6);
    expect(lcm(2 ** 3 * 3 * 25, 2 * 9 * 7)).toBe(12600);
  });
  it('neighbouring Fibonacci numbers are the slowest pair up to 89, with nine steps', () => {
    expect(fibonacci(89).slice(-2)).toEqual([55, 89]);
    expect(euclidSteps(89, 55).length).toBe(9);
    expect(slowestPair(89)).toEqual({ a: 89, b: 55, steps: 9 });
    expect(euclidSteps(80, 50).length).toBe(4);
  });
  it('Lamé: at most five times as many divisions as the digits of the smaller number', () => {
    for (let a = 1; a <= 400; a++) for (let b = 1; b <= a; b++) expect(euclidSteps(a, b).length).toBeLessThanOrEqual(5 * String(b).length);
  });
});

describe('ribbon', () => {
  it('ends with the remainder of the division, also for a debt; zero never ends', () => {
    expect(run(ribbonRun, { a: 47, b: 6 }).at(-1)!.state).toMatchObject({ q: 7, r: 5, done: true });
    expect(run(ribbonRun, { a: 47, b: 6, debt: true }).at(-1)!.state).toMatchObject({ q: -8, r: 1, done: true });
    const z = run(ribbonRun, { a: 47, b: 6 }, ['zero']);
    expect(z.at(-1)!.state.done).toBe(false);
    expect(z.at(-1)!.state.zero).toBe(true);
  });
});

describe('squares', () => {
  it('tiles the rectangle exactly, and the last square has side gcd', () => {
    for (const [a, b] of [[78, 30], [89, 55], [80, 50], [17, 5], [12, 12]]) {
      for (const slow of [false, true]) {
        const sq = cutSquares(a, b, slow);
        expect(sq.reduce((s, q) => s + q.s * q.s, 0)).toBe(a * b);
        expect(sq.at(-1)!.s).toBe(gcd(a, b));
      }
      expect(cutSquares(a, b, false).at(-1)!.step).toBe(euclidSteps(a, b).length);
    }
    expect(run(squaresRun, { a: 89, b: 55 }).at(-1)!.state.steps).toBe(9);
    expect(run(squaresRun, { a: 89, b: 1 }, ['slow']).at(-1)!.state.steps).toBe(89);
  });
});

describe('jugs', () => {
  it('reach exactly the multiples of the gcd up to the larger jug, unless one leaks', () => {
    for (const [A, B] of [[3, 5], [21, 15], [6, 9], [4, 7]]) {
      const g = gcd(A, B), r = reachableAmounts(A, B);
      for (let v = 0; v <= Math.max(A, B); v++) expect(r.has(v), `${A},${B}: ${v}`).toBe(v % g === 0);
    }
    expect(reachableAmounts(6, 9).has(4)).toBe(false);
    expect(reachableAmounts(6, 9, true).has(4)).toBe(true);
  });
  it('get 4 litres from 3 and 5, and 3 litres from 21 and 15', () => {
    expect(jugPlan(3, 5, 4)).not.toBeNull();
    expect(jugPlan(21, 15, 3)).not.toBeNull();
    const plan = jugPlan(21, 15, 3)!;
    const frames = run(jugRun, { pair: '21-15', moves: plan.join(',') });
    expect(frames.at(-1)!.state.level).toContain(3);
  });
});

describe('sieve', () => {
  it('finds the 78 primes up to 400, and nothing is new after 20', () => {
    expect(primesUpTo(N).length).toBe(78);
    const waves = sieveWaves(N);
    expect(waves.length).toBe(78);
    for (const w of waves) expect(w.fresh.length === 0).toBe(w.p > 20);
    expect(waves.find((w) => w.p === 23)!.fresh.length).toBe(0);
    for (const w of waves) if (w.fresh.length) expect(w.fresh[0]).toBe(w.p * w.p);
  });
  it('skipping 7 leaves only 49 as a false prime, while 11 and 13 still cross out 77 and 91', () => {
    const last = run(sieveRun, { upto: 200 }, ['skip7']).at(-1)!.state;
    const left = [...Array(N + 1).keys()].filter((k) => k > 1 && last.crossedAt[k] === 0);
    const fake = left.filter((k) => !isPrime(k));
    expect(fake).toEqual([49]);
    expect(last.complete).toBe(true);
    expect(sieve(30).flatMap((p, i) => (p ? [i] : []))).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  });
});

describe('prime counter', () => {
  it('the table agrees with the live count where they overlap, and the ratios the lesson quotes are right', () => {
    expect(PI_TABLE[4].at(-1)).toBe(primesUpTo(10_000).length);
    for (let k = 0; k <= 40; k++) expect(PI_TABLE[4][k]).toBe(primesUpTo(250 * k).length);
    expect(primeCount(100)).toBe(25);
    expect(primeCount(1000)).toBe(168);
    expect(primeCount(1e7)).toBe(664579);
    const ratio = (x: number) => Math.round((primeCount(x) / (x / Math.log(x))) * 100) / 100;
    expect([100, 1e3, 1e4, 1e5, 1e6, 1e7].map(ratio)).toEqual([1.15, 1.16, 1.13, 1.1, 1.08, 1.07]);
    expect(countRun({ x: '10000000' }, new Set())[0].state.ratio).toBeLessThan(countRun({ x: '1000000' }, new Set())[0].state.ratio);
    expect(Math.round(1024 * Math.LN2)).toBe(710);
    expect(Math.round(100 * Math.LN10)).toBe(230);
  });
  it('factorize and the sieve agree', () => {
    expect(factorize(360)).toEqual([[2, 3], [3, 2], [5, 1]]);
    for (let n = 2; n < 500; n++) expect(factorize(n).length === 1 && factorize(n)[0][1] === 1).toBe(isPrime(n));
  });
});

describe('exam goals', () => {
  it('every exam task carries a course goal, and both goals have a weighted task', () => {
    for (const t of M05_EXAM.tasks) expect(M05_EXAM_GOALS[t.id], t.id).toBeGreaterThan(0);
    expect(Object.keys(M05_EXAM_GOALS).sort()).toEqual(M05_EXAM.tasks.map((t) => t.id).sort());
    expect(new Set(Object.values(M05_EXAM_GOALS))).toEqual(new Set([2, 4]));
  });
});
