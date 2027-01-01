// Exam generators of module 9 (csmath.exam.m09). The two critical tasks are
// a closed form for a linear recurrence of second order whose characteristic
// equation has a negative root (the lessons used positive roots only) and
// the exponent of the order of growth of a divide-and-conquer recurrence;
// the third task is a sum in closed form that mixes a constant and a
// geometric part.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import { geometric } from '../logic';

/** aₙ = c₁aₙ₋₁ + c₂aₙ₋₂ with roots r > 0 > s. */
export const recNegative: MathGenerator = {
  id: 'csmath.m09.exam.rec-negative',
  generate(p) {
    const [r, s] = p.one([[2, -1], [3, -1], [4, -1], [3, -2], [5, -1], [4, -3], [2, -3]]);
    const A = p.int(1, 3), B = p.one([-2, -1, 2, 3]);
    const c1 = r + s, c2 = -r * s;
    const a0 = A + B, a1 = A * r + B * s;
    const value = `${A}*${r}^n + ${B}*(${s})^n`.replace('+ -', '- ');
    const sgn = (c: number) => (c < 0 ? `− ${-c}` : `+ ${c}`);
    return {
      vars: { rule: `aₙ = ${c1 === 1 ? '' : c1 === -1 ? '−' : c1}aₙ₋₁ ${sgn(c2)}aₙ₋₂`, a0: String(a0), a1: String(a1) },
      spec: {
        type: 'expr', value, vars: { n: { min: 0, max: 12, int: true } },
        mistakes: [
          { id: 'roots', answer: `${r}^n + (${s})^n`, why: bi('Корни характеристического уравнения найдены верно, но коэффициенты нужно подобрать под a₀ и a₁.', 'The roots of the characteristic equation are right, but the coefficients must be fitted to a₀ and a₁.') },
          { id: 'abs', answer: `${A}*${r}^n + ${B}*${-s}^n`.replace('+ -', '- '), why: bi(`Корень ${s} отрицательный, поэтому его степени чередуют знак: (${s})ⁿ, а не ${-s}ⁿ.`, `The root ${s} is negative, so its powers alternate in sign: (${s})ⁿ, not ${-s}ⁿ.`) },
        ],
      },
      sympy: { params: { r, s, a0, a1 }, ref: value },
      difficulty: { steps: 3, magnitude: r - s },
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

/** T(n) = aT(n/b) + nᵈ with T(n) = Θ(nᵖ): the exponent p (the cases where no logarithm appears). */
export const dcExponent: MathGenerator = {
  id: 'csmath.m09.exam.dc-exponent',
  generate(p) {
    // [a, b, d, p]: p = log_b a when a > bᵈ, p = d when a < bᵈ.
    const [a, b, d, e] = p.one([[4, 2, 1, 2], [8, 2, 2, 3], [9, 3, 1, 2], [8, 2, 1, 3], [27, 3, 2, 3], [16, 4, 1, 2], [16, 2, 3, 4], [2, 2, 2, 2], [3, 2, 2, 2], [2, 4, 1, 1], [3, 3, 2, 2], [4, 2, 3, 3], [2, 3, 1, 1], [5, 4, 2, 2]]);
    const leaves = a > b ** d;
    const wrong = leaves ? d : Math.log(a) / Math.log(b);
    const f = d === 1 ? 'n' : d === 2 ? 'n²' : 'n³';
    return {
      vars: { a: String(a), b: String(b), f },
      spec: { type: 'number', value: String(e), exact: true, mistakes: Number.isInteger(wrong) && wrong !== e ? [{ id: 'case', answer: String(wrong), why: leaves ? bi(`a = ${a} > bᵈ = ${b ** d}: работа растёт к листьям, и порядок роста задают листья, а не корень.`, `a = ${a} > bᵈ = ${b ** d}: the work grows towards the leaves, and the leaves set the order of growth, not the root.`) : bi(`a = ${a} < bᵈ = ${b ** d}: работа убывает к листьям, и порядок роста задаёт корень, f(n) = ${f}.`, `a = ${a} < bᵈ = ${b ** d}: the work shrinks towards the leaves, and the root sets the order of growth, f(n) = ${f}.`) }] : [] },
      sympy: { params: { a, b, d }, ref: String(e) },
      difficulty: { steps: 2, magnitude: b + d },
    };
  },
  python: `
def verify(p, ref):
    a, b, d = p['a'], p['b'], p['d']
    e = sp.log(a, b)
    want = e if a > b**d else d
    return sp.simplify(want - sp.sympify(ref)) == 0
`,
};

/** (c + 1) + (c + q) + (c + q²) + … + (c + qⁿ). */
export const mixedSum: MathGenerator = {
  id: 'csmath.m09.exam.mixed-sum',
  generate(p) {
    const c = p.int(2, 9), q = p.one([2, 3]), n = p.int(5, 9);
    const r = c * (n + 1) + geometric(q, n);
    const term = (k: number) => `(${c} + ${q ** k})`;
    return {
      vars: { sum: `${term(0)} + ${term(1)} + ${term(2)} + … + ${term(n)}`, n: String(n) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'count', answer: String(c * n + geometric(q, n)), why: bi('Слагаемых n + 1: от q⁰ до qⁿ. Постоянная часть даёт c·(n + 1), а не c·n.', 'There are n + 1 terms: from q⁰ to qⁿ. The constant part gives c·(n + 1), not c·n.') }] },
      sympy: { params: { c, q, n }, ref: String(r) },
      difficulty: { steps: 3, magnitude: n },
    };
  },
  python: `
def verify(p, ref):
    return sum(p['c'] + p['q']**k for k in range(p['n'] + 1)) == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [recNegative, dcExponent, mixedSum];
