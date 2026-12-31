// The pure logic of the living models of module 6 (blocks/csmath/m06/
// logic.ts), the runs of the models, the facts the lessons state about them
// and the course goal of every exam task (plan §9).

import { describe, expect, it } from 'vitest';
import { bucketLoads, crt2, fastCount, gcd, inverse, mod, necklaces, phi, powmod, powSteps, torusVisits, usedBuckets } from '../src/blocks/csmath/m06/logic';
import { clockRun } from '../src/blocks/csmath/m06/clock';
import { tableRun } from '../src/blocks/csmath/m06/table';
import { necklaceRun } from '../src/blocks/csmath/m06/necklace';
import { bitsRun } from '../src/blocks/csmath/m06/bits';
import { torusRun } from '../src/blocks/csmath/m06/torus';
import { bucketRun } from '../src/blocks/csmath/m06/buckets';
import { M06_EXAM, M06_EXAM_GOALS } from '../src/blocks/csmath/m06/exam';

const run = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => f(p as never, new Set(broken));
const last = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => run(f, p, broken).at(-1)!.state;

describe('arithmetic of remainders', () => {
  it('mod, inverse and φ agree with brute force', () => {
    for (let n = 2; n <= 40; n++) {
      for (let a = -50; a <= 50; a++) expect(mod(a, n)).toBe(((a % n) + n) % n);
      for (let a = 0; a < n; a++) {
        const brute = [...Array(n).keys()].find((x) => (a * x) % n === 1) ?? null;
        expect(inverse(a, n)).toBe(brute);
      }
      expect(phi(n)).toBe([...Array(n).keys()].map((k) => k + 1).filter((k) => gcd(k, n) === 1).length);
    }
  });
  it('powmod and the bit steps agree with repeated multiplication', () => {
    for (let a = 0; a < 15; a++)
      for (let e = 1; e < 80; e++)
        for (const n of [7, 10, 12, 1000]) {
          let r = 1;
          for (let i = 0; i < e; i++) r = (r * a) % n;
          expect(Number(powmod(BigInt(a), BigInt(e), BigInt(n)))).toBe(r);
          const s = powSteps(a, e, n).at(-1)!;
          expect(s.value).toBe(r);
          expect(s.prefix).toBe(e);
          expect(s.squarings + s.multiplications).toBe(fastCount(BigInt(e)));
        }
  });
  it('crt2 gives the smallest solution, and none when the remainders conflict', () => {
    for (let m1 = 2; m1 <= 12; m1++)
      for (let m2 = 2; m2 <= 12; m2++)
        for (let r1 = 0; r1 < m1; r1++)
          for (let r2 = 0; r2 < m2; r2++) {
            let brute: number | null = null;
            for (let x = 0; x < m1 * m2; x++) if (x % m1 === r1 && x % m2 === r2) { brute = x; break; }
            expect(crt2(r1, m1, r2, m2)).toBe(brute);
          }
  });
  it('the numbers in the lessons are right', () => {
    expect((1234 * 5678) % 9).toBe(8);
    expect(1000 % 7).toBe(6);
    expect(inverse(7, 26)).toBe(15);
    expect(inverse(38, 97)).toBe(23);
    expect((15 * 3) % 26).toBe(19);
    expect([1, 2, 3, 4, 5].map((k) => Number(powmod(7n, BigInt(k), 10n)))).toEqual([7, 9, 3, 1, 7]);
    expect(Number(powmod(7n, 2027n, 10n))).toBe(3);
    expect(Number(powmod(3n, 100n, 7n))).toBe(4);
    expect(Number(powmod(3n, 403n, 100n))).toBe(27);
    expect(Number(powmod(2n, 340n, 341n))).toBe(1);
    expect(phi(10)).toBe(4);
    expect(phi(12)).toBe(4);
    expect(phi(15)).toBe(8);
    expect(phi(100)).toBe(40);
    expect(Number(powmod(3n, 13n, 1000n))).toBe(323);
    expect(fastCount(13n)).toBe(5);
    expect(fastCount(1000n)).toBe(14);
    expect(fastCount((1n << 2048n) - 1n)).toBe(4094);
    expect(((1n << 2048n) - 2n).toString().length).toBe(617);
    expect(crt2(2, 3, 3, 5)).toBe(8);
    expect(crt2(8, 15, 2, 7)).toBe(23);
    expect((70 * 2 + 21 * 3 + 15 * 2) % 105).toBe(23);
    expect(crt2(1, 4, 2, 3)).toBe(5);
    expect(crt2(3, 4, 2, 9)).toBe(11);
    expect(usedBuckets(1000, 8)).toBe(125);
    expect(usedBuckets(1009, 8)).toBe(1009);
    expect(usedBuckets(1024, 8)).toBe(128);
    expect(usedBuckets(100, 6)).toBe(50);
    expect(usedBuckets(2018, 8)).toBe(1009);
    const horner = (s: string) => [...s].reduce((h, ch) => (31 * h + ch.charCodeAt(0)) % 101, 0);
    expect(horner('cat')).toBe(90);
    expect(horner('act')).toBe(48);
    expect(Number(powmod(3n, 1000n, 7n))).toBe(4);
  });
});

describe('dial', () => {
  it('stops at the remainder, counts full turns, and with the break shows the C remainder', () => {
    const s = last(clockRun, { n: 12, a: 5, b: 7, op: 'mul' });
    expect(s.shown).toBe(11);
    expect(s.turns).toBe(2);
    expect(last(clockRun, { n: 12, a: 17, b: 7, op: 'mul' }).shown).toBe(11);
    expect(last(clockRun, { n: 12, a: 9, b: 5, op: 'add' }).shown).toBe(2);
    expect(last(clockRun, { n: 12, a: 3, b: 10, op: 'sub' }).shown).toBe(5);
    expect(last(clockRun, { n: 12, a: 3, b: 10, op: 'sub' }, ['cstyle']).shown).toBe(-7);
  });
});

describe('multiplication table', () => {
  it('a row contains a one exactly when gcd(a, n) = 1, and every nonzero row does for a prime', () => {
    for (let n = 2; n <= 17; n++) {
      const s = run(tableRun, { n, row: 1 })[0].state;
      for (let a = 0; a < n; a++) {
        const hasOne = [...Array(n).keys()].some((b) => (a * b) % n === 1);
        expect(s.invertible.includes(a)).toBe(hasOne);
      }
    }
    expect(run(tableRun, { n: 12, row: 5 })[0].state.invertible).toEqual([1, 5, 7, 11]);
    expect(run(tableRun, { n: 13, row: 5 })[0].state.invertible.length).toBe(12);
  });
});

describe('necklaces', () => {
  it('for a prime p the heaps beyond the one-colour rings all have p strings, and p divides aᵖ − a', () => {
    for (const p of [3, 5, 7])
      for (const a of [2, 3]) {
        const s = last(necklaceRun, { p: String(p), a: String(a) });
        expect(s.groups.reduce((t, g) => t + g.length, 0)).toBe(a ** p);
        expect(s.groups.filter((g) => g.length === 1).length).toBe(a);
        for (const g of s.groups) expect(g.length === 1 || g.length === p).toBe(true);
        expect((a ** p - a) % p).toBe(0);
      }
    expect(last(necklaceRun, { p: '5', a: '3' }).groups.filter((g) => g.length === 5).length).toBe(48);
    expect(necklaces(3, 2).length).toBe(8);
  });
  it('with a composite number of beads smaller heaps appear', () => {
    const s = last(necklaceRun, { p: '5', a: '2' }, ['composite']);
    expect(s.p).toBe(4);
    expect(s.groups.some((g) => g.length === 2)).toBe(true);
  });
});

describe('bits of the exponent', () => {
  it('ends with the right last digits and the multiplication count, and the break gets a wrong answer', () => {
    for (const e of ['13', '100', '1000', '65537', '2048bit']) {
      const s = last(bitsRun, { e, base: '3' });
      expect(s.value).toBe(s.truth);
      expect(s.mults).toBe(fastCount(BigInt('0b' + s.bits)));
    }
    expect(last(bitsRun, { e: '13', base: '3' }).value).toBe(323);
    expect(last(bitsRun, { e: '1000', base: '3' }).mults).toBe(14);
    const broken = last(bitsRun, { e: '13', base: '3' }, ['nosquare']);
    expect(broken.value).not.toBe(broken.truth);
    expect(last(bitsRun, { e: '2048bit', base: '3' }).naive.length).toBe(617);
  });
});

describe('torus of remainders', () => {
  it('visits lcm(m, n) cells, all of them exactly when gcd = 1', () => {
    for (let m = 2; m <= 9; m++)
      for (let n = 2; n <= 10; n++) {
        const s = last(torusRun, { m, n });
        const l = (m * n) / gcd(m, n);
        expect(s.visited).toBe(l);
        expect(s.at.flat().filter((k) => k >= 0).length).toBe(l);
        expect(torusVisits(m, n).flat().filter((k) => k >= 0).length).toBe(l);
      }
    expect(last(torusRun, { m: 3, n: 5 }).at[2][3]).toBe(8);
    expect(last(torusRun, { m: 4, n: 6 }).visited).toBe(12);
  });
});

describe('buckets', () => {
  it('keys with step s take m / gcd(s, m) buckets, and the power-of-two break takes fewer', () => {
    for (const m of [10, 12, 13, 16, 17, 100, 101, 1000, 1009])
      for (let step = 1; step <= 12; step++) {
        const s = last(bucketRun, { m: String(m), step });
        expect(s.used).toBe(usedBuckets(m, step));
        expect(bucketLoads(m, step, 2 * m).filter((x) => x > 0).length).toBe(usedBuckets(m, step));
      }
    expect(last(bucketRun, { m: '1000', step: 8 }).used).toBe(125);
    expect(last(bucketRun, { m: '1009', step: 8 }).used).toBe(1009);
    const p2 = last(bucketRun, { m: '1009', step: 8 }, ['pow2']);
    expect(p2.m).toBe(1024);
    expect(p2.used).toBe(128);
  });
});

describe('exam goals', () => {
  it('every exam task carries a course goal, and both goals have a weighted task', () => {
    for (const t of M06_EXAM.tasks) expect(M06_EXAM_GOALS[t.id], t.id).toBeGreaterThan(0);
    expect(Object.keys(M06_EXAM_GOALS).sort()).toEqual(M06_EXAM.tasks.map((t) => t.id).sort());
    expect(new Set(Object.values(M06_EXAM_GOALS))).toEqual(new Set([2, 4]));
  });
});
