// Problem generators of the built lessons of module 16: eigenvalues,
// eigenvectors and the characteristic polynomial of a 2 × 2 matrix, the
// eigen decomposition of a symmetric matrix, the value of a quadratic form and
// the bound of positive definiteness, singular values and the storage of a
// low-rank picture, the condition number and the error bound it gives. Each
// picks parameters from a seed, computes the reference exactly and carries a
// SymPy check (tests/mathcheck-gen.test.ts, tests/mathcheck-sympy.shared.ts).

import { bi, pluralRu } from '../../../../core/i18n';
import type { MathGenerator } from '../../../../engine/mathcheck/gen';
import type { Pick } from '../../../../engine/mathcheck/rng';
import { frac } from '../../m13/problems/vectors';

type Mx = number[][];
const tm = (a: Mx) => `\\begin{pmatrix} ${a.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const av = (v: (number | string)[]) => `(${v.join(', ')})`;
const mm = (a: Mx, b: Mx): Mx => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
const maxAbs = (a: Mx) => Math.max(...a.flat().map(Math.abs));

/**
 * A 2 × 2 integer matrix with integer eigenvalues l1 ≠ l2: A = P D P⁻¹ with
 * P = [1 s; t 1+st], det P = 1, so P⁻¹ is an integer matrix too. The columns
 * of P are the eigenvectors.
 */
function similar(p: Pick): { a: Mx; l: [number, number]; v: [number[], number[]] } {
  for (;;) {
    const l1 = p.int(-3, 4), l2 = p.intNot(-3, 4, [l1]);
    const s = p.int(-1, 1), t = p.int(-1, 1);
    if (s === 0 && t === 0) continue;
    const P = [[1, s], [t, 1 + s * t]], Pi = [[1 + s * t, -s], [-t, 1]];
    const a = mm(mm(P, [[l1, 0], [0, l2]]), Pi);
    if (maxAbs(a) > 9) continue;
    return { a, l: [l1, l2], v: [[1, t], [s, 1 + s * t]] };
  }
}

const PY = `
def M(rows):
    return sp.Matrix([[sp.sympify(x) for x in r] for r in rows])
`;

// ── lesson «Собственные векторы и собственные значения» ──

export const eigvals2: MathGenerator = {
  id: 'csmath.m16.eigvals2',
  generate(p) {
    const { a, l } = similar(p);
    const ref = [String(Math.min(...l)), String(Math.max(...l))];
    const diag = [a[0][0], a[1][1]].sort((x, y) => x - y);
    const same = diag[0] === Number(ref[0]) && diag[1] === Number(ref[1]);
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'set', value: ref, mistakes: same || diag[0] === diag[1] ? [] : [{ id: 'diag', answer: `{${diag.join(', ')}}`, why: bi('Это элементы диагонали. Собственные значения равны им только у треугольной матрицы; в общем случае это корни уравнения λ² − (a + d)λ + (ad − bc) = 0.', 'These are the diagonal entries. They are the eigenvalues only for a triangular matrix; in general the eigenvalues are the roots of λ² − (a + d)λ + (ad − bc) = 0.') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 3, magnitude: Math.max(4, maxAbs(a)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    ev = sp.Matrix(p['a']).eigenvals()
    return set(ev.keys()) == set(sp.sympify(x) for x in ref)
`,
};

export const eigvec2: MathGenerator = {
  id: 'csmath.m16.eigvec2',
  generate(p) {
    const { a, l, v } = similar(p);
    const k = p.int(0, 1);
    const ref = v[k].map(String), other = v[1 - k];
    return {
      vars: { A: `$A = ${tm(a)}$`, l: `$\\lambda = ${l[k]}$` },
      spec: { type: 'eigenvector', matrix: a.map((r) => r.map(String)), eigenvalue: String(l[k]), mistakes: [{ id: 'other', answer: av(other), why: bi(`Это собственный вектор для другого собственного значения, ${l[1 - k]}. Для λ = ${l[k]} решите (A − λI)v = 0.`, `This is the eigenvector for the other eigenvalue, ${l[1 - k]}. For λ = ${l[k]} solve (A − λI)v = 0.`) }] },
      sympy: { params: { a, l: l[k] }, ref },
      difficulty: { steps: 3, magnitude: Math.max(4, maxAbs(a)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    v = sp.Matrix([sp.sympify(x) for x in ref])
    return v != sp.zeros(2, 1) and A * v == p['l'] * v
`,
};

export const charpoly2: MathGenerator = {
  id: 'csmath.m16.charpoly2',
  generate(p) {
    let a: Mx;
    do { a = [[p.int(-4, 4), p.int(-4, 4)], [p.int(-4, 4), p.int(-4, 4)]]; } while (a[0][0] + a[1][1] === 0 || a[0][1] * a[1][0] === 0);
    const tr = a[0][0] + a[1][1], dt = a[0][0] * a[1][1] - a[0][1] * a[1][0];
    const wrongDet = a[0][0] * a[1][1] + a[0][1] * a[1][0];
    const ref = [String(tr), String(dt)];
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'tuple', value: ref, mistakes: wrongDet === dt ? [] : [{ id: 'det-sign', answer: av([tr, wrongDet]), why: bi('Определитель равен ad − bc, а не ad + bc: произведение побочной диагонали вычитают.', 'The determinant is ad − bc, not ad + bc: the product of the other diagonal is subtracted.') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 2, magnitude: 4 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    lam = sp.Symbol('lam')
    t, d = [sp.sympify(x) for x in ref]
    return sp.expand(A.charpoly(lam).as_expr() - (lam**2 - t*lam + d)) == 0
`,
};

// ── lesson «Симметричные матрицы и спектральная теорема» ──

const DIRS: [number, number][] = [[1, 1], [1, -1], [1, 2], [2, 1], [1, -2], [2, -1]];

/** A symmetric integer matrix with the eigenvector u = (p, q) for l1 and the perpendicular w = (−q, p) for l2: A = l2·I + (l1 − l2) u uᵀ / |u|². */
function symmetric(pk: Pick): { a: Mx; u: [number, number]; l: [number, number] } {
  for (;;) {
    const u = pk.one(DIRS);
    const n = u[0] * u[0] + u[1] * u[1];
    const l2 = pk.int(-3, 3), l1 = l2 + n * pk.one([1, -1]);
    const k = (l1 - l2) / n;
    const a = [[l2 + k * u[0] * u[0], k * u[0] * u[1]], [k * u[0] * u[1], l2 + k * u[1] * u[1]]];
    if (maxAbs(a) > 9) continue;
    return { a, u, l: [l1, l2] };
  }
}

export const symOther: MathGenerator = {
  id: 'csmath.m16.sym-other',
  generate(pk) {
    const { a, u, l } = symmetric(pk);
    const w = [-u[1], u[0]];
    const swapped = [u[1], u[0]];
    const perp = u[0] * swapped[0] + u[1] * swapped[1] === 0 || u[0] === u[1];
    return {
      vars: { A: `$A = ${tm(a)}$`, u: `$u = ${av(u)}$`, l1: `$\\lambda_1 = ${l[0]}$` },
      spec: { type: 'eigenvector', matrix: a.map((r) => r.map(String)), eigenvalue: String(l[1]), mistakes: perp ? [] : [{ id: 'swap', answer: av(swapped), why: bi('Переставить координаты мало: второй собственный вектор симметричной матрицы перпендикулярен первому, и у (p, q) перпендикулярен (−q, p).', 'Swapping the coordinates is not enough: the second eigenvector of a symmetric matrix is perpendicular to the first, and (p, q) is perpendicular to (−q, p).') }] },
      sympy: { params: { a, l2: l[1] }, ref: w.map(String) },
      difficulty: { steps: 2, magnitude: Math.max(3, maxAbs(a)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    v = sp.Matrix([sp.sympify(x) for x in ref])
    return v != sp.zeros(2, 1) and A * v == p['l2'] * v and A == A.T
`,
};

export const symEigvals: MathGenerator = {
  id: 'csmath.m16.sym-eigvals',
  generate(pk) {
    const { a, l } = symmetric(pk);
    const ref = [String(Math.min(...l)), String(Math.max(...l))];
    const diag = [a[0][0], a[1][1]].sort((x, y) => x - y);
    const same = diag[0] === Number(ref[0]) && diag[1] === Number(ref[1]);
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'set', value: ref, mistakes: same || diag[0] === diag[1] ? [] : [{ id: 'diag', answer: `{${diag.join(', ')}}`, why: bi('Это диагональ матрицы. Собственные значения — корни λ² − (a + d)λ + (ad − b²) = 0; их сумма равна a + d, а произведение — ad − b².', 'This is the diagonal of the matrix. The eigenvalues are the roots of λ² − (a + d)λ + (ad − b²) = 0; their sum is a + d and their product ad − b².') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 3, magnitude: Math.max(3, maxAbs(a)) },
    };
  },
  python: `${PY}
def verify(p, ref):
    ev = sp.Matrix(p['a']).eigenvals()
    return set(ev.keys()) == set(sp.sympify(x) for x in ref)
`,
};

// ── lesson «Положительная определённость и квадратичные формы» ──

export const qformValue: MathGenerator = {
  id: 'csmath.m16.qform-value',
  generate(pk) {
    const a = pk.int(-3, 4), b = pk.intNot(-3, 3, [0]), d = pk.int(-3, 4);
    const x = [pk.intNot(-3, 3, [0]), pk.intNot(-3, 3, [0])];
    const ref = String(a * x[0] * x[0] + 2 * b * x[0] * x[1] + d * x[1] * x[1]);
    const wrong = String(a * x[0] * x[0] + b * x[0] * x[1] + d * x[1] * x[1]);
    return {
      vars: { A: `$A = ${tm([[a, b], [b, d]])}$`, x: `$x = ${av(x)}$` },
      spec: { type: 'number', value: ref, exact: true, mistakes: [{ id: 'one-b', answer: wrong, why: bi('Элемент b стоит в матрице дважды, над диагональю и под ней, поэтому в xᵀAx смешанный член равен 2b·x₁x₂.', 'The entry b appears in the matrix twice, above and below the diagonal, so the mixed term of xᵀAx is 2b·x₁x₂.') }] },
      sympy: { params: { a: [[a, b], [b, d]], x }, ref },
      difficulty: { steps: 3, magnitude: 4 },
    };
  },
  python: `${PY}
def verify(p, ref):
    A, x = sp.Matrix(p['a']), sp.Matrix(p['x'])
    return (x.T * A * x)[0] == sp.sympify(ref)
`,
};

export const pdBound: MathGenerator = {
  id: 'csmath.m16.pd-bound',
  generate(pk) {
    let a: number, d: number;
    do { a = pk.int(1, 6); d = pk.int(1, 6); } while (a * d < 4);
    const ad = a * d;
    // The largest integer b with b² < ad.
    let b = Math.floor(Math.sqrt(ad));
    if (b * b === ad) b -= 1;
    const square = Number.isInteger(Math.sqrt(ad));
    return {
      vars: { a: `$a = ${a}$`, d: `$d = ${d}$` },
      spec: { type: 'number', value: String(b), exact: true, mistakes: square ? [{ id: 'le', answer: String(b + 1), why: bi(`При b = ${b + 1} получается ad − b² = 0: одно собственное значение равно нулю, и форма на его направлении обращается в ноль. Положительная определённость требует строгого неравенства.`, `With b = ${b + 1}, ad − b² = 0: one eigenvalue is zero, and the form vanishes along its direction. Positive definiteness needs a strict inequality.`) }] : [] },
      sympy: { params: { a, d }, ref: String(b) },
      difficulty: { steps: 2, magnitude: 6 },
    };
  },
  python: `
def verify(p, ref):
    b = sp.sympify(ref)
    ok = lambda c: sp.Matrix([[p['a'], c], [c, p['d']]]).is_positive_definite
    return ok(b) and not ok(b + 1)
`,
};

// ── lesson «SVD» ──

const TRIPLES: [number, number][] = [[3, 4], [4, 3], [3, -4], [4, -3]];

/** A matrix with perpendicular columns k·(p, q) and m·(−q, p): its singular values are 5|k| and 5|m|. */
function orthoCols(pk: Pick): { a: Mx; s: [number, number] } {
  const [pp, q] = pk.one(TRIPLES);
  const k = pk.intNot(-3, 3, [0]);
  let m = pk.intNot(-3, 3, [0]);
  while (Math.abs(m) === Math.abs(k)) m = pk.intNot(-3, 3, [0]);
  const a = [[k * pp, -m * q], [k * q, m * pp]];
  return { a: pk.int(0, 1) ? a : [a[1], a[0]], s: [5 * Math.abs(k), 5 * Math.abs(m)] };
}

export const singular2: MathGenerator = {
  id: 'csmath.m16.singular2',
  generate(pk) {
    const { a, s } = orthoCols(pk);
    const ref = [String(Math.min(...s)), String(Math.max(...s))];
    const diag = [Math.abs(a[0][0]), Math.abs(a[1][1])].sort((x, y) => x - y);
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'set', value: ref, mistakes: diag[0] === Number(ref[0]) && diag[1] === Number(ref[1]) ? [] : [{ id: 'diag', answer: `{${diag.join(', ')}}`, why: bi('Это модули диагональных элементов. Сингулярные числа — корни собственных значений AᵀA; у этой матрицы столбцы перпендикулярны, и σ равны длинам столбцов.', 'These are the absolute values of the diagonal entries. The singular values are the square roots of the eigenvalues of AᵀA; here the columns are perpendicular, and the σ equal the lengths of the columns.') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 3, magnitude: Math.max(...s) },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    sv = set(sp.sqrt(x) for x in (A.T * A).eigenvals().keys())
    return sv == set(sp.sympify(x) for x in ref)
`,
};

export const storage: MathGenerator = {
  id: 'csmath.m16.storage',
  generate(pk) {
    const m = 100 * pk.int(2, 9), n = 100 * pk.int(2, 9), k = pk.int(5, 40);
    const ref = String(k * (m + n + 1));
    return {
      vars: { m: `${m}`, n: `${n}`, k: `${k}`, kn: pluralRu(k, ['слагаемого', 'слагаемых', 'слагаемых']) },
      spec: { type: 'number', value: ref, exact: true, mistakes: [{ id: 'no-sigma', answer: String(k * (m + n)), why: bi('Кроме столбца uᵢ и строки vᵢᵀ каждое слагаемое хранит число σᵢ: на слагаемое приходится m + n + 1 чисел.', 'Besides the column uᵢ and the row vᵢᵀ, each term stores the number σᵢ: a term takes m + n + 1 numbers.') }] },
      sympy: { params: { m, n, k }, ref },
      difficulty: { steps: 2, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.sympify(ref) == p['k'] * (p['m'] + p['n'] + 1)
`,
};

// ── lesson «Число обусловленности и численная устойчивость» ──

export const condOrtho: MathGenerator = {
  id: 'csmath.m16.cond-ortho',
  generate(pk) {
    const { a, s } = orthoCols(pk);
    const ref = frac(Math.max(...s), Math.min(...s));
    const det = String(Math.abs(a[0][0] * a[1][1] - a[0][1] * a[1][0]));
    return {
      vars: { A: `$A = ${tm(a)}$` },
      spec: { type: 'number', value: ref, tol: { abs: 1e-3 }, mistakes: det === ref ? [] : [{ id: 'det', answer: det, why: bi('Это |det A| = σ₁σ₂, произведение сингулярных чисел. Число обусловленности — их отношение σ₁/σ₂.', 'This is |det A| = σ₁σ₂, the product of the singular values. The condition number is their ratio σ₁/σ₂.') }] },
      sympy: { params: { a }, ref },
      difficulty: { steps: 3, magnitude: Math.max(...s) },
    };
  },
  python: `${PY}
def verify(p, ref):
    A = sp.Matrix(p['a'])
    sv = sorted(sp.sqrt(x) for x in (A.T * A).eigenvals().keys())
    return sp.simplify(sv[-1] / sv[0] - sp.sympify(ref)) == 0
`,
};

export const errBound: MathGenerator = {
  id: 'csmath.m16.err-bound',
  generate(pk) {
    const kappa = pk.one([10, 20, 50, 100, 200, 500]);
    const pct = pk.one([1, 2, 5, 10]);
    const ref = String((kappa * pct) / 100);
    return {
      vars: { k: `${kappa}`, e: `${pct} %` },
      spec: { type: 'number', value: ref, percent: true, tol: { rel: 1e-6 }, mistakes: [{ id: 'divide', answer: String(pct / 100 / kappa), why: bi('Число обусловленности умножает относительную ошибку данных, а не делит её: ‖Δx‖/‖x‖ ≤ κ · ‖Δb‖/‖b‖.', 'The condition number multiplies the relative error of the data, it does not divide it: ‖Δx‖/‖x‖ ≤ κ · ‖Δb‖/‖b‖.') }] },
      sympy: { params: { k: kappa, e: pct }, ref },
      difficulty: { steps: 1, magnitude: 3 },
    };
  },
  python: `
def verify(p, ref):
    return sp.nsimplify(sp.sympify(ref)) == sp.Integer(p['k']) * sp.Integer(p['e']) / 100
`,
};

export const generators: MathGenerator[] = [eigvals2, eigvec2, charpoly2, symOther, symEigvals, qformValue, pdBound, singular2, storage, condOrtho, errBound];
