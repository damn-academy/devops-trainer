// Generators of the module 4 exam. They differ from the problems book: the
// added term depends on n, or three terms enter the rule.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';

/** a₀ = c, aₙ = m·aₙ₋₁ + n: the fifth term. */
export const termWithIndex: MathGenerator = {
  id: 'csmath.m04.exam-term-index',
  generate(p) {
    const c = p.int(1, 4), m = p.int(2, 3);
    const a = [c];
    for (let n = 1; n <= 5; n++) a.push(m * a[n - 1] + n);
    const noIndex = [c];
    for (let n = 1; n <= 5; n++) noIndex.push(m * noIndex[n - 1] + 1);
    return {
      vars: { def: `a₀ = ${c}, aₙ = ${m}·aₙ₋₁ + n` },
      spec: {
        type: 'number',
        value: String(a[5]),
        exact: true,
        mistakes: [{ id: 'const', answer: String(noIndex[5]), why: bi('Прибавка равна номеру n и растёт с каждым шагом: 1, 2, 3, 4, 5, а не всё время 1.', 'The addition equals the index n and grows with every step: 1, 2, 3, 4, 5, not 1 every time.') }],
      },
      sympy: { params: { c, m }, ref: String(a[5]) },
      difficulty: { steps: 3, magnitude: c + m },
    };
  },
  python: `
def verify(p, ref):
    a = sp.Integer(p['c'])
    for n in range(1, 6):
        a = p['m'] * a + n
    return a == sp.sympify(ref)
`,
};

/** t₀ = t₁ = 1, t₂ = c, tₙ = tₙ₋₁ + tₙ₋₂ + tₙ₋₃: the seventh term. */
export const termOfThree: MathGenerator = {
  id: 'csmath.m04.exam-term-three',
  generate(p) {
    const c = p.int(1, 6), k = p.int(6, 7);
    const t = [1, 1, c];
    for (let n = 3; n <= k; n++) t.push(t[n - 1] + t[n - 2] + t[n - 3]);
    return {
      vars: { def: `t₀ = 1, t₁ = 1, t₂ = ${c}, tₙ = tₙ₋₁ + tₙ₋₂ + tₙ₋₃`, k: String(k) },
      spec: {
        type: 'number',
        value: String(t[k]),
        exact: true,
        mistakes: [{ id: 'one-short', answer: String(t[k - 1]), why: bi(`Число ${t[k - 1]} — предыдущий член последовательности: счёт начинается с t₀.`, `${t[k - 1]} is the previous term: counting starts at t₀.`) }],
      },
      sympy: { params: { c, k }, ref: String(t[k]) },
      difficulty: { steps: 3, magnitude: c + k },
    };
  },
  python: `
def verify(p, ref):
    t = [1, 1, p['c']]
    for n in range(3, p['k'] + 1):
        t.append(t[-1] + t[-2] + t[-3])
    return t[p['k']] == sp.sympify(ref)
`,
};

export const generators: MathGenerator[] = [termWithIndex, termOfThree];
