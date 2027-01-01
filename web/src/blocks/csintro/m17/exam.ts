// The exam of module 17 (csintro.exam.m17): a program on the toy computer
// for a new task (critical, 35; pool: the larger of two numbers, a product
// by repeated addition, the distance between two numbers), the registers
// after k instructions of the sum program (20, computed by the engine in
// tests/csintro-m17-machine.test.ts), the commands CPython runs for a
// function (15, predicted and checked on real Python), the time of an order
// in the warehouse (20, Python) and the sum of numbers through the indirect
// load LOADP from the engine's help (beyond, 10), plus an "explain"
// question on the stored program. The blocks live in the widget
// csintro.exam-sys (exam-widget.ts).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTask, mcq, options, predict } from '../shared';
import { codeEditor, sysTab, type SysEditor } from './exam-widget';
import { EX_ABS, EX_ARRAY, EX_MAX, EX_MUL, machineExamTask, machineProps, type MachineSet } from './machine';
import { ORDER_TIME } from './tasks';

interface Asm {
  set: MachineSet;
  title: ReturnType<typeof bi>;
  prompt: ReturnType<typeof bi>;
  input: number[];
}

const MAX: Asm = {
  set: EX_MAX,
  title: bi('Большее из двух чисел', 'The larger of two numbers'),
  prompt: bi('Напишите программу для игрушечного компьютера, которая читает два числа командой `IN` и выводит большее из них. Если числа равны, выведите любое из них. Проверка подаст разные пары чисел от 0 до 60.', 'Write a program for the toy computer that reads two numbers with `IN` and outputs the larger one. If the numbers are equal, output either. The check gives it different pairs of numbers from 0 to 60.'),
  input: [7, 30],
};
const MUL: Asm = {
  set: EX_MUL,
  title: bi('Произведение сложением', 'A product by addition'),
  prompt: bi('Напишите программу для игрушечного компьютера, которая читает два числа a и b от 0 до 11 и выводит их произведение. Умножения у машины нет: прибавьте a к нулю b раз. Не забудьте, что b может быть нулём.', 'Write a program for the toy computer that reads two numbers a and b from 0 to 11 and outputs their product. The machine has no multiplication: add a to zero b times. Remember that b may be zero.'),
  input: [6, 7],
};
const ABS: Asm = {
  set: EX_ABS,
  title: bi('Расстояние между числами', 'The distance between numbers'),
  prompt: bi('Напишите программу для игрушечного компьютера, которая читает два числа a и b от 0 до 60 и выводит расстояние между ними, то есть |a − b|: для 10 и 4 это 6, для 4 и 10 тоже 6.', 'Write a program for the toy computer that reads two numbers a and b from 0 to 60 and outputs the distance between them, that is, |a − b|: for 10 and 4 it is 6, and for 4 and 10 it is 6 too.'),
  input: [10, 4],
};
const ARRAY: Asm = {
  set: EX_ARRAY,
  title: bi('Сумма чисел по адресам', 'A sum of numbers by addresses'),
  prompt: bi('Этого не было в курсе. По справке движка о команде `LOADP` (справочная страница «Toy computer: the indirect load LOADP») напишите программу, которая читает число n от 1 до 6 и выводит сумму n чисел, лежащих в ячейках 24, 25, 26 и так далее. Эти ячейки заполнит проверка, и в каждом случае в них будут разные числа.', 'This was not in the course. From the engine’s help on the instruction `LOADP` (the help page “Toy computer: the indirect load LOADP”) write a program that reads a number n from 1 to 6 and outputs the sum of the n numbers lying in cells 24, 25, 26 and so on. The check fills these cells, with different numbers in every case.'),
  input: [3],
};

const editor = (x: Asm): SysEditor => ({ widget: 'machine', props: machineProps(x.set, x) });
const asmTask = (x: Asm, o: { weight: number; critical?: boolean; beyond?: boolean; pool?: string; concepts: string[] }): ExamTask => machineExamTask(x.set, x.title, { ...o, prompt: x.prompt });

const DIS_FN = (body: string, name: string) => `import dis\n\n\n${body}\n\nprint(sum(1 for i in dis.get_instructions(f) if i.opname == "${name}"))\n`;

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m17.e-regs-a', bi('Машина выполняет программу суммы от 1 до 10 из урока 17.2 с самого начала. Что лежит в счётчике команд и в аккумуляторе после первых восьми команд?', 'The machine runs the program of the sum from 1 to 10 of lesson 17.2 from the very start. What do the program counter and the accumulator hold after the first eight instructions?'),
    options(
      [bi('PC = 8, A = 9', 'PC = 8, A = 9'), bi('Восемь команд в ячейках 0–7 закончились на `STORE n`: n уменьшилось с 10 до 9, и это число осталось в аккумуляторе, а счётчик указывает на `JZ done` в ячейке 8.', 'The eight instructions in cells 0–7 ended with `STORE n`: n went down from 10 to 9, and this number stayed in the accumulator, while the counter points at `JZ done` in cell 8.')],
      [bi('PC = 8, A = 10', 'PC = 8, A = 10'), bi('`SUB one` в ячейке 6 уже вычла единицу из n.', '`SUB one` in cell 6 has already subtracted one from n.')],
      [bi('PC = 2, A = 9', 'PC = 2, A = 9'), bi('В ячейку 2 машина возвращается только после `JMP loop`, то есть после десятой команды.', 'The machine returns to cell 2 only after `JMP loop`, that is, after the tenth instruction.')],
    ), { concepts: ['csintro.register', 'csintro.fetch-decode-execute'] }),
  mcq('csintro.exam.m17.e-regs-b', bi('Машина выполняет программу суммы от 1 до 10 из урока 17.2 с самого начала. Что лежит в счётчике команд и в аккумуляторе после первых двенадцати команд?', 'The machine runs the program of the sum from 1 to 10 of lesson 17.2 from the very start. What do the program counter and the accumulator hold after the first twelve instructions?'),
    options(
      [bi('PC = 4, A = 19', 'PC = 4, A = 19'), bi('Десятая команда `JMP loop` вернула машину в ячейку 2, одиннадцатая `LOAD sum` взяла 10, двенадцатая `ADD n` прибавила 9; следующей будет `STORE sum` в ячейке 4.', 'The tenth instruction `JMP loop` took the machine back to cell 2, the eleventh, `LOAD sum`, took 10, and the twelfth, `ADD n`, added 9; next comes `STORE sum` in cell 4.')],
      [bi('PC = 12, A = 55', 'PC = 12, A = 55'), bi('Так машина выглядит у самой остановки, после 83 команд, а не после двенадцати.', 'That is the machine near the very halt, after 83 instructions, not after twelve.')],
      [bi('PC = 4, A = 10', 'PC = 4, A = 10'), bi('`ADD n` на втором круге прибавляет к сумме 10 уже уменьшенное n, то есть 9.', '`ADD n` on the second round adds the already decreased n, that is 9, to the sum 10.')],
    ), { concepts: ['csintro.register', 'csintro.fetch-decode-execute'] }),
  predict('csintro.exam.m17.e-dis-a', bi('Сколько команд `BINARY_OP` выполнит CPython для функции `f`?', 'How many `BINARY_OP` commands will CPython run for the function `f`?'),
    DIS_FN('def f(x):\n    return x * x - 2 * x + 1', 'BINARY_OP'),
    { options: options(
      ['4', bi('Два умножения, одно вычитание и одно сложение: по команде на каждую операцию с двумя числами.', 'Two multiplications, one subtraction and one addition: one command for each operation on two numbers.')],
      ['3', bi('Умножений здесь два: `x * x` и `2 * x`.', 'There are two multiplications here: `x * x` and `2 * x`.')],
      ['1', bi('Всё выражение не выполняется одной командой: каждая операция — отдельная команда.', 'The whole expression is not run as one command: each operation is a separate command.')],
    ), concepts: ['csintro.instruction'] }),
  predict('csintro.exam.m17.e-dis-b', bi('Сколько команд перехода назад, `JUMP_BACKWARD`, окажется в функции `f` с двумя вложенными циклами?', 'How many backward jumps, `JUMP_BACKWARD`, will the function `f` with two nested loops contain?'),
    DIS_FN('def f(n):\n    s = 0\n    for i in range(n):\n        for j in range(n):\n            s = s + i * j\n    return s', 'JUMP_BACKWARD'),
    { options: options(
      ['2', bi('У каждого цикла свой переход назад в конце тела: внутренний возвращает к следующему `j`, внешний к следующему `i`.', 'Each loop has its own backward jump at the end of its body: the inner one goes back to the next `j`, the outer one to the next `i`.')],
      ['1', bi('Вложенный цикл — тоже цикл, и ему нужен свой переход назад.', 'A nested loop is a loop too, and it needs a backward jump of its own.')],
      ['0', bi('Повторение в любом цикле делает переход назад.', 'In any loop the repetition is made by a backward jump.')],
    ), concepts: ['csintro.instruction'] }),
];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M17: Exam = {
  id: 'csintro.exam.m17',
  block: 'csintro',
  title: bi('Экзамен модуля 17', 'Module 17 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать программу для машины с хранимой программой, проследить состояние её регистров, увидеть команды, на которые CPython раскладывает функцию, и рассчитать, сколько стоит работа с памятью. Программы проверяются на скрытых входах, часть которых выбрана случайно, поэтому программа, подогнанная под пример, не пройдёт. Одно задание выходит за пределы курса: его вы решаете по справке движка. Программа на игрушечном компьютере обязательна: без неё экзамен не засчитывается. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can write a program for a stored-program machine, follow the state of its registers, see the commands CPython breaks a function into and work out what memory accesses cost. The programs are checked on hidden inputs, some of them chosen at random, so a program fitted to an example will not pass. One task goes beyond the course: you solve it from the engine’s help. The program on the toy computer is required: without it the exam does not count. To pass you need 70 points out of 100.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['damn.academy'],
  inTab: sysTab({
    ...Object.fromEntries([MAX, MUL, ABS, ARRAY].map((x) => [x.set.task.id, editor(x)])),
    [ORDER_TIME.id]: codeEditor(ORDER_TIME),
  }),
  tasks: [
    asmTask(MAX, { weight: 35, critical: true, pool: 'asm', concepts: ['csintro.assembly-language', 'csintro.fetch-decode-execute'] }),
    asmTask(MUL, { weight: 35, critical: true, pool: 'asm', concepts: ['csintro.assembly-language', 'csintro.fetch-decode-execute'] }),
    asmTask(ABS, { weight: 35, critical: true, pool: 'asm', concepts: ['csintro.assembly-language', 'csintro.fetch-decode-execute'] }),
    quizTask('csintro.exam.m17.e-regs-a', 'regs', 20),
    quizTask('csintro.exam.m17.e-regs-b', 'regs', 20),
    quizTask('csintro.exam.m17.e-dis-a', 'dis', 15),
    quizTask('csintro.exam.m17.e-dis-b', 'dis', 15),
    examTask(ORDER_TIME, { weight: 20, prompt: ORDER_TIME.prompt, concepts: ['csintro.cache', 'csintro.memory-hierarchy'] }),
    asmTask(ARRAY, { weight: 10, beyond: true, concepts: ['csintro.memory-address'] }),
  ],
  explain: [
    {
      id: 'csintro.m17.x-stored',
      prompt: bi('Коллега считает, что хранить программу в той же памяти, что и данные, опасно и бессмысленно: «программу же всё равно пишут один раз». Объясните, что даёт хранимая программа, чем она отличалась от того, как программировали ENIAC, и какую опасность коллега всё же верно заметил.', 'A colleague thinks that keeping the program in the same memory as the data is dangerous and pointless: “a program is written once anyway”. Explain what the stored program gives, how it differed from the way ENIAC was programmed and what danger the colleague does rightly notice.'),
      keyPoints: [
        bi('Смена задачи сводится к записи других чисел в память, а не к перекоммутации проводов, которая у ENIAC занимала дни.', 'Changing the problem comes down to writing other numbers into memory, not to rewiring, which took days on ENIAC.'),
        bi('Одна машина выполняет любую программу, и программы можно загружать, хранить и передавать как данные, в том числе одна программа может выполнять или порождать другую.', 'One machine runs any program, and programs can be loaded, stored and passed around as data, so one program can run or produce another.'),
        bi('Процессор не отличает команды от данных, поэтому ошибка, из-за которой программа записывает данные поверх своих команд или переходит на данные, ломает её работу.', 'The processor does not tell instructions from data, so a mistake that makes a program write data over its own instructions or jump into data breaks its run.'),
      ],
    },
  ],
};
