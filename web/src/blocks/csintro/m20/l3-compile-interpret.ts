// Lesson 20.3 «Компилятор и интерпретатор» (csintro.compile-interpret): two
// ways to carry out a parse tree. The interpreter walks the tree and computes
// it (task evaluate); the compiler walks the same tree and writes a program
// for the toy computer of module 17, which the machine widget then runs
// (task: the compiler of sums and differences, judged on the toy computer).
// CPython does both: it compiles to bytecode, shown by dis, and its virtual
// machine interprets the bytecode. History: Hopper's A-0, FLOW-MATIC and
// COBOL, FORTRAN in 1957, McCarthy's eval.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import type { MachineWidgetProps } from '../../../engine/machine/widget';
import { code, history, mcq, more, options, quiz, text } from '../shared';
import { compileSource } from './core';
import { R } from './refs';
import { COMPILE_SUM, DIS_PLAY, EVALUATE } from './tasks';
import { uses } from './uses';

export const COMPILED_DEMO = compileSource('50 - (20 - 5)');

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m20.q3-which', bi('Программа на игрушечном компьютере, полученная из выражения, работает и без разборщика и без дерева. Почему?', 'A program for the toy computer obtained from an expression works without the parser and without the tree. Why?'),
    options(
      [bi('Компилятор один раз обошёл дерево и записал готовые команды, а машине остаётся только выполнять их', 'The compiler walked the tree once and wrote ready instructions, and the machine only has to carry them out'), bi('Дерево нужно было при переводе, а результат перевода — самостоятельная программа на языке машины.', 'The tree was needed during the translation, and the result of the translation is a program of its own in the machine’s language.')],
      [bi('Игрушечный компьютер сам строит дерево', 'The toy computer builds the tree itself'), bi('У игрушечного компьютера есть только команды вроде LOAD, ADD и STORE, о деревьях он ничего не знает.', 'The toy computer has only instructions like LOAD, ADD and STORE, and it knows nothing about trees.')],
      [bi('Интерпретатор работает внутри игрушечного компьютера', 'An interpreter runs inside the toy computer'), bi('В памяти игрушечного компьютера лежит только скомпилированная программа и её данные.', 'The toy computer’s memory holds only the compiled program and its data.')],
    ), { concepts: ['csintro.compiler'] }),
  mcq('csintro.m20.q3-cpython', bi('Вы запускаете `python3 shop.py`. Что делает CPython с текстом программы?', 'You run `python3 shop.py`. What does CPython do with the program text?'),
    options(
      [bi('Компилирует его в байт-код, а затем выполняет байт-код своим интерпретатором', 'It compiles it into bytecode and then carries out the bytecode with its interpreter'), bi('Это и показывал модуль `dis`: команды вроде `BINARY_OP`, которые выполняет виртуальная машина CPython.', 'That is what the module `dis` showed: instructions like `BINARY_OP`, carried out by the CPython virtual machine.')],
      [bi('Переводит его в машинный код процессора и запускает', 'It translates it into the processor’s machine code and runs it'), bi('Так поступает компилятор C. CPython переводит программу в собственный байт-код, а не в команды процессора.', 'That is what a C compiler does. CPython translates the program into its own bytecode, not into processor instructions.')],
      [bi('Выполняет текст построчно, ничего не переводя', 'It carries out the text line by line without translating anything'), bi('Перед выполнением CPython разбирает и компилирует весь файл: поэтому ошибка синтаксиса в последней строке не даёт запустить и первую.', 'Before running, CPython parses and compiles the whole file: that is why a syntax error in the last line stops even the first line from running.')],
    ), { concepts: ['csintro.bytecode', 'csintro.interpreter'] }),
];

export const L3: Lesson = {
  id: 'csintro.compile-interpret',
  block: 'csintro',
  title: bi('Компилятор и интерпретатор', 'Compiler and interpreter'),
  summary: bi(
    'Готовое дерево разбора можно выполнить двумя способами. Интерпретатор обходит дерево и сразу вычисляет его, а компилятор обходит то же дерево и записывает программу на другом языке, например для игрушечного компьютера модуля 17. Вы напишете оба, запустите скомпилированную программу на машине и посмотрите на байт-код, в который CPython переводит программы на Python.',
    'A finished parse tree can be carried out in two ways. An interpreter walks the tree and computes it at once, while a compiler walks the same tree and writes a program in another language, for example for the toy computer of module 17. You will write both, run the compiled program on the machine and look at the bytecode into which CPython translates Python programs.'),
  introduces: ['csintro.interpreter', 'csintro.compiler', 'csintro.bytecode', 'csintro.virtual-machine-lang'],
  uses: uses('parse-tree', 'tokenizer', 'grammar', 'recursion', 'tuple', 'machine-code', 'assembly-language', 'instruction', 'register', 'fetch-decode-execute'),
  tier: 'core',
  minutes: 50,
  sources: { ru: [R.backus1978, R.mccarthy1960, R.pyGlossary, R.pyDis], en: [R.backus1978, R.mccarthy1960, R.pyGlossary, R.pyDis] },
  sections: [
    text('hook',
      'Дерево выражения `2 + 3 * (4 - 1)` готово, и в нём уже записано всё, что нужно сделать. Дальше есть два пути. Можно сразу пройти по дереву и вычислить его, а можно перевести его в команды машины, которые потом выполнятся без всякого дерева. Первый путь удобен, когда ответ нужен один раз, второй выгоден, когда одну и ту же программу запускают тысячи раз.',
      'The tree of the expression `2 + 3 * (4 - 1)` is ready, and everything that has to be done is already written in it. Two paths lead on from here. One can walk the tree at once and compute it, or one can translate it into machine instructions that will later run without any tree. The first path is handy when the answer is needed once, and the second pays off when the same program is run thousands of times.',
      'hook'),
    text('interpreter',
      '**Интерпретатор** выполняет программу сам, шаг за шагом, по её дереву. Для арифметики это одна рекурсивная функция: значение числа равно самому числу, а чтобы вычислить узел, нужно вычислить оба поддерева и применить к результатам знак узла. Порядок вызовов повторяет вычисление в модели «Разборщик»: значения поднимаются от листьев к корню.',
      'An **interpreter** carries out a program itself, step by step, by its tree. For arithmetic this is one recursive function: the value of a number is the number itself, and to compute a node, one computes both subtrees and applies the node’s sign to the results. The order of the calls repeats the computation in the model “The parser”: values climb from the leaves to the root.',
      'explain'),
    code('evaluate', EVALUATE, { step: 'practice' }),
    text('compiler',
      '**Компилятор** не вычисляет программу, а переводит её на другой язык, обычно на язык машины. У игрушечного компьютера модуля 17 один аккумулятор и команды `LOAD`, `ADD`, `SUB` и `STORE`, работающие с ячейками памяти. Чтобы перевести узел `a - b`, компилятор сначала записывает команды, которые вычисляют `a` в аккумуляторе, а затем команду `SUB` ячейки, где лежит `b`. Если правая часть сама сложное выражение, её значение придётся сначала вычислить и сохранить во временной ячейке, потому что аккумулятор один.\n\nНиже программа, которую компилятор этого модуля построил из выражения `50 - (20 - 5)`. Компилятор сначала вычисляет правую часть и сохраняет её в ячейке `t0`, затем загружает 50 и вычитает `t0`, а результат кладёт в ячейку `result`. Запустите машину по командам и следите за аккумулятором: дерева в памяти нет, есть только команды и числа.',
      'A **compiler** does not compute a program but translates it into another language, usually the machine’s language. The toy computer of module 17 has one accumulator and the instructions `LOAD`, `ADD`, `SUB` and `STORE`, which work with memory cells. To translate the node `a - b`, the compiler first writes the instructions that compute `a` in the accumulator and then the instruction `SUB` of the cell where `b` lies. If the right part is itself a complex expression, its value has to be computed first and saved in a temporary cell, because there is only one accumulator.\n\nBelow is the program that this module’s compiler built from the expression `50 - (20 - 5)`. The compiler first computes the right part and saves it in the cell `t0`, then loads 50 and subtracts `t0`, and puts the result into the cell `result`. Run the machine instruction by instruction and watch the accumulator: there is no tree in memory, only instructions and numbers.',
      'look'),
    { id: 'compiled', kind: 'widget', step: 'look', widget: 'machine', props: { id: 'csintro-m20-compiled', profile: 'toycpu', title: bi('Программа, скомпилированная из 50 − (20 − 5)', 'The program compiled from 50 − (20 − 5)'), program: COMPILED_DEMO, edit: 'none' } satisfies MachineWidgetProps },
    text('compile-intro',
      'Напишите компилятор сами, пока для выражений без скобок: в них правая часть каждого узла — число. Модуль `toycpu` в редакторе выполняет полученную программу на игрушечном компьютере, так что результат видно сразу.',
      'Write the compiler yourself, for now for expressions without brackets: in them the right part of every node is a number. The module `toycpu` in the editor runs the resulting program on the toy computer, so the result shows at once.',
      'practice'),
    code('compile-sum', COMPILE_SUM, { step: 'practice' }),
    text('bytecode',
      'Python совмещает оба подхода. CPython сначала компилирует программу, но не в команды процессора, а в **байт-код** — язык простых команд, придуманный для самого CPython. Затем интерпретатор CPython выполняет байт-код команда за командой. В справочнике Python сказано, что байт-код выполняется на виртуальной машине, то есть на программе, которая изображает процессор с такими командами. Модуль `dis` показывает байт-код любого выражения.',
      'Python combines both approaches. CPython first compiles a program, not into processor instructions but into **bytecode**, a language of simple instructions designed for CPython itself. Then the CPython interpreter carries out the bytecode instruction by instruction. The Python glossary says that bytecode runs on a virtual machine, that is, on a program that imitates a processor with such instructions. The module `dis` shows the bytecode of any expression.',
      'try'),
    code('dis', DIS_PLAY, { step: 'try' }),
    text('bytecode-meaning',
      'В выводе `dis` числа и переменные сначала кладутся на стек, а `BINARY_OP` снимает два верхних значения и кладёт результат. Для `price + count * 2` умножение стоит раньше сложения, а для `(price + count) * 2` порядок обратный: компилятор CPython обошёл дерево так же, как ваш компилятор, только писал команды стековой машины, а не игрушечного компьютера.',
      'In the output of `dis` numbers and variables are first pushed onto a stack, and `BINARY_OP` pops the two top values and pushes the result. For `price + count * 2` the multiplication comes before the addition, and for `(price + count) * 2` the order is reversed: CPython’s compiler walked the tree the same way as your compiler, only it wrote instructions of a stack machine, not of the toy computer.',
      'explain'),
    ...more(text('vm',
      'Программа, которая выполняет байт-код, называется **виртуальной машиной языка**. Её команды проще конструкций языка, но не зависят от процессора, поэтому один и тот же байт-код работает на любом компьютере, где есть виртуальная машина. Так устроены CPython и Java: байт-код Java выполняет виртуальная машина JVM, а самые частые места программы она во время работы ещё раз компилирует в команды процессора, чтобы они шли быстрее.',
      'A program that carries out bytecode is called a **language virtual machine**. Its instructions are simpler than the constructions of the language but do not depend on the processor, so the same bytecode runs on any computer that has the virtual machine. CPython and Java work this way: Java bytecode is carried out by the JVM virtual machine, and while running it compiles the busiest parts of the program once more into processor instructions, so that they run faster.',
      'explain')),
    ...history('history',
      bi('Откуда взялись компиляторы', 'Where compilers came from'),
      bi(
        'Грейс Хоппер написала компилятор A-0 для UNIVAC I в 1951–1952 годах, а её язык FLOW-MATIC позволял записывать программы английскими словами и повлиял на COBOL. FORTRAN фирмы IBM в 1957 году показал, что компилятор может давать программы почти такие же быстрые, как написанные вручную. В 1960 году Джон Маккарти описал Lisp и функцию, которая играет роль интерпретатора.',
        'Grace Hopper wrote the A-0 compiler for UNIVAC I in 1951–1952, and her language FLOW-MATIC let programs be written in English words and influenced COBOL. IBM’s FORTRAN showed in 1957 that a compiler can produce programs nearly as fast as hand-written ones. In 1960 John McCarthy described Lisp and a function that plays the role of an interpreter.'),
      bi(
        'Первые программы писали прямо в числах-командах. Грейс Хоппер из компании Remington Rand вспоминала, что с октября 1951 по май 1952 года написала для машины UNIVAC I компилятор A-0, который собирал программу из готовых подпрограмм по их номерам. Следующей была серия для деловых расчётов: язык FLOW-MATIC, руководство к которому вышло в 1958 году, позволял описывать задачу английскими словами. Когда группа из представителей нескольких производителей машин и министерства обороны США создавала язык COBOL, первая версия которого вышла в 1960 году, Хоппер была одним из двух консультантов этой группы, и COBOL многое взял из FLOW-MATIC.\n\nУчёные сомневались в другом: сможет ли машина писать программы так же хорошо, как человек. Команда Джона Бэкуса в IBM ответила на это компилятором FORTRAN для машины IBM 704. В начале апреля 1957 года его разослали всем владельцам IBM 704, и в статье того же года авторы описали задачу, на которую вручную ушло бы три дня, а заметного выигрыша в скорости это не дало бы.\n\nВ 1960 году Джон Маккарти опубликовал описание языка Lisp, где программы записаны теми же списками, что и данные. В статье есть универсальная функция `apply`, определённая через `eval`, и Маккарти писал, что практически она играет роль интерпретатора. Его сотрудник С. Р. Рассел заметил, что `eval` можно запрограммировать на настоящей машине, сделал это вручную, и у Lisp появился работающий интерпретатор.',
        'The first programs were written directly in number instructions. Grace Hopper of the Remington Rand company recalled that between October 1951 and May 1952 she wrote the A-0 compiler for the UNIVAC I machine, which assembled a program from ready subroutines by their numbers. Next came a series for business calculations: the language FLOW-MATIC, whose manual appeared in 1958, let a task be described in English words. When a team drawn from several computer manufacturers and the US Department of Defense created the language COBOL, whose first version appeared in 1960, Hopper was one of the team’s two advisers, and COBOL borrowed a great deal from FLOW-MATIC.\n\nScientists doubted something else: whether a machine could write programs as well as a person. John Backus’s team at IBM answered with the FORTRAN compiler for the IBM 704 machine. In early April 1957 it was sent to all IBM 704 installations, and in a paper of the same year the authors described a task that would have taken three days to code by hand without any noticeable gain in speed.\n\nIn 1960 John McCarthy published the description of the language Lisp, in which programs are written with the same lists as data. The paper has a universal function `apply`, defined through `eval`, and McCarthy wrote that in practice it plays the role of an interpreter. His co-worker S. R. Russell noticed that `eval` could be programmed on a real machine, coded it by hand, and Lisp had a working interpreter.')),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
