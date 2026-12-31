// The pure logic of the living models of module 7 (blocks/csmath/m07/
// logic.ts), the runs of the models, the numbers the lessons state, the lab
// reference on small inputs and the course goal of every exam task (plan §9).

import { describe, expect, it } from 'vitest';
import {
  babai, closest, commonModulus, crtBig, dh, dhMitm, discreteLog, dist, ecAddMod, ecMul, ecOrder, ecPoints, exactRoot, fermatFactor, hastad, inverse, isGenerator, picture, powmod, rsaKey, xorBits,
} from '../src/blocks/csmath/m07/logic';
import { xorRun } from '../src/blocks/csmath/m07/xor';
import { paintRun, DH_G, DH_P } from '../src/blocks/csmath/m07/paint';
import { benchRun, HASTAD, usableE } from '../src/blocks/csmath/m07/rsa-bench';
import { ecRun } from '../src/blocks/csmath/m07/ec-add';
import { latticeRun, GOOD, BAD } from '../src/blocks/csmath/m07/lattice';
import { M07_EXAM, M07_EXAM_GOALS } from '../src/blocks/csmath/m07/exam';
import { PART2_EXAM, PART2_GOALS } from '../src/blocks/csmath/exams/part2';
import { M07_PLACEMENT } from '../src/blocks/csmath/m07/placement';

const run = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => f(p as never, new Set(broken));
const last = <S>(f: (p: never, b: Set<string>) => { state: S }[], p: Record<string, unknown>, broken: string[] = []) => run(f, p, broken).at(-1)!.state;
const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));

describe('numbers in the lessons', () => {
  it('XOR, Diffie–Hellman and RSA examples', () => {
    expect(0b1100 ^ 0b1010).toBe(0b0110);
    expect(0b1011 ^ 0b0110).toBe(13);
    expect(dh(29, 2, 5, 11)).toMatchObject({ A: 3, B: 18, kA: 15, kB: 15 });
    expect(isGenerator(2, 29)).toBe(true);
    expect(discreteLog(2, 3, 29)).toBe(5);
    expect(rsaKey(11, 17, 3)).toMatchObject({ n: 187, phi: 160, d: 107 });
    expect(pm(12, 3, 187)).toBe(45);
    expect(pm(45, 107, 187)).toBe(12);
    expect(inverse(3, 187)).toBe(125);
    expect(rsaKey(11, 17, 5)).toBeNull();
    expect(rsaKey(61, 53, 17)).toMatchObject({ n: 3233, d: 2753 });
    expect([2, 15, 18].map((m) => pm(m, 3, 91))).toEqual([8, 8, 8]);
    expect(inverse(3, 40)).toBe(27);
    expect(inverse(3, 55)).toBe(37);
    expect(pm(19, 6, 23)).toBe(2);
    expect(pm(5, 6, 23)).toBe(8);
  });
  it('the three-recipient example glues to 200³ and the common modulus recovers m', () => {
    const cs = HASTAD.ns.map((n) => pm(HASTAD.m, 3, n));
    expect(cs).toEqual([140, 89, 1023]);
    expect(HASTAD.ns.reduce((a, b) => a * b, 1)).toBe(240352783);
    expect(crtBig(cs.map(BigInt), HASTAD.ns.map(BigInt))).toBe(8000000n);
    expect(hastad(cs.map(BigInt), HASTAD.ns.map(BigInt))).toBe(200n);
    expect(exactRoot(8000000n, 3)).toBe(200n);
    for (const m of [2, 5, 12, 100, 150]) expect(commonModulus(BigInt(pm(m, 3, 187)), BigInt(pm(m, 7, 187)), 3n, 7n, 187n)).toBe(BigInt(m));
  });
  it('curve doubling over the field of 17 and the curve sizes', () => {
    expect(ecAddMod([5, 1], [5, 1], 2, 17)).toEqual([6, 3]);
    expect(ecOrder([5, 1], 2, 17)).toBe(19);
    expect(ecPoints(2, 2, 17).length + 1).toBe(19);
    expect(ecMul(19, [5, 1], 2, 17)).toBeNull();
    expect((3 ** 2) % 17).toBe((6 ** 3 + 2 * 6 + 2) % 17);
  });
  it('the toy LWE equations and the 10¹⁸⁰⁰ estimate', () => {
    expect((2 * 3 + 7 * 5) % 13).toBe(2);
    expect((5 * 4 + 3 * 9 - 1) % 13).toBe(7);
    expect(512 * Math.log10(3329)).toBeGreaterThan(1800);
  });
  it('Fermat’s method factors close primes', () => {
    expect(fermatFactor(10007n * 10009n)).toMatchObject({ p: 10007n, q: 10009n });
    expect(fermatFactor(30011n * 30013n)?.tries).toBeLessThan(5);
  });
  it('the level check answers', () => {
    expect(pm(3, 1000, 13)).toBe(3);
    expect(inverse(17, 100)).toBe(53);
    expect(pm(47, 43, 77)).toBe(5);
    expect(pm(5, 7, 77)).toBe(47);
    expect(pm(9, 3, 11)).toBe(3);
    expect(M07_PLACEMENT.filter((t) => t.key).length).toBe(3);
  });
});

describe('XOR tapes', () => {
  it('the ciphertext XORed with the key gives the message back, and a flipped key bit changes one cipher bit', () => {
    const s = last(xorRun, { view: 'tapes', flip: 0 });
    expect(xorBits(s.cipher, s.key)).toEqual(s.msg);
    const f = last(xorRun, { view: 'tapes', flip: 5 });
    expect(f.cipher.filter((b, i) => b !== s.cipher[i]).length).toBe(1);
    expect(f.cipher[4]).not.toBe(s.cipher[4]);
  });
  it('two ciphertexts with one key XOR to the two pictures laid over each other', () => {
    const s = last(xorRun, { view: 'twice' });
    expect(s.grids.at(-1)!.px).toEqual(xorBits(picture('ring'), picture('cross')));
  });
});

describe('paints', () => {
  it('Alice and Bob end with one colour and one number; Mallory splits them', () => {
    const s = last(paintRun, { mode: 'numbers', a: 5, b: 11 });
    expect(s.match).toBe(true);
    expect(s.alice.at(-1)!.num).toBe(15);
    expect(s.bob.at(-1)!.num).toBe(15);
    const m = last(paintRun, { mode: 'numbers', a: 5, b: 11 }, ['mitm']);
    expect(m.match).toBe(false);
    const k = dhMitm(DH_P, DH_G, 5, 11, 7);
    expect(k.kAlice).not.toBe(k.kBob);
  });
});

describe('RSA workbench', () => {
  it('builds the key of the lesson and returns m after decryption', () => {
    const s = last(benchRun, { scenario: 'build', p: '11', q: '17', e: '3', m: 12 });
    expect(s.boxes.d).toBe('107');
    expect(s.dial?.hand).toBe(12);
    expect(s.ok).toBe(true);
    expect(usableE(5, 160).e).not.toBe(5);
  });
  it('every attack recovers the message', () => {
    for (const scenario of ['small', 'hastad', 'common', 'malleable']) {
      const s = last(benchRun, { scenario, p: '11', q: '17', e: '3', m: 12 });
      expect(s.ok, scenario).toBe(true);
    }
  });
  it('p = q breaks decryption', () => {
    expect(last(benchRun, { scenario: 'build', p: '11', q: '17', e: '3', m: 12 }, ['same']).ok).toBe(false);
  });
});

describe('curve addition', () => {
  it('the sum lies on the curve over the reals and in the field', () => {
    const s = ecRun({ over: 'real', a: -2, b: 2, px: -1.5, qx: 0.5, ps: 'up', qs: 'up' })[0].state;
    const on = ([x, y]: [number, number]) => Math.abs(y * y - (x ** 3 + s.a * x + s.b));
    expect(s.sum).not.toBeNull();
    expect(on(s.sum as [number, number])).toBeLessThan(1e-6);
    const f = ecRun({ over: 'field', a: -2, b: 2, k: 6 })[0].state;
    for (const [x, y] of f.multiples) expect(((y * y - (x ** 3 + f.a * x + f.b)) % 97 + 97) % 97).toBe(0);
  });
});

describe('lattice', () => {
  it('both bases give the same lattice; the bad one misses the default target', () => {
    const det = (b: number[][]) => b[0][0] * b[1][1] - b[0][1] * b[1][0];
    expect(Math.abs(det(GOOD))).toBe(Math.abs(det(BAD)));
    const g = latticeRun({ basis: 'good', tx: 1.5, ty: 2, noise: '0' })[0].state;
    const b = latticeRun({ basis: 'bad', tx: 1.5, ty: 2, noise: '0' })[0].state;
    expect(g.rounded).toEqual([2, 3]);
    expect(b.rounded).toEqual([5, 4]);
    expect(g.nearest).toEqual(b.nearest);
    expect(dist(b.rounded, b.t)).toBeCloseTo(4.03, 2);
    expect(dist(g.rounded, g.t)).toBeCloseTo(1.12, 2);
  });
  it('on a 0.5 grid from −6 to 6 the good basis never misses and the bad one misses 400 of 625 targets', () => {
    const miss = (b1: [number, number], b2: [number, number]) => {
      let n = 0, total = 0;
      for (let x = -6; x <= 6; x += 0.5)
        for (let y = -6; y <= 6; y += 0.5) {
          total++;
          const t: [number, number] = [x, y];
          if (dist(babai(t, b1, b2).point, t) > dist(closest(t, b1, b2), t) + 1e-9) n++;
        }
      return n / total;
    };
    expect(miss(GOOD[0], GOOD[1])).toBe(0);
    expect(miss(BAD[0], BAD[1])).toBe(400 / 625);
  });
});

describe('exams', () => {
  it('every task of the module and part exams has a course goal', () => {
    expect(Object.keys(M07_EXAM_GOALS).sort()).toEqual(M07_EXAM.tasks.map((t) => t.id).sort());
    expect(Object.keys(PART2_GOALS).sort()).toEqual(PART2_EXAM.tasks.map((t) => t.id).sort());
    expect(new Set(Object.values(M07_EXAM_GOALS))).toEqual(new Set([2, 5]));
  });
});
