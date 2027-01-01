// Bank items of module 7 «Рекурсия»: the quizzes inside lessons 7.1–7.4,
// the final quiz, the quiz tasks of the exam and the placement items. "What
// will it print" items are checked against real Python by the course test.

import { bi } from '../../../core/i18n';
import type { LabelItem, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';

const L = (id: string) => `csintro.m07.${id}`;

// ── 7.1 ──

export const ORDER_PREDICT = predict(
  L('order-predict'),
  bi('Что напечатает эта программа? Подумайте, какая строка `print` выполняется до рекурсивного вызова, а какая после.', 'What will this program print? Think about which `print` line runs before the recursive call and which runs after it.'),
  'def dolls(n):\n    if n == 0:\n        return\n    print("open", n)\n    dolls(n - 1)\n    print("close", n)\n\ndolls(2)\n',
  {
    options: options(
      'open 2\nopen 1\nclose 1\nclose 2',
      ['open 2\nclose 2\nopen 1\nclose 1', bi('Строка `close 2` выполняется только тогда, когда вызов `dolls(1)` закончится, а он сначала открывает и закрывает матрёшку 1.', 'The line `close 2` runs only when the call `dolls(1)` has finished, and that call first opens and closes doll 1.')],
      ['open 2\nopen 1\nclose 2\nclose 1', bi('Вызовы заканчиваются в обратном порядке: последним начался `dolls(1)`, и он заканчивается первым.', 'Calls finish in reverse order: `dolls(1)` started last, and it finishes first.')],
      ['open 2\nopen 1\nopen 0\nclose 0\nclose 1\nclose 2', bi('При `n == 0` срабатывает базовый случай: функция возвращается раньше, чем дойдёт до `print`.', 'At `n == 0` the base case fires: the function returns before it reaches `print`.')],
    ),
    explain: bi('Вызов `dolls(2)` печатает «open 2» и ждёт, пока `dolls(1)` закончит всю свою работу. Только потом он печатает «close 2».', 'The call `dolls(2)` prints “open 2” and waits until `dolls(1)` has done all its work. Only then does it print “close 2”.'),
    concepts: ['csintro.recursion', 'csintro.base-case'],
  },
);

export const BASE_MCQ = mcq(
  L('base-mcq'),
  bi('Какая часть этой программы служит базовым случаем?\n\n```python\ndef total(n):\n    if n == 0:\n        return 0\n    return n + total(n - 1)\n\nprint(total(10))\n```', 'Which part of this program is the base case?\n\n```python\ndef total(n):\n    if n == 0:\n        return 0\n    return n + total(n - 1)\n\nprint(total(10))\n```'),
  options(
    bi('Строки `if n == 0:` и `return 0`: в них функция отвечает, не вызывая себя', 'The lines `if n == 0:` and `return 0`: there the function answers without calling itself'),
    [bi('Строка `return n + total(n - 1)`', 'The line `return n + total(n - 1)`'), bi('Строка `return n + total(n - 1)` служит рекурсивным шагом: в ней функция сводит задачу к меньшей и вызывает себя.', 'The line `return n + total(n - 1)` is the recursive case: there the function reduces the task to a smaller one and calls itself.')],
    [bi('Вызов `total(10)` в последней строке', 'The call `total(10)` in the last line'), bi('Этот вызов только начинает рекурсию, а базовый случай находится там, где рекурсия заканчивается.', 'This call only starts the recursion, and the base case is where the recursion ends.')],
  ),
  { concepts: ['csintro.base-case', 'csintro.recursive-case'] },
);

// ── 7.2 ──

export const DEPTH_MCQ = mcq(
  L('depth-mcq'),
  bi('Функция `countdown(n)` написана верно и при `n == 0` возвращается. Вызов `countdown(5000)` завершился ошибкой `RecursionError`. Почему?', 'The function `countdown(n)` is written correctly and returns at `n == 0`. The call `countdown(5000)` ended with a `RecursionError`. Why?'),
  options(
    bi('До базового случая 5001 вызов, а стек вызовов Python вмещает около тысячи кадров', 'The base case is 5001 calls away, and Python’s call stack holds about a thousand frames'),
    [bi('Python ограничивает время работы рекурсивной функции', 'Python limits the running time of a recursive function'), bi('Предел ограничивает глубину, то есть число кадров в стеке одновременно, а не время.', 'The limit bounds the depth, that is, the number of frames on the stack at once, not time.')],
    [bi('В функции всё же нет базового случая', 'The function has no base case after all'), bi('Базовый случай есть, и с `countdown(5)` функция работает; ошибку вызывает то, как далеко до него.', 'There is a base case, and the function works with `countdown(5)`; the problem is how far away it is.')],
  ),
  { concepts: ['csintro.recursion-depth'] },
);

export const SKIP_BUG: QuizItem = {
  id: L('skip-bug'),
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Функция должна считать, сколько раз можно отнять 3 от неотрицательного числа `n`, пока оно не станет меньше 3. Вызов `steps(10)` завершается ошибкой `RecursionError`. В какой строке ошибка?', 'The function must count how many times 3 can be taken away from a non-negative number `n` until it becomes less than 3. The call `steps(10)` ends with a `RecursionError`. Which line has the mistake?'),
  code: 'def steps(n):\n    if n == 0:\n        return 0\n    return 1 + steps(n - 3)\n\nprint(steps(10))',
  bug: [2],
  why: {
    2: bi('Из 10 вычитание по 3 даёт 7, 4, 1, −2 и дальше, а ноль не получается никогда. Условие должно ловить все числа меньше 3: `if n < 3:`.', 'Taking 3 at a time from 10 gives 7, 4, 1, −2 and on, and zero never comes up. The condition must catch all numbers below 3: `if n < 3:`.'),
    4: bi('Ошибку Python сообщает при этом вызове, но сам шаг верен: число уменьшается на 3. Причина в том, что условие базового случая не срабатывает.', 'Python reports the error at this call, but the step itself is correct: the number goes down by 3. The cause is that the condition of the base case never fires.'),
    3: bi('Эта строка верна: для чисел меньше 3 ответ 0.', 'This line is correct: for numbers below 3 the answer is 0.'),
  },
  concepts: ['csintro.base-case', 'csintro.recursion-depth'],
};

// ── 7.3 ──

export const CALLS_PREDICT = predict(
  L('calls-predict'),
  bi('Что напечатает эта программа? Нарисуйте на бумаге дерево вызовов `fib(4)`.', 'What will this program print? Draw the call tree of `fib(4)` on paper.'),
  'calls = 0\n\ndef fib(n):\n    global calls\n    calls = calls + 1\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(4))\nprint(calls)\n',
  {
    options: options(
      '3\n9',
      ['3\n5', bi('Пять — это число разных аргументов, от 4 до 0, но вызовы fib(2), fib(1) и fib(0) повторяются, и каждое повторение считается отдельным вызовом.', 'Five is the number of different arguments from 4 down to 0, but the calls fib(2), fib(1) and fib(0) repeat, and each repetition is a separate call.')],
      ['3\n4', bi('Каждый вызов, кроме базового случая, делает два вызова, поэтому вызовов больше, чем n.', 'Every call except the base case makes two calls, so there are more calls than n.')],
      ['5\n9', bi('fib(4) = fib(3) + fib(2) = 2 + 1 = 3.', 'fib(4) = fib(3) + fib(2) = 2 + 1 = 3.')],
    ),
    explain: bi('В дереве fib(4) по одному узлу на вызов: fib(4), два вызова fib(2), fib(3), три вызова fib(1) и два вызова fib(0), всего девять вызовов.', 'The tree of fib(4) has one node per call: fib(4), fib(3), two calls of fib(2), three of fib(1) and two of fib(0), nine in all.'),
    concepts: ['csintro.tree-recursion'],
  },
);

export const MEMO_MCQ = mcq(
  L('memo-mcq'),
  bi('Почему fib с запоминанием ответов работает быстро даже для `fib(90)`?', 'Why does fib with remembered answers run fast even for `fib(90)`?'),
  options(
    bi('Каждое число от 90 до 0 вычисляется один раз, а повторный вызов берёт готовый ответ', 'Each number from 90 down to 0 is computed once, and a repeated call takes the ready answer'),
    [bi('Запоминание убирает рекурсию из функции', 'Remembering takes the recursion out of the function'), bi('Функция по-прежнему вызывает себя; меняется только то, что повторные вызовы сразу возвращают ответ.', 'The function still calls itself; what changes is that repeated calls return the answer at once.')],
    [bi('Python сам замечает повторы и ускоряет любую рекурсию', 'Python notices repetitions by itself and speeds up any recursion'), bi('Без таблицы `known` или декоратора Python ничего не запоминает: fib(30) без них делает больше миллиона вызовов.', 'Without the table `known` or a decorator Python remembers nothing: fib(30) without them makes over a million calls.')],
  ),
  { concepts: ['csintro.memoization', 'csintro.tree-recursion'] },
);

// ── 7.4 ──

export const NEST_PREDICT = predict(
  L('nest-predict'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def count(section):\n    total = 0\n    for item in section:\n        if type(item) == list:\n            total = total + count(item)\n        else:\n            total = total + 1\n    return total\n\nprint(count([5, [6, 7], [[8]], []]))\n',
  {
    options: options(
      '4',
      ['5', bi('Функция считает не элементы верхнего уровня, а числа на всех уровнях: 5, 6, 7 и 8, а пустой раздел ничего не добавляет.', 'The function counts not top-level elements but the numbers on all levels: 5, 6, 7 and 8, and the empty section adds nothing.')],
      ['26', bi('К сумме прибавляется 1 за каждое число, а не само число.', 'One is added for each number, not the number itself.')],
      ['2', bi('Для вложенного раздела функция вызывает себя и считает числа внутри него, на любой глубине.', 'For a nested section the function calls itself and counts the numbers inside it, at any depth.')],
    ),
    explain: bi('Функция повторяет устройство данных: число считается за одно, а раздел считается суммой того, что внутри него.', 'The function follows the shape of the data: a number counts as one, and a section counts as the sum of what is inside it.'),
    concepts: ['csintro.structural-recursion'],
  },
);

export const ITER_MCQ = mcq(
  L('iter-mcq'),
  bi('Каталог может быть вложен на 5000 уровней. Как лучше считать в нём книги в Python?', 'The catalogue may be nested 5000 levels deep. What is the better way to count its books in Python?'),
  options(
    bi('Циклом с явным стеком: такой список разделов растёт в памяти, а не в стеке вызовов', 'With a loop and an explicit stack: such a list of sections grows in memory, not on the call stack'),
    [bi('Рекурсией, потому что она короче', 'By recursion, because it is shorter'), bi('Рекурсия глубиной 5000 упрётся в предел около тысячи кадров и завершится ошибкой `RecursionError`.', 'A recursion 5000 deep runs into the limit of about a thousand frames and ends with a `RecursionError`.')],
    [bi('Никак, потому что такую вложенность обойти нельзя', 'There is no way, because nesting that deep cannot be walked'), bi('Любую рекурсию можно переписать циклом с явным стеком, и глубина тогда ограничена только памятью.', 'Any recursion can be rewritten as a loop with an explicit stack, and the depth is then bounded only by memory.')],
  ),
  { concepts: ['csintro.recursion-vs-iteration'] },
);

// ── final ──

export const FINAL_TREE = predict(
  L('final-tree'),
  bi('Что напечатает эта программа? Строка `print` стоит до рекурсивных вызовов.', 'What will this program print? The `print` line comes before the recursive calls.'),
  'def walk(n):\n    print(n)\n    if n < 2:\n        return\n    walk(n - 1)\n    walk(n - 2)\n\nwalk(3)\n',
  {
    options: options(
      '3\n2\n1\n0\n1',
      ['3\n2\n1\n1\n0', bi('Вызов walk(2) делает walk(1), а затем walk(0), и только после этого walk(3) переходит к своему второму вызову walk(1).', 'The call walk(2) makes walk(1) and then walk(0), and only after that does walk(3) go on to its second call, walk(1).')],
      ['3\n2\n1\n0', bi('У walk(3) два вызова: walk(2) и walk(1). Второй вызов, walk(1), тоже печатает своё число.', 'walk(3) makes two calls: walk(2) and walk(1). The second call, walk(1), prints its number too.')],
      ['3\n2\n1', bi('Базовый случай тоже печатает: `print` стоит до проверки `n < 2`.', 'The base case prints too: `print` comes before the test `n < 2`.')],
    ),
    explain: bi('Вызовы идут по дереву сверху вниз и слева направо: прежде чем перейти к правому вызову, функция заканчивает всё левое поддерево.', 'Calls go through the tree top down and left to right: before moving to the right call, the function finishes the whole left subtree.'),
    concepts: ['csintro.tree-recursion'],
  },
);

export const FINAL_BUG: QuizItem = {
  id: L('final-bug'),
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Функция должна возвращать произведение чисел от 1 до n, но `print(product(4))` печатает `None`. В какой строке ошибка?', 'The function must return the product of the numbers from 1 to n, but `print(product(4))` prints `None`. Which line has the mistake?'),
  code: 'def product(n):\n    if n == 1:\n        return 1\n    n * product(n - 1)\n\nprint(product(4))',
  bug: [4],
  why: {
    4: bi('Произведение вычисляется, но не возвращается: без `return` вызов product(4) даёт `None`. Строка должна выглядеть так: `return n * product(n - 1)`.', 'The product is computed but not returned: without `return` the call product(4) gives `None`. It must be `return n * product(n - 1)`.'),
    2: bi('Базовый случай верен: для 1 произведение равно 1.', 'The base case is correct: for 1 the product is 1.'),
  },
  concepts: ['csintro.recursive-case'],
};

const frames = (id: string, prompt: ReturnType<typeof bi>, slots: [string, string, string], labels: LabelItem['labels']): LabelItem => ({
  id,
  kind: 'label',
  prompt,
  diagram: {
    width: 420,
    height: 230,
    slots: [
      { id: 'top', x: 30, y: 10, w: 360, h: 60, answer: slots[0], family: 'process' },
      { id: 'mid', x: 30, y: 85, w: 360, h: 60, answer: slots[1], family: 'process' },
      { id: 'bottom', x: 30, y: 160, w: 360, h: 60, answer: slots[2], family: 'process' },
    ],
  },
  labels,
  concepts: ['csintro.recursion', 'csintro.recursion-depth'],
});

export const FINAL_FRAMES = frames(
  L('final-frames'),
  bi(
    'Программа ниже выполняется, и Python как раз дошёл до строки `return 1`. Подпишите три верхних кадра стопки сверху вниз.\n\n```python\ndef factorial(n):\n    if n == 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(3))\n```',
    'The program below is running, and Python has just reached the line `return 1`. Label the three top frames of the pile from top to bottom.\n\n```python\ndef factorial(n):\n    if n == 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(3))\n```',
  ),
  ['f1', 'f2', 'f3'],
  [
    { id: 'f1', text: bi('кадр factorial: n = 1', 'frame of factorial: n = 1') },
    { id: 'f2', text: bi('кадр factorial: n = 2, ждёт factorial(1)', 'frame of factorial: n = 2, waiting for factorial(1)') },
    { id: 'f3', text: bi('кадр factorial: n = 3, ждёт factorial(2)', 'frame of factorial: n = 3, waiting for factorial(2)') },
    { id: 'shared', text: bi('один общий кадр factorial: n = 1', 'one shared frame of factorial: n = 1'), why: bi('У каждого вызова свой кадр со своим `n`; кадры с n = 2 и n = 3 никуда не делись, они ждут ответа.', 'Each call has its own frame with its own `n`; the frames with n = 2 and n = 3 are still there, waiting for an answer.') },
    { id: 'done', text: bi('кадр factorial: n = 2, вернул 2', 'frame of factorial: n = 2, returned 2'), why: bi('Вызов factorial(2) ещё не вернул ничего: он ждёт, пока factorial(1) выполнит `return 1`.', 'The call factorial(2) has not returned anything yet: it waits for factorial(1) to run `return 1`.') },
  ],
);

export const FINAL_MOVES = mcq(
  L('final-moves'),
  bi('Рекурсивное решение ханойских башен переносит 10 дисков. Сколько ходов оно сделает?', 'The recursive solution of the towers of Hanoi moves 10 discs. How many moves will it make?'),
  options(
    bi('1023', '1023'),
    [bi('20', '20'), bi('Каждый лишний диск увеличивает работу вдвое с лишним: для n дисков нужно 2ⁿ − 1 ходов, а не 2n.', 'Each extra disc slightly more than doubles the work: n discs take 2ⁿ − 1 moves, not 2n.')],
    [bi('1024', '1024'), bi('Для одного диска нужен один ход, а не два: формула 2ⁿ − 1 даёт 1023.', 'One disc takes one move, not two: the formula 2ⁿ − 1 gives 1023.')],
  ),
  { concepts: ['csintro.tree-recursion'] },
);

// ── the exam ──

export const EXAM_PREDICT_A = predict(
  L('exam-predict-a'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def show(n):\n    if n == 0:\n        return\n    show(n - 1)\n    print(n)\n    show(n - 1)\n\nshow(2)\n',
  {
    options: options(
      '1\n2\n1',
      ['2\n1\n1', bi('`print(n)` стоит после первого рекурсивного вызова, поэтому show(2) сначала дожидается show(1), который печатает 1.', '`print(n)` comes after the first recursive call, so show(2) first waits for show(1), which prints 1.')],
      ['1\n2', bi('После `print(2)` идёт второй вызов show(1), и он снова печатает 1.', 'After `print(2)` comes the second call show(1), and it prints 1 again.')],
      ['1\n1\n2', bi('Число 2 печатается между двумя вызовами show(1), а не после них.', 'The number 2 is printed between the two calls of show(1), not after them.')],
    ),
    explain: bi('Каждый вызов печатает своё число между двумя одинаковыми поддеревьями, так же как рекурсивное решение ханойских башен делает свой ход между двумя переносами.', 'Each call prints its number between two identical subtrees, just as the recursive solution of the towers of Hanoi makes its move between two transfers.'),
    concepts: ['csintro.tree-recursion'],
  },
);

export const EXAM_PREDICT_B = predict(
  L('exam-predict-b'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'calls = 0\n\ndef f(n):\n    global calls\n    calls = calls + 1\n    if n <= 1:\n        return 1\n    return f(n - 1) + f(n - 1)\n\nprint(f(4))\nprint(calls)\n',
  {
    options: options(
      '8\n15',
      ['8\n4', bi('Каждый вызов, кроме вызовов базового случая, делает два вызова, так что всего получается 1 + 2 + 4 + 8 = 15 вызовов.', 'Every call except the base-case ones makes two calls: 1 + 2 + 4 + 8 = 15 calls.')],
      ['16\n15', bi('Базовый случай `n <= 1` срабатывает при n = 1, поэтому в дереве 8 листьев, и каждый лист возвращает 1.', 'The base case `n <= 1` fires at n = 1, so there are 8 leaves, and each returns 1.')],
      ['8\n8', bi('Счётчик считает все вызовы, а не только листья: внутренние узлы дерева тоже обозначают вызовы.', 'The counter counts all calls, not only the leaves: the inner nodes of the tree are calls too.')],
    ),
    explain: bi('В дереве вызовов f(4) четыре уровня, и каждый вызов, кроме вызовов нижнего уровня, делает два вызова, поэтому на уровнях стоят 1, 2, 4 и 8 вызовов.', 'The call tree of f(4) has four levels, and every call except the bottom ones makes two calls: the levels hold 1, 2, 4 and 8 calls.'),
    concepts: ['csintro.tree-recursion'],
  },
);

// ── placement ──

export const PL_RECURSIVE = predict(
  L('pl-recursive'),
  bi('Что напечатает эта программа?', 'What will this program print?'),
  'def digits(n):\n    if n < 10:\n        return n\n    return digits(n // 10) + n % 10\n\nprint(digits(4071))\n',
  {
    options: options(
      '12',
      ['4071', bi('Каждый вызов отбрасывает последнюю цифру и прибавляет её к ответу для оставшегося числа: 4 + 0 + 7 + 1.', 'Each call drops the last digit and adds it to the answer for the remaining number: 4 + 0 + 7 + 1.')],
      ['1', bi('Ответ базового случая служит только началом: каждый вызов на пути обратно прибавляет свою цифру.', 'The base case’s answer is only the start: each call on the way back adds its digit.')],
      ['4', bi('Базовый случай вернул 4, но затем три вызова прибавили 0, 7 и 1.', 'The base case returned 4, but then three calls added 0, 7 and 1.')],
    ),
    concepts: ['csintro.recursion', 'csintro.base-case'],
    key: true,
  },
);

export const M07_QUIZ_ITEMS: QuizItem[] = [ORDER_PREDICT, BASE_MCQ, DEPTH_MCQ, SKIP_BUG, CALLS_PREDICT, MEMO_MCQ, NEST_PREDICT, ITER_MCQ, FINAL_TREE, FINAL_BUG, FINAL_FRAMES, FINAL_MOVES, PL_RECURSIVE, { ...MEMO_MCQ, id: L('pl-memo') }, { ...DEPTH_MCQ, id: L('pl-depth') }];

export const M07_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m07.pl-recursive-t', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.recursion', 'csintro.base-case'], item: PL_RECURSIVE },
  { id: 'csintro.m07.pl-memo-t', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.memoization'], item: { ...MEMO_MCQ, id: L('pl-memo') } },
  { id: 'csintro.m07.pl-depth-t', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.recursion-depth'], item: { ...DEPTH_MCQ, id: L('pl-depth') } },
];
