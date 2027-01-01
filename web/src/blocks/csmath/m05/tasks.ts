// Code tasks of module 5: the lab «Алгоритм Евклида и коэффициенты Безу»
// (csmath.m05.lab-euclid) in a beginner and an experienced version. The
// course test runs every reference (must pass), every wrong solution (must
// fail) and every starter (must fail) on real Python.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const GCD_REF = 'def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n';
const LCM_REF = 'def lcm(a, b):\n    g = a\n    c = b\n    while c:\n        g, c = c, g % c\n    return a // g * b\n';
const EGCD_REF = 'def egcd(a, b):\n    r0, x0, y0 = a, 1, 0\n    r1, x1, y1 = b, 0, 1\n    while r1:\n        q = r0 // r1\n        r0, r1 = r1, r0 - q * r1\n        x0, x1 = x1, x0 - q * x1\n        y0, y1 = y1, y0 - q * y1\n    return (r0, x0, y0)\n';

const PAIR_GEN = 'def gen(rng, i):\n    if i % 5 == 0:\n        g = rng.randint(1, 50)\n        return [g * rng.randint(1, 2000), g * rng.randint(1, 2000)]\n    return [rng.randint(1, 10 ** 6), rng.randint(1, 10 ** 6)]\n';

/** (g, x, y) is right when g is the gcd and a·x + b·y = g. */
const EGCD_CHECK = "def check(args, got, expect):\n    a, b = args\n    if not isinstance(got, (tuple, list)) or len(got) != 3:\n        return 'egcd должна вернуть три числа (g, x, y), а вернула ' + repr(got) + ' / egcd must return three numbers (g, x, y), got ' + repr(got)\n    g, x, y = got\n    if g != expect[0]:\n        return 'g должно быть равно НОД(' + str(a) + ', ' + str(b) + ') = ' + str(expect[0]) + ', а получилось ' + repr(g) + ' / g should be gcd(' + str(a) + ', ' + str(b) + ') = ' + str(expect[0]) + ', got ' + repr(g)\n    s = str(a) + '*' + str(x) + ' + ' + str(b) + '*' + str(y) + ' = ' + str(a * x + b * y)\n    return a * x + b * y == g or s + ', а не ' + str(g) + ' / ' + s + ', not ' + str(g)\n";

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'rules',
    rules: [
      { rule: 'loop', fn: 'gcd', say: bi('`gcd` должна работать циклом по алгоритму Евклида.', '`gcd` must work as a loop of the Euclidean algorithm.') },
      { rule: { import: 'math' }, must: false, say: bi('Модуль `math` решает задачу за вас: `math.gcd` и `math.lcm` писать нельзя.', 'The `math` module solves the task for you: `math.gcd` and `math.lcm` are not allowed.') },
      { rule: { call: 'gcd' }, must: false, fn: 'egcd', say: bi('`egcd` должна сама вести таблицу остатков и коэффициентов, а не вызывать `gcd`.', '`egcd` must keep the table of remainders and coefficients itself rather than call `gcd`.') },
    ],
  },
  { kind: 'values', id: 'gcd-examples', fn: 'gcd', cases: [{ args: [84, 126], expect: 42 }, { args: [21, 15], expect: 3 }, { args: [89, 55], expect: 1 }, { args: [7, 0], expect: 7 }, { args: [0, 9], expect: 9, hidden: true }] },
  { kind: 'property', id: 'gcd-random', fn: 'gcd', ref: GCD_REF, gen: PAIR_GEN, count: 2000, edge: [[1, 1], [1, 1000], [832040, 514229]] },
  { kind: 'growth', id: 'gcd-fast', fn: 'gcd', max: 'log n', sizes: [1000, 4000, 16000, 64000], gen: 'def gen(rng, n):\n    return [n, 2]\n' },
  { kind: 'values', id: 'lcm-examples', fn: 'lcm', cases: [{ args: [84, 126], expect: 252 }, { args: [4, 6], expect: 12 }, { args: [7, 13], expect: 91 }, { args: [10 ** 6, 999983], expect: 999983000000, hidden: true }] },
  { kind: 'property', id: 'lcm-random', fn: 'lcm', ref: LCM_REF, gen: PAIR_GEN, count: 500 },
  { kind: 'property', id: 'egcd-random', fn: 'egcd', ref: EGCD_REF, gen: PAIR_GEN, count: 2000, compare: { checker: EGCD_CHECK }, edge: [[240, 46], [21, 15], [1, 1], [89, 55]] },
];

const LAB_PROMPT = bi(
  'Напишите три функции для натуральных a и b (одно из них может быть нулём, но не оба). `gcd(a, b)` возвращает НОД по алгоритму Евклида, циклом с делением с остатком. `lcm(a, b)` возвращает НОК. `egcd(a, b)` возвращает тройку (g, x, y), где g = НОД(a, b) и a·x + b·y = g. Модуль `math` использовать нельзя. Проверка сверит `gcd` с эталоном на 2000 случайных пар до миллиона, `egcd` — на 2000 пар, а ещё убедится, что число шагов `gcd` растёт как логарифм, а не как сами числа.',
  'Write three functions for natural numbers a and b (one of them may be zero, but not both). `gcd(a, b)` returns the gcd by the Euclidean algorithm, as a loop with division with remainder. `lcm(a, b)` returns the lcm. `egcd(a, b)` returns a triple (g, x, y), where g = gcd(a, b) and a·x + b·y = g. The `math` module is not allowed. The check compares `gcd` with a reference on 2000 random pairs up to a million and `egcd` on 2000 pairs, and also makes sure the number of steps of `gcd` grows like a logarithm, not like the numbers themselves.',
);

const LAB_PASS = [
  `${GCD_REF}\n\ndef lcm(a, b):\n    return a // gcd(a, b) * b\n\n\n${EGCD_REF}`,
  'def gcd(a, b):\n    while b != 0:\n        r = a % b\n        a = b\n        b = r\n    return a\n\n\ndef lcm(a, b):\n    return a * b // gcd(a, b)\n\n\ndef egcd(a, b):\n    if b == 0:\n        return (a, 1, 0)\n    g, x, y = egcd(b, a % b)\n    return (g, y, x - (a // b) * y)\n',
];

const LAB_FAIL = [
  // Subtraction instead of division: right answers, but as many steps as the numbers are large.
  LAB_PASS[0].replace('def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n', 'def gcd(a, b):\n    while a and b:\n        if a > b:\n            a = a - b\n        else:\n            b = b - a\n    return a + b\n'),
  // lcm as the product.
  LAB_PASS[0].replace('return a // gcd(a, b) * b', 'return a * b'),
  // The coefficients of the extended algorithm swapped.
  LAB_PASS[0].replace('    return (r0, x0, y0)\n', '    return (r0, y0, x0)\n'),
  // math.gcd does the work.
  'import math\n\ndef gcd(a, b):\n    for _ in range(1):\n        pass\n    return math.gcd(a, b)\n\n\ndef lcm(a, b):\n    return a // math.gcd(a, b) * b\n\n\n' + EGCD_REF,
];

export const LAB_EUCLID_BEGINNER: CsTask = {
  id: 'csmath.m05.lab-euclid-b',
  title: bi('Алгоритм Евклида и коэффициенты Безу', 'The Euclidean algorithm and Bézout coefficients'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'def gcd(a, b):\n    while b:\n        # замените пару (a, b) на (b, остаток от деления a на b)\n        a, b = ...\n    return a\n\n\ndef lcm(a, b):\n    # НОД·НОК = a·b\n    return ...\n\n\ndef egcd(a, b):\n    # строки таблицы: r = a·x + b·y\n    r0, x0, y0 = a, 1, 0\n    r1, x1, y1 = b, 0, 1\n    while r1:\n        q = r0 // r1\n        r0, r1 = r1, r0 - q * r1\n        x0, x1 = x1, ...\n        y0, y1 = y1, ...\n    return (r0, x0, y0)\n',
    en: 'def gcd(a, b):\n    while b:\n        # replace the pair (a, b) with (b, the remainder of a divided by b)\n        a, b = ...\n    return a\n\n\ndef lcm(a, b):\n    # gcd·lcm = a·b\n    return ...\n\n\ndef egcd(a, b):\n    # table rows: r = a·x + b·y\n    r0, x0, y0 = a, 1, 0\n    r1, x1, y1 = b, 0, 1\n    while r1:\n        q = r0 // r1\n        r0, r1 = r1, r0 - q * r1\n        x0, x1 = x1, ...\n        y0, y1 = y1, ...\n    return (r0, x0, y0)\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_EUCLID_EXPERIENCED: CsTask = {
  ...LAB_EUCLID_BEGINNER,
  id: 'csmath.m05.lab-euclid-x',
  starter: 'def gcd(a, b):\n    pass\n\n\ndef lcm(a, b):\n    pass\n\n\ndef egcd(a, b):\n    pass\n',
};

export const M05_TASKS: CsTask[] = [LAB_EUCLID_BEGINNER, LAB_EUCLID_EXPERIENCED];
