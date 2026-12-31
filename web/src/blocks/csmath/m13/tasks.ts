// Code tasks of module 13: the lab «Векторы без библиотек»
// (csmath.m13.lab-vectors) — the dot product and three norms, then the
// nearest product by cosine similarity — each with a beginner starter that
// has gaps and an experienced starter with only the signatures, and the code
// task of the module exam. The browser runner of the course has no numpy
// (build/log-w2-b.md), so the lab works on plain Python lists, and structure
// rules keep the learner from handing the work to a library. The course test
// runs every reference (must pass), every wrong solution (must fail) and
// every starter (must fail) on real Python.

import { bi } from '../../../core/i18n';
import type { StructCheck, TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const NO_LIBS: StructCheck[] = [
  { rule: { import: 'numpy' }, must: false, say: bi('В этой лабораторной всё считается на обычных списках: numpy не нужен.', 'In this lab everything is computed on plain lists: numpy is not needed.') },
  { rule: { import: 'scipy' }, must: false, say: bi('Готовые функции scipy делают за вас то, что здесь нужно написать самому.', 'Ready-made scipy functions do for you what you need to write yourself here.') },
  { rule: { call: 'math.hypot' }, must: false, say: bi('`math.hypot` считает длину за вас; посчитайте её из суммы квадратов.', '`math.hypot` computes the length for you; compute it from the sum of squares.') },
  { rule: { call: 'math.dist' }, must: false, say: bi('`math.dist` считает расстояние за вас; здесь его нужно написать самому.', '`math.dist` computes the distance for you; here you write it yourself.') },
  { rule: { call: 'math.sumprod' }, must: false, say: bi('`math.sumprod` и есть скалярное произведение; напишите его сами.', '`math.sumprod` is the dot product itself; write it yourself.') },
];

const CLOSE = { close: { rel: 1e-9, abs: 1e-12 } } as const;

/** Random vectors: 2–8 coordinates from −5 to 5 with three decimals. */
const GEN_VEC = 'def gen(rng, i):\n    n = rng.randint(2, 8)\n    return [[round(rng.uniform(-5, 5), 3) for _ in range(n)]]\n';
const GEN_PAIR = 'def gen(rng, i):\n    n = rng.randint(2, 8)\n    return [[round(rng.uniform(-5, 5), 3) for _ in range(n)], [round(rng.uniform(-5, 5), 3) for _ in range(n)]]\n';

// ── lab, part 1: dot product and norms ──

const DOT_REF = 'def dot(u, v):\n    s = 0\n    for i in range(len(u)):\n        s = s + u[i] * v[i]\n    return s\n';
const L1_REF = 'def l1(v):\n    return sum(abs(x) for x in v)\n';
const L2_REF = 'def l2(v):\n    return sum(x * x for x in v) ** 0.5\n';
const LINF_REF = 'def linf(v):\n    return max(abs(x) for x in v)\n';

const NORMS_TESTS: TestSpec[] = [
  { kind: 'structure', id: 'no-libs', rules: NO_LIBS },
  { kind: 'values', id: 'dot', fn: 'dot', compare: CLOSE, cases: [{ args: [[1, 2, 3], [4, 5, 6]], expect: 32 }, { args: [[2, -1], [1, 2]], expect: 0 }, { args: [[1, 0, 0, 0], [0, 0, 0, 7]], expect: 0, hidden: true }, { args: [[-1.5, 2], [2, 0.5]], expect: -2, hidden: true }] },
  { kind: 'values', id: 'l1', fn: 'l1', compare: CLOSE, cases: [{ args: [[3, -4]], expect: 7 }, { args: [[0, 0, 0]], expect: 0 }, { args: [[-2, 5, 0, -1]], expect: 8, hidden: true }] },
  { kind: 'values', id: 'l2', fn: 'l2', compare: CLOSE, cases: [{ args: [[3, -4]], expect: 5 }, { args: [[2, 3, 6]], expect: 7 }, { args: [[1, 1, 1, 1]], expect: 2, hidden: true }] },
  { kind: 'values', id: 'linf', fn: 'linf', compare: CLOSE, cases: [{ args: [[3, -4]], expect: 4 }, { args: [[-7, 2, 5]], expect: 7 }, { args: [[0.5, -0.25]], expect: 0.5, hidden: true }] },
  { kind: 'property', id: 'dot-random', fn: 'dot', ref: DOT_REF, gen: GEN_PAIR, count: 50, compare: CLOSE },
  { kind: 'property', id: 'l1-random', fn: 'l1', ref: L1_REF, gen: GEN_VEC, count: 50, compare: CLOSE },
  { kind: 'property', id: 'l2-random', fn: 'l2', ref: L2_REF, gen: GEN_VEC, count: 50, compare: CLOSE },
  { kind: 'property', id: 'linf-random', fn: 'linf', ref: LINF_REF, gen: GEN_VEC, count: 50, compare: CLOSE },
];

const NORMS_PROMPT = bi(
  'Напишите четыре функции для векторов, заданных списками чисел одинаковой длины: `dot(u, v)` возвращает скалярное произведение, `l1(v)` — сумму модулей координат, `l2(v)` — обычную длину, корень из суммы квадратов, `linf(v)` — наибольший модуль координаты. Проверка запускает функции на примерах, на скрытых случаях и на 50 случайных векторах и сравнивает с эталоном. numpy и готовые функции вроде `math.hypot` не принимаются: всё считается на списках.',
  'Write four functions for vectors given as lists of numbers of the same length: `dot(u, v)` returns the dot product, `l1(v)` the sum of the absolute values of the coordinates, `l2(v)` the ordinary length, the root of the sum of squares, and `linf(v)` the largest absolute value of a coordinate. The check runs the functions on examples, on hidden cases and on 50 random vectors and compares them with a reference. numpy and ready-made functions like `math.hypot` are not accepted: everything is computed on lists.',
);

export const LAB_NORMS_BEGINNER: CsTask = {
  id: 'csmath.m13.lab-norms-b',
  title: bi('Скалярное произведение и три нормы', 'The dot product and three norms'),
  prompt: NORMS_PROMPT,
  starter: {
    ru: 'def dot(u, v):\n    s = 0\n    for i in range(len(u)):\n        s = ...        # прибавьте произведение i-х координат\n    return s\n\n\ndef l1(v):\n    return sum(... for x in v)      # модуль каждой координаты\n\n\ndef l2(v):\n    return ... ** 0.5               # корень из суммы квадратов\n\n\ndef linf(v):\n    return max(... for x in v)\n',
    en: 'def dot(u, v):\n    s = 0\n    for i in range(len(u)):\n        s = ...        # add the product of the i-th coordinates\n    return s\n\n\ndef l1(v):\n    return sum(... for x in v)      # the absolute value of each coordinate\n\n\ndef l2(v):\n    return ... ** 0.5               # the root of the sum of squares\n\n\ndef linf(v):\n    return max(... for x in v)\n',
  },
  tests: NORMS_TESTS,
  pass: [
    DOT_REF + '\n' + L1_REF + '\n' + L2_REF + '\n' + LINF_REF,
    'import math\n\ndef dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef l1(v):\n    return sum(map(abs, v))\n\ndef l2(v):\n    return math.sqrt(dot(v, v))\n\ndef linf(v):\n    m = 0\n    for x in v:\n        if abs(x) > m:\n            m = abs(x)\n    return m\n',
  ],
  fail: [
    'def dot(u, v):\n    return sum(abs(a * b) for a, b in zip(u, v))\n\ndef l1(v):\n    return sum(abs(x) for x in v)\n\ndef l2(v):\n    return sum(x * x for x in v) ** 0.5\n\ndef linf(v):\n    return max(abs(x) for x in v)\n',
    'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef l1(v):\n    return sum(v)\n\ndef l2(v):\n    return sum(x * x for x in v) ** 0.5\n\ndef linf(v):\n    return max(abs(x) for x in v)\n',
    'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef l1(v):\n    return sum(abs(x) for x in v)\n\ndef l2(v):\n    return sum(x * x for x in v)\n\ndef linf(v):\n    return max(v)\n',
    'import math\n\ndef dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef l1(v):\n    return sum(abs(x) for x in v)\n\ndef l2(v):\n    return math.hypot(*v)\n\ndef linf(v):\n    return max(abs(x) for x in v)\n',
  ],
};

export const LAB_NORMS_EXPERIENCED: CsTask = {
  ...LAB_NORMS_BEGINNER,
  id: 'csmath.m13.lab-norms-x',
  starter: 'def dot(u, v):\n    pass\n\n\ndef l1(v):\n    pass\n\n\ndef l2(v):\n    pass\n\n\ndef linf(v):\n    pass\n',
};

// ── lab, part 2: the nearest product by cosine ──

/** A query and 3–10 nonzero items of the same length 3–8; floats make exact ties impossible in practice. */
const GEN_ITEMS = 'def gen(rng, i):\n    n = rng.randint(3, 8)\n    k = rng.randint(3, 10)\n    vec = lambda: [round(rng.uniform(-1, 1), 3) + (0.001 if j == 0 else 0) for j in range(n)]\n    return [vec(), [vec() for _ in range(k)]]\n';

const COS_HELPERS = 'def _dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef _cos(u, v):\n    return _dot(u, v) / (_dot(u, u) ** 0.5 * _dot(v, v) ** 0.5)\n';
const NEAREST_REF = `${COS_HELPERS}\ndef nearest(query, items):\n    best = 0\n    for i in range(1, len(items)):\n        if _cos(query, items[i]) > _cos(query, items[best]):\n            best = i\n    return best\n`;

const NEAREST_EXAMPLES: TestSpec = {
  kind: 'values',
  id: 'examples',
  fn: 'nearest',
  cases: [
    { args: [[2, 2, 0, 1], [[0, 0, 4, 3], [1, 2, 0, 2], [4, 4, 0, 2]]], expect: 2 },
    { args: [[1, 0], [[0, 5], [10, 1], [1, 1]]], expect: 1 },
    { args: [[1, 0], [[3, 4], [-1, 0], [0.1, 0]]], expect: 2 },
    { args: [[1, 1, 0], [[100, 0, 0], [1, 1, 1], [0, 0, 1]]], expect: 1, hidden: true },
  ],
};

const NEAREST_TESTS: TestSpec[] = [
  { kind: 'structure', id: 'no-libs', rules: NO_LIBS },
  NEAREST_EXAMPLES,
  { kind: 'property', id: 'random', fn: 'nearest', ref: NEAREST_REF, gen: GEN_ITEMS, count: 50 },
];

export const LAB_NEAREST_BEGINNER: CsTask = {
  id: 'csmath.m13.lab-nearest-b',
  title: bi('Ближайший товар по косинусу', 'The nearest product by cosine'),
  prompt: bi(
    'Напишите функцию `nearest(query, items)`: `query` — вектор запроса, `items` — список векторов товаров той же длины, все ненулевые. Функция возвращает номер (индекс, с нуля) товара с наибольшим косинусным сходством с запросом. Проверка сравнивает ответ с эталоном на примерах и на 50 случайных наборах. Длинный вектор не должен выигрывать только за счёт длины: третий пример это проверяет.',
    'Write a function `nearest(query, items)`: `query` is the query vector, and `items` is a list of product vectors of the same length, all nonzero. The function returns the number (index, from zero) of the product with the largest cosine similarity with the query. The check compares the answer with a reference on examples and on 50 random sets. A long vector must not win by length alone: the third example checks this.',
  ),
  starter: {
    ru: 'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\n\ndef cos_sim(u, v):\n    return ...     # скалярное произведение, делённое на произведение длин\n\n\ndef nearest(query, items):\n    best = 0\n    for i in range(1, len(items)):\n        if ...:    # товар i ближе к запросу, чем лучший найденный\n            best = i\n    return best\n',
    en: 'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\n\ndef cos_sim(u, v):\n    return ...     # the dot product divided by the product of the lengths\n\n\ndef nearest(query, items):\n    best = 0\n    for i in range(1, len(items)):\n        if ...:    # item i is closer to the query than the best found so far\n            best = i\n    return best\n',
  },
  tests: NEAREST_TESTS,
  pass: [
    NEAREST_REF,
    'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef cos_sim(u, v):\n    return dot(u, v) / (dot(u, u) * dot(v, v)) ** 0.5\n\ndef nearest(query, items):\n    return max(range(len(items)), key=lambda i: cos_sim(query, items[i]))\n',
  ],
  fail: [
    'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef nearest(query, items):\n    return max(range(len(items)), key=lambda i: dot(query, items[i]))\n',
    'def nearest(query, items):\n    d = lambda v: sum((a - b) ** 2 for a, b in zip(query, v))\n    return min(range(len(items)), key=lambda i: d(items[i]))\n',
    'def dot(u, v):\n    return sum(a * b for a, b in zip(u, v))\n\ndef cos_sim(u, v):\n    return dot(u, v) / (dot(u, u) * dot(v, v)) ** 0.5\n\ndef nearest(query, items):\n    return min(range(len(items)), key=lambda i: cos_sim(query, items[i]))\n',
  ],
};

export const LAB_NEAREST_EXPERIENCED: CsTask = {
  ...LAB_NEAREST_BEGINNER,
  id: 'csmath.m13.lab-nearest-x',
  starter: 'def nearest(query, items):\n    pass\n',
};

// ── exam ──

const RANK_REF = `${COS_HELPERS}\ndef rank_by_cosine(query, items):\n    return sorted(range(len(items)), key=lambda i: (-_cos(query, items[i]), i))\n`;

export const EXAM_RANK: CsTask = {
  id: 'csmath.exam.m13.rank',
  title: bi('Выдача поиска по сходству', 'Search results by similarity'),
  prompt: bi(
    'Напишите функцию `rank_by_cosine(query, items)`, которая возвращает список номеров (индексов, с нуля) всех товаров из `items`, упорядоченный от самого похожего на запрос `query` к наименее похожему по косинусному сходству. Все векторы ненулевые и одной длины. numpy не используйте.',
    'Write a function `rank_by_cosine(query, items)` that returns the list of numbers (indices, from zero) of all products in `items`, ordered from the most similar to the query `query` to the least similar by cosine similarity. All vectors are nonzero and of the same length. Do not use numpy.',
  ),
  starter: 'def rank_by_cosine(query, items):\n    pass\n',
  tests: [
    { kind: 'structure', id: 'no-libs', rules: NO_LIBS },
    {
      kind: 'values',
      id: 'examples',
      fn: 'rank_by_cosine',
      cases: [
        { args: [[1, 0], [[0, 1], [5, 1], [-1, 0], [1, 1]]], expect: [1, 3, 0, 2] },
        { args: [[2, 2, 0, 1], [[0, 0, 4, 3], [1, 2, 0, 2], [40, 40, 0, 20]]], expect: [2, 1, 0] },
        { args: [[0, 0, 1], [[0, 3, 0], [1, 0, 1], [0, 0, -2], [0, 1, 2]]], expect: [3, 1, 0, 2], hidden: true },
      ],
    },
    { kind: 'property', id: 'random', fn: 'rank_by_cosine', ref: RANK_REF, gen: GEN_ITEMS, count: 100 },
  ],
  pass: [RANK_REF, 'def rank_by_cosine(query, items):\n    def cos(u, v):\n        d = sum(a * b for a, b in zip(u, v))\n        return d / (sum(a * a for a in u) * sum(b * b for b in v)) ** 0.5\n    scores = [(cos(query, v), i) for i, v in enumerate(items)]\n    scores.sort(key=lambda t: (-t[0], t[1]))\n    return [i for _, i in scores]\n'],
  fail: [
    `${COS_HELPERS}\ndef rank_by_cosine(query, items):\n    return sorted(range(len(items)), key=lambda i: _cos(query, items[i]))\n`,
    'def rank_by_cosine(query, items):\n    d = lambda v: sum(a * b for a, b in zip(query, v))\n    return sorted(range(len(items)), key=lambda i: -d(items[i]))\n',
    `${COS_HELPERS}\ndef rank_by_cosine(query, items):\n    return sorted(items, key=lambda v: -_cos(query, v))\n`,
  ],
};

export const M13_TASKS: CsTask[] = [LAB_NORMS_BEGINNER, LAB_NORMS_EXPERIENCED, LAB_NEAREST_BEGINNER, LAB_NEAREST_EXPERIENCED, EXAM_RANK];
