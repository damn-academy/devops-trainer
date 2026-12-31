// Lesson 20.2 «Как машина читает текст» (csintro.parsing): the tokenizer as
// the finite automaton of module 14, the grammar of arithmetic in three
// rules, the parse tree whose shape sets the order of operations, the model
// «Разборщик» with the break that forgets precedence, and two tasks: the
// tokenizer and the recursive parser.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { PARSE, TOKENS } from './tasks';
import { uses } from './uses';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m20.q2-prec', bi('Что напечатает программа?', 'What will the program print?'),
    'print(20 - 8 / 4 * 2)\n',
    {
      options: options(
        ['16.0', bi('Деление и умножение старше вычитания и собираются слева направо: 8 / 4 = 2.0, затем 2.0 × 2 = 4.0, и 20 − 4.0 = 16.0.', 'Division and multiplication come before subtraction and are collected from left to right: 8 / 4 = 2.0, then 2.0 × 2 = 4.0, and 20 − 4.0 = 16.0.')],
        ['19.0', bi('Так вышло бы, если бы умножение собиралось раньше деления: 8 / (4 × 2) = 1. Одинаковые по старшинству знаки идут слева направо.', 'That would happen if multiplication were collected before division: 8 / (4 × 2) = 1. Signs of equal priority go from left to right.')],
        ['6.0', bi('Так считает разборщик без старшинства, строго слева направо: (20 − 8) / 4 × 2.', 'That is how a parser without priorities computes, strictly from left to right: (20 − 8) / 4 × 2.')],
      ),
      concepts: ['csintro.grammar', 'csintro.parse-tree'],
    }),
  mcq('csintro.m20.q2-root', bi('Разборщик построил дерево выражения `6 - 2 - 1` с вычитанием `6 - 2` в корне и вычитанием `2 - 1` под ним справа. Что напечатает калькулятор с таким разборщиком и где ошибка?', 'A parser has built the tree of `6 - 2 - 1` with the subtraction `6 - 2` at the root and the subtraction `2 - 1` below it on the right. What will a calculator with such a parser print, and where is the mistake?'),
    options(
      [bi('5 вместо 3: разборщик собрал вычитания справа налево, а знаки одного старшинства нужно собирать слева направо', '5 instead of 3: the parser collected the subtractions from right to left, while signs of equal priority must be collected from left to right'), bi('Правое поддерево вычисляется первым: 2 − 1 = 1, затем 6 − 1 = 5. Верное дерево держит в корне правое вычитание, и 6 − 2 считается раньше.', 'The right subtree is computed first: 2 − 1 = 1, then 6 − 1 = 5. The correct tree holds the right subtraction at the root, and 6 − 2 is computed earlier.')],
      [bi('3, дерево верное', '3, the tree is correct'), bi('Нижний узел выполняется первым, поэтому сначала вычислится 2 − 1, и ответ будет 5.', 'The lower node runs first, so 2 − 1 is computed first, and the answer is 5.')],
      [bi('Ошибка в лексическом анализаторе', 'The mistake is in the tokenizer'), bi('Лексемы те же: 6, −, 2, −, 1. Ошибка в форме дерева, то есть в разборщике.', 'The tokens are the same: 6, −, 2, −, 1. The mistake is in the shape of the tree, that is, in the parser.')],
    ), { concepts: ['csintro.parse-tree'] }),
];

export const L2: Lesson = {
  id: 'csintro.parsing',
  block: 'csintro',
  title: bi('Как машина читает текст', 'How a machine reads text'),
  summary: bi(
    'Чтобы выполнить строку `2 + 3 * (4 - 1)`, программа сначала режет её на лексемы, а потом по грамматике строит дерево разбора, форма которого задаёт порядок действий. Вы посмотрите, как это делает модель «Разборщик», сломаете в ней старшинство знаков и напишете лексический анализатор и рекурсивный разборщик сами.',
    'To carry out the string `2 + 3 * (4 - 1)`, a program first cuts it into tokens and then builds a parse tree by a grammar, and the shape of the tree sets the order of operations. You will watch the model “The parser” do this, break the priority of signs in it and write the tokenizer and the recursive parser yourself.'),
  introduces: ['csintro.tokenizer', 'csintro.parse-tree', 'csintro.grammar'],
  uses: uses('programming-language', 'syntax', 'semantics', 'operator-precedence', 'finite-automaton', 'state', 'recursion', 'tree', 'list', 'tuple', 'string', 'function'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.dragon, R.pyExpr], en: [R.dragon, R.pyExpr] },
  sections: [
    text('hook',
      'Бухгалтерия рынка хочет калькулятор, в который можно ввести строку `2 + 3 * (4 - 1)` и получить 11. Python сам умеет вычислять такие строки, но нам нужно понять, как он это делает, потому что тот же механизм читает любую программу: прежде чем выполнить текст, его надо понять. Человек видит в строке числа и действия сразу, а программа получает только символы: `2`, пробел, `+`, пробел, `3` и так далее. Из этих символов предстоит восстановить смысл.',
      'The market’s accounts office wants a calculator into which one can type the string `2 + 3 * (4 - 1)` and get 11. Python can compute such strings itself, but we need to understand how it does so, because the same mechanism reads any program: before a text can be carried out, it has to be understood. A person sees the numbers and operations in the string at once, while a program gets only characters: `2`, a space, `+`, a space, `3` and so on. The meaning has to be rebuilt from these characters.',
      'hook'),
    text('tokenizer',
      'Первый шаг режет строку на осмысленные кусочки, **лексемы**: число `12` из двух цифр становится одной лексемой, каждый знак и каждая скобка становятся отдельной лексемой, а пробелы пропадают. Программа, которая это делает, называется **лексическим анализатором**. Устроена она как конечный автомат из модуля 14 с двумя состояниями: «между лексемами» и «внутри числа». Цифра в первом состоянии начинает число и переводит автомат во второе, а любой другой символ во втором состоянии заканчивает число, и автомат возвращается в первое.',
      'The first step cuts the string into meaningful pieces, **tokens**: the number `12` of two digits becomes one token, each sign and each bracket become a separate token, and the spaces disappear. The program that does this is called a **tokenizer**. It works like a finite automaton of module 14 with two states: “between tokens” and “inside a number”. A digit in the first state begins a number and moves the automaton into the second, and any other character in the second state ends the number, and the automaton returns to the first.',
      'explain'),
    text('grammar',
      'Второй шаг собирает из лексем структуру. Правила, по которым она собирается, называются **грамматикой**. Для арифметики хватает трёх правил. Выражение — это одно или несколько слагаемых, соединённых знаками `+` и `-`. Слагаемое — это один или несколько множителей, соединённых знаками `*` и `/`. Множитель — это число или целое выражение в скобках. Умножение спрятано внутри слагаемого, поэтому оно выполняется раньше сложения, и никакого отдельного правила о старшинстве знаков не нужно: старшинство уже записано в грамматике.\n\nРезультат второго шага — **дерево разбора**. В его листьях стоят числа, а в узлах знаки, и каждый узел действует на значения своих детей. Чем ниже узел, тем раньше выполняется его действие, поэтому скобки в дереве больше не нужны: их работу делает форма дерева. Модель ниже показывает оба шага и вычисление готового дерева.',
      'The second step builds a structure from the tokens. The rules by which it is built are called a **grammar**. Three rules are enough for arithmetic. An expression is one or more terms joined by the signs `+` and `-`. A term is one or more factors joined by the signs `*` and `/`. A factor is a number or a whole expression in brackets. Multiplication is hidden inside a term, so it is carried out before addition, and no separate rule about the priority of signs is needed: the priority is already written into the grammar.\n\nThe result of the second step is a **parse tree**. Numbers stand in its leaves and signs in its nodes, and each node acts on the values of its children. The lower a node, the earlier its operation runs, so the tree no longer needs brackets: the shape of the tree does their work. The model below shows both steps and the computation of the finished tree.',
      'explain'),
    { id: 'parser', kind: 'explainer', step: 'look', explainer: 'csintro.parser' },
    text('model-meaning',
      'В выражении `2 + 3 * (4 - 1)` вычитание оказалось ниже всех, потому что стоит в скобках, умножение выше него, а сложение в корне. Когда вы сломали грамматику, лексемы остались теми же, а дерево изменило форму: разборщик собрал знаки строго слева направо, и `7 + 6 * 2 - 1` дало 25 вместо 18. Ошибка в разборщике незаметна на выражениях вроде `8 - 3 - 2`, где все знаки одного старшинства, поэтому проверять калькулятор нужно на выражениях, где старшинство знаков важно.',
      'In the expression `2 + 3 * (4 - 1)` the subtraction ended up lowest, because it stands in brackets, the multiplication above it, and the addition at the root. When you broke the grammar, the tokens stayed the same while the tree changed its shape: the parser collected the signs strictly from left to right, and `7 + 6 * 2 - 1` gave 25 instead of 18. A mistake in the parser is invisible on expressions like `8 - 3 - 2`, where all signs have equal priority, so a calculator has to be checked on expressions where the priority of signs matters.',
      'explain'),
    text('tokens-intro',
      'Напишите лексический анализатор. Переменная `number` хранит цифры начатого числа и одновременно служит состоянием автомата: если она не пуста, автомат находится внутри числа.',
      'Write the tokenizer. The variable `number` keeps the digits of a number already begun and at the same time serves as the state of the automaton: if it is not empty, the automaton is inside a number.',
      'practice'),
    code('tokens', TOKENS, { step: 'practice' }),
    text('parse-intro',
      'Теперь разборщик. Каждое правило грамматики становится функцией: `expr` читает слагаемые, `term` читает множители, `factor` читает число или выражение в скобках. Функции вызывают друг друга, а `factor` вызывает `expr` для скобок, поэтому такой разборщик называют рекурсивным спуском. Функции `expr` и `factor` уже готовы, а `term` устроен так же, как `expr`, только со знаками `*` и `/` и с множителями вместо слагаемых.',
      'Now the parser. Each grammar rule becomes a function: `expr` reads terms, `term` reads factors, and `factor` reads a number or an expression in brackets. The functions call each other, and `factor` calls `expr` for brackets, so such a parser is called recursive descent. The functions `expr` and `factor` are ready, and `term` works like `expr`, only with the signs `*` and `/` and with factors instead of terms.',
      'practice'),
    code('parse', PARSE, { step: 'practice' }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
