// Lesson 5.3 «Ветвление» (csintro.branching).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both, } from '../sources';
import { hiddenCases, shownCases } from './gen';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

const fareRef = (l: string[]) => { const a = Number(l[0]); return String(a < 7 ? 0 : a < 65 ? 30 : 15); };
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const leapRef = (l: string[]) => String(leap(Number(l[0])) ? 366 : 365);

export const L3_QUIZ: QuizItem[] = [
  predict('csintro.m05.p-fare70', ask, 'age = 70\nif age < 7:\n    fare = 0\nelif age < 65:\n    fare = 30\nelse:\n    fare = 15\nprint(fare)\n', {
    options: options('15', ['30', bi('Условие `age < 65` при 70 ложно, поэтому эта часть пропускается.', 'The condition `age < 65` is false for 70, so this part is skipped.')], ['0\n30\n15', bi('Из частей `if`, `elif` и `else` выполняется только одна, первая с истинным условием, а если таких нет, выполняется часть `else`.', 'Only one of the parts `if`, `elif` and `else` runs: the first with a true condition, or `else` if there is none.')]),
    concepts: ['csintro.if-else'],
  }),
  predict('csintro.m05.p-order', ask, 'age = 70\nif age >= 7:\n    fare = 30\nelif age >= 65:\n    fare = 15\nelse:\n    fare = 0\nprint(fare)\n', {
    options: options('30', ['15', bi('Условие `age >= 65` здесь истинно, но до него очередь не доходит: первое условие `age >= 7` тоже истинно, и Python выполняет первую подходящую часть.', 'The condition `age >= 65` is true here, but it never gets its turn: the first condition `age >= 7` is also true, and Python runs the first part that fits.')], ['0', bi('Часть `else` выполняется, только когда все условия выше ложны, а здесь истинно уже первое.', 'The `else` part runs only when all the conditions above are false, and here the very first one is true.')]),
    concepts: ['csintro.if-else', 'csintro.condition'],
    explain: bi('Порядок условий важен: более узкое условие (`age >= 65`) нужно проверять раньше более широкого (`age >= 7`), иначе до него никогда не дойдёт очередь.', 'The order of conditions matters: the narrower condition (`age >= 65`) has to be checked before the wider one (`age >= 7`), or it never gets its turn.'),
  }),
  predict('csintro.m05.p-compare', ask, 'x = 5\nprint(x == 5, x != 5, x > 5)\n', {
    options: options('True False False', ['True True False', bi('Знак `!=` означает «не равно», а 5 равно 5, поэтому `x != 5` ложно.', '`!=` means “not equal”, and 5 equals 5, so `x != 5` is false.')], ['True False True', bi('Сравнение `x > 5` проверяет, строго ли `x` больше пяти, а 5 не больше 5. Сравнение «больше или равно» пишется `>=`.', '`x > 5` asks “strictly greater”, and 5 is not greater than 5. “Greater or equal” is written `>=`.')]),
    concepts: ['csintro.condition'],
  }),
];

export const L3_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.full-car',
    title: bi('Есть ли места в вагоне', 'Are there seats in the car'),
    prompt: bi('Запустите программу «По шагам» с числом 50 в поле ввода, а потом с числом 12. Сравните, какие строки выполнились в каждом запуске: те, до которых программа не дошла, трассировщик отмечает серым.', 'Run the program with Step by step with the number 50 in the input field, and then with the number 12. Compare which lines ran in each run: the tracer marks in grey the lines the program never reached.'),
    starter: { ru: "inside = int(input())\nif inside > 40:\n    print('вагон полон')\nelse:\n    print('места есть')\nprint('трамвай отправляется')\n", en: "inside = int(input())\nif inside > 40:\n    print('the car is full')\nelse:\n    print('there are seats')\nprint('the tram departs')\n" },
    stdin: ['50'],
  },
  {
    id: 'csintro.m05.fare',
    title: bi('Тариф по возрасту', 'Fare by age'),
    prompt: bi('Программа получает возраст пассажира и печатает цену билета: детям младше 7 лет проезд бесплатный, то есть 0, пассажирам от 65 лет и старше билет стоит 15, а всем остальным билет стоит 30. Напишите программу. Проверка подаёт возрасты на самой границе, например 7 и 65.', 'The program gets the age of a passenger and prints the price of the ticket: children under 7 ride free, that is 0, passengers aged 65 and older pay 15, and everybody else pays 30. Write the program. The check gives ages right on the boundary, such as 7 and 65.'),
    starter: { ru: 'age = int(input())\n# напечатайте цену билета: 0, 15 или 30\n', en: 'age = int(input())\n# print the price of the ticket: 0, 15 or 30\n' },
    stdin: ['30'],
    tests: [{ kind: 'io', id: 'out', cases: [...shownCases([['3'], ['7'], ['30'], ['65']], fareRef), ...['0', '6', '64', '90', '100'].map((a) => ({ stdin: [a], expect: fareRef([a]), hidden: true }))] }],
    pass: ['age = int(input())\nif age < 7:\n    print(0)\nelif age < 65:\n    print(30)\nelse:\n    print(15)\n', 'age = int(input())\nif age >= 65:\n    fare = 15\nelif age >= 7:\n    fare = 30\nelse:\n    fare = 0\nprint(fare)\n'],
    fail: ['age = int(input())\nif age <= 7:\n    print(0)\nelif age < 65:\n    print(30)\nelse:\n    print(15)\n', 'age = int(input())\nif age < 7:\n    print(0)\nelif age <= 65:\n    print(30)\nelse:\n    print(15)\n', 'age = int(input())\nif age >= 7:\n    print(30)\nelif age >= 65:\n    print(15)\nelse:\n    print(0)\n'],
  },
  {
    id: 'csintro.m05.leap',
    title: bi('Високосный год', 'Leap year'),
    prompt: bi('Программа получает номер года и печатает, сколько в нём дней: 366, если год високосный, и 365, если нет. Правило такое: год високосный, если делится на 4, но годы, которые делятся на 100, не високосные, а годы, которые делятся на 400, всё-таки високосные. Проверка подаёт 1900, 2000, 2024, 2100 и ещё два десятка случайных лет.', 'The program gets the number of a year and prints how many days it has: 366 if the year is a leap year and 365 if it is not. The rule is: a year is a leap year if it divides by 4, but years that divide by 100 are not leap years, and years that divide by 400 are leap years after all. The check gives 1900, 2000, 2024, 2100 and some twenty random years more.'),
    starter: { ru: 'year = int(input())\n# остаток от деления: year % 4 == 0 значит «делится на 4»\n', en: 'year = int(input())\n# remainder of division: year % 4 == 0 means “divides by 4”\n' },
    stdin: ['2024'],
    tests: [{ kind: 'io', id: 'out', cases: [
      ...shownCases([['2024'], ['2023'], ['1900'], ['2000']], leapRef),
      ...['2100', '2400', '1600', '1700'].map((y) => ({ stdin: [y], expect: leapRef([y]), hidden: true })),
      ...hiddenCases(5031, 18, (r) => [String(r(1583, 2800))], leapRef),
    ] }],
    pass: [
      'year = int(input())\nif year % 400 == 0:\n    print(366)\nelif year % 100 == 0:\n    print(365)\nelif year % 4 == 0:\n    print(366)\nelse:\n    print(365)\n',
      'year = int(input())\nif (year % 4 == 0 and year % 100 != 0) or year % 400 == 0:\n    print(366)\nelse:\n    print(365)\n',
      'import calendar\nyear = int(input())\nprint(366 if calendar.isleap(year) else 365)\n',
    ],
    fail: [
      'year = int(input())\nif year % 4 == 0:\n    print(366)\nelse:\n    print(365)\n',
      'year = int(input())\nif year % 4 == 0 and year % 100 != 0:\n    print(366)\nelse:\n    print(365)\n',
      'year = int(input())\nif year % 4 == 0 or year % 400 == 0:\n    print(366)\nelse:\n    print(365)\n',
    ],
  },
];

const [fullCar, fare, leapTask] = L3_TASKS;

export const L3: Lesson = {
  id: 'csintro.branching',
  block: 'csintro',
  title: bi('Ветвление', 'Branching'),
  summary: bi('Урок объясняет, как программа выбирает, какие строки выполнить: как работают сравнения, условия и инструкция `if` с частями `elif` и `else`.', 'The lesson explains how a program chooses which lines to run: comparisons, conditions and the `if` statement with its `elif` and `else` parts.'),
  introduces: ['csintro.condition', 'csintro.if-else'],
  uses: ['csintro.variable', 'csintro.assignment', 'csintro.input', 'csintro.trace', 'csintro.value', 'csintro.type', 'csintro.expression'],
  tier: 'core',
  minutes: 30,
  sources: both(S.pythonControl, S.pythonIntro, { title: 'Python documentation: calendar.isleap', url: 'https://docs.python.org/3/library/calendar.html#calendar.isleap' }),
  sections: [
    text('hook',
      'У турникета депо есть касса, и цена билета зависит от возраста пассажира: дети младше 7 лет ездят бесплатно, пассажиры от 65 лет платят половину, 15 крейцеров, а все остальные платят 30 крейцеров. Программа, которая выполняет все строки подряд, такое не посчитает: ей нужно выбрать одну из трёх цен и пропустить две другие.',
      'The depot turnstile has a ticket office, and the price of a ticket depends on the passenger’s age: children under 7 ride free, passengers aged 65 and over pay half, 15 kreuzers, and everybody else pays 30. A program that runs all its lines one after another cannot work this out: it has to choose one of the three prices and skip the other two.',
      'hook'),
    text('compare',
      'Выбор начинается со сравнения. Знаки `<`, `<=`, `>`, `>=`, `==` и `!=` сравнивают два значения и дают `True` или `False`: `70 < 65` даёт `False`, а `7 <= 7` даёт `True`. Обратите внимание, что «равно» пишется двумя знаками `==`, потому что одиночный `=` уже занят присваиванием, а «не равно» пишется `!=`. Выражение, которое даёт `True` или `False` и решает, выполнится ли часть программы, называют условием. Условия можно соединять словами `and` и `or` и переворачивать словом `not`, как логические операции из модуля 4.',
      'Choosing starts with a comparison. The signs `<`, `<=`, `>`, `>=`, `==` and `!=` compare two values and give `True` or `False`: `70 < 65` gives `False`, while `7 <= 7` gives `True`. Note that “equals” is written with two signs, `==`, because a single `=` is already taken by assignment, and “not equal” is written `!=`. An expression that gives `True` or `False` and decides whether a part of the program runs is called a condition. Conditions can be joined with the words `and` and `or` and turned over with `not`, like the logical operations of module 4.'),
    text('if',
      'Инструкция `if` выполняет строки под собой, только если её условие истинно. Строки, которые к ней относятся, сдвинуты вправо на четыре пробела, и по этому отступу Python понимает, где они кончаются. За `if` могут идти части `elif`, что значит «а иначе, если», каждая со своим условием и своими строками, а в конце может стоять часть `else`, то есть «во всех остальных случаях». Python проверяет условия сверху вниз, выполняет строки первой части, условие которой истинно, а остальные пропускает. Если ни одно условие не истинно, выполняется часть `else`, а когда её нет, не выполняется ничего. Такой выбор одного пути из нескольких называется ветвлением, а каждая из частей называется веткой.',
      'The `if` statement runs the lines under it only if its condition is true. The lines that belong to it are shifted four spaces to the right, and this indentation tells Python where they end. The `if` can be followed by `elif` parts, meaning “or else, if”, each with its own condition and its own lines, and at the end an `else` part, “in all other cases”. Python checks the conditions from top to bottom, runs the lines of the first part whose condition is true and skips the rest. If no condition is true, the `else` part runs, and when there is none, nothing runs. Such a choice of one path out of several is called branching, and each of the parts is called a branch.'),
    { id: 'predict', kind: 'quiz', step: 'try', title: bi('Прогноз', 'Prediction'), items: ['csintro.m05.p-fare70'] },
    howto('howto-grey',
      'Нажмите «По шагам», и трассировщик пройдёт программу с числом из поля ввода. Строки, до которых программа в этом запуске не дошла, он отмечает серым, поэтому видно, какая ветка выполнилась. Поменяйте число в поле ввода и запустите трассировку ещё раз.',
      'Press Step by step, and the tracer walks through the program with the number from the input field. It marks in grey the lines this run never reached, so you can see which branch ran. Change the number in the input field and run the trace again.'),
    code('full-car', fullCar),
    code('fare', fare, { step: 'practice' }),
    text('leap',
      'Год, в котором 366 дней, называют високосным. Правило, по которому его узнают, сложнее, чем кажется. Год обращения Земли вокруг Солнца длится чуть меньше 365 дней и шести часов, поэтому лишний день добавляют в каждый год, номер которого делится на 4, но из годов, номер которых делится на 100, лишний день получают только те, номер которых делится и на 400. Поэтому 2024 и 2000 годы високосные, а 1900 и 2100 годы не високосные. Это правило записано и в стандартной библиотеке Python, в функции `calendar.isleap`. В правиле три условия, и важно, в каком порядке их проверять.',
      'A year with 366 days is called a leap year. The rule for telling one is more complex than it seems. The Earth goes round the Sun in a little under 365 days and six hours, so an extra day is added to every year whose number divides by 4, but of the years whose number divides by 100, only those whose number also divides by 400 get the extra day. So 2024 and 2000 are leap years, while 1900 and 2100 are not. The same rule is written in Python’s standard library, in the function `calendar.isleap`. There are three conditions here, and the order in which you check them matters.'),
    code('leap-task', leapTask, { step: 'practice' }),
    quiz('exit', ['csintro.m05.p-order', 'csintro.m05.p-compare'], bi('Проверьте себя', 'Check yourself')),
  ],
};
