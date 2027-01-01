// Lesson 5.1 «Значения и типы» (csintro.values-types).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';

const ask = bi('Что напечатает эта программа?', 'What will this program print?');

export const L1_QUIZ: QuizItem[] = [
  predict('csintro.m05.p-div', ask, 'print(7 / 2)\n', {
    options: options('3.5', ['3', bi('Так печатает `7 // 2`. Знак `/` в Python всегда делит точно и даёт дробное число.', 'That is what `7 // 2` prints. The sign `/` in Python always divides exactly and gives a fractional number.')], ['4', bi('Python не округляет частное: 7 / 2 равно 3.5.', 'Python does not round the quotient: 7 / 2 is 3.5.')]),
    concepts: ['csintro.value'],
  }),
  predict('csintro.m05.p-floordiv', ask, 'print(9 // 4)\n', {
    options: options('2', ['2.25', bi('Так печатает `9 / 4`. Двойная черта `//` оставляет только целую часть частного.', 'That is what `9 / 4` prints. The double slash `//` keeps only the whole part of the quotient.')], ['3', bi('Знак `//` не округляет частное до ближайшего целого, а отбрасывает дробную часть: от 2.25 остаётся 2.', '`//` does not round to the nearest number but drops the fractional part: 2.25 becomes 2.')]),
    concepts: ['csintro.value'],
  }),
  predict('csintro.m05.p-concat', ask, "print('4' + '5')\n", {
    options: options('45', ['9', bi('Числа в кавычках — это текст. Знак `+` склеивает два текста, а не складывает числа.', 'Numbers in quotes are text. The sign `+` joins two texts instead of adding numbers.')], [bi('Программа остановится с ошибкой TypeError', 'The program stops with a TypeError'), bi('Ошибка типа была бы, если бы с одной стороны от `+` стоял текст, а с другой число. Здесь с обеих сторон текст, а два текста Python склеивает.', 'A type error would happen if one side of `+` were text and the other a number. Here both sides are text, and Python joins two texts.')]),
    concepts: ['csintro.type'],
  }),
  predict('csintro.m05.p-repeat', ask, "print(3 * 'ab')\n", {
    options: options('ababab', ['3ab', bi('Знак `*` не приписывает число к тексту: текст, умноженный на целое число, повторяется столько раз, сколько указывает это число.', '`*` does not put the number in front of the text: text multiplied by a whole number is repeated that many times.')], [bi('Программа остановится с ошибкой TypeError', 'The program stops with a TypeError'), bi('Python умножает текст на целое число, и такое умножение означает повторение. Ошибка типа была бы при умножении текста на текст или на дробное число.', 'Python can multiply text by a whole number: that is repetition. A type error would happen when multiplying text by text or by a fractional number.')]),
    concepts: ['csintro.type'],
  }),
  predict('csintro.m05.p-prec', ask, 'print(10 - 2 * 3)\n', {
    options: options('4', ['24', bi('Число 24 получится, если считать слева направо. Python сначала умножает, а потом вычитает.', '24 is what you get counting from left to right. Python multiplies first and subtracts afterwards.')], ['-2', bi('Такого порядка нет ни в одном правиле: Python вычисляет 2 * 3 = 6 и вычитает 6 из 10.', 'No rule gives this order: Python computes 2 * 3 = 6 and subtracts 6 from 10.')]),
    concepts: ['csintro.expression'],
  }),
  mcq('csintro.m05.type-div', bi('Какого типа значение `8 / 4`?', 'What is the type of the value `8 / 4`?'),
    options('`float`', ['`int`', bi('Восемь делится на четыре нацело, но знак `/` всё равно даёт `float`: Python печатает `2.0`. Целое число даёт запись `8 // 4`.', 'It divides evenly, but the sign `/` still gives a `float`: Python prints `2.0`. A whole number comes from `8 // 4`.')], ['`str`', bi('В выражении нет кавычек, значит, текста в нём нет.', 'There are no quotes in the expression, so there is no text in it.')], ['`bool`', bi('Тип `bool` дают сравнения вроде `8 > 4`, а деление даёт число.', 'Comparisons like `8 > 4` give the type `bool`, while division gives a number.')]),
    { concepts: ['csintro.type'], explain: bi('Знак `/` в Python 3 всегда даёт `float`, а целое частное и остаток от деления дают знаки `//` и `%`.', 'The sign `/` in Python 3 always gives a `float`, while `//` and `%` give a whole quotient and remainder.') }),
  predict('csintro.m05.p-mix', ask, "print('3' * 2 + '1')\n", {
    options: options('331', ['7', bi('С обеих сторон `+` стоит текст, поэтому он склеивается, а не складывается.', 'There is text on both sides of `+`, so it is joined, not added.')], ['3311', bi('Умножение выполняется раньше сложения, но умножается только `\'3\'`, а `\'1\'` добавляется один раз.', 'Multiplication comes before addition, but only `\'3\'` is multiplied; `\'1\'` is added once.')]),
    concepts: ['csintro.type', 'csintro.operator-precedence'],
  }),
];

export const L1_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.five',
    title: bi('Четыре выражения', 'Four expressions'),
    prompt: bi('Здесь программы из четырёх вопросов выше. Запустите их и сравните каждую строку вывода со своим ответом.', 'Here are the programs of the four questions above. Run them and compare each line of output with your answer.'),
    starter: "print(7 / 2)\nprint(9 // 4)\nprint('4' + '5')\nprint(3 * 'ab')\n",
    trace: false,
  },
  {
    id: 'csintro.m05.types',
    title: bi('Какого типа значение', 'What type is the value'),
    prompt: bi('Запустите программу: запись `type(...)` печатает тип значения в скобках. Допишите свои строки, например `print(type(10 // 3))` или `print(type(\'True\'))`, и проверьте, совпадает ли тип с вашим ожиданием.', 'Run the program: `type(...)` prints the type of the value in the brackets. Add lines of your own, for example `print(type(10 // 3))` or `print(type(\'True\'))`, and check whether the type matches your expectation.'),
    starter: "print(type(7))\nprint(type(3.5))\nprint(type('7'))\nprint(type(7 > 2))\nprint(type(6 / 2))\n",
    trace: false,
  },
  {
    id: 'csintro.m05.fix-type',
    title: bi('Сколько трамваев в двух парках', 'How many trams are in two yards'),
    prompt: bi('В первом трамвайном парке 4 трамвая, а во втором парке 8. Программа должна напечатать, сколько их всего, но останавливается с ошибкой. Прочитайте объяснение ошибки и исправьте строку так, чтобы программа напечатала 12.', 'The first tram yard has 4 trams, the second has 8. The program should print how many there are in all, but it stops with an error. Read the explanation of the error and fix the line so that the program prints 12.'),
    starter: { ru: "# 4 трамвая в первом парке и 8 во втором\nprint('4' + 8)\n", en: "# 4 trams in the first yard and 8 in the second\nprint('4' + 8)\n" },
    tests: [{ kind: 'io', id: 'out', cases: [{ stdin: [], expect: '12' }] }],
    pass: ["print(int('4') + 8)\n", 'print(4 + 8)\n'],
    fail: ["print('4' + '8')\n", "print(str(4) + str(8))\n"],
    trace: false,
  },
  {
    id: 'csintro.m05.fix-prec',
    title: bi('Средняя загрузка вагона', 'Average load of a car'),
    prompt: bi('В первом вагоне трамвая едут 12 пассажиров, а во втором вагоне 18. Программа должна напечатать, сколько в среднем человек в одном вагоне, то есть 15.0, а печатает 21.0. Исправьте выражение, не заменяя его готовым числом.', 'The first car of a tram carries 12 passengers, the second 18. The program should print how many people there are on average in one car, that is 15.0, but it prints 21.0. Fix the expression without replacing it by a ready number.'),
    starter: 'print(12 + 18 / 2)\n',
    tests: [
      { kind: 'io', id: 'out', cases: [{ stdin: [], expect: '15.0' }] },
      { kind: 'structure', id: 'expr', rules: [{ rule: { node: 'BinOp' }, say: bi('Среднее нужно вычислить выражением, а не написать готовым числом.', 'The average has to be computed by an expression, not written as a ready number.') }] },
    ],
    pass: ['print((12 + 18) / 2)\n', 'print((18 + 12) / 2)\n'],
    fail: ['print(12 + 18 // 2)\n', 'print(15.0)\n', 'print(12 / 2 + 18)\n'],
    trace: false,
  },
];

const [five, types, fixType, fixPrec] = L1_TASKS;

export const L1: Lesson = {
  id: 'csintro.values-types',
  block: 'csintro',
  title: bi('Значения и типы', 'Values and types'),
  summary: bi('Урок объясняет, что Python делает с записью `7 / 2` или `\'7\' + \'2\'`: с какими значениями он работает, какого они типа и в каком порядке вычисляется выражение.', 'The lesson explains what Python does with `7 / 2` or `\'7\' + \'2\'`: values, their types and the order in which an expression is evaluated.'),
  introduces: ['csintro.value', 'csintro.type', 'csintro.expression', 'csintro.operator-precedence'],
  uses: ['csintro.program', 'csintro.print', 'csintro.error-message'],
  tier: 'core',
  minutes: 30,
  sources: both(S.pythonIntro, S.pythonBuiltins, S.primm),
  sections: [
    text('situation',
      'Пассажиров в трамвайном депо Брегенца-на-Лете считают турникеты. Стажёр депо Янек написал программу, которая складывает их показания, и программа почти работает: иногда она печатает на одного пассажира меньше, чем прошло, а иногда зависает и не печатает ничего. Глазами Янек причину не нашёл, потому что ошибка проявляется только во время работы программы. Чтобы её найти, нужно видеть, что программа делает шаг за шагом и что она помнит в каждый момент.\n\nЭтот модуль строит такую модель, а начинается он с самого простого вопроса: с чем работает программа, когда выполняет строку.',
      'Passengers in the tram depot of Bregenz-on-Lethe are counted by turnstiles. Janek, a trainee at the depot, wrote a program that adds up their readings, and the program almost works: sometimes it prints one passenger fewer than went through, and sometimes it hangs and prints nothing. Janek could not find the cause by reading, because the mistake shows itself only while the program runs. To find it, you need to see what the program does step by step and what it remembers at every moment.\n\nThis module builds such a model, and it starts with the simplest question: what a program works with when it runs a line.',
      'hook', bi('Турникеты депо', 'The depot turnstiles')),
    text('predict-intro',
      'Начнём с того, что вы уже знаете из модуля 1: деление знаком `/` всегда даёт число с дробной частью. Ответьте, что напечатает строка ниже.',
      'Let us start with what you already know from module 1: division with `/` always gives a number with a fractional part. Say what the line below prints.',
      'look'),
    { id: 'predict', kind: 'quiz', step: 'try', title: bi('Прогноз', 'Prediction'), items: ['csintro.m05.p-div'] },
    text('values',
      'Python не переписывает строку на экран как есть, а вычисляет её. Запись `7 / 2` он заменяет одним числом 3.5, а запись `\'7\' + \'2\'` заменяет текстом 72. Такая запись из чисел, текста и знаков операций называется выражением: Python вычисляет выражение и заменяет его одним значением. Значение — это сами данные, с которыми работает программа: число, текст или ответ «истина» либо «ложь».\n\nУ каждого значения есть тип, и от типа зависит, что делают с ним знаки операций. Целые числа имеют тип `int`, дробные числа имеют тип `float`, текст в кавычках имеет тип `str`, а ответы `True` и `False` имеют тип `bool`. Знак `+` складывает два числа, но склеивает два текста, поэтому `\'7\' + \'2\'` даёт 72, а не 9. Знак `*` умножает два числа, а текст и целое число понимает как «повторить текст столько раз», поэтому `7 * \'2\'` печатает семь двоек подряд.\n\nДеление `/` всегда даёт `float`, даже когда числа делятся нацело: `6 / 2` равно `3.0`. Если нужна только целая часть частного, пишут двойную черту: `7 // 2` равно 3. Остаток от деления даёт знак `%`: `7 % 2` равно 1.\n\nЕсли знак операции не подходит к типам значений, Python не вычисляет выражение и останавливает программу с ошибкой `TypeError`, что значит «ошибка типа». Так бывает, например, когда текст пытаются сложить с числом: `\'7\' + 2`. Подробнее такие ошибки разобраны ниже в этом уроке.',
      'Python does not copy a line to the screen as it is; it evaluates it. It replaces `7 / 2` by the single number 3.5 and `\'7\' + \'2\'` by the text 72. Such a piece of code made of numbers, text and operation signs is called an expression: Python evaluates an expression and replaces it by one value. A value is the data itself that a program works with: a number, a piece of text or the answer “true” or “false”.\n\nEvery value has a type, and the type decides what the operation signs do with it. Whole numbers have the type `int`, fractional numbers the type `float`, text in quotes the type `str`, and the answers `True` and `False` the type `bool`. The sign `+` adds two numbers but joins two texts, so `\'7\' + \'2\'` gives 72, not 9. The sign `*` multiplies two numbers, and it reads a text and a whole number as “repeat the text that many times”, so `7 * \'2\'` prints seven twos in a row.\n\nDivision `/` always gives a `float`, even when the numbers divide evenly: `6 / 2` is `3.0`. When only the whole part of the quotient is needed, you write a double slash: `7 // 2` is 3. The remainder comes from the sign `%`: `7 % 2` is 1.\n\nIf an operation sign does not suit the types of the values, Python does not evaluate the expression and stops the program with a `TypeError`, an error of type. This happens, for example, when a text is added to a number: `\'7\' + 2`. Such errors are covered in more detail further down in this lesson.'),
    { id: 'predict-more', kind: 'quiz', step: 'try', title: bi('Примените правила', 'Apply the rules'), items: ['csintro.m05.p-floordiv', 'csintro.m05.p-concat', 'csintro.m05.p-repeat'] },
    code('run-five', five),
    code('types', types),
    text('precedence',
      'Когда в выражении несколько операций, Python выполняет их не слева направо, а по старшинству: умножение и деление он выполняет раньше сложения и вычитания, а то, что стоит в скобках, вычисляет раньше всего. Поэтому `2 + 3 * 4` равно 14, а `(2 + 3) * 4` равно 20. Такое правило называется приоритетом операций, и оно совпадает с правилом школьной арифметики. Когда сомневаетесь, ставьте скобки: лишние скобки результат не меняют, а читать выражение с ними проще.',
      'When an expression has several operations, Python does not carry them out from left to right but by rank: multiplication and division before addition and subtraction, and whatever is in brackets before everything else. So `2 + 3 * 4` is 14, while `(2 + 3) * 4` is 20. This rule is called operator precedence, and it is the same as in school arithmetic. When in doubt, add brackets: extra brackets do not change the result, and they make the expression easier to read.'),
    { id: 'predict-prec', kind: 'quiz', step: 'try', items: ['csintro.m05.p-prec'] },
    code('fix-prec', fixPrec, { step: 'practice' }),
    text('type-error',
      'Бывает, что типы не сочетаются. Запись `\'7\' + 2` пытается склеить текст с числом, и Python отказывается её вычислять: он не знает, что вы имели в виду, 9 или 72, и не берётся угадывать. Программа останавливается с ошибкой `TypeError`, то есть ошибкой типа, а объяснение под редактором переводит сообщение Python и показывает строку, где это случилось.\n\nЧтобы сложить числа, текст превращают в число записью `int()`: `int(\'7\') + 2` равно 9. В обратную сторону работает `str()`: `str(7) + \'2\'` даёт 72. Эти превращения понадобятся уже в следующем уроке, где числа будут приходить от человека в виде текста.',
      'Sometimes types do not go together. `\'7\' + 2` tries to join a text with a number, and Python refuses to evaluate it: it does not know whether you meant 9 or 72, and it does not guess. The program stops with a `TypeError`, an error of types, and the explanation under the editor translates Python’s message and shows the line where it happened.\n\nTo add numbers, text is turned into a number with `int()`: `int(\'7\') + 2` is 9. `str()` works the other way: `str(7) + \'2\'` gives 72. You will need these conversions in the very next lesson, where numbers come from a person as text.'),
    code('fix-type', fixType, { step: 'practice' }),
    quiz('exit', ['csintro.m05.type-div', 'csintro.m05.p-mix'], bi('Проверьте себя', 'Check yourself')),
  ],
};
