// Code tasks of module 9: the lab «Сравнения сортировки слиянием»
// (csmath.m09.lab-recurrence) in a beginner and an experienced version. The
// learner writes `merge_sort_count`, which sorts a list by merging and counts
// the comparisons of elements, and `worst`, which computes the largest
// possible number of comparisons from the recurrence
// W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1. The check compares both with a
// reference, checks that no list needs more comparisons than `worst` says
// and measures that the sort grows like n log n.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const SORT_REF = 'def merge_sort_count(xs):\n    if len(xs) <= 1:\n        return list(xs), 0\n    m = len(xs) // 2\n    left, cl = merge_sort_count(xs[:m])\n    right, cr = merge_sort_count(xs[m:])\n    out, i, j, c = [], 0, 0, cl + cr\n    while i < len(left) and j < len(right):\n        c += 1\n        if left[i] <= right[j]:\n            out.append(left[i])\n            i += 1\n        else:\n            out.append(right[j])\n            j += 1\n    return out + left[i:] + right[j:], c\n';
const WORST_REF = 'def worst(n):\n    if n <= 1:\n        return 0\n    return worst(n // 2) + worst(n - n // 2) + n - 1\n';
const LIST_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 40)\n    return [[rng.randint(-50, 50) for _ in range(n)]]\n';
const PAIR = 'def check(args, got, expected):\n    return len(got) == 2 and list(got[0]) == list(expected[0]) and got[1] == expected[1]\n';
const BOUND = 'def check(args, got, expected):\n    xs = args[0]\n    n = len(xs)\n    def w(m):\n        return 0 if m <= 1 else w(m // 2) + w(m - m // 2) + m - 1\n    if list(got[0]) != sorted(xs):\n        return "the list is not sorted"\n    if got[1] > w(n):\n        return "more comparisons than worst(len(xs))"\n    return got[1] == expected[1]\n';

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'rules',
    rules: [
      { rule: 'recursion', fn: 'merge_sort_count', say: bi('`merge_sort_count` должна вызывать себя на двух половинах списка: в этом смысл сортировки слиянием.', '`merge_sort_count` must call itself on the two halves of the list: that is the point of merge sort.') },
      { rule: { call: 'sorted' }, must: false, fn: 'merge_sort_count', say: bi('Встроенная `sorted` не считает сравнения: слияние нужно написать самому.', 'The built-in `sorted` does not count comparisons: the merge must be written by hand.') },
    ],
  },
  { kind: 'values', id: 'sort-examples', fn: 'merge_sort_count', cases: [{ args: [[3, 1, 2]], expect: [[1, 2, 3], 3] }, { args: [[1, 2, 3, 4]], expect: [[1, 2, 3, 4], 4] }, { args: [[]], expect: [[], 0] }, { args: [[4, 3, 2, 1]], expect: [[1, 2, 3, 4], 4], hidden: true }], compare: { checker: PAIR } },
  { kind: 'property', id: 'sort-random', fn: 'merge_sort_count', ref: SORT_REF, gen: LIST_GEN, count: 120, shrink: false, compare: { checker: BOUND }, edge: [[[5]], [[2, 2, 2, 2]], [[5, 1, 4, 2, 3, 0]]] },
  { kind: 'values', id: 'worst-examples', fn: 'worst', cases: [{ args: [1], expect: 0 }, { args: [2], expect: 1 }, { args: [3], expect: 3 }, { args: [8], expect: 17 }, { args: [1000], expect: 8977, hidden: true }] },
  { kind: 'property', id: 'worst-random', fn: 'worst', ref: WORST_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 5000)]\n', count: 100, shrink: false, edge: [[0], [1], [1024], [1025]] },
  { kind: 'growth', id: 'sort-fast', fn: 'merge_sort_count', max: 'n log n', sizes: [64, 128, 256, 512, 1024], gen: 'def gen(rng, n):\n    return [[rng.randint(0, 10**6) for _ in range(n)]]\n' },
];

const LAB_PROMPT = bi(
  'Напишите две функции. `merge_sort_count(xs)` сортирует список слиянием и возвращает пару: отсортированный список и число сравнений элементов. Список делится на части `xs[:len(xs) // 2]` и `xs[len(xs) // 2:]`, каждая часть сортируется тем же способом, а при слиянии каждое сравнение головы левой части с головой правой прибавляет 1 к счётчику; когда одна часть кончилась, остаток другой дописывается без сравнений. `worst(n)` возвращает наибольшее возможное число сравнений по рекуррентности W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, W(0) = W(1) = 0. Проверка сравнивает обе функции с эталоном и убеждается, что ни один список не требует больше сравнений, чем говорит `worst`.',
  'Write two functions. `merge_sort_count(xs)` sorts a list by merging and returns a pair: the sorted list and the number of comparisons of elements. The list is split into `xs[:len(xs) // 2]` and `xs[len(xs) // 2:]`, each part is sorted the same way, and during the merge every comparison of the head of the left part with the head of the right part adds 1 to the counter; when one part runs out, the rest of the other is appended without comparisons. `worst(n)` returns the largest possible number of comparisons by the recurrence W(n) = W(⌊n/2⌋) + W(⌈n/2⌉) + n − 1, W(0) = W(1) = 0. The check compares both functions with a reference and makes sure that no list needs more comparisons than `worst` says.',
);

const LAB_PASS = [
  `${SORT_REF}\n\n${WORST_REF}`,
  // A merge that pops the heads of copies; worst through a table filled in a loop.
  'def merge_sort_count(xs):\n    xs = list(xs)\n    if len(xs) < 2:\n        return xs, 0\n    half = len(xs) // 2\n    a, ca = merge_sort_count(xs[:half])\n    b, cb = merge_sort_count(xs[half:])\n    merged = []\n    count = ca + cb\n    while a and b:\n        count += 1\n        if a[0] <= b[0]:\n            merged.append(a.pop(0))\n        else:\n            merged.append(b.pop(0))\n    return merged + a + b, count\n\n\ndef worst(n):\n    table = [0, 0]\n    for m in range(2, n + 1):\n        table.append(table[m // 2] + table[m - m // 2] + m - 1)\n    return table[n] if n >= 0 else 0\n',
];

const LAB_FAIL = [
  // The comparison is counted only when the left head wins.
  LAB_PASS[0].replace('        c += 1\n        if left[i] <= right[j]:\n            out.append(left[i])', '        if left[i] <= right[j]:\n            c += 1\n            out.append(left[i])'),
  // worst adds n instead of n − 1.
  LAB_PASS[0].replace('worst(n - n // 2) + n - 1', 'worst(n - n // 2) + n'),
  // worst is the estimate n·log₂ n, not the recurrence.
  `${SORT_REF}\n\nimport math\n\n\ndef worst(n):\n    return 0 if n <= 1 else round(n * math.log2(n))\n`,
  // Insertion sort: a sorted list, but other counts and quadratic growth.
  `def merge_sort_count(xs):\n    out, c = [], 0\n    for x in xs:\n        k = len(out)\n        while k > 0:\n            c += 1\n            if out[k - 1] <= x:\n                break\n            k -= 1\n        out.insert(k, x)\n    return out, c\n\n\n${WORST_REF}`,
];

export const LAB_REC_BEGINNER: CsTask = {
  id: 'csmath.m09.lab-recurrence-b',
  title: bi('Сравнения сортировки слиянием', 'Comparisons of merge sort'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'def merge_sort_count(xs):\n    if len(xs) <= 1:\n        return list(xs), 0\n    m = len(xs) // 2\n    left, cl = merge_sort_count(xs[:m])\n    right, cr = merge_sort_count(xs[m:])\n    out, i, j, c = [], 0, 0, cl + cr\n    while i < len(left) and j < len(right):\n        # одно сравнение голов: прибавьте 1 к c\n        ...\n        if left[i] <= right[j]:\n            out.append(left[i])\n            i += 1\n        else:\n            # возьмите голову правой части и сдвиньте j\n            ...\n    return out + left[i:] + right[j:], c\n\n\ndef worst(n):\n    if n <= 1:\n        return 0\n    # верните W(n // 2) + W(n - n // 2) + n - 1, вызывая worst\n    ...\n',
    en: 'def merge_sort_count(xs):\n    if len(xs) <= 1:\n        return list(xs), 0\n    m = len(xs) // 2\n    left, cl = merge_sort_count(xs[:m])\n    right, cr = merge_sort_count(xs[m:])\n    out, i, j, c = [], 0, 0, cl + cr\n    while i < len(left) and j < len(right):\n        # one comparison of the heads: add 1 to c\n        ...\n        if left[i] <= right[j]:\n            out.append(left[i])\n            i += 1\n        else:\n            # take the head of the right part and move j on\n            ...\n    return out + left[i:] + right[j:], c\n\n\ndef worst(n):\n    if n <= 1:\n        return 0\n    # return W(n // 2) + W(n - n // 2) + n - 1, calling worst\n    ...\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_REC_EXPERIENCED: CsTask = {
  ...LAB_REC_BEGINNER,
  id: 'csmath.m09.lab-recurrence-x',
  starter: 'def merge_sort_count(xs):\n    pass\n\n\ndef worst(n):\n    pass\n',
};

export const M09_TASKS: CsTask[] = [LAB_REC_BEGINNER, LAB_REC_EXPERIENCED];
