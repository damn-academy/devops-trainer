// Problem generators of module 9 (lesson tasks and the problems book
// csmath.m09.problems). Each computes its reference in TypeScript and carries
// a SymPy check in Python: tests/mathcheck-gen.test.ts runs every generator on
// 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes the references.
// Every generator stays inside its own lesson: a variant never needs a
// concept of a later lesson.

import { bi, pluralRu, type Bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { MathSpec } from '../../../../engine/mathcheck/spec';
import { change, fib, gauss, geometric, linear2, mergeWorst } from '../logic';

/** A number as superscript digits, as the lessons write powers: 2¹⁰. */
const sup = (n: number): string => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');

type Mistake = { id: string; answer: string; why: Bi };

/** A number answer with the mistakes that differ from the right answer. */
function num(value: number | bigint, mistakes: Mistake[]): MathSpec {
  const v = String(value);
  return { type: 'number', value: v, exact: true, mistakes: mistakes.filter((m) => m.answer !== v) };
}

// ── sums ──

/** 1 + 2 + … + n. */
export const gaussSum: MathGenerator = {
  id: 'csmath.m09.gauss-sum',
  generate(p) {
    const n = p.int(20, 199);
    return {
      vars: { n: String(n) },
      spec: num(gauss(n), [
        { id: 'half', answer: String((n * n) / 2), why: bi('n²/2 — только половина квадрата. Лестница занимает половину прямоугольника n × (n + 1), а не квадрата n × n: ответ n(n + 1)/2.', 'n²/2 is only half a square. The staircase takes half of an n × (n + 1) rectangle, not of an n × n square: the answer is n(n + 1)/2.') },
        { id: 'minus', answer: String((n * (n - 1)) / 2), why: bi('n(n − 1)/2 — сумма до n − 1. Последнее слагаемое n тоже входит в сумму.', 'n(n − 1)/2 is the sum up to n − 1. The last term n belongs to the sum too.') },
      ]),
      sympy: { params: { n }, ref: String(gauss(n)) },
      difficulty: { steps: 1, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    i = sp.symbols('i', integer=True)
    return sp.summation(i, (i, 1, p['n'])) == sp.sympify(ref)
`,
};

/** a + (a + d) + … with k terms. */
export const arithSum: MathGenerator = {
  id: 'csmath.m09.arith-sum',
  generate(p) {
    const a = p.int(2, 9), d = p.int(2, 7), k = p.int(20, 60);
    const last = a + (k - 1) * d;
    const r = (k * (a + last)) / 2;
    return {
      vars: { a: String(a), b: String(a + d), c: String(a + 2 * d), last: String(last) },
      spec: num(r, [
        { id: 'count', answer: String(((k - 1) * (a + last)) / 2), why: bi('Слагаемых на одно больше, чем шагов от первого до последнего: (последнее − первое)/шаг + 1.', 'There is one more term than steps from the first to the last: (last − first)/step + 1.') },
      ]),
      sympy: { params: { a, d, k }, ref: String(r) },
      difficulty: { steps: 2, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    return sum(p['a'] + i * p['d'] for i in range(p['k'])) == sp.sympify(ref)
`,
};

/** 1 + q + q² + … + qⁿ. */
export const geomSum: MathGenerator = {
  id: 'csmath.m09.geom-sum',
  generate(p) {
    const q = p.one([2, 3, 4, 5]), n = p.int(5, 9);
    const r = geometric(q, n);
    return {
      vars: { q: String(q), last: `${q}${sup(n)}`, n: String(n) },
      spec: num(r, [
        { id: 'next', answer: String(q ** (n + 1)), why: bi(`${q}${sup(n + 1)} — это (q − 1)·S + 1, а не S. Формула: S = (q${sup(n + 1)} − 1)/(q − 1).`, `${q}${sup(n + 1)} is (q − 1)·S + 1, not S. The formula: S = (q${sup(n + 1)} − 1)/(q − 1).`) },
        { id: 'noone', answer: String(r - 1), why: bi('Сумма начинается с 1 = q⁰, её тоже нужно учесть.', 'The sum starts with 1 = q⁰, and it must be counted too.') },
      ]),
      sympy: { params: { q, n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    i = sp.symbols('i', integer=True)
    return sp.summation(p['q']**i, (i, 0, p['n'])) == sp.sympify(ref)
`,
};

/** c + c·q + … + c·qⁿ: a geometric sum with a factor. */
export const geomScaled: MathGenerator = {
  id: 'csmath.m09.geom-scaled',
  generate(p) {
    const c = p.int(2, 9), q = p.one([2, 3]), n = p.int(5, 9);
    const r = c * geometric(q, n);
    return {
      vars: { c: String(c), cq: String(c * q), cq2: String(c * q * q), last: String(c * q ** n) },
      spec: num(r, [{ id: 'nofactor', answer: String(geometric(q, n)), why: bi('Каждое слагаемое содержит множитель c: вынесите его, и сумма станет c·(1 + q + … + qⁿ).', 'Every term has the factor c: take it out, and the sum becomes c·(1 + q + … + qⁿ).') }]),
      sympy: { params: { c, q, n }, ref: String(r) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sum(p['c'] * p['q']**i for i in range(p['n'] + 1)) == sp.sympify(ref)
`,
};

/** 1 + 3 + 5 + … + (2n − 1). */
export const oddSum: MathGenerator = {
  id: 'csmath.m09.odd-sum',
  generate(p) {
    const n = p.int(15, 99);
    return {
      vars: { last: String(2 * n - 1) },
      spec: num(n * n, [{ id: 'gauss', answer: String(gauss(2 * n - 1)), why: bi('Это сумма всех чисел до последнего, а нужны только нечётные. Нечётных слагаемых n, и сумма равна n².', 'This is the sum of all numbers up to the last one, but only the odd ones are needed. There are n odd terms, and the sum is n².') }]),
      sympy: { params: { n }, ref: String(n * n) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sum(2 * i - 1 for i in range(1, p['n'] + 1)) == sp.sympify(ref)
`,
};

// ── O, Ω and Θ ──

/** An algorithm of n² steps takes T seconds on some input; how long on an input m times larger? */
export const scaleQuadratic: MathGenerator = {
  id: 'csmath.m09.scale-quadratic',
  generate(p) {
    const T = p.int(2, 9), m = p.int(3, 12), deg = p.one([2, 3]);
    const r = T * m ** deg;
    return {
      vars: { T: String(T), m: String(m), mRu: `${m} ${pluralRu(m, ['раз', 'раза', 'раз'])}`, f: deg === 2 ? 'n²' : 'n³' },
      spec: num(r, [{ id: 'linear', answer: String(T * m), why: bi(`Время растёт как ${deg === 2 ? 'n²' : 'n³'}: если n умножилось на ${m}, число шагов умножилось на ${m}${sup(deg)}.`, `The time grows like ${deg === 2 ? 'n²' : 'n³'}: if n grew ${m} times, the steps grew ${m}${sup(deg)} times.`) }]),
      sympy: { params: { T, m, deg }, ref: String(r) },
      difficulty: { steps: 1, magnitude: m },
    };
  },
  python: `
def verify(p, ref):
    n = sp.symbols('n', positive=True)
    f = n**p['deg']
    return sp.simplify(p['T'] * f.subs(n, p['m'] * n) / f) == sp.sympify(ref)
`,
};

/** The least n from which n² > c·n + d. */
export const crossover: MathGenerator = {
  id: 'csmath.m09.crossover',
  generate(p) {
    const c = p.int(10, 60), d = p.int(10, 90) * 10;
    let n = 1;
    while (n * n <= c * n + d) n++;
    return {
      vars: { c: String(c), d: String(d) },
      spec: num(n, [{ id: 'c', answer: String(c), why: bi(`При n = ${c} квадрат только догоняет c·n, а слагаемое ${d} ещё не перекрыто. Проверяйте неравенство n² > ${c}n + ${d} подстановкой.`, `At n = ${c} the square only catches up with c·n, and the term ${d} is not covered yet. Check the inequality n² > ${c}n + ${d} by substitution.`) }]),
      sympy: { params: { c, d }, ref: String(n) },
      difficulty: { steps: 2, magnitude: c },
    };
  },
  python: `
def verify(p, ref):
    n0 = int(sp.sympify(ref))
    f = lambda n: n * n > p['c'] * n + p['d']
    return f(n0) and not f(n0 - 1) and all(f(n) for n in range(n0, n0 + 200))
`,
};

/** The least threshold n₀ for 3n² + c·n ≤ 4n² (a constant 4 in the definition of O). */
export const threshold: MathGenerator = {
  id: 'csmath.m09.threshold',
  generate(p) {
    const a = p.int(2, 6), c = p.int(10, 80);
    // a·n² + c·n ≤ (a + 1)·n² ⇔ c·n ≤ n² ⇔ n ≥ c.
    return {
      vars: { a: String(a), c: String(c), C: String(a + 1) },
      spec: num(c, [{ id: 'one', answer: '1', why: bi(`При n = 1 левая часть равна ${a + c}, а правая ${a + 1}: неравенство неверно. Оно равносильно ${c}n ≤ n², то есть n ≥ ${c}.`, `At n = 1 the left side is ${a + c} and the right side ${a + 1}: the inequality fails. It is equivalent to ${c}n ≤ n², that is n ≥ ${c}.`) }]),
      sympy: { params: { a, c }, ref: String(c) },
      difficulty: { steps: 2, magnitude: c },
    };
  },
  python: `
def verify(p, ref):
    n0 = int(sp.sympify(ref))
    ok = lambda n: p['a'] * n * n + p['c'] * n <= (p['a'] + 1) * n * n
    return ok(n0) and not ok(n0 - 1) and all(ok(n) for n in range(n0, n0 + 200))
`,
};

// ── recurrences ──

/** The k-th term of aₙ = c₁aₙ₋₁ + c₂aₙ₋₂. */
export const linearTerm: MathGenerator = {
  id: 'csmath.m09.linear-term',
  generate(p) {
    const c1 = p.int(1, 3), c2 = p.int(1, 3), a0 = p.int(0, 3), a1 = p.int(1, 4), k = 6;
    const seq = linear2(c1, c2, a0, a1, k + 1);
    return {
      vars: { c1: String(c1), c2: String(c2), a0: String(a0), a1: String(a1) },
      spec: num(seq[k], [{ id: 'early', answer: String(seq[k - 1]), why: bi('Это a₅. Нумерация начинается с a₀, поэтому до a₆ нужно сделать на шаг больше.', 'This is a₅. The numbering starts at a₀, so one more step is needed to reach a₆.') }]),
      sympy: { params: { c1, c2, a0, a1 }, ref: String(seq[k]) },
      difficulty: { steps: 5, magnitude: c1 + c2 },
    };
  },
  python: `
def verify(p, ref):
    n = sp.symbols('n', integer=True)
    a = sp.Function('a')
    sol = sp.rsolve(a(n) - p['c1'] * a(n - 1) - p['c2'] * a(n - 2), a(n), {a(0): p['a0'], a(1): p['a1']})
    return sp.simplify(sol.subs(n, 6) - sp.sympify(ref)) == 0
`,
};

/** A closed form for aₙ = (r + s)aₙ₋₁ − rs·aₙ₋₂ with integer roots r ≠ s. */
export const closedForm: MathGenerator = {
  id: 'csmath.m09.closed-form',
  generate(p) {
    const [r, s] = p.one([[2, 3], [1, 2], [1, 3], [2, 4], [2, 5], [3, 4], [1, 4]]);
    const A = p.int(1, 3), B = p.one([-2, -1, 2]);
    const a0 = A + B, a1 = A * r + B * s;
    const term = (c: number, x: number) => (x === 1 ? `${c}` : `${c}*${x}**n`);
    const value = `${term(A, r)} + ${term(B, s)}`.replace('+ -', '- ');
    return {
      vars: { c1: String(r + s), c2: String(r * s), a0: String(a0), a1: String(a1) },
      spec: {
        type: 'expr', value, vars: { n: { min: 0, max: 12, int: true } },
        mistakes: [{ id: 'roots', answer: `${r}**n + ${s}**n`, why: bi(`Корни характеристического уравнения ${r} и ${s} верные, но коэффициенты нужно найти из a₀ = ${a0} и a₁ = ${a1}.`, `The roots of the characteristic equation, ${r} and ${s}, are right, but the coefficients must be found from a₀ = ${a0} and a₁ = ${a1}.`) }],
      },
      sympy: { params: { r, s, a0, a1 }, ref: value },
      difficulty: { steps: 3, magnitude: r + s },
    };
  },
  python: `
def verify(p, ref):
    n = sp.symbols('n', integer=True, nonnegative=True)
    a = sp.Function('a')
    sol = sp.rsolve(a(n) - (p['r'] + p['s']) * a(n - 1) + p['r'] * p['s'] * a(n - 2), a(n), {a(0): p['a0'], a(1): p['a1']})
    return all(sp.simplify(sol.subs(n, k) - sp.sympify(ref).subs(sp.Symbol('n'), k)) == 0 for k in range(10))
`,
};

/** Tilings of a path of length n with tiles of length 1 and 3. */
export const tiles13: MathGenerator = {
  id: 'csmath.m09.tiles13',
  generate(p) {
    const n = p.int(8, 14);
    const t = [1, 1, 1];
    for (let i = 3; i <= n; i++) t.push(t[i - 1] + t[i - 3]);
    return {
      vars: { n: String(n) },
      spec: num(t[n], [{ id: 'fib', answer: String(fib(n + 1)), why: bi('Это число замощений плитками 1 и 2. Здесь после плитки 3 остаётся дорожка длины n − 3, поэтому f(n) = f(n − 1) + f(n − 3).', 'This is the number of tilings with tiles 1 and 2. Here a tile of 3 leaves a path of length n − 3, so f(n) = f(n − 1) + f(n − 3).') }]),
      sympy: { params: { n }, ref: String(t[n]) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    from functools import lru_cache
    @lru_cache(None)
    def f(m):
        return 1 if m == 0 else (0 if m < 0 else f(m - 1) + f(m - 3))
    return f(p['n']) == sp.sympify(ref)
`,
};

/** Strings of zeros and ones of length n without two ones in a row. */
export const noTwoOnes: MathGenerator = {
  id: 'csmath.m09.no-two-ones',
  generate(p) {
    const n = p.int(6, 15);
    return {
      vars: { n: String(n) },
      spec: num(fib(n + 2), [{ id: 'all', answer: String(2 ** n), why: bi('2ⁿ — все строки длины n. Строка без двух единиц подряд начинается с 0 и остатка длины n − 1 или с 10 и остатка длины n − 2.', '2ⁿ is all strings of length n. A string without two ones in a row begins with 0 and a rest of length n − 1, or with 10 and a rest of length n − 2.') }]),
      sympy: { params: { n }, ref: String(fib(n + 2)) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    from itertools import product
    return sum(1 for w in product('01', repeat=p['n']) if '11' not in ''.join(w)) == sp.sympify(ref)
`,
};

// ── divide and conquer ──

/** T(n) = a·T(n/2) + n with T(1) = 1, at n = 2ᵏ. */
export const dcExact: MathGenerator = {
  id: 'csmath.m09.dc-exact',
  generate(p) {
    const a = p.int(1, 4), k = p.int(3, 6);
    const T = (m: number): number => (m === 1 ? 1 : a * T(m / 2) + m);
    const n = 2 ** k;
    return {
      vars: { a: String(a), n: String(n) },
      spec: num(T(n), [{ id: 'nlogn', answer: String(n * k), why: bi('n·log₂ n — только асимптотика для a = 2. Посчитайте значение по рекуррентности: T(2) = a·T(1) + 2, T(4) = a·T(2) + 4 и так далее.', 'n·log₂ n is only the asymptotics for a = 2. Compute the value from the recurrence: T(2) = a·T(1) + 2, T(4) = a·T(2) + 4 and so on.') }]),
      sympy: { params: { a, n }, ref: String(T(n)) },
      difficulty: { steps: 4, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    def T(m):
        return 1 if m == 1 else p['a'] * T(m // 2) + m
    return T(p['n']) == sp.sympify(ref)
`,
};

/** The leaves of the recursion tree of T(n) = a·T(n/b) + f(n) at n = bᵏ. */
export const leaves: MathGenerator = {
  id: 'csmath.m09.leaves',
  generate(p) {
    const a = p.int(2, 7), b = p.one([2, 3]), k = p.int(3, 5);
    return {
      vars: { a: String(a), b: String(b), n: `${b}${sup(k)}`, k: String(k) },
      spec: num(a ** k, [{ id: 'n', answer: String(b ** k), why: bi('n — число элементов, а не листьев. На каждом уровне вызовов в a раз больше, чем на предыдущем, а уровней до листьев k, поэтому листьев aᵏ.', 'n is the number of items, not of leaves. Each level has a times the calls of the one before, and there are k levels down to the leaves, so there are aᵏ leaves.') }]),
      sympy: { params: { a, b, k }, ref: String(a ** k) },
      difficulty: { steps: 2, magnitude: a },
    };
  },
  python: `
def verify(p, ref):
    n = p['b']**p['k']
    return sp.simplify(n**(sp.log(p['a']) / sp.log(p['b'])) - sp.sympify(ref)) == 0
`,
};

/** Calls of binary search on n = 2ᵏ items: T(n) = T(n/2) + 1, T(1) = 1. */
export const binSearch: MathGenerator = {
  id: 'csmath.m09.bin-search',
  generate(p) {
    const k = p.int(10, 40);
    return {
      vars: { n: `2${sup(k)}` },
      spec: num(k + 1, [{ id: 'k', answer: String(k), why: bi('Делений пополам k, но вызов на одном элементе тоже считается: T(1) = 1. Всего вызовов k + 1.', 'There are k halvings, but the call on one item counts too: T(1) = 1. There are k + 1 calls in all.') }]),
      sympy: { params: { k }, ref: String(k + 1) },
      difficulty: { steps: 2, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    def T(m):
        return 1 if m == 1 else T(m // 2) + 1
    return T(2**p['k']) == sp.sympify(ref)
`,
};

/** The worst case of merge sort: W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, W(1) = 0. */
export const mergeWorstGen: MathGenerator = {
  id: 'csmath.m09.merge-worst',
  generate(p) {
    const n = p.int(5, 40);
    return {
      vars: { n: String(n) },
      spec: num(mergeWorst(n), [{ id: 'nlog', answer: String(Math.round(n * Math.log2(n))), why: bi('n·log₂ n — оценка роста, а не точное число. Посчитайте по рекуррентности, начиная с маленьких n: W(2) = 1, W(3) = 3, W(4) = 5.', 'n·log₂ n estimates the growth; it is not the exact number. Compute from the recurrence starting with small n: W(2) = 1, W(3) = 3, W(4) = 5.') }]),
      sympy: { params: { n }, ref: String(mergeWorst(n)) },
      difficulty: { steps: 4, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    def W(m):
        return 0 if m <= 1 else W(m // 2) + W(m - m // 2) + m - 1
    return W(p['n']) == sp.sympify(ref)
`,
};

// ── generating functions ──

/** Ways to pay S with coins of the given values. */
export const coins: MathGenerator = {
  id: 'csmath.m09.coins',
  generate(p) {
    const set = p.one([[1, 2, 5], [1, 3, 5], [1, 2, 3], [1, 5, 10], [2, 3, 5]]);
    const S = p.int(10, 30);
    const r = change(S, set);
    return {
      vars: { S: String(S), coins: set.join(', ') },
      spec: num(r, [{ id: 'ordered', answer: String(orderedChange(S, set)), why: bi('Так посчитаны последовательности монет, где важен порядок. Здесь набор 1 + 2 и 2 + 1 один и тот же: считайте, сколько монет каждого достоинства.', 'This counts sequences of coins where order matters. Here 1 + 2 and 2 + 1 are the same: count how many coins of each value there are.') }]),
      sympy: { params: { S, set }, ref: String(r) },
      difficulty: { steps: 3, magnitude: S },
    };
  },
  python: `
def verify(p, ref):
    x = sp.symbols('x')
    f = 1
    for c in p['set']:
        f *= sum(x**(c * j) for j in range(p['S'] // c + 1))
    return sp.Poly(sp.expand(f), x).coeff_monomial(x**p['S']) == sp.sympify(ref)
`,
};

function orderedChange(S: number, set: number[]): number {
  const w = Array(S + 1).fill(0);
  w[0] = 1;
  for (let s = 1; s <= S; s++) for (const c of set) if (s >= c) w[s] += w[s - c];
  return w[S];
}

/** The coefficient of xᵏ in 1/((1 − ax)(1 − bx)). */
export const twoGeom: MathGenerator = {
  id: 'csmath.m09.two-geom',
  generate(p) {
    const [a, b] = p.one([[1, 2], [1, 3], [2, 3], [1, 4], [2, 5]]);
    const k = p.int(4, 8);
    let r = 0;
    for (let i = 0; i <= k; i++) r += a ** i * b ** (k - i);
    return {
      vars: { a: a === 1 ? '' : String(a), b: String(b), k: String(k), kUp: sup(k) },
      spec: num(r, [{ id: 'prod', answer: String(a ** k * b ** k), why: bi('Коэффициенты рядов не перемножаются почленно. xᵏ собирается из xⁱ первого ряда и xᵏ⁻ⁱ второго для всех i от 0 до k, и эти произведения складываются.', 'The coefficients of the series do not multiply term by term. xᵏ is made of xⁱ from the first series and xᵏ⁻ⁱ from the second for every i from 0 to k, and these products add up.') }]),
      sympy: { params: { a, b, k }, ref: String(r) },
      difficulty: { steps: 3, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    x = sp.symbols('x')
    s = sp.series(1 / ((1 - p['a'] * x) * (1 - p['b'] * x)), x, 0, p['k'] + 1).removeO()
    return s.coeff(x, p['k']) == sp.sympify(ref)
`,
};

/** The coefficient of xᵏ in 1/(1 − x − x²). */
export const fibCoef: MathGenerator = {
  id: 'csmath.m09.fib-coef',
  generate(p) {
    const k = p.int(8, 20);
    return {
      vars: { k: String(k), kUp: sup(k) },
      spec: num(fib(k + 1), [{ id: 'fk', answer: String(fib(k)), why: bi('Ряд 1/(1 − x − x²) начинается с 1 + x + 2x² + 3x³: коэффициент при xᵏ равен Fₖ₊₁, а не Fₖ.', 'The series 1/(1 − x − x²) begins 1 + x + 2x² + 3x³: the coefficient of xᵏ is Fₖ₊₁, not Fₖ.') }]),
      sympy: { params: { k }, ref: String(fib(k + 1)) },
      difficulty: { steps: 2, magnitude: k },
    };
  },
  python: `
def verify(p, ref):
    x = sp.symbols('x')
    s = sp.series(1 / (1 - x - x**2), x, 0, p['k'] + 1).removeO()
    return s.coeff(x, p['k']) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [gaussSum, arithSum, geomSum, geomScaled, oddSum, scaleQuadratic, crossover, threshold, linearTerm, closedForm, tiles13, noTwoOnes, dcExact, leaves, binSearch, mergeWorstGen, coins, twoGeom, fibCoef];
