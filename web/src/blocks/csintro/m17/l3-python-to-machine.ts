// Lesson 17.3 «От Python к машине» (csintro.python-to-machine): how a line
// of Python reaches the processor. CPython is itself a program in machine
// code; it turns a function into a list of its own simple commands and
// runs them in a loop of its own, the same cycle as the processor's. The
// module `dis` shows those commands (the listing in the text was taken from
// Python 3.14.2 in Pyodide, the version the site runs); the learner compares
// them with the toy computer, predicts counts of commands and translates a
// small Python program into the toy computer's assembly by hand. The word
// for these commands and the machine that runs them belong to module 20.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { TRIPLE, machineTask } from './machine';
import { R } from './refs';
import { DIS_PLAY } from './tasks';

export const L3_QUIZ: QuizItem[] = [
  predict('csintro.m17.q3-binop', bi('Сколько команд `BINARY_OP` CPython выполнит для функции `f`? Программа считает их в выводе `dis`.', 'How many `BINARY_OP` commands will CPython run for the function `f`? The program counts them in the output of `dis`.'),
    'import dis\n\n\ndef f(a, b, c):\n    return a * b + c\n\n\nprint(sum(1 for i in dis.get_instructions(f) if i.opname == "BINARY_OP"))\n',
    { options: options(
      ['2', bi('Одно умножение и одно сложение: каждая операция с двумя числами — отдельная команда, как `ADD` у игрушечного компьютера.', 'One multiplication and one addition: each operation on two numbers is a separate command, like `ADD` in the toy computer.')],
      ['1', bi('Выражение `a * b + c` CPython не выполняет одной командой: сначала умножение, потом сложение.', 'CPython does not run the expression `a * b + c` as one command: first the multiplication, then the addition.')],
      ['3', bi('Чтение `a`, `b` и `c` — это команды загрузки, а не `BINARY_OP`.', 'Reading `a`, `b` and `c` is done by load commands, not by `BINARY_OP`.')],
    ), concepts: ['csintro.instruction'] }),
  predict('csintro.m17.q3-jump', bi('Сколько команд перехода назад, `JUMP_BACKWARD`, окажется в функции `count`?', 'How many backward jumps, `JUMP_BACKWARD`, will the function `count` contain?'),
    'import dis\n\n\ndef count(n):\n    s = 0\n    while n > 0:\n        s = s + n\n        n = n - 1\n    return s\n\n\nprint(sum(1 for i in dis.get_instructions(count) if i.opname == "JUMP_BACKWARD"))\n',
    { options: options(
      ['1', bi('В конце тела цикла стоит один переход назад к проверке условия, как `JMP loop` в программе суммы.', 'At the end of the loop body there is one jump back to the test of the condition, like `JMP loop` in the sum program.')],
      ['0', bi('Без перехода назад цикл выполнился бы один раз: повторение и делает команда перехода.', 'Without a backward jump the loop would run once: it is the jump that makes the repetition.')],
      ['2', bi('Две строки в теле цикла — это не два перехода: переход один, в конце тела.', 'Two lines in the loop body do not make two jumps: there is one jump, at the end of the body.')],
    ), concepts: ['csintro.instruction', 'csintro.fetch-decode-execute'] }),
  mcq('csintro.m17.q3-level', bi('Кто выполняет команду `BINARY_OP`, которую показал `dis`?', 'Who executes the command `BINARY_OP` that `dis` showed?'),
    options(
      [bi('Цикл внутри CPython, а его самого процессор выполняет как машинный код', 'A loop inside CPython, while the processor executes CPython itself as machine code'), bi('Это два уровня: команды CPython выполняет программа CPython, а её команды — процессор.', 'These are two levels: CPython’s commands are executed by the CPython program, and its instructions by the processor.')],
      [bi('Процессор напрямую, это одна из его машинных команд', 'The processor directly; it is one of its machine instructions'), bi('У процессора нет команды `BINARY_OP`: эти команды придумали авторы CPython, и они одинаковы на любом процессоре.', 'The processor has no instruction `BINARY_OP`: the authors of CPython invented these commands, and they are the same on any processor.')],
      [bi('Модуль `dis`', 'The module `dis`'), bi('`dis` только показывает команды, ничего не выполняя.', '`dis` only shows the commands without running anything.')],
    ), { concepts: ['csintro.machine-code', 'csintro.cpu'] }),
];

const DIS_COUNT = '  13           RESUME                   0\n\n  14           LOAD_SMALL_INT           0\n               STORE_FAST               1 (s)\n\n  15   L1:     LOAD_FAST_BORROW         0 (n)\n               LOAD_SMALL_INT           0\n               COMPARE_OP             148 (bool(>))\n               POP_JUMP_IF_FALSE       20 (to L2)\n               NOT_TAKEN\n\n  16           LOAD_FAST_BORROW_LOAD_FAST_BORROW 16 (s, n)\n               BINARY_OP                0 (+)\n               STORE_FAST               1 (s)\n\n  17           LOAD_FAST_BORROW         0 (n)\n               LOAD_SMALL_INT           1\n               BINARY_OP               10 (-)\n               STORE_FAST               0 (n)\n               JUMP_BACKWARD           26 (to L1)\n\n  18   L2:     LOAD_FAST_BORROW         1 (s)\n               RETURN_VALUE';

export const L3: Lesson = {
  id: 'csintro.python-to-machine',
  block: 'csintro',
  title: bi('От Python к машине', 'From Python to the machine'),
  summary: bi(
    'Процессор понимает только числа-команды, а вы пишете на Python. Урок показывает, через какие ступени строка `total = total + price` доходит до процессора, и как увидеть простые команды, на которые CPython раскладывает функцию. Вы сравните их с командами игрушечного компьютера и переведёте небольшую программу на Python в его команды вручную.',
    'The processor understands only number-instructions, while you write in Python. The lesson shows through which steps the line `total = total + price` reaches the processor and how to see the simple commands CPython breaks a function into. You will compare them with the instructions of the toy computer and translate a small Python program into its instructions by hand.'),
  introduces: [],
  uses: ['csintro.cpu', 'csintro.machine-code', 'csintro.instruction', 'csintro.fetch-decode-execute', 'csintro.assembly-language', 'csintro.register', 'csintro.stack', 'csintro.function', 'csintro.while-loop', 'csintro.interpreter-run'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyDis], en: [R.pyDis] },
  sections: [
    text('hook',
      'Программу суммы на игрушечном компьютере вы написали командами `LOAD`, `ADD` и `JZ`. В модуле 5 вы писали такой же цикл на Python, и он тоже выполнялся на процессоре, у которого есть только машинные команды. Посмотрим, как одно превращается в другое.',
      'You wrote the sum program on the toy computer with the instructions `LOAD`, `ADD` and `JZ`. In module 5 you wrote the same loop in Python, and it ran on a processor too, one that has only machine instructions. Let us see how one turns into the other.',
      'hook'),
    text('levels',
      'Ваши программы выполняет CPython — программа, написанная на языке C и заранее переведённая в машинный код процессора вашего компьютера. Получив функцию, CPython сначала раскладывает её на список собственных простых команд: загрузить переменную, сложить два числа, сохранить результат, перейти к другой команде. Потом цикл внутри CPython берёт эти команды по одной, узнаёт, что каждая значит, и выполняет её, то есть повторяет тот же цикл выборки и исполнения, что и процессор. Каждая такая команда CPython выполняется многими машинными командами процессора.\n\nПолучается два уровня. Сверху ваш текст на Python, посередине команды CPython, снизу машинный код процессора, который выполняет сам CPython. Это упрощённая картина: как CPython получает команды из текста и почему его называют интерпретатором, вы разберёте в модуле 20.',
      'Your programs are run by CPython, a program written in the C language and translated in advance into the machine code of your computer’s processor. Given a function, CPython first breaks it into a list of its own simple commands: load a variable, add two numbers, store the result, go to another command. Then a loop inside CPython takes these commands one by one, finds out what each means and executes it, that is, it repeats the same fetch–decode–execute cycle as the processor. Each such CPython command is carried out by many of the processor’s machine instructions.\n\nSo there are two levels. On top is your Python text, in the middle CPython’s commands, and at the bottom the processor’s machine code, which runs CPython itself. This is a simplified picture: how CPython gets the commands from the text, and why it is called an interpreter, you will study in module 20.',
      'explain'),
    text('dis-intro',
      'Команды CPython можно увидеть: модуль `dis` печатает их для любой функции. Запустите программу ниже и найдите сложение.',
      'CPython’s commands can be seen: the module `dis` prints them for any function. Run the program below and find the addition.',
      'try'),
    code('dis', DIS_PLAY),
    text('dis-read',
      'Вывод читается сверху вниз, по команде в строке, а число слева — номер строки исходного текста. Команда `LOAD_FAST_BORROW_LOAD_FAST_BORROW` кладёт на стек значения обеих переменных, `total` и `price`; это стек из модуля 11. `BINARY_OP 0 (+)` снимает со стека два числа и кладёт их сумму, `STORE_FAST` сохраняет результат в `total`, а `RETURN_VALUE` возвращает его из функции. У игрушечного компьютера то же самое делают `LOAD`, `ADD` и `STORE`, только числа он держит не на стеке, а в аккумуляторе.\n\nВот что CPython 3.14 делает из цикла суммы, который вы писали на ассемблере:\n\n```\n' + DIS_COUNT + '\n```\n\nУсловие `n > 0` проверяет `COMPARE_OP`, а `POP_JUMP_IF_FALSE` уходит за цикл, если условие ложно, как `JZ done`. В конце тела стоит `JUMP_BACKWARD` к метке `L1`, как `JMP loop`. Имена команд меняются от версии к версии Python, а устройство остаётся тем же.',
      'The output reads from top to bottom, one command per line, and the number on the left is the line of the source text. The command `LOAD_FAST_BORROW_LOAD_FAST_BORROW` puts the values of both variables, `total` and `price`, on the stack; this is the stack of module 11. `BINARY_OP 0 (+)` takes two numbers off the stack and puts their sum on it, `STORE_FAST` stores the result in `total`, and `RETURN_VALUE` returns it from the function. In the toy computer `LOAD`, `ADD` and `STORE` do the same, only it keeps numbers in the accumulator rather than on a stack.\n\nHere is what CPython 3.14 makes of the sum loop you wrote in assembly:\n\n```\n' + DIS_COUNT + '\n```\n\nThe condition `n > 0` is tested by `COMPARE_OP`, and `POP_JUMP_IF_FALSE` leaves the loop if the condition is false, like `JZ done`. At the end of the body stands `JUMP_BACKWARD` to the label `L1`, like `JMP loop`. The names of the commands change from one Python version to another, while the design stays the same.',
      'explain'),
    text('task-intro',
      'Теперь проделайте путь от Python к машине сами. Программа на Python читает число и печатает его утроенным. У игрушечного компьютера нет умножения, поэтому утроить число придётся сложением.',
      'Now walk the path from Python to the machine yourself. The Python program reads a number and prints it tripled. The toy computer has no multiplication, so the number has to be tripled by addition.',
      'practice'),
    machineTask('triple', TRIPLE, {
      title: bi('Задача: перевести программу на Python вручную', 'Task: translate a Python program by hand'),
      prompt: bi('Переведите программу `x = int(input())`, `print(x * 3)` в команды игрушечного компьютера. Проверка подаст на вход разные числа, в том числе отрицательные.', 'Translate the program `x = int(input())`, `print(x * 3)` into the toy computer’s instructions. The check gives it different numbers, negative ones too.'),
      input: [4],
    }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
