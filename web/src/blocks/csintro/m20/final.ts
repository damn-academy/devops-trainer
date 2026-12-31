// The final lesson of module 20 (csintro.m20.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is
// the tree interpreter, solved in an editor).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { R } from './refs';
import { PLACE_EVAL } from './tasks';
import { uses } from './uses';

export const TOKENS_BUG: BugfindItem = {
  id: 'csintro.m20.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Лексический анализатор для `"12+3"` возвращает `[\'12\', \'+\']`: последнее число пропадает. В какой строке ошибка?', 'The tokenizer returns `[\'12\', \'+\']` for `"12+3"`: the last number disappears. Which line has the bug?'),
  code: "def tokens(text):\n    out = []\n    number = ''\n    for ch in text:\n        if ch.isdigit():\n            number += ch\n            continue\n        if number:\n            out.append(number)\n            number = ''\n        if ch in '+-*/()':\n            out.append(ch)\n    return out\n",
  bug: [13],
  why: {
    13: bi('Число заканчивается, только когда автомат видит следующий символ, а после последнего числа символов нет. Перед `return` нужно выдать число, если `number` не пуст.', 'A number ends only when the automaton sees the next character, and after the last number there are no characters. Before `return` the number has to be given out if `number` is not empty.'),
    8: bi('Эта строка верна: не цифра в состоянии «внутри числа» заканчивает число.', 'This line is correct: a non-digit in the state “inside a number” ends the number.'),
    11: bi('Эта строка верна: знаки и скобки становятся отдельными лексемами.', 'This line is correct: signs and brackets become separate tokens.'),
  },
  concepts: ['csintro.tokenizer'],
};

export const FINAL_QUIZ: QuizItem[] = [
  TOKENS_BUG,
  predict('csintro.m20.qf-tree', bi('Что напечатает программа? Функция `evaluate` — интерпретатор дерева из урока 20.3.', 'What will the program print? The function `evaluate` is the tree interpreter of lesson 20.3.'),
    "def evaluate(tree):\n    if isinstance(tree, int):\n        return tree\n    op, left, right = tree\n    a = evaluate(left)\n    b = evaluate(right)\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    return a / b\n\n\nprint(evaluate(('-', 10, ('-', 6, ('*', 2, 2)))))\n",
    {
      options: options(
        ['8', bi('Нижний узел выполняется первым: 2 × 2 = 4, затем 6 − 4 = 2 и 10 − 2 = 8. Это дерево записи `10 - (6 - 2 * 2)`.', 'The lowest node runs first: 2 × 2 = 4, then 6 − 4 = 2 and 10 − 2 = 8. This is the tree of `10 - (6 - 2 * 2)`.')],
        ['0', bi('Так получилось бы для `10 - 6 - 2 * 2`, где вычитания идут слева направо. В этом дереве вычитание 6 стоит ниже.', 'That would be for `10 - 6 - 2 * 2`, where the subtractions go from left to right. In this tree the subtraction of 6 stands lower.')],
        ['-12', bi('Так вышло бы, если бы интерпретатор вычитал левое значение из правого: 4 − 6 = −2, затем −2 − 10 = −12. Левый ребёнок узла — уменьшаемое.', 'That would happen if the interpreter subtracted the left value from the right one: 4 − 6 = −2, then −2 − 10 = −12. The left child of the node is the number subtracted from.')],
      ),
      concepts: ['csintro.interpreter', 'csintro.parse-tree'],
    }),
  {
    id: 'csintro.m20.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте этап перевода программы с тем, что он выдаёт.', 'Match each stage of translating a program with what it produces.'),
    pairs: [
      { id: 'a', left: bi('Лексический анализатор', 'The tokenizer'), right: bi('список лексем', 'a list of tokens'), why: bi('Он режет строку на числа, знаки и скобки и выбрасывает пробелы.', 'It cuts the string into numbers, signs and brackets and drops the spaces.') },
      { id: 'b', left: bi('Разборщик', 'The parser'), right: bi('дерево разбора', 'a parse tree'), why: bi('По грамматике он собирает из лексем дерево, форма которого задаёт порядок действий.', 'By the grammar it builds a tree from the tokens, and the tree’s shape sets the order of operations.') },
      { id: 'c', left: bi('Интерпретатор', 'The interpreter'), right: bi('значение выражения', 'the value of the expression'), why: bi('Он сам обходит дерево и вычисляет его.', 'It walks the tree itself and computes it.') },
      { id: 'd', left: bi('Компилятор', 'The compiler'), right: bi('программа на другом языке', 'a program in another language'), why: bi('Он записывает команды, которые выполнятся потом, например на игрушечном компьютере или в виртуальной машине CPython.', 'It writes instructions that run later, for example on the toy computer or in the CPython virtual machine.') },
    ],
    concepts: ['csintro.tokenizer', 'csintro.parse-tree', 'csintro.interpreter', 'csintro.compiler'],
  } as QuizItem,
  mcq('csintro.m20.qf-sem', bi('Программу деления долгов перенесли с C на Python, заменив `a / b` на `a // b`. На каких данных ответы разойдутся?', 'A program that divides debts was moved from C to Python, replacing `a / b` with `a // b`. On which data will the answers differ?'),
    options(
      [bi('Когда частное отрицательное и не целое: C округлит его к нулю, а Python вниз', 'When the quotient is negative and not whole: C rounds it towards zero, and Python rounds it down'), bi('Например, −7 / 2 в C равно −3, а −7 // 2 в Python равно −4. На положительных числах ответы совпадают.', 'For example, −7 / 2 in C is −3, while −7 // 2 in Python is −4. On positive numbers the answers agree.')],
      [bi('На любых данных', 'On any data'), bi('Для положительных чисел округление вниз и к нулю совпадают.', 'For positive numbers rounding down and rounding towards zero agree.')],
      [bi('Ни на каких: синтаксис одинаковый', 'On none: the syntax is the same'), bi('Синтаксис записи похож, а семантика деления в двух языках разная.', 'The notation looks alike, but the semantics of division in the two languages differs.')],
    ), { concepts: ['csintro.semantics'] }),
  mcq('csintro.m20.qf-style', bi('Функция `add_tax(prices)` проходит по списку и меняет в нём каждую цену. Коллега вызвал её дважды для одного списка, и налог начислился два раза. Как переписать функцию в функциональном стиле?', 'The function `add_tax(prices)` walks through a list and changes every price in it. A colleague called it twice on the same list, and the tax was added twice. How should the function be rewritten in the functional style?'),
    options(
      [bi('Возвращать новый список `[p * 1.2 for p in prices]`, не меняя исходный', 'Return a new list `[p * 1.2 for p in prices]` without changing the original'), bi('Функция без изменения состояния при повторном вызове с теми же данными даёт тот же ответ.', 'A function without changes of state gives the same answer when called again with the same data.')],
      [bi('Запоминать в глобальной переменной, что налог уже начислен', 'Remember in a global variable that the tax has already been added'), bi('Это ещё одно изменяемое состояние, то есть императивное решение.', 'That is one more changing state, that is, an imperative solution.')],
      [bi('Переписать цикл `for` на `while`', 'Rewrite the `for` loop as a `while` loop'), bi('Цикл другой, а список по-прежнему меняется на месте.', 'The loop is different, but the list is still changed in place.')],
    ), { concepts: ['csintro.paradigm'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m20.pl-q-tree', bi('В каком порядке выполнятся действия в дереве разбора выражения `2 * (3 + 4) - 5`?', 'In what order are the operations carried out in the parse tree of `2 * (3 + 4) - 5`?'),
    options(
      [bi('Сложение, умножение, вычитание', 'Addition, multiplication, subtraction'), bi('Скобки опускают сложение ниже всех, умножение стоит над ним, а вычитание в корне.', 'The brackets put the addition lowest, the multiplication stands above it, and the subtraction is at the root.')],
      [bi('Умножение, сложение, вычитание', 'Multiplication, addition, subtraction'), bi('Умножение не может выполниться раньше, чем вычислено его правое поддерево (3 + 4).', 'The multiplication cannot run before its right subtree (3 + 4) has been computed.')],
      [bi('Вычитание, сложение, умножение', 'Subtraction, addition, multiplication'), bi('Корень выполняется последним, а в корне стоит вычитание.', 'The root runs last, and the subtraction stands at the root.')],
    ), { concepts: ['csintro.parse-tree'] }),
  mcq('csintro.m20.pl-q-compile', bi('Чем компилятор отличается от интерпретатора?', 'How does a compiler differ from an interpreter?'),
    options(
      [bi('Компилятор переводит программу на другой язык, а интерпретатор сам выполняет её', 'A compiler translates a program into another language, while an interpreter carries it out itself'), bi('Перевод компилятора потом выполняет машина без исходного текста.', 'The compiler’s translation is later carried out by a machine without the source text.')],
      [bi('Компилятор работает только с C', 'A compiler works only with C'), bi('Компиляторы есть для многих языков; CPython компилирует программы на Python в байт-код.', 'There are compilers for many languages; CPython compiles Python programs into bytecode.')],
      [bi('Интерпретатор быстрее всегда', 'An interpreter is always faster'), bi('Обычно наоборот: скомпилированная программа не тратит время на обход дерева при каждом запуске.', 'Usually the reverse: a compiled program does not spend time walking a tree on every run.')],
    ), { concepts: ['csintro.compiler', 'csintro.interpreter'] }),
];

export const M20_PLACEMENT: PlacementTask[] = [
  placeCode(PLACE_EVAL, { id: 'csintro.m20.pl-evaluate', level: 'intermediate', key: true, concepts: ['csintro.interpreter', 'csintro.parse-tree'] }),
  { id: 'csintro.m20.pl-tree', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.parse-tree'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m20.pl-compile', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.compiler'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m20.final',
  block: 'csintro',
  title: bi('Итог модуля 20', 'Module 20 summary'),
  summary: bi('Квиз по всему модулю: найти ошибку в лексическом анализаторе, предсказать вычисление дерева, сопоставить этапы перевода с их результатом, найти данные, на которых расходится деление в C и Python, и переписать функцию без изменения состояния.', 'A quiz on the whole module: find the bug in a tokenizer, predict the computation of a tree, match the stages of translation with their results, find the data on which division in C and Python differs, and rewrite a function without changes of state.'),
  introduces: [],
  uses: uses('programming-language', 'syntax', 'semantics', 'tokenizer', 'parse-tree', 'grammar', 'interpreter', 'compiler', 'bytecode', 'paradigm'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.dragon], en: [R.dragon] },
  sections: [
    text('recap',
      'В этом модуле вы прошли путь программы от текста до выполнения. Лексический анализатор режет строку на лексемы, разборщик по грамматике строит из них дерево, и форма дерева задаёт порядок действий. Интерпретатор вычисляет дерево сам, а компилятор переводит его в команды машины, и CPython делает и то, и другое: компилирует программу в байт-код и выполняет его своей виртуальной машиной. Языки различаются синтаксисом, семантикой и стилем, в котором на них принято писать.',
      'In this module you followed a program from text to execution. The tokenizer cuts a string into tokens, the parser builds a tree from them by the grammar, and the shape of the tree sets the order of operations. An interpreter computes the tree itself, while a compiler translates it into machine instructions, and CPython does both: it compiles a program into bytecode and carries it out with its virtual machine. Languages differ in syntax, semantics and the style in which it is customary to write in them.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
