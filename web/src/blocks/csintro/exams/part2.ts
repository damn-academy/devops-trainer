// The exam of part 2 (csintro.exam.part2), after module 8: programming as
// thinking (plan, module 6: eight tasks; critical — a function with hidden
// tests, a recursive function, the state of memory with references). One
// task is drawn from each pool: a function by its description (critical,
// 20), a recursive function (critical, 20), the arrows of names after a
// program with lists and calls (critical, 15), the values after a loop
// (10), the line with an off-by-one mistake (10), local and global names
// (10), what a function gives back (5), and a string method found in the
// built-in help (beyond, 10), plus an "explain" question. The printed
// outputs are checked against real Python by the course test.

import { bi } from '../../../core/i18n';
import type { BugfindItem, Exam, ExamTask, LabelItem, QuizItem } from '../../../core/types';
import { examTab, examTask, options, predict, type CsTask } from '../shared';

const P = 'csintro.exam.part2';
const ask = bi('Что напечатает эта программа?', 'What will this program print?');

// ── a function by its description (critical) ──

const PAY_REF = 'def shift_pay(hours):\n    if hours <= 8:\n        return 10 * hours\n    return 80 + 15 * (hours - 8)\n';
const RUN_REF = 'def longest_run(s):\n    best = 0\n    run = 0\n    prev = None\n    for ch in s:\n        if ch == prev:\n            run += 1\n        else:\n            run = 1\n            prev = ch\n        if run > best:\n            best = run\n    return best\n';

export const PART2_FN: CsTask[] = [
  {
    id: 'csintro-part2-pay',
    title: bi('Оплата смены', 'The pay for a shift'),
    prompt: bi(
      'Напишите функцию `shift_pay(hours)`, которая получает число отработанных за смену часов (целое, от 0 до 16) и возвращает оплату в монетах. Первые 8 часов оплачиваются по 10 монет за час, а каждый час сверх восьми оплачивается по 15 монет, так что за 10 часов работник получает 110 монет.',
      'Write a function `shift_pay(hours)` that takes the number of hours worked in a shift (a whole number from 0 to 16) and returns the pay in coins. The first 8 hours are paid 10 coins an hour, and every hour over eight is paid 15 coins: for 10 hours a worker gets 110 coins.',
    ),
    starter: 'def shift_pay(hours):\n    ...\n',
    tests: [
      { kind: 'values', id: 'hidden', fn: 'shift_pay', cases: [{ args: [0], expect: 0, hidden: true }, { args: [5], expect: 50, hidden: true }, { args: [8], expect: 80, hidden: true }, { args: [9], expect: 95, hidden: true }, { args: [16], expect: 200, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'shift_pay', ref: PAY_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 16)]\n', count: 30 },
    ],
    pass: [PAY_REF, 'def shift_pay(hours):\n    return min(hours, 8) * 10 + max(0, hours - 8) * 15\n'],
    fail: [
      'def shift_pay(hours):\n    return 80 + 15 * (hours - 8)\n',
      'def shift_pay(hours):\n    if hours <= 8:\n        print(10 * hours)\n    else:\n        print(80 + 15 * (hours - 8))\n',
      'def shift_pay(hours):\n    if hours <= 8:\n        return 10 * hours\n    return 15 * hours\n',
    ],
  },
  {
    id: 'csintro-part2-run',
    title: bi('Самая длинная серия', 'The longest run'),
    prompt: bi(
      'Станция записывает погоду за каждый день одной буквой: `s` означает солнце, `r` означает дождь. Напишите функцию `longest_run(s)`, которая возвращает длину самой длинной серии одинаковых букв подряд. Для `"ssrrrs"` она возвращает 3, для `"r"` возвращает 1, а для пустой строки возвращает 0.',
      'A station writes the weather of each day as one letter: `s` means sun and `r` means rain. Write a function `longest_run(s)` that returns the length of the longest run of equal letters in a row. For `"ssrrrs"` it returns 3, for `"r"` it returns 1, and for an empty string it returns 0.',
    ),
    starter: 'def longest_run(s):\n    ...\n',
    tests: [
      { kind: 'values', id: 'hidden', fn: 'longest_run', cases: [{ args: ['ssrrrs'], expect: 3, hidden: true }, { args: [''], expect: 0, hidden: true }, { args: ['r'], expect: 1, hidden: true }, { args: ['ssrsss'], expect: 3, hidden: true }, { args: ['srsr'], expect: 1, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'longest_run', ref: RUN_REF, gen: 'def gen(rng, i):\n    return ["".join(rng.choice("sr") for _ in range(rng.randint(0, 15)))]\n', count: 40 },
    ],
    pass: [RUN_REF, 'def longest_run(s):\n    best = 0\n    i = 0\n    while i < len(s):\n        j = i\n        while j < len(s) and s[j] == s[i]:\n            j += 1\n        best = max(best, j - i)\n        i = j\n    return best\n'],
    fail: [
      // Updates the best run only when the letter changes, so a run at the very end is lost.
      'def longest_run(s):\n    best = 0\n    run = 0\n    prev = None\n    for ch in s:\n        if ch == prev:\n            run += 1\n        else:\n            best = max(best, run)\n            run = 1\n            prev = ch\n    return best\n',
      'def longest_run(s):\n    runs = 0\n    prev = None\n    for ch in s:\n        if ch != prev:\n            runs += 1\n            prev = ch\n    return runs\n',
    ],
  },
];

// ── a recursive function (critical) ──

const DIGIT_REF = 'def count_digit(n, d):\n    if n < 10:\n        return 1 if n == d else 0\n    return count_digit(n // 10, d) + (1 if n % 10 == d else 0)\n';
const NEST_REF = 'def nested_sum(data):\n    total = 0\n    for x in data:\n        if type(x) == list:\n            total += nested_sum(x)\n        else:\n            total += x\n    return total\n';
const recursion = (fn: string, noLoops: boolean): CsTask['tests'] => [{
  kind: 'structure',
  id: 'shape',
  rules: [
    { rule: 'recursion', fn, say: bi(`Функция \`${fn}\` должна вызывать сама себя.`, `The function \`${fn}\` has to call itself.`) },
    ...(noLoops ? [{ rule: 'loop' as const, must: false, say: bi('Задание просит обойтись без циклов `for` и `while`.', 'The task asks you to do without `for` and `while` loops.') }] : []),
  ],
}];

export const PART2_REC: CsTask[] = [
  {
    id: 'csintro-part2-digit',
    title: bi('Сколько раз встречается цифра', 'How often a digit occurs'),
    prompt: bi(
      'Напишите рекурсивную функцию `count_digit(n, d)`, которая возвращает, сколько раз цифра `d` встречается в десятичной записи целого числа `n ≥ 0`. Например, `count_digit(1021, 1)` равно 2, а `count_digit(0, 0)` равно 1, потому что запись числа 0 состоит из одной цифры 0. Функция должна вызывать сама себя и обходиться без циклов; последняя цифра числа равна `n % 10`, а остальные цифры даёт `n // 10`.',
      'Write a recursive function `count_digit(n, d)` that returns how many times the digit `d` occurs in the decimal notation of a whole number `n ≥ 0`. For example, `count_digit(1021, 1)` is 2, and `count_digit(0, 0)` is 1, because the notation of 0 is the single digit 0. The function must call itself and do without loops; the last digit of the number is `n % 10`, and `n // 10` gives the other digits.',
    ),
    starter: 'def count_digit(n, d):\n    ...\n',
    tests: [
      ...(recursion('count_digit', true) ?? []),
      { kind: 'values', id: 'hidden', fn: 'count_digit', cases: [{ args: [1021, 1], expect: 2, hidden: true }, { args: [0, 0], expect: 1, hidden: true }, { args: [7, 3], expect: 0, hidden: true }, { args: [5005, 0], expect: 2, hidden: true }, { args: [999, 9], expect: 3, hidden: true }] },
      { kind: 'property', id: 'random', fn: 'count_digit', ref: DIGIT_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 10 ** rng.randint(1, 7)), rng.randint(0, 9)]\n', count: 40 },
    ],
    pass: [DIGIT_REF, 'def count_digit(n, d):\n    here = 1 if n % 10 == d else 0\n    if n < 10:\n        return here\n    return here + count_digit(n // 10, d)\n'],
    fail: [
      'def count_digit(n, d):\n    if n == 0:\n        return 0\n    return count_digit(n // 10, d) + (1 if n % 10 == d else 0)\n',
      'def count_digit(n, d):\n    count = 0\n    while n > 0:\n        if n % 10 == d:\n            count += 1\n        n //= 10\n    return count\n',
      'def count_digit(n, d):\n    return str(n).count(str(d))\n',
    ],
  },
  {
    id: 'csintro-part2-nested',
    title: bi('Сумма вложенных списков', 'The sum of nested lists'),
    prompt: bi(
      'Склад хранит остатки ящиков в списках, внутри которых бывают другие списки: `[3, [2, [1]], 4]`. Напишите рекурсивную функцию `nested_sum(data)`, которая возвращает сумму всех чисел на любой глубине; для этого примера она равна 10, а для пустого списка равна 0. Проверить, что элемент — список, можно выражением `type(x) == list`.',
      'A warehouse keeps the counts of boxes in lists that may hold other lists: `[3, [2, [1]], 4]`. Write a recursive function `nested_sum(data)` that returns the sum of all the numbers at any depth; for this example it is 10, and for an empty list it is 0. You can check that an element is a list with the expression `type(x) == list`.',
    ),
    starter: 'def nested_sum(data):\n    ...\n',
    tests: [
      ...(recursion('nested_sum', false) ?? []),
      { kind: 'values', id: 'hidden', fn: 'nested_sum', cases: [{ args: [[3, [2, [1]], 4]], expect: 10, hidden: true }, { args: [[]], expect: 0, hidden: true }, { args: [[[[5]]]], expect: 5, hidden: true }, { args: [[1, [], [2, 3]]], expect: 6, hidden: true }] },
      {
        kind: 'property', id: 'random', fn: 'nested_sum', ref: NEST_REF, count: 40,
        gen: 'def gen(rng, i):\n    def build(depth):\n        out = []\n        for _ in range(rng.randint(0, 4)):\n            if depth > 0 and rng.random() < 0.35:\n                out.append(build(depth - 1))\n            else:\n                out.append(rng.randint(0, 20))\n        return out\n    return [build(3)]\n',
      },
    ],
    pass: [NEST_REF, 'def nested_sum(data):\n    if not data:\n        return 0\n    head = data[0]\n    rest = nested_sum(data[1:])\n    if type(head) == list:\n        return nested_sum(head) + rest\n    return head + rest\n'],
    fail: [
      'def nested_sum(data):\n    total = 0\n    for x in data:\n        if type(x) != list:\n            total += x\n    return total\n',
      'def nested_sum(data):\n    total = 0\n    for x in data:\n        if type(x) == list:\n            total += sum(y for y in x if type(y) != list)\n        else:\n            total += x\n    return total\n',
    ],
  },
];

// ── the arrows of names after a program (critical): a picture with a slot per name ──

const memLabel = (id: string, prompt: [string, string], slots: { id: string; answer: string }[], labels: LabelItem['labels']): LabelItem => ({
  id: `${P}.${id}`,
  kind: 'label',
  prompt: bi(...prompt),
  diagram: {
    width: 420,
    height: 70 + 75 * (slots.length - 1),
    slots: slots.map((s, i) => ({ id: s.id, x: 30, y: 10 + i * 75, w: 360, h: 60, answer: s.answer, family: 'process' as const })),
  },
  labels,
  concepts: ['csintro.reference', 'csintro.aliasing', 'csintro.heap-object'],
});

const MEMORY: LabelItem[] = [
  memLabel('mem-a',
    ['Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: сверху `left`, внизу `right`.\n\n```python\ndef restock(shelf, extra):\n    shelf = shelf + extra\n    shelf.append(0)\n    return shelf\n\nleft = [3, 1]\nright = restock(left, [2])\nleft.append(9)\n```',
      'The program below has run to the end. Label where the arrow of each name leads: `left` at the top, `right` at the bottom.\n\n```python\ndef restock(shelf, extra):\n    shelf = shelf + extra\n    shelf.append(0)\n    return shelf\n\nleft = [3, 1]\nright = restock(left, [2])\nleft.append(9)\n```'],
    [{ id: 'left', answer: 'l1' }, { id: 'right', answer: 'r2' }],
    [
      { id: 'l1', text: bi('left → первый список: [3, 1, 9]', 'left → the first list: [3, 1, 9]') },
      { id: 'r2', text: bi('right → второй список: [3, 1, 2, 0]', 'right → the second list: [3, 1, 2, 0]') },
      { id: 'lall', text: bi('left → первый список: [3, 1, 2, 0, 9]', 'left → the first list: [3, 1, 2, 0, 9]'), why: bi('`shelf + extra` создаёт новый список, и имя `shelf` переходит к нему, поэтому `append(0)` меняет уже новый список, а не список `left`.', '`shelf + extra` makes a new list and the name `shelf` moves to it, so `append(0)` changes the new list, not the list of `left`.') },
      { id: 'rsame', text: bi('right → тот же первый список, что у left', 'right → the same first list as left'), why: bi('Функция возвращает список, созданный выражением `shelf + extra`, а это другой объект.', 'The function returns the list made by `shelf + extra`, and that is another object.') },
    ]),
  memLabel('mem-b',
    ['Программа ниже выполнилась до конца. Подпишите, куда ведёт стрелка каждого имени: сверху `a`, затем `b`, внизу `c`.\n\n```python\na = [[0, 0], [0, 0]]\nb = a[0]\nc = a[:]\nb[1] = 5\nc.append([7])\n```',
      'The program below has run to the end. Label where the arrow of each name leads: `a` at the top, then `b`, `c` at the bottom.\n\n```python\na = [[0, 0], [0, 0]]\nb = a[0]\nc = a[:]\nb[1] = 5\nc.append([7])\n```'],
    [{ id: 'a', answer: 'a1' }, { id: 'b', answer: 'b1' }, { id: 'c', answer: 'c2' }],
    [
      { id: 'a1', text: bi('a → внешний список: [[0, 5], [0, 0]]', 'a → the outer list: [[0, 5], [0, 0]]') },
      { id: 'b1', text: bi('b → первый внутренний список: [0, 5]', 'b → the first inner list: [0, 5]') },
      { id: 'c2', text: bi('c → новый внешний список: [[0, 5], [0, 0], [7]]', 'c → a new outer list: [[0, 5], [0, 0], [7]]') },
      { id: 'aold', text: bi('a → внешний список: [[0, 0], [0, 0]]', 'a → the outer list: [[0, 0], [0, 0]]'), why: bi('`b` указывает на тот же внутренний список, что лежит в `a[0]`, поэтому `b[1] = 5` видно и через `a`.', '`b` points to the same inner list that sits in `a[0]`, so `b[1] = 5` is seen through `a` too.') },
      { id: 'cdeep', text: bi('c → новый внешний список: [[0, 0], [0, 0], [7]]', 'c → a new outer list: [[0, 0], [0, 0], [7]]'), why: bi('Срез `a[:]` копирует только внешний список, а внутренние списки у `a` и `c` общие.', 'The slice `a[:]` copies only the outer list, and the inner lists are shared by `a` and `c`.') },
    ]),
];

// ── the values after a loop: every option has the same length ──

const TRACE: QuizItem[] = [
  predict(`${P}.trace-a`, ask, 'n = 0\nfor i in range(3):\n    for j in range(i):\n        n += j\nprint(i, n)\n', {
    options: options('2 1',
      ['3 3', bi('`range(3)` даёт числа 0, 1 и 2, поэтому после цикла `i` равно 2. Внутренний цикл прибавляет 0 при i = 1 и 0 + 1 при i = 2.', '`range(3)` gives 0, 1 and 2, so after the loop `i` is 2. The inner loop adds 0 for i = 1 and 0 + 1 for i = 2.')],
      ['2 3', bi('Прибавляется `j`, а не `i`: при i = 2 внутренний цикл проходит j = 0 и j = 1, и всего получается 1.', '`j` is added, not `i`: for i = 2 the inner loop goes through j = 0 and j = 1, which gives 1 in all.')],
      ['3 1', bi('Последнее число `range(3)` равно 2, а не 3, поэтому после цикла `i` равно 2.', 'The last number of `range(3)` is 2, not 3, so after the loop `i` is 2.')]),
    concepts: ['csintro.trace', 'csintro.for-loop', 'csintro.range'],
  }),
  predict(`${P}.trace-b`, ask, 'x = 20\nk = 0\nwhile x > 3:\n    x = x // 2\n    k += 1\nprint(x, k)\n', {
    options: options('2 3',
      ['1 4', bi('После трёх проходов `x` равно 2, условие `2 > 3` ложно, и четвёртого деления нет.', 'After three passes `x` is 2, the condition `2 > 3` is false, and there is no fourth division.')],
      ['3 2', bi('После второго прохода `x` равно 5, а 5 > 3, поэтому цикл делает ещё один проход и получает 2.', 'After the second pass `x` is 5, and 5 > 3, so the loop makes one more pass and gets 2.')],
      ['2 4', bi('Счётчик растёт один раз за проход, а проходов три: 20 → 10 → 5 → 2.', 'The counter grows once per pass, and there are three passes: 20 → 10 → 5 → 2.')]),
    concepts: ['csintro.trace', 'csintro.while-loop'],
  }),
];

// ── the line with an off-by-one mistake ──

const OBO: BugfindItem[] = [
  {
    id: `${P}.obo-a`,
    kind: 'bugfind',
    lang: 'python',
    prompt: bi('Функция должна вернуть сумму 1 + 2 + … + n, но для n = 4 возвращает 6 вместо 10. В какой строке ошибка?', 'The function should return the sum 1 + 2 + … + n, but for n = 4 it returns 6 instead of 10. Which line has the mistake?'),
    code: 'def total_to(n):\n    s = 0\n    for k in range(1, n):\n        s = s + k\n    return s',
    bug: [3],
    why: {
      3: bi('`range(1, n)` останавливается перед n, поэтому последнее слагаемое теряется. Нужно `range(1, n + 1)`.', '`range(1, n)` stops before n, so the last term is lost. It should be `range(1, n + 1)`.'),
      2: bi('Начать сумму с нуля правильно: до первого прохода ничего не сложено.', 'Starting the sum at zero is right: nothing has been added before the first pass.'),
      4: bi('Строка прибавляет очередное число и сама по себе верна; ошибка в том, какие числа даёт цикл.', 'The line adds the next number and is right in itself; the mistake is in which numbers the loop gives.'),
    },
    concepts: ['csintro.off-by-one', 'csintro.range'],
  },
  {
    id: `${P}.obo-b`,
    kind: 'bugfind',
    lang: 'python',
    prompt: bi('Функция должна вернуть список из двух последних элементов, но завершается ошибкой `IndexError`. В какой строке ошибка?', 'The function should return a list of the last two elements, but it ends with the error `IndexError`. Which line has the mistake?'),
    code: 'def last_two(xs):\n    out = []\n    for i in range(len(xs) - 2, len(xs) + 1):\n        out.append(xs[i])\n    return out',
    bug: [3],
    why: {
      3: bi('Наибольший индекс списка равен `len(xs) - 1`, а `range(…, len(xs) + 1)` доходит до `len(xs)`. Нужно `range(len(xs) - 2, len(xs))`.', 'The largest index of a list is `len(xs) - 1`, while `range(…, len(xs) + 1)` reaches `len(xs)`. It should be `range(len(xs) - 2, len(xs))`.'),
      4: bi('Ошибка возникает здесь, но её причина — индекс, который дал цикл в строке 3.', 'The error is raised here, but its cause is the index that the loop in line 3 gave.'),
      2: bi('Пустой список в начале нужен: в него функция складывает найденные элементы.', 'The empty list at the start is needed: the function puts the elements it finds into it.'),
    },
    concepts: ['csintro.off-by-one', 'csintro.index'],
  },
];

// ── local and global names: every option has the same length ──

const SCOPE: QuizItem[] = [
  predict(`${P}.scope-a`, ask, 'count = 10\n\ndef tick(count):\n    count = count + 1\n    return count\n\nresult = tick(count)\nprint(count, result)\n', {
    options: options('10 11',
      ['11 11', bi('Параметр `count` — отдельное имя в кадре функции. Присваивание ему не меняет глобальное `count`.', 'The parameter `count` is a separate name in the function’s frame. Assigning to it does not change the global `count`.')],
      ['11 10', bi('Функция возвращает увеличенное значение, а глобальное `count` остаётся 10.', 'The function returns the increased value, and the global `count` stays 10.')],
      ['10 10', bi('Функция возвращает значение своего параметра после прибавления единицы, то есть 11.', 'The function returns the value of its parameter after adding one, that is 11.')]),
    concepts: ['csintro.local-scope', 'csintro.global-scope', 'csintro.parameter'],
  }),
  predict(`${P}.scope-b`, ask, 'total = 0\n\ndef add(x):\n    total = x * 2\n    return total\n\nadd(5)\nprint(total, add(3))\n', {
    options: options('0 6',
      ['10 6', bi('Присваивание внутри функции создаёт локальное имя `total`, а глобальное `total` остаётся 0.', 'The assignment inside the function makes a local name `total`, and the global `total` stays 0.')],
      ['6 6', bi('Глобальное `total` функция не меняет, поэтому печатается 0, а вызов `add(3)` возвращает 6.', 'The function does not change the global `total`, so 0 is printed, and the call `add(3)` returns 6.')],
      ['0 0', bi('Функция возвращает своё локальное `total`, равное 3 × 2 = 6.', 'The function returns its local `total`, which is 3 × 2 = 6.')]),
    concepts: ['csintro.local-scope', 'csintro.global-scope'],
  }),
];

// ── what a function gives back ──

const RETURN: QuizItem[] = [
  predict(`${P}.return-a`, ask, 'def half(n):\n    print(n // 2)\n\nr = half(9)\nprint(r)\n', {
    options: options('4\nNone',
      ['4.5\nNone', bi('Знак `//` делит нацело, поэтому 9 // 2 равно 4.', 'The sign `//` divides to a whole number, so 9 // 2 is 4.')],
      ['4\n4', bi('Функция печатает число, но ничего не возвращает, поэтому `r` получает `None`.', 'The function prints the number but returns nothing, so `r` gets `None`.')],
      ['None\n4', bi('Первой печатается строка из функции во время вызова, а `None` печатается потом.', 'The line from the function is printed first, during the call, and `None` is printed after it.')]),
    concepts: ['csintro.return-value', 'csintro.print'],
  }),
  predict(`${P}.return-b`, ask, 'def first_even(xs):\n    for x in xs:\n        if x % 2 == 0:\n            return x\n    return -1\n\nprint(first_even([3, 8, 6]), first_even([1, 5]))\n', {
    options: options('8 -1',
      ['6 -1', bi('`return` завершает функцию сразу, на первом чётном числе 8, и до 6 цикл не доходит.', '`return` ends the function at once, at the first even number 8, and the loop never reaches 6.')],
      ['8 None', bi('Когда чётных чисел нет, цикл заканчивается, и функция доходит до строки `return -1`.', 'When there are no even numbers, the loop ends and the function reaches the line `return -1`.')],
      ['8 6', bi('Функция возвращает одно число и на этом завершается, а для второго списка она возвращает −1.', 'The function returns one number and ends there, and for the second list it returns −1.')]),
    concepts: ['csintro.return-value', 'csintro.function'],
  }),
];

// ── beyond the course: str.partition() and str.startswith() from the built-in help ──

const method = (call: string, name: string): CsTask['tests'] => [{ kind: 'structure', id: 'method', rules: [{ rule: { call }, say: bi(`Задание проверяет, что вы разобрались с методом \`${name}\` по справке, поэтому решение должно его вызывать.`, `The task checks that you have worked out the method \`${name}\` from the help, so the solution has to call it.`) }] }];
const PART_REF = 'def setting(line):\n    name, _, value = line.partition("=")\n    return [name, value]\n';
const COMMENT_REF = 'def is_comment(line):\n    return line.startswith(("#", "//"))\n';

export const PART2_BEYOND: CsTask[] = [
  {
    id: 'csintro-part2-partition',
    title: bi('Строка настройки', 'A settings line'),
    prompt: bi(
      'Файл настроек хранит строки вида `имя=значение`, причём в значении тоже может встретиться знак `=`. Напишите функцию `setting(line)`, которая возвращает список `[имя, значение]`, разрезая строку по первому знаку `=`; если знака нет, значение — пустая строка. Например, `setting("url=a=b")` возвращает `["url", "a=b"]`. Решите задачу методом `str.partition()`, которого в курсе не было: что он возвращает, расскажет `help(str.partition)`.',
      'A settings file keeps lines of the form `name=value`, and the value may contain the sign `=` too. Write a function `setting(line)` that returns the list `[name, value]`, cutting the line at the first sign `=`; if there is no such sign, the value is an empty string. For example, `setting("url=a=b")` returns `["url", "a=b"]`. Solve it with the method `str.partition()`, which the course did not cover: `help(str.partition)` will tell you what it returns.',
    ),
    starter: 'def setting(line):\n    ...\n',
    tests: [
      ...(method('.partition', 'str.partition()') ?? []),
      { kind: 'values', id: 'hidden', fn: 'setting', cases: [{ args: ['url=a=b'], expect: ['url', 'a=b'], hidden: true }, { args: ['size=10'], expect: ['size', '10'], hidden: true }, { args: ['debug'], expect: ['debug', ''], hidden: true }, { args: ['=x'], expect: ['', 'x'], hidden: true }] },
    ],
    pass: [PART_REF, 'def setting(line):\n    parts = line.partition("=")\n    return [parts[0], parts[2]]\n'],
    fail: [
      'def setting(line):\n    parts = line.split("=")\n    return [parts[0], parts[1]]\n',
      'def setting(line):\n    name, _, value = line.partition("=")\n    return [name, _]\n',
    ],
  },
  {
    id: 'csintro-part2-startswith',
    title: bi('Строка-комментарий', 'A comment line'),
    prompt: bi(
      'В файле настроек строка считается комментарием, если она начинается с `#` или с `//`. Напишите функцию `is_comment(line)`, которая возвращает `True` для такой строки и `False` для остальных, в том числе для пустой. Решите задачу методом `str.startswith()`, которого в курсе не было: как передать ему сразу несколько вариантов начала строки, расскажет `help(str.startswith)`.',
      'In a settings file a line is a comment if it starts with `#` or with `//`. Write a function `is_comment(line)` that returns `True` for such a line and `False` for the others, the empty line included. Solve it with the method `str.startswith()`, which the course did not cover: `help(str.startswith)` will tell you how to give it several beginnings at once.',
    ),
    starter: 'def is_comment(line):\n    ...\n',
    tests: [
      ...(method('.startswith', 'str.startswith()') ?? []),
      { kind: 'values', id: 'hidden', fn: 'is_comment', cases: [{ args: ['# port'], expect: true, hidden: true }, { args: ['// old'], expect: true, hidden: true }, { args: ['/x'], expect: false, hidden: true }, { args: [''], expect: false, hidden: true }, { args: ['a # b'], expect: false, hidden: true }] },
    ],
    pass: [COMMENT_REF, 'def is_comment(line):\n    return line.startswith("#") or line.startswith("//")\n'],
    fail: [
      'def is_comment(line):\n    return line.startswith("#")\n',
      'def is_comment(line):\n    return line.startswith(("#", "/"))\n',
    ],
  },
];

export const PART2_QUIZ: QuizItem[] = [...MEMORY, ...TRACE, ...OBO, ...SCOPE, ...RETURN];
export const PART2_TASKS: CsTask[] = [...PART2_FN, ...PART2_REC, ...PART2_BEYOND];

const quizTasks = (items: QuizItem[], pool: string, weight: number, critical = false): ExamTask[] =>
  items.map((item) => ({ id: item.id, weight, pool, kind: 'quiz' as const, ...(critical ? { critical: true } : {}), item }));

export const EXAM_PART2: Exam = {
  id: P,
  block: 'csintro',
  title: bi('Экзамен части 2: программирование', 'Part 2 exam: programming'),
  intro: bi(
    'Экзамен подводит итог модулям 5–8. Он проверяет, умеете ли вы написать функцию по описанию и рекурсивную функцию, которые проходят скрытые тесты, показать, куда ведут ссылки после программы со списками и вызовами, проследить значения в цикле, найти ошибку на единицу, различить локальные и глобальные имена и отличить то, что функция печатает, от того, что она возвращает. Функция по описанию, рекурсивная функция и задание о ссылках обязательные: без них экзамен не засчитывается. Функции пишутся в редакторах над списком заданий.',
    'The exam sums up modules 5–8. It checks whether you can write a function from a description and a recursive function that pass hidden tests, show where references lead after a program with lists and calls, follow the values in a loop, find an off-by-one mistake, tell local names from global ones and tell what a function prints from what it returns. The function from a description, the recursive function and the task on references are required: without them the exam does not count. The functions are written in the editors above the list of tasks.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(PART2_TASKS),
  tasks: [
    ...PART2_FN.map((t) => examTask(t, { weight: 20, critical: true, pool: 'function', prompt: t.prompt, concepts: ['csintro.function', 'csintro.return-value', 'csintro.test-case'] })),
    ...PART2_REC.map((t) => examTask(t, { weight: 20, critical: true, pool: 'recursion', prompt: t.prompt, concepts: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case'] })),
    ...quizTasks(MEMORY, 'memory', 15, true),
    ...quizTasks(TRACE, 'trace', 10),
    ...quizTasks(OBO, 'off-by-one', 10),
    ...quizTasks(SCOPE, 'scope', 10),
    ...quizTasks(RETURN, 'return', 5),
    ...PART2_BEYOND.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'beyond', prompt: t.prompt, concepts: ['csintro.string', 'csintro.function'], solutionTokens: [t.id.endsWith('partition') ? 'partition' : 'startswith'] })),
  ],
  explain: [
    {
      id: 'csintro.part2.x-argument',
      prompt: bi(
        'Функция получает список параметром. Объясните, почему вызов `xs.append(1)` внутри функции меняет список вызывающей программы, а присваивание `xs = xs + [1]` его не меняет.',
        'A function takes a list as a parameter. Explain why the call `xs.append(1)` inside the function changes the list of the calling program, while the assignment `xs = xs + [1]` does not.'),
      keyPoints: [
        bi('При вызове параметр получает ссылку на тот же объект списка, а не его копию.', 'On a call the parameter gets a reference to the same list object, not a copy of it.'),
        bi('`append` меняет сам объект, поэтому изменение видно через любое имя, которое на него ссылается.', '`append` changes the object itself, so the change is seen through every name that refers to it.'),
        bi('`xs + [1]` создаёт новый список, и присваивание переводит на него только локальное имя `xs` в кадре функции.', '`xs + [1]` makes a new list, and the assignment moves only the local name `xs` in the function’s frame to it.'),
        bi('Имя в вызывающей программе по-прежнему ссылается на старый список, который остался прежним.', 'The name in the calling program still refers to the old list, which stays as it was.'),
      ],
    },
  ],
};
