// Exam generators of module 7 (csmath.exam.m07). The numbers are larger than
// in the lessons, so the learner computes with Python rather than by hand.
// rsaDecExam is the critical decryption task; the attack pool holds four
// scenarios; fermatClose is the task beyond the lessons: p and q are too
// close, and n is factored by searching near √n.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { isPrime } from '../../m05/logic';
import { commonModulus, egcd, inverse, powmod } from '../logic';
import { generatorOf } from './gen';

const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));
const nextPrime = (x: number) => { let y = x + 1; while (!isPrime(y)) y++; return y; };
const PRIMES3 = Array.from({ length: 300 }, (_, i) => i + 101).filter(isPrime);

/** A textbook key from two three-digit primes with e from 3, 5, 7, 17. */
function key(p: { one<T>(xs: T[]): T }): { P: number; Q: number; n: number; f: number; e: number; d: number } {
  for (;;) {
    const P = p.one(PRIMES3), Q = p.one(PRIMES3.filter((x) => x !== P));
    const f = (P - 1) * (Q - 1);
    const es = [3, 5, 7, 17].filter((x) => inverse(x, f) !== null);
    if (es.length) {
      const e = p.one(es);
      return { P, Q, n: P * Q, f, e, d: inverse(e, f) as number };
    }
  }
}

/** Decrypt c given p, q and e (critical). */
export const rsaDecExam: MathGenerator = {
  id: 'csmath.m07.exam.rsa-dec',
  generate(p) {
    const k = key(p);
    const m = p.int(1000, k.n - 1);
    const c = pm(m, k.e, k.n);
    return {
      vars: { p: String(k.P), q: String(k.Q), e: String(k.e), c: String(c) },
      spec: { type: 'number', value: String(m), exact: true, mistakes: [{ id: 'd', answer: String(k.d), why: bi('Это закрытый показатель d. Сообщение — c^d mod n.', 'This is the private exponent d. The message is c^d mod n.') }, { id: 'modn', answer: String(pm(c, inverse(k.e, k.n) ?? 1, k.n)), why: bi('Показатель d взят как обратный к e по модулю n, а нужен обратный по модулю φ(n).', 'The exponent d was taken as the inverse of e modulo n, but the inverse modulo φ(n) is needed.') }].filter((x) => x.answer !== String(m)) },
      sympy: { params: { P: k.P, Q: k.Q, e: k.e, c }, ref: String(m) },
      difficulty: { steps: 4, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    n = p['P'] * p['Q']
    d = sp.mod_inverse(p['e'], (p['P'] - 1) * (p['Q'] - 1))
    return pow(p['c'], int(d), n) == int(ref) and pow(int(ref), p['e'], n) == p['c']
`,
};

/** The small-modulus attack on a five-digit n: factor, then decrypt. */
export const smallModExam: MathGenerator = {
  id: 'csmath.m07.exam.small-modulus',
  generate(p) {
    const k = key(p);
    const m = p.int(1000, k.n - 1);
    const c = pm(m, k.e, k.n);
    return {
      vars: { n: String(k.n), e: String(k.e), c: String(c) },
      spec: { type: 'number', value: String(m), exact: true, mistakes: [] },
      sympy: { params: { n: k.n, e: k.e, c }, ref: String(m) },
      difficulty: { steps: 4, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    d = sp.mod_inverse(p['e'], sp.totient(p['n']))
    return pow(p['c'], int(d), p['n']) == int(ref)
`,
};

/** The common-modulus attack: one m, one n, coprime e₁ and e₂. */
export const commonModExam: MathGenerator = {
  id: 'csmath.m07.exam.common-modulus',
  generate(p) {
    for (;;) {
      const P = p.one(PRIMES3), Q = p.one(PRIMES3.filter((x) => x !== P)), n = P * Q, f = (P - 1) * (Q - 1);
      const es = [3, 5, 7, 11, 13, 17].filter((x) => inverse(x, f) !== null);
      if (es.length < 2) continue;
      const e1 = p.one(es), e2 = p.one(es.filter((x) => x !== e1));
      if (egcd(e1, e2).g !== 1) continue;
      const m = p.int(1000, n - 1);
      if (egcd(m, n).g !== 1) continue;
      const c1 = pm(m, e1, n), c2 = pm(m, e2, n);
      const r = Number(commonModulus(BigInt(c1), BigInt(c2), BigInt(e1), BigInt(e2), BigInt(n)));
      return {
        vars: { n: String(n), e1: String(e1), e2: String(e2), c1: String(c1), c2: String(c2) },
        spec: { type: 'number', value: String(r), exact: true, mistakes: [] },
        sympy: { params: { n, e1, e2, c1, c2 }, ref: String(r) },
        difficulty: { steps: 4, magnitude: 5 },
      };
    }
  },
  python: `
def verify(p, ref):
    m = int(ref)
    return pow(m, p['e1'], p['n']) == p['c1'] and pow(m, p['e2'], p['n']) == p['c2']
`,
};

/** Diffie–Hellman with a three-digit prime: the shared secret. */
export const dhExam: MathGenerator = {
  id: 'csmath.m07.exam.dh',
  generate(p) {
    const P = p.one(PRIMES3.filter((x) => x > 200)), g = generatorOf(P), a = p.int(50, 150), b = p.int(50, 150);
    const A = pm(g, a, P), B = pm(g, b, P), K = pm(B, a, P);
    return {
      vars: { p: String(P), g: String(g), a: String(a), B: String(B) },
      spec: { type: 'number', value: String(K), exact: true, mistakes: [{ id: 'A', answer: String(A), why: bi('Это A = g^a: его Алиса отправляет Бобу. Общий секрет — B^a mod p.', 'This is A = g^a: Alice sends it to Bob. The shared secret is B^a mod p.') }].filter((x) => x.answer !== String(K)) },
      sympy: { params: { P, a, B }, ref: String(K) },
      difficulty: { steps: 3, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['B'], p['a'], p['P']) == int(ref)
`,
};

/** Beyond the lessons: p and q are close, so Fermat’s method finds them near √n. */
export const fermatClose: MathGenerator = {
  id: 'csmath.m07.exam.fermat-close',
  generate(p) {
    const P = nextPrime(p.int(20000, 60000));
    const Q = nextPrime(P + p.int(2, 60));
    return {
      vars: { n: String(P * Q) },
      spec: { type: 'number', value: String(P), exact: true, mistakes: [{ id: 'big', answer: String(Q), why: bi('Это больший из множителей; нужен меньший.', 'This is the larger factor; the smaller one is needed.') }] },
      sympy: { params: { n: P * Q }, ref: String(P) },
      difficulty: { steps: 4, magnitude: 5 },
    };
  },
  python: `
def verify(p, ref):
    q = int(ref)
    r = p['n'] // q
    return q * r == p['n'] and sp.isprime(q) and sp.isprime(r) and q < r
`,
};

export const generators: MathGenerator[] = [rsaDecExam, smallModExam, commonModExam, dhExam, fermatClose];
