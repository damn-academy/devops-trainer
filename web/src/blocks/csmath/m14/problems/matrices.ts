// Problem generators of module 14: the problems book (csmath.m14.problems),
// the lesson tasks that ask for another variant, and the exam. Each picks
// parameters from a seed, computes the reference in TypeScript and carries a
// SymPy check: tests/mathcheck-gen.test.ts runs every generator on 1000 seeds
// and tests/mathcheck-sympy.shared.ts recomputes the references.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';
import { frac } from '../../m13/problems/vectors';
import { rank } from '../logic';

type Mx = number[][];
const nz = (p: Pick, m: number) => p.intNot(-m, m, [0]);
const rand = (p: Pick, r: number, c: number, m: number): Mx => Array.from({ length: r }, () => Array.from({ length: c }, () => p.int(-m, m)));
const mul = (a: Mx, b: Mx): Mx => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
const mv = (a: Mx, v: number[]) => a.map((row) => row.reduce((s, x, k) => s + x * v[k], 0));
const tr = (a: Mx): Mx => a[0].map((_, j) => a.map((r) => r[j]));
const det2 = (a: Mx) => a[0][0] * a[1][1] - a[0][1] * a[1][0];
const det3 = (a: Mx) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
const eq = (a: Mx, b: Mx) => a.every((r, i) => r.every((x, j) => x === b[i][j]));
const maxAbs = (a: Mx | number[]) => Math.max(...(a as (number | number[])[]).flat().map((x) => Math.abs(x as number)));
/** A matrix in LaTeX. */
export const tm = (a: Mx | string[][]) => `\\begin{pmatrix}${a.map((r) => r.join(' & ')).join(' \\\\ ')}\\end{pmatrix}`;
const tv = (v: (number | string)[]) => `(${v.join(',\\ ')})`;
/** A vector or a matrix as an answer: (1, 2) or (1, 2), (3, 4). */
const av = (v: (number | string)[]) => `(${v.join(', ')})`;
const am = (a: (number | string)[][]) => a.map(av).join(', ');
const S = (a: Mx) => a.map((r) => r.map(String));

const PY = `
def M(rows):
    return sp.Matrix([[sp.sympify(x) for x in r] for r in rows])
def V(s):
    return sp.Matrix([sp.sympify(x) for x in s])
`;

// ── lesson 14.1: a matrix as a map ──

/** A 3 × 3 matrix times a vector. */
export const matVec3: MathGenerator = {
  id: 'csmath.m14.mat-vec',
  generate(p) {
    let a: Mx, v: number[];
    do { a = rand(p, 3, 3, 3); v = [nz(p, 3), p.int(-3, 3), nz(p, 3)]; } while (eq(a, tr(a)));
    const r = mv(a, v), wrong = mv(tr(a), v);
    return {
      vars: { A: `$A = ${tm(a)}$`, v: `$v = ${tv(v)}$` },
      spec: { type: 'vector', value: r.map(String), mistakes: wrong.join() === r.join() ? [] : [{ id: 'cols', answer: av(wrong), why: bi('Так получается, если умножать столбцы на вектор как строки. Av — комбинация столбцов: первый столбец берут v₁ раз, второй v₂ раз, третий v₃ раз.', 'This comes from multiplying columns by the vector as if they were rows. Av is a combination of the columns: the first column v₁ times, the second v₂ times, the third v₃ times.') }] },
      sympy: { params: { a, v }, ref: r.map(String) },
      difficulty: { steps: 3, magnitude: Math.max(3, maxAbs(r)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return V(ref) == sp.Matrix(p['a']) * sp.Matrix(p['v'])
`,
};

/** Where a point goes when the images of î and ĵ are known. */
export const colImage: MathGenerator = {
  id: 'csmath.m14.col-image',
  generate(p) {
    let u: number[], w: number[];
    do { u = [p.int(-4, 4), p.int(-4, 4)]; w = [p.int(-4, 4), p.int(-4, 4)]; } while (u[1] === w[0] || (u[0] === 0 && u[1] === 0) || (w[0] === 0 && w[1] === 0));
    const x = [nz(p, 3), nz(p, 3)];
    const r = [x[0] * u[0] + x[1] * w[0], x[0] * u[1] + x[1] * w[1]];
    const wrong = [x[0] * u[0] + x[1] * u[1], x[0] * w[0] + x[1] * w[1]];
    return {
      vars: { u: `$${tv(u)}$`, w: `$${tv(w)}$`, x: `$${tv(x)}$` },
      spec: { type: 'vector', value: r.map(String), mistakes: wrong.join() === r.join() ? [] : [{ id: 'rows', answer: av(wrong), why: bi('Образы î и ĵ — столбцы матрицы, а не строки. Точка (p; q) переходит в p·(образ î) + q·(образ ĵ).', 'The images of î and ĵ are the columns of the matrix, not its rows. The point (p, q) goes to p·(image of î) + q·(image of ĵ).') }] },
      sympy: { params: { u, w, x }, ref: r.map(String) },
      difficulty: { steps: 2, magnitude: Math.max(4, maxAbs(r)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix([[p['u'][0], p['w'][0]], [p['u'][1], p['w'][1]]])
    return V(ref) == A * sp.Matrix(p['x'])
`,
};

// ── lesson 14.2: products and composition ──

/** A product of two 2 × 2 matrices; AB differs from BA. */
export const matMul2: MathGenerator = {
  id: 'csmath.m14.mat-mul2',
  generate(p) {
    let a: Mx, b: Mx;
    do { a = rand(p, 2, 2, 3); b = rand(p, 2, 2, 3); } while (eq(mul(a, b), mul(b, a)));
    const r = mul(a, b);
    return {
      vars: { A: `$A = ${tm(a)}$`, B: `$B = ${tm(b)}$` },
      spec: { type: 'matrix', value: S(r), mistakes: [{ id: 'ba', answer: am(mul(b, a)), why: bi('Это BA. В AB строки берут из A, а столбцы из B.', 'This is BA. In AB the rows come from A and the columns from B.') }] },
      sympy: { params: { a, b }, ref: S(r) },
      difficulty: { steps: 4, magnitude: Math.max(3, maxAbs(r)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return M(ref) == sp.Matrix(p['a']) * sp.Matrix(p['b'])
`,
};

/** A 2 × 3 matrix times a 3 × 2 matrix. */
export const matMul23: MathGenerator = {
  id: 'csmath.m14.mat-mul23',
  generate(p) {
    let a: Mx, b: Mx;
    do { a = rand(p, 2, 3, 2); b = rand(p, 3, 2, 2); } while (maxAbs(a) === 0 || maxAbs(b) === 0 || maxAbs(mul(a, b)) === 0);
    const r = mul(a, b);
    return {
      vars: { A: `$A = ${tm(a)}$`, B: `$B = ${tm(b)}$` },
      spec: { type: 'matrix', value: S(r), mistakes: [] },
      sympy: { params: { a, b }, ref: S(r) },
      difficulty: { steps: 4, magnitude: Math.max(2, maxAbs(r)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return M(ref) == sp.Matrix(p['a']) * sp.Matrix(p['b'])
`,
};

/** The matrix of «first F, then G»: the product GF. */
export const compose2: MathGenerator = {
  id: 'csmath.m14.compose',
  generate(p) {
    let f: Mx, g: Mx;
    do { f = rand(p, 2, 2, 2); g = rand(p, 2, 2, 2); } while (eq(mul(g, f), mul(f, g)) || det2(f) === 0 || det2(g) === 0);
    const r = mul(g, f);
    return {
      vars: { F: `$F = ${tm(f)}$`, G: `$G = ${tm(g)}$` },
      spec: { type: 'matrix', value: S(r), mistakes: [{ id: 'fg', answer: am(mul(f, g)), why: bi('Это FG: сначала G, потом F. Матрица, которая действует первой, стоит в произведении справа, ближе к вектору: G(Fx) = (GF)x.', 'This is FG: first G, then F. The matrix that acts first stands on the right of the product, next to the vector: G(Fx) = (GF)x.') }] },
      sympy: { params: { f, g }, ref: S(r) },
      difficulty: { steps: 4, magnitude: Math.max(2, maxAbs(r)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return M(ref) == sp.Matrix(p['g']) * sp.Matrix(p['f'])
`,
};

// ── lesson 14.3: systems ──

const eqText = (row: number[], vars: string[]) => {
  let s = '';
  row.forEach((c, i) => {
    if (c === 0) return;
    const mag = Math.abs(c) === 1 ? '' : String(Math.abs(c));
    s += s === '' ? `${c < 0 ? '-' : ''}${mag}${vars[i]}` : ` ${c < 0 ? '-' : '+'} ${mag}${vars[i]}`;
  });
  return s || '0';
};
const sysText = (a: Mx, b: number[], vars = ['x', 'y', 'z']) => `$\\begin{cases} ${a.map((r, i) => `${eqText(r, vars)} = ${b[i]}`).join(' \\\\ ')} \\end{cases}$`;

/** A 3 × 3 system with one integer solution. */
export const solve3: MathGenerator = {
  id: 'csmath.m14.solve3',
  generate(p) {
    let a: Mx;
    do { a = rand(p, 3, 3, 2); } while (det3(a) === 0 || a.some((r) => r.every((x) => x === 0)));
    const x = [p.int(-3, 3), p.int(-3, 3), nz(p, 3)];
    const b = mv(a, x);
    return {
      vars: { sys: sysText(a, b) },
      spec: { type: 'vector', value: x.map(String), mistakes: [] },
      sympy: { params: { a, b }, ref: x.map(String) },
      difficulty: { steps: 5, magnitude: Math.max(3, maxAbs(b)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return sp.Matrix(p['a']) * V(ref) == sp.Matrix(p['b'])
`,
};

/** The value of a parameter for which a 2 × 2 system has no solutions. */
export const noSolParam: MathGenerator = {
  id: 'csmath.m14.no-sol-param',
  generate(p) {
    const c = p.one([2, 3, -2, -3]), a0 = nz(p, 3), m = p.int(1, 5);
    const n = c * m + p.one([-3, -2, -1, 1, 2, 3]);
    return {
      vars: { sys: `$\\begin{cases} x + ay = ${m} \\\\ ${c}x ${c * a0 < 0 ? '-' : '+'} ${Math.abs(c * a0)}y = ${n} \\end{cases}$` },
      spec: { type: 'number', value: String(a0), exact: true, mistakes: a0 === c * a0 ? [] : [{ id: 'coef', answer: String(c * a0), why: bi('Строки должны стать пропорциональными слева: вторая — первая, умноженная на c, поэтому c·a равно коэффициенту при y во втором уравнении.', 'The left sides must become proportional: the second is the first times c, so c·a equals the coefficient of y in the second equation.') }] },
      sympy: { params: { c, a0, m, n }, ref: String(a0) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    a = sp.sympify(ref)
    x, y = sp.symbols('x y')
    A = sp.Matrix([[1, a], [p['c'], p['c'] * p['a0']]])
    aug = A.row_join(sp.Matrix([p['m'], p['n']]))
    return A.rank() < aug.rank()
`,
};

/** The multipliers of the first elimination step: l₂₁ and l₃₁. */
export const luMult: MathGenerator = {
  id: 'csmath.m14.lu-mult',
  generate(p) {
    const a11 = p.one([2, -2, 3, -3]);
    const l21 = nz(p, 3), l31 = nz(p, 3);
    const r1 = [a11, p.int(-3, 3), p.int(-3, 3)];
    const a: Mx = [r1, [l21 * a11, p.int(-3, 3), p.int(-3, 3)], [l31 * a11, p.int(-3, 3), p.int(-3, 3)]];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'tuple', value: [String(l21), String(l31)], mistakes: [{ id: 'raw', answer: av([a[1][0], a[2][0]]), why: bi('Это сами элементы под диагональю. Множитель — во сколько раз они больше первого элемента: l₂₁ = a₂₁ / a₁₁.', 'These are the entries below the diagonal themselves. The multiplier is how many times larger they are than the first entry: l₂₁ = a₂₁ / a₁₁.') }] },
      sympy: { params: { a }, ref: [String(l21), String(l31)] },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `${PY}
def verify(p, ref):
    a = p['a']
    return sp.sympify(ref[0]) == sp.Rational(a[1][0], a[0][0]) and sp.sympify(ref[1]) == sp.Rational(a[2][0], a[0][0])
`,
};

// ── lesson 14.4: inverse and rank ──

/** The inverse of a 2 × 2 matrix with determinant ±1. */
export const inverse2: MathGenerator = {
  id: 'csmath.m14.inverse2',
  generate(p) {
    let a: Mx;
    do {
      const k = nz(p, 3), m = nz(p, 3), s = p.sign();
      a = [[s * (1 + k * m), s * k], [m, 1]];
    } while (maxAbs(a) > 7);
    const d = det2(a);
    const inv = [[a[1][1] / d, -a[0][1] / d], [-a[1][0] / d, a[0][0] / d]];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'matrix', value: S(inv), mistakes: [{ id: 'swap', answer: am([[a[1][1], a[0][1]], [a[1][0], a[0][0]]].map((r) => r.map((x) => x / d))), why: bi('Диагональ переставлена верно, но у элементов вне диагонали нужно сменить знак.', 'The diagonal is swapped correctly, but the entries off the diagonal must change sign.') }] },
      sympy: { params: { a }, ref: S(inv) },
      difficulty: { steps: 3, magnitude: Math.max(2, maxAbs(a)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    return M(ref) * sp.Matrix(p['a']) == sp.eye(2)
`,
};

/** The rank of a 3 × 3 matrix built as a product of a 3 × r and an r × 3 matrix. */
export const rank3: MathGenerator = {
  id: 'csmath.m14.rank3',
  generate(p) {
    const r = p.one([1, 2, 3]);
    let a: Mx;
    do { a = mul(rand(p, 3, r, 2), rand(p, r, 3, 2)); } while (rank(a) !== r || maxAbs(a) > 8 || a.some((row) => row.every((x) => x === 0)));
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'number', value: String(r), exact: true, mistakes: r === 3 ? [] : [{ id: 'rows', answer: '3', why: bi('Ненулевых строк три, но одна из них — комбинация других. Метод Гаусса обнулит её, и ненулевых строк останется меньше.', 'There are three nonzero rows, but one of them is a combination of the others. Elimination turns it into zeros, and fewer nonzero rows remain.') }] },
      sympy: { params: { a }, ref: String(r) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.Matrix(p['a']).rank() == int(sp.sympify(ref))
`,
};

/** The value of k that makes ((a, b), (c, k)) singular. */
export const singularParam: MathGenerator = {
  id: 'csmath.m14.singular-param',
  generate(p) {
    const a = p.one([1, 2, -1, -2]), t = nz(p, 3), c = nz(p, 4);
    const b = a * t, k = t * c;
    return {
      vars: { A: `$A = ${tm([[String(a), String(b)], [String(c), 'k']])}$` },
      spec: { type: 'number', value: String(k), exact: true, mistakes: k === b * c ? [] : [{ id: 'nodiv', answer: String(b * c), why: bi('Определитель ak − bc обращается в ноль при k = bc / a; делить на a нужно.', 'The determinant ak − bc vanishes at k = bc / a; the division by a is needed.') }] },
      sympy: { params: { a, b, c }, ref: String(k) },
      difficulty: { steps: 2, magnitude: Math.max(2, Math.abs(k)) },
    };
  },
  python: `
def verify(p, ref):
    k = sp.sympify(ref)
    return sp.Matrix([[p['a'], p['b']], [p['c'], k]]).det() == 0
`,
};

// ── lesson 14.5: the four subspaces ──

/** A basis of the null space of a 2 × 4 matrix of rank 2. */
export const kernel24: MathGenerator = {
  id: 'csmath.m14.kernel24',
  generate(p) {
    let P: number, Q: number, R: number, T: number;
    do { P = p.int(-3, 3); Q = p.int(-3, 3); R = p.int(-3, 3); T = p.int(-3, 3); } while ((P === 0 && R === 0) || (Q === 0 && T === 0));
    const m = nz(p, 2);
    const a: Mx = [[1, 0, P, Q], [m, 1, m * P + R, m * Q + T]];
    const basis = [[-P, -R, 1, 0], [-Q, -T, 0, 1]];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'kernel-basis', matrix: S(a), mistakes: [{ id: 'sign', answer: [[P, R, 1, 0], [Q, T, 0, 1]].map(av).join(', '), why: bi('Подставьте вектор в Ax = 0: свободная переменная, равная 1, должна компенсироваться ведущими, поэтому у них обратный знак.', 'Substitute the vector into Ax = 0: the free variable equal to 1 must be cancelled by the pivot ones, so they get the opposite sign.') }, { id: 'one', answer: av(basis[0]), why: bi('Свободных переменных две (x₃ и x₄), поэтому в базисе ядра два вектора.', 'There are two free variables (x₃ and x₄), so the basis of the null space has two vectors.') }] },
      sympy: { params: { a }, ref: basis.map((v) => v.map(String)) },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `${PY}
def verify(p, ref):
    B = M(ref)
    A = sp.Matrix(p['a'])
    return B.rank() == 2 and all(x == 0 for x in A * B.T)
`,
};

/** The dimensions of the four subspaces of an m × n matrix of rank r. */
export const dims4: MathGenerator = {
  id: 'csmath.m14.dims4',
  generate(p) {
    let m: number, n: number;
    do { m = p.int(2, 6); n = p.int(2, 7); } while (m === n);
    const r = p.int(1, Math.min(m, n) - (Math.min(m, n) > 2 ? 1 : 0));
    const ans = [r, n - r, r, m - r];
    return {
      vars: { m: String(m), n: String(n), r: String(r) },
      spec: { type: 'tuple', value: ans.map(String), mistakes: [{ id: 'swap', answer: av([r, m - r, r, n - r]), why: bi('Ядро живёт среди входов: векторов x столько же координат, сколько столбцов, поэтому его размерность n − r. Левое ядро — среди выходов, m − r.', 'The null space lives among the inputs: a vector x has as many coordinates as there are columns, so its dimension is n − r. The left null space lives among the outputs: m − r.') }] },
      sympy: { params: { m, n, r }, ref: ans.map(String) },
      difficulty: { steps: 2, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    m, n, r = p['m'], p['n'], p['r']
    return [int(sp.sympify(x)) for x in ref] == [r, n - r, r, m - r]
`,
};

/** The third coordinate that puts b in the column space of a 3 × 2 matrix. */
export const inColSpace: MathGenerator = {
  id: 'csmath.m14.in-col-space',
  generate(p) {
    const P = p.int(-3, 3), q = p.int(-3, 3), r = nz(p, 3);
    const s = nz(p, 3), t = nz(p, 3);
    const a: Mx = [[1, 0], [P, 1], [q, r]];
    const b1 = s, b2 = P * s + t, z = q * s + r * t;
    return {
      vars: { A: `$A = ${tm(a)}$`, b: `$b = ${tv([b1, b2, 'z'])}$` },
      spec: { type: 'number', value: String(z), exact: true, mistakes: [] },
      sympy: { params: { a, b1, b2 }, ref: String(z) },
      difficulty: { steps: 3, magnitude: Math.max(3, Math.abs(z)) },
    };
  },
  python: `
def verify(p, ref):
    A = sp.Matrix(p['a'])
    b = sp.Matrix([p['b1'], p['b2'], sp.sympify(ref)])
    return A.rank() == A.row_join(b).rank()
`,
  spread: 12,
};

// ── lesson 14.6: determinants ──

/** A 2 × 2 determinant. */
export const det2g: MathGenerator = {
  id: 'csmath.m14.det2',
  generate(p) {
    let a: Mx;
    do { a = rand(p, 2, 2, 5); } while (a[0][1] * a[1][0] === 0 || Math.abs(det2(a)) < 2);
    const d = det2(a), wrong = a[0][0] * a[1][1] + a[0][1] * a[1][0];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'number', value: String(d), exact: true, mistakes: wrong === d ? [] : [{ id: 'plus', answer: String(wrong), why: bi('Произведение побочной диагонали вычитают: ad − bc.', 'The product of the other diagonal is subtracted: ad − bc.') }] },
      sympy: { params: { a }, ref: String(d) },
      difficulty: { steps: 2, magnitude: Math.max(5, Math.abs(d)) },
    };
  },
  python: `
def verify(p, ref):
    return sp.Matrix(p['a']).det() == sp.sympify(ref)
`,
};

/** A 3 × 3 determinant. */
export const det3g: MathGenerator = {
  id: 'csmath.m14.det3',
  generate(p) {
    let a: Mx;
    do { a = rand(p, 3, 3, 3); } while (det3(a) === 0 || Math.abs(det3(a)) > 60);
    const d = det3(a);
    const diag = a[0][0] * a[1][1] * a[2][2];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'number', value: String(d), exact: true, mistakes: diag === d ? [] : [{ id: 'diag', answer: String(diag), why: bi('Произведение диагонали равно определителю только у треугольной матрицы. Сначала приведите матрицу к треугольному виду или разложите по строке.', 'The product of the diagonal equals the determinant only for a triangular matrix. First bring the matrix to triangular form or expand along a row.') }] },
      sympy: { params: { a }, ref: String(d) },
      difficulty: { steps: 4, magnitude: Math.max(6, Math.abs(d)) },
    };
  },
  python: `
def verify(p, ref):
    return sp.Matrix(p['a']).det() == sp.sympify(ref)
`,
};

/** The area of the image of a w × h rectangle. */
export const areaImage: MathGenerator = {
  id: 'csmath.m14.area-image',
  generate(p) {
    let a: Mx;
    do { a = rand(p, 2, 2, 2); } while (det2(a) === 0);
    const w = p.int(1, 3), h = p.int(1, 3);
    const area = Math.abs(det2(a)) * w * h;
    return {
      vars: { A: `$A = ${tm(a)}$`, w: String(w), h: String(h) },
      spec: { type: 'number', value: String(area), exact: true, mistakes: det2(a) < 0 ? [{ id: 'sign', answer: String(-area), why: bi('Площадь не бывает отрицательной: знак определителя говорит об ориентации, а площадь — его модуль.', 'An area is never negative: the sign of the determinant tells the orientation, and the area is its absolute value.') }] : [] },
      sympy: { params: { a, w, h }, ref: String(area) },
      difficulty: { steps: 3, magnitude: Math.max(3, area) },
    };
  },
  python: `
def verify(p, ref):
    return sp.sympify(ref) == abs(sp.Matrix(p['a']).det()) * p['w'] * p['h']
`,
  spread: 30,
};

/** det(kA) for a 3 × 3 matrix: k³ det A. */
export const detScale: MathGenerator = {
  id: 'csmath.m14.det-scale',
  generate(p) {
    const k = p.one([2, 3, -2]), d = nz(p, 5);
    const r = k ** 3 * d;
    return {
      vars: { k: String(k), d: String(d) },
      spec: { type: 'number', value: String(r), exact: true, mistakes: [{ id: 'once', answer: String(k * d), why: bi('Умножение матрицы на k растягивает каждое из трёх направлений в k раз, поэтому объём меняется в k³ раз.', 'Multiplying the matrix by k stretches each of the three directions k times, so the volume changes k³ times.') }] },
      sympy: { params: { k, d }, ref: String(r) },
      difficulty: { steps: 2, magnitude: Math.abs(r) },
    };
  },
  python: `
def verify(p, ref):
    return sp.sympify(ref) == p['k'] ** 3 * p['d']
`,
  spread: 30,
};

// ── exam ──

/** A 3 × 3 system with a parameter: the values of a and c that give infinitely many solutions. */
export const examParamSys: MathGenerator = {
  id: 'csmath.exam.m14.param-sys',
  generate(p) {
    const m = p.one([1, 2, 3, -1, -2]), s = p.int(1, 5);
    const a = 1 + 4 * m, c = s + 2 * m;
    const rows = [[1, 1, 1], [1, 1 + m, 1 + 2 * m]];
    const eqs = `${eqText(rows[0], ['x', 'y', 'z'])} = ${s} \\\\ ${eqText(rows[1], ['x', 'y', 'z'])} = ${s + m} \\\\ x ${1 + 2 * m < 0 ? '-' : '+'} ${Math.abs(1 + 2 * m) === 1 ? '' : Math.abs(1 + 2 * m)}y + az = c`;
    return {
      vars: { sys: `$\\begin{cases} ${eqs} \\end{cases}$` },
      spec: { type: 'tuple', value: [String(a), String(c)], mistakes: [{ id: 'rhs', answer: av([a, s]), why: bi('При этом a третья строка после исключения становится 0 = c − ' + String(s + 2 * m) + '; решений бесконечно много, только когда и правая часть обнулилась.', 'With this a the third row after elimination becomes 0 = c − ' + String(s + 2 * m) + '; there are infinitely many solutions only when the right side vanishes too.') }] },
      sympy: { params: { m, s }, ref: [String(a), String(c)] },
      difficulty: { steps: 4, magnitude: 4 },
    };
  },
  python: `
def verify(p, ref):
    m, s = p['m'], p['s']
    a, c = [sp.sympify(x) for x in ref]
    A = sp.Matrix([[1, 1, 1], [1, 1 + m, 1 + 2 * m], [1, 1 + 2 * m, a]])
    b = sp.Matrix([s, s + m, c])
    return A.rank() == A.row_join(b).rank() and A.rank() < 3
`,
};

/** A basis of the null space of a 3 × 4 matrix of rank 2 (the third row is a combination of the first two). */
export const examKernel: MathGenerator = {
  id: 'csmath.exam.m14.kernel',
  generate(p) {
    let P: number, Q: number, R: number, T: number;
    do { P = p.int(-3, 3); Q = p.int(-3, 3); R = p.int(-3, 3); T = p.int(-3, 3); } while ((P === 0 && R === 0) || (Q === 0 && T === 0));
    const u = p.one([1, 2, -1]), v = p.one([1, -1, 2]);
    const r1 = [1, 0, P, Q], r2 = [1, 1, P + R, Q + T];
    const r3 = r1.map((x, i) => u * x + v * r2[i]);
    const a: Mx = [r1, r2, r3];
    const basis = [[-P, -R, 1, 0], [-Q, -T, 0, 1]];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'kernel-basis', matrix: S(a), mistakes: [{ id: 'one', answer: av(basis[0]), why: bi('Ранг матрицы 2, а неизвестных четыре, поэтому свободных переменных две и в базисе ядра два вектора.', 'The rank of the matrix is 2 and there are four unknowns, so two variables are free and the basis of the null space has two vectors.') }] },
      sympy: { params: { a }, ref: basis.map((x) => x.map(String)) },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `${PY}
def verify(p, ref):
    B = M(ref)
    A = sp.Matrix(p['a'])
    return B.rank() == 2 and all(x == 0 for x in A * B.T)
`,
};

/** The matrix of the mirror image in the line y = kx. */
export const examReflect: MathGenerator = {
  id: 'csmath.exam.m14.reflect',
  generate(p) {
    const k = p.one([2, 3, 4, 5, -2, -3, -4, -5]);
    const n = 1 + k * k;
    const r = [[frac(1 - k * k, n), frac(2 * k, n)], [frac(2 * k, n), frac(k * k - 1, n)]];
    const proj = [[frac(1, n), frac(k, n)], [frac(k, n), frac(k * k, n)]];
    return {
      vars: { line: `$y = ${k}x$` },
      spec: { type: 'matrix', value: r, mistakes: [{ id: 'proj', answer: am(proj), why: bi('Эта матрица опускает точку на прямую, а не переносит её на другую сторону. Отражение уходит от точки до прямой и ещё столько же: R = 2P − I.', 'This matrix drops a point onto the line instead of carrying it to the other side. The mirror image goes from the point to the line and as far again: R = 2P − I.') }] },
      sympy: { params: { k }, ref: r },
      difficulty: { steps: 3, magnitude: 1 },
    };
  },
  python: `${PY}
def verify(p, ref):
    R = M(ref)
    k = p['k']
    d = sp.Matrix([1, k])
    n = sp.Matrix([-k, 1])
    return R * d == d and R * n == -n
`,
};

export const generators: MathGenerator[] = [matVec3, colImage, matMul2, matMul23, compose2, solve3, noSolParam, luMult, inverse2, rank3, singularParam, kernel24, dims4, inColSpace, det2g, det3g, areaImage, detScale, examParamSys, examKernel, examReflect];
