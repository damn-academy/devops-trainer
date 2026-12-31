// Generators of the module 0 exam and level check. They train the same
// skills as the problems book in formulations the lessons do not use (a
// coefficient in front of the power, a shifted exponent, a logarithm under
// a root, the logarithm of a power with a power base), so exam tasks do not
// repeat lesson tasks. Checked like every generator: 1000 seeds, SymPy.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
function frac(p: number, q: number): string {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(p, q) || 1;
  return q / g === 1 ? String(p / g) : `${p / g}/${q / g}`;
}
const sgn = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);
const isPowerOf = (m: number, b: number) => {
  let v = 1;
  while (v < m) v *= b;
  return v === m;
};

/** a·bˣ = c: divide, then take the logarithm. */
export const expCoef: MathGenerator = {
  id: 'csmath.m00.x.exp-coef',
  generate(p) {
    for (;;) {
      const a = p.int(2, 6);
      const b = p.int(2, 5);
      const m = p.int(10, 90);
      if (isPowerOf(m, b)) continue;
      const c = a * m;
      return {
        vars: { eq: `$${a} \\cdot ${b}^x = ${c}$` },
        spec: {
          type: 'number',
          value: `log(${m})/log(${b})`,
          tol: { abs: 0.01 },
          mistakes: [{ id: 'no-divide', answer: `log(${c})/log(${b})`, why: bi(`Сначала нужно разделить на ${a}: логарифм берут от ${b}ˣ = ${m}, а не от ${c}.`, `First divide by ${a}: take the logarithm of ${b}ˣ = ${m}, not of ${c}.`) }],
        },
        sympy: { params: { a, b, c }, ref: `log(${m})/log(${b})` },
        difficulty: { steps: 3, magnitude: m / 9 },
      };
    }
  },
  python: `
def verify(p, ref):
    x = sp.sympify(ref)
    return abs(float(p['a'] * sp.Integer(p['b'])**x) - p['c']) < 1e-6
`,
};

/** b^(x + k) = c: take the logarithm, then subtract k. */
export const expShift: MathGenerator = {
  id: 'csmath.m00.x.exp-shift',
  generate(p) {
    for (;;) {
      const b = p.int(2, 5);
      const k = p.intNot(-4, 4, [0]);
      const c = p.int(10, 90);
      if (isPowerOf(c, b)) continue;
      return {
        vars: { eq: `$${b}^{x ${sgn(k)}} = ${c}$` },
        spec: {
          type: 'number',
          value: `log(${c})/log(${b}) ${k > 0 ? '-' : '+'} ${Math.abs(k)}`,
          tol: { abs: 0.01 },
          mistakes: [{ id: 'no-shift', answer: `log(${c})/log(${b})`, why: bi(`Логарифм даёт показатель x ${sgn(k)}; осталось найти сам x.`, `The logarithm gives the exponent x ${sgn(k)}; x itself remains to be found.`) }],
        },
        sympy: { params: { b, k, c }, ref: `log(${c})/log(${b}) - (${k})` },
        difficulty: { steps: 3, magnitude: c / 9 },
      };
    }
  },
  python: `
def verify(p, ref):
    x = sp.sympify(ref)
    return abs(float(sp.Integer(p['b'])**(x + p['k'])) - p['c']) < 1e-6
`,
};

/** ∑_{i=1}^{n} (i² − c). */
export const sumSquaresShift: MathGenerator = {
  id: 'csmath.m00.x.sum-squares-shift',
  generate(p) {
    const n = p.int(4, 6);
    const c = p.int(1, 6);
    let s = 0;
    for (let i = 1; i <= n; i++) s += i * i - c;
    return {
      vars: { sum: `$\\sum_{i=1}^{${n}} \\left(i^2 - ${c}\\right)$` },
      spec: {
        type: 'number',
        value: String(s),
        exact: true,
        mistakes: [{ id: 'c-once', answer: String(s + c * (n - 1)), why: bi(`Число ${c} вычитается при каждом i, то есть ${n} раз.`, `The number ${c} is subtracted for each i, that is ${n} times.`) }],
      },
      sympy: { params: { n, c }, ref: String(s) },
      difficulty: { steps: 3, magnitude: n * n },
    };
  },
  python: `
def verify(p, ref):
    i = sp.Symbol('i')
    return sp.summation(i**2 - p['c'], (i, 1, p['n'])) == sp.sympify(ref)
`,
};

/** ∑_{i=1}^{n} (−1)ⁱ·a·i: the sign alternates. */
export const sumAlternating: MathGenerator = {
  id: 'csmath.m00.x.sum-alternating',
  generate(p) {
    const n = p.int(5, 8);
    const a = p.int(2, 5);
    let s = 0;
    for (let i = 1; i <= n; i++) s += (-1) ** i * a * i;
    return {
      vars: { sum: `$\\sum_{i=1}^{${n}} (-1)^i \\cdot ${a}i$` },
      spec: {
        type: 'number',
        value: String(s),
        exact: true,
        mistakes: [{ id: 'no-sign', answer: String((a * n * (n + 1)) / 2), why: bi('Множитель (−1)ⁱ делает слагаемые с нечётным i отрицательными.', 'The factor (−1)ⁱ makes the terms with odd i negative.') }],
      },
      sympy: { params: { n, a }, ref: String(s) },
      difficulty: { steps: 3, magnitude: a * n },
    };
  },
  python: `
def verify(p, ref):
    i = sp.Symbol('i')
    return sp.summation((-1)**i * p['a'] * i, (i, 1, p['n'])) == sp.sympify(ref)
`,
};

/** The domain of ln(a x + b): an open interval. */
export const domainLn: MathGenerator = {
  id: 'csmath.m00.x.domain-ln',
  generate(p) {
    const a = p.intNot(-4, 4, [0]);
    const b = p.intNot(-12, 12, [0]);
    const end = frac(-b, a);
    const value = a > 0 ? `(${end}, inf)` : `(-inf, ${end})`;
    const closed = a > 0 ? `[${end}, inf)` : `(-inf, ${end}]`;
    return {
      vars: { f: `$f(x) = \\ln(${a === 1 ? '' : a === -1 ? '-' : a}x ${sgn(b)})$` },
      spec: {
        type: 'interval',
        value,
        mistakes: [{ id: 'closed', answer: closed, why: bi('Логарифм нуля не определён: под логарифмом должно стоять строго положительное число, поэтому конец не входит.', 'The logarithm of zero is undefined: the number under the logarithm must be strictly positive, so the end is not included.') }],
      },
      sympy: { params: { a, b }, ref: value },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(a), Math.abs(b)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x', real=True)
    sol = sp.solveset(p['a']*x + p['b'] > 0, x, sp.S.Reals)
    s = ref.strip()
    lo, hi = [t.strip() for t in s[1:-1].split(',')]
    conv = lambda t: sp.oo if t == 'inf' else (-sp.oo if t == '-inf' else sp.sympify(t))
    return sp.Interval(conv(lo), conv(hi), s[0] == '(', s[-1] == ')') == sol
`,
  spread: 12,
};

/** The domain of 1/√(x − c): the root needs x ≥ c and the denominator x ≠ c. */
export const domainRootFrac: MathGenerator = {
  id: 'csmath.m00.x.domain-root-frac',
  generate(p) {
    const c = p.intNot(-9, 9, [0]);
    return {
      vars: { f: `$f(x) = \\dfrac{1}{\\sqrt{x ${sgn(-c)}}}$` },
      spec: {
        type: 'interval',
        value: `(${c}, inf)`,
        mistakes: [{ id: 'closed', answer: `[${c}, inf)`, why: bi(`При x = ${c} корень равен нулю, а на ноль делить нельзя.`, `At x = ${c} the root is zero, and you cannot divide by zero.`) }],
      },
      sympy: { params: { c }, ref: `(${c}, inf)` },
      difficulty: { steps: 2, magnitude: Math.abs(c) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x', real=True)
    dom = sp.calculus.util.continuous_domain(1/sp.sqrt(x - p['c']), x, sp.S.Reals)
    return dom == sp.Interval.open(p['c'], sp.oo) and ref.replace(' ', '') == '(%d,inf)' % p['c']
`,
};

/** log_{k^p}(k^q) = q/p. */
export const logPowerBase: MathGenerator = {
  id: 'csmath.m00.x.log-power-base',
  generate(p) {
    const k = p.one([2, 3]);
    const [pp, q] = p.one([[2, 3], [2, 5], [3, 2], [3, 4], [2, 1], [3, 1], [2, -3], [3, -2]] as const);
    const base = k ** pp;
    const arg = q > 0 ? String(k ** q) : `\\frac{1}{${k ** -q}}`;
    const v = frac(q, pp);
    return {
      vars: { expr: `$\\log_{${base}} ${arg}$` },
      spec: {
        type: 'number',
        value: v,
        mistakes: [{ id: 'flip', answer: frac(pp, q), why: bi(`Нужен показатель, в который возводят ${base}: ${base} = ${k}^${pp}, поэтому ответ q/p, а не p/q.`, `You need the exponent to which ${base} is raised: ${base} = ${k}^${pp}, so the answer is q/p, not p/q.`) }],
      },
      sympy: { params: { base, k, q }, ref: v },
      difficulty: { steps: 2, magnitude: base },
    };
  },
  python: `
def verify(p, ref):
    return sp.simplify(sp.log(sp.Integer(p['k'])**p['q'], p['base']) - sp.sympify(ref)) == 0
`,
};

/** 2^a · 4^b / 8^c as a number: bring everything to base 2. */
export const powersOfTwo: MathGenerator = {
  id: 'csmath.m00.x.powers-of-two',
  generate(p) {
    for (;;) {
      const a = p.int(1, 6);
      const b = p.int(1, 4);
      const c = p.int(1, 3);
      const e = a + 2 * b - 3 * c;
      if (e < -3 || e > 6 || e === a + b - c) continue;
      const v = e >= 0 ? String(2 ** e) : `1/${2 ** -e}`;
      const naive = a + b - c;
      return {
        vars: { expr: `$\\dfrac{2^{${a}} \\cdot 4^{${b}}}{8^{${c}}}$` },
        spec: {
          type: 'number',
          value: v,
          exact: true,
          mistakes: [{ id: 'bases', answer: naive >= 0 ? String(2 ** naive) : `1/${2 ** -naive}`, why: bi('Показатели складывают только у степеней с одним основанием: сначала запишите 4 = 2² и 8 = 2³.', 'Exponents add only for powers with one base: first 4 = 2² and 8 = 2³.') }],
        },
        sympy: { params: { a, b, c }, ref: v },
        difficulty: { steps: 3, magnitude: Math.max(a, b, c) * 2 },
      };
    }
  },
  python: `
def verify(p, ref):
    return sp.Integer(2)**p['a'] * sp.Integer(4)**p['b'] / sp.Integer(8)**p['c'] == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [expCoef, expShift, sumSquaresShift, sumAlternating, domainLn, domainRootFrac, logPowerBase, powersOfTwo];
