// Code tasks of module 8: the lab «Перебор и формула» (csmath.m08.lab-count)
// in a beginner and an experienced version. The learner writes `brute`, which
// counts passwords with at least one digit and at least one sign by going
// through every string of a small alphabet, and `count`, which computes the
// same number by inclusion–exclusion. The check compares both with a
// reference on random small cases, checks `count` on the working problem of
// the module (length 10 over 94 characters) and measures that `count` does
// not grow with the alphabet the way a search does.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const REF = 'def count(L, a, d, s):\n    n = a + d + s\n    return n ** L - (n - d) ** L - (n - s) ** L + a ** L\n';
const BRUTE_REF = 'def brute(L, a, d, s):\n    n = a + d + s\n    return n ** L - (n - d) ** L - (n - s) ** L + a ** L\n';
const SMALL_GEN = 'def gen(rng, i):\n    return [rng.randint(1, 4), rng.randint(0, 2), rng.randint(0, 2), rng.randint(0, 2)]\n';
const BIG_GEN = 'def gen(rng, i):\n    return [rng.randint(1, 30), rng.randint(0, 60), rng.randint(0, 20), rng.randint(0, 40)]\n';

const LAB_TESTS: TestSpec[] = [
  {
    kind: 'structure',
    id: 'rules',
    rules: [
      { rule: 'loop', fn: 'brute', say: bi('`brute` должна перебирать строки в цикле: в этом её смысл.', '`brute` must go through the strings in a loop: that is its point.') },
    ],
  },
  { kind: 'values', id: 'brute-examples', fn: 'brute', cases: [{ args: [2, 1, 1, 1], expect: 2 }, { args: [3, 2, 1, 1], expect: 18 }, { args: [1, 3, 2, 2], expect: 0 }, { args: [3, 0, 1, 1], expect: 6, hidden: true }] },
  { kind: 'property', id: 'brute-random', fn: 'brute', ref: BRUTE_REF, gen: SMALL_GEN, count: 60, shrink: false, edge: [[1, 1, 1, 1], [4, 0, 2, 0], [4, 2, 0, 2]] },
  { kind: 'values', id: 'count-examples', fn: 'count', cases: [{ args: [2, 1, 1, 1], expect: 2 }, { args: [3, 2, 1, 1], expect: 18 }] },
  { kind: 'property', id: 'count-random', fn: 'count', ref: REF, gen: BIG_GEN, count: 200, shrink: false, edge: [[10, 52, 10, 32], [1, 0, 0, 0], [5, 0, 3, 0], [8, 26, 10, 0]] },
  { kind: 'growth', id: 'count-fast', fn: 'count', max: 'n', sizes: [10, 20, 40, 80], gen: 'def gen(rng, n):\n    return [3, n, 1, 1]\n' },
];

const LAB_PROMPT = bi(
  'Пароль длины L составлен из a букв, d цифр и s знаков, и в нём должна быть хотя бы одна цифра и хотя бы один знак. Напишите две функции. `brute(L, a, d, s)` перебирает все строки длины L из a + d + s символов и считает подходящие; символы удобно нумеровать числами: от 0 до a − 1 — буквы, от a до a + d − 1 — цифры, остальные — знаки. `count(L, a, d, s)` считает то же число формулой включений и исключений, без перебора. Проверка сравнит обе функции с эталоном на случайных маленьких случаях, вызовет `count(10, 52, 10, 32)` для пароля из рабочей задачи модуля и убедится, что время `count` не растёт с размером алфавита так, как растёт перебор.',
  'A password of length L is made of a letters, d digits and s signs, and it must contain at least one digit and at least one sign. Write two functions. `brute(L, a, d, s)` goes through every string of length L over a + d + s symbols and counts those that fit; it is convenient to number the symbols: 0 to a − 1 are letters, a to a + d − 1 are digits and the rest are signs. `count(L, a, d, s)` computes the same number by inclusion–exclusion, without a search. The check compares both functions with a reference on random small cases, calls `count(10, 52, 10, 32)` for the password of the module’s working problem and makes sure the time of `count` does not grow with the alphabet the way a search does.',
);

const BRUTE_PASS = 'from itertools import product\n\n\ndef brute(L, a, d, s):\n    total = 0\n    for word in product(range(a + d + s), repeat=L):\n        has_digit = any(a <= c < a + d for c in word)\n        has_sign = any(c >= a + d for c in word)\n        if has_digit and has_sign:\n            total += 1\n    return total\n';
const COUNT_PASS = 'def count(L, a, d, s):\n    n = a + d + s\n    no_digit = (n - d) ** L\n    no_sign = (n - s) ** L\n    neither = a ** L\n    return n ** L - no_digit - no_sign + neither\n';

const LAB_PASS = [
  `${BRUTE_PASS}\n\n${COUNT_PASS}`,
  // A recursive search that remembers whether a digit and a sign were seen; count through the complement of each class.
  'def brute(L, a, d, s):\n    def go(left, digit, sign):\n        if left == 0:\n            return 1 if digit and sign else 0\n        total = 0\n        for c in range(a + d + s):\n            total += go(left - 1, digit or a <= c < a + d, sign or c >= a + d)\n        return total\n    return go(L, False, False)\n\n\ndef count(L, a, d, s):\n    n = a + d + s\n    return n ** L - (a + s) ** L - (a + d) ** L + a ** L\n',
];

const LAB_FAIL = [
  // Forgot to add back the strings with neither a digit nor a sign.
  LAB_PASS[0].replace('return n ** L - no_digit - no_sign + neither', 'return n ** L - no_digit - no_sign'),
  // «Fix a digit and a sign in two places, fill the rest freely»: double counting.
  `${BRUTE_PASS}\n\ndef count(L, a, d, s):\n    n = a + d + s\n    if L < 2:\n        return 0\n    return L * (L - 1) * d * s * n ** (L - 2)\n`,
  // brute counts «a digit or a sign» instead of «a digit and a sign».
  LAB_PASS[0].replace('if has_digit and has_sign:', 'if has_digit or has_sign:'),
  // count is the search itself: right answers, but it grows with the alphabet.
  `${BRUTE_PASS}\n\ndef count(L, a, d, s):\n    return brute(L, a, d, s)\n`,
];

export const LAB_COUNT_BEGINNER: CsTask = {
  id: 'csmath.m08.lab-count-b',
  title: bi('Перебор и формула', 'Search and formula'),
  prompt: LAB_PROMPT,
  starter: {
    ru: 'from itertools import product\n\n\ndef brute(L, a, d, s):\n    total = 0\n    for word in product(range(a + d + s), repeat=L):\n        # word — кортеж из L номеров символов\n        has_digit = any(a <= c < a + d for c in word)\n        # знаки — номера от a + d и больше\n        has_sign = ...\n        if has_digit and has_sign:\n            total += 1\n    return total\n\n\ndef count(L, a, d, s):\n    n = a + d + s\n    # строки без цифр, строки без знаков и строки без того и другого\n    no_digit = (n - d) ** L\n    no_sign = ...\n    neither = ...\n    return n ** L - no_digit - no_sign + neither\n',
    en: 'from itertools import product\n\n\ndef brute(L, a, d, s):\n    total = 0\n    for word in product(range(a + d + s), repeat=L):\n        # word is a tuple of L symbol numbers\n        has_digit = any(a <= c < a + d for c in word)\n        # signs are the numbers from a + d upwards\n        has_sign = ...\n        if has_digit and has_sign:\n            total += 1\n    return total\n\n\ndef count(L, a, d, s):\n    n = a + d + s\n    # strings without digits, strings without signs and strings with neither\n    no_digit = (n - d) ** L\n    no_sign = ...\n    neither = ...\n    return n ** L - no_digit - no_sign + neither\n',
  },
  tests: LAB_TESTS,
  pass: LAB_PASS,
  fail: LAB_FAIL,
};

export const LAB_COUNT_EXPERIENCED: CsTask = {
  ...LAB_COUNT_BEGINNER,
  id: 'csmath.m08.lab-count-x',
  starter: 'def brute(L, a, d, s):\n    pass\n\n\ndef count(L, a, d, s):\n    pass\n',
};

export const M08_TASKS: CsTask[] = [LAB_COUNT_BEGINNER, LAB_COUNT_EXPERIENCED];
