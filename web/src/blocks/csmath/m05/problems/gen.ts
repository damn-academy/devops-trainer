// Problem generators of module 5 (the problems book csmath.m05.problems and
// lesson tasks). Each computes its reference in TypeScript and carries a
// SymPy check in Python: tests/mathcheck-gen.test.ts runs every generator on
// 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes the references.

import { bi, pluralRu } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { divmod, egcd, euclidSteps, gcd, lcm, primesUpTo } from '../logic';
import { sup } from '../../shared';

const PRIMES_100 = primesUpTo(100);

/** a = b·q + r with a negative a: the pair (q, r). */
export const divNeg: MathGenerator = {
  id: 'csmath.m05.div-neg',
  generate(p) {
    const b = p.int(3, 12), a = -p.int(20, 99);
    const { q, r } = divmod(a, b);
    const tq = Math.trunc(a / b), tr = a - b * tq;
    return {
      vars: { a: `−${-a}`, b: String(b) },
      spec: {
        type: 'tuple',
        value: [String(q), String(r)],
        mistakes: tr !== r ? [{ id: 'trunc', answer: `(${tq}, ${tr})`, why: bi(`Остаток ${tr} отрицательный. Теорема требует 0 ≤ r < ${b}, поэтому частное берут на единицу меньше: q = ${q}.`, `The remainder ${tr} is negative. The theorem requires 0 ≤ r < ${b}, so the quotient is taken one smaller: q = ${q}.`) }] : [],
      },
      sympy: { params: { a, b }, ref: [String(q), String(r)] },
      difficulty: { steps: 2, magnitude: b },
    };
  },
  python: `
def verify(p, ref):
    q, r = divmod(p['a'], p['b'])
    return [sp.Integer(q), sp.Integer(r)] == [sp.sympify(x) for x in ref]
`,
};

/** gcd of two three-digit numbers with a common factor. */
export const gcdPair: MathGenerator = {
  id: 'csmath.m05.gcd-pair',
  generate(p) {
    const g = p.int(6, 40);
    let s = p.int(5, 24), t = p.int(5, 24);
    while (gcd(s, t) !== 1 || s === t) t = t === 24 ? 5 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), b: String(b) },
      spec: { type: 'number', value: String(g), exact: true, mistakes: [{ id: 'lcm', answer: String(lcm(a, b)), why: bi('Это наименьшее общее кратное: оно делится на оба числа, а нужен наибольший делитель обоих.', 'This is the least common multiple: it is divisible by both numbers, while the task asks for the largest divisor of both.') }] },
      sympy: { params: { a, b }, ref: String(g) },
      difficulty: { steps: 3, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    return sp.gcd(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** lcm of two numbers that share a factor. */
export const lcmPair: MathGenerator = {
  id: 'csmath.m05.lcm-pair',
  generate(p) {
    const g = p.int(2, 9), s = p.int(3, 15);
    let t = p.int(3, 15);
    while (gcd(s, t) !== 1 || s === t) t = t === 15 ? 3 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), b: String(b) },
      spec: { type: 'number', value: String(lcm(a, b)), exact: true, mistakes: [{ id: 'product', answer: String(a * b), why: bi(`Произведение ${a}·${b} делится на оба числа, но оно не наименьшее: у чисел есть общий делитель ${g}, и НОК = ${a}·${b} / ${g}.`, `The product ${a}·${b} is divisible by both numbers, but it is not the least: the numbers share the divisor ${g}, and lcm = ${a}·${b} / ${g}.`) }] },
      sympy: { params: { a, b }, ref: String(lcm(a, b)) },
      difficulty: { steps: 2, magnitude: g },
    };
  },
  python: `
def verify(p, ref):
    return sp.ilcm(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** Two signals with periods a and b seconds start together: when do they coincide again? */
export const signals: MathGenerator = {
  id: 'csmath.m05.signals',
  generate(p) {
    const g = p.int(4, 12), s = p.int(2, 9);
    let t = p.int(2, 9);
    while (gcd(s, t) !== 1 || s === t) t = t === 9 ? 2 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), an: pluralRu(a, ['секунду', 'секунды', 'секунд']), b: String(b) },
      spec: { type: 'number', value: String(lcm(a, b)), exact: true, mistakes: [{ id: 'gcd', answer: String(g), why: bi(`${g} — наибольший общий делитель. Сигналы совпадут в момент, который делится на оба периода, то есть через их НОК.`, `${g} is the greatest common divisor. The signals coincide at a moment divisible by both periods, that is, after their lcm.`) }, { id: 'product', answer: String(a * b), why: bi('Произведение делится на оба периода, но сигналы совпадут раньше: в НОК, а не в произведении.', 'The product is divisible by both periods, but the signals coincide earlier: at the lcm, not at the product.') }] },
      sympy: { params: { a, b }, ref: String(lcm(a, b)) },
      difficulty: { steps: 2, magnitude: g },
    };
  },
  python: `
def verify(p, ref):
    return sp.ilcm(p['a'], p['b']) == sp.sympify(ref)
`,
};

/** The number of divisions the Euclidean algorithm makes on (a, b). */
export const euclidCount: MathGenerator = {
  id: 'csmath.m05.euclid-count',
  generate(p) {
    let a = p.int(60, 150), b = p.int(20, 59);
    while (euclidSteps(a, b).length !== 4) { b = b === 59 ? 20 : b + 1; if (b === 20) a = a === 150 ? 60 : a + 1; }
    return {
      vars: { a: String(a), b: String(b) },
      spec: { type: 'number', value: '4', exact: true, mistakes: [{ id: 'nonzero', answer: '3', why: bi('Последнее деление, которое даёт остаток 0, тоже считается: без него алгоритм не знает, что пора остановиться.', 'The last division, the one that leaves remainder 0, counts as well: without it the algorithm does not know it is time to stop.') }] },
      sympy: { params: { a, b }, ref: '4' },
      difficulty: { steps: 4, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    a, b, n = p['a'], p['b'], 0
    while b:
        a, b = b, a % b
        n += 1
    return n == sp.sympify(ref)
`,
};

/** Bézout coefficients: any integers x, y with a·x + b·y = gcd(a, b). */
export const bezoutPair: MathGenerator = {
  id: 'csmath.m05.bezout-pair',
  generate(p) {
    const a = p.int(40, 99);
    let b = p.int(20, 39);
    while (gcd(a, b) > 3) b = b === 39 ? 20 : b + 1;
    const { g, x, y } = egcd(a, b);
    return {
      vars: { a: String(a), b: String(b) },
      spec: {
        type: 'predicate',
        parse: 'list',
        example: `${x}, ${y}`,
        test: (inp) => {
          if (inp.kind !== 'list' || inp.values.length !== 2) return { pass: false, why: bi('Нужны два целых числа через запятую: x и y.', 'Two integers separated by a comma are needed: x and y.') };
          const [u, v] = inp.values;
          if (!Number.isInteger(u) || !Number.isInteger(v)) return { pass: false, why: bi('x и y должны быть целыми.', 'x and y must be integers.') };
          const s = a * u + b * v;
          return s === g ? true : { pass: false, why: bi(`${a}·${u} + ${b}·${v} = ${s}, а нужно НОД(${a}, ${b}) = ${g}.`, `${a}·${u} + ${b}·${v} = ${s}, while gcd(${a}, ${b}) = ${g} is needed.`) };
        },
        mistakes: [{ id: 'swap', answer: `${y}, ${x}`, why: bi('Коэффициенты перепутаны местами: x стоит при a, y — при b.', 'The coefficients are swapped: x goes with a, and y goes with b.') }].filter(() => a * y + b * x !== g),
      },
      sympy: { params: { a, b, g }, ref: [String(x), String(y)] },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    x, y = [sp.sympify(v) for v in ref]
    return p['a'] * x + p['b'] * y == sp.gcd(p['a'], p['b']) == p['g']
`,
};

/** The smallest positive amount that two unmarked jugs can measure. */
export const jugSmallest: MathGenerator = {
  id: 'csmath.m05.jug-smallest',
  generate(p) {
    const g = p.int(2, 6), s = p.one([2, 3, 4, 5, 7]);
    let t = p.int(2, 7);
    while (gcd(s, t) !== 1 || s === t || Math.abs(s - t) === 1) t = t === 7 ? 2 : t + 1;
    const A = g * s, B = g * t;
    return {
      vars: { A: String(A), B: String(B), Bn: pluralRu(B, ['литр', 'литра', 'литров']) },
      spec: { type: 'number', value: String(g), exact: true, mistakes: [{ id: 'diff', answer: String(Math.abs(A - B)), why: bi(`Разность ${Math.abs(A - B)} получить можно, но можно и меньше: каждый объём вида ${A}x + ${B}y достижим, а самый маленький положительный из них — НОД(${A}, ${B}) = ${g}.`, `The difference ${Math.abs(A - B)} can be obtained, but less is possible: every amount of the form ${A}x + ${B}y can be reached, and the smallest positive one is gcd(${A}, ${B}) = ${g}.`) }] },
      sympy: { params: { A, B }, ref: String(g) },
      difficulty: { steps: 2, magnitude: g },
    };
  },
  python: `
def verify(p, ref):
    return sp.gcd(p['A'], p['B']) == sp.sympify(ref)
`,
};

/** An equation a·x + b·y = c in integers: give one solution. */
export const linearSolve: MathGenerator = {
  id: 'csmath.m05.linear-solve',
  generate(p) {
    const a = p.one([12, 14, 15, 18, 20, 21, 22, 24, 26, 27, 28, 30, 32, 33, 34, 35, 36, 38, 39, 40]);
    let b = p.int(7, 30);
    while (gcd(a, b) === 1 || gcd(a, b) > 6) b = b === 30 ? 7 : b + 1;
    const g = gcd(a, b), k = p.int(3, 9), c = g * k;
    const e = egcd(a, b);
    const x = e.x * k, y = e.y * k;
    return {
      vars: { a: String(a), b: String(b), c: String(c) },
      spec: {
        type: 'predicate',
        parse: 'list',
        example: `${x}, ${y}`,
        test: (inp) => {
          if (inp.kind !== 'list' || inp.values.length !== 2) return { pass: false, why: bi('Нужны два целых числа через запятую: x и y.', 'Two integers separated by a comma are needed: x and y.') };
          const [u, v] = inp.values;
          if (!Number.isInteger(u) || !Number.isInteger(v)) return { pass: false, why: bi('x и y должны быть целыми.', 'x and y must be integers.') };
          return a * u + b * v === c ? true : { pass: false, why: bi(`${a}·${u} + ${b}·${v} = ${a * u + b * v}, а не ${c}.`, `${a}·${u} + ${b}·${v} = ${a * u + b * v}, not ${c}.`) };
        },
        mistakes: [{ id: 'gcd-only', answer: `${e.x}, ${e.y}`, why: bi(`Эта пара даёт НОД(${a}, ${b}) = ${g}, а нужно ${c} = ${g}·${k}: умножьте оба коэффициента на ${k}.`, `This pair gives gcd(${a}, ${b}) = ${g}, while ${c} = ${g}·${k} is needed: multiply both coefficients by ${k}.`) }],
      },
      sympy: { params: { a, b, c }, ref: [String(x), String(y)] },
      difficulty: { steps: 3, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    x, y = [sp.sympify(v) for v in ref]
    return p['a'] * x + p['b'] * y == p['c']
`,
};

/** The exponents of 2, 3, 5 and 7 in a number. */
export const factorExps: MathGenerator = {
  id: 'csmath.m05.factor-exps',
  generate(p) {
    const e = [p.int(1, 4), p.int(1, 3), p.int(0, 2), p.int(0, 1)];
    if (e[2] + e[3] === 0) e[2] = 1;
    const n = 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * 7 ** e[3];
    return {
      vars: { n: String(n) },
      spec: { type: 'tuple', value: e.map(String), mistakes: [{ id: 'reverse', answer: `(${[...e].reverse().join(', ')})`, why: bi('Показатели записаны в обратном порядке: первым идёт показатель двойки.', 'The exponents are written in reverse order: the exponent of 2 comes first.') }].filter((m) => m.answer !== `(${e.join(', ')})`) },
      sympy: { params: { n }, ref: e.map(String) },
      difficulty: { steps: 3, magnitude: e[0] + e[1] + e[2] + e[3] },
    };
  },
  python: `
def verify(p, ref):
    f = sp.factorint(p['n'])
    return [sp.Integer(f.get(q, 0)) for q in (2, 3, 5, 7)] == [sp.sympify(x) for x in ref]
`,
};

const showF = (e: number[]) => {
  const parts = [2, 3, 5, 7].flatMap((q, i) => (e[i] ? [e[i] === 1 ? `${q}` : `${q}${sup(e[i])}`] : []));
  return parts.join('·');
};

/** gcd from two factorizations. */
export const gcdFactored: MathGenerator = {
  id: 'csmath.m05.gcd-factored',
  generate(p) {
    const ea = [p.int(1, 5), p.int(0, 3), p.int(1, 2), p.int(0, 2)];
    const eb = [p.int(1, 5), p.int(1, 3), p.int(0, 2), p.int(1, 2)];
    const g = [0, 1, 2, 3].map((i) => Math.min(ea[i], eb[i]));
    const l = [0, 1, 2, 3].map((i) => Math.max(ea[i], eb[i]));
    const val = (e: number[]) => 2 ** e[0] * 3 ** e[1] * 5 ** e[2] * 7 ** e[3];
    return {
      vars: { a: showF(ea), b: showF(eb) },
      spec: { type: 'number', value: String(val(g)), exact: true, mistakes: [{ id: 'max', answer: String(val(l)), why: bi('Это НОК: в нём каждое простое взято с большим показателем. В НОД каждое простое входит с меньшим из двух показателей.', 'This is the lcm: every prime is taken with the larger exponent. In the gcd every prime enters with the smaller of the two exponents.') }].filter((m) => m.answer !== String(val(g))) },
      sympy: { params: { ea, eb }, ref: String(val(g)) },
      difficulty: { steps: 2, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    v = lambda e: 2**e[0] * 3**e[1] * 5**e[2] * 7**e[3]
    return sp.gcd(v(p['ea']), v(p['eb'])) == sp.sympify(ref)
`,
};

/** π(N) for a small N. */
export const primeCountSmall: MathGenerator = {
  id: 'csmath.m05.prime-count-small',
  generate(p) {
    const N = p.int(30, 100);
    const c = PRIMES_100.filter((q) => q <= N).length;
    return {
      vars: { N: String(N) },
      spec: { type: 'number', value: String(c), exact: true, mistakes: [{ id: 'one', answer: String(c + 1), why: bi('Единица не простое число: у простого ровно два делителя, а у 1 один.', 'One is not prime: a prime has exactly two divisors, and 1 has one.') }] },
      sympy: { params: { N }, ref: String(c) },
      difficulty: { steps: 2, magnitude: N },
    };
  },
  python: `
def verify(p, ref):
    return sp.primepi(p['N']) == sp.sympify(ref)
`,
};

/** The largest prime whose multiples the sieve up to N still has to cross out. */
export const sieveLast: MathGenerator = {
  id: 'csmath.m05.sieve-last',
  generate(p) {
    const N = p.int(150, 1300);
    const r = Math.floor(Math.sqrt(N));
    const last = PRIMES_100.filter((q) => q <= r).pop()!;
    const next = PRIMES_100.find((q) => q > r)!;
    return {
      vars: { N: String(N) },
      spec: { type: 'number', value: String(last), exact: true, mistakes: [{ id: 'next', answer: String(next), why: bi(`${next}² = ${next * next} больше ${N}, поэтому все кратные ${next} в таблице уже вычеркнуты меньшими простыми.`, `${next}² = ${next * next} is greater than ${N}, so every multiple of ${next} in the table is already crossed out by smaller primes.`) }] },
      sympy: { params: { N }, ref: String(last) },
      difficulty: { steps: 2, magnitude: N / 150 },
    };
  },
  python: `
def verify(p, ref):
    return sp.prevprime(sp.floor(sp.sqrt(p['N'])) + 1) == sp.sympify(ref)
`,
};

/** N / ln N for N = 10^k, to a whole number. */
export const pntEstimate: MathGenerator = {
  id: 'csmath.m05.pnt-estimate',
  generate(p) {
    const k = p.int(4, 9);
    const N = 10 ** k;
    const v = N / Math.log(N);
    const lg = N / k;
    return {
      vars: { N: `10${sup(k)}`, Nru: N.toLocaleString('ru-RU').replace(/\s/g, ' ') },
      spec: { type: 'number', value: String(Math.round(v)), tol: { rel: 0.01 }, mistakes: [{ id: 'lg', answer: String(Math.round(lg)), why: bi(`Это N / lg N = 10${sup(k)} / ${k}. В оценке стоит натуральный логарифм: ln 10${sup(k)} = ${k}·ln 10 ≈ ${(k * Math.LN10).toFixed(2)}.`, `This is N / lg N = 10${sup(k)} / ${k}. The estimate uses the natural logarithm: ln 10${sup(k)} = ${k}·ln 10 ≈ ${(k * Math.LN10).toFixed(2)}.`) }] },
      sympy: { params: { k }, ref: String(Math.round(v)) },
      difficulty: { steps: 2, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    v = sp.N(10**p['k'] / sp.log(10**p['k']))
    return abs(v - sp.sympify(ref)) / v < 0.01
`,
};

/** Two gears with t₁ and t₂ teeth: how many turns of the first until the marks meet again. */
export const gears: MathGenerator = {
  id: 'csmath.m05.gears',
  generate(p) {
    const g = p.int(2, 8), s = p.int(3, 11);
    let t = p.int(3, 11);
    while (gcd(s, t) !== 1 || s === t) t = t === 11 ? 3 : t + 1;
    const t1 = g * s, t2 = g * t;
    const turns = lcm(t1, t2) / t1;
    return {
      vars: { t1: String(t1), t1n: pluralRu(t1, ['зубец', 'зубца', 'зубцов']), t2: String(t2) },
      spec: { type: 'number', value: String(turns), exact: true, mistakes: [{ id: 'teeth', answer: String(lcm(t1, t2)), why: bi(`${lcm(t1, t2)} — число зубцов, которое пройдёт через точку касания. Первое колесо при этом сделает ${lcm(t1, t2)} / ${t1} = ${turns} ${pluralRu(turns, ['оборот', 'оборота', 'оборотов'])}.`, `${lcm(t1, t2)} is the number of teeth that pass the contact point. The first gear makes ${lcm(t1, t2)} / ${t1} = ${turns} turns meanwhile.`) }] },
      sympy: { params: { t1, t2 }, ref: String(turns) },
      difficulty: { steps: 3, magnitude: t },
    };
  },
  python: `
def verify(p, ref):
    return sp.ilcm(p['t1'], p['t2']) // p['t1'] == sp.sympify(ref)
`,
};

/** Is a three-digit number prime? Its smallest prime divisor (or the number itself). */
export const smallestDivisor: MathGenerator = {
  id: 'csmath.m05.smallest-divisor',
  generate(p) {
    const q = p.one([7, 11, 13, 17, 19, 23]);
    const r = p.one([13, 17, 19, 23, 29, 31, 37, 41].filter((x) => x >= q));
    const n = q * r;
    return {
      vars: { n: String(n) },
      spec: { type: 'number', value: String(q), exact: true, mistakes: [{ id: 'prime', answer: String(n), why: bi(`${n} не простое: ${n} = ${q}·${r}. Проверять делители нужно до √${n} ≈ ${Math.sqrt(n).toFixed(1)}, а не только 2, 3 и 5.`, `${n} is not prime: ${n} = ${q}·${r}. Divisors must be tried up to √${n} ≈ ${Math.sqrt(n).toFixed(1)}, not only 2, 3 and 5.`) }] },
      sympy: { params: { n }, ref: String(q) },
      difficulty: { steps: 3, magnitude: q },
    };
  },
  python: `
def verify(p, ref):
    return min(sp.factorint(p['n'])) == sp.sympify(ref)
`,
};

/** gcd·lcm = a·b: given a, b and the gcd, the lcm. */
export const gcdTimesLcm: MathGenerator = {
  id: 'csmath.m05.gcd-times-lcm',
  generate(p) {
    const g = p.int(12, 60), s = p.int(7, 19);
    let t = p.int(7, 19);
    while (gcd(s, t) !== 1 || s === t) t = t === 19 ? 7 : t + 1;
    const a = g * s, b = g * t;
    return {
      vars: { a: String(a), b: String(b), g: String(g) },
      spec: { type: 'number', value: String(lcm(a, b)), exact: true, mistakes: [{ id: 'mult', answer: String(a * b * g), why: bi('НОД нужно не умножить, а разделить: НОД·НОК = a·b.', 'The gcd should divide, not multiply: gcd·lcm = a·b.') }] },
      sympy: { params: { a, b }, ref: String(lcm(a, b)) },
      difficulty: { steps: 2, magnitude: g / 6 },
    };
  },
  python: `
def verify(p, ref):
    return sp.ilcm(p['a'], p['b']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [divNeg, gcdPair, lcmPair, signals, euclidCount, bezoutPair, jugSmallest, linearSolve, factorExps, gcdFactored, primeCountSmall, sieveLast, pntEstimate, gears, smallestDivisor, gcdTimesLcm];
