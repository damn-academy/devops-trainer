// The exam of module 5 (csintro.exam.m05): a program with a loop and a
// condition on hidden tests (critical, 30), three "what will it print"
// questions (30), an off-by-one fix (20), divmod() or round() found in the
// documentation (beyond, 10) and why a loop does not end (10, plus an
// "explain" question). Every task has alternatives, so a retake draws
// another variant.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict, type CsTask } from '../shared';
import { hiddenCases, shownCases } from './gen';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

type Ref = (l: string[]) => string;
const listOf = (l: string[]) => l.slice(1, 1 + Number(l[0])).map(Number);
const kNumbers = (seed: number, lo: number, hi: number) => hiddenCases(seed, 10, (r) => { const k = r(0, 9); return [String(k), ...Array.from({ length: k }, () => String(r(lo, hi)))]; }, () => '');

function ioTask(id: string, title: Bi, prompt: Bi, starter: string, ref: Ref, shown: string[][], hidden: (seed: number) => string[][], seed: number, pass: string[], fail: string[], rules?: CsTask['tests']): CsTask {
  return {
    id,
    title,
    prompt,
    starter,
    stdin: shown[0],
    tests: [{ kind: 'io', id: 'out', cases: [...shownCases(shown, ref), ...hidden(seed).map((stdin) => ({ stdin, expect: ref(stdin), hidden: true }))] }, ...(rules ?? [])],
    pass,
    fail,
  };
}

const kList = (lo: number, hi: number) => (seed: number) => kNumbers(seed, lo, hi).map((c) => c.stdin);
const nList = (lo: number, hi: number) => (seed: number) => hiddenCases(seed, 8, (r) => [String(r(lo, hi))], () => '').map((c) => c.stdin);

// ── a loop with a condition (critical) ──

const div3: Ref = (l) => String(listOf(l).filter((x) => x % 3 === 0).length);
const evenSum: Ref = (l) => { let s = 0; for (let i = 2; i <= Number(l[0]); i += 2) s += i; return String(s); };
const frost: Ref = (l) => String(listOf(l).filter((x) => x < 0).length);
const posSum: Ref = (l) => String(listOf(l).filter((x) => x > 0).reduce((a, b) => a + b, 0));

export const EXAM_LOOP: CsTask[] = [
  ioTask('csintro.m05.exam-div3', bi('Кратные трём', 'Multiples of three'),
    bi('Программа получает число k, а затем k целых чисел, по одному в строке, и печатает, сколько из них делится на 3 без остатка. При k, равном 0, она печатает 0.', 'The program gets a number k and then k whole numbers, one per line, and prints how many of them divide by 3 with no remainder. When k is 0, it prints 0.'),
    'k = int(input())\n', div3, [['4', '3', '7', '9', '12'], ['0']], kList(-30, 30), 5061,
    ['k = int(input())\ncount = 0\nfor i in range(k):\n    if int(input()) % 3 == 0:\n        count += 1\nprint(count)\n'],
    ['k = int(input())\ncount = 0\nfor i in range(k - 1):\n    if int(input()) % 3 == 0:\n        count += 1\nprint(count)\n', 'k = int(input())\ncount = 0\nfor i in range(k):\n    if int(input()) // 3 == 0:\n        count += 1\nprint(count)\n']),
  ioTask('csintro.m05.exam-even-sum', bi('Сумма чётных', 'The sum of the even numbers'),
    bi('Программа получает число n и печатает сумму всех чётных чисел от 1 до n включительно. При n меньше 2 сумма равна 0.', 'The program gets a number n and prints the sum of all even numbers from 1 to n inclusive. When n is less than 2, the sum is 0.'),
    'n = int(input())\n', evenSum, [['6'], ['1']], nList(0, 300), 5062,
    ['n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    if i % 2 == 0:\n        total += i\nprint(total)\n', 'n = int(input())\ntotal = 0\ni = 2\nwhile i <= n:\n    total = total + i\n    i = i + 2\nprint(total)\n'],
    ['n = int(input())\ntotal = 0\nfor i in range(1, n):\n    if i % 2 == 0:\n        total += i\nprint(total)\n', 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    if i % 2 == 1:\n        total += i\nprint(total)\n']),
  ioTask('csintro.m05.exam-frost', bi('Морозные утра', 'Frosty mornings'),
    bi('Перед выездом трамваев диспетчер записывает температуру. Программа получает число дней k, а затем k температур, по одной в строке, и печатает, сколько из них ниже нуля. Ноль морозом не считается.', 'Before the trams leave, the dispatcher writes down the temperature. The program gets the number of days k and then k temperatures, one per line, and prints how many of them are below zero. Zero does not count as frost.'),
    'k = int(input())\n', frost, [['5', '-3', '0', '4', '-1', '2'], ['0']], kList(-15, 15), 5063,
    ['k = int(input())\ncount = 0\nfor i in range(k):\n    t = int(input())\n    if t < 0:\n        count = count + 1\nprint(count)\n'],
    ['k = int(input())\ncount = 0\nfor i in range(k):\n    t = int(input())\n    if t <= 0:\n        count = count + 1\nprint(count)\n', 'k = int(input())\ncount = 0\nfor i in range(k):\n    t = int(input())\n    if t < 0:\n        count = 1\nprint(count)\n']),
  ioTask('csintro.m05.exam-pos-sum', bi('Сколько пассажиров вошло', 'How many passengers got on'),
    bi('Программа получает число остановок k, а затем k целых чисел, каждое из которых показывает, на сколько изменилось число пассажиров на остановке. Положительное число значит, что вошедших было больше. Напечатайте сумму только положительных чисел.', 'The program gets the number of stops k and then k whole numbers: how much the number of passengers changed at each stop. A positive number means more people got on than off. Print the sum of the positive numbers only.'),
    'k = int(input())\n', posSum, [['4', '5', '-2', '3', '0'], ['0']], kList(-20, 20), 5064,
    ['k = int(input())\ntotal = 0\nfor i in range(k):\n    x = int(input())\n    if x > 0:\n        total += x\nprint(total)\n'],
    ['k = int(input())\ntotal = 0\nfor i in range(k):\n    x = int(input())\n    total += x\nprint(total)\n', 'k = int(input())\ntotal = 0\nfor i in range(k):\n    x = int(input())\n    if x > 0:\n        total += 1\nprint(total)\n']),
];

// ── an off-by-one fix ──

const fromTo: Ref = (l) => { const out: string[] = []; for (let i = Number(l[0]); i <= Number(l[1]); i++) out.push(String(i)); return out.join('\n'); };
const sumK: Ref = (l) => String(listOf(l).reduce((a, b) => a + b, 0));

export const EXAM_OBO: CsTask[] = [
  ioTask('csintro.m05.exam-obo-stops', bi('Номера остановок', 'Stop numbers'),
    bi('Программа получает номер первой и номер последней остановки маршрута и должна напечатать номера всех остановок между ними, включая обе крайние, по одному в строке. Сейчас программа пропускает последнюю остановку. Найдите ошибку и исправьте её.', 'The program gets the number of the first and of the last stop of a route and should print the numbers of all stops between them, both ends included, one per line. Right now it leaves out the last stop. Find the mistake and fix it.'),
    'first = int(input())\nlast = int(input())\nfor stop in range(first, last):\n    print(stop)\n', fromTo, [['3', '7'], ['5', '5']], (seed) => hiddenCases(seed, 6, (r) => { const a = r(1, 30); return [String(a), String(a + r(0, 12))]; }, () => '').map((c) => c.stdin), 5071,
    ['first = int(input())\nlast = int(input())\nfor stop in range(first, last + 1):\n    print(stop)\n', 'first = int(input())\nlast = int(input())\nstop = first\nwhile stop <= last:\n    print(stop)\n    stop += 1\n'],
    ['first = int(input())\nlast = int(input())\nfor stop in range(first + 1, last + 1):\n    print(stop)\n', 'first = int(input())\nlast = int(input())\nfor stop in range(first, last + 2):\n    print(stop)\n']),
  ioTask('csintro.m05.exam-obo-sum', bi('Пассажиры за смену', 'Passengers per shift'),
    bi('Программа получает число рейсов k, а затем k чисел, каждое из которых показывает, сколько пассажиров перевёз рейс, и должна напечатать, сколько пассажиров было всего. Сейчас сумма выходит меньше настоящей. Найдите ошибку и исправьте её.', 'The program gets the number of trips k and then k numbers, how many passengers each trip carried, and should print how many there were in all. Right now the sum comes out smaller than the real one. Find the mistake and fix it.'),
    'k = int(input())\ntotal = 0\ni = 1\nwhile i < k:\n    total = total + int(input())\n    i = i + 1\nprint(total)\n', sumK, [['3', '40', '25', '31'], ['1', '12']], kList(0, 80), 5072,
    ['k = int(input())\ntotal = 0\ni = 1\nwhile i <= k:\n    total = total + int(input())\n    i = i + 1\nprint(total)\n', 'k = int(input())\ntotal = 0\nfor i in range(k):\n    total += int(input())\nprint(total)\n'],
    ['k = int(input())\ntotal = 0\ni = 0\nwhile i <= k:\n    total = total + int(input())\n    i = i + 1\nprint(total)\n']),
];

// ── beyond the course: divmod() and round() from the documentation ──

const hm: Ref = (l) => { const m = Number(l[0]); return `${Math.floor(m / 60)} ${m % 60}`; };
const pyRound = (x: number) => { const f = Math.floor(x); const d = x - f; if (d > 0.5) return f + 1; if (d < 0.5) return f; return f % 2 === 0 ? f : f + 1; };
const avgRound: Ref = (l) => String(pyRound((Number(l[0]) + Number(l[1])) / 2));

export const EXAM_BEYOND: CsTask[] = [
  ioTask('csintro.m05.exam-divmod', bi('Длина смены', 'Length of a shift'),
    bi('Программа получает длину смены водителя в минутах и печатает её в часах и минутах через пробел: на входе 135 она печатает `2 15`. Решите задачу с помощью встроенной функции `divmod`, которой в курсе не было: что она делает, расскажет `help(divmod)` или документация Python.', 'The program gets the length of a driver’s shift in minutes and prints it in hours and minutes separated by a space: for 135 it prints `2 15`. Solve the task with the built-in function `divmod`, which the course has not covered: `help(divmod)` or the Python documentation will tell you what it does.'),
    'minutes = int(input())\n', hm, [['135'], ['60']], nList(0, 1000), 5081,
    ['minutes = int(input())\nh, m = divmod(minutes, 60)\nprint(h, m)\n', 'minutes = int(input())\nr = divmod(minutes, 60)\nprint(r[0], r[1])\n'],
    ['minutes = int(input())\nprint(minutes // 60, minutes % 60)\n', 'minutes = int(input())\nh, m = divmod(minutes, 100)\nprint(h, m)\n'],
    [{ kind: 'structure', id: 'divmod', rules: [{ rule: { call: 'divmod' }, say: bi('Цель задачи в том, чтобы разобраться с функцией `divmod` по документации, поэтому решение должно её вызывать.', 'The task is to learn the function `divmod` from the documentation, so the solution has to call it.') }] }]),
  ioTask('csintro.m05.exam-round', bi('Средняя загрузка, округлённая', 'Average load, rounded'),
    bi('Программа получает два целых числа, то есть число пассажиров в каждом из двух вагонов, и печатает их среднее, округлённое до целого с помощью встроенной функции `round`. Прочитайте в `help(round)` или в документации Python, как она округляет числа, которые стоят ровно посередине, например 2.5: проверка подаёт такие случаи.', 'The program gets two whole numbers, how many passengers there were in two cars, and prints their average rounded to a whole number with the built-in function `round`. Read in `help(round)` or in the Python documentation how it rounds numbers that lie exactly halfway, such as 2.5: the check gives such cases.'),
    'a = int(input())\nb = int(input())\n', avgRound, [['2', '3'], ['5', '9']], (seed) => [['0', '1'], ['7', '8'], ['10', '13'], ['3', '4'], ...hiddenCases(seed, 4, (r) => [String(r(0, 60)), String(r(0, 60))], () => '').map((c) => c.stdin)], 5082,
    ['a = int(input())\nb = int(input())\nprint(round((a + b) / 2))\n'],
    ['a = int(input())\nb = int(input())\nprint(round((a + b) / 2 + 0.5))\n', 'a = int(input())\nb = int(input())\nprint(round((a + b) // 2))\n', 'a = int(input())\nb = int(input())\nprint(int((a + b) / 2 + 0.5))\n'],
    [{ kind: 'structure', id: 'round', rules: [{ rule: { call: 'round' }, say: bi('Цель задачи в том, чтобы разобраться с функцией `round` по документации, поэтому решение должно её вызывать.', 'The task is to learn the function `round` from the documentation, so the solution has to call it.') }] }]),
];

export const EXAM_TASKS: CsTask[] = [...EXAM_LOOP, ...EXAM_OBO, ...EXAM_BEYOND];

// ── quiz tasks ──

export const EXAM_QUIZ: QuizItem[] = [
  predict('csintro.m05.e-p1a', ask, 'a = 3\nb = a * 2\na = b - a\nprint(a, b)\n', {
    options: options('3 6', ['6 3', bi('Третья строка вычисляет `b - a` по текущим значениям: 6 − 3 = 3, поэтому `a` снова равно 3, а `b` остаётся 6.', 'The third line computes `b - a` with the current values: 6 − 3 = 3, so `a` is 3 again and `b` stays 6.')], ['0 6', bi('Имя `a` связывается с новым значением только после того, как Python вычислил правую часть, где `a` ещё равно 3, поэтому `a` получает 6 − 3 = 3, а не 0.', '`a` is bound to the new value only after Python has evaluated the right side, where `a` is still 3, so `a` gets 6 − 3 = 3, not 0.')]),
  }),
  predict('csintro.m05.e-p1b', ask, 'x = 10\ny = x\nx = x + 5\nprint(x + y)\n', {
    options: options('25', ['30', bi('Имя `y` получило значение 10 до того, как `x` стало 15, и от нового `x` его значение не меняется.', '`y` got the value 10 before `x` became 15, and it does not change with the new `x`.')], ['20', bi('Строка `x = x + 5` связывает `x` с числом 15, поэтому сумма равна 15 + 10, то есть 25.', 'The line `x = x + 5` binds `x` to 15, so the sum is 15 + 10.')]),
  }),
  predict('csintro.m05.e-p2a', ask, 'for i in range(1, 10, 3):\n    print(i)\n', {
    options: options('1\n4\n7', ['1\n4\n7\n10', bi('Третье число в `range` задаёт шаг, а второе по-прежнему не входит в последовательность, поэтому 10 не печатается.', 'The third number of `range` is the step, and the second is still not part of the sequence, so 10 is not printed.')], ['1\n2\n3', bi('Третье число задаёт не количество чисел, а шаг, поэтому числа идут через три.', 'The third number is not a count but the step: the numbers go up in threes.')]),
  }),
  predict('csintro.m05.e-p2b', ask, 'count = 0\nfor i in range(5):\n    if i % 2 == 1:\n        count = count + i\nprint(count)\n', {
    options: options('4', ['9', bi('Число 9 равно 1 + 3 + 5, но `range(5)` кончается на 4, поэтому складываются только 1 и 3.', '9 is 1 + 3 + 5, but `range(5)` ends at 4, so only 1 and 3 are added.')], ['2', bi('К `count` прибавляется само число `i`, а не единица, поэтому получается 1 + 3.', 'The number `i` itself is added to `count`, not one, so the result is 1 + 3.')]),
  }),
  predict('csintro.m05.e-p3a', ask, "n = 4\nwhile n != 0:\n    n = n - 1\n    if n == 2:\n        print('stop', n)\nprint(n)\n", {
    options: options('stop 2\n0', ['stop 2\n2', bi('Вызов `print` внутри `if` ничего не останавливает: цикл продолжается, пока n не станет 0.', 'The `print` inside the `if` stops nothing: the loop goes on until n becomes 0.')], ['0', bi('Когда n становится 2, условие `n == 2` истинно, и строка `stop 2` печатается.', 'When n becomes 2, the condition `n == 2` is true, and the line `stop 2` is printed.')]),
  }),
  predict('csintro.m05.e-p3b', ask, "total = 0\nfor i in range(3):\n    total = total + i\n    print(total)\n", {
    options: options('0\n1\n3', ['3', bi('Вызов `print` стоит внутри цикла, с отступом, поэтому печатает промежуточную сумму на каждом проходе.', 'The `print` is inside the loop, indented, so it prints the running sum on every pass.')], ['1\n3\n6', bi('`range(3)` начинается с нуля: к сумме прибавляются 0, 1 и 2.', '`range(3)` starts at zero: 0, 1 and 2 are added to the sum.')]),
  }),
  mcq('csintro.m05.e-why-a', bi('Почему эта программа не заканчивается?\n\n```python\ni = 1\ntotal = 0\nwhile i <= 10:\n    total = total + i\nprint(total)\n```', 'Why does this program never end?\n\n```python\ni = 1\ntotal = 0\nwhile i <= 10:\n    total = total + i\nprint(total)\n```'),
    options(
      bi('Тело цикла не меняет `i`, поэтому условие `i <= 10` остаётся истинным всегда', 'The loop body never changes `i`, so the condition `i <= 10` stays true for ever'),
      [bi('`total` растёт слишком быстро и не помещается в память', '`total` grows too fast and does not fit in memory'), bi('Числа в Python могут быть сколь угодно большими, а программа зависает потому, что условие проверяет `i`, которое не меняется.', 'Numbers in Python can be as large as you like; the program hangs because the condition checks `i`, which never changes.')],
      [bi('`print(total)` стоит без отступа и поэтому не выполняется', '`print(total)` has no indentation and therefore never runs'), bi('Строка без отступа выполнилась бы после цикла, но до неё не доходит очередь, потому что цикл не кончается.', 'A line without indentation would run after the loop, but it never gets its turn, because the loop does not end.')]),
    { concepts: ['csintro.infinite-loop'] }),
  mcq('csintro.m05.e-why-b', bi('Почему эта программа не заканчивается?\n\n```python\nn = 7\nwhile n != 0:\n    n = n - 2\nprint(n)\n```', 'Why does this program never end?\n\n```python\nn = 7\nwhile n != 0:\n    n = n - 2\nprint(n)\n```'),
    options(
      bi('Значение n меняется так: 7, 5, 3, 1, −1 и дальше. Оно перескакивает через ноль, и условие `n != 0` остаётся истинным', 'n takes the values 7, 5, 3, 1, −1 and so on: it jumps over zero, and the condition `n != 0` stays true'),
      [bi('Тело цикла не меняет n', 'The loop body does not change n'), bi('Строка `n = n - 2` меняет n на каждом проходе, но значение n проскакивает через ноль: из нечётного числа вычитанием двойки ноль не получится.', 'The line `n = n - 2` changes n on every pass, but it skips over zero: subtracting two from an odd number never gives zero.')],
      [bi('Python не умеет вычитать в цикле отрицательные числа', 'Python cannot subtract negative numbers in a loop'), bi('Вычитание работает с любыми числами. Цикл не кончается из-за условия: с `n > 0` он остановился бы при −1.', 'Subtraction works with any numbers. The loop does not end because of its condition: with `n > 0` it would stop at −1.')]),
    { concepts: ['csintro.infinite-loop'] }),
];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M05: Exam = {
  id: 'csintro.exam.m05',
  block: 'csintro',
  title: bi('Экзамен модуля 5', 'Module 5 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы писать программу с циклом и условием, предсказывать её поведение по шагам и находить ошибку на границе цикла. Задачи с кодом решаются в редакторах над списком заданий, и их проверяют скрытые тесты, поэтому ответ, подогнанный под видимые примеры, не пройдёт. Одно задание касается того, чего в курсе не было: его нужно решить по документации Python. Задача с циклом и условием обязательна, а порог сдачи составляет 70 %.',
    'The exam checks whether you can write a program with a loop and a condition, predict its behaviour step by step and find a mistake at the boundary of a loop. Code tasks are solved in the editors above the list of tasks and are checked by hidden tests, so an answer fitted to the visible examples will not pass. One task covers something the course has not taught: you solve it from the Python documentation. The task with a loop and a condition is required, and the pass mark is 70%.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    ...EXAM_LOOP.map((t) => examTask(t, { weight: 30, critical: true, pool: 'loop', prompt: t.prompt, concepts: ['csintro.for-loop', 'csintro.if-else'] })),
    quizTask('csintro.m05.e-p1a', 'p1', 10),
    quizTask('csintro.m05.e-p1b', 'p1', 10),
    quizTask('csintro.m05.e-p2a', 'p2', 10),
    quizTask('csintro.m05.e-p2b', 'p2', 10),
    quizTask('csintro.m05.e-p3a', 'p3', 10),
    quizTask('csintro.m05.e-p3b', 'p3', 10),
    ...EXAM_OBO.map((t) => examTask(t, { weight: 20, pool: 'obo', prompt: t.prompt, concepts: ['csintro.off-by-one'] })),
    ...EXAM_BEYOND.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'beyond', prompt: t.prompt, solutionTokens: [t.id.endsWith('divmod') ? 'divmod' : 'round'] })),
    quizTask('csintro.m05.e-why-a', 'why', 10),
    quizTask('csintro.m05.e-why-b', 'why', 10),
  ],
  explain: [
    {
      id: 'csintro.m05.x-endless',
      prompt: bi('Объясните, почему цикл `while` может не закончиться и как это найти и исправить.', 'Explain why a `while` loop may never end and how to find and fix this.'),
      keyPoints: [
        bi('Цикл `while` проверяет условие перед каждым проходом и заканчивается, только когда оно становится ложным.', 'A `while` loop checks its condition before every pass and ends only when it becomes false.'),
        bi('Тело цикла должно менять то, что проверяет условие; если оно этого не делает или значение перескакивает через границу, условие остаётся истинным.', 'The loop body has to change what the condition checks; if it does not, or the value jumps over the boundary, the condition stays true.'),
        bi('Найти причину помогают трассировка и таблица повторений строк: строки тела выполняются сотни раз, а значение в условии не меняется.', 'Tracing and the table of line repetitions help to find the cause: the body lines run hundreds of times while the value in the condition does not change.'),
        bi('Такую ошибку исправляют, добавляя изменение счётчика в каждую ветку тела, заменяя `!=` на `<` или `>` или переходя к циклу `for`.', 'It is fixed by changing the counter in every branch of the body, by replacing `!=` with `<` or `>`, or by moving to a `for` loop.'),
      ],
    },
  ],
};
