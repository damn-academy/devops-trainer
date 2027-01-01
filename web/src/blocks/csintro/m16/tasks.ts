// Code tasks of module 16 «Лямбда-исчисление»: Python's `lambda` in lesson
// 16.1, the Church numerals written in Python in 16.3, closures in 16.4,
// goal 3 of lab 16.L (a factorial built with the Z combinator, judged by the
// layer `csintro.noself`, layer.ts) and the beyond task of the exam
// (functools.reduce, from the offline page in docs.ts).

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { NoSelfTest } from './layer';

// ── 16.1 ──

export const PY_LAMBDA: CsTask = {
  id: 'csintro-m16-lambda',
  title: bi('Функции без имени в Python', 'Functions without a name in Python'),
  prompt: bi(
    'Запустите программу. Выражение `lambda x: x * 2` создаёт функцию, не давая ей имени: её можно сразу применить к аргументу, передать другой функции или вернуть из функции. Измените ключ сортировки так, чтобы станции шли по длине названия, и нажмите «Проверить».',
    'Run the program. The expression `lambda x: x * 2` makes a function without giving it a name: it can be applied to an argument at once, passed to another function or returned from a function. Change the sort key so that the stations go by the length of their names and press «Check».',
  ),
  starter: {
    ru: 'print((lambda x: x * 2)(21))\n\nstops = ["Hafen", "Seebühne",\n         "Bahnhof", "Ost"]\n# ключ s[-1] — последняя буква названия:\n# станции идут по алфавиту последних букв\nprint(sorted(\n    stops, key=lambda s: s[-1]))\n\n\ndef twice(f):\n    return lambda x: f(f(x))\n\n\nadd3 = lambda x: x + 3\nprint(twice(add3)(10))\n',
    en: 'print((lambda x: x * 2)(21))\n\nstops = ["Hafen", "Seebühne",\n         "Bahnhof", "Ost"]\n# the key s[-1] is the last letter of the name:\n# the stations go by their last letters\nprint(sorted(\n    stops, key=lambda s: s[-1]))\n\n\ndef twice(f):\n    return lambda x: f(f(x))\n\n\nadd3 = lambda x: x + 3\nprint(twice(add3)(10))\n',
  },
  // «Проверить» confirms the one edit the prompt asks for: sorting by the length of the name.
  tests: [{ kind: 'io', id: 'by-length', cases: [{ stdin: [], expect: "42\n['Ost', 'Hafen', 'Bahnhof', 'Seebühne']\n16\n" }] }],
  pass: ['print((lambda x: x * 2)(21))\n\nstops = ["Hafen", "Seebühne",\n         "Bahnhof", "Ost"]\nprint(sorted(\n    stops, key=lambda s: len(s)))\n\n\ndef twice(f):\n    return lambda x: f(f(x))\n\n\nadd3 = lambda x: x + 3\nprint(twice(add3)(10))\n'],
  fail: ['print((lambda x: x * 2)(21))\n\nstops = ["Hafen", "Seebühne",\n         "Bahnhof", "Ost"]\n# ключ s[-1] — последняя буква названия:\n# станции идут по алфавиту последних букв\nprint(sorted(\n    stops, key=lambda s: s[-1]))\n\n\ndef twice(f):\n    return lambda x: f(f(x))\n\n\nadd3 = lambda x: x + 3\nprint(twice(add3)(10))\n'],
};

// ── 16.3 ──

const CHURCH_HEAD = 'ZERO = lambda f: lambda x: x\nSUCC = lambda n: lambda f: lambda x: f(n(f)(x))\n\n\ndef to_int(n):\n    return n(lambda k: k + 1)(0)\n\n\ndef from_int(k):\n    n = ZERO\n    for _ in range(k):\n        n = SUCC(n)\n    return n\n\n\n';
const CHURCH_TAIL = '\n\ndef plus_ints(a, b):\n    return to_int(PLUS(from_int(a))(from_int(b)))\n\n\ndef mult_ints(a, b):\n    return to_int(MULT(from_int(a))(from_int(b)))\n\n\nprint(plus_ints(2, 3), mult_ints(2, 3))\n';
const pairs = [[0, 0], [0, 3], [2, 3], [4, 1], [3, 3], [5, 0]];

export const CHURCH_PY: CsTask = {
  id: 'csintro-m16-church-py',
  title: bi('Числа Чёрча на Python', 'Church numerals in Python'),
  prompt: bi(
    'В программе уже есть `ZERO` и `SUCC`, записанные через `lambda`, и функция `to_int`, которая превращает число Чёрча в обычное число: она применяет «прибавить единицу» n раз к нулю. Допишите `PLUS` и `MULT` так же, как в редукторе: `PLUS` получает m, затем n и возвращает число, которое применяет f сначала n раз, а затем ещё m раз. Функция `MULT` повторяет «применить f n раз» m раз. Функции `plus_ints` и `mult_ints` внизу менять не нужно: их вызывает проверка.',
    'The program already has `ZERO` and `SUCC` written with `lambda`, and the function `to_int`, which turns a Church numeral into an ordinary number: it applies “add one” n times to zero. Complete `PLUS` and `MULT` as in the reducer: `PLUS` takes m, then n and returns a numeral that applies f first n times and then m more times. `MULT` repeats “apply f n times” m times. You do not need to change the functions `plus_ints` and `mult_ints` at the bottom: the check calls them.',
  ),
  starter: `${CHURCH_HEAD}PLUS = lambda m: lambda n: n\nMULT = lambda m: lambda n: n\n${CHURCH_TAIL}`,
  tests: [
    { kind: 'values', id: 'plus', fn: 'plus_ints', cases: pairs.map(([a, b]) => ({ args: [a, b], expect: a + b })) },
    { kind: 'values', id: 'mult', fn: 'mult_ints', cases: pairs.map(([a, b]) => ({ args: [a, b], expect: a * b })) },
  ],
  pass: [
    `${CHURCH_HEAD}PLUS = lambda m: lambda n: lambda f: lambda x: m(f)(n(f)(x))\nMULT = lambda m: lambda n: lambda f: m(n(f))\n${CHURCH_TAIL}`,
    `${CHURCH_HEAD}PLUS = lambda m: lambda n: m(SUCC)(n)\nMULT = lambda m: lambda n: m(PLUS(n))(ZERO)\n${CHURCH_TAIL}`,
  ],
  fail: [
    `${CHURCH_HEAD}PLUS = lambda m: lambda n: lambda f: lambda x: m(f)(n(f)(x))\nMULT = lambda m: lambda n: lambda f: lambda x: m(f)(n(f)(x))\n${CHURCH_TAIL}`,
    `${CHURCH_HEAD}PLUS = lambda m: lambda n: SUCC(n)\nMULT = lambda m: lambda n: lambda f: m(n(f))\n${CHURCH_TAIL}`,
  ],
};

// ── 16.4 ──

export const CLOSURE: CsTask = {
  id: 'csintro-m16-closure',
  title: bi('Функция помнит, где её создали', 'A function remembers where it was made'),
  prompt: bi(
    'Запустите программу. Функция `adder(k)` возвращает новую функцию, и эта функция помнит значение `k` из того вызова, в котором была создана, хотя сам вызов `adder` давно закончился. Добавьте `add10 = adder(10)` и проверьте, что `add2` от этого не изменилась.',
    'Run the program. The function `adder(k)` returns a new function, and that function remembers the value of `k` from the call in which it was made, even though the call of `adder` itself ended long ago. Add `add10 = adder(10)` and check that `add2` has not changed.',
  ),
  starter: 'def adder(k):\n    return lambda x: x + k\n\n\nadd2 = adder(2)\nadd5 = adder(5)\nprint(add2(40), add5(40))\n',
};

// ── lab 16.L, goal 3 ──

const Z_PY = 'Z = lambda f: (lambda x: f(lambda v: x(x)(v)))(lambda x: f(lambda v: x(x)(v)))\n';
const FACT_REF = `${Z_PY}\nfact = Z(lambda self: lambda n: 1 if n == 0 else n * self(n - 1))\n\nprint(fact(5))\n`;

export const LAB_ZFACT: CsTask = {
  id: 'csintro-m16-lab-zfact',
  title: bi('Цель 3. Факториал без собственного имени', 'Goal 3. A factorial without its own name'),
  prompt: bi(
    'В Python функция может вызвать саму себя по имени, но в лямбда-исчислении имён нет. Постройте `fact` так, как это делают там: с помощью комбинатора `Z`, который уже записан в редакторе. Функция, которую вы передаёте в `Z`, получает первым аргументом «себя» (назовите его `self`) и возвращает функцию от `n`. Нельзя писать `def fact`, нельзя упоминать `fact` внутри определения `fact` и нельзя заводить вспомогательные функции, которые вызывают сами себя по имени. Проверка читает текст программы и вычисляет `fact(0)` … `fact(10)`.',
    'In Python a function can call itself by name, but the lambda calculus has no names. Build `fact` the way it is done there: with the combinator `Z`, already written in the editor. The function you pass to `Z` gets “itself” as its first argument (call it `self`) and returns a function of `n`. You may not write `def fact`, mention `fact` inside the definition of `fact` or introduce helper functions that call themselves by name. The check reads the text of the program and computes `fact(0)` … `fact(10)`.',
  ),
  starter: `${Z_PY}\nfact = Z(lambda self: lambda n: 1)\n\nprint(fact(5))\n`,
  tests: [
    { kind: 'layer:csintro.noself', id: 'noself', name: 'fact' } satisfies NoSelfTest,
    { kind: 'values', id: 'values', fn: 'fact', cases: Array.from({ length: 11 }, (_, n) => ({ args: [n], expect: [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800][n] })) },
  ],
  goals: [{ id: 'zfact', label: bi('Цель 3: `fact` построен через `Z`, не обращается к своему имени и верно считает факториалы от 0 до 10', 'Goal 3: `fact` is built with `Z`, does not refer to its own name and computes the factorials of 0 to 10 correctly'), check: { when: 'code.passed has \'csintro-m16-lab-zfact\'' } }],
  layers: ['csintro.noself'],
  trace: false,
  pass: [FACT_REF, `${Z_PY}\nstep = lambda self: lambda n: 1 if n < 1 else n * self(n - 1)\nfact = Z(step)\n`],
  fail: [
    `${Z_PY}\ndef fact(n):\n    return 1 if n == 0 else n * fact(n - 1)\n`,
    `${Z_PY}\nfact = lambda n: 1 if n == 0 else n * fact(n - 1)\n`,
    `${Z_PY}\nfact = Z(lambda self: lambda n: 1 if n == 0 else n * self(n - 2))\n`,
  ],
};

// ── exam, beyond ──

const DIGITS_REF = 'from functools import reduce\n\n\ndef to_number(digits):\n    return reduce(lambda acc, d: acc * 10 + d, digits, 0)\n';

export const EX_REDUCE: CsTask = {
  id: 'csintro-m16-ex-reduce',
  title: bi('Число из цифр через reduce', 'A number from its digits with reduce'),
  prompt: bi(
    'Напишите функцию `to_number(digits)`, которая по списку цифр возвращает число, например `[4, 0, 2]` даёт `402`, а пустой список даёт `0`. Используйте функцию `functools.reduce`, а как она работает, описано на странице справки `functools.reduce`.',
    'Write a function `to_number(digits)` that turns a list of digits into a number, for example `[4, 0, 2]` gives `402` and the empty list gives `0`. Use `functools.reduce`; the help page `functools.reduce` describes how it works.',
  ),
  starter: 'from functools import reduce\n\n\ndef to_number(digits):\n    return 0\n',
  tests: [{ kind: 'values', id: 'cases', fn: 'to_number', cases: [{ args: [[4, 0, 2]], expect: 402 }, { args: [[]], expect: 0 }, { args: [[7]], expect: 7 }, { args: [[0, 0, 5, 1]], expect: 51, hidden: true }, { args: [[9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]], expect: 99999999999, hidden: true }] }],
  pass: [DIGITS_REF, 'from functools import reduce\n\n\ndef to_number(digits):\n    return reduce(lambda a, b: 10 * a + b, [0] + digits)\n'],
  fail: ['from functools import reduce\n\n\ndef to_number(digits):\n    return reduce(lambda acc, d: acc * 10 + d, digits)\n', 'from functools import reduce\n\n\ndef to_number(digits):\n    return reduce(lambda acc, d: acc + d * 10, digits, 0)\n'],
};

export const M16_TASK_LIST: CsTask[] = [PY_LAMBDA, CHURCH_PY, CLOSURE, LAB_ZFACT, EX_REDUCE];
