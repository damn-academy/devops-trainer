// Problem generators of module 15: the problems book (csmath.m15.problems),
// the lesson tasks that ask for another variant, and the exam. Each picks
// parameters from a seed, computes the reference in TypeScript with exact
// fractions and carries a SymPy check: tests/mathcheck-gen.test.ts runs every
// generator on 1000 seeds and tests/mathcheck-sympy.shared.ts recomputes the
// references.

import { bi } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';
import { frac } from '../../m13/problems/vectors';
import { tm } from '../../m14/problems/matrices';

type Mx = number[][];
/** An exact fraction [numerator, denominator] with a positive denominator. */
type Q = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const q = (n: number, d = 1): Q => { if (d < 0) [n, d] = [-n, -d]; const g = gcd(n, d) || 1; return [n / g, d / g]; };
const qsub = (a: Q, b: Q) => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const qmul = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]);
const qdiv = (a: Q, b: Q) => q(a[0] * b[1], a[1] * b[0]);
const qs = (a: Q) => frac(a[0], a[1]);

/** Solves a square system exactly by Gaussian elimination (the matrix is invertible). */
export function solveQ(a: Mx, b: number[]): Q[] {
  const n = a.length;
  const m: Q[][] = a.map((r, i) => [...r.map((x) => q(x)), q(b[i])]);
  for (let c = 0; c < n; c++) {
    const piv = m.findIndex((r, i) => i >= c && r[c][0] !== 0);
    [m[c], m[piv]] = [m[piv], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || m[r][c][0] === 0) continue;
      const k = qdiv(m[r][c], m[c][c]);
      m[r] = m[r].map((x, j) => qsub(x, qmul(k, m[c][j])));
    }
  }
  return m.map((r, i) => qdiv(r[n], r[i]));
}

const tr = (a: Mx): Mx => a[0].map((_, j) => a.map((r) => r[j]));
const mul = (a: Mx, b: Mx): Mx => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
const mv = (a: Mx, v: number[]) => a.map((row) => row.reduce((s, x, k) => s + x * v[k], 0));
const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const rank2 = (a: Mx) => { const g = mul(tr(a), a); return g[0][0] * g[1][1] - g[0][1] * g[1][0] !== 0; };
/** The least-squares solution through the normal equations AᵀA x = Aᵀb. */
export const lstsq = (a: Mx, b: number[]) => solveQ(mul(tr(a), a), mv(tr(a), b));

const tv = (v: (number | string)[]) => `(${v.join(',\\ ')})`;
const av = (v: (number | string)[]) => `(${v.join(', ')})`;
const nz = (p: Pick, m: number) => p.intNot(-m, m, [0]);
const vecOf = (p: Pick, n: number, m: number) => Array.from({ length: n }, () => p.int(-m, m));
const maxAbs = (v: number[]) => Math.max(...v.map(Math.abs));

const PY = `
def M(rows):
    return sp.Matrix([[sp.sympify(x) for x in r] for r in rows])
def V(s):
    return sp.Matrix([sp.sympify(x) for x in s])
def lstsq(a, b):
    A = sp.Matrix(a)
    return (A.T * A).inv() * A.T * sp.Matrix(b)
`;

// ── lesson 15.1: orthogonality and projection ──

/** The projection of b onto the line through a in R³. */
export const projLine3: MathGenerator = {
  id: 'csmath.m15.proj-line3',
  generate(p) {
    let a: number[], b: number[];
    do { a = vecOf(p, 3, 2); b = vecOf(p, 3, 3); } while (dot(a, a) === 0 || dot(a, b) === 0 || maxAbs(b) === 0);
    const k = q(dot(a, b), dot(a, a));
    const ref = a.map((x) => qs(qmul(k, q(x))));
    const wrong = a.map((x) => String(dot(a, b) * x));
    return {
      vars: { a: `$a = ${tv(a)}$`, b: `$b = ${tv(b)}$` },
      spec: { type: 'vector', value: ref, mistakes: dot(a, a) === 1 ? [] : [{ id: 'no-divide', answer: av(wrong), why: bi('Вы умножили a на a·b и не разделили на a·a. Проекция равна (a·b / a·a)·a: без деления длина a входит в ответ дважды.', 'You multiplied a by a·b and did not divide by a·a. The projection is (a·b / a·a)·a: without the division the length of a enters the answer twice.') }] },
      sympy: { params: { a, b }, ref },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `${PY}
def verify(p, ref):
    a, b = sp.Matrix(p['a']), sp.Matrix(p['b'])
    return V(ref) == a * (a.dot(b) / a.dot(a))
`,
};

/** The matrix of the projection onto the line through a in the plane: P = a aᵀ / aᵀa. */
function projMat(id: string, m: number): MathGenerator {
  return {
    id,
    generate(p) {
      let a: number[];
      do { a = [nz(p, m), p.int(-m, m)]; if (p.int(0, 1)) a.reverse(); } while (gcd(a[0], a[1]) !== 1);
      const n = dot(a, a);
      const ref = [[a[0] * a[0], a[0] * a[1]], [a[1] * a[0], a[1] * a[1]]].map((r) => r.map((x) => frac(x, n)));
      const wrong = [[a[0] * a[0], a[0] * a[1]], [a[1] * a[0], a[1] * a[1]]].map((r) => r.map(String));
      return {
        vars: { a: `$a = ${tv(a)}$` },
        spec: { type: 'matrix', value: ref, mistakes: n === 1 ? [] : [{ id: 'no-divide', answer: wrong.map(av).join(', '), why: bi('Это a·aᵀ без деления на aᵀa. Такая матрица не оставляет точки прямой на месте: P·a = (aᵀa)·a, а должно быть P·a = a.', 'This is a·aᵀ without dividing by aᵀa. Such a matrix does not keep the points of the line in place: P·a = (aᵀa)·a, while it must be P·a = a.') }] },
        sympy: { params: { a }, ref },
        difficulty: { steps: 2, magnitude: m },
      };
    },
    python: `${PY}
def verify(p, ref):
    a = sp.Matrix(p['a'])
    return M(ref) == a * a.T / a.dot(a)
`,
  };
}
export const projMatLine = projMat('csmath.m15.proj-mat-line', 3);

/** The squared distance from b to the line through a: |b − p|². */
export const distLine2: MathGenerator = {
  id: 'csmath.m15.dist-line2',
  generate(p) {
    let a: number[], b: number[];
    do { a = vecOf(p, 3, 2); b = vecOf(p, 3, 3); } while (dot(a, a) === 0 || dot(a, b) === 0 || dot(b, b) * dot(a, a) === dot(a, b) ** 2);
    // |b − p|² = b·b − (a·b)² / a·a by Pythagoras, since e is perpendicular to p.
    const ref = qs(q(dot(b, b) * dot(a, a) - dot(a, b) ** 2, dot(a, a)));
    return {
      vars: { a: `$a = ${tv(a)}$`, b: `$b = ${tv(b)}$` },
      spec: { type: 'number', value: ref, tol: { abs: 0.01 }, mistakes: qs(q(dot(a, b) ** 2, dot(a, a))) === ref ? [] : [{ id: 'proj', answer: qs(q(dot(a, b) ** 2, dot(a, a))), why: bi('Это квадрат длины тени p, а не ошибки. По теореме Пифагора |e|² = |b|² − |p|², потому что e перпендикулярна p.', 'This is the squared length of the shadow p, not of the error. By Pythagoras |e|² = |b|² − |p|², because e is perpendicular to p.') }] },
      sympy: { params: { a, b }, ref },
      difficulty: { steps: 4, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    a, b = sp.Matrix(p['a']), sp.Matrix(p['b'])
    e = b - a * (a.dot(b) / a.dot(a))
    return e.dot(e) == sp.sympify(ref)
`,
};

// ── lesson 15.2: least squares ──

/** AᵀA for a 3 × 2 matrix. */
export const gram32: MathGenerator = {
  id: 'csmath.m15.gram32',
  generate(p) {
    let a: Mx;
    do { a = [0, 1, 2].map(() => vecOf(p, 2, 3)); } while (!rank2(a));
    const g = mul(tr(a), a);
    const wrong = mul(a, tr(a));
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'matrix', value: g.map((r) => r.map(String)), mistakes: [{ id: 'aat', answer: wrong.map(av).join(', '), why: bi('Это AAᵀ размера 3 × 3. В нормальных уравнениях стоит AᵀA: строки Aᵀ — столбцы A, поэтому получается 2 × 2.', 'This is AAᵀ of size 3 × 3. The normal equations use AᵀA: the rows of Aᵀ are the columns of A, so it comes out 2 × 2.') }] },
      sympy: { params: { a }, ref: g.map((r) => r.map(String)) },
      difficulty: { steps: 2, magnitude: 6 },
    };
  },
  spread: 12,
  python: `
def verify(p, ref):
    A = sp.Matrix(p['a'])
    return sp.Matrix([[sp.sympify(x) for x in r] for r in ref]) == A.T * A
`,
};

/** The least-squares solution of an inconsistent m × 2 system. */
function lsSystem(id: string, rows: number, steps: number): MathGenerator {
  return {
    id,
    generate(p) {
      let a: Mx, b: number[];
      do {
        a = Array.from({ length: rows }, () => vecOf(p, 2, 2));
        b = vecOf(p, rows, 4);
      } while (!rank2(a) || solveQ(mul(tr(a), a), mv(tr(a), b)).some((x) => x[1] > 30) || consistent(a, b));
      const x = lstsq(a, b).map(qs);
      return {
        vars: { A: `$A = ${tm(a)}$`, b: `$b = ${tv(b)}$` },
        spec: { type: 'vector', value: x, tol: { abs: 0.01 }, mistakes: [] },
        sympy: { params: { a, b }, ref: x },
        difficulty: { steps, magnitude: 4 },
      };
    },
    python: `${PY}
def verify(p, ref):
    A, b = sp.Matrix(p['a']), sp.Matrix(p['b'])
    x = V(ref)
    return A.T * (b - A * x) == sp.zeros(2, 1)
`,
  };
}
/** True when Ax = b holds exactly for the fractions x. */
function fits(a: Mx, x: Q[], b: number[]) {
  return a.every((r, i) => qsub(q(b[i]), r.reduce((acc: Q, v, j) => q(acc[0] * x[j][1] + v * x[j][0] * acc[1], acc[1] * x[j][1]), q(0)))[0] === 0);
}
/** True when Ax = b has an exact solution (the least-squares one gives zero error). */
const consistent = (a: Mx, b: number[]) => fits(a, lstsq(a, b), b);
export const lsSystem3 = lsSystem('csmath.m15.ls-system3', 3, 4);

/** The least-squares line y = c + d·t through four points with t = 0, 1, 2, 3. */
export const lsLine4: MathGenerator = {
  id: 'csmath.m15.ls-line4',
  generate(p) {
    const ts = [0, 1, 2, 3];
    let ys: number[];
    do { ys = ts.map(() => p.int(0, 8)); } while (consistent(ts.map((x) => [1, x]), ys));
    const a = ts.map((x) => [1, x]);
    const ref = lstsq(a, ys).map(qs);
    const wrong = [String(ys[0]), frac(ys[3] - ys[0], 3)];
    return {
      vars: { pts: ts.map((x, i) => `$(${x},\\ ${ys[i]})$`).join(', ') },
      spec: { type: 'tuple', value: ref, tol: { abs: 0.01 }, mistakes: wrong.join() === ref.join() ? [] : [{ id: 'ends', answer: av(wrong), why: bi('Это прямая через первую и последнюю точки. Наименьшие квадраты учитывают все четыре точки: решите AᵀA (c, d) = Aᵀy.', 'This is the line through the first and the last points. Least squares take all four points into account: solve AᵀA (c, d) = Aᵀy.') }] },
      sympy: { params: { ts, ys }, ref },
      difficulty: { steps: 4, magnitude: 8 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = [[1, t] for t in p['ts']]
    return V(ref) == lstsq(A, p['ys'])
`,
};

// ── lesson 15.3: orthonormal bases, Gram–Schmidt and QR ──

/** An orthogonal 3 × 3 matrix with entries in thirds, times 3; its columns are q₁, q₂, q₃. */
const O3: Mx[] = [
  [[1, 2, 2], [2, 1, -2], [2, -2, 1]],
  [[2, 1, 2], [1, 2, -2], [-2, 2, 1]],
  [[2, 2, 1], [-2, 1, 2], [1, -2, 2]],
];
const cols = (m: Mx) => [0, 1, 2].map((j) => m.map((r) => r[j]));

/** The coordinates of b in an orthonormal basis of the plane: (q₁·b, q₂·b). */
export const orthoCoords: MathGenerator = {
  id: 'csmath.m15.ortho-coords',
  generate(p) {
    const s = p.one([1, -1]);
    const q1 = [3, 4], q2 = [-4 * s, 3 * s];
    if (p.int(0, 1)) { q1.reverse(); q2.splice(0, 2, 3 * s, -4 * s); }
    const b = [nz(p, 5), nz(p, 5)];
    const ref = [frac(dot(q1, b), 5), frac(dot(q2, b), 5)];
    return {
      vars: { q1: `$q_1 = (${frac(q1[0], 5)},\\ ${frac(q1[1], 5)})$`, q2: `$q_2 = (${frac(q2[0], 5)},\\ ${frac(q2[1], 5)})$`, b: `$b = ${tv(b)}$` },
      spec: { type: 'tuple', value: ref, tol: { abs: 0.01 }, mistakes: [{ id: 'swap', answer: av([ref[1], ref[0]]), why: bi('Первая координата — коэффициент при q₁, то есть q₁·b.', 'The first coordinate is the coefficient of q₁, that is, q₁·b.') }] },
      sympy: { params: { q1, q2, b }, ref },
      difficulty: { steps: 2, magnitude: 5 },
    };
  },
  python: `${PY}
def verify(p, ref):
    q1 = sp.Matrix(p['q1']) / 5
    q2 = sp.Matrix(p['q2']) / 5
    c = V(ref)
    return c[0] * q1 + c[1] * q2 == sp.Matrix(p['b'])
`,
};

/** One step of Gram–Schmidt: w₂ = a₂ − (a₁·a₂ / a₁·a₁) a₁. */
export const gsStep: MathGenerator = {
  id: 'csmath.m15.gs-step',
  generate(p) {
    let a1: number[], a2: number[];
    do { a1 = vecOf(p, 3, 2); a2 = vecOf(p, 3, 3); } while (dot(a1, a1) === 0 || dot(a1, a2) === 0 || dot(a1, a1) * dot(a2, a2) === dot(a1, a2) ** 2);
    const k = q(dot(a1, a2), dot(a1, a1));
    const ref = a2.map((x, i) => qs(qsub(q(x), qmul(k, q(a1[i])))));
    return {
      vars: { a1: `$a_1 = ${tv(a1)}$`, a2: `$a_2 = ${tv(a2)}$` },
      spec: { type: 'vector', value: ref, tol: { abs: 0.01 }, mistakes: dot(a1, a1) === 1 ? [] : [{ id: 'raw', answer: av(a2.map((x, i) => x - dot(a1, a2) * a1[i])), why: bi('Вы вычли (a₁·a₂)·a₁ без деления на a₁·a₁. Остаток должен быть перпендикулярен a₁; проверьте скалярное произведение, и оно не равно нулю.', 'You subtracted (a₁·a₂)·a₁ without dividing by a₁·a₁. The rest must be perpendicular to a₁; check the dot product, and it is not zero.') }] },
      sympy: { params: { a1, a2 }, ref },
      difficulty: { steps: 3, magnitude: 3 },
    };
  },
  python: `${PY}
def verify(p, ref):
    a1, a2 = sp.Matrix(p['a1']), sp.Matrix(p['a2'])
    w = V(ref)
    return w.dot(a1) == 0 and (a2 - w).cross(a1) == sp.zeros(3, 1)
`,
};

/** R in the QR decomposition of a 3 × 2 matrix whose Q has entries in thirds. */
export const qrR: MathGenerator = {
  id: 'csmath.m15.qr-r',
  generate(p) {
    const o = cols(p.one(O3));
    const [i, j] = p.one([[0, 1], [1, 2], [0, 2], [1, 0]]);
    const u = o[i], w = o[j];
    const r11 = p.int(1, 2), r12 = p.intNot(-2, 2, [0]), r22 = p.int(1, 2);
    const a1 = u.map((x) => r11 * x), a2 = u.map((x, k) => r12 * x + r22 * w[k]);
    const a: Mx = [0, 1, 2].map((k) => [a1[k], a2[k]]);
    const ref = [[3 * r11, 3 * r12], [0, 3 * r22]].map((r) => r.map(String));
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'matrix', value: ref, mistakes: [{ id: 'lower', answer: av([3 * r11, 0]) + ', ' + av([3 * r12, 3 * r22]), why: bi('R верхняя треугольная: ноль стоит под диагональю, потому что первый столбец A выражается через одно q₁.', 'R is upper triangular: the zero is below the diagonal, because the first column of A is expressed through q₁ alone.') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 4, magnitude: 6 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    R = M(ref)
    if R[1, 0] != 0 or R[0, 0] <= 0 or R[1, 1] <= 0:
        return False
    Q = A * R.inv()
    return sp.simplify(Q.T * Q) == sp.eye(2)
`,
};

// ── lesson 15.4: regression as projection ──

/** The least-squares parabola y = c + d·t + e·t² through five points with t = −2…2. */
export const parabola5: MathGenerator = {
  id: 'csmath.m15.parabola5',
  generate(p) {
    const ts = [-2, -1, 0, 1, 2];
    let ys: number[];
    do { ys = ts.map(() => p.int(-3, 6)); } while (consistent3(ts, ys));
    const a = ts.map((x) => [1, x, x * x]);
    const ref = solveQ(mul(tr(a), a), mv(tr(a), ys)).map(qs);
    return {
      vars: { pts: ts.map((x, i) => `$(${x},\\ ${ys[i]})$`).join(', ') },
      spec: { type: 'tuple', value: ref, tol: { abs: 0.01 }, mistakes: [] },
      sympy: { params: { ts, ys }, ref },
      difficulty: { steps: 5, magnitude: 6 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = [[1, t, t * t] for t in p['ts']]
    return V(ref) == lstsq(A, p['ys'])
`,
};
const consistent3 = (ts: number[], ys: number[]) => consistent(ts.map((x) => [1, x, x * x]), ys);

// ── the exam ──

export const examLs = lsSystem('csmath.m15.exam.ls', 4, 5);
export const examProjMat = projMat('csmath.m15.exam.proj-mat', 4);

/** Beyond the course: the circle x² + y² + Dx + Ey + F = 0 fitted to four points by least squares. */
export const examCircle: MathGenerator = {
  id: 'csmath.m15.exam.circle',
  generate(p) {
    let pts: number[][];
    do {
      const r = p.int(2, 3);
      pts = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([x, y]) => [x + p.int(-1, 1) * (x === 0 ? 1 : 0), y + p.int(-1, 1) * (y === 0 ? 1 : 0)]);
      if (p.int(0, 1)) pts = pts.map(([x, y]) => [x + 1, y]);
    } while (new Set(pts.map((x) => x.join())).size < 4 || circleConsistent(pts));
    const a = pts.map(([x, y]) => [x, y, 1]);
    const b = pts.map(([x, y]) => -(x * x + y * y));
    const ref = solveQ(mul(tr(a), a), mv(tr(a), b)).map(qs);
    return {
      vars: { pts: pts.map(([x, y]) => `$(${x},\\ ${y})$`).join(', ') },
      spec: { type: 'tuple', value: ref, tol: { abs: 0.01 }, mistakes: [] },
      sympy: { params: { pts }, ref },
      difficulty: { steps: 5, magnitude: 4 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = [[x, y, 1] for x, y in p['pts']]
    b = [-(x * x + y * y) for x, y in p['pts']]
    return V(ref) == lstsq(A, b)
`,
};
function circleConsistent(pts: number[][]) {
  const a = pts.map(([x, y]) => [x, y, 1]);
  const g = mul(tr(a), a);
  const d = g[0][0] * (g[1][1] * g[2][2] - g[1][2] * g[2][1]) - g[0][1] * (g[1][0] * g[2][2] - g[1][2] * g[2][0]) + g[0][2] * (g[1][0] * g[2][1] - g[1][1] * g[2][0]);
  if (d === 0) return true;
  return consistent(a, pts.map(([x, y]) => -(x * x + y * y)));
}

export const generators: MathGenerator[] = [projLine3, projMatLine, distLine2, gram32, lsSystem3, lsLine4, orthoCoords, gsStep, qrR, parabola5, examLs, examProjMat, examCircle];
