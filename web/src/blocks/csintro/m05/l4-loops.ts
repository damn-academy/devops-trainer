// Lesson 5.4 «Циклы» (csintro.loops): the turnstile model, an endless loop
// stopped by the runner, `for` with `range`, and the first loop tasks.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { hiddenCases, shownCases } from './gen';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

const countRef = (l: string[]) => Array.from({ length: Number(l[0]) }, (_, k) => String(k + 1)).join('\n');
const sumRef = (l: string[]) => { const n = Number(l[0]); return String((n * (n + 1)) / 2); };
const tableRef = (l: string[]) => { const n = Number(l[0]); return Array.from({ length: 10 }, (_, k) => `${n} * ${k + 1} = ${n * (k + 1)}`).join('\n'); };
const maxRef = (l: string[]) => String(Math.max(...l.slice(1, 1 + Number(l[0])).map(Number)));

export const PARSONS_LINES = ['k = int(input())\ncount = 0', 'for i in range(k):', '    x = int(input())', '    if x > 0:', '        count = count + 1', 'print(count)'];

export const L4_QUIZ: QuizItem[] = [
  {
    id: 'csintro.m05.parsons-positive',
    kind: 'order',
    concepts: ['csintro.for-loop', 'csintro.if-else'],
    prompt: bi('Соберите программу, которая читает число k, затем k чисел и печатает, сколько из них больше нуля. Строки перемешаны, а отступы у них уже правильные: расставьте строки по порядку.', 'Put together a program that reads a number k, then k numbers, and prints how many of them are greater than zero. The lines are shuffled, and their indentation is already right: put the lines in order.'),
    steps: PARSONS_LINES.map((src, k) => ({ id: `l${k + 1}`, text: src })),
    explain: bi('Счётчик обнуляется до цикла, иначе он обнулялся бы при каждом повторении. Чтение числа и проверка стоят внутри цикла, потому что повторяются k раз, а печать стоит после цикла, без отступа, потому что выполняется один раз, когда все числа уже прочитаны.', 'The counter is set to zero before the loop, otherwise it would be reset on every repetition. Reading a number and checking it are inside the loop, because they repeat k times, and printing comes after the loop, without indentation, because it runs once, when all numbers have been read.'),
  },
  predict('csintro.m05.p-range', ask, 'for i in range(2, 6):\n    print(i)\n', {
    options: options('2\n3\n4\n5', ['2\n3\n4\n5\n6', bi('`range(2, 6)` останавливается перед 6: второе число в скобках в последовательность не входит.', '`range(2, 6)` stops before 6: the second number in the brackets is not part of the sequence.')], ['0\n1\n2\n3\n4\n5', bi('Когда в скобках два числа, `range` начинает с первого из них, а не с нуля: с нуля начинается только `range(6)`.', 'Given a first number, `range` starts from it, not from zero: only `range(6)` starts from zero.')]),
    concepts: ['csintro.range'],
  }),
  predict('csintro.m05.p-halving', ask, 'n = 10\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps = steps + 1\nprint(steps)\n', {
    options: options('3', ['4', bi('Пройдите значения n: 10, 5, 2, 1. После третьего деления n равно 1, условие `n > 1` ложно, и цикл заканчивается.', 'Follow the values of n: 10, 5, 2, 1. After the third division n is 1, the condition `n > 1` is false, and the loop ends.')], ['5', bi('Запись `n // 2` делит n пополам, а не вычитает единицу, поэтому до единицы n доходит за три повторения.', '`n // 2` halves n rather than subtracting one, so n reaches 1 in three repetitions.')]),
    concepts: ['csintro.while-loop'],
  }),
];

export const L4_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.endless',
    title: bi('Турникет, который не останавливается', 'A turnstile that never stops'),
    prompt: bi('Программа должна напечатать номера пассажиров от 1 до числа из поля ввода, а печатает единицу снова и снова, пока её не остановит ограничение. Запустите её, потом нажмите «По шагам» и откройте таблицу, сколько раз выполнилась каждая строка. Найдите, почему условие цикла никогда не становится ложным, и исправьте программу.', 'The program should print the numbers of the passengers from 1 to the number in the input field, but it prints one again and again until a limit stops it. Run it, then press Step by step and open the table of how many times each line ran. Find why the loop condition never becomes false, and fix the program.'),
    starter: 'people = int(input())\npassed = 0\nwhile passed < people:\n    print(passed + 1)\n',
    stdin: ['4'],
    tests: [{ kind: 'io', id: 'out', cases: [...shownCases([['4'], ['1'], ['0']], countRef), { stdin: ['7'], expect: countRef(['7']), hidden: true }] }],
    pass: ['people = int(input())\npassed = 0\nwhile passed < people:\n    print(passed + 1)\n    passed = passed + 1\n', 'people = int(input())\nfor i in range(1, people + 1):\n    print(i)\n'],
    fail: ['people = int(input())\npassed = 0\nwhile passed < people:\n    passed = passed + 1\n    print(passed + 1)\n', 'people = int(input())\npassed = 0\nwhile passed <= people:\n    print(passed + 1)\n    passed = passed + 1\n'],
  },
  {
    id: 'csintro.m05.sum',
    title: bi('Сумма от 1 до n', 'The sum from 1 to n'),
    prompt: bi('Программа получает число n и печатает сумму 1 + 2 + … + n. Посчитайте её циклом: заведите переменную для суммы и прибавляйте к ней числа по одному. При n, равном 0, сумма равна 0.', 'The program gets a number n and prints the sum 1 + 2 + … + n. Compute it with a loop: make a variable for the sum and add the numbers to it one by one. When n is 0, the sum is 0.'),
    starter: { ru: 'n = int(input())\ntotal = 0\n# прибавьте к total числа от 1 до n\nprint(total)\n', en: 'n = int(input())\ntotal = 0\n# add the numbers from 1 to n to total\nprint(total)\n' },
    stdin: ['4'],
    tests: [
      { kind: 'io', id: 'out', cases: [...shownCases([['4'], ['1'], ['0']], sumRef), ...shownCases([['100'], ['37']], sumRef).map((c) => ({ ...c, hidden: true }))] },
      { kind: 'structure', id: 'loop', rules: [{ rule: 'loop', say: bi('Сумму нужно посчитать циклом.', 'The sum has to be computed with a loop.') }] },
    ],
    pass: ['n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total = total + i\nprint(total)\n', 'n = int(input())\ntotal = 0\ni = 1\nwhile i <= n:\n    total += i\n    i += 1\nprint(total)\n'],
    fail: ['n = int(input())\ntotal = 0\nfor i in range(1, n):\n    total = total + i\nprint(total)\n', 'n = int(input())\ntotal = 0\nfor i in range(n):\n    total = total + i\nprint(total)\n', 'n = int(input())\nprint(n * (n + 1) // 2)\n'],
  },
  {
    id: 'csintro.m05.table',
    title: bi('Таблица умножения', 'Multiplication table'),
    prompt: bi('Программа получает число n и печатает десять строк его таблицы умножения в виде `3 * 1 = 3`, `3 * 2 = 6` и так далее до `3 * 10 = 30`. Когда `print` получает несколько значений через запятую, он ставит между ними пробел: `print(n, \'*\', i)` печатает `3 * 1`.', 'The program gets a number n and prints the ten lines of its multiplication table in the form `3 * 1 = 3`, `3 * 2 = 6` and so on up to `3 * 10 = 30`. When `print` gets several values separated by commas, it puts a space between them: `print(n, \'*\', i)` prints `3 * 1`.'),
    starter: 'n = int(input())\n',
    stdin: ['3'],
    tests: [{ kind: 'io', id: 'out', cases: [...shownCases([['3'], ['7']], tableRef), ...shownCases([['12'], ['1']], tableRef).map((c) => ({ ...c, hidden: true }))] }],
    pass: ["n = int(input())\nfor i in range(1, 11):\n    print(n, '*', i, '=', n * i)\n", "n = int(input())\ni = 1\nwhile i <= 10:\n    print(str(n) + ' * ' + str(i) + ' = ' + str(n * i))\n    i = i + 1\n"],
    fail: ["n = int(input())\nfor i in range(1, 10):\n    print(n, '*', i, '=', n * i)\n", "n = int(input())\nfor i in range(10):\n    print(n, '*', i, '=', n * i)\n"],
  },
  {
    id: 'csintro.m05.max',
    title: bi('Самый загруженный рейс', 'The busiest trip'),
    prompt: bi('Программа получает в первой строке число рейсов k, хотя бы один, а затем k строк, и в каждой записано изменение числа пассажиров за рейс. Это изменение бывает и отрицательным, когда пассажиров стало меньше. Напечатайте наибольшее из этих k чисел. Подумайте, с какого значения начинать поиск, если все числа отрицательные.', 'The program gets the number of trips k, at least one, in the first line, and then k lines, each with the change in the number of passengers over a trip. It can be negative when there were fewer passengers. Print the largest of these k numbers. Think about which value to start the search from if all the numbers are negative.'),
    starter: 'k = int(input())\n',
    stdin: ['3', '5', '12', '7'],
    tests: [{ kind: 'io', id: 'out', cases: [
      ...shownCases([['3', '5', '12', '7'], ['1', '-4'], ['4', '-3', '-8', '-1', '-5']], maxRef),
      ...hiddenCases(5041, 8, (r) => { const k = r(1, 9); return [String(k), ...Array.from({ length: k }, () => String(r(-60, 40)))]; }, maxRef),
    ] }],
    pass: ['k = int(input())\nbest = int(input())\nfor i in range(k - 1):\n    x = int(input())\n    if x > best:\n        best = x\nprint(best)\n', 'k = int(input())\nfor i in range(k):\n    x = int(input())\n    if i == 0 or x > best:\n        best = x\nprint(best)\n'],
    fail: ['k = int(input())\nbest = 0\nfor i in range(k):\n    x = int(input())\n    if x > best:\n        best = x\nprint(best)\n', 'k = int(input())\nbest = input()\nfor i in range(k - 1):\n    x = input()\n    if x > best:\n        best = x\nprint(best)\n'],
  },
];

const [endless, sum, table, max] = L4_TASKS;

export const L4: Lesson = {
  id: 'csintro.loops',
  block: 'csintro',
  title: bi('Циклы', 'Loops'),
  summary: bi('Урок объясняет, как заставить программу повторять строки, и показывает цикл `while`, цикл `for` с `range`, счётчик турникета и цикл, который не кончается.', 'The lesson explains how to make a program repeat lines and shows the `while` loop, the `for` loop with `range`, the turnstile counter and a loop that never ends.'),
  introduces: ['csintro.while-loop', 'csintro.for-loop', 'csintro.range', 'csintro.infinite-loop'],
  uses: ['csintro.variable', 'csintro.assignment', 'csintro.condition', 'csintro.if-else', 'csintro.trace', 'csintro.program-state', 'csintro.input'],
  tier: 'core',
  minutes: 40,
  sources: both(S.pythonControl, S.pythonIntro, S.guo),
  sections: [
    text('hook',
      'Турникет депо пропускает людей по одному, и программа Янека на каждого делает одно и то же: печатает номер прошедшего и увеличивает счётчик на единицу. Написать эти две строки для каждого пассажира нельзя, потому что заранее неизвестно, сколько людей придёт. Нужна инструкция, которая повторяет строки, пока есть кого пропускать.',
      'The depot turnstile lets people through one at a time, and Janek’s program does the same thing for each of them: it prints the number of the person who passed and increases the counter by one. These two lines cannot be written out for every passenger, because nobody knows in advance how many people will come. What is needed is a statement that repeats lines while there is someone to let through.',
      'hook'),
    text('while',
      'Инструкция `while` повторяет строки под собой, пока её условие истинно. Перед каждым повторением Python заново вычисляет условие: если оно истинно, он выполняет все строки с отступом, которые относятся к `while`, и возвращается к условию, а если ложно, переходит к первой строке после них. Такая конструкция называется циклом, строки с отступом называются телом цикла, а одно выполнение тела называется проходом, или повторением.\n\nЧтобы цикл когда-нибудь закончился, тело должно менять то, что проверяет условие. В программе турникета это счётчик `i`: каждый проход прибавляет к нему единицу, и рано или поздно условие `i <= n` становится ложным.',
      'The `while` statement repeats the lines under it while its condition is true. Before every repetition Python evaluates the condition anew: if it is true, it runs all the indented lines that belong to the `while` and comes back to the condition, and if it is false, it goes on to the first line after them. Such a construction is called a loop, the indented lines are the body of the loop, and one run of the body is a pass, or repetition.\n\nFor the loop to end some day, the body has to change what the condition checks. In the turnstile program this is the counter `i`: every pass adds one to it, and sooner or later the condition `i <= n` becomes false.'),
    {
      id: 'turnstile',
      kind: 'explainer',
      explainer: 'csintro.turnstile',
      step: 'look',
      howto: bi(
        'Нажимайте «Шаг вперёд» и следите, какая строка программы подсвечена слева и что происходит у турникета справа. Ручки над схемой меняют длину очереди и первое значение счётчика, а переключатели «Сломать» вносят в программу две типичные ошибки. Перед каждой поломкой схема спросит, что произойдёт. Щелчок по любому элементу открывает карточку с объяснением.',
        'Press Step forward and watch which line of the program is highlighted on the left and what happens at the turnstile on the right. The knobs over the diagram change the length of the queue and the first value of the counter, and the Break it switches put two typical mistakes into the program. Before each break the diagram asks what will happen. A click on any element opens a card that explains it.'),
    },
    text('after-scene',
      'Сравните два прогона схемы. С условием `i <= n` и счётчиком, начатым с единицы, тело цикла выполняется ровно n раз. Стоит заменить `<=` на `<`, и последний человек остаётся в очереди, а стоит начать счётчик с нуля, и турникет поворачивается лишний раз. На границе цикла ошибаются часто, и следующий урок учит находить такие ошибки. А если из тела пропадает строка `i = i + 1`, условие остаётся истинным всегда, и цикл не кончается.',
      'Compare two runs of the diagram. With the condition `i <= n` and the counter started at one, the body of the loop runs exactly n times. Replace `<=` with `<`, and the last person stays in the queue; start the counter at zero, and the turnstile turns once too often. The boundary of a loop is a common place for mistakes, and the next lesson teaches you to find them. And if the line `i = i + 1` disappears from the body, the condition stays true for ever, and the loop never ends.'),
    text('endless',
      'Цикл, условие которого никогда не становится ложным, называется бесконечным циклом. Сама программа из него не выйдет, поэтому её останавливает исполнитель кода: через пять секунд работы или когда вывод становится слишком длинным. Это не поломка компьютера, а обычная ошибка в программе, и найти её помогает трассировщик. Запись трассировки обрывается на двух тысячах шагов, а таблица под ней показывает, сколько раз выполнилась каждая строка: у строк тела цикла там будут сотни повторений, а у строк, которые меняют условие, ни одного.',
      'A loop whose condition never becomes false is called an infinite loop. The program will not leave it by itself, so the code runner stops it: after five seconds of work or when the output grows too long. This is not a broken computer but an ordinary mistake in a program, and the tracer helps to find it. The recording of the trace breaks off at two thousand steps, and the table under it shows how many times each line ran: the lines of the loop body will have hundreds of repetitions there, and the lines that change the condition none.'),
    code('endless-task', endless, { step: 'try' }),
    text('for',
      'Когда заранее известно, сколько раз повторить тело, удобнее цикл `for`. Запись `for i in range(1, 5):` выполняет тело четыре раза, и перед каждым проходом связывает имя `i` со следующим числом: 1, 2, 3 и 4. Функция `range(a, b)` даёт целые числа от `a` до `b`, причём само `b` в них не входит, а `range(b)` начинает с нуля. Поэтому, чтобы пройти числа от 1 до n включительно, пишут `range(1, n + 1)`. Счётчик здесь меняет сам `for`, так что забыть увеличить его нельзя, и такой цикл не бывает бесконечным.',
      'When you know in advance how many times to repeat the body, the `for` loop is more convenient. `for i in range(1, 5):` runs the body four times and before every pass binds the name `i` to the next number: 1, 2, 3 and 4. The function `range(a, b)` gives the whole numbers from `a` up to `b`, and `b` itself is not among them, while `range(b)` starts from zero. So to go through the numbers from 1 to n inclusive, you write `range(1, n + 1)`. Here `for` changes the counter by itself, so you cannot forget to increase it, and such a loop is never infinite.'),
    code('sum', sum, { step: 'practice' }),
    code('table', table, { step: 'practice' }),
    code('max', max, { step: 'practice' }),
    { id: 'parsons', kind: 'quiz', step: 'practice', title: bi('Соберите программу', 'Put the program together'), items: ['csintro.m05.parsons-positive'] },
    quiz('exit', ['csintro.m05.p-range', 'csintro.m05.p-halving'], bi('Проверьте себя', 'Check yourself')),
  ],
};
