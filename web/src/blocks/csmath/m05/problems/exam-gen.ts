// Generators of the module 5 exam. They differ from the problems book: the
// numbers are larger, and the jug tasks ask about a whole list of amounts.

import { bi, pluralRu } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { egcd, gcd, lcm } from '../logic';
import { sup } from '../../shared';

const pairCheck = (a: number, b: number, c: number) => (inp: { kind: string; values?: number[] }) => {
  if (inp.kind !== 'list' || inp.values?.length !== 2) return { pass: false, why: bi('Нужны два целых числа через запятую: x и y.', 'Two integers separated by a comma are needed: x and y.') };
  const [u, v] = inp.values;
  if (!Number.isInteger(u) || !Number.isInteger(v)) return { pass: false, why: bi('x и y должны быть целыми.', 'x and y must be integers.') };
  return a * u + b * v === c ? true : { pass: false, why: bi(`${a}·${u} + ${b}·${v} = ${a * u + b * v}, а не ${c}.`, `${a}·${u} + ${b}·${v} = ${a * u + b * v}, not ${c}.`) };
};

/** Bézout coefficients for three-digit numbers. */
export const bezoutBig: MathGenerator = {
  id: 'csmath.m05.exam-bezout',
  generate(p) {
    let a = p.int(300, 999);
    let b = p.int(100, 299);
    while (gcd(a, b) < 2 || gcd(a, b) > 20) b = b === 299 ? (a++, 100) : b + 1;
    const { g, x, y } = egcd(a, b);
    return {
      vars: { a: String(a), b: String(b) },
      spec: { type: 'predicate', parse: 'list', example: `${x}, ${y}`, test: pairCheck(a, b, g) as never, mistakes: [{ id: 'swap', answer: `${y}, ${x}`, why: bi('Коэффициенты перепутаны местами: x стоит при a, y — при b.', 'The coefficients are swapped: x goes with a, and y goes with b.') }].filter(() => a * y + b * x !== g) },
      sympy: { params: { a, b, g }, ref: [String(x), String(y)] },
      difficulty: { steps: 5, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    x, y = [sp.sympify(v) for v in ref]
    return p['a'] * x + p['b'] * y == sp.gcd(p['a'], p['b']) == p['g']
`,
};

/** One integer solution of a·x + b·y = c with three-digit a, b. */
export const linearBig: MathGenerator = {
  id: 'csmath.m05.exam-linear',
  generate(p) {
    let a = p.int(200, 600);
    let b = p.int(100, 199);
    while (gcd(a, b) < 3 || gcd(a, b) > 30) b = b === 199 ? (a++, 100) : b + 1;
    const g = gcd(a, b), k = p.int(4, 12), c = g * k;
    const e = egcd(a, b);
    return {
      vars: { a: String(a), b: String(b), c: String(c) },
      spec: { type: 'predicate', parse: 'list', example: `${e.x * k}, ${e.y * k}`, test: pairCheck(a, b, c) as never, mistakes: [{ id: 'gcd-only', answer: `${e.x}, ${e.y}`, why: bi(`Эта пара даёт ${g}, а нужно ${c} = ${g}·${k}.`, `This pair gives ${g}, while ${c} = ${g}·${k} is needed.`) }] },
      sympy: { params: { a, b, c }, ref: [String(e.x * k), String(e.y * k)] },
      difficulty: { steps: 5, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    x, y = [sp.sympify(v) for v in ref]
    return p['a'] * x + p['b'] * y == p['c']
`,
};

/** Which of six amounts can unmarked jugs of A and B litres measure? */
export const jugSet: MathGenerator = {
  id: 'csmath.m05.exam-jug-set',
  generate(p) {
    const g = p.int(3, 7), s = p.int(3, 9);
    let t = p.int(3, 9);
    while (gcd(s, t) !== 1 || s === t) t = t === 9 ? 3 : t + 1;
    const A = g * s, B = g * t, M = Math.max(A, B);
    const cands = new Set<number>();
    const ms = Math.max(s, t) - 1, k0 = p.int(0, ms - 1);
    for (let i = 0; i < 3; i++) cands.add((((k0 + i) % ms) + 1) * g);
    let o = p.int(1, M - 1);
    while (cands.size < 6) { if (o % g !== 0) cands.add(o); o = o === M - 1 ? 1 : o + 1; }
    const list = [...cands].sort((x, y) => x - y);
    const yes = list.filter((v) => v % g === 0);
    return {
      vars: { A: String(A), B: String(B), Bn: pluralRu(B, ['литр', 'литра', 'литров']), list: list.join(', ') },
      spec: { type: 'set', value: yes.map(String), mistakes: [{ id: 'all', answer: `{${list.join(', ')}}`, why: bi(`Объём в кружках всегда делится на НОД(${A}, ${B}) = ${g}; числа, не кратные ${g}, получить нельзя.`, `The amount in the jugs is always divisible by gcd(${A}, ${B}) = ${g}; numbers that are not multiples of ${g} cannot be obtained.`) }] },
      sympy: { params: { A, B, list }, ref: yes.map(String) },
      difficulty: { steps: 3, magnitude: g },
    };
  },
  python: `
def verify(p, ref):
    g = sp.gcd(p['A'], p['B'])
    return sorted(sp.sympify(x) for x in ref) == [v for v in p['list'] if v % g == 0]
`,
};

/** How many of the amounts 1, 2, …, max(A, B) can unmarked jugs measure? */
export const jugCount: MathGenerator = {
  id: 'csmath.m05.exam-jug-count',
  generate(p) {
    const g = p.int(3, 9), s = p.int(4, 11);
    let t = p.int(4, 11);
    while (gcd(s, t) !== 1 || s === t) t = t === 11 ? 4 : t + 1;
    const A = g * s, B = g * t, M = Math.max(A, B);
    return {
      vars: { A: String(A), B: String(B), Bn: pluralRu(B, ['литр', 'литра', 'литров']), M: String(M), Mn: pluralRu(M, ['литра', 'литров', 'литров']) },
      spec: { type: 'number', value: String(M / g), exact: true, mistakes: [{ id: 'all', answer: String(M), why: bi(`Достижимы только кратные НОД(${A}, ${B}) = ${g}.`, `Only multiples of gcd(${A}, ${B}) = ${g} can be reached.`) }] },
      sympy: { params: { A, B }, ref: String(M / g) },
      difficulty: { steps: 3, magnitude: g },
    };
  },
  python: `
def verify(p, ref):
    return max(p['A'], p['B']) / sp.gcd(p['A'], p['B']) == sp.sympify(ref)
`,
};

/** Two cron jobs with periods a and b minutes: after how many minutes do they first run together again? */
export const cronLcm: MathGenerator = {
  id: 'csmath.m05.exam-cron',
  generate(p) {
    const g = p.int(6, 30), s = p.int(3, 13);
    let t = p.int(3, 13);
    while (gcd(s, t) !== 1 || s === t) t = t === 13 ? 3 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), an: pluralRu(a, ['минуту', 'минуты', 'минут']), b: String(b) },
      spec: { type: 'number', value: String(lcm(a, b)), exact: true, mistakes: [{ id: 'product', answer: String(a * b), why: bi(`У периодов есть общий делитель ${g}, поэтому задачи совпадут раньше, чем через ${a}·${b} мин.`, `The periods share the divisor ${g}, so the jobs coincide sooner than after ${a}·${b} minutes.`) }] },
      sympy: { params: { a, b }, ref: String(lcm(a, b)) },
      difficulty: { steps: 3, magnitude: g / 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.ilcm(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** gcd of two four-digit numbers. */
export const gcdBig: MathGenerator = {
  id: 'csmath.m05.exam-gcd',
  generate(p) {
    const g = p.int(17, 97), s = p.int(20, 60);
    let t = p.int(20, 60);
    while (gcd(s, t) !== 1 || s === t) t = t === 60 ? 20 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), b: String(b) },
      spec: { type: 'number', value: String(g), exact: true, mistakes: [{ id: 'diff', answer: String(Math.abs(a - b)), why: bi('Разность делится на НОД, но сама не обязана быть делителем обоих чисел; продолжите алгоритм Евклида.', 'The difference is divisible by the gcd but need not divide both numbers; continue the Euclidean algorithm.') }].filter((m) => m.answer !== String(g)) },
      sympy: { params: { a, b }, ref: String(g) },
      difficulty: { steps: 4, magnitude: g / 10 },
    };
  },
  python: `
def verify(p, ref):
    return sp.gcd(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** The exponents of 2, 3, 5, 7 and 11 in a number up to a few hundred thousand. */
export const factorBig: MathGenerator = {
  id: 'csmath.m05.exam-factor',
  generate(p) {
    const e = [p.int(2, 5), p.int(1, 3), p.int(1, 2), p.int(0, 1), p.int(0, 1)];
    const n = 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * 7 ** e[3] * 11 ** e[4];
    return {
      vars: { n: String(n) },
      spec: { type: 'tuple', value: e.map(String), mistakes: [{ id: 'reverse', answer: `(${[...e].reverse().join(', ')})`, why: bi('Показатели записаны в обратном порядке: первым идёт показатель двойки.', 'The exponents are written in reverse order: the exponent of 2 comes first.') }].filter((m) => m.answer !== `(${e.join(', ')})`) },
      sympy: { params: { n }, ref: e.map(String) },
      difficulty: { steps: 4, magnitude: e.reduce((x, y) => x + y, 0) },
    };
  },
  python: `
def verify(p, ref):
    f = sp.factorint(p['n'])
    return [sp.Integer(f.get(q, 0)) for q in (2, 3, 5, 7, 11)] == [sp.sympify(x) for x in ref]
`,
};

/** Beyond the lessons: the number of divisors from the factorization. */
export const divisorCount: MathGenerator = {
  id: 'csmath.m05.exam-divisors',
  generate(p) {
    const e = [p.int(1, 5), p.int(1, 3), p.int(1, 2)];
    const q = p.one([7, 11, 13]);
    const n = 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * q;
    const tau = (e[0] + 1) * (e[1] + 1) * (e[2] + 1) * 2;
    const wrong = e[0] * e[1] * e[2] * 1;
    return {
      vars: { n: String(n), f: `2${sup(e[0])}·3${sup(e[1])}·5${sup(e[2])}·${q}` },
      spec: { type: 'number', value: String(tau), exact: true, mistakes: [{ id: 'exps', answer: String(wrong), why: bi('Показатель e даёт e + 1 вариант, а не e: простое может входить в делитель и в нулевой степени.', 'An exponent e gives e + 1 choices, not e: a prime may also enter a divisor to the power zero.') }].filter((m) => m.answer !== String(tau)) },
      sympy: { params: { n }, ref: String(tau) },
      difficulty: { steps: 3, magnitude: tau / 8 },
    };
  },
  python: `
def verify(p, ref):
    return sp.divisor_count(p['n']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [bezoutBig, linearBig, jugSet, jugCount, cronLcm, gcdBig, factorBig, divisorCount];
