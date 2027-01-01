// Problem generators of module 4 (the problems book csmath.m04.problems and
// the exam). Each computes its reference in TypeScript and carries a SymPy
// check in Python: tests/mathcheck-gen.test.ts runs every generator on 1000
// seeds and tests/mathcheck-sympy.shared.ts recomputes the references.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';

const sgn = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);

/** a₀ = c, aₙ = p·aₙ₋₁ + q: the k-th term. */
export const recTerm: MathGenerator = {
  id: 'csmath.m04.rec-term',
  generate(p) {
    const c = p.int(1, 4), m = p.int(2, 3), q = p.int(1, 4), k = p.int(4, 5);
    const a = [c];
    for (let i = 1; i <= k; i++) a.push(m * a[i - 1] + q);
    return {
      vars: { def: `a₀ = ${c}, aₙ = ${m}·aₙ₋₁ ${sgn(q)}`, k: String(k) },
      spec: {
        type: 'number',
        value: String(a[k]),
        exact: true,
        mistakes: [{ id: 'one-short', answer: String(a[k - 1]), why: bi(`Число ${a[k - 1]} равно a${k === 4 ? '₃' : '₄'}: счёт начинается с a₀, поэтому до aₖ нужно k шагов, а не k − 1.`, `${a[k - 1]} is a${k === 4 ? '₃' : '₄'}: counting starts at a₀, so reaching aₖ takes k steps, not k − 1.`) }],
      },
      sympy: { params: { c, m, q, k }, ref: String(a[k]) },
      difficulty: { steps: 2, magnitude: m + k },
    };
  },
  python: `
def verify(p, ref):
    a = sp.Integer(p['c'])
    for _ in range(p['k']):
        a = p['m'] * a + p['q']
    return a == sp.sympify(ref)
`,
};

/** c₀, c₁ given, cₙ = cₙ₋₁ + m·cₙ₋₂: the sixth term. */
export const rec2Term: MathGenerator = {
  id: 'csmath.m04.rec2-term',
  generate(p) {
    const c0 = p.int(0, 2), c1 = p.int(1, 3), m = p.int(2, 3);
    const seq = (mm: number) => {
      const s = [c0, c1];
      for (let i = 2; i <= 6; i++) s.push(s[i - 1] + mm * s[i - 2]);
      return s[6];
    };
    return {
      vars: { def: `c₀ = ${c0}, c₁ = ${c1}, cₙ = cₙ₋₁ + ${m}·cₙ₋₂` },
      spec: {
        type: 'number',
        value: String(seq(m)),
        exact: true,
        mistakes: [{ id: 'no-factor', answer: String(seq(1)), why: bi(`Член cₙ₋₂ входит с множителем ${m}; без него получаются числа Фибоначчи с теми же первыми членами.`, `The term cₙ₋₂ comes with the factor ${m}; without it you get Fibonacci numbers with the same start.`) }],
      },
      sympy: { params: { c0, c1, m }, ref: String(seq(m)) },
      difficulty: { steps: 2, magnitude: m + c1 },
    };
  },
  python: `
def verify(p, ref):
    s = [sp.Integer(p['c0']), sp.Integer(p['c1'])]
    for i in range(2, 7):
        s.append(s[i - 1] + p['m'] * s[i - 2])
    return s[6] == sp.sympify(ref)
`,
};

/** The term the induction step adds: S(k+1) − S(k) for S(n) = Σ i(i + c). */
export const stepTerm: MathGenerator = {
  id: 'csmath.m04.step-term',
  generate(p) {
    const c = p.int(1, 8);
    const shown = `1·${1 + c} + 2·${2 + c} + 3·${3 + c} + … + n(n + ${c})`;
    return {
      vars: { sum: shown },
      spec: {
        type: 'expr',
        value: `(k + 1)*(k + ${c + 1})`,
        vars: { k: { min: 0, max: 30, int: true } },
        mistakes: [{ id: 'same-k', answer: `k*(k + ${c})`, why: bi(`Выражение k(k + ${c}) даёт последнее слагаемое S(k), а не новое: в S(k + 1) добавляется слагаемое с номером k + 1.`, `k(k + ${c}) is the last term of S(k), not the new one: S(k + 1) adds the term number k + 1.`) }],
      },
      sympy: { params: { c }, ref: `(k + 1)*(k + ${c + 1})` },
      difficulty: { steps: 2, magnitude: c + 2 },
    };
  },
  python: `
def verify(p, ref):
    k, i = sp.symbols('k i', integer=True)
    S = lambda n: sp.summation(i * (i + p['c']), (i, 1, n))
    return sp.simplify(S(k + 1) - S(k) - sp.sympify(ref, locals={'k': k})) == 0
`,
};

/** The least n ≥ 1 from which 2ⁿ > c·n holds. */
export const baseStart: MathGenerator = {
  id: 'csmath.m04.base-start',
  generate(p) {
    const c = p.int(2, 10);
    let n = 1;
    while (!(2 ** n > c * n)) n++;
    return {
      vars: { c: String(c) },
      spec: {
        type: 'number',
        value: String(n),
        exact: true,
        mistakes: [{ id: 'early', answer: String(n - 1), why: bi(`При n = ${n - 1}: 2^${n - 1} = ${2 ** (n - 1)}, а ${c}·${n - 1} = ${c * (n - 1)}, и неравенство ещё не выполнено.`, `At n = ${n - 1}: 2^${n - 1} = ${2 ** (n - 1)} and ${c}·${n - 1} = ${c * (n - 1)}, so the inequality does not hold yet.`) }],
      },
      sympy: { params: { c }, ref: String(n) },
      difficulty: { steps: 2, magnitude: c },
    };
  },
  python: `
def verify(p, ref):
    n0 = int(sp.sympify(ref))
    c = p['c']
    if 2**n0 <= c * n0:
        return False
    if any(2**n > c * n for n in range(1, n0)):
        return False
    return all(2**n > c * n for n in range(n0, 200))
`,
};

/** The largest amount that coins a and b cannot pay. */
export const coinGap: MathGenerator = {
  id: 'csmath.m04.coin-gap',
  generate(p) {
    const [a, b] = p.one([[3, 7], [4, 5], [3, 8], [4, 7], [5, 6], [5, 7], [3, 10], [4, 9]] as const);
    const v = a * b - a - b;
    return {
      vars: { a: String(a), b: String(b) },
      spec: {
        type: 'number',
        value: String(v),
        exact: true,
        mistakes: [{ id: 'product', answer: String(a * b), why: bi(`Сумму ${a * b} = ${b}·${a} можно набрать ${a} монетами по ${b}, поэтому она не подходит.`, `${a * b} = ${b}·${a} is paid with ${a} coins of ${b}.`) }],
      },
      sympy: { params: { a, b }, ref: String(v) },
      difficulty: { steps: 3, magnitude: a * b },
    };
  },
  python: `
def verify(p, ref):
    a, b = p['a'], p['b']
    ok = lambda n: any((n - a * i) % b == 0 for i in range(n // a + 1))
    v = int(sp.sympify(ref))
    return (not ok(v)) and all(ok(n) for n in range(v + 1, v + 1 + a * b))
`,
};

/** A tree where every internal node has k children: leaves from internal nodes. */
export const treeLeaves: MathGenerator = {
  id: 'csmath.m04.tree-leaves',
  generate(p) {
    const k = p.int(2, 4), u = p.int(10, 40);
    const v = (k - 1) * u + 1;
    return {
      vars: { k: String(k), u: String(u) },
      spec: {
        type: 'number',
        value: String(v),
        exact: true,
        mistakes: [{ id: 'k-u', answer: String(k * u), why: bi('Произведение k·u даёт число всех потомков, а среди них есть и внутренние узлы, кроме корня. Листьев в дереве (k − 1)u + 1.', 'k·u is the number of all children, and they include the internal nodes other than the root; there are (k − 1)u + 1 leaves.') }],
      },
      sympy: { params: { k, u }, ref: String(v) },
      difficulty: { steps: 2, magnitude: u },
    };
  },
  python: `
def verify(p, ref):
    leaves = 1
    for _ in range(p['u']):
        leaves += p['k'] - 1
    return leaves == sp.sympify(ref)
`,
};

/** The number of calls of a function that calls itself c times on n − 1 and stops at 0. */
export const callCount: MathGenerator = {
  id: 'csmath.m04.call-count',
  generate(p) {
    const [c, n] = p.one([[2, 4], [2, 5], [2, 6], [2, 7], [3, 3], [3, 4], [3, 5]] as const);
    const calls = (c ** (n + 1) - 1) / (c - 1);
    const body = c === 2 ? 'f(n - 1) + f(n - 1)' : 'f(n - 1) + f(n - 1) + f(n - 1)';
    return {
      vars: { code: `def f(n):\n    if n == 0:\n        return 1\n    return ${body}`, n: String(n) },
      spec: {
        type: 'number',
        value: String(calls),
        exact: true,
        mistakes: [{ id: 'leaves-only', answer: String(c ** n), why: bi(`Число ${c ** n} равно количеству вызовов с n = 0, а вызовы с большими n тоже нужно посчитать.`, `${c ** n} is the number of calls with n = 0, while the calls with larger n count too.`) }],
      },
      sympy: { params: { c, n }, ref: String(calls) },
      difficulty: { steps: 3, magnitude: n + c },
    };
  },
  python: `
def verify(p, ref):
    def calls(n):
        return 1 if n == 0 else 1 + p['c'] * calls(n - 1)
    return calls(p['n']) == sp.sympify(ref)
`,
};

/** Numbers 1..n; a move replaces a and b by a + b − 1. The last number. */
export const eraseLast: MathGenerator = {
  id: 'csmath.m04.erase-last',
  generate(p) {
    const n = p.int(10, 30);
    const v = (n * (n + 1)) / 2 - (n - 1);
    return {
      vars: { n: String(n) },
      spec: {
        type: 'number',
        value: String(v),
        exact: true,
        mistakes: [{ id: 'sum', answer: String((n * (n + 1)) / 2), why: bi(`Каждый ход уменьшает сумму на 1, а ходов будет ${n - 1}, потому что из ${n} чисел должно остаться одно.`, `Every move decreases the sum by 1, and there are ${n - 1} moves: one number is left out of ${n}.`) }],
      },
      sympy: { params: { n }, ref: String(v) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    xs = list(range(1, p['n'] + 1))
    while len(xs) > 1:
        a = xs.pop(); b = xs.pop(0)
        xs.append(a + b - 1)
    return xs[0] == sp.sympify(ref)
`,
};

/** Loop s += a·i + b: the loop invariant for s in terms of i. */
export const loopSum: MathGenerator = {
  id: 'csmath.m04.loop-sum',
  generate(p) {
    const a = p.int(1, 4), b = p.intNot(-3, 3, [0]);
    const upd = `${a === 1 ? '' : `${a} * `}i ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
    return {
      vars: { code: `i, s = 0, 0\nwhile i < n:\n    i += 1\n    s += ${upd}` },
      spec: {
        type: 'expr',
        value: `${a}*i*(i + 1)/2 + (${b})*i`,
        vars: { i: { min: 0, max: 30, int: true } },
        mistakes: [{ id: 'last-term', answer: `${a}*i + (${b})`, why: bi('Это слагаемое, которое прибавила последняя итерация, а s хранит сумму всех слагаемых с первого по i-е.', 'This is the term the last iteration added, while s holds the sum of all terms from the first to the i-th.') }],
      },
      sympy: { params: { a, b }, ref: `${a}*i*(i + 1)/2 + (${b})*i` },
      difficulty: { steps: 3, magnitude: a + Math.abs(b) },
    };
  },
  python: `
def verify(p, ref):
    i, j = sp.symbols('i j', integer=True)
    s = sp.summation(p['a'] * j + p['b'], (j, 1, i))
    return sp.simplify(s - sp.sympify(ref, locals={'i': i})) == 0
`,
};

/** while x > t: x -= d. The number of iterations. */
export const loopCount: MathGenerator = {
  id: 'csmath.m04.loop-count',
  generate(p) {
    const d = p.int(3, 7), t = p.int(0, 10);
    let gap = p.int(40, 100);
    if (gap % d === 0) gap += 1;
    const x = t + gap;
    const v = Math.ceil(gap / d);
    return {
      vars: { code: `x = ${x}\nwhile x > ${t}:\n    x -= ${d}` },
      spec: {
        type: 'number',
        value: String(v),
        exact: true,
        mistakes: [{ id: 'floor', answer: String(Math.floor(gap / d)), why: bi(`Ответ ${Math.floor(gap / d)} на единицу меньше верного: после такого числа итераций x = ${x - d * Math.floor(gap / d)}, а это значение ещё больше ${t}, поэтому цикл выполнит ещё одну итерацию.`, `The answer ${Math.floor(gap / d)} is one short: after that many iterations x = ${x - d * Math.floor(gap / d)}, which is still greater than ${t}, so the loop runs once more.`) }],
      },
      sympy: { params: { x, t, d }, ref: String(v) },
      difficulty: { steps: 2, magnitude: gap },
    };
  },
  python: `
def verify(p, ref):
    x, k = p['x'], 0
    while x > p['t']:
        x -= p['d']; k += 1
    return k == sp.sympify(ref)
`,
};

/** while n > 1: n //= 2. The number of iterations. */
export const halvings: MathGenerator = {
  id: 'csmath.m04.halvings',
  generate(p) {
    let n = p.int(100, 900);
    if ((n & (n - 1)) === 0) n += 1;
    let k = 0, m = n;
    while (m > 1) { m = Math.floor(m / 2); k++; }
    return {
      vars: { code: `n = ${n}\nk = 0\nwhile n > 1:\n    n = n // 2\n    k += 1` },
      spec: {
        type: 'number',
        value: String(k),
        exact: true,
        mistakes: [{ id: 'ceil', answer: String(k + 1), why: bi(`Это log₂ ${n}, округлённый вверх, а деление нацело отбрасывает остаток, поэтому цикл заканчивается раньше.`, `This is log₂ ${n} rounded up; whole-number division drops the remainder, and the loop ends sooner.`) }],
      },
      sympy: { params: { n }, ref: String(k) },
      difficulty: { steps: 2, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    n, k = p['n'], 0
    while n > 1:
        n //= 2; k += 1
    return k == sp.sympify(ref)
`,
};

/** T(1) = c, T(n) = T(⌊n/2⌋) + d. */
export const halfRec: MathGenerator = {
  id: 'csmath.m04.half-rec',
  generate(p) {
    const c = p.int(1, 5), d = p.int(2, 6), n = p.one([40, 50, 70, 100, 120, 200]);
    let t = 0, m = n, depth = 0;
    while (m > 1) { m = Math.floor(m / 2); depth++; }
    t = c + depth * d;
    return {
      vars: { def: `T(1) = ${c}, T(n) = T(⌊n/2⌋) + ${d}`, n: String(n) },
      spec: {
        type: 'number',
        value: String(t),
        exact: true,
        mistakes: [{ id: 'n-over-2', answer: String(c + Math.floor(n / 2) * d), why: bi('Шагов не n/2: каждый шаг делит n пополам, поэтому их столько, сколько раз n можно разделить на 2 до единицы.', 'There are not n/2 steps: each step halves n, so there are as many steps as times n can be halved down to one.') }],
      },
      sympy: { params: { c, d, n }, ref: String(t) },
      difficulty: { steps: 3, magnitude: d + c },
    };
  },
  python: `
def verify(p, ref):
    def T(n):
        return p['c'] if n == 1 else T(n // 2) + p['d']
    return T(p['n']) == sp.sympify(ref)
`,
};

/** a₁ = c, aₙ = aₙ₋₁ + d·n: the formula for aₙ. */
export const addFormula: MathGenerator = {
  id: 'csmath.m04.add-formula',
  generate(p) {
    const c = p.int(1, 6), d = p.int(1, 4);
    const ref = `${c} + ${d}*(n*(n + 1)/2 - 1)`;
    return {
      vars: { def: `a₁ = ${c}, aₙ = aₙ₋₁ + ${d === 1 ? '' : `${d}·`}n` },
      spec: {
        type: 'expr',
        value: ref,
        vars: { n: { min: 1, max: 30, int: true } },
        mistakes: [{ id: 'from-one', answer: `${c} + ${d}*n*(n + 1)/2`, why: bi('Слагаемое с n = 1 уже учтено в a₁: прибавки идут с n = 2, поэтому из суммы 1 + 2 + … + n нужно вычесть 1.', 'The term with n = 1 is already in a₁: the additions start at n = 2, so 1 must be subtracted from the sum 1 + 2 + … + n.') }],
      },
      sympy: { params: { c, d }, ref },
      difficulty: { steps: 3, magnitude: c + d },
    };
  },
  python: `
def verify(p, ref):
    n = sp.symbols('n', integer=True)
    f = sp.sympify(ref, locals={'n': n})
    a = sp.Integer(p['c'])
    if f.subs(n, 1) != a:
        return False
    for k in range(2, 25):
        a = a + p['d'] * k
        if f.subs(n, k) != a:
            return False
    return True
`,
};

/** A number changes by +a or −b, both multiples of m: its remainder mod m stays. */
export const remainderStays: MathGenerator = {
  id: 'csmath.m04.remainder-stays',
  generate(p) {
    const m = p.int(3, 7), a = m * p.int(2, 5), b = m * p.int(1, 4);
    let n0 = p.int(50, 200);
    if (n0 % m === 0) n0 += 1;
    return {
      vars: { n0: String(n0), a: String(a), b: String(b), m: String(m) },
      spec: {
        type: 'number',
        value: String(n0 % m),
        exact: true,
        mistakes: [{ id: 'zero', answer: '0', why: bi(`Ходы не меняют остаток от деления на ${m}, а у начального числа ${n0} он ненулевой.`, `The moves do not change the remainder on division by ${m}, and for the starting number ${n0} it is not zero.`) }],
      },
      sympy: { params: { n0, a, b, m }, ref: String(n0 % m) },
      difficulty: { steps: 2, magnitude: m },
    };
  },
  python: `
def verify(p, ref):
    import random
    rnd = random.Random(1)
    x = p['n0']
    for _ in range(100):
        x += p['a'] if rnd.random() < 0.5 else -p['b']
    return x % p['m'] == sp.sympify(ref)
`,
};

/** Balls: w white and k black; same colour → black back, different → white back. White left at the end. */
export const lastBall: MathGenerator = {
  id: 'csmath.m04.last-ball',
  generate(p) {
    const w = p.int(5, 30), k = p.int(5, 30);
    return {
      vars: { w: String(w), k: String(k) },
      spec: {
        type: 'number',
        value: String(w % 2),
        exact: true,
        mistakes: [{ id: 'flip', answer: String(1 - (w % 2)), why: bi(`Число белых шаров меняется только на 0 или на −2, поэтому его чётность сохраняется, а у числа ${w} она ${w % 2 ? 'нечётная' : 'чётная'}.`, `The number of white balls changes only by 0 or −2, so its parity is kept: ${w} is ${w % 2 ? 'odd' : 'even'}.`) }],
      },
      sympy: { params: { w, k }, ref: String(w % 2) },
      difficulty: { steps: 2, magnitude: w + k },
    };
  },
  python: `
def verify(p, ref):
    import random
    for seed in range(5):
        rnd = random.Random(seed)
        w, k = p['w'], p['k']
        while w + k > 1:
            bag = ['w'] * w + ['k'] * k
            x, y = rnd.sample(bag, 2)
            if x == y:
                if x == 'w':
                    w -= 2
                    k += 1
                else: k -= 1
            else:
                k -= 1
        if w != sp.sympify(ref):
            return False
    return True
`,
};

export const generators: MathGenerator[] = [recTerm, rec2Term, stepTerm, baseStart, coinGap, treeLeaves, callCount, eraseLast, loopSum, loopCount, halvings, halfRec, addFormula, remainderStays, lastBall];
