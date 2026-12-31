// The toy computer of the intro course (csintro, module 17): an eight-bit
// von Neumann machine with 32 cells that hold both the program and its data,
// an accumulator, a program counter, an instruction register and the flags
// Z (zero), N (negative) and V (overflow). One instruction is one cell: the
// top three bits are the operation and the low five bits the address. The
// operation 000 is a group of instructions without an address (HALT, IN,
// OUT, LOADP) and with a four-bit constant (LOADI), so that a cell of zeros
// is HALT and an empty memory stops at once.
//
//   000 00000  HALT          stop
//   000 00001  IN            A ← next input number
//   000 00010  OUT           output A
//   000 00011  LOADP         A ← cell[A]        (indirect load, a beyond task)
//   0001 iiii  LOADI i       A ← i (0…15)
//   001 aaaaa  LOAD a        A ← cell[a]
//   010 aaaaa  STORE a       cell[a] ← A
//   011 aaaaa  ADD a         A ← A + cell[a]
//   100 aaaaa  SUB a         A ← A − cell[a]
//   101 aaaaa  JMP a         PC ← a
//   110 aaaaa  JZ a          if Z: PC ← a
//   111 aaaaa  JN a          if N: PC ← a

import { bi } from '../../../core/i18n';
import type { Expr, Profile } from '../core';

const A: ['reg', string] = ['reg', 'A'];
const cellA: ['mem', Expr] = ['mem', ['f', 'a']];

export const toycpu: Profile = {
  id: 'toycpu',
  title: bi('Игрушечный компьютер', 'Toy computer'),
  summary: bi(
    'Восьмибитная машина с хранимой программой: 32 ячейки памяти по 8 бит, в которых лежат и команды, и данные, аккумулятор A, счётчик команд PC, регистр команд IR и флаги Z, N и V.',
    'An eight-bit stored-program machine: 32 memory cells of 8 bits that hold both instructions and data, the accumulator A, the program counter PC, the instruction register IR and the flags Z, N and V.',
  ),
  cellBits: 8,
  cells: 32,
  wordBits: 8,
  instrCells: 1,
  fetch: 'post',
  pcStep: 1,
  signed: true,
  dataDirective: 'DATA',
  regs: [
    { name: 'PC', bits: 5, role: 'pc', title: bi('счётчик команд', 'program counter'), doc: bi('Адрес ячейки, из которой машина возьмёт следующую команду.', 'The address of the cell the machine takes its next instruction from.') },
    { name: 'IR', bits: 8, role: 'ir', title: bi('регистр команд', 'instruction register'), doc: bi('Команда, которую машина сейчас выполняет.', 'The instruction the machine is executing now.') },
    { name: 'A', bits: 8, role: 'acc', title: bi('аккумулятор', 'accumulator'), doc: bi('Единственный рабочий регистр: в него загружают число, к нему прибавляют и из него сохраняют.', 'The only working register: numbers are loaded into it, added to it and stored from it.') },
    { name: 'Z', bits: 1, role: 'flag', title: bi('флаг нуля', 'zero flag'), doc: bi('Равен 1, когда в аккумулятор попал ноль.', 'Is 1 when the accumulator received a zero.') },
    { name: 'N', bits: 1, role: 'flag', title: bi('флаг знака', 'negative flag'), doc: bi('Равен старшему биту аккумулятора: 1 означает отрицательное число.', 'Equals the top bit of the accumulator: 1 means a negative number.') },
    { name: 'V', bits: 1, role: 'flag', title: bi('флаг переполнения', 'overflow flag'), doc: bi('Равен 1, когда сумма или разность не поместилась в восемь бит со знаком, то есть вышла за пределы от −128 до 127.', 'Is 1 when a sum or difference did not fit in eight signed bits, that is, left the range from −128 to 127.') },
  ],
  fields: [
    { name: 'a', parts: [[4, 0]], kind: 'addr' },
    { name: 'i', parts: [[3, 0]], kind: 'imm' },
  ],
  instrs: [
    {
      mnem: 'HALT', match: 0x00, mask: 0xff, operands: '', exec: [['halt']],
      say: bi('HALT: машина остановилась.', 'HALT: the machine stopped.'),
      doc: bi('Остановить машину.', 'Stop the machine.'),
    },
    {
      mnem: 'IN', match: 0x01, mask: 0xff, operands: '', exec: [['set', A, ['in']], ['zn', A]],
      say: bi('IN: машина взяла из входа число {in} и положила его в аккумулятор.', 'IN: the machine took the number {in} from the input and put it in the accumulator.'),
      doc: bi('Взять следующее число из входа в аккумулятор.', 'Take the next input number into the accumulator.'),
    },
    {
      mnem: 'OUT', match: 0x02, mask: 0xff, operands: '', exec: [['out', A]],
      say: bi('OUT: машина вывела число {out} из аккумулятора.', 'OUT: the machine output the number {out} from the accumulator.'),
      doc: bi('Вывести число из аккумулятора.', 'Output the number in the accumulator.'),
    },
    {
      mnem: 'LOADP', match: 0x03, mask: 0xff, operands: '', exec: [['set', A, ['mem', ['and', A, 31]]], ['zn', A]], advanced: true,
      say: bi('LOADP: в аккумуляторе был адрес {p}, и машина загрузила в аккумулятор число {acc} из ячейки {p}.', 'LOADP: the accumulator held the address {p}, and the machine loaded the number {acc} from cell {p} into the accumulator.'),
      doc: bi('Косвенная загрузка: число в аккумуляторе считается адресом, и в аккумулятор загружается содержимое ячейки с этим адресом (берутся пять младших битов).', 'Indirect load: the number in the accumulator is taken as an address, and the contents of the cell at that address are loaded into the accumulator (its low five bits are used).'),
    },
    {
      mnem: 'LOADI', match: 0x10, mask: 0xf0, operands: 'i', exec: [['set', A, ['f', 'i']], ['zn', A]],
      say: bi('LOADI {i}: машина положила в аккумулятор число {i}, записанное в самой команде.', 'LOADI {i}: the machine put the number {i}, written in the instruction itself, in the accumulator.'),
      doc: bi('Загрузить в аккумулятор число от 0 до 15, записанное в самой команде.', 'Load a number from 0 to 15, written in the instruction itself, into the accumulator.'),
    },
    {
      mnem: 'LOAD', match: 0x20, mask: 0xe0, operands: 'a', exec: [['set', A, cellA], ['zn', A]],
      say: bi('LOAD {a}: машина загрузила в аккумулятор число {acc} из ячейки {a}.', 'LOAD {a}: the machine loaded the number {acc} from cell {a} into the accumulator.'),
      doc: bi('Загрузить в аккумулятор число из ячейки.', 'Load the number in a cell into the accumulator.'),
    },
    {
      mnem: 'STORE', match: 0x40, mask: 0xe0, operands: 'a', exec: [['set', ['mem', ['f', 'a']], A]],
      say: bi('STORE {a}: машина записала число {acc} из аккумулятора в ячейку {a}.', 'STORE {a}: the machine wrote the number {acc} from the accumulator into cell {a}.'),
      doc: bi('Записать число из аккумулятора в ячейку.', 'Write the number in the accumulator into a cell.'),
    },
    {
      mnem: 'ADD', match: 0x60, mask: 0xe0, operands: 'a', exec: [['alu', 'add', A, A, cellA]],
      say: bi('ADD {a}: АЛУ сложило {x} из аккумулятора и {y} из ячейки {a}, и в аккумулятор попало {r}.', 'ADD {a}: the ALU added {x} from the accumulator and {y} from cell {a}, and {r} went into the accumulator.'),
      doc: bi('Прибавить к аккумулятору число из ячейки.', 'Add the number in a cell to the accumulator.'),
    },
    {
      mnem: 'SUB', match: 0x80, mask: 0xe0, operands: 'a', exec: [['alu', 'sub', A, A, cellA]],
      say: bi('SUB {a}: АЛУ вычло {y} из ячейки {a} из {x} в аккумуляторе, и в аккумулятор попало {r}.', 'SUB {a}: the ALU subtracted {y} in cell {a} from {x} in the accumulator, and {r} went into the accumulator.'),
      doc: bi('Вычесть из аккумулятора число из ячейки.', 'Subtract the number in a cell from the accumulator.'),
    },
    {
      mnem: 'JMP', match: 0xa0, mask: 0xe0, operands: 'a', exec: [['set', ['pc'], ['f', 'a']]],
      say: bi('JMP {a}: машина записала {a} в счётчик команд, и следующая команда будет взята из ячейки {a}.', 'JMP {a}: the machine wrote {a} into the program counter, so the next instruction comes from cell {a}.'),
      doc: bi('Перейти к команде в ячейке.', 'Jump to the instruction in a cell.'),
    },
    {
      mnem: 'JZ', match: 0xc0, mask: 0xe0, operands: 'a', exec: [['if', ['reg', 'Z'], [['set', ['pc'], ['f', 'a']]]]],
      say: bi('JZ {a}: {jz}', 'JZ {a}: {jz}'),
      doc: bi('Перейти к команде в ячейке, если флаг Z равен 1, то есть в аккумулятор последним попал ноль.', 'Jump to the instruction in a cell if the flag Z is 1, that is, if the last value put in the accumulator was zero.'),
    },
    {
      mnem: 'JN', match: 0xe0, mask: 0xe0, operands: 'a', exec: [['if', ['reg', 'N'], [['set', ['pc'], ['f', 'a']]]]],
      say: bi('JN {a}: {jn}', 'JN {a}: {jn}'),
      doc: bi('Перейти к команде в ячейке, если флаг N равен 1, то есть число в аккумуляторе отрицательное.', 'Jump to the instruction in a cell if the flag N is 1, that is, if the number in the accumulator is negative.'),
    },
  ],
};

/** Adds the numbers from 1 to 10 and outputs 55: the worked example of lesson 17.2. */
export const TOY_SUM_1_TO_10 = `; Sum of the numbers from 1 to 10
        LOADI 10
        STORE n        ; n = 10
loop:   LOAD sum
        ADD n
        STORE sum      ; sum = sum + n
        LOAD n
        SUB one
        STORE n        ; n = n - 1
        JZ done        ; n reached 0: the loop is over
        JMP loop
done:   LOAD sum
        OUT
        HALT
n:      DATA 0
sum:    DATA 0
one:    DATA 1
`;

/** A program that rewrites its own instruction: on the second pass ADD has become SUB. Outputs 10, then 0. */
export const TOY_SELF_MODIFY = `; A program that changes its own instruction
        LOADI 5
op:     ADD five       ; first pass: 5 + 5 = 10
        OUT
        LOAD op        ; the code of the instruction in cell op
        SUB subins
        JZ stop        ; it is SUB already: the second pass is over
        LOAD subins    ; the code of the instruction SUB five
        STORE op       ; overwrite the instruction in cell op
        LOADI 5
        JMP op         ; second pass: the same cell now subtracts
stop:   HALT
five:   DATA 5
subins: SUB five
`;
