// Code tasks of module 7 «Рекурсия»: the editors of lessons 7.1–7.4, the
// catalogue lab and the module exam. Each checked task carries reference
// solutions (`pass`) and typical wrong ones (`fail`); the course test runs
// all of them on real Python through the Node twin of the runner.
//
// Lists and strings are explained only in module 8, so the tasks here give
// nested lists ready-made and hide indexing in ready helper functions
// (`first`, `rest`, `name`), as plan §3.1 allows.

import { bi } from '../../../core/i18n';
import type { InputsTest } from '../layer';
import type { CsTask } from '../shared';
import type { CanvasTest, WayTest } from './layer';

const L = ['csintro'];
const CANVAS = ['csintro.canvas'];
const rec = (fn: string, ru: string, en: string) => ({ kind: 'structure' as const, id: 'recursive', rules: [{ rule: 'recursion' as const, fn, say: bi(ru, en) }] });

// ── 7.1 ──

export const FACT_RUN: CsTask = {
  id: 'csintro-m07-fact-run',
  title: bi('Факториал по шагам', 'Factorial step by step'),
  prompt: bi(
    'Запустите программу, а затем нажмите «По шагам» и пройдите её до конца. Следите за колонкой «Кадры»: сколько кадров `factorial` лежит в стопке, когда выполняется строка `return 1`, и в каком порядке они исчезают.',
    'Run the program, then press Step by step and walk through it to the end. Watch the Frames column: how many frames of `factorial` are on the stack when the line `return 1` runs, and in which order they disappear.',
  ),
  starter: 'def factorial(n):\n    if n == 1:\n        return 1\n    return n * factorial(n - 1)\n\n\nprint(factorial(4))\n',
};

const DOLLS_REF = 'def dolls(n):\n    if n == 1:\n        return 1\n    return 1 + dolls(n - 1)\n';

/** The first rung of lesson 7.1: the matryoshka count with only the recursive line missing. */
export const DOLLS: CsTask = {
  id: 'csintro-m07-dolls',
  title: bi('Матрёшки в коде', 'The dolls in code'),
  prompt: bi(
    'Функция `dolls(n)` считает матрёшек так же, как схема выше: `n` — сколько матрёшек в наборе, считая внешнюю. Базовый случай уже написан: самая маленькая матрёшка отвечает «одна». Допишите вместо `...` рекурсивный шаг: матрёшка спрашивает ту, что внутри, сколько матрёшек в наборе из n − 1, и прибавляет к ответу единицу за себя. Запустите программу: она должна напечатать 4.',
    'The function `dolls(n)` counts dolls the same way as the diagram above: `n` is how many dolls the set has, counting the outer one. The base case is already written: the smallest doll answers “one”. Write the recursive case in place of `...`: a doll asks the one inside how many dolls a set of n − 1 has, and adds one for itself to the answer. Run the program: it must print 4.',
  ),
  starter: {
    ru: 'def dolls(n):\n    # Базовый случай: самая маленькая матрёшка не открывается и отвечает «одна»\n    if n == 1:\n        return 1\n    # Рекурсивный шаг: спросите dolls для набора из n - 1 и прибавьте единицу за себя\n    return ...\n\n\nprint(dolls(4))\n',
    en: 'def dolls(n):\n    # Base case: the smallest doll does not open and answers “one”\n    if n == 1:\n        return 1\n    # Recursive case: ask dolls for a set of n - 1 and add one for yourself\n    return ...\n\n\nprint(dolls(4))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'dolls', cases: [{ args: [4], expect: 4 }, { args: [1], expect: 1 }, { args: [2], expect: 2 }, { args: [9], expect: 9, hidden: true }] },
    rec('dolls', 'Функция `dolls` должна вызывать саму себя для набора из n − 1 матрёшек.', 'The function `dolls` must call itself for a set of n − 1 dolls.'),
  ],
  pass: [`${DOLLS_REF}\nprint(dolls(4))\n`, 'def dolls(n):\n    if n == 1:\n        return 1\n    return dolls(n - 1) + 1\n'],
  fail: ['def dolls(n):\n    if n == 1:\n        return 1\n    return dolls(n - 1)\n', 'def dolls(n):\n    return n\n', 'def dolls(n):\n    if n == 1:\n        return 1\n    return 1 + dolls(n - 2)\n'],
};

const SUM_DIGITS_REF = 'def sum_digits(n):\n    if n < 10:\n        return n\n    return n % 10 + sum_digits(n // 10)\n';

export const SUM_DIGITS: CsTask = {
  id: 'csintro-m07-sum-digits',
  title: bi('Сумма цифр', 'The sum of digits'),
  prompt: bi(
    'Допишите рекурсивную функцию `sum_digits(n)`, которая возвращает сумму цифр неотрицательного целого числа `n`: для 2026 это 2 + 0 + 2 + 6 = 10. Подсказка: последнюю цифру числа даёт выражение `n % 10`, а число без последней цифры даёт выражение `n // 10`. Шаги уже подписаны в заготовке комментариями. Цикл здесь не годится: проверка требует, чтобы функция вызывала саму себя.',
    'Complete the recursive function `sum_digits(n)` that returns the sum of the digits of a non-negative whole number `n`: for 2026 it is 2 + 0 + 2 + 6 = 10. Hint: the last digit of a number is `n % 10`, and the number without its last digit is `n // 10`. The steps are already written in the starter as comments. A loop will not do here: the check requires the function to call itself.',
  ),
  starter: {
    ru: 'def sum_digits(n):\n    # 1. Базовый случай: у однозначного числа сумма цифр равна самому числу\n    if n < 10:\n        return ...\n    # 2. Рекурсивный шаг: последняя цифра n % 10 плюс сумма цифр числа n // 10\n    return ...\n\n\nprint(sum_digits(2026))\n',
    en: 'def sum_digits(n):\n    # 1. Base case: the digit sum of a one-digit number is the number itself\n    if n < 10:\n        return ...\n    # 2. Recursive case: the last digit n % 10 plus the digit sum of n // 10\n    return ...\n\n\nprint(sum_digits(2026))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'sum_digits', cases: [{ args: [2026], expect: 10 }, { args: [7], expect: 7 }, { args: [0], expect: 0 }, { args: [10], expect: 1 }, { args: [99999], expect: 45, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'sum_digits', ref: SUM_DIGITS_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 10 ** rng.randint(1, 12))]\n', count: 40 },
    rec('sum_digits', 'Функция `sum_digits` должна вызывать саму себя для числа без последней цифры.', 'The function `sum_digits` must call itself on the number without its last digit.'),
  ],
  pass: [
    `${SUM_DIGITS_REF}\nprint(sum_digits(2026))\n`,
    'def sum_digits(n):\n    if n == 0:\n        return 0\n    return n % 10 + sum_digits(n // 10)\n',
  ],
  fail: [
    'def sum_digits(n):\n    total = 0\n    while n > 0:\n        total = total + n % 10\n        n = n // 10\n    return total\n',
    'def sum_digits(n):\n    if n < 10:\n        return 0\n    return n % 10 + sum_digits(n // 10)\n',
    'def sum_digits(n):\n    if n < 10:\n        return n\n    return n // 10 + sum_digits(n % 10)\n',
  ],
};

const POWER_REF = 'def power(x, n):\n    if n == 0:\n        return 1\n    return x * power(x, n - 1)\n';

export const POWER: CsTask = {
  id: 'csintro-m07-power',
  title: bi('Степень без звёздочек', 'A power without stars'),
  prompt: bi(
    'Допишите рекурсивную функцию `power(x, n)`, которая возвращает `x` в степени `n` для целого `n` от 0 и больше, не пользуясь оператором `**`. Опирайтесь на два факта: любое число в нулевой степени равно 1, а xⁿ = x · xⁿ⁻¹.',
    'Complete the recursive function `power(x, n)` that returns `x` to the power `n` for a whole `n` from 0 up, without the operator `**`. Rely on two facts: any number to the power zero is 1, and xⁿ = x · xⁿ⁻¹.',
  ),
  starter: {
    ru: 'def power(x, n):\n    # 1. Базовый случай: при n == 0 ответ известен сразу\n    ...\n    # 2. Рекурсивный шаг: x в степени n равно x, умноженному на x в степени n - 1\n    ...\n\n\nprint(power(2, 10))\n',
    en: 'def power(x, n):\n    # 1. Base case: for n == 0 the answer is known at once\n    ...\n    # 2. Recursive case: x to the power n is x times x to the power n - 1\n    ...\n\n\nprint(power(2, 10))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'power', cases: [{ args: [2, 10], expect: 1024 }, { args: [5, 0], expect: 1 }, { args: [3, 1], expect: 3 }, { args: [-2, 3], expect: -8 }, { args: [7, 5], expect: 16807, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'power', ref: POWER_REF, gen: 'def gen(rng, i):\n    return [rng.randint(-9, 9), rng.randint(0, 30)]\n', count: 40 },
    rec('power', 'Функция `power` должна вызывать саму себя для степени на единицу меньше.', 'The function `power` must call itself for the power one smaller.'),
    { kind: 'structure', id: 'no-pow', rules: [{ rule: { node: 'Pow' }, must: false, say: bi('Оператор `**` в этой задаче использовать нельзя: степень нужно собрать умножениями.', 'The operator `**` is not allowed in this task: the power has to be built from multiplications.') }] },
  ],
  pass: [`${POWER_REF}\nprint(power(2, 10))\n`, 'def power(x, n):\n    if n == 0:\n        return 1\n    if n % 2 == 0:\n        half = power(x, n // 2)\n        return half * half\n    return x * power(x, n - 1)\n'],
  fail: [
    'def power(x, n):\n    if n == 1:\n        return x\n    return x * power(x, n - 1)\n',
    'def power(x, n):\n    return x ** n\n',
    'def power(x, n):\n    if n == 0:\n        return 0\n    return x * power(x, n - 1)\n',
  ],
};

const HELPERS = {
  ru: 'def first(s):\n    """Первый символ строки s."""\n    return s[0]\n\n\ndef rest(s):\n    """Строка s без первого символа."""\n    return s[1:]\n',
  en: 'def first(s):\n    """The first character of the string s."""\n    return s[0]\n\n\ndef rest(s):\n    """The string s without its first character."""\n    return s[1:]\n',
};
const REVERSE_REF = 'def reverse(s):\n    if s == "":\n        return ""\n    return reverse(rest(s)) + first(s)\n';

export const REVERSE: CsTask = {
  id: 'csintro-m07-reverse',
  title: bi('Строка задом наперёд', 'A string backwards'),
  prompt: bi(
    'Допишите рекурсивную функцию `reverse(s)`, которая возвращает строку `s`, записанную задом наперёд: из `"трамвай"` получается `"йавмарт"`. В заготовке уже есть две готовые функции: `first(s)` возвращает первый символ строки, а `rest(s)` возвращает строку без первого символа. Как они устроены внутри, курс объяснит в модуле 8. Базовым случаем служит пустая строка `""`: записанная задом наперёд, она остаётся пустой.',
    'Complete the recursive function `reverse(s)` that returns the string `s` written backwards: `"tramway"` becomes `"yawmart"`. The template already has two ready functions: `first(s)` returns the first character of a string, and `rest(s)` returns the string without its first character; module 8 explains how they work inside. The base case is the empty string `""`: reversed, it is empty too.',
  ),
  starter: {
    ru: `${HELPERS.ru}\n\ndef reverse(s):\n    # 1. Базовый случай: пустая строка задом наперёд остаётся пустой\n    if s == "":\n        return ...\n    # 2. Рекурсивный шаг: переверните rest(s), а первый символ first(s) поставьте в конец\n    return ...\n\n\nprint(reverse("трамвай"))\n`,
    en: `${HELPERS.en}\n\ndef reverse(s):\n    # 1. Base case: the empty string backwards is still empty\n    if s == "":\n        return ...\n    # 2. Recursive case: reverse rest(s) and put the first character first(s) at the end\n    return ...\n\n\nprint(reverse("tramway"))\n`,
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'reverse', cases: [{ args: ['tramway'], expect: 'yawmart' }, { args: [''], expect: '' }, { args: ['a'], expect: 'a' }, { args: ['трамвай'], expect: 'йавмарт' }, { args: ['level 7'], expect: '7 level', hidden: true }] },
    { kind: 'property', id: 'random', fn: 'reverse', ref: `${HELPERS.en}\n${REVERSE_REF}`, gen: 'def gen(rng, i):\n    return ["".join(rng.choice("abcxyz 019") for _ in range(rng.randint(0, 30)))]\n', count: 40 },
    rec('reverse', 'Функция `reverse` должна вызывать саму себя для строки без первого символа.', 'The function `reverse` must call itself on the string without its first character.'),
  ],
  pass: [`${HELPERS.ru}\n\n${REVERSE_REF}\n\nprint(reverse("трамвай"))\n`, `${HELPERS.en}\n\ndef reverse(s):\n    if len(s) <= 1:\n        return s\n    return reverse(rest(s)) + first(s)\n`],
  fail: [
    `${HELPERS.en}\n\ndef reverse(s):\n    if s == "":\n        return ""\n    return first(s) + reverse(rest(s))\n`,
    `${HELPERS.en}\n\ndef reverse(s):\n    return reverse(rest(s)) + first(s)\n`,
    `${HELPERS.en}\n\ndef reverse(s):\n    return s[::-1]\n`,
  ],
};

// ── 7.2 ──

const TOTAL_REF = 'def total(n):\n    if n == 0:\n        return 0\n    return n + total(n - 1)\n';

export const FIX_BASE: CsTask = {
  id: 'csintro-m07-fix-base',
  title: bi('Верните базовый случай', 'Put the base case back'),
  prompt: bi(
    'Функция `total(n)` должна возвращать сумму 1 + 2 + … + n, а для 0 возвращать 0. Запустите программу: она завершится ошибкой `RecursionError`, потому что у функции нет базового случая. Добавьте его так, чтобы `total(10)` вернула 55, а функция осталась рекурсивной.',
    'The function `total(n)` must return the sum 1 + 2 + … + n, and 0 for 0. Run the program: it ends with a `RecursionError` because the function has no base case. Add one so that `total(10)` returns 55 while the function stays recursive.',
  ),
  starter: 'def total(n):\n    return n + total(n - 1)\n\n\nprint(total(10))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'total', cases: [{ args: [10], expect: 55 }, { args: [0], expect: 0 }, { args: [1], expect: 1 }, { args: [100], expect: 5050, hidden: true }] },
    rec('total', 'Функция `total` должна остаться рекурсивной: верните базовый случай, а вызов `total(n - 1)` оставьте.', 'The function `total` must stay recursive: add the base case back and keep the call `total(n - 1)`.'),
  ],
  pass: [`${TOTAL_REF}\nprint(total(10))\n`, 'def total(n):\n    if n <= 0:\n        return 0\n    return n + total(n - 1)\n'],
  fail: ['def total(n):\n    if n == 1:\n        return 1\n    return n + total(n - 1)\n', 'def total(n):\n    return n * (n + 1) // 2\n', 'def total(n):\n    if n == 0:\n        return 1\n    return n + total(n - 1)\n'],
};

const EVENS_REF = 'def every_other(n):\n    if n <= 0:\n        return 0\n    return n + every_other(n - 2)\n';

export const SKIP_BASE: CsTask = {
  id: 'csintro-m07-skip-base',
  title: bi('Базовый случай, до которого не дойти', 'A base case that is never reached'),
  prompt: bi(
    'Функция `every_other(n)` складывает n, n − 2, n − 4 и так далее, пока числа положительны: для 6 это 6 + 4 + 2 = 12, для 7 это 7 + 5 + 3 + 1 = 16. Базовый случай в ней есть, но для нечётных чисел функция завершается ошибкой `RecursionError`. Проверьте это на `every_other(7)`, найдите причину и исправьте базовый случай.',
    'The function `every_other(n)` adds n, n − 2, n − 4 and so on while the numbers are positive: for 6 it is 6 + 4 + 2 = 12, for 7 it is 7 + 5 + 3 + 1 = 16. It has a base case, but for odd numbers the function ends with a `RecursionError`. Check this with `every_other(7)`, find the cause and fix the base case.',
  ),
  starter: 'def every_other(n):\n    if n == 0:\n        return 0\n    return n + every_other(n - 2)\n\n\nprint(every_other(6))\nprint(every_other(7))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'every_other', cases: [{ args: [6], expect: 12 }, { args: [7], expect: 16 }, { args: [0], expect: 0 }, { args: [1], expect: 1 }, { args: [2], expect: 2 }, { args: [99], expect: 2500, hidden: true }] },
    rec('every_other', 'Функция `every_other` должна остаться рекурсивной: исправьте условие базового случая.', 'The function `every_other` must stay recursive: fix the condition of the base case.'),
  ],
  pass: [`${EVENS_REF}\nprint(every_other(6))\nprint(every_other(7))\n`, 'def every_other(n):\n    if n < 2:\n        return n\n    return n + every_other(n - 2)\n'],
  fail: ['def every_other(n):\n    if n == 1:\n        return 1\n    return n + every_other(n - 2)\n', 'def every_other(n):\n    if n <= 0:\n        return 0\n    return n + every_other(n - 1)\n'],
};

export const LIMIT_PLAY: CsTask = {
  id: 'csintro-m07-limit',
  title: bi('Предел глубины', 'The depth limit'),
  prompt: bi(
    'Программа печатает предел глубины рекурсии и спускается рекурсией на 500 уровней. Запустите её, затем замените 500 на 2000 и запустите снова. Вызов `sys.setrecursionlimit()` может увеличить предел, но слишком большой предел приводит к аварийному завершению самого интерпретатора, поэтому глубокую рекурсию обычно переписывают циклом.',
    'The program prints the recursion depth limit and descends 500 levels by recursion. Run it, then replace 500 with 2000 and run it again. The call `sys.setrecursionlimit()` can raise the limit, but too high a limit makes the interpreter itself crash, so deep recursion is usually rewritten as a loop.',
  ),
  starter: 'import sys\n\nprint(sys.getrecursionlimit())\n\n\ndef down(n):\n    if n == 0:\n        return 0\n    return 1 + down(n - 1)\n\n\nprint(down(500))\n',
};

// ── 7.3 ──

export const FIB_COUNT: CsTask = {
  id: 'csintro-m07-fib-count',
  title: bi('Сколько раз вызывается fib', 'How many times fib is called'),
  prompt: bi(
    'Программа считает шестое число Фибоначчи и заодно считает вызовы: первая строка функции прибавляет единицу к глобальному счётчику `calls`. Запустите её и сравните второе напечатанное число со счётчиком на схеме. Затем замените `fib(6)` на `fib(20)` и посмотрите, насколько вырастет число вызовов.',
    'The program computes the sixth Fibonacci number and counts the calls on the way: the first line of the function adds one to the global counter `calls`. Run it and compare the second printed number with the counter in the diagram. Then replace `fib(6)` with `fib(20)` and see how much the number of calls grows.',
  ),
  starter: 'calls = 0\n\n\ndef fib(n):\n    global calls\n    calls = calls + 1\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\n\nprint(fib(6))\nprint(calls)\n',
};

export const MEMO_RUN: CsTask = {
  id: 'csintro-m07-memo-run',
  title: bi('fib с памятью', 'fib with a memory'),
  prompt: bi(
    'Здесь fib запоминает каждый найденный ответ в таблице `known`, а повторный вызов сначала заглядывает в неё. В такой таблице каждому аргументу сопоставлен ответ: запись `known = {}` создаёт пустую таблицу, проверка `n in known` ищет в ней аргумент, а присваивание `known[n] = value` записывает ответ. Подробно такие таблицы разбирает модуль 8. Запустите программу и сравните число вызовов с тем, что напечатал предыдущий редактор, затем попробуйте `fib(90)`.',
    'Here fib remembers every answer found in the table `known`, and a repeated call looks into it first. Such a table pairs each argument with its answer: `known = {}` makes an empty table, the test `n in known` looks for an argument in it, and the assignment `known[n] = value` writes an answer down. Module 8 covers such tables in detail. Run the program and compare the number of calls with what the previous editor printed, then try `fib(90)`.',
  ),
  starter: 'calls = 0\nknown = {}\n\n\ndef fib(n):\n    global calls\n    calls = calls + 1\n    if n in known:\n        return known[n]\n    if n < 2:\n        value = n\n    else:\n        value = fib(n - 1) + fib(n - 2)\n    known[n] = value\n    return value\n\n\nprint(fib(6))\nprint(calls)\n',
};

const MOVES_REF = 'def moves(n):\n    if n == 0:\n        return 0\n    return 2 * moves(n - 1) + 1\n';

export const MOVES_COUNT: CsTask = {
  id: 'csintro-m07-moves',
  title: bi('Число ходов', 'The number of moves'),
  prompt: bi(
    'Допишите рекурсивную функцию `moves(n)`, которая возвращает, сколько ходов делает рекурсивное решение ханойских башен для `n` дисков. Опирайтесь на устройство решения: перенести n − 1 дисков, сделать один ход большим диском и снова перенести n − 1 дисков. Чтобы перенести ноль дисков, ходов не нужно.',
    'Complete the recursive function `moves(n)` that returns how many moves the recursive solution of the towers of Hanoi makes for `n` discs. Rely on how the solution works: move n − 1 discs, make one move with the big disc, and move n − 1 discs again. Zero discs take zero moves.',
  ),
  starter: {
    ru: 'def moves(n):\n    # 1. Базовый случай: чтобы перенести ноль дисков, ходов не нужно\n    ...\n    # 2. Рекурсивный шаг: ходы на n - 1 дисков, один ход большого диска и снова ходы на n - 1 дисков\n    ...\n\n\nprint(moves(3))\n',
    en: 'def moves(n):\n    # 1. Base case: moving zero discs takes no moves\n    ...\n    # 2. Recursive case: the moves for n - 1 discs, one move of the big disc and the moves for n - 1 discs again\n    ...\n\n\nprint(moves(3))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'moves', cases: [{ args: [0], expect: 0 }, { args: [1], expect: 1 }, { args: [3], expect: 7 }, { args: [10], expect: 1023 }, { args: [20], expect: 1048575, hidden: true }] },
    rec('moves', 'Функция `moves` должна вызывать саму себя для n − 1 дисков: формулу 2ⁿ − 1 здесь нужно не вспомнить, а получить.', 'The function `moves` must call itself for n − 1 discs: here the formula 2ⁿ − 1 is to be derived, not recalled.'),
  ],
  pass: [`${MOVES_REF}\nprint(moves(3))\n`, 'def moves(n):\n    if n == 0:\n        return 0\n    return moves(n - 1) + 1 + moves(n - 1)\n'],
  fail: ['def moves(n):\n    return 2 ** n - 1\n', 'def moves(n):\n    if n == 0:\n        return 0\n    return 2 * moves(n - 1)\n', 'def moves(n):\n    if n == 1:\n        return 1\n    return 2 * moves(n - 1) + 1\n'],
};

const HANOI_REF = 'n = 3\n\n\ndef hanoi(n, a, b, c):\n    if n == 0:\n        return\n    hanoi(n - 1, a, c, b)\n    print(a, "->", c)\n    hanoi(n - 1, b, a, c)\n\n\nhanoi(n, "A", "B", "C")\n';

export const HANOI_PRINT: CsTask = {
  id: 'csintro-m07-hanoi',
  title: bi('Решение ханойских башен', 'Solving the towers of Hanoi'),
  prompt: bi(
    'Функция `hanoi(n, a, b, c)` должна напечатать ходы, которые переносят `n` дисков со стержня `a` на стержень `c`, пользуясь стержнем `b` как запасным. Каждый ход печатается строкой вида `A -> C`. Допишите её тело по рекурсивному решению: перенести n − 1 дисков с `a` на `b`, напечатать ход большого диска с `a` на `c`, перенести n − 1 дисков с `b` на `c`. Проверка подставит в первую строку другие числа дисков и сравнит ходы с образцом.',
    'The function `hanoi(n, a, b, c)` must print the moves that take `n` discs from peg `a` to peg `c`, using peg `b` as the spare. Each move is printed as a line like `A -> C`. Write its body by the recursive solution: move n − 1 discs from `a` to `b`, print the move of the big disc from `a` to `c`, move n − 1 discs from `b` to `c`. The check puts other numbers of discs into the first line and compares the moves with the sample.',
  ),
  starter: 'n = 3\n\n\ndef hanoi(n, a, b, c):\n    if n == 0:\n        return\n    print(a, "->", c)\n\n\nhanoi(n, "A", "B", "C")\n',
  tests: [
    { kind: 'layer:csintro.inputs', id: 'discs', names: ['n'], sets: [[1], [2], [3], [4], [5]], ref: HANOI_REF } satisfies InputsTest,
    rec('hanoi', 'Функция `hanoi` должна вызывать саму себя для n − 1 дисков.', 'The function `hanoi` must call itself for n − 1 discs.'),
  ],
  layers: L,
  pass: [HANOI_REF, 'n = 3\n\n\ndef hanoi(n, a, b, c):\n    if n == 1:\n        print(a, "->", c)\n        return\n    hanoi(n - 1, a, c, b)\n    print(a, "->", c)\n    hanoi(n - 1, b, a, c)\n\n\nhanoi(n, "A", "B", "C")\n'],
  fail: [
    'n = 3\n\n\ndef hanoi(n, a, b, c):\n    if n == 0:\n        return\n    hanoi(n - 1, a, b, c)\n    print(a, "->", c)\n    hanoi(n - 1, b, a, c)\n\n\nhanoi(n, "A", "B", "C")\n',
    'n = 3\nprint("A -> C")\nprint("A -> B")\nprint("C -> B")\nprint("A -> C")\nprint("B -> A")\nprint("B -> C")\nprint("A -> C")\n',
  ],
};

// ── 7.4 ──

const COUNT_REF = 'def count_books(section):\n    total = 0\n    for item in section:\n        if type(item) == list:\n            total = total + count_books(item)\n        else:\n            total = total + item\n    return total\n';
const NEST_GEN = `def gen(rng, i):
    def make(d):
        items = []
        for _ in range(rng.randint(0, 4)):
            if d < 6 and rng.random() < 0.4:
                items.append(make(d + 1))
            else:
                items.append(rng.randint(0, 50))
        return items
    return [make(0)]
`;

export const COUNT_BOOKS: CsTask = {
  id: 'csintro-m07-count-books',
  title: bi('Книги во вложенных полках', 'Books on nested shelves'),
  prompt: bi(
    'Раздел каталога записан списком в квадратных скобках. Элементами списка служат либо числа (столько книг стоит на полке), либо вложенные разделы, которые сами записаны такими же списками. Напишите рекурсивную функцию `count_books(section)`, которая возвращает число книг в разделе со всеми вложенными. Цикл `for item in section:` проходит по элементам списка, а проверка `type(item) == list` отвечает, раздел ли перед вами.',
    'A section of the catalogue is written as a list in square brackets. Its elements are either numbers (that many books stand on a shelf) or nested sections, written as lists of the same kind. Write a recursive function `count_books(section)` that returns the number of books in the section with all the nested ones. The loop `for item in section:` goes through the elements of a list, and the test `type(item) == list` tells whether an element is a section.',
  ),
  starter: 'def count_books(section):\n    total = 0\n    for item in section:\n        if type(item) == list:\n            total = total + 0\n        else:\n            total = total + item\n    return total\n\n\nscience = [12, [4, [7, 3], 1], [9]]\nprint(count_books(science))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'count_books', cases: [{ args: [[12, [4, [7, 3], 1], [9]]], expect: 36 }, { args: [[]], expect: 0 }, { args: [[5]], expect: 5 }, { args: [[[[[[2]]]]]], expect: 2 }, { args: [[[1, [1, [1, [1]]]], 1]], expect: 5, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'count_books', ref: COUNT_REF, gen: NEST_GEN, count: 40 },
    rec('count_books', 'Для вложенного раздела функция должна вызвать саму себя: глубина вложенности заранее неизвестна.', 'For a nested section the function must call itself: the depth of nesting is not known in advance.'),
  ],
  pass: [`${COUNT_REF}\nscience = [12, [4, [7, 3], 1], [9]]\nprint(count_books(science))\n`, 'def count_books(section):\n    total = 0\n    for item in section:\n        if type(item) == int:\n            total = total + item\n        else:\n            total = total + count_books(item)\n    return total\n'],
  fail: [
    'def count_books(section):\n    total = 0\n    for item in section:\n        if type(item) == list:\n            total = total + 0\n        else:\n            total = total + item\n    return total\n',
    'def count_books(section):\n    total = 0\n    for item in section:\n        if type(item) == list:\n            for x in item:\n                if type(x) != list:\n                    total = total + x\n        else:\n            total = total + item\n    return total\n',
  ],
};

const DEPTH_REF = 'def depth(section):\n    deepest = 0\n    for item in section:\n        if type(item) == list:\n            d = depth(item)\n            if d > deepest:\n                deepest = d\n    return deepest + 1\n';

export const DEPTH: CsTask = {
  id: 'csintro-m07-depth',
  title: bi('Сколько уровней в каталоге', 'How many levels the catalogue has'),
  prompt: bi(
    'Допишите рекурсивную функцию `depth(section)`, которая возвращает число уровней раздела: раздел без вложенных разделов имеет один уровень, раздел, в который вложен раздел без вложенных разделов, имеет два уровня, и так далее. Глубина раздела на единицу больше, чем глубина самого глубокого из вложенных в него разделов.',
    'Complete the recursive function `depth(section)` that returns the number of levels of a section: a section with no nested sections has one level, a section holding a section with no nested ones has two, and so on. The depth of a section is one more than the depth of the deepest section nested in it.',
  ),
  starter: {
    ru: 'def depth(section):\n    deepest = 0   # глубина самого глубокого вложенного раздела\n    for item in section:\n        if type(item) == list:\n            # узнайте глубину вложенного раздела вызовом depth и, если она больше deepest, запомните её\n            ...\n    # раздел на один уровень глубже своего самого глубокого вложенного раздела\n    return ...\n\n\nscience = [12, [4, [7, 3], 1], [9]]\nprint(depth(science))\n',
    en: 'def depth(section):\n    deepest = 0   # the depth of the deepest nested section\n    for item in section:\n        if type(item) == list:\n            # find the depth of the nested section by calling depth and, if it is greater than deepest, remember it\n            ...\n    # a section is one level deeper than its deepest nested section\n    return ...\n\n\nscience = [12, [4, [7, 3], 1], [9]]\nprint(depth(science))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'depth', cases: [{ args: [[12, [4, [7, 3], 1], [9]]], expect: 3 }, { args: [[]], expect: 1 }, { args: [[5, 6]], expect: 1 }, { args: [[[[[[2]]]]]], expect: 5 }, { args: [[[1], [[2]], 3]], expect: 3, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'depth', ref: DEPTH_REF, gen: NEST_GEN, count: 40 },
    rec('depth', 'Функция `depth` должна вызывать саму себя для вложенных разделов.', 'The function `depth` must call itself on the nested sections.'),
  ],
  pass: [`${DEPTH_REF}\nscience = [12, [4, [7, 3], 1], [9]]\nprint(depth(science))\n`, 'def depth(section):\n    best = 1\n    for item in section:\n        if type(item) == list:\n            best = max(best, 1 + depth(item))\n    return best\n'],
  fail: [
    'def depth(section):\n    d = 1\n    for item in section:\n        if type(item) == list:\n            d = d + depth(item)\n    return d\n',
    'def depth(section):\n    deepest = 0\n    for item in section:\n        if type(item) == list:\n            d = depth(item)\n            if d > deepest:\n                deepest = d\n    return deepest\n',
  ],
};

const KOCH_REF = 'from canvas import forward, left, right\n\ndepth = 2\n\n\ndef koch(length, depth):\n    if depth == 0:\n        forward(length)\n        return\n    koch(length / 3, depth - 1)\n    left(60)\n    koch(length / 3, depth - 1)\n    right(120)\n    koch(length / 3, depth - 1)\n    left(60)\n    koch(length / 3, depth - 1)\n\n\nfor side in range(3):\n    koch(300, depth)\n    right(120)\n';

export const KOCH: CsTask = {
  id: 'csintro-m07-koch',
  title: bi('Снежинка Коха', 'The Koch snowflake'),
  prompt: bi(
    'Модуль `canvas` управляет черепахой: `forward(d)` ведёт её вперёд на `d` шагов и рисует линию, а `left(a)` и `right(a)` поворачивают её на `a` градусов. Сейчас функция `koch` рисует отрезок прямой линией, и программа рисует треугольник. Сделайте функцию `koch` рекурсивной: при глубине больше нуля отрезок заменяется четырьмя отрезками втрое короче, а между ними черепаха поворачивает налево на 60°, направо на 120° и снова налево на 60°. Каждый из четырёх коротких отрезков рисуется той же функцией с глубиной на единицу меньше. Ручка глубины под редактором меняет строку `depth = …` и перезапускает программу.',
    'The module `canvas` drives a turtle: `forward(d)` moves it forward by `d` steps and draws a line, and `left(a)` and `right(a)` turn it by `a` degrees. Right now the function `koch` draws a segment as a straight line, and the program draws a triangle. Make the function `koch` recursive: at a depth above zero, the segment is replaced with four segments a third as long, and between them the turtle turns left by 60°, right by 120° and left by 60° again. Each of the four short segments is drawn by the same function with the depth one smaller. The depth slider under the editor changes the line `depth = …` and runs the program again.',
  ),
  starter: 'from canvas import forward, left, right\n\ndepth = 2\n\n\ndef koch(length, depth):\n    forward(length)\n\n\nfor side in range(3):\n    koch(300, depth)\n    right(120)\n',
  tests: [
    { kind: 'layer:csintro.canvas', id: 'drawing', name: 'depth', values: [0, 1, 2, 3], ref: KOCH_REF } satisfies CanvasTest,
    rec('koch', 'Функция `koch` должна рисовать четыре коротких отрезка, вызывая саму себя с меньшей глубиной.', 'The function `koch` must draw the four short segments by calling itself with a smaller depth.'),
  ],
  layers: CANVAS,
  trace: false,
  pass: [KOCH_REF, KOCH_REF.replace('    koch(length / 3, depth - 1)\n    left(60)\n    koch(length / 3, depth - 1)\n    right(120)\n    koch(length / 3, depth - 1)\n    left(60)\n    koch(length / 3, depth - 1)\n', '    for turn in [60, -120, 60, 0]:\n        koch(length / 3, depth - 1)\n        left(turn)\n')],
  fail: [
    KOCH_REF.replace('right(120)\n    koch(length / 3, depth - 1)\n    left(60)', 'right(60)\n    koch(length / 3, depth - 1)\n    left(60)'),
    KOCH_REF.replace('koch(length / 3, depth - 1)\n    left(60)\n    koch', 'koch(length / 2, depth - 1)\n    left(60)\n    koch'),
  ],
};

const TREE_HEAD = 'from canvas import forward, back, left, right\n\ndepth = 4\n\n\ndef square(size):\n    for side in range(4):\n        forward(size)\n        left(90)\n\n\n';
const TREE_REF = `${TREE_HEAD}def tree(size, depth):
    if depth == 0:
        return
    square(size)
    left(90)
    forward(size)
    right(90)
    left(45)
    tree(size * 0.7071, depth - 1)
    forward(size * 0.7071)
    right(90)
    tree(size * 0.7071, depth - 1)
    left(90)
    back(size * 0.7071)
    right(45)
    right(90)
    forward(size)
    left(90)


tree(80, depth)
`;

export const PYTHAGORAS: CsTask = {
  id: 'csintro-m07-pythagoras',
  title: bi('Дерево Пифагора', 'The Pythagoras tree'),
  prompt: bi(
    'Дерево Пифагора состоит из квадрата, на верхней стороне которого стоят два квадрата поменьше под углом 45°, на каждом из них стоят ещё по два квадрата, и так далее. Функция `tree` уже рисует квадрат, переходит в его левый верхний угол и рисует левую ветку. Затем она проходит вдоль основания левой ветки и оказывается в вершине, где сходятся обе ветки, лицом вправо-вверх. Допишите правую ветку в отмеченном месте: черепаха должна повернуть направо на 90°, нарисовать ветку тем же вызовом `tree`, что и левую, и повернуть обратно налево на 90°.',
    'The Pythagoras tree is a square with two smaller squares standing on its top side at 45°, two more on each of them, and so on. The function `tree` already draws a square, goes to its top left corner and draws the left branch. Then it walks along the base of the left branch and ends up at the top point where both branches meet, facing up and to the right. Write the right branch at the marked place: the turtle must turn right by 90°, draw the branch with the same call of `tree` as the left one, and turn back left by 90°.',
  ),
  starter: {
    ru: `${TREE_HEAD}def tree(size, depth):\n    if depth == 0:\n        return\n    square(size)\n    left(90)\n    forward(size)\n    right(90)\n    left(45)\n    tree(size * 0.7071, depth - 1)\n    forward(size * 0.7071)\n    # здесь правая ветка\n    back(size * 0.7071)\n    right(45)\n    right(90)\n    forward(size)\n    left(90)\n\n\ntree(80, depth)\n`,
    en: `${TREE_HEAD}def tree(size, depth):\n    if depth == 0:\n        return\n    square(size)\n    left(90)\n    forward(size)\n    right(90)\n    left(45)\n    tree(size * 0.7071, depth - 1)\n    forward(size * 0.7071)\n    # the right branch goes here\n    back(size * 0.7071)\n    right(45)\n    right(90)\n    forward(size)\n    left(90)\n\n\ntree(80, depth)\n`,
  },
  tests: [{ kind: 'layer:csintro.canvas', id: 'drawing', name: 'depth', values: [1, 2, 3, 5], ref: TREE_REF } satisfies CanvasTest],
  layers: CANVAS,
  trace: false,
  pass: [TREE_REF],
  fail: [TREE_REF.replace('    right(90)\n    tree(size * 0.7071, depth - 1)\n    left(90)\n', '    right(90)\n    left(90)\n'), TREE_REF.replace('    right(90)\n    tree(size * 0.7071, depth - 1)\n    left(90)\n', '    left(90)\n    tree(size * 0.7071, depth - 1)\n    right(90)\n')],
};

export const STACK_RUN: CsTask = {
  id: 'csintro-m07-stack-run',
  title: bi('Тот же подсчёт без рекурсии', 'The same count without recursion'),
  prompt: bi(
    'Здесь `count_books` считает книги без рекурсии. Разделы, которые ещё предстоит просмотреть, лежат в списке `todo`: `todo.pop()` снимает с него последний раздел, а `todo.append(item)` кладёт новый в конец. Подробно эти операции разберёт модуль 8. Запустите программу и сравните ответ с рекурсивной функцией, а затем пройдите её по шагам и посмотрите, как список `todo` растёт и уменьшается.',
    'Here `count_books` counts books without recursion. The sections still to be looked through lie in the list `todo`: `todo.pop()` takes the last section off it, and `todo.append(item)` puts a new one at the end. Module 8 covers these operations in detail. Run the program and compare the answer with the recursive function, then step through it and watch the list `todo` grow and shrink.',
  ),
  starter: 'def count_books(section):\n    total = 0\n    todo = [section]\n    while todo:\n        current = todo.pop()\n        for item in current:\n            if type(item) == list:\n                todo.append(item)\n            else:\n                total = total + item\n    return total\n\n\nscience = [12, [4, [7, 3], 1], [9]]\nprint(count_books(science))\n',
};

// ── Lab 7.L: the library catalogue ──

const NAME_HELPER = {
  ru: 'def name(section):\n    """Имя раздела: первый элемент его списка."""\n    return section[0]\n',
  en: 'def name(section):\n    """The name of a section: the first element of its list."""\n    return section[0]\n',
};
const CATALOG = {
  ru: 'catalog = ["Каталог", 40, ["Наука", 12, ["Физика", 5, ["Оптика", 3, ["Лазеры", 2]]], ["Химия", 8]], ["Искусство", 20, ["Музыка", 6]]]\n',
  en: 'catalog = ["Catalogue", 40, ["Science", 12, ["Physics", 5, ["Optics", 3, ["Lasers", 2]]], ["Chemistry", 8]], ["Arts", 20, ["Music", 6]]]\n',
};
const LAB_REC = `def count_books(section):
    total = 0
    for item in section:
        if type(item) == list:
            total = total + count_books(item)
        elif type(item) == int:
            total = total + item
    return total


def depth(section):
    deepest = 0
    for item in section:
        if type(item) == list:
            d = depth(item)
            if d > deepest:
                deepest = d
    return deepest + 1


def deepest(section):
    best = name(section)
    best_depth = 1
    for item in section:
        if type(item) == list:
            d = depth(item) + 1
            if d > best_depth:
                best_depth = d
                best = deepest(item)
    return best
`;
const LAB_STACK = `def count_books(section):
    total = 0
    todo = [section]
    while todo:
        current = todo.pop()
        for item in current:
            if type(item) == list:
                todo.append(item)
            elif type(item) == int:
                total = total + item
    return total


def depth(section):
    deepest = 0
    for item in section:
        if type(item) == list:
            d = depth(item)
            if d > deepest:
                deepest = d
    return deepest + 1


def deepest(section):
    best = name(section)
    best_depth = 1
    for item in section:
        if type(item) == list:
            d = depth(item) + 1
            if d > best_depth:
                best_depth = d
                best = deepest(item)
    return best
`;
const LAB_GEN = `def gen(rng, i):
    counter = [0]
    target = rng.randint(3, 12)
    def make(d, path):
        counter[0] += 1
        items = ["S" + path]
        for k in range(rng.randint(0, 3)):
            items.append(rng.randint(0, 30))
        kids = rng.randint(1, 3) if d < target else 0
        for k in range(kids):
            if k == 0 or rng.random() < 0.5:
                items.append(make(d + 1, path + "." + str(k + 1)))
        return items
    return [make(1, "1")]
`;
const LAB_MAIN = 'print(count_books(catalog))\nprint(deepest(catalog))\n';
export const LAB_STARTER = {
  ru: `my_way = "recursion"  # или "stack", если считаете книги циклом с явным стеком\n\n\n${NAME_HELPER.ru}\n\ndef count_books(section):\n    return 0\n\n\ndef deepest(section):\n    return name(section)\n\n\n${CATALOG.ru}${LAB_MAIN}`,
  en: `my_way = "recursion"  # or "stack" if you count the books with a loop and an explicit stack\n\n\n${NAME_HELPER.en}\n\ndef count_books(section):\n    return 0\n\n\ndef deepest(section):\n    return name(section)\n\n\n${CATALOG.en}${LAB_MAIN}`,
};

const LABT = 'csintro-m07-lab-catalog';

export const LAB: CsTask = {
  id: LABT,
  title: bi('Каталог библиотеки', 'The library catalogue'),
  prompt: bi(
    'Каждый раздел каталога записан списком, первым элементом которого стоит имя раздела, а дальше идут числа книг на полках и вложенные разделы, устроенные так же. Готовая функция `name(section)` возвращает имя раздела. Напишите две функции. `count_books(section)` возвращает число книг в разделе со всеми вложенными. `deepest(section)` возвращает имя самого глубокого раздела; если самых глубоких разделов несколько, функция возвращает имя того, который встречается первым при обходе разделов по порядку. В первой строке укажите, каким способом написана `count_books`: `my_way = "recursion"`, если функция вызывает саму себя, или `my_way = "stack"`, если она обходит разделы циклом с явным стеком.',
    'Each section of the catalogue is a list whose first element is the section’s name, followed by the numbers of books on shelves and by nested sections built the same way. The ready function `name(section)` returns the name of a section. Write two functions. `count_books(section)` returns the number of books in the section with all the nested ones. `deepest(section)` returns the name of the deepest section; if several sections are equally deep, it returns the name of the one met first when the sections are walked in order. In the first line, say how `count_books` is written: `my_way = "recursion"` if the function calls itself, or `my_way = "stack"` if it goes through the sections with a loop and an explicit stack.',
  ),
  starter: LAB_STARTER,
  tests: [
    { kind: 'property', id: 'count', fn: 'count_books', ref: `${NAME_HELPER.en}\n${LAB_REC}`, gen: LAB_GEN, count: 20 },
    { kind: 'property', id: 'deepest', fn: 'deepest', ref: `${NAME_HELPER.en}\n${LAB_REC}`, gen: LAB_GEN, count: 20 },
    { kind: 'layer:csintro.way', id: 'way', fn: 'count_books' } satisfies WayTest,
  ],
  layers: CANVAS,
  goals: [
    { id: 'count', label: bi('Функция считает книги в каталоге любой глубины: проверка запускает её на 20 случайных каталогах глубиной до 12 уровней', 'The function counts the books in a catalogue of any depth: the check runs it on 20 random catalogues up to 12 levels deep'), check: { when: `code.tasks[id="${LABT}"].tests[id=count].pass = true` } },
    { id: 'deepest', label: bi('Функция находит самый глубокий раздел', 'The function finds the deepest section'), check: { when: `code.tasks[id="${LABT}"].tests[id=deepest].pass = true` } },
    { id: 'way', label: bi('Подсчёт книг написан тем способом, который указан в строке my_way: рекурсией или циклом с явным стеком', 'The book count is written the way the line my_way says: by recursion or by a loop with an explicit stack'), check: { when: `code.tasks[id="${LABT}"].tests[id=way].pass = true` } },
  ],
  pass: [
    `my_way = "recursion"\n\n\n${NAME_HELPER.ru}\n\n${LAB_REC}\n\n${CATALOG.ru}${LAB_MAIN}`,
    `my_way = "stack"\n\n\n${NAME_HELPER.en}\n\n${LAB_STACK}\n\n${CATALOG.en}${LAB_MAIN}`,
  ],
  fail: [
    `my_way = "stack"\n\n\n${NAME_HELPER.en}\n\n${LAB_REC}\n\n${CATALOG.en}${LAB_MAIN}`,
    `my_way = "recursion"\n\n\n${NAME_HELPER.en}\n\n${LAB_REC.replace('            total = total + count_books(item)\n', '            total = total + 0\n')}\n\n${CATALOG.en}${LAB_MAIN}`,
    `my_way = "recursion"\n\n\n${NAME_HELPER.en}\n\n${LAB_REC.replace('            if d > best_depth:', '            if d >= best_depth:')}\n\n${CATALOG.en}${LAB_MAIN}`,
  ],
};

// ── the exam ──

const DIGITS_REF = 'def digits(n):\n    if n < 10:\n        return 1\n    return 1 + digits(n // 10)\n';
const GCD_REF = 'def gcd(a, b):\n    if b == 0:\n        return a\n    return gcd(b, a % b)\n';
const NESTED_SUM_REF = 'def nested_sum(items):\n    total = 0\n    for x in items:\n        if type(x) == list:\n            total = total + nested_sum(x)\n        else:\n            total = total + x\n    return total\n';

export const EXAM_REC: CsTask[] = [
  {
    id: 'csintro-m07-exam-digits',
    title: bi('Число цифр', 'The number of digits'),
    prompt: bi('Напишите рекурсивную функцию `digits(n)`, которая возвращает, сколько цифр в записи неотрицательного целого числа `n`: в числе 2026 четыре цифры, а в числе 0 одна. Функция должна вызывать саму себя.', 'Write a recursive function `digits(n)` that returns how many digits a non-negative whole number `n` has: 2026 has 4, and 0 has one. The function must call itself.'),
    starter: 'def digits(n):\n    ...\n\n\nprint(digits(2026))\n',
    tests: [
      { kind: 'values', id: 'cases', fn: 'digits', cases: [{ args: [2026], expect: 4 }, { args: [0], expect: 1 }, { args: [9], expect: 1 }, { args: [10], expect: 2, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'digits', ref: DIGITS_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 10 ** rng.randint(1, 15))]\n', count: 40 },
      rec('digits', 'Функция `digits` должна вызывать саму себя.', 'The function `digits` must call itself.'),
    ],
    pass: [DIGITS_REF],
    fail: ['def digits(n):\n    return len(str(n))\n', 'def digits(n):\n    if n == 0:\n        return 0\n    return 1 + digits(n // 10)\n'],
  },
  {
    id: 'csintro-m07-exam-gcd',
    title: bi('Наибольший общий делитель', 'The greatest common divisor'),
    prompt: bi('Напишите рекурсивную функцию `gcd(a, b)`, которая возвращает наибольший общий делитель неотрицательных целых `a` и `b` по правилу Евклида: если `b` равно нулю, ответом служит `a`, а иначе ответ такой же, как у пары `b` и `a % b`. Функция должна вызывать саму себя.', 'Write a recursive function `gcd(a, b)` that returns the greatest common divisor of non-negative whole numbers `a` and `b` by Euclid’s rule: if `b` is zero, the answer is `a`; otherwise the answer is the same as for the pair `b` and `a % b`. The function must call itself.'),
    starter: 'def gcd(a, b):\n    ...\n\n\nprint(gcd(84, 36))\n',
    tests: [
      { kind: 'values', id: 'cases', fn: 'gcd', cases: [{ args: [84, 36], expect: 12 }, { args: [7, 0], expect: 7 }, { args: [0, 5], expect: 5 }, { args: [17, 5], expect: 1, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'gcd', ref: GCD_REF, gen: 'def gen(rng, i):\n    k = rng.randint(1, 50)\n    return [k * rng.randint(0, 2000), k * rng.randint(0, 2000)]\n', count: 40 },
      rec('gcd', 'Функция `gcd` должна вызывать саму себя.', 'The function `gcd` must call itself.'),
    ],
    pass: [GCD_REF],
    fail: ['import math\n\n\ndef gcd(a, b):\n    return math.gcd(a, b)\n', 'def gcd(a, b):\n    if b == 0:\n        return b\n    return gcd(b, a % b)\n'],
  },
  {
    id: 'csintro-m07-exam-nested',
    title: bi('Сумма вложенных чисел', 'The sum of nested numbers'),
    prompt: bi('Список содержит числа и вложенные списки любой глубины, устроенные так же. Напишите рекурсивную функцию `nested_sum(items)`, которая возвращает сумму всех чисел на всех уровнях: для `[1, [2, [3]], 4]` это 10.', 'A list holds numbers and nested lists of any depth built the same way. Write a recursive function `nested_sum(items)` that returns the sum of all the numbers on all levels: for `[1, [2, [3]], 4]` it is 10.'),
    starter: 'def nested_sum(items):\n    ...\n\n\nprint(nested_sum([1, [2, [3]], 4]))\n',
    tests: [
      { kind: 'values', id: 'cases', fn: 'nested_sum', cases: [{ args: [[1, [2, [3]], 4]], expect: 10 }, { args: [[]], expect: 0 }, { args: [[[[]]]], expect: 0 }, { args: [[[[[5]]], -5]], expect: 0, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'nested_sum', ref: NESTED_SUM_REF, gen: NEST_GEN, count: 40 },
      rec('nested_sum', 'Функция `nested_sum` должна вызывать саму себя для вложенных списков.', 'The function `nested_sum` must call itself on the nested lists.'),
    ],
    pass: [NESTED_SUM_REF],
    fail: ['def nested_sum(items):\n    total = 0\n    for x in items:\n        if type(x) != list:\n            total = total + x\n    return total\n'],
  },
];

const WAYS_SLOW = 'def ways(n):\n    if n <= 1:\n        return 1\n    return ways(n - 1) + ways(n - 2)\n';
const PATHS_SLOW = 'def paths(rows, cols):\n    if rows == 0 or cols == 0:\n        return 1\n    return paths(rows - 1, cols) + paths(rows, cols - 1)\n';

export const EXAM_CACHE: CsTask[] = [
  {
    id: 'csintro-m07-exam-cache',
    title: bi('Лестница: ускорить без переписывания', 'Stairs: speed it up without rewriting'),
    prompt: bi(
      'Функция `ways(n)` считает, сколькими способами можно подняться по лестнице из `n` ступенек, шагая через одну или через две. Она верна, но для `ways(75)` ей понадобились бы годы, потому что одни и те же вызовы повторяются. В модуле `functools` стандартной библиотеки есть декоратор `lru_cache`, который запоминает ответы функции. Найдите в документации, как им пользоваться, и сделайте так, чтобы `ways(75)` считалась мгновенно; тело функции менять не нужно.',
      'The function `ways(n)` counts how many ways there are to climb a staircase of `n` steps, taking one or two steps at a time. It is correct, but `ways(75)` would take it years, because the same calls repeat. The module `functools` of the standard library has a decorator `lru_cache` that remembers a function’s answers. Find in the documentation how to use it and make `ways(75)` compute instantly; the function’s body needs no change.',
    ),
    starter: `${WAYS_SLOW}\n\nprint(ways(20))\n`,
    tests: [
      { kind: 'values', id: 'cases', fn: 'ways', cases: [{ args: [20], expect: 10946 }, { args: [1], expect: 1 }, { args: [2], expect: 2 }, { args: [75], expect: 3416454622906707 }, { args: [60], expect: 2504730781961, hidden: true }] },
    ],
    pass: [`from functools import lru_cache\n\n\n@lru_cache(maxsize=None)\n${WAYS_SLOW}\n\nprint(ways(20))\n`, `import functools\n\n\n@functools.cache\n${WAYS_SLOW}\n`, `from functools import lru_cache\n\n\n@lru_cache\n${WAYS_SLOW}\n`],
    fail: [`from functools import lru_cache\n\n\n@lru_cache\n${WAYS_SLOW.replace('return 1', 'return n')}\n`],
  },
  {
    id: 'csintro-m07-exam-cache-grid',
    title: bi('Пути по сетке: ускорить без переписывания', 'Grid paths: speed it up without rewriting'),
    prompt: bi(
      'Функция `paths(rows, cols)` считает, сколькими путями можно пройти по сетке улиц на `rows` кварталов вниз и `cols` кварталов вправо, если идти только вниз или вправо. Она верна, но для `paths(16, 16)` делает сотни миллионов вызовов, потому что одни и те же вызовы повторяются. В модуле `functools` стандартной библиотеки есть декоратор `lru_cache`, который запоминает ответы функции. Найдите в документации, как им пользоваться, и сделайте так, чтобы `paths(16, 16)` считалась мгновенно; тело функции менять не нужно.',
      'The function `paths(rows, cols)` counts how many paths lead across a grid of streets `rows` blocks down and `cols` blocks right, going only down or right. It is correct, but `paths(16, 16)` makes hundreds of millions of calls, because the same calls repeat. The module `functools` of the standard library has a decorator `lru_cache` that remembers a function’s answers. Find in the documentation how to use it and make `paths(16, 16)` compute instantly; the function’s body needs no change.',
    ),
    starter: `${PATHS_SLOW}\n\nprint(paths(3, 3))\n`,
    tests: [
      { kind: 'values', id: 'cases', fn: 'paths', cases: [{ args: [3, 3], expect: 20 }, { args: [2, 2], expect: 6 }, { args: [3, 0], expect: 1 }, { args: [16, 16], expect: 601080390 }, { args: [25, 20], expect: 3169870830126, hidden: true }] },
    ],
    pass: [`from functools import lru_cache\n\n\n@lru_cache(maxsize=None)\n${PATHS_SLOW}\n\nprint(paths(3, 3))\n`, `import functools\n\n\n@functools.cache\n${PATHS_SLOW}\n`],
    fail: [`from functools import lru_cache\n\n\n@lru_cache\n${PATHS_SLOW.replace('return 1', 'return 0')}\n`],
  },
];

export const M07_TASK_LIST: CsTask[] = [FACT_RUN, DOLLS, SUM_DIGITS, POWER, REVERSE, FIX_BASE, SKIP_BASE, LIMIT_PLAY, FIB_COUNT, MEMO_RUN, MOVES_COUNT, HANOI_PRINT, COUNT_BOOKS, DEPTH, KOCH, PYTHAGORAS, STACK_RUN, LAB, ...EXAM_REC, ...EXAM_CACHE];
