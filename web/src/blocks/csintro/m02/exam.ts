// The exam of module 2 (csintro.exam.m02), plan §5 module 2: conversions in
// three notations (20), an addition with overflow (critical, 25), two's
// complement (15), a code task on encoding (20), `int.bit_length()` found in
// the documentation (beyond, 10) and why an 8-bit counter shows 0 after 255
// (10, plus an "explain" question). Every task has alternatives, so a retake
// draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import type { InputsTest } from '../layer';
import { examTab, examTask, type CsTask } from '../shared';
import { EXAM_CONV, EXAM_OVF, EXAM_TWOS, EXAM_WHY } from './quiz';

const L = ['csintro'];
const inputs = (id: string, names: string[], sets: (number | string)[][], ref: string): InputsTest => ({ kind: 'layer:csintro.inputs', id, names, sets, ref });

const calc = (id: string, title: [string, string], prompt: [string, string], names: string[], sets: (number | string)[][], head: string, ref: string, pass: string[], fail: string[], extra: CsTask['tests'] = []): CsTask => ({
  id: `csintro.exam.m02.${id}`,
  title: bi(...title),
  prompt: bi(...prompt),
  starter: head,
  tests: [inputs(id, names, sets, head + ref), ...extra],
  layers: L,
  pass: pass.map((x) => head + x),
  fail: fail.map((x) => head + x),
});

export const EXAM_CODE: CsTask[] = [
  calc('encode', ['Код температуры', 'The code of a temperature'],
    ['Датчик передаёт температуру `t` от −128 до 127 одним байтом в дополнительном коде. Допишите программу так, чтобы она печатала этот байт числом от 0 до 255. Проверка подставит в первую строку другие температуры.', 'A sensor sends the temperature `t`, from −128 to 127, as one byte of two’s complement. Finish the program so that it prints this byte as a number from 0 to 255. The check will put other temperatures into the first line.'],
    ['t'], [[-12], [0], [-128], [127], [-1], [45]], 't = -12\n', 'print(t % 256)\n',
    ['print(t % 256)\n', 'print((t + 256) % 256)\n', 'print(t & 0xFF)\n'],
    ['print(256 + t)\n', 'print(244)\n', 'print(abs(t))\n']),
  calc('decode', ['Байт обратно в температуру', 'A byte back into a temperature'],
    ['Приёмник получил байт `code` от 0 до 255 в дополнительном коде. Допишите программу так, чтобы она печатала температуру, которую он означает. Подсказка: `code // 128` равно 1 только для байтов отрицательных чисел и 0 для остальных. Проверка подставит в первую строку другие байты.', 'The receiver has got a byte `code` from 0 to 255 in two’s complement. Finish the program so that it prints the temperature it stands for. A hint: `code // 128` is 1 only for the bytes of negative numbers and 0 for the rest. The check will put other bytes into the first line.'],
    ['code'], [[244], [0], [128], [127], [255], [45]], 'code = 244\n', 'print(code - 256 * (code // 128))\n',
    ['print(code - 256 * (code // 128))\n', 'print((code + 128) % 256 - 128)\n', 'if code >= 128:\n    print(code - 256)\nelse:\n    print(code)\n'],
    ['print(code - 256)\n', 'print(-12)\n', 'print(code - 128)\n']),
];

const bitLenRule: CsTask['tests'] = [{ kind: 'structure', id: 'bit-length', rules: [{ rule: { call: '.bit_length' }, say: bi('Задача требует разобраться с методом `int.bit_length()` по документации, поэтому решение должно его вызывать.', 'The task is to learn the method `int.bit_length()` from the documentation, so the solution has to call it.') }] }];

export const EXAM_BEYOND: CsTask[] = [
  calc('bitlen-a', ['Длина двоичной записи', 'The length of a binary notation'],
    ['Напечатайте, сколько цифр в двоичной записи числа `n` (без приставки `0b`), например 4 для 13. Решите задачу методом `int.bit_length()`, которого в курсе не было: что он делает, расскажет `help(int.bit_length)` или документация Python.', 'Print how many digits the binary notation of the number `n` has (without the prefix `0b`), for example 4 for 13. Solve the task with the method `int.bit_length()`, which the course has not covered: `help(int.bit_length)` or the Python documentation will tell you what it does.'],
    ['n'], [[13], [1], [255], [256], [1000]], 'n = 13\n', 'print(n.bit_length())\n',
    ['print(n.bit_length())\n', 'print(int.bit_length(n))\n'],
    ['print(len(bin(n)) - 2)\n', 'print(4)\n', 'print(n.bit_length() + 1)\n'], bitLenRule),
  calc('bitlen-b', ['Биты на номер товара', 'Bits for the number of a good'],
    ['На складе `count` товаров, их нумеруют от 0 до count − 1. Напечатайте, сколько битов нужно на номер, чтобы хватило всем товарам (при count не меньше 2). Решите задачу методом `int.bit_length()`, которого в курсе не было: что он делает, расскажет `help(int.bit_length)` или документация Python.', 'A warehouse has `count` goods, numbered from 0 to count − 1. Print how many bits a number needs so that every good gets one (count is at least 2). Solve the task with the method `int.bit_length()`, which the course has not covered: `help(int.bit_length)` or the Python documentation will tell you what it does.'],
    ['count'], [[1000], [2], [256], [257], [26]], 'count = 1000\n', 'print((count - 1).bit_length())\n',
    ['print((count - 1).bit_length())\n', 'last = count - 1\nprint(last.bit_length())\n'],
    ['print(count.bit_length())\n', 'print(10)\n', 'print(len(bin(count - 1)) - 2)\n'], bitLenRule),
];

export const EXAM_TASKS: CsTask[] = [...EXAM_CODE, ...EXAM_BEYOND];

const codePrompt = bi('Допишите программу в редакторе этого задания. Проверка подставит в первую строку другие числа, поэтому ответ должен вычисляться, а не быть записан готовым.', 'Finish the program in this task’s editor. The check puts other numbers into the first line, so the answer must be computed rather than written in as a ready number.');
const beyondPrompt = bi('Этого метода в курсе не было. Найдите его во встроенной справке или в документации Python и решите задачу в редакторе этого задания.', 'The course has not covered this method. Find it in the built-in help or in the Python documentation and solve the task in this task’s editor.');

export const EXAM_M02: Exam = {
  id: 'csintro.exam.m02',
  block: 'csintro',
  title: bi('Экзамен модуля 2: биты и числа', 'Module 2 exam: bits and numbers'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы переводить числа между двоичной, десятичной и шестнадцатеричной записью, видеть переполнение при сложении, записывать отрицательные числа в дополнительном коде и считать это программой. Задание о переполнении обязательное: без него экзамен не засчитывается, даже если остальные задания решены. Одно задание требует найти в документации Python то, чего в курсе не было; встроенная справка `help()` и документация открыты.',
    'The exam checks whether you can convert numbers between binary, decimal and hexadecimal, spot an overflow in an addition, write negative numbers in two’s complement and compute all this with a program. The overflow task is required: without it the exam does not count, even if the other tasks are solved. One task asks you to find in the Python documentation something the course has not covered; the built-in `help()` and the documentation are open.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  tasks: [
    ...EXAM_CONV.map((item, i) => ({ id: `conv-${i}`, weight: 20, pool: 'conv', kind: 'quiz' as const, item })),
    ...EXAM_OVF.map((item, i) => ({ id: `overflow-${i}`, weight: 25, critical: true, pool: 'overflow', kind: 'quiz' as const, item })),
    ...EXAM_TWOS.map((item, i) => ({ id: `twos-${i}`, weight: 15, pool: 'twos', kind: 'quiz' as const, item })),
    ...EXAM_CODE.map((t) => examTask(t, { weight: 20, pool: 'code', prompt: codePrompt, concepts: ['csintro.twos-complement'] })),
    ...EXAM_BEYOND.map((t) => examTask(t, { weight: 10, beyond: true, pool: 'beyond', prompt: beyondPrompt, concepts: ['csintro.bit', 'csintro.binary'], solutionTokens: ['bit_length'] })),
    { id: 'why-zero', weight: 10, kind: 'quiz', item: EXAM_WHY },
  ],
  inTab: examTab(EXAM_TASKS),
  explain: [
    {
      id: 'counter',
      prompt: bi('Объясните, почему восьмибитный счётчик после 255 показывает 0 и как это связано с переносом.', 'Explain why an eight-bit counter shows 0 after 255 and how this is connected with the carry.'),
      keyPoints: [
        bi('255 — наибольшее число из восьми битов: все восемь разрядов в нём равны 1.', '255 is the largest number of eight bits: all eight places are 1.'),
        bi('Прибавление единицы обнуляет каждый разряд и передаёт перенос в следующий.', 'Adding one turns each place to zero and passes a carry into the next.'),
        bi('Перенос из восьмого разряда некуда записать, поэтому он пропадает, и в разрядах остаются нули.', 'The carry out of the eighth place has nowhere to go, so it is lost, and the places are left with zeros.'),
        bi('Такой результат называют переполнением: он на 256 меньше настоящей суммы.', 'Such a result is called an overflow: it is 256 less than the real sum.'),
      ],
    },
  ],
};
