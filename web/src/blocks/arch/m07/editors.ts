// The circuit editor tasks of module 7 (the lessons and the lab). Every task
// opens with a running demo, is checked by the logic engine against a spec
// of logic-specs.ts, and on a phone becomes a short truth table to fill in
// (`phoneRows`: a few telling rows instead of hundreds of test vectors).

import { bi } from '../../../core/i18n';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ADD4_START, ALU4_START } from './circuits';

const W = ['split', 'merge', 'const'];

export const HA_EDITOR: LogicEditorProps = {
  id: 'arch.m07.ha',
  demo: 'arch.m07.ha-demo',
  spec: 'arch.m07.ha',
  palette: ['xor', 'and', 'chip:XOR', 'chip:AND'],
  library: ['XOR', 'AND'],
  phoneTask: 'table',
  task: bi(
    'Соберите полусумматор: выход s — младший разряд суммы a + b, выход c — перенос в старший разряд. Хватит двух деталей; подойдут и вентили из палитры, и ваши микросхемы XOR и AND из модуля 6.',
    'Build a half adder: output s is the low digit of the sum a + b, and output c is the carry into the next place. Two parts are enough; the gates of the palette and your XOR and AND chips from module 6 will both do.',
  ),
};

export const FA_EDITOR: LogicEditorProps = {
  id: 'arch.m07.fa',
  demo: 'arch.m07.fa-demo',
  spec: 'arch.m07.fa',
  palette: ['chip:HA', 'chip:XOR', 'chip:AND', 'chip:OR', 'xor', 'and', 'or'],
  library: ['HA', 'XOR', 'AND', 'OR'],
  phoneTask: 'table',
  task: bi(
    'Соберите полный сумматор: он складывает a, b и перенос cin и выдаёт бит суммы s и перенос cout. Проще всего взять два ваших полусумматора HA и один вентиль ИЛИ.',
    'Build a full adder: it adds a, b and the carry cin and outputs the sum bit s and the carry cout. The easiest way is two of your HA half adders and one OR gate.',
  ),
};

export const ADD4_EDITOR: LogicEditorProps = {
  id: 'arch.m07.add4',
  demo: 'arch.m07.ripple-demo',
  spec: 'arch.m07.add4',
  start: ADD4_START,
  palette: ['chip:FA', 'chip:HA', 'xor', 'and', 'or', ...W],
  library: ['FA', 'HA'],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  phoneRows: [{ a: 3, b: 1, cin: 0 }, { a: 7, b: 1, cin: 0 }, { a: 15, b: 1, cin: 0 }, { a: 9, b: 6, cin: 1 }, { a: 12, b: 5, cin: 0 }, { a: 15, b: 15, cin: 1 }],
  task: bi(
    'Соберите четырёхразрядный сумматор из четырёх ваших полных сумматоров FA. Разветвители уже режут a и b на отдельные разряды, а сборщик собирает выход s: поставьте сумматоры, подайте на каждый свои разряды a и b и соедините переносы цепочкой от cin к cout.',
    'Build a 4-bit adder from four of your FA full adders. The splitters already cut a and b into single bits, and the merger gathers output s: place the adders, give each its own bits of a and b, and join the carries in a chain from cin to cout.',
  ),
};

export const ADDSUB4_EDITOR: LogicEditorProps = {
  id: 'arch.m07.addsub4',
  demo: 'arch.m07.addsub-demo',
  spec: 'arch.m07.addsub4',
  palette: ['chip:ADD4', 'chip:FA', 'chip:XOR', 'chip:NOT', 'xor', 'not', 'and', 'or', 'mux', ...W],
  library: ['ADD4', 'FA', 'XOR', 'NOT'],
  phoneTask: 'table',
  phoneRows: [{ a: 7, b: 2, sub: 0 }, { a: 7, b: 2, sub: 1 }, { a: 2, b: 7, sub: 1 }, { a: 5, b: 5, sub: 1 }, { a: 0, b: 1, sub: 1 }, { a: 9, b: 9, sub: 0 }],
  task: bi(
    'Соберите сумматор-вычитатель: при sub = 0 выход s = a + b, при sub = 1 выход s = a − b по модулю 16, а cout — перенос сумматора. Вычитатель отдельно не нужен: переверните разряды b вентилями исключающего ИЛИ с sub и подайте sub на вход переноса вашего сумматора ADD4.',
    'Build an adder-subtractor: at sub = 0 output s = a + b, at sub = 1 output s = a − b modulo 16, and cout is the adder’s carry. You need no separate subtractor: flip the bits of b with XOR gates and sub, and feed sub into the carry input of your ADD4 adder.',
  ),
};

export const CLA4_EDITOR: LogicEditorProps = {
  id: 'arch.m07.cla4',
  demo: 'arch.m07.ripple-demo',
  spec: 'arch.m07.cla4',
  palette: ['not', 'and', 'or', 'xor', 'nand', 'nor', ...W],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  phoneRows: [{ a: 15, b: 1, cin: 0 }, { a: 7, b: 8, cin: 1 }, { a: 5, b: 10, cin: 0 }, { a: 6, b: 6, cin: 1 }, { a: 0, b: 0, cin: 1 }, { a: 12, b: 4, cin: 0 }],
  task: bi(
    'Соберите четырёхразрядный сумматор, у которого самый медленный путь не длиннее пяти задержек вентиля; сумматор из четырёх FA тратит на него девять. Посчитайте для каждого разряда g = a·b и p = a ⊕ b, затем каждый перенос суммой произведений, как в уроке, и бит суммы s = p ⊕ c. Вентили И и ИЛИ можно сделать с четырьмя и пятью входами в панели детали.',
    'Build a 4-bit adder whose slowest path is at most five gate delays; an adder of four FA chips takes nine. Compute g = a·b and p = a ⊕ b for every bit, then every carry as a sum of products, as in the lesson, and the sum bit s = p ⊕ c. AND and OR gates can be given four and five inputs in the part’s panel.',
  ),
};

export const ALU1_EDITOR: LogicEditorProps = {
  id: 'arch.m07.alu1',
  demo: 'arch.m07.alu1-demo',
  spec: 'arch.m07.alu1',
  palette: ['not', 'and', 'or', 'xor', 'mux', 'chip:FA', 'chip:MUX4', 'chip:MUX2', 'chip:XOR', ...W],
  library: ['FA', 'MUX4', 'MUX2', 'XOR'],
  phoneTask: 'table',
  phoneRows: [{ a: 1, b: 1, cin: 0, binv: 0, op: 0 }, { a: 1, b: 0, cin: 0, binv: 0, op: 1 }, { a: 1, b: 1, cin: 0, binv: 0, op: 2 }, { a: 1, b: 1, cin: 1, binv: 0, op: 3 }, { a: 1, b: 1, cin: 1, binv: 1, op: 3 }, { a: 0, b: 1, cin: 1, binv: 1, op: 3 }, { a: 0, b: 1, cin: 0, binv: 1, op: 0 }],
  task: bi(
    'Соберите один разряд АЛУ. Вход binv переворачивает b до всех вычислений. По коду op выход y равен a·b при op = 0, a + b (ИЛИ) при op = 1, a ⊕ b при op = 2 и биту суммы a + b + cin при op = 3; выход cout всегда равен переносу этой суммы. Удобнее всего взять ваш полный сумматор FA и мультиплексор на четыре входа.',
    'Build one bit of an ALU. Input binv flips b before everything else. By the code op, output y is a·b at op = 0, a OR b at op = 1, a ⊕ b at op = 2 and the sum bit of a + b + cin at op = 3; output cout is always the carry of that sum. Your FA full adder and a four-input multiplexer make it easiest.',
  ),
};

export const ALU4_EDITOR: LogicEditorProps = {
  id: 'arch.m07.alu4',
  demo: 'arch.m07.alu4-demo',
  spec: 'arch.m07.alu4',
  start: ALU4_START,
  palette: ['not', 'and', 'or', 'xor', 'nor', 'mux', 'decoder', 'chip:ALU1', 'chip:ADDSUB4', 'chip:ADD4', 'chip:FA', 'chip:MUX2', 'chip:MUX4', ...W],
  library: ['ALU1', 'ADDSUB4', 'ADD4', 'FA', 'MUX2', 'MUX4'],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  phoneRows: [{ a: 6, b: 3, op: 0 }, { a: 7, b: 1, op: 0 }, { a: 3, b: 6, op: 8 }, { a: 8, b: 1, op: 8 }, { a: 14, b: 2, op: 2 }, { a: 12, b: 10, op: 4 }, { a: 12, b: 10, op: 6 }, { a: 12, b: 10, op: 7 }],
  task: bi(
    'Соберите четырёхразрядное АЛУ с флагами. Коды операций: op = 0000 сложение, 1000 вычитание a − b, 0010 «меньше» для чисел со знаком (y = 1, если a < b, иначе 0), 0100 исключающее ИЛИ, 0110 ИЛИ, 0111 И. Флаг z равен 1, когда y = 0, флаг n повторяет старший разряд y, а флаги c и v показывают перенос и переполнение со знаком при сложении и вычитании и равны 0 при остальных операциях. Разветвитель уже режет op на отдельные биты.',
    'Build a 4-bit ALU with flags. The operation codes: op = 0000 addition, 1000 subtraction a − b, 0010 “less than” for signed numbers (y = 1 if a < b, otherwise 0), 0100 XOR, 0110 OR, 0111 AND. Flag z is 1 when y = 0, flag n repeats the top bit of y, and flags c and v show the carry and the signed overflow of an addition or a subtraction and are 0 for the other operations. A splitter already cuts op into single bits.',
  ),
};

export const SHIFT32_EDITOR: LogicEditorProps = {
  id: 'arch.m07.shift32',
  demo: 'arch.m07.shift-demo',
  spec: 'arch.m07.shift32',
  palette: ['mux', 'and', 'or', 'not', 'buf', ...W],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  phoneRows: [{ a: 0x00000001, sh: 4, right: 0, arith: 0 }, { a: 0x12345678, sh: 8, right: 0, arith: 0 }, { a: 0x80000000, sh: 4, right: 1, arith: 0 }, { a: 0x80000000, sh: 4, right: 1, arith: 1 }, { a: 0x0000ff00, sh: 8, right: 1, arith: 1 }, { a: 0xffffffff, sh: 31, right: 0, arith: 0 }],
  task: bi(
    'Соберите 32-разрядный сдвигатель. При right = 0 выход y равен a, сдвинутому влево на sh разрядов, и справа входят нули. При right = 1 сдвиг идёт вправо, и слева входят нули, если arith = 0, или копии старшего разряда a, если arith = 1. Собрать можно как угодно; ступени на 16, 8, 4, 2 и 1 разряд из мультиплексоров, как в показанной схеме, выходят короче всего. Ширину частей разветвителя и сборщика задают в панели детали.',
    'Build a 32-bit shifter. At right = 0 output y is a shifted left by sh places, with zeros coming in on the right. At right = 1 the shift goes right, and zeros come in on the left if arith = 0, or copies of the top bit of a if arith = 1. Any design will do; stages of 16, 8, 4, 2 and 1 places made of multiplexers, as in the circuit shown, come out shortest. The widths of the pieces of a splitter or a merger are set in the part’s panel.',
  ),
};

export const ALU32_EDITOR: LogicEditorProps = {
  id: 'arch.m07.alu32',
  demo: 'arch.m07.slice-demo',
  spec: 'arch.m07.alu32',
  palette: ['not', 'and', 'or', 'xor', 'nor', 'mux', 'decoder', 'buf', ...W, 'chip:ALU1x32', 'chip:SHIFT32', 'chip:ALU1', 'chip:ALU4', 'chip:FA', 'chip:MUX2', 'chip:MUX4'],
  library: ['ALU1x32', 'SHIFT32', 'ALU1', 'ALU4', 'FA', 'MUX2', 'MUX4'],
  views: ['table', 'wave', 'counts'],
  phoneTask: 'table',
  phoneRows: [
    { a: 0x7fffffff, b: 1, op: 0 }, { a: 5, b: 7, op: 8 }, { a: 1, b: 31, op: 1 }, { a: 0xffffffff, b: 1, op: 2 },
    { a: 0xffffffff, b: 1, op: 3 }, { a: 0xf0f0f0f0, b: 0xff00ff00, op: 4 }, { a: 0x80000000, b: 4, op: 5 }, { a: 0x80000000, b: 4, op: 13 },
  ],
  task: bi(
    'Соберите 32-разрядное АЛУ для процессора модуля 11. Входы a и b по 32 разряда и код операции op на 4 бита: 0000 сложение, 1000 вычитание, 0001 сдвиг a влево на b[4:0], 0010 «меньше» со знаком, 0011 «меньше» без знака, 0100 исключающее ИЛИ, 0101 логический сдвиг вправо, 1101 арифметический сдвиг вправо, 0110 ИЛИ, 0111 И. Выход y — результат, выход zero равен 1, когда y = 0. В палитре ваш разряд АЛУ, размноженный до 32 разрядов (ALU1x32), и ваш сдвигатель SHIFT32.',
    'Build a 32-bit ALU for the processor of module 11. Inputs a and b of 32 bits and a 4-bit operation code op: 0000 addition, 1000 subtraction, 0001 shift a left by b[4:0], 0010 signed “less than”, 0011 unsigned “less than”, 0100 XOR, 0101 logical shift right, 1101 arithmetic shift right, 0110 OR, 0111 AND. Output y is the result, and output zero is 1 when y = 0. The palette holds your ALU slice replicated to 32 bits (ALU1x32) and your shifter SHIFT32.',
  ),
};
