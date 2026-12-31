// The final lesson of module 5 (csintro.m05.final): a quiz of six items on
// the whole module.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { options, predict, quiz, text } from '../shared';
import { S, both } from '../sources';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const FRAME_LOOP_CODE = 'count = 0\ntotal = 0\nfor x in range(1, 5):\n    if x % 2 == 0:\n        count = count + 1\n        total = total + x\n';
export const SEATS_BUG_CODE = 'cars = int(input())\nseats = 0\nfor car in range(1, cars):\n    seats = seats + 30\nprint(seats)\n';
export const COUNTDOWN_LINES = ['n = int(input())', 'while n > 0:', '    print(n)', '    n = n - 1', "print('start')"];

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m05.f-range-sum', ask, 'total = 0\nfor i in range(3):\n    total = total + i\nprint(total)\n', {
    options: options('3', ['6', bi('Сумма 6 получилась бы для чисел 1, 2 и 3, а `range(3)` даёт 0, 1 и 2.', '6 would come from the numbers 1, 2 and 3, but `range(3)` gives 0, 1 and 2.')], ['0', bi('Тело цикла выполняется три раза и каждый раз прибавляет новое `i`, поэтому сумма не остаётся нулём.', 'The loop body runs three times and adds a new `i` each time, so the sum does not stay zero.')]),
    concepts: ['csintro.range', 'csintro.for-loop'],
    key: true,
  }),
  predict('csintro.m05.f-two-ifs', ask, 'x = 7\nif x > 5:\n    x = x - 5\nif x > 5:\n    x = x * 10\nprint(x)\n', {
    options: options('2', ['20', bi('Это две отдельные инструкции `if`, и вторая проверяет уже новое значение: после первой `x` равно 2, а 2 > 5 ложно.', 'These are two separate `if` statements, and the second checks the new value: after the first `x` is 2, and 2 > 5 is false.')], ['70', bi('Первая инструкция `if` уже уменьшила `x` до 2, поэтому умножения не будет.', 'The first `if` has already reduced `x` to 2, so there is no multiplication.')]),
    concepts: ['csintro.if-else', 'csintro.program-state'],
  }),
  predict('csintro.m05.f-countdown2', ask, 'n = 5\nwhile n > 0:\n    n = n - 2\nprint(n)\n', {
    options: options('-1', ['0', bi('Значение n меняется так: 5, 3, 1 и −1. Нуля оно не достигает, а перескакивает через него.', 'n takes the values 5, 3, 1 and −1: it never lands on zero but jumps over it.')], ['1', bi('При n, равном 1, условие `n > 0` ещё истинно, поэтому цикл выполняется ещё раз.', 'When n is 1, the condition `n > 0` is still true, so the loop runs once more.')]),
    concepts: ['csintro.while-loop'],
  }),
  {
    id: 'csintro.m05.f-seats-bug',
    kind: 'bugfind',
    lang: 'python',
    concepts: ['csintro.off-by-one'],
    key: true,
    prompt: bi('В каждом вагоне трамвая 30 мест. Программа получает число вагонов и должна напечатать, сколько мест во всех вагонах, но для 3 вагонов печатает 60. В какой строке ошибка?', 'Each tram car has 30 seats. The program gets the number of cars and should print how many seats there are in all of them, but for 3 cars it prints 60. Which line has the mistake?'),
    code: SEATS_BUG_CODE,
    bug: [3],
    why: {
      1: bi('Строка читает число вагонов и превращает его в число, это верно.', 'The line reads the number of cars and turns it into a number; this is correct.'),
      2: bi('Счёт мест начинается с нуля, как и должно быть перед сложением.', 'The seat count starts at zero, as it should.'),
      3: bi('`range(1, cars)` даёт числа от 1 до cars − 1, то есть вагонов в цикле получается на один меньше. Нужно `range(1, cars + 1)` или `range(cars)`.', '`range(1, cars)` gives the numbers from 1 to cars − 1, one car fewer. It should be `range(1, cars + 1)` or `range(cars)`.'),
      4: bi('Строка прибавляет места одного вагона, это верно.', 'The line adds the seats of one car; this is correct.'),
      5: bi('Печать стоит после цикла и выполняется один раз, как и нужно.', 'The print comes after the loop and runs once, as it should.'),
    },
  },
  {
    id: 'csintro.m05.f-frame-loop',
    kind: 'label',
    concepts: ['csintro.program-state', 'csintro.for-loop'],
    prompt: bi(
      'Программа выполнилась до конца:\n\n```python\n' + FRAME_LOOP_CODE + '```\n\nВпишите в поля кадра значения имён после цикла: в поле 1 значение `count`, в поле 2 значение `total`, а в поле 3 значение `x`.',
      'The program has run to the end:\n\n```python\n' + FRAME_LOOP_CODE + '```\n\nFill in the fields of the frame with the values of the names after the loop: field 1 is the value of `count`, field 2 the value of `total`, field 3 the value of `x`.'),
    diagram: {
      width: 480,
      height: 110,
      slots: [
        { id: 'sc', x: 20, y: 30, w: 130, h: 50, answer: 'v2', family: 'obj' },
        { id: 'st', x: 175, y: 30, w: 130, h: 50, answer: 'v6', family: 'obj' },
        { id: 'sx', x: 330, y: 30, w: 130, h: 50, answer: 'v4', family: 'obj' },
      ],
    },
    labels: [
      { id: 'v2', text: '2' },
      { id: 'v6', text: '6' },
      { id: 'v4', text: '4' },
      { id: 'v5', text: '5', why: bi('`range(1, 5)` останавливается перед 5, поэтому последнее значение `x` равно 4, и оно остаётся связанным с `x` после цикла.', '`range(1, 5)` stops before 5, so the last value of `x` is 4, and it stays bound to `x` after the loop.') },
      { id: 'v10', text: '10', why: bi('Число 10 равно сумме всех чисел от 1 до 4, а к `total` прибавляются только чётные числа 2 и 4.', '10 is the sum of all the numbers from 1 to 4, but only the even ones, 2 and 4, are added to `total`.') },
    ],
  },
  {
    id: 'csintro.m05.f-countdown-order',
    kind: 'order',
    concepts: ['csintro.while-loop'],
    prompt: bi('Соберите программу обратного отсчёта перед отправлением трамвая: она читает число n, печатает n, n − 1 и так далее до 1, а потом слово `start`. Отступы у строк уже правильные.', 'Put together a countdown program for the departure of a tram: it reads a number n, prints n, n − 1 and so on down to 1, and then the word `start`. The indentation of the lines is already right.'),
    steps: COUNTDOWN_LINES.map((src, k) => ({ id: `c${k + 1}`, text: src })),
    explain: bi('Внутри цикла сначала печатается текущее n, а потом оно уменьшается: если поменять эти строки местами, отсчёт начнётся с n − 1 и закончится нулём. Слово `start` печатается после цикла, один раз.', 'Inside the loop the current n is printed first and decreased afterwards: if these lines were swapped, the countdown would start at n − 1 and end at zero. The word `start` is printed after the loop, once.'),
  },
];

export const FINAL: Lesson = {
  id: 'csintro.m05.final',
  block: 'csintro',
  title: bi('Итог модуля 5', 'Module 5 summary'),
  summary: bi('Квиз по всему модулю, в котором нужно предсказать вывод программы, найти ошибку на единицу, заполнить кадр и собрать программу из строк.', 'A quiz on the whole module: predict output, find an off-by-one error, fill in a frame and put a program together.'),
  introduces: [],
  uses: ['csintro.value', 'csintro.type', 'csintro.variable', 'csintro.program-state', 'csintro.if-else', 'csintro.while-loop', 'csintro.for-loop', 'csintro.range', 'csintro.off-by-one'],
  tier: 'core',
  minutes: 15,
  sources: both(S.pythonControl, S.pythonIntro),
  sections: [
    text('recap',
      'В этом модуле программа перестала быть текстом, который выполняется сверху вниз один раз. Вы увидели, что у неё есть состояние — имена и их значения в каждый момент, — что ветвление выбирает, какие строки выполнить, а цикл повторяет строки, пока условие истинно. Главный инструмент модуля — условная машина: если пройти программу по шагам и следить за кадром, можно предсказать её поведение и найти ошибку, которую не видно по тексту. Шесть вопросов ниже проверяют эти умения.',
      'In this module a program stopped being a text that runs from top to bottom once. You saw that it has a state, the names and their values at every moment, that branching chooses which lines to run, and that a loop repeats lines while a condition is true. The main tool of the module is the notional machine: if you walk through a program step by step and watch the frame, you can predict what it does and find a mistake that cannot be seen in the text. The six questions below check these skills.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
