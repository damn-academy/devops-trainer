// Generators of the module 6 exam. They differ from the problems book: the
// moduli are three-digit, the exponents have six or more digits, and the
// systems of congruences have two-digit moduli.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { crt2, gcd, inverse, phi, powmod } from '../logic';
import { sup } from '../../shared';

const P3 = [101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199];
const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));

/** The inverse of a modulo a three-digit prime. */
export const inversePrime: MathGenerator = {
  id: 'csmath.m06.exam-inverse-prime',
  generate(p) {
    const n = p.one(P3), a = p.int(10, n - 10);
    const inv = inverse(a, n)!;
    return {
      vars: { a: String(a), n: String(n) },
      spec: { type: 'number', value: String(inv), exact: true, mistakes: [{ id: 'neg', answer: String(n - inv), why: bi('Это число со знаком минус: проверьте произведение, оно должно давать 1, а не −1.', 'This is the number with a minus sign: check the product, it must give 1, not −1.') }] },
      sympy: { params: { a, n }, ref: String(inv) },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    return sp.mod_inverse(p['a'], p['n']) == sp.sympify(ref)
`,
};

/** The inverse of a modulo a composite three-digit n. */
export const inverseComposite: MathGenerator = {
  id: 'csmath.m06.exam-inverse-composite',
  generate(p) {
    const n = p.one([120, 126, 140, 150, 168, 180, 196, 200, 210, 240]);
    let a = p.int(11, n - 11);
    while (gcd(a, n) !== 1) a = a >= n - 11 ? 11 : a + 1;
    const inv = inverse(a, n)!;
    return {
      vars: { a: String(a), n: String(n) },
      spec: { type: 'number', value: String(inv), exact: true, mistakes: [{ id: 'neg', answer: String(n - inv), why: bi('Это число со знаком минус: проверьте произведение, оно должно давать 1, а не −1.', 'This is the number with a minus sign: check the product, it must give 1, not −1.') }] },
      sympy: { params: { a, n }, ref: String(inv) },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    return sp.mod_inverse(p['a'], p['n']) == sp.sympify(ref)
`,
};

/** a^k mod n with a six-digit k, by Euler's theorem. */
export const eulerBig: MathGenerator = {
  id: 'csmath.m06.exam-euler',
  generate(p) {
    const n = p.one([33, 35, 39, 45, 51, 55, 63, 77, 91, 100]);
    let a = p.int(2, 30);
    while (gcd(a, n) !== 1) a++;
    const k = p.int(100000, 999999);
    const r = pm(a, k, n);
    const wrong = pm(a, k % (n - 1), n);
    return {
      vars: { a: String(a), k: String(k), kS: sup(k), n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'nminus1', answer: String(wrong), why: bi(`${n} составное: показатель сокращают по модулю φ(${n}) = ${phi(n)}, а не ${n - 1}.`, `${n} is composite: the exponent is reduced modulo φ(${n}) = ${phi(n)}, not ${n - 1}.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, k, n }, ref: String(r) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['k'], p['n']) == sp.sympify(ref)
`,
};

/** a^k mod p for a two-digit prime p and an exponent of ten digits. */
export const fermatBig: MathGenerator = {
  id: 'csmath.m06.exam-fermat',
  generate(p) {
    const n = p.one([29, 31, 37, 41, 43, 47, 53, 59, 61]), a = p.int(2, 20);
    const k = p.int(1_000_000_000, 9_999_999_999);
    const r = pm(a, k, n);
    const wrong = pm(a, k % n, n);
    return {
      vars: { a: String(a), k: String(k), kS: sup(k), p: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'modp', answer: String(wrong), why: bi(`Показатель сокращают по модулю p − 1 = ${n - 1}, а не по модулю p.`, `The exponent is reduced modulo p − 1 = ${n - 1}, not modulo p.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, k, p: n }, ref: String(r) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['k'], p['p']) == sp.sympify(ref)
`,
};

/** A system of two congruences with two-digit moduli. */
export const crtExam: MathGenerator = {
  id: 'csmath.m06.exam-crt',
  generate(p) {
    const m1 = p.one([11, 13, 17, 19]), m2 = p.one([23, 25, 27, 29, 31]);
    const r1 = p.int(1, m1 - 1), r2 = p.int(1, m2 - 1);
    const x = crt2(r1, m1, r2, m2)!;
    return {
      vars: { r1: String(r1), m1: String(m1), r2: String(r2), m2: String(m2), M: String(m1 * m2) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'first', answer: String(r1), why: bi(`${r1} подходит к первому сравнению, но не ко второму.`, `${r1} fits the first congruence but not the second.`) }].filter((m) => Number(m.answer) % m2 !== r2) },
      sympy: { params: { r1, m1, r2, m2 }, ref: String(x) },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    from sympy.ntheory.modular import crt
    return crt([p['m1'], p['m2']], [p['r1'], p['r2']])[0] == sp.sympify(ref)
`,
};

/** Three remainders, three coprime moduli. */
export const crtThree: MathGenerator = {
  id: 'csmath.m06.exam-crt-three',
  generate(p) {
    const ms = p.one([[3, 7, 11], [4, 5, 9], [5, 7, 8], [3, 8, 11], [4, 7, 9]]);
    const rs = ms.map((m) => p.int(1, m - 1));
    const M = ms[0] * ms[1] * ms[2];
    let x = 0;
    while (!ms.every((m, i) => x % m === rs[i])) x++;
    return {
      vars: { r1: String(rs[0]), m1: String(ms[0]), r2: String(rs[1]), m2: String(ms[1]), r3: String(rs[2]), m3: String(ms[2]), M: String(M) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'plusM', answer: String(x + M), why: bi(`Это решение, но не наименьшее: вычтите ${M}.`, `This is a solution, but not the smallest: subtract ${M}.`) }] },
      sympy: { params: { ms, rs }, ref: String(x) },
      difficulty: { steps: 4, magnitude: 2 },
    };
  },
  python: `
def verify(p, ref):
    from sympy.ntheory.modular import crt
    return crt(p['ms'], p['rs'])[0] == sp.sympify(ref)
`,
};

/** The last two digits of a tower a^(b^c): the exponent is reduced modulo φ(100) = 40 (beyond the lessons). */
export const towerDigits: MathGenerator = {
  id: 'csmath.m06.exam-tower',
  generate(p) {
    const a = p.one([3, 7, 9, 11, 13, 17, 19, 21]), b = p.int(3, 9), c = p.int(3, 9);
    const e = BigInt(b) ** BigInt(c);
    const r = Number(powmod(BigInt(a), e, 100n));
    const wrong = Number(powmod(BigInt(a), e % 100n, 100n));
    return {
      vars: { a: String(a), b: String(b), c: String(c), cS: sup(c) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'mod100', answer: String(wrong), why: bi('Показатель нельзя сокращать по модулю 100: по теореме Эйлера его сокращают по модулю φ(100) = 40.', 'The exponent cannot be reduced modulo 100: by Euler’s theorem it is reduced modulo φ(100) = 40.') }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, b, c }, ref: String(r) },
      difficulty: { steps: 4, magnitude: a },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['b'] ** p['c'], 100) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [inversePrime, inverseComposite, eulerBig, fermatBig, crtExam, crtThree, towerDigits];
