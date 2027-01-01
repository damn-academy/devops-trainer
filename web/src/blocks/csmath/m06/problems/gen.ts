// Problem generators of module 6 (the problems book csmath.m06.problems and
// lesson tasks). Each computes its reference in TypeScript and carries a
// SymPy check in Python: tests/mathcheck-gen.test.ts runs every generator on
// 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes the references.

import { bi, pluralRu } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { crt2, fastCount, gcd, inverse, mod, phi, powmod } from '../logic';
import { sup } from '../../shared';

const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
const pm = (a: number, k: number, n: number) => Number(powmod(BigInt(a), BigInt(k), BigInt(n)));

/** (a·b) mod n for three-digit a and b. */
export const productMod: MathGenerator = {
  id: 'csmath.m06.product-mod',
  generate(p) {
    const n = p.int(7, 19), a = p.int(100, 999), b = p.int(100, 999);
    const r = (a * b) % n;
    return {
      vars: { a: String(a), b: String(b), n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'raw', answer: String(a * b), why: bi(`Это само произведение. Нужен остаток от деления на ${n}; проще сначала заменить множители их остатками: ${a % n}·${b % n}.`, `This is the product itself. The remainder on division by ${n} is needed; it is easier to replace the factors by their remainders first: ${a % n}·${b % n}.`) }] },
      sympy: { params: { a, b, n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.Mod(p['a'] * p['b'], p['n']) == sp.sympify(ref)
`,
};

/** The remainder of a negative number. */
export const negMod: MathGenerator = {
  id: 'csmath.m06.neg-mod',
  generate(p) {
    const n = p.int(5, 13), a = p.int(n + 1, 9 * n);
    const r = mod(-a, n), c = -(a % n);
    return {
      vars: { a: String(a), n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: c !== r ? [{ id: 'c', answer: String(c), why: bi(`Остаток должен быть от 0 до ${n - 1}. Так, как вы ответили, считают C и Java; прибавьте ${n}.`, `The remainder must be from 0 to ${n - 1}. Your answer is how C and Java compute it; add ${n}.`) }] : [] },
      sympy: { params: { a, n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.Mod(-p['a'], p['n']) == sp.sympify(ref)
`,
};

/** The day of the week after N days. */
export const weekday: MathGenerator = {
  id: 'csmath.m06.weekday',
  generate(p) {
    const today = p.int(0, 6), N = p.int(100, 999);
    const r = (today + N) % 7;
    return {
      vars: { d: String(today), N: String(N), Nn: pluralRu(N, ['день', 'дня', 'дней']) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'nomove', answer: String(N % 7), why: bi(`${N % 7} — это остаток самого N. К нему нужно прибавить номер сегодняшнего дня и снова взять остаток.`, `${N % 7} is the remainder of N alone. Today’s number must be added to it and the remainder taken again.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { today, N }, ref: String(r) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.Mod(p['today'] + p['N'], 7) == sp.sympify(ref)
`,
};

/** The last digit of a^k. */
export const lastDigit: MathGenerator = {
  id: 'csmath.m06.last-digit',
  generate(p) {
    const a = p.one([2, 3, 7, 8, 13, 17]), k = p.int(100, 999);
    const r = pm(a, k, 10);
    const naive = pm(a, k % 10, 10);
    return {
      vars: { a: String(a), k: String(k), kS: sup(k) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'k10', answer: String(naive), why: bi('Показатель нельзя сокращать по модулю 10: последние цифры степеней повторяются с периодом 4, поэтому смотрят на остаток показателя при делении на 4.', 'The exponent cannot be reduced modulo 10: the last digits of powers repeat with period 4, so look at the exponent’s remainder on division by 4.') }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, k }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['k'], 10) == sp.sympify(ref)
`,
};

/** The inverse of a modulo a small prime. */
export const inverseSmall: MathGenerator = {
  id: 'csmath.m06.inverse-small',
  generate(p) {
    const n = p.one(PRIMES), a = p.int(2, n - 2);
    const inv = inverse(a, n)!;
    return {
      vars: { a: String(a), n: String(n) },
      spec: { type: 'number', value: String(inv), exact: true, mistakes: [{ id: 'neg', answer: String(n - a), why: bi(`${n - a} — это −${a}: в сумме с ${a} он даёт 0, а обратный должен давать 1 в произведении.`, `${n - a} is −${a}: added to ${a} it gives 0, while the inverse must give 1 in a product.`) }].filter((m) => m.answer !== String(inv)) },
      sympy: { params: { a, n }, ref: String(inv) },
      difficulty: { steps: 3, magnitude: n / 10 },
    };
  },
  python: `
def verify(p, ref):
    return sp.mod_inverse(p['a'], p['n']) == sp.sympify(ref)
`,
};

/** Which of the numbers are not invertible modulo n. */
export const noInverse: MathGenerator = {
  id: 'csmath.m06.no-inverse',
  generate(p) {
    const n = p.one([12, 15, 18, 20, 21, 24, 28, 30]);
    const start = p.int(2, n - 7);
    const list = [0, 1, 2, 3, 4, 5].map((i) => start + i);
    const bad = list.filter((x) => gcd(x, n) > 1);
    return {
      vars: { n: String(n), list: list.join(', ') },
      spec: { type: 'set', value: bad.map(String), mistakes: [{ id: 'even', answer: `{${list.filter((x) => x % 2 === 0).join(', ')}}`, why: bi(`Необратимы все числа, у которых есть общий делитель с ${n}, а не только чётные.`, `Every number that shares a divisor with ${n} is not invertible, not only the even ones.`) }].filter((m) => m.answer !== `{${bad.join(', ')}}`) },
      sympy: { params: { n, list }, ref: bad.map(String) },
      difficulty: { steps: 2, magnitude: n / 10 },
    };
  },
  python: `
def verify(p, ref):
    return sorted(sp.sympify(x) for x in ref) == [x for x in p['list'] if sp.gcd(x, p['n']) > 1]
`,
};

/** a^k mod p with a large k, by Fermat's little theorem. */
export const fermatPow: MathGenerator = {
  id: 'csmath.m06.fermat-pow',
  generate(p) {
    const n = p.one([7, 11, 13, 17, 19, 23]), a = p.int(2, n - 1), k = p.int(1000, 9999);
    const r = pm(a, k, n);
    const wrong = pm(a, k % n, n);
    return {
      vars: { a: String(a), k: String(k), kS: sup(k), p: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'modp', answer: String(wrong), why: bi(`Показатель сокращают по модулю p − 1 = ${n - 1}, а не по модулю p: по теореме Ферма a${sup(n - 1)} ≡ 1.`, `The exponent is reduced modulo p − 1 = ${n - 1}, not modulo p: by Fermat’s theorem a${sup(n - 1)} ≡ 1.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, k, p: n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n / 7 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['k'], p['p']) == sp.sympify(ref)
`,
};

/** φ(n) for n = p·q or p²·q. */
export const phiOf: MathGenerator = {
  id: 'csmath.m06.phi',
  generate(p) {
    const P = p.one([2, 3, 5, 7]);
    const Q = p.one([11, 13, 17, 19]);
    const sq = p.one([false, true]);
    const n = (sq ? P * P : P) * Q;
    const f = phi(n);
    return {
      vars: { n: String(n) },
      spec: { type: 'number', value: String(f), exact: true, mistakes: [{ id: 'prime', answer: String(n - 1), why: bi(`n − 1 — это φ для простого n. ${n} составное: из чисел до ${n} нужно убрать все кратные его простых делителей.`, `n − 1 is φ of a prime n. ${n} is composite: all multiples of its prime divisors must be removed from the numbers up to ${n}.`) }] },
      sympy: { params: { n }, ref: String(f) },
      difficulty: { steps: 2, magnitude: sq ? 3 : 2 },
    };
  },
  python: `
def verify(p, ref):
    return sp.totient(p['n']) == sp.sympify(ref)
`,
};

/** a^k mod n for a composite n, by Euler's theorem. */
export const eulerPow: MathGenerator = {
  id: 'csmath.m06.euler-pow',
  generate(p) {
    const n = p.one([10, 12, 14, 15, 18, 20, 21]);
    let a = p.int(2, n - 1);
    while (gcd(a, n) !== 1) a = a === n - 1 ? 2 : a + 1;
    const k = p.int(1000, 9999);
    const r = pm(a, k, n);
    const wrong = pm(a, k % (n - 1), n);
    return {
      vars: { a: String(a), k: String(k), kS: sup(k), n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'nminus1', answer: String(wrong), why: bi(`${n} не простое, поэтому показатель сокращают по модулю φ(${n}) = ${phi(n)}, а не ${n - 1}.`, `${n} is not prime, so the exponent is reduced modulo φ(${n}) = ${phi(n)}, not ${n - 1}.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { a, k, n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n / 10 },
    };
  },
  python: `
def verify(p, ref):
    return pow(p['a'], p['k'], p['n']) == sp.sympify(ref)
`,
};

/** The number of multiplications square-and-multiply makes for an exponent e. */
export const multCount: MathGenerator = {
  id: 'csmath.m06.mult-count',
  generate(p) {
    const e = p.int(100, 999);
    const c = fastCount(BigInt(e));
    return {
      vars: { e: String(e), bin: e.toString(2) },
      spec: { type: 'number', value: String(c), exact: true, mistakes: [{ id: 'naive', answer: String(e - 1), why: bi('Столько умножений нужно, если умножать на основание подряд. Возведение в квадрат по битам делает одно умножение на каждый бит после первого и ещё одно на каждую единицу после первой.', 'That many multiplications are needed to multiply by the base in a row. Squaring by the bits makes one multiplication for every bit after the first and one more for every one after the first.') }] },
      sympy: { params: { e }, ref: String(c) },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    b = bin(p['e'])[2:]
    return len(b) - 1 + b.count('1') - 1 == sp.sympify(ref)
`,
};

/** x ≡ r₁ (mod m₁), x ≡ r₂ (mod m₂): the smallest x ≥ 0. */
export const crtTwo: MathGenerator = {
  id: 'csmath.m06.crt-two',
  generate(p) {
    const m1 = p.one([3, 4, 5, 7]);
    let m2 = p.one([5, 7, 9, 11, 13]);
    if (gcd(m1, m2) !== 1) m2 = 11;
    const r1 = p.int(1, m1 - 1), r2 = p.int(1, m2 - 1);
    const x = crt2(r1, m1, r2, m2)!;
    return {
      vars: { r1: String(r1), m1: String(m1), r2: String(r2), m2: String(m2) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'sum', answer: String(r1 + r2), why: bi(`Проверьте: ${r1 + r2} при делении на ${m1} даёт остаток ${(r1 + r2) % m1}, а нужен ${r1}.`, `Check: ${r1 + r2} leaves the remainder ${(r1 + r2) % m1} on division by ${m1}, while ${r1} is needed.`) }].filter((m) => Number(m.answer) % m1 !== r1 || Number(m.answer) % m2 !== r2) },
      sympy: { params: { r1, m1, r2, m2 }, ref: String(x) },
      difficulty: { steps: 3, magnitude: m1 },
    };
  },
  python: `
def verify(p, ref):
    from sympy.ntheory.modular import crt
    return crt([p['m1'], p['m2']], [p['r1'], p['r2']])[0] == sp.sympify(ref)
`,
};

/** Sunzi's kind of problem: remainders on division by 3, 5 and 7. */
export const crtSunzi: MathGenerator = {
  id: 'csmath.m06.crt-sunzi',
  generate(p) {
    const r = [p.int(1, 2), p.int(1, 4), p.int(1, 6)];
    let x = 0;
    while (x % 3 !== r[0] || x % 5 !== r[1] || x % 7 !== r[2]) x++;
    return {
      vars: { a: String(r[0]), b: String(r[1]), c: String(r[2]) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'nored', answer: String(70 * r[0] + 21 * r[1] + 15 * r[2]), why: bi('Сумма 70a + 21b + 15c тоже подходит, но она не наименьшая: вычтите из неё кратное 105.', 'The sum 70a + 21b + 15c fits too, but it is not the smallest: subtract a multiple of 105 from it.') }].filter((m) => m.answer !== String(x)) },
      sympy: { params: { r }, ref: String(x) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    from sympy.ntheory.modular import crt
    return crt([3, 5, 7], p['r'])[0] == sp.sympify(ref)
`,
};

/** How many of m buckets keys with step s take. */
export const bucketsUsed: MathGenerator = {
  id: 'csmath.m06.buckets-used',
  generate(p) {
    const m = p.one([60, 72, 96, 100, 120, 144, 200, 360]), s = p.one([4, 6, 8, 9, 10, 12, 15]);
    const u = m / gcd(m, s);
    return {
      vars: { m: String(m), mn: pluralRu(m, ['корзину', 'корзины', 'корзин']), s: String(s) },
      spec: { type: 'number', value: String(u), exact: true, mistakes: [{ id: 'div', answer: String(Math.floor(m / s)), why: bi(`Ключи не кончаются после первого круга: число занятых корзин равно m / НОД(s, m) = ${m} / ${gcd(m, s)}, а не m / s.`, `The keys do not stop after the first round: they take m / gcd(s, m) = ${m} / ${gcd(m, s)} buckets, not m / s.`) }].filter((x) => x.answer !== String(u)) },
      sympy: { params: { m, s }, ref: String(u) },
      difficulty: { steps: 2, magnitude: s },
    };
  },
  python: `
def verify(p, ref):
    return sp.Rational(p['m'], sp.gcd(p['m'], p['s'])) == sp.sympify(ref)
`,
};

/** a·x ≡ b (mod p): the x in 0…p − 1. */
export const linearCong: MathGenerator = {
  id: 'csmath.m06.linear-cong',
  generate(p) {
    const n = p.one(PRIMES), a = p.int(2, n - 1), b = p.int(1, n - 1);
    const x = (inverse(a, n)! * b) % n;
    return {
      vars: { a: String(a), b: String(b), p: String(n) },
      spec: { type: 'number', value: String(x), exact: true, mistakes: [{ id: 'times', answer: String((a * b) % n), why: bi('На a нужно не умножить, а умножить на обратный к a: x ≡ a⁻¹·b.', 'Multiply not by a but by the inverse of a: x ≡ a⁻¹·b.') }].filter((m) => m.answer !== String(x)) },
      sympy: { params: { a, b, p: n }, ref: String(x) },
      difficulty: { steps: 3, magnitude: n / 10 },
    };
  },
  python: `
def verify(p, ref):
    x = sp.sympify(ref)
    return sp.Mod(p['a'] * x - p['b'], p['p']) == 0 and 0 <= x < p['p']
`,
};

/** The remainder of a sum of large numbers. */
export const sumMod: MathGenerator = {
  id: 'csmath.m06.sum-mod',
  generate(p) {
    const n = p.int(6, 13), xs = [p.int(1000, 9999), p.int(1000, 9999), p.int(1000, 9999)];
    const r = (xs[0] + xs[1] + xs[2]) % n;
    const naive = xs.map((x) => x % n).reduce((a, b) => a + b, 0);
    return {
      vars: { a: String(xs[0]), b: String(xs[1]), c: String(xs[2]), n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'nored', answer: String(naive), why: bi(`Это сумма остатков, и она больше ${n - 1}; возьмите от неё остаток ещё раз.`, `This is the sum of the remainders, and it exceeds ${n - 1}; take its remainder once more.`) }].filter((m) => m.answer !== String(r)) },
      sympy: { params: { xs, n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sp.Mod(sum(p['xs']), p['n']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [productMod, negMod, weekday, lastDigit, inverseSmall, noInverse, fermatPow, phiOf, eulerPow, multCount, crtTwo, crtSunzi, bucketsUsed, linearCong, sumMod];
