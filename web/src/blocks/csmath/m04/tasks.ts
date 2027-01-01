// Code tasks of module 4: the editor of lesson 4.5 (a sum with an asserted
// loop invariant), the lab «Двоичный поиск под охраной инварианта»
// (csmath.m04.lab-invariant) in a beginner and an experienced version, and
// the code task of the module exam. The course test runs every reference
// (must pass), every wrong solution (must fail) and every starter (must
// fail) on real Python.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

// ── lesson 4.5 ──

export const PY_SUM_ASSERT: CsTask = {
  id: 'csmath.m04.py-sum-assert',
  title: bi('Сумма под охраной assert', 'A sum guarded by assert'),
  prompt: bi(
    'Допишите функцию `sum_to(n)`: она складывает 1 + 2 + … + n циклом `while` и в начале каждой итерации проверяет инвариант `assert total == i * (i + 1) // 2`. Для n = 0 сумма равна 0.',
    'Complete the function `sum_to(n)`: it adds 1 + 2 + … + n with a `while` loop and at the start of every iteration checks the invariant `assert total == i * (i + 1) // 2`. For n = 0 the sum is 0.',
  ),
  starter: {
    ru: 'def sum_to(n):\n    i = 0\n    total = 0\n    while i < n:\n        # проверьте инвариант\n        i = i + 1\n        # прибавьте i к total\n    return total\n',
    en: 'def sum_to(n):\n    i = 0\n    total = 0\n    while i < n:\n        # check the invariant\n        i = i + 1\n        # add i to total\n    return total\n',
  },
  tests: [
    { kind: 'structure', id: 'shape', rules: [{ rule: 'loop', fn: 'sum_to', say: bi('Сумму нужно посчитать циклом, чтобы было что охранять инвариантом.', 'Compute the sum with a loop, so that there is something for the invariant to guard.') }, { rule: { node: 'Assert' }, fn: 'sum_to', say: bi('В цикле нужна строка `assert`, которая проверяет инвариант.', 'The loop needs an `assert` line that checks the invariant.') }] },
    { kind: 'values', id: 'values', fn: 'sum_to', cases: [{ args: [0], expect: 0 }, { args: [1], expect: 1 }, { args: [4], expect: 10 }, { args: [100], expect: 5050 }, { args: [1000], expect: 500500, hidden: true }] },
  ],
  pass: [
    'def sum_to(n):\n    i = 0\n    total = 0\n    while i < n:\n        assert total == i * (i + 1) // 2\n        i = i + 1\n        total = total + i\n    return total\n',
    'def sum_to(n):\n    i, total = 0, 0\n    while i < n:\n        assert total == i * (i + 1) // 2, (i, total)\n        i += 1\n        total += i\n    assert total == n * (n + 1) // 2\n    return total\n',
  ],
  fail: [
    'def sum_to(n):\n    i = 0\n    total = 0\n    while i < n:\n        i = i + 1\n        total = total + i\n    return total\n',
    'def sum_to(n):\n    i = 0\n    total = 0\n    while i < n:\n        assert total == i * (i + 1) // 2\n        total = total + i\n        i = i + 1\n    return total\n',
  ],
};

// ── lab ──

/** The reference search over the half-open range [lo, hi). */
export const SEARCH_REF = 'def search(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid\n    return -1\n';

/** Wrong searches the learner's tests must catch. `lo = mid` and `while lo <= hi` are left out: they loop forever on an absent x instead of answering wrongly, and every such test costs the full time limit. */
export const SEARCH_MUTANTS = [
  SEARCH_REF.replace('hi = mid\n', 'hi = mid - 1\n'),
  SEARCH_REF.replace('lo = mid + 1', 'lo = mid + 2'),
  SEARCH_REF.replace('return -1', 'return lo'),
  SEARCH_REF.replace('lo, hi = 0, len(a)', 'lo, hi = 0, len(a) - 1'),
  SEARCH_REF.replace('if a[mid] < x:', 'if a[mid] > x:'),
];

const INVARIANT_REF = 'def invariant(a, x, lo, hi):\n    return 0 <= lo <= hi <= len(a) and ((x in a) == (x in a[lo:hi]))\n';

const SORTED_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 30)\n    a = sorted(rng.randint(-50, 50) for _ in range(n))\n    if a and rng.random() < 0.6:\n        x = rng.choice(a)\n    else:\n        x = rng.randint(-55, 55)\n    return [a, x]\n';

const INV_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 12)\n    a = sorted(rng.randint(0, 20) for _ in range(n))\n    x = rng.choice(a) if a and rng.random() < 0.6 else rng.randint(-2, 22)\n    lo = rng.randint(0, n)\n    hi = rng.randint(lo, n)\n    if rng.random() < 0.15:\n        lo, hi = hi + 1, lo\n    if rng.random() < 0.1:\n        hi = n + rng.randint(1, 3)\n    return [a, x, lo, hi]\n';

/** got is −1 exactly when x is absent; otherwise a[got] is x (with repeats, any position will do). */
const SEARCH_CHECK = "def check(args, got, expect):\n    a, x = args\n    if x not in a:\n        return got == -1 or 'x is not in the array, so -1 is expected, got ' + repr(got)\n    if not isinstance(got, int) or not 0 <= got < len(a):\n        return 'x is in the array, but the answer is not an index: ' + repr(got)\n    return a[got] == x or 'a[' + str(got) + '] is ' + repr(a[got]) + ', not x'\n";

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'guarded',
    rules: [
      { rule: 'loop', fn: 'binary_search', say: bi('Поиск должен идти циклом: инвариант охраняет итерации цикла.', 'The search must run as a loop: the invariant guards the loop’s iterations.') },
      { rule: { call: 'invariant' }, fn: 'binary_search', say: bi('Функция `binary_search` должна вызывать `invariant` на каждой итерации.', 'The function `binary_search` must call `invariant` on every iteration.') },
      { rule: { node: 'Assert' }, fn: 'binary_search', say: bi('Вызов `invariant` нужно обернуть в `assert`, иначе нарушение никто не заметит.', 'Wrap the call of `invariant` in `assert`, or a violation goes unnoticed.') },
      { rule: { call: 'index' }, must: false, fn: 'binary_search', say: bi('Метод `index` просматривает массив элемент за элементом, а задача требует двоичного поиска.', 'The method `index` scans the array in a row; binary search is needed.') },
    ],
  },
  {
    kind: 'values',
    id: 'invariant-examples',
    fn: 'invariant',
    cases: [
      { args: [[2, 3, 5, 7], 5, 0, 4], expect: true },
      { args: [[2, 3, 5, 7], 5, 3, 4], expect: false },
      { args: [[2, 3, 5, 7], 4, 3, 4], expect: true },
      { args: [[2, 3, 5, 7], 4, 2, 2], expect: true },
      { args: [[2, 3, 5, 7], 5, 3, 2], expect: false },
      { args: [[], 1, 0, 0], expect: true },
    ],
  },
  { kind: 'property', id: 'invariant-random', fn: 'invariant', ref: INVARIANT_REF, gen: INV_GEN, count: 300 },
  {
    kind: 'property',
    id: 'search-random',
    fn: 'binary_search',
    ref: SEARCH_REF,
    refFn: 'search',
    gen: SORTED_GEN,
    count: 1000,
    compare: { checker: SEARCH_CHECK },
    edge: [[[], 3], [[4], 4], [[4], 5], [[1, 2], 2], [[1, 2], 0], [[1, 2], 3]],
  },
  { kind: 'mutation', id: 'tests-catch', fn: 'test_search', target: 'search', ref: SEARCH_REF, mutants: SEARCH_MUTANTS },
];

const LAB_PROMPT = bi(
  'Напишите три функции. `invariant(a, x, lo, hi)` возвращает True, когда 0 ≤ lo ≤ hi ≤ len(a) и при этом x есть в срезе a[lo:hi] в точности тогда, когда x есть в a; иначе False. `binary_search(a, x)` ищет x в отсортированном списке a по отрезку [lo, hi), на каждой итерации проверяет `assert invariant(a, x, lo, hi)` и возвращает индекс, где стоит x, или −1. `test_search(f)` проверяет переданную ей функцию поиска строками `assert`. Проверка вызовет `test_search`, передав сначала верный поиск, а затем пять неверных, и каждый неверный поиск ваши тесты должны поймать. Функцию `binary_search` проверка запустит на 1000 случайных массивах.',
  'Write three functions. `invariant(a, x, lo, hi)` returns True when 0 ≤ lo ≤ hi ≤ len(a) and, moreover, x is in the slice a[lo:hi] exactly when x is in a; otherwise False. `binary_search(a, x)` looks for x in the sorted list a over the range [lo, hi), checks `assert invariant(a, x, lo, hi)` on every iteration and returns an index where x stands, or −1. `test_search(f)` checks the search function it is given with `assert` lines: the check runs it on a correct search and then on five wrong ones, and your tests must catch each wrong one. The search is checked on 1000 random arrays.',
);

const LAB_PASS = [
  `${INVARIANT_REF}\n\ndef binary_search(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        assert invariant(a, x, lo, hi)\n        mid = (lo + hi) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid\n    return -1\n\n\ndef test_search(f):\n    a = [2, 3, 5, 7, 11, 13]\n    for i, v in enumerate(a):\n        assert f(a, v) == i\n    for x in [0, 4, 6, 12, 14]:\n        assert f(a, x) == -1\n    assert f([], 1) == -1\n`,
  'def invariant(a, x, lo, hi):\n    if not (0 <= lo <= hi <= len(a)):\n        return False\n    if x in a:\n        return x in a[lo:hi]\n    return x not in a[lo:hi]\n\n\ndef binary_search(a, x):\n    lo = 0\n    hi = len(a)\n    while lo < hi:\n        assert invariant(a, x, lo, hi), (lo, hi)\n        mid = lo + (hi - lo) // 2\n        if a[mid] < x:\n            lo = mid + 1\n        elif a[mid] > x:\n            hi = mid\n        else:\n            return mid\n    return -1\n\n\ndef test_search(f):\n    for n in range(0, 8):\n        a = list(range(0, 2 * n, 2))\n        for x in range(-1, 2 * n + 1):\n            got = f(a, x)\n            if x in a:\n                assert 0 <= got < len(a) and a[got] == x\n            else:\n                assert got == -1\n',
];

const LAB_FAIL = [
  // The invariant is too weak: it says nothing about where x is.
  LAB_PASS[0].replace('return 0 <= lo <= hi <= len(a) and ((x in a) == (x in a[lo:hi]))', 'return 0 <= lo <= hi <= len(a)'),
  // The tests look only at elements that are present, so «return lo» survives.
  LAB_PASS[0].replace('    for x in [0, 4, 6, 12, 14]:\n        assert f(a, x) == -1\n    assert f([], 1) == -1\n', ''),
  // The search never checks the invariant.
  LAB_PASS[0].replace('        assert invariant(a, x, lo, hi)\n        mid', '        mid'),
  // Off by one: the last element is never looked at.
  LAB_PASS[0].replace('    lo, hi = 0, len(a)\n    while lo < hi:\n        assert', '    lo, hi = 0, len(a) - 1\n    while lo < hi:\n        assert'),
];

export const LAB_SEARCH_BEGINNER: CsTask = {
  id: 'csmath.m04.lab-search-b',
  title: bi('Двоичный поиск под охраной инварианта', 'Binary search guarded by an invariant'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'def invariant(a, x, lo, hi):\n    if not (0 <= lo <= hi <= len(a)):\n        return False\n    # x есть в a[lo:hi] в точности тогда, когда x есть в a\n    return ...\n\n\ndef binary_search(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        assert invariant(a, x, lo, hi)\n        mid = (lo + hi) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            lo = ...\n        else:\n            hi = ...\n    return -1\n\n\ndef test_search(f):\n    a = [2, 3, 5, 7, 11, 13]\n    assert f(a, 7) == 3\n    # добавьте проверки элементов на краях и чисел, которых в списке нет\n',
    en: 'def invariant(a, x, lo, hi):\n    if not (0 <= lo <= hi <= len(a)):\n        return False\n    # x is in a[lo:hi] exactly when x is in a\n    return ...\n\n\ndef binary_search(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        assert invariant(a, x, lo, hi)\n        mid = (lo + hi) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            lo = ...\n        else:\n            hi = ...\n    return -1\n\n\ndef test_search(f):\n    a = [2, 3, 5, 7, 11, 13]\n    assert f(a, 7) == 3\n    # add checks of the elements at the edges and of numbers that are not in the list\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_SEARCH_EXPERIENCED: CsTask = {
  ...LAB_SEARCH_BEGINNER,
  id: 'csmath.m04.lab-search-x',
  starter: 'def invariant(a, x, lo, hi):\n    pass\n\n\ndef binary_search(a, x):\n    pass\n\n\ndef test_search(f):\n    pass\n',
};

// ── exam ──

const LOWER_REF = 'def first_at_least(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if a[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid\n    return lo\n';

export const EXAM_LOWER: CsTask = {
  id: 'csmath.exam.m04.first-at-least',
  title: bi('Первый элемент не меньше x', 'The first element not less than x'),
  prompt: bi(
    'Напишите функцию `first_at_least(a, x)`: для отсортированного списка a она возвращает наименьший индекс i, при котором a[i] ≥ x, а если такого нет, возвращает len(a). Например, для a = [1, 3, 3, 8] и x = 3 ответ 1, для x = 9 ответ 4. Функция должна работать за логарифмическое число шагов; модуль `bisect` не используйте.',
    'Write a function `first_at_least(a, x)`: for a sorted list a it returns the smallest index i with a[i] ≥ x, and if there is none, it returns len(a). For example, for a = [1, 3, 3, 8] and x = 3 the answer is 1, and for x = 9 it is 4. The function must take a logarithmic number of steps; do not use the `bisect` module.',
  ),
  starter: 'def first_at_least(a, x):\n    pass\n',
  tests: [
    { kind: 'structure', id: 'rules', rules: [{ rule: { call: 'bisect_left' }, must: false, say: bi('Модуль `bisect` решает задачу за вас, поэтому в этом задании его использовать нельзя.', 'The `bisect` module solves the task for you.') }, { rule: { call: 'bisect' }, must: false }] },
    { kind: 'values', id: 'examples', fn: 'first_at_least', cases: [{ args: [[1, 3, 3, 8], 3], expect: 1 }, { args: [[1, 3, 3, 8], 9], expect: 4 }, { args: [[1, 3, 3, 8], 0], expect: 0 }, { args: [[], 5], expect: 0 }, { args: [[2, 2, 2], 2], expect: 0, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'first_at_least', ref: LOWER_REF, gen: SORTED_GEN, count: 400 },
    { kind: 'growth', id: 'growth', fn: 'first_at_least', max: 'log n', sizes: [1000, 4000, 16000, 64000], gen: 'def gen(rng, n):\n    return [list(range(n)), n - 1]\n' },
  ],
  pass: [LOWER_REF, 'def first_at_least(a, x):\n    if not a or a[-1] < x:\n        return len(a)\n    lo, hi = 0, len(a) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if a[mid] >= x:\n            hi = mid\n        else:\n            lo = mid + 1\n    return lo\n'],
  fail: [
    'def first_at_least(a, x):\n    for i in range(len(a)):\n        if a[i] >= x:\n            return i\n    return len(a)\n',
    LOWER_REF.replace('if a[mid] < x:', 'if a[mid] <= x:'),
    LOWER_REF.replace('lo, hi = 0, len(a)', 'lo, hi = 0, len(a) - 1'),
  ],
};

export const M04_TASKS: CsTask[] = [PY_SUM_ASSERT, LAB_SEARCH_BEGINNER, LAB_SEARCH_EXPERIENCED, EXAM_LOWER];
