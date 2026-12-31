// Generators of the part 2 exam (csmath.exam.part2). Each task joins skills
// of two or three modules of part 2: decrypting RSA through the Chinese
// theorem (6.5 and 7.3), two keys with a shared prime found by the gcd (5.2
// and 7.4), a Diffie–Hellman power with a huge exponent reduced by Fermat's
// theorem (6.3 and 7.2), a table size coprime to the key step (5.4 and 6.6)
// and, beyond the lessons, a square root of 1 other than ±1 modulo p·q.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { gcd, isPrime } from '../../m05/logic';
import { crtBig, inverse, powmod } from '../../m07/logic';

const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));
const nextPrime = (x: number) => { let y = x + 1; while (!isPrime(y)) y++; return y; };
const PRIMES3 = Array.from({ length: 300 }, (_, i) => i + 101).filter(isPrime);

/** m = c^d mod n assembled from c^d mod p and c^d mod q (critical). */
export const rsaCrt: MathGenerator = {
  id: 'csmath.exam.part2.rsa-crt',
  generate(p) {
    for (;;) {
      const P = p.one(PRIMES3), Q = p.one(PRIMES3.filter((x) => x !== P)), f = (P - 1) * (Q - 1);
      const es = [3, 5, 7, 17, 65537].filter((x) => inverse(x, f) !== null);
      if (!es.length) continue;
      const e = p.one(es);
      const d = inverse(e, f) as number, n = P * Q;
      const m = p.int(1000, n - 1), c = pm(m, e, n);
      return {
        vars: { p: String(P), q: String(Q), d: String(d), c: String(c), dp: String(d % (P - 1)), dq: String(d % (Q - 1)) },
        spec: { type: 'number', value: String(m), exact: true, mistakes: [{ id: 'mp', answer: String(m % P), why: bi('Это остаток сообщения по модулю p. Его ещё нужно склеить с остатком по модулю q китайской теоремой.', 'This is the remainder of the message modulo p. It still has to be glued with the remainder modulo q by the Chinese theorem.') }].filter((x) => x.answer !== String(m)) },
        sympy: { params: { P, Q, d, c }, ref: String(m) },
        difficulty: { steps: 5, magnitude: 5 },
      };
    }
  },
  python: `
def verify(p, ref):
    return pow(p['c'], p['d'], p['P'] * p['Q']) == int(ref)
`,
};

/** Two moduli built with one shared prime: the gcd gives it away (critical). */
export const sharedPrime: MathGenerator = {
  id: 'csmath.exam.part2.shared-prime',
  generate(p) {
    const P = nextPrime(p.int(10000, 30000));
    let Q1 = nextPrime(p.int(10000, 30000));
    while (Q1 === P) Q1 = nextPrime(Q1);
    let Q2 = nextPrime(p.int(10000, 30000));
    while (Q2 === Q1 || Q2 === P) Q2 = nextPrime(Q2);
    return {
      vars: { n1: String(P * Q1), n2: String(P * Q2) },
      spec: { type: 'number', value: String(P), exact: true, mistakes: [] },
      sympy: { params: { n1: P * Q1, n2: P * Q2 }, ref: String(P) },
      difficulty: { steps: 3, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    return sp.gcd(p['n1'], p['n2']) == int(ref) and sp.isprime(int(ref))
`,
};

/** g^a mod p for a huge a: reduce the exponent modulo p − 1 first. */
export const dhHuge: MathGenerator = {
  id: 'csmath.exam.part2.dh-huge',
  generate(p) {
    const P = p.one([101, 103, 107, 109, 113, 127, 131, 137, 139, 149]);
    const g = p.int(2, 9);
    const a = p.int(10 ** 11, 10 ** 12);
    const r = pm(g, a, P);
    return {
      vars: { p: String(P), g: String(g), a: String(a) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'modp', answer: String(pm(g, a % P, P)), why: bi('Показатель сокращают по модулю p − 1, а не p: малая теорема Ферма даёт gᵖ⁻¹ ≡ 1.', 'The exponent is reduced modulo p − 1, not p: Fermat’s little theorem gives gᵖ⁻¹ ≡ 1.') }].filter((x) => x.answer !== String(r)) },
      sympy: { params: { P, g, a }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['g'], p['a'], p['P']) == int(ref)
`,
};

/** The smallest table size of at least N that has no common divisor with the key step s. */
export const tableSize: MathGenerator = {
  id: 'csmath.exam.part2.table-size',
  generate(p) {
    const s = p.one([6, 10, 12, 14, 15, 21, 30]);
    const N = p.int(500, 4000);
    let m = N;
    while (gcd(m, s) !== 1) m++;
    return {
      vars: { s: String(s), N: String(N) },
      spec: { type: 'number', value: String(m), exact: true, mistakes: [{ id: 'prime', answer: String(isPrime(N) ? nextPrime(N) : nextPrime(N - 1)), why: bi('Простое число подходит, но не обязательно наименьшее: достаточно, чтобы НОД размера и шага был 1.', 'A prime works, but it is not necessarily the smallest: it is enough for the gcd of the size and the step to be 1.') }].filter((x) => x.answer !== String(m)) },
      sympy: { params: { s, N }, ref: String(m) },
      difficulty: { steps: 2, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    m = int(ref)
    return m >= p['N'] and sp.gcd(m, p['s']) == 1 and all(sp.gcd(k, p['s']) != 1 for k in range(p['N'], m))
`,
};

/** Beyond the lessons: the smallest x with 1 < x < n − 1 and x² ≡ 1 (mod p·q). */
export const sqrtOne: MathGenerator = {
  id: 'csmath.exam.part2.sqrt-one',
  generate(p) {
    const P = p.one([11, 13, 17, 19, 23, 29, 31]), Q = p.one([37, 41, 43, 47, 53, 59, 61]), n = P * Q;
    const roots = [[1, -1], [-1, 1]].map(([a, b]) => Number(crtBig([BigInt((a + P) % P), BigInt((b + Q) % Q)], [BigInt(P), BigInt(Q)])));
    const x = Math.min(...roots);
    return {
      vars: { n: String(n) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'one', answer: '1', why: bi('1 и n − 1 исключены условием. Нужен корень, который равен 1 по одному простому множителю и −1 по другому.', '1 and n − 1 are excluded by the statement. The root needed is 1 modulo one prime factor and −1 modulo the other.') }] },
      sympy: { params: { n }, ref: String(x) },
      difficulty: { steps: 4, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    n = p['n']
    x = int(ref)
    return 1 < x < n - 1 and x * x % n == 1 and all(k * k % n != 1 for k in range(2, x))
`,
};

export const generators: MathGenerator[] = [rsaCrt, sharedPrime, dhHuge, tableSize, sqrtOne];
