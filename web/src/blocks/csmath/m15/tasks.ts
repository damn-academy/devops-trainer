// Code tasks of module 15: the lab «Наименьшие квадраты» (csmath.m15.lab-lstsq)
// — fitting a polynomial through the normal equations and through QR by
// modified Gram–Schmidt on plain Python lists — and the code task of the
// module exam, the matrix of the projection onto a line. The browser runner
// has no numpy (build/log-w2-b.md), so the comparison with numpy.linalg.lstsq
// from the plan is replaced by reference solutions on the same hidden data,
// and the effect the plan asks the lab to show, that QR keeps more precision
// on a polynomial of high degree, is checked by the residual of fit_qr on
// two such fits: the normal equations leave it about ten times larger.

import { bi } from '../../../core/i18n';
import type { StructCheck, TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const NO_LIBS: StructCheck[] = [
  { rule: { import: 'numpy' }, must: false, say: bi('В этой лабораторной всё считается на обычных списках: numpy не нужен.', 'In this lab everything is computed on plain lists: numpy is not needed.') },
  { rule: { import: 'scipy' }, must: false, say: bi('Готовые функции scipy решают задачу за вас.', 'Ready-made scipy functions solve the problem for you.') },
  { rule: { import: 'fractions' }, must: false, say: bi('Точные дроби скрывают потерю точности, которую лабораторная показывает; считайте в обычных числах с плавающей точкой.', 'Exact fractions hide the loss of precision the lab shows; compute with ordinary floating-point numbers.') },
  { rule: { import: 'decimal' }, must: false, say: bi('Считайте в обычных числах с плавающей точкой, без модуля decimal.', 'Compute with ordinary floating-point numbers, without the decimal module.') },
  { rule: 'loop', must: true, say: bi('Суммы, исключение и ортогонализация — это циклы; в решении их нет.', 'Sums, elimination and orthogonalisation are loops; the solution has none.') },
  { rule: { defines: 'fit_normal' }, must: true, say: bi('Нужна функция fit_normal(ts, ys, deg).', 'The function fit_normal(ts, ys, deg) is needed.') },
  { rule: { defines: 'fit_qr' }, must: true, say: bi('Нужна функция fit_qr(ts, ys, deg).', 'The function fit_qr(ts, ys, deg) is needed.') },
];

const CLOSE = { close: { rel: 1e-6, abs: 1e-6 } } as const;

export const LSTSQ_REF = `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x


def fit_normal(ts, ys, deg):
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = [[sum(row[i] * row[j] for row in A) for j in range(n)] for i in range(n)]
    h = [sum(row[i] * y for row, y in zip(A, ys)) for i in range(n)]
    return solve(G, h)


def fit_qr(ts, ys, deg):
    m, n = len(ts), deg + 1
    cols = [[float(t) ** k for t in ts] for k in range(n)]
    Q = []
    R = [[0.0] * n for _ in range(n)]
    for j in range(n):
        w = cols[j][:]
        for k in range(j):
            R[k][j] = sum(a * b for a, b in zip(Q[k], w))
            w = [a - R[k][j] * b for a, b in zip(w, Q[k])]
        R[j][j] = sum(a * a for a in w) ** 0.5
        Q.append([a / R[j][j] for a in w])
    c = [sum(a * y for a, y in zip(q, ys)) for q in Q]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (c[i] - sum(R[i][j] * x[j] for j in range(i + 1, n))) / R[i][i]
    return x
`;

const NORMAL_REF = `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x
\n\ndef fit_normal(ts, ys, deg):
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = [[sum(row[i] * row[j] for row in A) for j in range(n)] for i in range(n)]
    h = [sum(row[i] * y for row, y in zip(A, ys)) for i in range(n)]
    return solve(G, h)
`;
const QR_REF = `def fit_qr(ts, ys, deg):
    m, n = len(ts), deg + 1
    cols = [[float(t) ** k for t in ts] for k in range(n)]
    Q = []
    R = [[0.0] * n for _ in range(n)]
    for j in range(n):
        w = cols[j][:]
        for k in range(j):
            R[k][j] = sum(a * b for a, b in zip(Q[k], w))
            w = [a - R[k][j] * b for a, b in zip(w, Q[k])]
        R[j][j] = sum(a * a for a in w) ** 0.5
        Q.append([a / R[j][j] for a in w])
    c = [sum(a * y for a, y in zip(q, ys)) for q in Q]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (c[i] - sum(R[i][j] * x[j] for j in range(i + 1, n))) / R[i][i]
    return x
`;

/** Random small fits: 4…9 points with integer loads 0…8 and degree 1…3. */
const GEN_FIT = 'def gen(rng, i):\n    deg = rng.randint(1, 3)\n    m = rng.randint(deg + 2, 9)\n    ts = rng.sample(range(0, 9), m)\n    ys = [rng.randint(-20, 20) for _ in ts]\n    return [ts, ys, deg]\n';

/**
 * The effect of the lab: on a polynomial of degree 12 through 31 or 41 points of [0, 1] the residual of
 * fit_qr must stay below 10⁻⁸. Modified Gram–Schmidt gives about 3·10⁻⁹ or less, while the normal
 * equations give 10⁻⁷ and classical Gram–Schmidt 10⁻⁵ (measured, build/log-w2-b.md).
 */
const RESIDUAL = "import math\ndef check(args, got, expect):\n    ts, ys, deg = args\n    if not isinstance(got, (list, tuple)) or len(got) != deg + 1:\n        return 'нужен список из ' + str(deg + 1) + ' коэффициентов / expected a list of ' + str(deg + 1) + ' coefficients'\n    r = math.sqrt(sum((sum(c * t ** k for k, c in enumerate(got)) - y) ** 2 for t, y in zip(ts, ys)))\n    if r < 1e-8:\n        return True\n    return 'невязка ' + format(r, '.1e') + ', больше 1e-8: точность теряется по дороге / the residual is ' + format(r, '.1e') + ', above 1e-8: precision is lost on the way'\n";

const T31 = Array.from({ length: 31 }, (_, i) => i / 30);
const T41 = Array.from({ length: 41 }, (_, i) => i / 40);
const COS = T31.map((t) => Math.cos(4 * t) + 0.3 * t);
const INV = T41.map((t) => 1 / (1 + t));

const LSTSQ_TESTS: TestSpec[] = [
  { kind: 'structure', id: 'rules', rules: NO_LIBS },
  {
    kind: 'values', id: 'normal', fn: 'fit_normal', compare: CLOSE, cases: [
      { args: [[0, 1, 2, 3], [1, 3, 2, 5], 1], expect: [1.1, 1.1] },
      { args: [[1, 2, 3, 4, 5, 6], [3, 4, 4, 6, 7, 6], 1], expect: [2.4, 0.742857142857143] },
      { args: [[-2, -1, 0, 1, 2], [4, 1, 0, 1, 4], 2], expect: [0, 0, 1], hidden: true },
      { args: [[-1, 0, 1, 2], [2, 0, 1, 5], 2], expect: [0, -0.5, 1.5], hidden: true },
    ],
  },
  {
    kind: 'values', id: 'qr', fn: 'fit_qr', compare: CLOSE, cases: [
      { args: [[0, 1, 2, 3], [1, 3, 2, 5], 1], expect: [1.1, 1.1] },
      { args: [[-2, -1, 0, 1, 2], [4, 1, 0, 1, 4], 2], expect: [0, 0, 1], hidden: true },
      { args: [[-1, 0, 1, 2], [2, 0, 1, 5], 2], expect: [0, -0.5, 1.5], hidden: true },
    ],
  },
  { kind: 'property', id: 'normal-random', fn: 'fit_normal', ref: NORMAL_REF, gen: GEN_FIT, count: 30, compare: CLOSE },
  { kind: 'property', id: 'qr-random', fn: 'fit_qr', ref: QR_REF, gen: GEN_FIT, count: 30, compare: CLOSE },
  {
    kind: 'values', id: 'qr-precision', fn: 'fit_qr', compare: { checker: RESIDUAL }, cases: [
      { args: [T31, COS, 12], expect: 0 },
      { args: [T41, INV, 12], expect: 0, hidden: true },
    ],
  },
];

const LSTSQ_PROMPT = bi(
  'Напишите две функции, которые подбирают многочлен $y = c_0 + c_1 t + \\dots + c_d t^d$ по точкам методом наименьших квадратов и возвращают список коэффициентов $[c_0, c_1, \\dots, c_d]$. Функция `fit_normal(ts, ys, deg)` составляет нормальные уравнения $A^T A c = A^T y$, где в строке матрицы $A$ стоят степени $1, t, t^2, \\dots$, и решает их методом Гаусса из прошлого модуля. Функция `fit_qr(ts, ys, deg)` строит QR-разложение $A$ модифицированным процессом Грама — Шмидта: проекцию на очередной $q_k$ вычитают из уже обновлённого остатка $w$, а не из исходного столбца. Затем она решает треугольную систему $Rc = Q^T y$ обратным ходом. Последняя проверка подбирает многочлен 12-й степени по точкам отрезка [0, 1] и требует, чтобы невязка fit_qr была меньше $10^{-8}$: нормальные уравнения на этих данных теряют точность. numpy, scipy, fractions и decimal не принимаются.',
  'Write two functions that fit the polynomial $y = c_0 + c_1 t + \\dots + c_d t^d$ to points by least squares and return the list of coefficients $[c_0, c_1, \\dots, c_d]$. The function `fit_normal(ts, ys, deg)` builds the normal equations $A^T A c = A^T y$, where a row of the matrix $A$ holds the powers $1, t, t^2, \\dots$, and solves them by Gaussian elimination from the previous module. The function `fit_qr(ts, ys, deg)` builds the QR decomposition of $A$ by the modified Gram–Schmidt process: the projection on the next $q_k$ is subtracted from the rest $w$ already updated, not from the original column. Then it solves the triangular system $Rc = Q^T y$ by back substitution. The last check fits a polynomial of degree 12 to points of the interval [0, 1] and requires the residual of fit_qr to be below $10^{-8}$: the normal equations lose precision on these data. numpy, scipy, fractions and decimal are not accepted.',
);

const BEGINNER_RU = `# метод Гаусса из лабораторной прошлого модуля\ndef solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x


def fit_normal(ts, ys, deg):
    # строка матрицы A: 1, t, t², …, t^deg
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = ...   # AᵀA: элемент (i, j) — сумма row[i] * row[j] по всем строкам
    h = ...   # Aᵀy: элемент i — сумма row[i] * y
    return solve(G, h)


def fit_qr(ts, ys, deg):
    n = deg + 1
    cols = [[float(t) ** k for t in ts] for k in range(n)]   # столбцы A
    Q = []
    R = [[0.0] * n for _ in range(n)]
    for j in range(n):
        w = cols[j][:]
        for k in range(j):
            R[k][j] = ...   # скалярное произведение Q[k] и уже обновлённого w
            w = [a - R[k][j] * b for a, b in zip(w, Q[k])]
        R[j][j] = ...       # длина w
        Q.append([a / R[j][j] for a in w])
    c = [sum(a * y for a, y in zip(q, ys)) for q in Q]   # Qᵀy
    # обратный ход: R — верхняя треугольная
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = ...
    return x
`;

const BEGINNER_EN = `# Gaussian elimination from the lab of the previous module\ndef solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x


def fit_normal(ts, ys, deg):
    # a row of the matrix A: 1, t, t², …, t^deg
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = ...   # AᵀA: the entry (i, j) is the sum of row[i] * row[j] over all rows
    h = ...   # Aᵀy: the entry i is the sum of row[i] * y
    return solve(G, h)


def fit_qr(ts, ys, deg):
    n = deg + 1
    cols = [[float(t) ** k for t in ts] for k in range(n)]   # the columns of A
    Q = []
    R = [[0.0] * n for _ in range(n)]
    for j in range(n):
        w = cols[j][:]
        for k in range(j):
            R[k][j] = ...   # the dot product of Q[k] and the w already updated
            w = [a - R[k][j] * b for a, b in zip(w, Q[k])]
        R[j][j] = ...       # the length of w
        Q.append([a / R[j][j] for a in w])
    c = [sum(a * y for a, y in zip(q, ys)) for q in Q]   # Qᵀy
    # back substitution: R is upper triangular
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = ...
    return x
`;

export const LAB_LSTSQ_BEGINNER: CsTask = {
  id: 'csmath.m15.lab-lstsq-b',
  title: bi('Наименьшие квадраты: нормальные уравнения и QR', 'Least squares: the normal equations and QR'),
  prompt: LSTSQ_PROMPT,
  starter: { ru: BEGINNER_RU, en: BEGINNER_EN },
  tests: LSTSQ_TESTS,
  pass: [
    LSTSQ_REF,
    `def fit_normal(ts, ys, deg):
    n = deg + 1
    p = [sum(float(t) ** k for t in ts) for k in range(2 * n - 1)]
    G = [[p[i + j] for j in range(n)] for i in range(n)]
    h = [sum(y * float(t) ** i for t, y in zip(ts, ys)) for i in range(n)]
    M = [G[i] + [h[i]] for i in range(n)]
    for c in range(n):
        best = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[best] = M[best], M[c]
        piv = M[c][c]
        M[c] = [v / piv for v in M[c]]
        for r in range(n):
            if r != c:
                f = M[r][c]
                M[r] = [a - f * b for a, b in zip(M[r], M[c])]
    return [M[i][n] for i in range(n)]


def fit_qr(ts, ys, deg):
    n = deg + 1
    V = [[float(t) ** k for t in ts] for k in range(n)] + [[float(y) for y in ys]]
    R = [[0.0] * (n + 1) for _ in range(n + 1)]
    for j in range(n + 1):
        norm = sum(v * v for v in V[j]) ** 0.5
        R[j][j] = norm
        if j == n:
            break
        V[j] = [v / norm for v in V[j]]
        for k in range(j + 1, n + 1):
            R[j][k] = sum(a * b for a, b in zip(V[j], V[k]))
            V[k] = [b - R[j][k] * a for a, b in zip(V[j], V[k])]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (R[i][n] - sum(R[i][j] * x[j] for j in range(i + 1, n))) / R[i][i]
    return x
`,
  ],
  fail: [
    // Classical Gram–Schmidt: the projection is taken of the original column, and orthogonality is lost.
    `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x


def fit_normal(ts, ys, deg):
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = [[sum(row[i] * row[j] for row in A) for j in range(n)] for i in range(n)]
    h = [sum(row[i] * y for row, y in zip(A, ys)) for i in range(n)]
    return solve(G, h)


def fit_qr(ts, ys, deg):
    m, n = len(ts), deg + 1
    cols = [[float(t) ** k for t in ts] for k in range(n)]
    Q = []
    R = [[0.0] * n for _ in range(n)]
    for j in range(n):
        w = cols[j][:]
        for k in range(j):
            R[k][j] = sum(a * b for a, b in zip(Q[k], cols[j]))
            w = [a - R[k][j] * b for a, b in zip(w, Q[k])]
        R[j][j] = sum(a * a for a in w) ** 0.5
        Q.append([a / R[j][j] for a in w])
    c = [sum(a * y for a, y in zip(q, ys)) for q in Q]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (c[i] - sum(R[i][j] * x[j] for j in range(i + 1, n))) / R[i][i]
    return x
`,
    // QR is not built at all: fit_qr repeats the normal equations.
    `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x


def fit_normal(ts, ys, deg):
    A = [[float(t) ** k for k in range(deg + 1)] for t in ts]
    n = deg + 1
    G = [[sum(row[i] * row[j] for row in A) for j in range(n)] for i in range(n)]
    h = [sum(row[i] * y for row, y in zip(A, ys)) for i in range(n)]
    return solve(G, h)


def fit_qr(ts, ys, deg):
    return fit_normal(ts, ys, deg)
`,
    // Interpolation through the first deg + 1 points instead of least squares.
    `def fit_normal(ts, ys, deg):
    n = deg + 1
    M = [[float(ts[i]) ** k for k in range(n)] + [float(ys[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        M[c], M[p] = M[p], M[c]
        for i in range(n):
            if i != c:
                f = M[i][c] / M[c][c]
                M[i] = [a - f * b for a, b in zip(M[i], M[c])]
    return [M[i][n] / M[i][i] for i in range(n)]


def fit_qr(ts, ys, deg):
    return fit_normal(ts, ys, deg)
`,
    `import numpy as np


def fit_normal(ts, ys, deg):
    A = np.vander(ts, deg + 1, increasing=True)
    return list(np.linalg.solve(A.T @ A, A.T @ np.array(ys, dtype=float)))


def fit_qr(ts, ys, deg):
    A = np.vander(ts, deg + 1, increasing=True)
    return list(np.linalg.lstsq(A, np.array(ys, dtype=float), rcond=None)[0])
`,
  ],
};

export const LAB_LSTSQ_EXPERIENCED: CsTask = {
  ...LAB_LSTSQ_BEGINNER,
  id: 'csmath.m15.lab-lstsq-x',
  starter: 'def fit_normal(ts, ys, deg):\n    pass\n\n\ndef fit_qr(ts, ys, deg):\n    pass\n',
};

// ── exam: the matrix of the projection onto a line ──

const PROJ_REF = `def proj_matrix(a):
    s = sum(x * x for x in a)
    return [[a[i] * a[j] / s for j in range(len(a))] for i in range(len(a))]
`;

const GEN_PROJ = 'def gen(rng, i):\n    n = rng.randint(2, 4)\n    a = [rng.randint(-5, 5) for _ in range(n)]\n    if all(x == 0 for x in a):\n        a[0] = 1\n    return [a]\n';

export const EXAM_PROJ: CsTask = {
  id: 'csmath.exam.m15.proj-matrix',
  title: bi('Матрица проекции на прямую', 'The matrix of the projection onto a line'),
  prompt: bi(
    'Напишите функцию `proj_matrix(a)`, которая по ненулевому вектору a (список чисел длины n) возвращает матрицу $P = \\frac{a a^T}{a^T a}$ размера n × n списком строк: умножение на неё даёт проекцию любого вектора на прямую, натянутую на a. numpy не принимается.',
    'Write a function `proj_matrix(a)` that, given a nonzero vector a (a list of n numbers), returns the n × n matrix $P = \\frac{a a^T}{a^T a}$ as a list of rows: multiplying by it gives the projection of any vector onto the line spanned by a. numpy is not accepted.',
  ),
  starter: 'def proj_matrix(a):\n    pass\n',
  tests: [
    { kind: 'structure', id: 'rules', rules: [NO_LIBS[0], NO_LIBS[1]] },
    {
      kind: 'values', id: 'proj', fn: 'proj_matrix', compare: CLOSE, cases: [
        { args: [[1, 0]], expect: [[1, 0], [0, 0]] },
        { args: [[1, 1]], expect: [[0.5, 0.5], [0.5, 0.5]] },
        { args: [[1, 2, 2]], expect: [[1 / 9, 2 / 9, 2 / 9], [2 / 9, 4 / 9, 4 / 9], [2 / 9, 4 / 9, 4 / 9]] },
        { args: [[3, -4]], expect: [[9 / 25, -12 / 25], [-12 / 25, 16 / 25]], hidden: true },
        { args: [[0, 0, 2]], expect: [[0, 0, 0], [0, 0, 0], [0, 0, 1]], hidden: true },
      ],
    },
    { kind: 'property', id: 'proj-random', fn: 'proj_matrix', ref: PROJ_REF, gen: GEN_PROJ, count: 40, compare: CLOSE },
  ],
  pass: [
    PROJ_REF,
    `def proj_matrix(a):
    n = len(a)
    norm2 = 0
    for x in a:
        norm2 += x * x
    P = []
    for i in range(n):
        row = []
        for j in range(n):
            row.append(a[i] * a[j] / norm2)
        P.append(row)
    return P
`,
  ],
  fail: [
    'def proj_matrix(a):\n    return [[x * y for y in a] for x in a]\n',
    'def proj_matrix(a):\n    s = sum(x * x for x in a) ** 0.5\n    return [[x * y / s for y in a] for x in a]\n',
    'def proj_matrix(a):\n    n = len(a)\n    return [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]\n',
  ],
};

export const M15_TASKS: CsTask[] = [LAB_LSTSQ_BEGINNER, LAB_LSTSQ_EXPERIENCED, EXAM_PROJ];
