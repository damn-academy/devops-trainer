// Code tasks of module 14: the lab «Метод Гаусса» (csmath.m14.lab-gauss) —
// solving a square system by elimination with partial pivoting on plain
// Python lists, with a beginner starter that has gaps and an experienced one
// with only the signature — and the code task of the module exam, the rank of
// a matrix. The browser runner has no numpy (build/log-w2-b.md), so the
// comparison with numpy.linalg.solve from the plan is replaced by a reference
// solution on the same hidden systems, and structure rules keep the learner
// from handing the work to a library or to exact fractions, which would hide
// the loss of precision that pivoting prevents.

import { bi } from '../../../core/i18n';
import type { StructCheck, TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const NO_LIBS: StructCheck[] = [
  { rule: { import: 'numpy' }, must: false, say: bi('В этой лабораторной всё считается на обычных списках: numpy не нужен.', 'In this lab everything is computed on plain lists: numpy is not needed.') },
  { rule: { import: 'scipy' }, must: false, say: bi('Готовые функции scipy решают систему за вас.', 'Ready-made scipy functions solve the system for you.') },
  { rule: { import: 'fractions' }, must: false, say: bi('Точные дроби скрывают потерю точности, от которой защищает выбор главного элемента; считайте в обычных числах с плавающей точкой.', 'Exact fractions hide the loss of precision that pivoting protects from; compute with ordinary floating-point numbers.') },
  { rule: { import: 'decimal' }, must: false, say: bi('Считайте в обычных числах с плавающей точкой, без модуля decimal.', 'Compute with ordinary floating-point numbers, without the decimal module.') },
  { rule: 'loop', must: true, say: bi('Метод Гаусса — это циклы по столбцам и строкам; в решении их нет.', 'Gaussian elimination is loops over columns and rows; the solution has none.') },
];

const CLOSE = { close: { rel: 1e-6, abs: 1e-9 } } as const;

export const SOLVE_REF = `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        if abs(M[p][c]) < 1e-12:
            return None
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
`;

/** Random square systems 2…5 with entries from −9 to 9; such matrices are almost never singular. */
const GEN_SYS = 'def gen(rng, i):\n    n = rng.randint(2, 5)\n    A = [[rng.randint(-9, 9) for _ in range(n)] for _ in range(n)]\n    for k in range(n):\n        A[k][k] += 20 * rng.choice([-1, 1])\n    b = [rng.randint(-20, 20) for _ in range(n)]\n    return [A, b]\n';

const GAUSS_TESTS: TestSpec[] = [
  { kind: 'structure', id: 'rules', rules: NO_LIBS },
  {
    kind: 'values', id: 'solve', fn: 'solve', compare: CLOSE, cases: [
      { args: [[[2, 1], [1, 3]], [3, 5]], expect: [0.8, 1.4] },
      { args: [[[1, 1, 1], [2, 1, -1], [1, -1, 2]], [6, 1, 5]], expect: [1, 2, 3] },
      { args: [[[1, 1], [2, 2]], [1, 3]], expect: null },
      { args: [[[0, 1], [1, 0]], [2, 3]], expect: [3, 2], hidden: true },
      { args: [[[1, 1], [2, 2]], [1, 2]], expect: null, hidden: true },
      { args: [[[1, 2, 3], [2, 4, 7], [1, 1, 1]], [6, 13, 3]], expect: [1, 1, 1], hidden: true },
      { args: [[[1e-20, 1], [1, 1]], [1, 2]], expect: [1, 1], hidden: true },
      { args: [[[1, 1, 1], [1, -1, 1], [2, 0, 2]], [1, 1, 7]], expect: null, hidden: true },
    ],
  },
  { kind: 'property', id: 'solve-random', fn: 'solve', ref: SOLVE_REF, gen: GEN_SYS, count: 40, compare: CLOSE },
];

const GAUSS_PROMPT = bi(
  'Напишите функцию `solve(A, b)`, которая решает систему Ax = b методом Гаусса. A — квадратная матрица списком строк, b — список правых частей. Функция возвращает список x, если решение одно, и `None`, если решений нет или их бесконечно много. В каждом столбце выбирайте главным элементом строку с наибольшим по модулю коэффициентом и переставляйте её наверх: одна из скрытых систем начинается с коэффициента 10⁻²⁰, и без перестановки ответ получится неверным. Если наибольший коэффициент меньше 10⁻¹², столбец считается нулевым и система не имеет единственного решения. numpy, fractions и decimal не принимаются.',
  'Write a function `solve(A, b)` that solves the system Ax = b by Gaussian elimination. A is a square matrix given as a list of rows, b the list of right-hand sides. The function returns the list x when there is exactly one solution, and `None` when there are none or infinitely many. In every column choose as the pivot the row with the largest coefficient in absolute value and swap it to the top: one of the hidden systems starts with the coefficient 10⁻²⁰, and without the swap the answer comes out wrong. If the largest coefficient is below 10⁻¹², the column counts as zero and the system has no unique solution. numpy, fractions and decimal are not accepted.',
);

const NAIVE = `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        if abs(M[c][c]) < 1e-12:
            return None
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return x
`;

export const LAB_GAUSS_BEGINNER: CsTask = {
  id: 'csmath.m14.lab-gauss-b',
  title: bi('Метод Гаусса с выбором главного элемента', 'Gaussian elimination with partial pivoting'),
  prompt: GAUSS_PROMPT,
  starter: {
    ru: 'def solve(A, b):\n    n = len(A)\n    # расширенная матрица: к каждой строке A приписана правая часть\n    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]\n    for c in range(n):\n        # строка с наибольшим по модулю элементом в столбце c, начиная с c\n        p = max(range(c, n), key=lambda i: ...)\n        if abs(M[p][c]) < 1e-12:\n            return None\n        M[c], M[p] = M[p], M[c]\n        for i in range(c + 1, n):\n            k = ...                  # множитель, который обнулит M[i][c]\n            for j in range(c, n + 1):\n                M[i][j] -= k * M[c][j]\n    # обратный ход: снизу вверх\n    x = [0.0] * n\n    for i in range(n - 1, -1, -1):\n        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))\n        x[i] = ...\n    return x\n',
    en: 'def solve(A, b):\n    n = len(A)\n    # the augmented matrix: every row of A gets its right-hand side\n    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]\n    for c in range(n):\n        # the row with the largest absolute entry in column c, from row c down\n        p = max(range(c, n), key=lambda i: ...)\n        if abs(M[p][c]) < 1e-12:\n            return None\n        M[c], M[p] = M[p], M[c]\n        for i in range(c + 1, n):\n            k = ...                  # the factor that makes M[i][c] zero\n            for j in range(c, n + 1):\n                M[i][j] -= k * M[c][j]\n    # back substitution: from the bottom up\n    x = [0.0] * n\n    for i in range(n - 1, -1, -1):\n        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))\n        x[i] = ...\n    return x\n',
  },
  tests: GAUSS_TESTS,
  pass: [
    SOLVE_REF,
    `def solve(A, b):
    n = len(A)
    M = [[float(v) for v in row] + [float(r)] for row, r in zip(A, b)]
    for c in range(n):
        best = c
        for i in range(c + 1, n):
            if abs(M[i][c]) > abs(M[best][c]):
                best = i
        if abs(M[best][c]) < 1e-12:
            return None
        M[c], M[best] = M[best], M[c]
        piv = M[c][c]
        M[c] = [v / piv for v in M[c]]
        for i in range(n):
            if i != c:
                f = M[i][c]
                M[i] = [a - f * b2 for a, b2 in zip(M[i], M[c])]
    return [M[i][n] for i in range(n)]
`,
  ],
  fail: [
    NAIVE,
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
`,
    `def solve(A, b):
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        if abs(M[p][c]) < 1e-12:
            return None
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    return [M[i][n] / M[i][i] for i in range(n)]
`,
    `from fractions import Fraction

def solve(A, b):
    n = len(A)
    M = [[Fraction(v) for v in A[i]] + [Fraction(b[i])] for i in range(n)]
    for c in range(n):
        p = next((i for i in range(c, n) if M[i][c] != 0), None)
        if p is None:
            return None
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            k = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= k * M[c][j]
    x = [Fraction(0)] * n
    for i in range(n - 1, -1, -1):
        s = M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = s / M[i][i]
    return [float(v) for v in x]
`,
  ],
};

export const LAB_GAUSS_EXPERIENCED: CsTask = {
  ...LAB_GAUSS_BEGINNER,
  id: 'csmath.m14.lab-gauss-x',
  starter: 'def solve(A, b):\n    pass\n',
};

// ── exam: the rank of a matrix ──

const RANK_REF = `def rank(A):
    M = [list(map(float, row)) for row in A]
    m, n = len(M), len(M[0])
    r = 0
    for c in range(n):
        if r == m:
            break
        p = max(range(r, m), key=lambda i: abs(M[i][c]))
        if abs(M[p][c]) < 1e-9:
            continue
        M[r], M[p] = M[p], M[r]
        for i in range(r + 1, m):
            k = M[i][c] / M[r][c]
            for j in range(c, n):
                M[i][j] -= k * M[r][j]
        r += 1
    return r
`;

/** Random integer matrices of a chosen rank: a product of an m × r and an r × n matrix. */
const GEN_RANK = 'def gen(rng, i):\n    m = rng.randint(2, 5)\n    n = rng.randint(2, 5)\n    r = rng.randint(1, min(m, n))\n    B = [[rng.randint(-4, 4) for _ in range(r)] for _ in range(m)]\n    C = [[rng.randint(-4, 4) for _ in range(n)] for _ in range(r)]\n    A = [[sum(B[i][k] * C[k][j] for k in range(r)) for j in range(n)] for i in range(m)]\n    return [A]\n';

export const EXAM_RANK: CsTask = {
  id: 'csmath.exam.m14.rank',
  title: bi('Ранг матрицы', 'The rank of a matrix'),
  prompt: bi(
    'Напишите функцию `rank(A)`, которая возвращает ранг матрицы, заданной списком строк одинаковой длины (матрица не обязательно квадратная). Приведите матрицу к ступенчатому виду методом Гаусса с выбором главного элемента и посчитайте ненулевые строки; число по модулю меньше 10⁻⁹ считайте нулём. numpy не принимается.',
    'Write a function `rank(A)` that returns the rank of a matrix given as a list of rows of the same length (the matrix need not be square). Bring the matrix to echelon form by Gaussian elimination with partial pivoting and count the nonzero rows; treat a number below 10⁻⁹ in absolute value as zero. numpy is not accepted.',
  ),
  starter: 'def rank(A):\n    pass\n',
  tests: [
    { kind: 'structure', id: 'rules', rules: [NO_LIBS[0], NO_LIBS[1], NO_LIBS[4]] },
    {
      kind: 'values', id: 'rank', fn: 'rank', cases: [
        { args: [[[1, 2], [2, 4]]], expect: 1 },
        { args: [[[1, 0], [0, 1]]], expect: 2 },
        { args: [[[1, 2, 3, 4], [2, 4, 6, 8], [0, 1, 0, 1]]], expect: 2 },
        { args: [[[0, 0], [0, 0]]], expect: 0, hidden: true },
        { args: [[[0, 1, 2], [0, 2, 4], [1, 0, 0]]], expect: 2, hidden: true },
        { args: [[[1, 2], [3, 4], [5, 6]]], expect: 2, hidden: true },
      ],
    },
    { kind: 'property', id: 'rank-random', fn: 'rank', ref: RANK_REF, gen: GEN_RANK, count: 40 },
  ],
  pass: [
    RANK_REF,
    `def rank(A):
    rows = [list(map(float, r)) for r in A]
    count = 0
    cols = len(rows[0])
    for c in range(cols):
        pivot = None
        for i in range(count, len(rows)):
            if abs(rows[i][c]) > 1e-9 and (pivot is None or abs(rows[i][c]) > abs(rows[pivot][c])):
                pivot = i
        if pivot is None:
            continue
        rows[count], rows[pivot] = rows[pivot], rows[count]
        for i in range(len(rows)):
            if i != count:
                f = rows[i][c] / rows[count][c]
                rows[i] = [a - f * b for a, b in zip(rows[i], rows[count])]
        count += 1
    return count
`,
  ],
  fail: [
    'def rank(A):\n    return sum(1 for row in A if any(x != 0 for x in row))\n',
    'def rank(A):\n    return min(len(A), len(A[0]))\n',
    `def rank(A):
    M = [list(map(float, row)) for row in A]
    m, n = len(M), len(M[0])
    r = 0
    for c in range(min(m, n)):
        if abs(M[c][c]) < 1e-9:
            continue
        for i in range(c + 1, m):
            k = M[i][c] / M[c][c]
            for j in range(c, n):
                M[i][j] -= k * M[c][j]
        r += 1
    return r
`,
  ],
};

export const M14_TASKS: CsTask[] = [LAB_GAUSS_BEGINNER, LAB_GAUSS_EXPERIENCED, EXAM_RANK];
