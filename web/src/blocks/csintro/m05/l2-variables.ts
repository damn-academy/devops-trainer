// Lesson 5.2 «Переменные и присваивание» (csintro.variables): the notional
// machine through the tracer of the code runner, in its simple mode (values
// drawn in the frame) until module 8.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';

export const FRAME5_CODE = 'a = 4\nb = a + 1\na = a * b\nc = a - b\nb = 0\n';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m05.p-alias', bi('Что напечатает эта программа?', 'What will this program print?'), 'a = 5\nb = a\na = 7\nprint(b)\n', {
    options: options('5', ['7', bi('Строка `b = a` связала имя `b` с тем значением, которое было у `a` в тот момент, то есть с 5. Последующее присваивание `a = 7` меняет только `a`.', 'The line `b = a` bound the name `b` to the value `a` had at that moment, which is 5. The later assignment `a = 7` changes only `a`.')], ['a', bi('Имя без кавычек Python заменяет значением этого имени, поэтому `print(b)` печатает число, а не букву.', 'Python replaces a name without quotes by its value, so `print(b)` prints a number, not a letter.')]),
    concepts: ['csintro.assignment'],
  }),
  {
    id: 'csintro.m05.frame5',
    kind: 'label',
    concepts: ['csintro.program-state', 'csintro.variable'],
    prompt: bi(
      'Программа выполнила все пять строк:\n\n```python\n' + FRAME5_CODE + '```\n\nВпишите в поля кадра значения имён после пятой строки: в поле 1 значение `a`, в поле 2 значение `b`, а в поле 3 значение `c`.',
      'The program has run all five lines:\n\n```python\n' + FRAME5_CODE + '```\n\nFill in the fields of the frame with the values of the names after the fifth line: field 1 is the value of `a`, field 2 the value of `b`, field 3 the value of `c`.'),
    diagram: {
      width: 480,
      height: 110,
      slots: [
        { id: 'sa', x: 20, y: 30, w: 130, h: 50, answer: 'v20', family: 'obj' },
        { id: 'sb', x: 175, y: 30, w: 130, h: 50, answer: 'v0', family: 'obj' },
        { id: 'sc', x: 330, y: 30, w: 130, h: 50, answer: 'v15', family: 'obj' },
      ],
    },
    labels: [
      { id: 'v20', text: '20' },
      { id: 'v0', text: '0' },
      { id: 'v15', text: '15' },
      { id: 'v5', text: '5', why: bi('Пять было значением `b` после второй строки, но пятая строка связала `b` с нулём.', 'Five was the value of `b` after the second line, but the fifth line bound `b` to zero.') },
      { id: 'v4', text: '4', why: bi('Четыре было первым значением `a`, но третья строка заменила его на 4 * 5 = 20.', 'Four is the first value of `a`, and the third line replaced it by 4 * 5 = 20.') },
    ],
    explain: bi('Каждая строка вычисляет правую часть по тем значениям, которые есть в кадре сейчас: `b` становится 5, `a` становится 20, `c` получает 20 − 5 = 15, и только потом `b` становится 0. Значение `c` от этого не меняется, потому что `c` связано с числом 15, а не с формулой.', 'Each line evaluates its right side with the values in the frame right now: `b` becomes 5, `a` becomes 20, `c` gets 20 − 5 = 15, and only then `b` becomes 0. The value of `c` does not change, because `c` is bound to the number 15, not to a formula.'),
  },
  mcq('csintro.m05.assign-meaning', bi('Что делает строка `count = count + 1`?', 'What does the line `count = count + 1` do?'),
    options(
      bi('Берёт текущее значение `count`, прибавляет единицу и связывает имя `count` с результатом', 'Takes the current value of `count`, adds one and binds the name `count` to the result'),
      [bi('Утверждает, что `count` равно `count + 1`, а это ложь, поэтому программа остановится с ошибкой', 'States that `count` equals `count + 1`, which is false, so the program stops with an error'), bi('Знак `=` в Python не сравнивает, а связывает имя со значением. Сравнение пишется двумя знаками: `==`.', 'The sign `=` in Python does not compare; it binds a name to a value. Comparison is written with two signs: `==`.')],
      [bi('Создаёт второе имя `count` рядом с первым, и в кадре их становится два', 'Creates a second name `count` next to the first, so the frame now has two of them'), bi('В кадре у каждого имени одно место. Присваивание меняет значение, с которым связано имя, а прежнее значение остаётся без этого имени.', 'Each name has one place in the frame. An assignment changes the value the name is bound to, and the old value loses this name.')]),
    { concepts: ['csintro.assignment'] }),
];

export const L2_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.depot-steps',
    title: bi('Счётчик пассажиров по шагам', 'The passenger counter step by step'),
    prompt: bi('Нажмите «По шагам» и пройдите программу стрелками. На каждом шаге смотрите, какая строка подсвечена и что изменилось в кадре справа. Перед каждым шагом вперёд попробуйте сказать, какое число окажется рядом с именем `inside`.', 'Press Step by step and walk through the program with the arrows. At every step watch which line is highlighted and what has changed in the frame on the right. Before each step forward, try to say which number will appear next to the name `inside`.'),
    starter: { ru: '# в салоне никого нет\ninside = 0\n# на остановке вошли трое\ninside = inside + 3\n# вошли ещё двое\ninside = inside + 2\n# вышли четверо\ninside = inside - 4\nprint(inside)\n', en: '# nobody is in the car\ninside = 0\n# three got on at the stop\ninside = inside + 3\n# two more got on\ninside = inside + 2\n# four got off\ninside = inside - 4\nprint(inside)\n' },
  },
  {
    id: 'csintro.m05.turns',
    title: bi('Сколько раз повернулся турникет', 'How many times the turnstile turned'),
    prompt: bi('Каждый пассажир проходит турникет дважды: когда входит в депо и когда выходит. Программа получает одной строкой число пассажиров и должна напечатать, сколько раз повернулся турникет. Сейчас, получив на входе 12, программа печатает 1212. Исправьте её так, чтобы она печатала 24.','Each passenger goes through the turnstile twice: on the way into the depot and on the way out. The program gets the number of passengers as one line and should print how many times the turnstile turned. Right now, for the input 12 it prints 1212. Fix it so that it prints 24.'),
    starter: 'n = input()\nprint(n * 2)\n',
    stdin: ['12'],
    tests: [{ kind: 'io', id: 'out', cases: [{ stdin: ['12'], expect: '24' }, { stdin: ['0'], expect: '0' }, { stdin: ['7'], expect: '14', hidden: true }, { stdin: ['100'], expect: '200', hidden: true }] }],
    pass: ['n = int(input())\nprint(n * 2)\n', 'print(int(input()) * 2)\n', 'n = int(input())\nprint(n + n)\n'],
    fail: ['n = input()\nprint(n + n)\n', 'n = int(input())\nprint(n * 3)\n', 'print(24)\n'],
  },
  {
    id: 'csintro.m05.swap',
    title: bi('Обмен значениями', 'Swapping values'),
    prompt: bi('Программа читает два числа и связывает их с именами `a` и `b`. Допишите строки в середине так, чтобы значения поменялись местами: последняя строка `print(a, b)` должна печатать сначала второе число, потом первое. Последнюю строку не меняйте. Пройдите своё решение «По шагам» и посмотрите, что происходит в кадре.', 'The program reads two numbers and binds them to the names `a` and `b`. Add lines in the middle so that the values change places: the last line `print(a, b)` should print the second number first and then the first one. Do not change the last line. Walk through your solution with Step by step and watch what happens in the frame.'),
    starter: { ru: 'a = int(input())\nb = int(input())\n# поменяйте значения a и b местами\n\nprint(a, b)\n', en: 'a = int(input())\nb = int(input())\n# swap the values of a and b\n\nprint(a, b)\n' },
    stdin: ['3', '8'],
    tests: [{ kind: 'io', id: 'out', cases: [{ stdin: ['3', '8'], expect: '8 3' }, { stdin: ['5', '5'], expect: '5 5' }, { stdin: ['-1', '40'], expect: '40 -1', hidden: true }, { stdin: ['0', '9'], expect: '9 0', hidden: true }] }],
    pass: ['a = int(input())\nb = int(input())\nt = a\na = b\nb = t\nprint(a, b)\n', 'a = int(input())\nb = int(input())\na, b = b, a\nprint(a, b)\n', 'a = int(input())\nb = int(input())\na = a + b\nb = a - b\na = a - b\nprint(a, b)\n'],
    fail: ['a = int(input())\nb = int(input())\na = b\nb = a\nprint(a, b)\n', 'a = int(input())\nb = int(input())\nb = a\na = b\nprint(a, b)\n'],
  },
];

const [steps, turns, swap] = L2_TASKS;

export const L2: Lesson = {
  id: 'csintro.variables',
  block: 'csintro',
  title: bi('Переменные и присваивание', 'Variables and assignment'),
  summary: bi('Урок объясняет, как программа запоминает числа между строками, что такое состояние программы и как увидеть его по шагам на условной машине.', 'The lesson explains how a program remembers numbers between lines, what the program state is and how to see it step by step on the notional machine.'),
  introduces: ['csintro.variable', 'csintro.assignment', 'csintro.program-state', 'csintro.trace', 'csintro.notional-machine', 'csintro.input'],
  uses: ['csintro.value', 'csintro.type', 'csintro.expression', 'csintro.print'],
  tier: 'core',
  minutes: 35,
  sources: both(S.pythonIntro, S.guo, S.sorva, S.duBoulay),
  sections: [
    text('hook',
      'Программа Янека считает, сколько человек сейчас в салоне трамвая. На каждой остановке кто-то входит и кто-то выходит, и программа должна помнить число, которое было до остановки, чтобы прибавить к нему вошедших и вычесть вышедших. Значения из прошлого урока существовали только в пределах одной строки: Python вычислял выражение, печатал результат и забывал его. Чтобы помнить число от строки к строке, ему нужно дать имя.',
      'Janek’s program counts how many people are in the tram car right now. At every stop some people get on and some get off, and the program has to remember the number from before the stop in order to add those who got on and subtract those who got off. The values of the last lesson lasted for one line only: Python evaluated an expression, printed the result and forgot it. To remember a number from line to line, you have to give it a name.',
      'hook'),
    text('assignment',
      'Строка `inside = 0` связывает имя `inside` с числом 0. Python читает её справа налево: сначала вычисляет то, что стоит справа от знака `=`, а потом связывает с результатом имя слева. Такая строка называется присваиванием, а имя, которое связано со значением, называется переменной, потому что значение у него может меняться.\n\nСтрока `inside = inside + 3` выглядит как неверное равенство, но это не равенство, а команда. Python берёт значение, с которым сейчас связано `inside`, прибавляет 3 и связывает `inside` с новым числом. Старое число остаётся без имени, и программа к нему больше не обращается. Если имя встречается справа раньше, чем ему что-нибудь присвоили, Python останавливает программу с ошибкой `NameError`: он не знает, какое значение подставить.',
      'The line `inside = 0` binds the name `inside` to the number 0. Python reads it from right to left: first it evaluates what stands to the right of the sign `=`, and then it binds the name on the left to the result. Such a line is called an assignment, and a name bound to a value is called a variable, because its value can change.\n\nThe line `inside = inside + 3` looks like a false equation, but it is not an equation; it is a command. Python takes the value `inside` is bound to right now, adds 3 and binds `inside` to the new number. The old number is left without a name, and the program never refers to it again. If a name appears on the right before anything has been assigned to it, Python stops the program with a `NameError`: it does not know which value to put there.'),
    { id: 'predict', kind: 'quiz', step: 'try', title: bi('Прогноз', 'Prediction'), items: ['csintro.m05.p-alias'] },
    howto('howto-steps',
      'Кнопка «По шагам» записывает, как выполняется программа, и открывает справа от кода кадр — таблицу имён с их значениями. Стрелки «вперёд» и «назад» переходят от строки к строке, подсвеченная строка выполнится следующей, а кадр показывает имена и значения перед её выполнением. Клавиши со стрелками на клавиатуре делают то же самое. Под кадром есть таблица всех шагов для чтения с экранным диктором.',
      'The Step by step button records how the program runs and opens the frame to the right of the code: a table of names with their values. The forward and back arrows move from line to line, the highlighted line runs next, and the frame shows the names and values before it runs. The arrow keys on the keyboard do the same. Under the frame there is a table of all steps for screen readers.'),
    code('steps', steps),
    text('machine',
      'То, что вы видели справа от кода, — упрощённая модель компьютера, который выполняет Python. Её называют условной машиной: настоящий компьютер устроен сложнее, но, чтобы предсказывать поведение программы, этой модели достаточно. У условной машины есть отметка строки, которая выполнится следующей, и кадр с именами и их значениями. Всё это вместе называют состоянием программы. Каждая выполненная строка переводит программу из одного состояния в следующее, а запись этих состояний по шагам называется трассировкой. Кнопка «По шагам» записывает трассировку, а инструмент, который её показывает, называют трассировщиком.\n\nЭта модель пока упрощена: числа и текст нарисованы в самом кадре рядом с именами. На самом деле имя указывает на значение, которое хранится в памяти отдельно от него. В модуле 8 трассировщик покажет эти указатели стрелками, потому что без них нельзя будет объяснить, что происходит с данными, которые меняются на месте.',
      'What you saw to the right of the code is a simplified model of the computer that runs Python. It is called the notional machine: a real computer is more complex, but this model is enough to predict what a program does. The notional machine has a mark on the line that runs next and a frame with names and their values. All of this together is called the program state. Every line that runs moves the program from one state to the next, and the record of these states step by step is called a trace. The Step by step button records a trace, and the tool that shows it is called a tracer.\n\nThis model is simplified for now: numbers and text are drawn right in the frame next to the names. In fact a name points to a value stored in memory apart from it. In module 8 the tracer will show these pointers as arrows, because without them it will be impossible to explain what happens to data that changes in place.'),
    text('input',
      'До сих пор программа знала свои числа заранее, а настоящие данные приходят снаружи: турникет сообщает, сколько человек через него прошло. Функция `input()` останавливает программу и ждёт, пока человек напечатает строку и нажмёт Enter, а потом возвращает напечатанное как значение. Это значение всегда имеет тип `str`, даже если человек набрал одни цифры, поэтому для счёта его превращают в число: `n = int(input())`.\n\nСтроки для `input()` набирают в поле ввода под редактором, а проверка подаёт их из заранее заготовленного списка. В задачах с проверкой вызывайте `input()` без текста в скобках: подсказка, написанная в скобках, печатается вместе с выводом, и проверка сочтёт её лишним текстом.',
      'Until now the program knew its numbers in advance, but real data comes from outside: the turnstile reports how many people went through it. The function `input()` stops the program and waits until a person types a line and presses Enter, and then it gives back what was typed as a value. This value always has the type `str`, even if the person typed only digits, so for counting it is turned into a number: `n = int(input())`.\n\nThe lines for `input()` are typed in the input field under the editor, and the check feeds them from a list prepared in advance. In tasks with a check, call `input()` without text in the brackets: a prompt written in the brackets is printed together with the output, and the check counts it as extra text.'),
    code('turns', turns, { step: 'practice' }),
    code('swap', swap, { step: 'practice' }),
    quiz('exit', ['csintro.m05.frame5', 'csintro.m05.assign-meaning'], bi('Проверьте себя', 'Check yourself')),
  ],
};
