// Generators of the mathcheck showcase: one per kind of answer that the
// course needs most. Each computes its reference in TypeScript and carries a
// SymPy check in Python (tests/mathcheck-sympy.shared.ts runs it on 1000 seeds).

import { term, texTerm, type MathGenerator } from '../../../engine/mathcheck/gen';

/** d/dx of (a x + b) sin(c x): the product rule and the chain rule. */
export const productRule: MathGenerator = {
  id: 'demo.product-rule',
  generate(p) {
    const a = p.intNot(-5, 5, [0]);
    const b = p.intNot(-6, 6, [0]);
    const c = p.int(2, 5);
    // (ax+b)' sin(cx) + (ax+b) c cos(cx)
    const ref = `${a}*sin(${c}*x) + ${c}*(${term(a, 'x', true)}${term(b, '')})*cos(${c}*x)`;
    return {
      vars: { f: `$f(x) = (${texTerm(a, 'x', true)}${texTerm(b, '')})\\sin ${c}x$` },
      spec: {
        type: 'expr',
        value: ref,
        vars: { x: { min: -3, max: 3 } },
        mistakes: [
          { id: 'no-chain', answer: `${a}*sin(${c}*x) + (${term(a, 'x', true)}${term(b, '')})*cos(${c}*x)`, why: { ru: 'Забыт множитель внутренней функции: производная sin(cx) равна c·cos(cx), а не cos(cx).', en: 'The factor of the inner function is missing: the derivative of sin(cx) is c·cos(cx), not cos(cx).' } },
          { id: 'product-of-derivatives', answer: `${a}*${c}*cos(${c}*x)`, why: { ru: 'Производная произведения — не произведение производных: (uv)′ = u′v + uv′.', en: 'The derivative of a product is not the product of derivatives: (uv)′ = u′v + uv′.' } },
        ],
      },
      sympy: { params: { a, b, c }, ref },
      difficulty: { steps: 3, magnitude: Math.max(Math.abs(a), Math.abs(b), c) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    f = (p['a']*x + p['b'])*sp.sin(p['c']*x)
    return sp.simplify(sp.diff(f, x) - sp.sympify(ref, locals={'x': x})) == 0
`,
};

/** A 2×2 linear system with a unique integer solution. */
export const linearSystem: MathGenerator = {
  id: 'demo.linear-system',
  generate(p) {
    for (;;) {
      const x = p.int(-6, 6);
      const y = p.int(-6, 6);
      const a = p.intNot(-5, 5, [0]);
      const b = p.intNot(-5, 5, [0]);
      const c = p.intNot(-5, 5, [0]);
      const d = p.intNot(-5, 5, [0]);
      if (a * d - b * c === 0) continue;
      const e = a * x + b * y;
      const f = c * x + d * y;
      return {
        vars: { system: `$\\begin{cases} ${texTerm(a, 'x', true)}${texTerm(b, 'y')} = ${e} \\\\ ${texTerm(c, 'x', true)}${texTerm(d, 'y')} = ${f} \\end{cases}$` },
        spec: { type: 'tuple', value: [String(x), String(y)] },
        sympy: { params: { a, b, c, d, e, f }, ref: [String(x), String(y)] },
        difficulty: { steps: 4, magnitude: Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), Math.abs(x), Math.abs(y), 1) },
      };
    }
  },
  python: `
def verify(p, ref):
    x, y = sp.symbols('x y')
    s = sp.solve([p['a']*x + p['b']*y - p['e'], p['c']*x + p['d']*y - p['f']], [x, y], dict=True)
    return len(s) == 1 and s[0][x] == sp.Integer(ref[0]) and s[0][y] == sp.Integer(ref[1])
`,
  spread: 6,
};

/** The eigenvalues of a 2×2 integer matrix that has two distinct integer eigenvalues. */
export const eigenvalues: MathGenerator = {
  id: 'demo.eigenvalues',
  generate(p) {
    for (;;) {
      const l1 = p.int(-5, 5);
      const l2 = p.intNot(-5, 5, [l1]);
      // A = P diag(l1, l2) P^{-1} with a unimodular P keeps integer entries.
      const k = p.intNot(-2, 2, [0]);
      const m = p.int(-2, 2);
      // P = [[1, k], [m, 1 + k m]], det P = 1.
      const P = [[1, k], [m, 1 + k * m]];
      const Pi = [[1 + k * m, -k], [-m, 1]];
      const D = [[l1, 0], [0, l2]];
      const mul = (A: number[][], B: number[][]) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, t) => s + x * B[t][j], 0)));
      const A = mul(mul(P, D), Pi);
      const mag = Math.max(...A.flat().map(Math.abs));
      if (mag > 12 || mag === 0) continue;
      // A triangular matrix shows its eigenvalues on the diagonal; such a variant would not test anything.
      if (new Set([A[0][0], A[1][1], l1, l2]).size === 2 && A[0][0] !== A[1][1]) continue;
      return {
        vars: { A: `$A = \\begin{pmatrix} ${A[0][0]} & ${A[0][1]} \\\\ ${A[1][0]} & ${A[1][1]} \\end{pmatrix}$` },
        spec: {
          type: 'set',
          value: [String(l1), String(l2)],
          mistakes: [{ id: 'diagonal', answer: `{${A[0][0]}; ${A[1][1]}}`, why: { ru: 'Это диагональные элементы матрицы. Собственные значения совпадают с ними только у треугольной матрицы; в общем случае это корни уравнения det(A − λI) = 0.', en: 'These are the diagonal entries. The eigenvalues equal them only for a triangular matrix; in general they are the roots of det(A − λI) = 0.' } }],
        },
        sympy: { params: { A }, ref: [String(l1), String(l2)] },
        difficulty: { steps: 3, magnitude: Math.max(mag, 2) },
      };
    }
  },
  python: `
def verify(p, ref):
    ev = sp.Matrix(p['A']).eigenvals()
    return set(ev.keys()) == {sp.Integer(r) for r in ref}
`,
  spread: 6,
};

/** An antiderivative of a polynomial a x^n + b x^m. */
export const polyAntiderivative: MathGenerator = {
  id: 'demo.poly-antiderivative',
  generate(p) {
    const n = p.int(2, 5);
    const m = p.int(0, n - 1);
    const a = p.intNot(-6, 6, [0]) * (n + 1);
    const b = p.intNot(-6, 6, [0]) * (m + 1);
    const integrand = `${a}*x^${n}${term(b, m === 0 ? '' : `x^${m}`)}`;
    const ref = `${a / (n + 1)}*x^${n + 1}${term(b / (m + 1), `x^${m + 1}`)}`;
    return {
      vars: { f: `$${texTerm(a, `x^{${n}}`, true)}${texTerm(b, m === 0 ? '' : m === 1 ? 'x' : `x^{${m}}`)}$` },
      spec: {
        type: 'antiderivative',
        integrand,
        variable: 'x',
        vars: { x: { min: -3, max: 3 } },
        mistakes: [{ id: 'no-divide', answer: `${a}*x^${n + 1}${term(b, `x^${m + 1}`)}`, why: { ru: 'Степень повышена, но коэффициент не разделён на новую степень: первообразная xⁿ равна xⁿ⁺¹/(n + 1).', en: 'The power was raised, but the coefficient was not divided by the new power: an antiderivative of xⁿ is xⁿ⁺¹/(n + 1).' } }],
      },
      sympy: { params: { a, b, n, m }, ref },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(a), Math.abs(b)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    f = p['a']*x**p['n'] + p['b']*x**p['m']
    return sp.expand(sp.diff(sp.sympify(ref, locals={'x': x}), x) - f) == 0
`,
  spread: 40,
};

/** The inverse of a modulo a prime m. */
export const modInverse: MathGenerator = {
  id: 'demo.mod-inverse',
  generate(p) {
    const m = p.one([11, 13, 17, 19, 23, 29, 31]);
    const a = p.int(2, m - 1);
    let inv = 1;
    while ((a * inv) % m !== 1) inv++;
    return {
      vars: { a: String(a), m: String(m) },
      spec: { type: 'number', value: String(inv), exact: true },
      sympy: { params: { a, m }, ref: String(inv) },
      difficulty: { steps: 3, magnitude: m },
    };
  },
  python: `
def verify(p, ref):
    return sp.mod_inverse(p['a'], p['m']) == int(ref) and 0 < int(ref) < p['m']
`,
  spread: 3,
};

/** Factor a quadratic with integer roots; the answer must be in factored form. */
export const factorQuadratic: MathGenerator = {
  id: 'demo.factor-quadratic',
  generate(p) {
    const r1 = p.intNot(-7, 7, [0]);
    const r2 = p.intNot(-7, 7, [0, r1]);
    const b = -(r1 + r2);
    const c = r1 * r2;
    const poly = `x^2${term(b, 'x')}${term(c, '')}`;
    const ref = `(x${term(-r1, '')})*(x${term(-r2, '')})`;
    return {
      vars: { p: `$x^2${texTerm(b, 'x')}${texTerm(c, '')}$` },
      spec: { type: 'expr', value: poly, vars: { x: {} }, form: { factored: true } },
      sympy: { params: { b, c }, ref },
      difficulty: { steps: 2, magnitude: Math.max(Math.abs(r1), Math.abs(r2)) },
    };
  },
  python: `
def verify(p, ref):
    x = sp.Symbol('x')
    e = sp.sympify(ref, locals={'x': x})
    _, factors = sp.factor_list(e)
    return sp.expand(e - (x**2 + p['b']*x + p['c'])) == 0 and len(factors) == 2 and all(sp.degree(f, x) == 1 for f, k in factors)
`,
  spread: 7,
};

/** A basis of the kernel of a 2×3 integer matrix of rank 2 (the kernel is a line). */
export const kernelLine: MathGenerator = {
  id: 'demo.kernel-line',
  generate(p) {
    for (;;) {
      // Choose the kernel vector v first, then two rows orthogonal to it.
      const v = [p.intNot(-3, 3, [0]), p.int(-3, 3), p.intNot(-3, 3, [0])];
      const r1 = [p.int(-3, 3), p.int(-3, 3), 0];
      r1[2] = -(r1[0] * v[0] + r1[1] * v[1]) / v[2];
      const r2 = [p.int(-3, 3), p.int(-3, 3), 0];
      r2[2] = -(r2[0] * v[0] + r2[1] * v[1]) / v[2];
      if (![...r1, ...r2].every(Number.isInteger)) continue;
      const cross = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
      if (cross.every((x) => x === 0)) continue;
      const M = [r1, r2];
      const mag = Math.max(...M.flat().map(Math.abs));
      if (mag > 9) continue;
      return {
        vars: { M: `$\\begin{pmatrix} ${r1.join(' & ')} \\\\ ${r2.join(' & ')} \\end{pmatrix}$` },
        spec: { type: 'kernel-basis', matrix: M.map((r) => r.map(String)) },
        sympy: { params: { M }, ref: [v.map(String)] },
        difficulty: { steps: 4, magnitude: Math.max(mag, 2) },
      };
    }
  },
  python: `
def verify(p, ref):
    M = sp.Matrix(p['M'])
    ns = M.nullspace()
    vs = [sp.Matrix([sp.Integer(c) for c in r]) for r in ref]
    return len(ns) == len(vs) and all(M*v == sp.zeros(M.rows, 1) for v in vs) and sp.Matrix.hstack(*vs).rank() == len(vs)
`,
  spread: 5,
};

export const generators: MathGenerator[] = [productRule, linearSystem, eigenvalues, polyAntiderivative, modInverse, factorQuadratic, kernelLine];
