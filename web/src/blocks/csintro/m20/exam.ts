// The exam of module 20 (csintro.exam.m20): a translator function written
// with hidden tests — reverse Polish notation or a stack machine (critical,
// 30), predicting the value of an expression where precedence and the order
// of equal signs matter (critical, 20), reading a program for the toy
// computer (20), the semantics of division and of translation (20) and
// Python's own parser from the documentation (beyond, 10), plus an "explain"
// question on the broken grammar. Every task has alternatives, so a retake
// draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { EXAM_AST, EXAM_AST_B, EXAM_POSTFIX, EXAM_STACK, EXAM_TASKS } from './tasks';

const PROG_A = 'LOAD c9\nSUB c4\nSTORE t0\nLOAD c20\nSUB t0\nSTORE result\nHALT\n';
const PROG_B = 'LOAD c7\nADD c8\nSUB c5\nSTORE result\nHALT\n';

export const EXAM_QUIZ: QuizItem[] = [
  predict('csintro.exam.m20.e-prec-a', bi('Что напечатает программа?', 'What will the program print?'),
    'print(2 + 3 * 4 - 6 / 3)\n',
    {
      options: options(
        ['12.0', bi('Умножение и деление старше: 3 × 4 = 12 и 6 / 3 = 2.0, затем слева направо 2 + 12 − 2.0 = 12.0.', 'Multiplication and division come first: 3 × 4 = 12 and 6 / 3 = 2.0, then from left to right 2 + 12 − 2.0 = 12.0.')],
        ['18.0', bi('Так было бы, если бы сложение 2 + 3 выполнилось раньше умножения.', 'That would be if the addition 2 + 3 ran before the multiplication.')],
        ['12', bi('Знак `/` в Python всегда даёт дробное число, поэтому и весь результат дробный: 12.0.', 'The sign `/` in Python always gives a fractional number, so the whole result is fractional too: 12.0.')],
      ),
      concepts: ['csintro.grammar', 'csintro.parse-tree'],
    }),
  predict('csintro.exam.m20.e-prec-b', bi('Что напечатает программа?', 'What will the program print?'),
    'print(100 - 40 - 20 + 5)\n',
    {
      options: options(
        ['45', bi('Знаки одного старшинства собираются слева направо: 100 − 40 = 60, 60 − 20 = 40, 40 + 5 = 45.', 'Signs of equal priority are collected from left to right: 100 − 40 = 60, 60 − 20 = 40, 40 + 5 = 45.')],
        ['85', bi('Так считал бы разборщик, который собирает знаки справа налево: 100 − (40 − (20 + 5)).', 'That is how a parser collecting signs from right to left would compute: 100 − (40 − (20 + 5)).')],
        ['35', bi('Сложение не старше вычитания: 20 + 5 не выполняется первым.', 'Addition does not come before subtraction: 20 + 5 does not run first.')],
      ),
      concepts: ['csintro.grammar', 'csintro.parse-tree'],
    }),
  mcq('csintro.exam.m20.e-asm-a', bi(`Компилятор урока 20.3 выдал для игрушечного компьютера программу, где ячейка \`cN\` хранит число N:\n\n\`\`\`\n${PROG_A}\`\`\`\n\nИз какого выражения она получена?`, `The compiler of lesson 20.3 produced this program for the toy computer, where the cell \`cN\` holds the number N:\n\n\`\`\`\n${PROG_A}\`\`\`\n\nFrom which expression was it obtained?`),
    options(
      [bi('`20 - (9 - 4)`', '`20 - (9 - 4)`'), bi('Сначала вычисляется правая часть 9 − 4 и сохраняется в `t0`, затем из 20 вычитается `t0`; в `result` попадёт 15.', 'First the right part 9 − 4 is computed and saved in `t0`, then `t0` is subtracted from 20; `result` gets 15.')],
      [bi('`9 - 4 - 20`', '`9 - 4 - 20`'), bi('Для этого выражения правая часть — число 20, и временная ячейка не понадобилась бы: LOAD c9, SUB c4, SUB c20.', 'For this expression the right part is the number 20, and no temporary cell would be needed: LOAD c9, SUB c4, SUB c20.')],
      [bi('`20 - 9 - 4`', '`20 - 9 - 4`'), bi('Тогда программа начиналась бы с LOAD c20 и обошлась бы без временной ячейки.', 'Then the program would begin with LOAD c20 and would need no temporary cell.')],
    ), { concepts: ['csintro.compiler'] }),
  mcq('csintro.exam.m20.e-asm-b', bi(`Какое число окажется в ячейке \`result\` после этой программы игрушечного компьютера, если ячейка \`cN\` хранит число N?\n\n\`\`\`\n${PROG_B}\`\`\``, `Which number ends up in the cell \`result\` after this toy computer program, if the cell \`cN\` holds the number N?\n\n\`\`\`\n${PROG_B}\`\`\``),
    options(
      [bi('10', '10'), bi('Аккумулятор получает 7, затем 7 + 8 = 15, затем 15 − 5 = 10, и STORE кладёт 10 в `result`.', 'The accumulator gets 7, then 7 + 8 = 15, then 15 − 5 = 10, and STORE puts 10 into `result`.')],
      [bi('4', '4'), bi('Так было бы для 7 − (8 − 5); команды же выполняются по порядку и работают с одним аккумулятором.', 'That would be for 7 − (8 − 5); the instructions run in order and work with one accumulator.')],
      [bi('20', '20'), bi('Вычитание SUB c5 отнимает 5, а не прибавляет его.', 'The subtraction SUB c5 takes 5 away rather than adding it.')],
    ), { concepts: ['csintro.compiler'] }),
  mcq('csintro.exam.m20.e-sem-a', bi('В файле из 40 строк ошибка синтаксиса в последней строке. Python сообщает `SyntaxError` и не печатает ничего, хотя первые 39 строк верны и содержат `print`. Почему не выполнились и они?', 'A file of 40 lines has a syntax error in its last line. Python reports `SyntaxError` and prints nothing, although the first 39 lines are correct and contain `print`. Why did they not run either?'),
    options(
      [bi('CPython сначала разбирает и компилирует весь файл в байт-код и только потом выполняет его, а разбор остановился на ошибке', 'CPython first parses and compiles the whole file into bytecode and only then runs it, and the parse stopped at the error'), bi('Выполнять нечего, пока не готов байт-код всего файла.', 'There is nothing to run until the bytecode of the whole file is ready.')],
      [bi('Python выполняет файл с конца', 'Python runs the file from the end'), bi('Выполнение идёт сверху вниз, но начинается только после компиляции.', 'Execution goes from the top down, but it begins only after compilation.')],
      [bi('Ошибка синтаксиса стирает вывод', 'A syntax error erases the output'), bi('Вывода не было: ни одна строка не начала выполняться.', 'There was no output: not a single line started running.')],
    ), { concepts: ['csintro.compiler', 'csintro.bytecode', 'csintro.syntax'] }),
  predict('csintro.exam.m20.e-sem-b', bi('Что напечатает программа? Функция `int` отбрасывает дробную часть числа.', 'What will the program print? The function `int` drops the fractional part of a number.'),
    'print(-7 // 2, int(-7 / 2))\n',
    {
      options: options(
        ['-4 -3', bi('`//` округляет вниз, к −4, а `int` отбрасывает дробную часть −3.5 и даёт −3, как деление целых в C.', '`//` rounds down, to −4, while `int` drops the fractional part of −3.5 and gives −3, like integer division in C.')],
        ['-3 -3', bi('В Python `//` округляет вниз, а не к нулю.', 'In Python `//` rounds down, not towards zero.')],
        ['-4 -4', bi('`int` не округляет вниз, а отбрасывает дробную часть, то есть идёт к нулю.', '`int` does not round down but drops the fractional part, that is, goes towards zero.')],
      ),
      concepts: ['csintro.semantics'],
    }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M20: Exam = {
  id: 'csintro.exam.m20',
  block: 'csintro',
  title: bi('Экзамен модуля 20', 'Module 20 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать часть транслятора, которая обходит дерево разбора, предсказать значение выражения по старшинству знаков, прочитать программу, которую компилятор написал для игрушечного компьютера, и объяснить, чем различается смысл одинаковых записей. Код пишется в редакторах выше, а одно задание потребует прочитать справку Python, которой в уроках не было.',
    'The exam checks whether you can write a part of a translator that walks a parse tree, predict the value of an expression by the priority of signs, read a program the compiler wrote for the toy computer, and explain how the meanings of identical notations differ. Code is written in the editors above, and one task will require reading Python documentation that the lessons did not cover.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_POSTFIX, { weight: 30, critical: true, pool: 'walk', prompt: EXAM_POSTFIX.prompt, concepts: ['csintro.parse-tree', 'csintro.compiler'] }),
    examTask(EXAM_STACK, { weight: 30, critical: true, pool: 'walk', prompt: EXAM_STACK.prompt, concepts: ['csintro.interpreter', 'csintro.bytecode'] }),
    quizTask('csintro.exam.m20.e-prec-a', 'prec', 20, true),
    quizTask('csintro.exam.m20.e-prec-b', 'prec', 20, true),
    quizTask('csintro.exam.m20.e-asm-a', 'asm', 20),
    quizTask('csintro.exam.m20.e-asm-b', 'asm', 20),
    quizTask('csintro.exam.m20.e-sem-a', 'sem', 20),
    quizTask('csintro.exam.m20.e-sem-b', 'sem', 20),
    examTask(EXAM_AST, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_AST.prompt, solutionTokens: ['ast.parse', 'body', 'op'] }),
    examTask(EXAM_AST_B, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_AST_B.prompt, solutionTokens: ['ast.parse', 'body', 'left', 'right'] }),
  ],
  explain: [
    {
      id: 'csintro.m20.x-grammar',
      prompt: bi('Калькулятор считает `7 + 6 * 2 - 1` и выдаёт 25, а Python печатает 18. На `8 - 3 - 2` оба дают 3. Объясните, где ошибка, почему второе выражение её не показывает и как исправить калькулятор.', 'A calculator computes `7 + 6 * 2 - 1` and gives 25, while Python prints 18. On `8 - 3 - 2` both give 3. Explain where the bug is, why the second expression does not show it and how to fix the calculator.'),
      keyPoints: [
        bi('Лексемы у обоих одинаковые; ошибка в разборщике, который не различает старшинство знаков и собирает дерево строго слева направо: ((7 + 6) × 2) − 1 = 25.', 'The tokens are the same for both; the bug is in the parser, which does not tell the priority of signs apart and builds the tree strictly from left to right: ((7 + 6) × 2) − 1 = 25.'),
        bi('В `8 - 3 - 2` все знаки одного старшинства, и слева направо — верный порядок, поэтому такое выражение ошибку не обнаруживает.', 'In `8 - 3 - 2` all signs have equal priority, and left to right is the correct order, so such an expression does not reveal the bug.'),
        bi('Исправление — грамматика из трёх правил: выражение из слагаемых через + и −, слагаемое из множителей через × и ÷, множитель — число или выражение в скобках; тогда умножение окажется ниже сложения в дереве.', 'The fix is the grammar of three rules: an expression of terms joined by + and −, a term of factors joined by × and ÷, a factor being a number or an expression in brackets; then multiplication ends up below addition in the tree.'),
        bi('Проверять калькулятор нужно сравнением с эталоном, например с `eval`, на выражениях, где порядок действий важен.', 'A calculator has to be checked by comparison with a reference, such as `eval`, on expressions where the order of operations matters.'),
      ],
    },
  ],
};
