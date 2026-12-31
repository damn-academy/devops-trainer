// Tasks of the hidden showcase lesson of the code runner: one Python task
// and one JavaScript task for each of the seven check types. Each task
// carries correct solutions written in different ways and typical wrong
// ones; tests/code-demo.test.ts runs all of them through the Node twin of
// the runner, so the lesson never shows a task that cannot be solved.

import { bi, type Bi } from '../../core/i18n';
import type { CodeTask, LangId, TestKind } from '../../engine/code/types';

export interface DemoTask {
  id: string;
  /** The check type the task shows. */
  kind: TestKind;
  lang: LangId;
  title: Bi;
  prompt: Bi;
  starter: string;
  task: CodeTask;
  /** Correct solutions written differently; every one must pass. */
  pass: string[];
  /** Wrong solutions; every one must fail on its own test, not on a broken task. */
  fail: string[];
}

const py = (id: string, tests: CodeTask['tests']): CodeTask => ({ id, lang: 'python', tests });
const js = (id: string, tests: CodeTask['tests']): CodeTask => ({ id, lang: 'javascript', tests });

export const DEMO_TASKS: DemoTask[] = [
  // ── values ──
  {
    id: 'digit-sum',
    kind: 'values',
    lang: 'python',
    title: bi('Сумма цифр', 'Sum of digits'),
    prompt: bi(
      'Напишите функцию `digit_sum(n)`, которая возвращает сумму цифр неотрицательного целого числа `n`. Для `0` сумма равна нулю, а для `2026` она равна десяти. Проверка вызывает функцию на заданных числах и сравнивает ответы с верными; два числа из проверки скрыты.',
      'Write a function `digit_sum(n)` that returns the sum of the digits of a non-negative integer `n`. The sum for `0` is zero, and the sum for `2026` is ten. The check calls the function on given numbers and compares the answers with the correct ones; two of the numbers are hidden.',
    ),
    starter: 'def digit_sum(n):\n    ...\n',
    task: py('digit-sum', [
      {
        kind: 'values',
        id: 'values',
        fn: 'digit_sum',
        cases: [
          { args: [0], expect: 0 },
          { args: [7], expect: 7 },
          { args: [2026], expect: 10 },
          { args: [1000000], expect: 1 },
          { args: [987654321], expect: 45, hidden: true },
          { args: [{ $int: '9'.repeat(30) }], expect: 270, hidden: true },
        ],
      },
    ]),
    pass: ['def digit_sum(n):\n    s = 0\n    while n > 0:\n        s += n % 10\n        n //= 10\n    return s\n', 'def digit_sum(n):\n    return sum(int(c) for c in str(n))\n'],
    fail: ['def digit_sum(n):\n    s = 0\n    while n > 9:\n        s += n % 10\n        n //= 10\n    return s\n', 'def digit_sum(n):\n    return len(str(n))\n'],
  },
  {
    id: 'word-count',
    kind: 'values',
    lang: 'javascript',
    title: bi('Число слов', 'Word count'),
    prompt: bi(
      'Напишите функцию `countWords(text)`, которая возвращает число слов в строке. Слова разделены одним или несколькими пробелами, а пробелы могут стоять и в начале, и в конце строки. В пустой строке слов нет.',
      'Write a function `countWords(text)` that returns the number of words in a string. Words are separated by one or more spaces, and spaces may also stand at the start and at the end of the string. An empty string has no words.',
    ),
    starter: 'function countWords(text) {\n  \n}\n',
    task: js('word-count', [
      {
        kind: 'values',
        id: 'values',
        fn: 'countWords',
        cases: [
          { args: ['one two three'], expect: 3 },
          { args: [''], expect: 0 },
          { args: ['   '], expect: 0 },
          { args: ['  leading and trailing  '], expect: 3 },
          { args: ['a    b'], expect: 2, hidden: true },
        ],
      },
    ]),
    pass: ["function countWords(text) {\n  return text.split(' ').filter((w) => w !== '').length\n}\n", 'function countWords(text) {\n  const m = text.match(/\\S+/g)\n  return m ? m.length : 0\n}\n'],
    fail: ["function countWords(text) {\n  return text.split(' ').length\n}\n", "function countWords(text) {\n  return text.trim().split(' ').length\n}\n"],
  },
  // ── io ──
  {
    id: 'greet',
    kind: 'io',
    lang: 'python',
    title: bi('Приветствие по имени', 'A greeting by name'),
    prompt: bi(
      'Программа читает одной строкой имя через `input()` и печатает `Hello, <имя>!`. Проверка запускает программу целиком, подаёт ей строку ввода и сравнивает напечатанное с ожидаемым текстом, не обращая внимания на лишние пробелы в конце строк.',
      'The program reads a name as one line with `input()` and prints `Hello, <name>!`. The check runs the whole program, gives it the input line and compares what it printed with the expected text, ignoring extra spaces at the ends of lines.',
    ),
    starter: 'name = input()\n',
    task: py('greet', [
      {
        kind: 'io',
        id: 'io',
        cases: [
          { stdin: ['Ada'], expect: 'Hello, Ada!\n' },
          { stdin: ['Grace Hopper'], expect: 'Hello, Grace Hopper!\n' },
          { stdin: ['Ян'], expect: 'Hello, Ян!\n', hidden: true },
        ],
      },
    ]),
    pass: ['name = input()\nprint("Hello, " + name + "!")\n', 'print(f"Hello, {input()}!")\n'],
    fail: ['name = input()\nprint("Hello,", name, "!")\n', 'print("Hello, Ada!")\n'],
  },
  {
    id: 'sum-lines',
    kind: 'io',
    lang: 'javascript',
    title: bi('Сумма чисел из ввода', 'Sum of numbers from the input'),
    prompt: bi(
      'В первой строке ввода записано число `n`, а в следующих `n` строках — по одному числу. Программа печатает их сумму. Строку ввода возвращает функция `input()`, такая же, как в Python, а печатает `console.log`. Ответ сверяется как число, поэтому `6` и `6.0` считаются одинаковыми.',
      'The first input line holds a number `n`, and each of the next `n` lines holds one number. The program prints their sum. The function `input()` returns an input line, as in Python, and `console.log` prints. The answer is compared as a number, so `6` and `6.0` count as the same.',
    ),
    starter: 'const n = Number(input())\n',
    task: js('sum-lines', [
      {
        kind: 'io',
        id: 'io',
        mode: 'numbers',
        cases: [
          { stdin: ['3', '1', '2', '3'], expect: '6\n' },
          { stdin: ['1', '-5'], expect: '-5\n' },
          { stdin: ['0'], expect: '0\n' },
          { stdin: ['2', '0.5', '0.25'], expect: '0.75\n', hidden: true },
        ],
      },
    ]),
    pass: ['const n = Number(input())\nlet s = 0\nfor (let i = 0; i < n; i++) s += Number(input())\nconsole.log(s)\n', 'const n = +input()\nconsole.log(Array.from({ length: n }, () => parseFloat(input())).reduce((a, b) => a + b, 0))\n'],
    fail: ['const n = Number(input())\nlet s = 0\nfor (let i = 0; i < n; i++) s += input()\nconsole.log(s)\n', 'const n = Number(input())\nlet s = 0\nfor (let i = 1; i < n; i++) s += Number(input())\nconsole.log(s)\n'],
  },
  // ── property ──
  {
    id: 'insertion-sort',
    kind: 'property',
    lang: 'python',
    title: bi('Сортировка вставками', 'Insertion sort'),
    prompt: bi(
      'Напишите функцию `my_sort(xs)`, которая возвращает новый список с элементами `xs` по возрастанию, не пользуясь `sorted` и `list.sort`. Проверка сравнивает ваш ответ с ответом `sorted` на сотне случайных списков; если ответы разойдутся, она уменьшит список, на котором это случилось, до самого короткого.',
      'Write a function `my_sort(xs)` that returns a new list with the elements of `xs` in ascending order, without `sorted` or `list.sort`. The check compares your answer with the answer of `sorted` on a hundred random lists; if the answers differ, it shrinks the list on which that happened to the shortest one.',
    ),
    starter: 'def my_sort(xs):\n    result = []\n    return result\n',
    task: py('insertion-sort', [
      {
        kind: 'structure',
        id: 'structure',
        rules: [
          { rule: { call: 'sorted' }, must: false, say: bi('Задание о том, как устроена сортировка, поэтому готовая функция `sorted` здесь не подходит.', 'The task is about how sorting works, so the ready-made `sorted` does not fit here.') },
          { rule: { call: '.sort' }, must: false, say: bi('Метод `sort` сортирует за вас, а задание просит написать сортировку самому.', 'The `sort` method sorts for you, while the task asks you to write the sorting yourself.') },
        ],
      },
      {
        kind: 'property',
        id: 'property',
        fn: 'my_sort',
        ref: 'def my_sort(xs):\n    return sorted(xs)',
        gen: 'def gen(rng, i):\n    return [[rng.randint(-9, 9) for _ in range(rng.randint(0, 8))]]',
        count: 100,
        edge: [[[]], [[1]], [[2, 1]], [[3, 3, 1]]],
      },
    ]),
    pass: [
      'def my_sort(xs):\n    result = []\n    for x in xs:\n        i = len(result)\n        while i > 0 and result[i - 1] > x:\n            i -= 1\n        result.insert(i, x)\n    return result\n',
      'def my_sort(xs):\n    xs = list(xs)\n    for i in range(len(xs)):\n        m = min(range(i, len(xs)), key=lambda j: xs[j])\n        xs[i], xs[m] = xs[m], xs[i]\n    return xs\n',
    ],
    fail: [
      'def my_sort(xs):\n    result = []\n    for x in xs:\n        i = len(result)\n        while i > 0 and result[i - 1] >= x:\n            i -= 1\n        if x not in result:\n            result.insert(i, x)\n    return result\n',
      'def my_sort(xs):\n    return sorted(xs)\n',
    ],
  },
  {
    id: 'unique',
    kind: 'property',
    lang: 'javascript',
    title: bi('Уникальные элементы по порядку', 'Unique elements in order'),
    prompt: bi(
      'Напишите функцию `unique(xs)`, которая возвращает элементы массива без повторов в порядке их первого появления: для `[3, 1, 3, 2, 1]` ответом будет `[3, 1, 2]`. Проверка сверяет ответ с эталонным решением на случайных массивах.',
      'Write a function `unique(xs)` that returns the elements of an array without repeats, in the order of their first appearance: for `[3, 1, 3, 2, 1]` the answer is `[3, 1, 2]`. The check compares the answer with a reference solution on random arrays.',
    ),
    starter: 'function unique(xs) {\n  \n}\n',
    task: js('unique', [
      {
        kind: 'property',
        id: 'property',
        fn: 'unique',
        ref: 'function unique(xs) { return [...new Set(xs)] }',
        gen: 'function gen(rng, i) { return [rng.ints(rng.int(0, 10), 0, 5)] }',
        count: 100,
      },
    ]),
    pass: ['function unique(xs) {\n  return [...new Set(xs)]\n}\n', 'function unique(xs) {\n  const out = []\n  for (const x of xs) if (!out.includes(x)) out.push(x)\n  return out\n}\n'],
    fail: ['function unique(xs) {\n  return [...new Set(xs)].sort((a, b) => a - b)\n}\n', 'function unique(xs) {\n  return xs.filter((x, i) => xs[i + 1] !== x)\n}\n'],
  },
  // ── counterexample ──
  {
    id: 'break-average',
    kind: 'counterexample',
    lang: 'python',
    title: bi('Сломайте функцию среднего', 'Break the average function'),
    prompt: bi(
      'Функция `average(xs)` ниже содержит ошибку: она делит сумму не на то число. Напишите функцию `counterexample()`, которая возвращает список аргументов, на котором эта функция ошибается, например `[[1, 2]]`. Вход должен быть непустым списком из не больше чем пяти чисел.\n\n```python\ndef average(xs):\n    return sum(xs) / (len(xs) + 1) if len(xs) > 1 else xs[0]\n```',
      'The function `average(xs)` below has a mistake: it divides the sum by the wrong number. Write a function `counterexample()` that returns a list of arguments on which this function is wrong, for example `[[1, 2]]`. The input must be a non-empty list of at most five numbers.\n\n```python\ndef average(xs):\n    return sum(xs) / (len(xs) + 1) if len(xs) > 1 else xs[0]\n```',
    ),
    starter: 'def counterexample():\n    return [[5]]\n',
    task: py('break-average', [
      {
        kind: 'counterexample',
        id: 'counterexample',
        fn: 'counterexample',
        target: 'average',
        buggy: 'def average(xs):\n    return sum(xs) / (len(xs) + 1) if len(xs) > 1 else xs[0]',
        ref: 'def average(xs):\n    return sum(xs) / len(xs)',
        valid: 'def valid(xs):\n    return isinstance(xs, list) and 0 < len(xs) <= 5',
      },
    ]),
    pass: ['def counterexample():\n    return [[1, 2]]\n', 'def counterexample():\n    return ([4, 4, 4],)\n'],
    fail: ['def counterexample():\n    return [[5]]\n', 'def counterexample():\n    return [[0, 0]]\n', 'def counterexample():\n    return [[]]\n'],
  },
  {
    id: 'break-clamp',
    kind: 'counterexample',
    lang: 'javascript',
    title: bi('Сломайте функцию ограничения', 'Break the clamp function'),
    prompt: bi(
      'Функция `clamp(x, lo, hi)` должна возвращать `x`, прижатый к отрезку от `lo` до `hi`, но в ней перепутано одно сравнение. Напишите функцию `counterexample()`, которая возвращает три аргумента, на которых `clamp` ошибается, при условии `lo <= hi`.\n\n```js\nfunction clamp(x, lo, hi) {\n  if (x < lo) return lo\n  if (x < hi) return hi\n  return x\n}\n```',
      'The function `clamp(x, lo, hi)` should return `x` pressed into the range from `lo` to `hi`, but one comparison in it is wrong. Write a function `counterexample()` that returns three arguments on which `clamp` is wrong, given `lo <= hi`.\n\n```js\nfunction clamp(x, lo, hi) {\n  if (x < lo) return lo\n  if (x < hi) return hi\n  return x\n}\n```',
    ),
    starter: 'function counterexample() {\n  return [-5, 0, 10]\n}\n',
    task: js('break-clamp', [
      {
        kind: 'counterexample',
        id: 'counterexample',
        fn: 'counterexample',
        target: 'clamp',
        buggy: 'function clamp(x, lo, hi) { if (x < lo) return lo; if (x < hi) return hi; return x }',
        ref: 'function clamp(x, lo, hi) { return Math.min(Math.max(x, lo), hi) }',
        valid: 'function valid(x, lo, hi) { return typeof x === "number" && typeof lo === "number" && typeof hi === "number" && lo <= hi }',
      },
    ]),
    pass: ['function counterexample() {\n  return [5, 0, 10]\n}\n', 'const counterexample = () => [20, 0, 10]\n'],
    fail: ['function counterexample() {\n  return [-5, 0, 10]\n}\n', 'function counterexample() {\n  return [5, 10, 0]\n}\n'],
  },
  // ── structure ──
  {
    id: 'power-rec',
    kind: 'structure',
    lang: 'python',
    title: bi('Степень через рекурсию', 'Power by recursion'),
    prompt: bi(
      'Напишите функцию `power(a, n)`, которая возводит число `a` в целую неотрицательную степень `n`, вызывая саму себя. Циклы и оператор `**` здесь запрещены: проверка смотрит на устройство кода до того, как его запустить.',
      'Write a function `power(a, n)` that raises a number `a` to a non-negative integer power `n` by calling itself. Loops and the `**` operator are not allowed here: the check looks at how the code is built before running it.',
    ),
    starter: 'def power(a, n):\n    ...\n',
    task: py('power-rec', [
      {
        kind: 'structure',
        id: 'structure',
        rules: [
          { rule: 'recursion', fn: 'power', say: bi('Функция `power` должна вызывать саму себя: в этом смысл задания.', 'The function `power` must call itself: that is the point of the task.') },
          { rule: 'loop', must: false, say: bi('Цикл решает задачу без рекурсии, а здесь нужна именно рекурсия.', 'A loop solves the task without recursion, and recursion is what is needed here.') },
          { rule: { node: 'Pow' }, must: false, say: bi('Оператор `**` возводит в степень сам, поэтому он здесь запрещён.', 'The `**` operator raises to a power by itself, so it is not allowed here.') },
          { rule: { call: 'pow' }, must: false, say: bi('Функция `pow` возводит в степень сама, поэтому она здесь запрещена.', 'The function `pow` raises to a power by itself, so it is not allowed here.') },
        ],
      },
      { kind: 'values', id: 'values', fn: 'power', cases: [{ args: [2, 0], expect: 1 }, { args: [2, 10], expect: 1024 }, { args: [-3, 3], expect: -27 }, { args: [7, 1], expect: 7 }] },
    ]),
    pass: ['def power(a, n):\n    if n == 0:\n        return 1\n    return a * power(a, n - 1)\n', 'def power(a, n):\n    if n == 0:\n        return 1\n    half = power(a, n // 2)\n    return half * half * (a if n % 2 else 1)\n'],
    fail: ['def power(a, n):\n    r = 1\n    for _ in range(n):\n        r *= a\n    return r\n', 'def power(a, n):\n    return a ** n\n'],
  },
  {
    id: 'squares-map',
    kind: 'structure',
    lang: 'javascript',
    title: bi('Квадраты без цикла', 'Squares without a loop'),
    prompt: bi(
      'Напишите функцию `squares(xs)`, которая возвращает массив квадратов чисел, пользуясь методом `map`, а не циклом.',
      'Write a function `squares(xs)` that returns an array of the squares of the numbers, using the `map` method rather than a loop.',
    ),
    starter: 'function squares(xs) {\n  \n}\n',
    task: js('squares-map', [
      {
        kind: 'structure',
        id: 'structure',
        rules: [
          { rule: { call: '.map' }, say: bi('Задание учит методу `map`, поэтому в решении он нужен.', 'The task teaches the `map` method, so the solution needs it.') },
          { rule: 'loop', must: false, say: bi('Цикл здесь заменяет `map`, а задание просит обойтись без него.', 'A loop replaces `map` here, and the task asks to do without one.') },
        ],
      },
      { kind: 'values', id: 'values', fn: 'squares', cases: [{ args: [[1, 2, 3]], expect: [1, 4, 9] }, { args: [[]], expect: [] }, { args: [[-2]], expect: [4] }] },
    ]),
    pass: ['function squares(xs) {\n  return xs.map((x) => x * x)\n}\n', 'const squares = (xs) => xs.map(function (x) { return x ** 2 })\n'],
    fail: ['function squares(xs) {\n  const out = []\n  for (const x of xs) out.push(x * x)\n  return out\n}\n', 'function squares(xs) {\n  return xs.map((x) => x * 2)\n}\n'],
  },
  // ── growth ──
  {
    id: 'pair-sum',
    kind: 'growth',
    lang: 'python',
    title: bi('Пара с заданной суммой', 'A pair with a given sum'),
    prompt: bi(
      'Напишите функцию `has_pair(xs, target)`, которая отвечает, есть ли в списке два элемента на разных местах с суммой `target`. Перебор всех пар даёт верный ответ, но число операций у него растёт как квадрат длины списка, а проверка допускает рост не быстрее линейного. Подумайте, как помнить уже увиденные числа.',
      'Write a function `has_pair(xs, target)` that tells whether the list has two elements at different positions whose sum is `target`. Trying every pair gives the right answer, but its operation count grows as the square of the list length, while the check allows growth no faster than linear. Think about how to remember the numbers already seen.',
    ),
    starter: 'def has_pair(xs, target):\n    ...\n',
    task: py('pair-sum', [
      {
        kind: 'values',
        id: 'values',
        fn: 'has_pair',
        cases: [
          { args: [[1, 4, 6, 3], 7], expect: true },
          { args: [[1, 2], 4], expect: false },
          { args: [[2, 2], 4], expect: true },
          { args: [[2], 4], expect: false },
          { args: [[], 0], expect: false },
        ],
      },
      { kind: 'growth', id: 'growth', fn: 'has_pair', max: 'n', sizes: [200, 400, 800, 1600], gen: 'def gen(rng, n):\n    return [list(range(0, 2 * n, 2)), -1]' },
    ]),
    pass: ['def has_pair(xs, target):\n    seen = set()\n    for x in xs:\n        if target - x in seen:\n            return True\n        seen.add(x)\n    return False\n', 'def has_pair(xs, target):\n    count = {}\n    for x in xs:\n        count[x] = count.get(x, 0) + 1\n    for x in count:\n        y = target - x\n        if y in count and (y != x or count[x] > 1):\n            return True\n    return False\n'],
    fail: ['def has_pair(xs, target):\n    for i in range(len(xs)):\n        for j in range(i + 1, len(xs)):\n            if xs[i] + xs[j] == target:\n                return True\n    return False\n', 'def has_pair(xs, target):\n    seen = set(xs)\n    return any(target - x in seen for x in xs)\n'],
  },
  {
    id: 'count-equal',
    kind: 'growth',
    lang: 'javascript',
    title: bi('Самый частый элемент', 'The most frequent element'),
    prompt: bi(
      'Напишите функцию `mostFrequent(xs)`, которая возвращает число повторений самого частого элемента непустого массива. Решение с подсчётом каждого элемента заново растёт квадратично, а проверка допускает рост не быстрее линейного.',
      'Write a function `mostFrequent(xs)` that returns how many times the most frequent element of a non-empty array appears. A solution that counts every element anew grows quadratically, while the check allows growth no faster than linear.',
    ),
    starter: 'function mostFrequent(xs) {\n  \n}\n',
    task: js('count-equal', [
      { kind: 'values', id: 'values', fn: 'mostFrequent', cases: [{ args: [[1, 2, 2, 3]], expect: 2 }, { args: [[5]], expect: 1 }, { args: [[4, 4, 4, 1, 1]], expect: 3 }] },
      { kind: 'growth', id: 'growth', fn: 'mostFrequent', max: 'n', sizes: [200, 400, 800, 1600], gen: 'function gen(rng, n) { return [Array.from({ length: n }, (_, i) => i % 7)] }' },
    ]),
    pass: ['function mostFrequent(xs) {\n  const count = new Map()\n  let best = 0\n  for (const x of xs) {\n    const c = (count.get(x) ?? 0) + 1\n    count.set(x, c)\n    if (c > best) best = c\n  }\n  return best\n}\n', 'function mostFrequent(xs) {\n  const c = {}\n  for (const x of xs) c[x] = (c[x] || 0) + 1\n  return Math.max(...Object.values(c))\n}\n'],
    fail: ['function mostFrequent(xs) {\n  let best = 0\n  for (const x of xs) {\n    let c = 0\n    for (const y of xs) if (y === x) c++\n    if (c > best) best = c\n  }\n  return best\n}\n'],
  },
  // ── mutation ──
  {
    id: 'test-grade',
    kind: 'mutation',
    lang: 'python',
    title: bi('Тесты к функции оценки', 'Tests for a grading function'),
    prompt: bi(
      'Функция `grade(score)` переводит баллы от 0 до 100 в оценку: от 90 баллов — `"A"`, от 75 — `"B"`, от 60 — `"C"`, ниже — `"F"`. Напишите функцию `test_grade(f)`, которая проверяет переданную ей реализацию через `assert`. Проверка вызовет ваши тесты на верной реализации и на нескольких неверных: верную тесты должны пропустить, а каждую неверную поймать. Неверные версии ошибаются на границах.',
      'The function `grade(score)` turns a score from 0 to 100 into a grade: `"A"` from 90 points, `"B"` from 75, `"C"` from 60 and `"F"` below that. Write a function `test_grade(f)` that checks the implementation it is given with `assert`. The check calls your tests on the correct implementation and on several wrong ones: your tests must let the correct one pass and catch every wrong one. The wrong versions fail at the boundaries.',
    ),
    starter: 'def test_grade(f):\n    assert f(95) == "A"\n',
    task: py('test-grade', [
      {
        kind: 'mutation',
        id: 'mutation',
        fn: 'test_grade',
        target: 'grade',
        ref: 'def grade(score):\n    if score >= 90:\n        return "A"\n    if score >= 75:\n        return "B"\n    if score >= 60:\n        return "C"\n    return "F"',
        mutants: [
          'def grade(score):\n    if score > 90:\n        return "A"\n    if score >= 75:\n        return "B"\n    if score >= 60:\n        return "C"\n    return "F"',
          'def grade(score):\n    if score >= 90:\n        return "A"\n    if score > 75:\n        return "B"\n    if score >= 60:\n        return "C"\n    return "F"',
          'def grade(score):\n    if score >= 90:\n        return "A"\n    if score >= 75:\n        return "B"\n    if score > 60:\n        return "C"\n    return "F"',
          'def grade(score):\n    if score >= 90:\n        return "A"\n    if score >= 75:\n        return "B"\n    return "C"',
        ],
      },
    ]),
    pass: ['def test_grade(f):\n    assert f(90) == "A"\n    assert f(89) == "B"\n    assert f(75) == "B"\n    assert f(74) == "C"\n    assert f(60) == "C"\n    assert f(59) == "F"\n', 'def test_grade(f):\n    for score, want in [(100, "A"), (90, "A"), (75, "B"), (60, "C"), (0, "F")]:\n        assert f(score) == want, score\n'],
    fail: ['def test_grade(f):\n    assert f(95) == "A"\n', 'def test_grade(f):\n    assert f(95) == "A"\n    assert f(80) == "B"\n    assert f(65) == "C"\n    assert f(10) == "F"\n', 'def test_grade(f):\n    assert f(90) == "B"\n'],
  },
  {
    id: 'test-abs',
    kind: 'mutation',
    lang: 'javascript',
    title: bi('Тесты к модулю числа', 'Tests for absolute value'),
    prompt: bi(
      'Функция `absolute(x)` возвращает модуль числа. Напишите функцию `testAbsolute(f)`, которая бросает ошибку, если переданная реализация считает неверно. Кроме двух неверных версий, которые написал автор, проверка сама сделает ещё несколько, меняя в верной реализации операторы, и ваши тесты должны поймать их все.',
      'The function `absolute(x)` returns the absolute value of a number. Write a function `testAbsolute(f)` that throws an error if the implementation it is given computes wrongly. Besides two wrong versions written by the author, the check makes a few more itself by changing operators in the correct implementation, and your tests must catch all of them.',
    ),
    starter: 'function testAbsolute(f) {\n  if (f(3) !== 3) throw new Error("absolute(3) should be 3")\n}\n',
    task: js('test-abs', [
      {
        kind: 'mutation',
        id: 'mutation',
        fn: 'testAbsolute',
        target: 'absolute',
        ref: 'function absolute(x) { return x < 0 ? -x : x }',
        mutants: ['function absolute(x) { return x }', 'function absolute(x) { return x < 0 ? x : x }'],
        auto: 4,
        gen: 'function gen(rng, i) { return [rng.int(-50, 50)] }',
      },
    ]),
    pass: ['function testAbsolute(f) {\n  if (f(3) !== 3) throw new Error("3")\n  if (f(-3) !== 3) throw new Error("-3")\n  if (f(0) !== 0) throw new Error("0")\n}\n', 'function testAbsolute(f) {\n  for (const [x, want] of [[-7, 7], [7, 7], [0, 0], [-1, 1]]) if (f(x) !== want) throw new Error(`absolute(${x})`)\n}\n'],
    fail: ['function testAbsolute(f) {\n  if (f(3) !== 3) throw new Error("absolute(3) should be 3")\n}\n', 'function testAbsolute(f) {}\n'],
  },
];
