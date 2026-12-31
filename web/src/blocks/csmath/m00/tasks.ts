// Code tasks of module 0: the editors of lesson 0.6 «Python как
// калькулятор», the lab «Когда заполнится хранилище» (csmath.m00.lab-growth)
// in two versions, a loop and a formula, each with a beginner starter that
// has gaps and an experienced starter with only the signature, and the code
// task of the module exam. Tests are data; the course test runs every
// reference (must pass), every wrong solution (must fail) and every starter
// (must fail) on real Python.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';

// ── lesson 0.6 ──

export const PY_PLAY: CsTask = {
  id: 'csmath.m00.py-play',
  title: bi('Калькулятор, который помнит', 'A calculator that remembers'),
  prompt: bi('Запустите программу и посмотрите, что она напечатала. Потом поменяйте 1.08 на 1.1 и запустите снова.', 'Run the program and see what it printed. Then change 1.08 to 1.1 and run it again.'),
  starter: {
    ru: 'import math\n\nused = 1.2      # занято, ТБ\ntotal = 10      # всего, ТБ\nrate = 1.08     # во сколько раз растёт объём за месяц\n\nprint(used * rate)           # через месяц\nprint(used * rate ** 12)     # через год: ** — возведение в степень\nprint(math.log(total / used) / math.log(rate))   # месяцев до заполнения\n',
    en: 'import math\n\nused = 1.2      # used, TB\ntotal = 10      # total, TB\nrate = 1.08     # how many times the volume grows in a month\n\nprint(used * rate)           # in a month\nprint(used * rate ** 12)     # in a year: ** raises to a power\nprint(math.log(total / used) / math.log(rate))   # months until full\n',
  },
};

export const PY_GROWTH: CsTask = {
  id: 'csmath.m00.py-growth',
  title: bi('Объём через несколько месяцев', 'The volume after some months'),
  prompt: bi(
    'Напишите функцию `volume(used, rate, months)`, которая возвращает объём через `months` месяцев, если сейчас занято `used`, а каждый месяц объём умножается на `1 + rate`. Например, `volume(1.2, 0.08, 1)` равно 1,296.',
    'Write a function `volume(used, rate, months)` that returns the volume after `months` months, if `used` is taken now and every month the volume is multiplied by `1 + rate`. For example, `volume(1.2, 0.08, 1)` is 1.296.',
  ),
  starter: { ru: 'def volume(used, rate, months):\n    # верните объём через months месяцев\n    return used\n', en: 'def volume(used, rate, months):\n    # return the volume after months months\n    return used\n' },
  tests: [
    {
      kind: 'values',
      id: 'values',
      fn: 'volume',
      compare: { close: { rel: 1e-9 } },
      cases: [
        { args: [1.2, 0.08, 1], expect: 1.296 },
        { args: [1.2, 0.08, 0], expect: 1.2 },
        { args: [2, 0.5, 3], expect: 6.75 },
        { args: [10, 0.1, 12], expect: 10 * 1.1 ** 12, hidden: true },
        { args: [3, 0.25, 5], expect: 3 * 1.25 ** 5, hidden: true },
      ],
    },
  ],
  pass: ['def volume(used, rate, months):\n    return used * (1 + rate) ** months\n', 'def volume(used, rate, months):\n    v = used\n    for m in range(months):\n        v = v * (1 + rate)\n    return v\n'],
  fail: ['def volume(used, rate, months):\n    return used * rate ** months\n', 'def volume(used, rate, months):\n    return used * (1 + rate * months)\n'],
};

export const PY_SUM: CsTask = {
  id: 'csmath.m00.py-sum',
  title: bi('Сумма по знаку ∑', 'A sum by the ∑ sign'),
  prompt: bi(
    'Напишите функцию `sum_squares(n)`, которая возвращает $\\sum_{i=1}^{n} i^2$ и считает её циклом `for`. Например, `sum_squares(4)` равно 30.',
    'Write a function `sum_squares(n)` that returns $\\sum_{i=1}^{n} i^2$ and computes it with a `for` loop. For example, `sum_squares(4)` is 30.',
  ),
  starter: { ru: 'def sum_squares(n):\n    total = 0\n    # пройдите i от 1 до n и прибавьте i ** 2\n    return total\n', en: 'def sum_squares(n):\n    total = 0\n    # run i from 1 to n and add i ** 2\n    return total\n' },
  tests: [
    { kind: 'values', id: 'values', fn: 'sum_squares', cases: [{ args: [4], expect: 30 }, { args: [1], expect: 1 }, { args: [0], expect: 0 }, { args: [10], expect: 385, hidden: true }, { args: [100], expect: 338350, hidden: true }] },
    { kind: 'structure', id: 'loop', rules: [{ rule: 'loop', fn: 'sum_squares', say: bi('Это задание тренирует цикл `for`, поэтому посчитайте сумму циклом.', 'This task practises the `for` loop: compute the sum with a loop.') }] },
  ],
  pass: ['def sum_squares(n):\n    total = 0\n    for i in range(1, n + 1):\n        total = total + i ** 2\n    return total\n', 'def sum_squares(n):\n    s = 0\n    for i in range(n):\n        s += (i + 1) * (i + 1)\n    return s\n'],
  fail: ['def sum_squares(n):\n    total = 0\n    for i in range(1, n):\n        total = total + i ** 2\n    return total\n', 'def sum_squares(n):\n    return n * (n + 1) * (2 * n + 1) // 6\n', 'def sum_squares(n):\n    total = 0\n    for i in range(1, n + 1):\n        total = total + i * 2\n    return total\n'],
};

export const PY_LOG: CsTask = {
  id: 'csmath.m00.py-log',
  title: bi('Логарифм по любому основанию', 'A logarithm to any base'),
  prompt: bi(
    'Напишите функцию `log_base(x, b)`, которая возвращает $\\log_b x$ через натуральный логарифм `math.log`. Например, `log_base(8, 2)` равно 3 с точностью до ошибки округления.',
    'Write a function `log_base(x, b)` that returns $\\log_b x$ through the natural logarithm `math.log`. For example, `log_base(8, 2)` is 3 up to rounding error.',
  ),
  starter: { ru: 'import math\n\ndef log_base(x, b):\n    # log_b x = ln x / ln b\n    return 0\n', en: 'import math\n\ndef log_base(x, b):\n    # log_b x = ln x / ln b\n    return 0\n' },
  tests: [
    {
      kind: 'values',
      id: 'values',
      fn: 'log_base',
      compare: { close: { rel: 1e-9, abs: 1e-12 } },
      cases: [{ args: [8, 2], expect: 3 }, { args: [0.001, 10], expect: -3 }, { args: [1, 7], expect: 0 }, { args: [50, 3], expect: Math.log(50) / Math.log(3), hidden: true }, { args: [8.333, 1.08], expect: Math.log(8.333) / Math.log(1.08), hidden: true }],
    },
  ],
  pass: ['import math\n\ndef log_base(x, b):\n    return math.log(x) / math.log(b)\n', 'import math\n\ndef log_base(x, b):\n    return math.log(x, b)\n', 'import math\n\ndef log_base(x, b):\n    return math.log10(x) / math.log10(b)\n'],
  fail: ['import math\n\ndef log_base(x, b):\n    return math.log(b) / math.log(x) if x != 1 else 0\n', 'import math\n\ndef log_base(x, b):\n    return math.log(x / b)\n'],
};

// ── lab «Когда заполнится хранилище» ──

/** The reference: the smallest whole n with used·(1 + rate)ⁿ ≥ total, counted month by month. */
const MONTHS_REF = 'def months_to_fill(used, total, rate):\n    n = 0\n    v = used\n    while v < total:\n        v = v * (1 + rate)\n        n = n + 1\n    return n\n';

/** Fifty random inputs: used 0.5–5 TB, total 1.5–40 times more, growth 1–30 % a month. */
const GEN = 'def gen(rng, i):\n    used = round(rng.uniform(0.5, 5), 2)\n    total = round(used * rng.uniform(1.5, 40), 2)\n    rate = round(rng.uniform(0.01, 0.3), 3)\n    return [used, total, rate]\n';

/**
 * A formula answer may differ from the month-by-month count by one only when
 * log(total/used)/log(1 + rate) is a whole number up to rounding error: then
 * the two ways round the boundary month differently, and both are right.
 * A mismatch is explained in both page languages (a dict with `ru` and `en`):
 * the English «expected 30 months, got 29» puzzled a learner (UX round of 31.12.2026).
 */
const CHECKER = "import math\ndef check(args, got, expect):\n    used, total, rate = args\n    if got == expect:\n        return True\n    x = math.log(total / used) / math.log(1 + rate) if total > used else 0\n    if abs(x - round(x)) < 1e-9 and isinstance(got, int) and abs(got - expect) <= 1:\n        return True\n    return {'ru': 'Эталон насчитал месяцев: ' + str(expect) + ', а функция вернула ' + repr(got) + '.', 'en': 'The reference counted ' + str(expect) + ' months, but the function returned ' + repr(got) + '.'}\n";

const fixed = (fn: string) => ({
  kind: 'values' as const,
  id: 'examples',
  fn,
  compare: { checker: CHECKER },
  cases: [
    { args: [1.2, 10, 0.08], expect: 28 },
    { args: [5, 5, 0.1], expect: 0 },
    { args: [6, 5, 0.1], expect: 0 },
    { args: [1, 2, 1], expect: 1 },
    { args: [1, 1000, 0.5], expect: 18, hidden: true },
    { args: [0.75, 3, 0.02], expect: 71, hidden: true },
  ],
});

const property = (fn: string) => ({ kind: 'property' as const, id: 'random', fn, ref: MONTHS_REF.replace('months_to_fill', fn), gen: GEN, count: 50, shrink: false, compare: { checker: CHECKER } });

const LOOP_TESTS: TestSpec[] = [fixed('months_to_fill'), property('months_to_fill')];
const FORMULA_TESTS: TestSpec[] = [
  { kind: 'structure', id: 'no-loop', rules: [{ rule: 'loop', must: false, fn: 'months_formula', say: bi('Во второй версии не должно быть цикла: ответ даёт одна формула с логарифмом.', 'The second version must have no loop: one formula with a logarithm gives the answer.') }, { rule: 'recursion', must: false, fn: 'months_formula', say: bi('Рекурсия здесь тоже перебирает месяцы один за другим, а нужна формула.', 'Recursion here is also going month by month; a formula is needed.') }] },
  fixed('months_formula'),
  property('months_formula'),
];

const LOOP_PASS = [MONTHS_REF, 'def months_to_fill(used, total, rate):\n    n = 0\n    while used * (1 + rate) ** n < total:\n        n += 1\n    return n\n'];
const LOOP_FAIL = [
  // The learner's endless loop: the volume is multiplied by rate, shrinks towards zero and never reaches total.
  'def months_to_fill(used, total, rate):\n    n = 0\n    v = used\n    while v < total:\n        v = v * rate\n        n = n + 1\n    return n\n',
  'def months_to_fill(used, total, rate):\n    n = 0\n    v = used\n    while v < total:\n        v = v + used * rate\n        n = n + 1\n    return n\n',
  'def months_to_fill(used, total, rate):\n    n = 1\n    v = used\n    while v < total:\n        v = v * (1 + rate)\n        n = n + 1\n    return n\n',
];
const FORMULA_PASS = [
  'import math\n\ndef months_formula(used, total, rate):\n    if used >= total:\n        return 0\n    return math.ceil(math.log(total / used) / math.log(1 + rate))\n',
  'import math\n\ndef months_formula(used, total, rate):\n    return max(0, math.ceil(math.log(total / used, 1 + rate)))\n',
];
const FORMULA_FAIL = [
  'import math\n\ndef months_formula(used, total, rate):\n    return math.floor(math.log(total / used) / math.log(1 + rate))\n',
  'import math\n\ndef months_formula(used, total, rate):\n    return math.ceil(math.log(total / used) / math.log(rate))\n',
  'import math\n\ndef months_formula(used, total, rate):\n    return math.ceil(math.log(total - used) / math.log(1 + rate))\n',
  'def months_formula(used, total, rate):\n    n = 0\n    while used * (1 + rate) ** n < total:\n        n += 1\n    return n\n',
];

const LOOP_PROMPT = bi(
  'Напишите функцию `months_to_fill(used, total, rate)`. Сейчас занято `used` терабайт из `total`, и каждый месяц объём умножается на `1 + rate`. Функция возвращает наименьшее целое число месяцев n, при котором объём станет не меньше `total`. Если хранилище уже заполнено, функция возвращает 0. Считайте месяц за месяцем в цикле. Проверка сравнит ответ с эталоном на примерах и на 50 случайных входах.',
  'Write a function `months_to_fill(used, total, rate)`. `used` terabytes of `total` are taken now, and every month the volume is multiplied by `1 + rate`. The function returns the smallest whole number of months n after which the volume is at least `total`. If the storage is already full, the function returns 0. Count month by month, with a loop. The check compares the answer with a reference on examples and on 50 random inputs.',
);
const FORMULA_PROMPT = bi(
  'Теперь напишите функцию `months_formula(used, total, rate)`, которая возвращает то же число без цикла, одной формулой с логарифмом: n — наименьшее целое число, для которого n ≥ ln(total/used) / ln(1 + rate). Натуральный логарифм ln в Python записывается как `math.log`, а округляет число вверх до целого функция `math.ceil`. Обе функции входят в модуль `math`, и первая строка заготовки `import math` подключает этот модуль. Проверка разберёт синтаксическое дерево функции и убедится, что цикла в ней нет.',
  'Now write a function `months_formula(used, total, rate)` that returns the same number without a loop, with one formula with a logarithm: n is the smallest whole number with n ≥ ln(total/used) / ln(1 + rate). In Python the natural logarithm ln is written `math.log`, and the function `math.ceil` rounds a number up to a whole one. Both functions belong to the module `math`, and the first line of the starter, `import math`, makes this module available. The check parses the syntax tree of the function and makes sure it has no loop.',
);

/**
 * One call gets two seconds and the whole check twenty: the reference needs a few hundred steps at
 * most, so an endless loop is reported in seconds rather than after 40 (UX round of 31.12.2026).
 */
const LAB_LIMITS = { limits: { timeMs: 2000 }, totalMs: 20_000 };

/** The last lines of every starter: «Запустить» prints the answer for the module's storage, so a run is never empty. */
const CALL = (fn: string, ru: boolean) => `\n# ${ru ? 'для рабочей задачи модуля: 28' : 'for the module problem: 28'}\nprint(${fn}(1.2, 10, 0.08))\n`;

export const LAB_LOOP_BEGINNER: CsTask = {
  id: 'csmath.m00.lab-loop-b',
  title: bi('Месяц за месяцем', 'Month by month'),
  prompt: LOOP_PROMPT,
  starter: {
    ru: 'def months_to_fill(used, total, rate):\n    n = 0      # прошло месяцев\n    v = used   # объём сейчас\n    while v < total:\n        # объём через месяц:\n        v = ...\n        # прошёл ещё месяц:\n        n = ...\n    return n\n' + CALL('months_to_fill', true),
    en: 'def months_to_fill(used, total, rate):\n    n = 0      # months passed\n    v = used   # the volume now\n    while v < total:\n        # the volume a month later:\n        v = ...\n        # one more month passed:\n        n = ...\n    return n\n' + CALL('months_to_fill', false),
  },
  tests: LOOP_TESTS,
  pass: LOOP_PASS,
  fail: LOOP_FAIL,
  ...LAB_LIMITS,
};

export const LAB_LOOP_EXPERIENCED: CsTask = {
  ...LAB_LOOP_BEGINNER,
  id: 'csmath.m00.lab-loop-x',
  starter: { ru: 'def months_to_fill(used, total, rate):\n    pass\n' + CALL('months_to_fill', true), en: 'def months_to_fill(used, total, rate):\n    pass\n' + CALL('months_to_fill', false) },
};

export const LAB_FORMULA_BEGINNER: CsTask = {
  id: 'csmath.m00.lab-formula-b',
  title: bi('Одной формулой', 'With one formula'),
  prompt: FORMULA_PROMPT,
  starter: {
    ru: 'import math  # math.log и math.ceil\n\ndef months_formula(used, total, rate):\n    if used >= total:\n        return 0\n    # ln(total/used) и ln(1 + rate):\n    a = ...  # math.log(...)\n    b = ...  # math.log(...)\n    x = a / b\n    # x, округлённое вверх:\n    return ...  # math.ceil(...)\n' + CALL('months_formula', true),
    en: 'import math  # math.log and math.ceil\n\ndef months_formula(used, total, rate):\n    if used >= total:\n        return 0\n    # ln(total/used) and ln(1 + rate):\n    a = ...  # math.log(...)\n    b = ...  # math.log(...)\n    x = a / b\n    # x rounded up:\n    return ...  # math.ceil(...)\n' + CALL('months_formula', false),
  },
  tests: FORMULA_TESTS,
  pass: FORMULA_PASS,
  fail: FORMULA_FAIL,
  ...LAB_LIMITS,
};

export const LAB_FORMULA_EXPERIENCED: CsTask = {
  ...LAB_FORMULA_BEGINNER,
  id: 'csmath.m00.lab-formula-x',
  starter: { ru: 'import math\n\ndef months_formula(used, total, rate):\n    pass\n' + CALL('months_formula', true), en: 'import math\n\ndef months_formula(used, total, rate):\n    pass\n' + CALL('months_formula', false) },
};

// ── exam ──

/** The number of binary digits of n ≥ 1 without converting to a string or looping: ⌊log₂ n⌋ + 1, with integer arithmetic for exactness. */
export const EXAM_BITS: CsTask = {
  id: 'csmath.exam.m00.bits',
  title: bi('Сколько битов у числа', 'How many bits a number has'),
  prompt: bi(
    'Напишите функцию `bits(n)`, которая для целого n ≥ 1 возвращает число цифр в двоичной записи n: `bits(1)` равно 1, `bits(5)` равно 3, `bits(8)` равно 4. Не используйте строки, функцию `bin` и метод `bit_length`, а цикл использовать можно.',
    'Write a function `bits(n)` that for a whole number n ≥ 1 returns the number of digits in the binary notation of n: `bits(1)` is 1, `bits(5)` is 3, `bits(8)` is 4. Do not use strings, the function `bin` or the method `bit_length`; a loop is allowed.',
  ),
  starter: 'def bits(n):\n    pass\n',
  tests: [
    { kind: 'structure', id: 'rules', rules: [{ rule: { call: 'bin' }, must: false, say: bi('Функция `bin` даёт готовую двоичную запись; посчитайте цифры сами.', 'The function `bin` gives the binary notation ready-made; count the digits yourself.') }, { rule: { call: 'bit_length' }, must: false, say: bi('Метод `bit_length` отвечает на вопрос задачи за вас.', 'The method `bit_length` answers the question for you.') }, { rule: { call: 'str' }, must: false, say: bi('Строки здесь не нужны: посчитайте цифры делением на 2.', 'Strings are not needed here: count by dividing by 2.') }, { rule: { call: 'format' }, must: false }] },
    { kind: 'values', id: 'examples', fn: 'bits', cases: [{ args: [1], expect: 1 }, { args: [5], expect: 3 }, { args: [8], expect: 4 }, { args: [7], expect: 3 }, { args: [1024], expect: 11, hidden: true }, { args: [2 ** 40 - 1], expect: 40, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'bits', ref: 'def bits(n):\n    return n.bit_length()\n', gen: 'def gen(rng, i):\n    return [rng.randint(1, 2 ** rng.randint(1, 60))]\n', count: 200 },
  ],
  pass: ['def bits(n):\n    k = 0\n    while n > 0:\n        n = n // 2\n        k = k + 1\n    return k\n', 'def bits(n):\n    k = 1\n    while 2 ** k <= n:\n        k += 1\n    return k\n'],
  fail: ['import math\n\ndef bits(n):\n    return math.ceil(math.log2(n))\n', 'def bits(n):\n    k = 0\n    while n > 1:\n        n = n // 2\n        k = k + 1\n    return k\n', 'def bits(n):\n    return len(bin(n)) - 2\n'],
};

export const M00_TASKS: CsTask[] = [PY_PLAY, PY_GROWTH, PY_SUM, PY_LOG, LAB_LOOP_BEGINNER, LAB_LOOP_EXPERIENCED, LAB_FORMULA_BEGINNER, LAB_FORMULA_EXPERIENCED, EXAM_BITS];
