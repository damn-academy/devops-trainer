// Lesson 20.1 «Синтаксис и семантика» (csintro.syntax-semantics): one
// calculation written in Python, JavaScript, C and Lisp, what a programming
// language is, syntax as the rules of writing and semantics as the meaning,
// the division 7 / 2 that means 3.5 in Python and 3 in C, and the task of
// dividing as C does.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { CDIV, SEMANTICS_PLAY } from './tasks';
import { uses } from './uses';

export const L1_QUIZ: QuizItem[] = [
  predict('csintro.m20.q1-floor', bi('Что напечатает программа?', 'What will the program print?'),
    'print(9 / 4, 9 // 4, -9 // 4)\n',
    {
      options: options(
        ['2.25 2 -3', bi('Знак `/` в Python всегда даёт дробное частное, а `//` округляет вниз, поэтому −2,25 превращается в −3.', 'The sign `/` in Python always gives a fractional quotient, and `//` rounds down, so −2.25 becomes −3.')],
        ['2.25 2 -2', bi('Так округлила бы программа на C, к нулю. В Python `//` округляет вниз, к −3.', 'That is how a C program would round, towards zero. In Python `//` rounds down, to −3.')],
        ['2 2 -3', bi('В Python 3 знак `/` между целыми числами даёт дробное частное 2.25, а не 2.', 'In Python 3 the sign `/` between integers gives the fractional quotient 2.25, not 2.')],
      ),
      concepts: ['csintro.semantics'],
    }),
  mcq('csintro.m20.q1-kind', bi('Программа `print(10 / 0)` написана без единой ошибки в записи, но при запуске завершается с ошибкой `ZeroDivisionError`. Что это за ошибка?', 'The program `print(10 / 0)` is written without a single mistake in its notation, but when run it ends with the error `ZeroDivisionError`. What kind of error is this?'),
    options(
      [bi('Ошибка семантики: запись правильная, но её значение для этих чисел не определено', 'An error of semantics: the notation is correct, but its meaning is not defined for these numbers'), bi('Синтаксис Python строка соблюдает, а правило значения говорит, что делить на ноль нельзя.', 'The line keeps to Python’s syntax, and the rule of meaning says that division by zero is impossible.')],
      [bi('Ошибка синтаксиса', 'An error of syntax'), bi('При ошибке синтаксиса Python не запустил бы программу вовсе и сообщил бы `SyntaxError`.', 'With an error of syntax Python would not run the program at all and would report `SyntaxError`.')],
      [bi('Ошибка самого Python', 'An error of Python itself'), bi('Python поступает по описанию языка: деление на ноль в нём заканчивается этой ошибкой.', 'Python acts by the description of the language: division by zero ends with this error there.')],
    ), { concepts: ['csintro.syntax', 'csintro.semantics'] }),
];

export const L1: Lesson = {
  id: 'csintro.syntax-semantics',
  block: 'csintro',
  title: bi('Синтаксис и семантика', 'Syntax and semantics'),
  summary: bi(
    'Один и тот же расчёт по-разному записывается на Python, JavaScript, C и Lisp. Урок объясняет, что такое язык программирования, и разделяет в нём две стороны: синтаксис, то есть правила записи, и семантику, то есть смысл записанного. Вы увидите, что одинаковая запись `7 / 2` в Python и в C означает разные вещи, и напишете деление по правилам C.',
    'The same calculation is written differently in Python, JavaScript, C and Lisp. The lesson explains what a programming language is and separates two sides of it: syntax, that is, the rules of writing, and semantics, that is, the meaning of what is written. You will see that the same notation `7 / 2` means different things in Python and in C, and you will write division by the rules of C.'),
  introduces: ['csintro.programming-language', 'csintro.syntax', 'csintro.semantics'],
  uses: uses('program', 'function', 'expression', 'type', 'operator-precedence', 'error-message', 'machine-code', 'assembly-language', 'finite-automaton'),
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyExpr, R.sicp], en: [R.pyExpr, R.sicp] },
  sections: [
    text('hook',
      'Кассирша рынка в Брегенце-на-Лете продала три пакета муки по 120 и два кувшина масла по 310 и хочет знать выручку. На Python этот расчёт записывается строкой `print(3 * 120 + 2 * 310)`. Ниже тот же расчёт записан ещё на трёх языках, и все четыре программы печатают 980.\n\n```javascript\nconsole.log(3 * 120 + 2 * 310);\n```\n\n```c\n#include <stdio.h>\nint main(void) {\n    printf("%d\\n", 3 * 120 + 2 * 310);\n    return 0;\n}\n```\n\n```lisp\n(print (+ (* 3 120) (* 2 310)))\n```\n\nВ JavaScript нужна точка с запятой в конце, в C печать живёт внутри обязательной функции `main`, а в Lisp знак действия стоит перед числами, и каждое действие берётся в скобки. Выглядят программы по-разному, а делают одно и то же. Как машина понимает каждую из них?',
      'A cashier at the market of Bregenz-on-Lethe has sold three bags of flour at 120 and two jugs of oil at 310 and wants to know the takings. In Python this calculation is written as the line `print(3 * 120 + 2 * 310)`. Below the same calculation is written in three more languages, and all four programs print 980.\n\n```javascript\nconsole.log(3 * 120 + 2 * 310);\n```\n\n```c\n#include <stdio.h>\nint main(void) {\n    printf("%d\\n", 3 * 120 + 2 * 310);\n    return 0;\n}\n```\n\n```lisp\n(print (+ (* 3 120) (* 2 310)))\n```\n\nJavaScript needs a semicolon at the end, in C printing lives inside the compulsory function `main`, and in Lisp the sign of an operation stands before the numbers, and every operation is put in brackets. The programs look different, yet they do the same thing. How does the machine understand each of them?',
      'hook'),
    text('language',
      'В модуле 17 процессор выполнял только числа-команды, а язык ассемблера давал им короткие имена. Писать так большие программы долго, и ошибиться легко. Поэтому люди придумали **язык программирования** — искусственный язык со строгими правилами, на котором программу пишет человек, а выполнить её может машина, после того как другая программа переведёт текст в команды процессора. Python, JavaScript, C и Lisp — четыре таких языка, и у каждого языка две стороны.\n\n**Синтаксис** — правила записи: какие символы допустимы, в каком порядке они идут, где нужны скобки, двоеточия и отступы. Запись `print(3 * 120 +)` нарушает синтаксис Python, потому что после знака `+` должно стоять число или выражение, и Python откажется запускать такую программу, сообщив `SyntaxError`. Синтаксис похож на правописание: он говорит, правильно ли написано, но не говорит, что написанное значит.\n\n**Семантика** — значение записи: что происходит, когда правильно записанная конструкция выполняется. Семантика `3 * 120 + 2 * 310` во всех четырёх языках одна: сначала два умножения, потом сложение. Но так бывает не всегда.',
      'In module 17 the processor carried out only number instructions, and assembly language gave them short names. Writing big programs that way is slow, and mistakes are easy. So people invented the **programming language**: an artificial language with strict rules in which a person writes a program and which a machine can carry out once another program has translated the text into processor instructions. Python, JavaScript, C and Lisp are four such languages, and every language has two sides.\n\n**Syntax** is the rules of writing: which characters are allowed, in what order they come, where brackets, colons and indents are needed. The notation `print(3 * 120 +)` breaks Python’s syntax, because after the sign `+` there must be a number or an expression, and Python refuses to run such a program, reporting `SyntaxError`. Syntax is like spelling: it says whether something is written correctly, but not what the writing means.\n\n**Semantics** is the meaning of the notation: what happens when a correctly written construction is carried out. The semantics of `3 * 120 + 2 * 310` is the same in all four languages: first two multiplications, then the addition. But that is not always so.',
      'explain'),
    text('division',
      'Кассирша делит 7 одинаковых пирогов на двоих. На Python `print(7 / 2)` печатает 3.5, а программа на C `printf("%d\\n", 7 / 2);` печатает 3. Запись одинаковая, синтаксис обоих языков соблюдён, а значения разные: в C деление двух целых чисел даёт целое и отбрасывает дробную часть, а в Python знак `/` всегда даёт дробное частное. Для целого деления в Python есть отдельный знак `//`, и его семантика тоже отличается от C на отрицательных числах: Python округляет частное вниз, поэтому `-7 // 2` равно −4, а C округляет к нулю и даёт −3. Запустите программу и сравните.',
      'The cashier divides 7 identical pies between two people. In Python `print(7 / 2)` prints 3.5, while the C program `printf("%d\\n", 7 / 2);` prints 3. The notation is the same, the syntax of both languages is kept, and the meanings differ: in C the division of two integers gives an integer and drops the fractional part, while in Python the sign `/` always gives a fractional quotient. For integer division Python has a separate sign `//`, and its semantics differs from C on negative numbers too: Python rounds the quotient down, so `-7 // 2` is −4, while C rounds towards zero and gives −3. Run the program and compare.',
      'try'),
    code('semantics', SEMANTICS_PLAY, { step: 'try' }),
    text('porting',
      'Такие различия ломают программы, которые переносят с одного языка на другой. Бухгалтерия рынка переписывает на Python старую программу на C, которая делит долги поровну между торговцами. Если перенести `/` как `//`, на отрицательных суммах ответы разойдутся на единицу. Напишите деление по правилу C, чтобы перенесённая программа считала так же, как старая.',
      'Such differences break programs that are moved from one language to another. The market’s accounts office is rewriting in Python an old C program that divides debts evenly between traders. If `/` is carried over as `//`, the answers will differ by one on negative sums. Write division by the C rule, so that the moved program computes the same way as the old one.',
      'practice'),
    code('cdiv', CDIV, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
