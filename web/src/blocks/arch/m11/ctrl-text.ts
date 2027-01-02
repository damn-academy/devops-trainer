// The texts of the control table of module 11: the nine kinds of
// instruction with an example each, and the ten control signals with the
// choices a learner picks from. The table widget, the phone task and the
// quiz read them; the circuits (cpu.ts) need only the widths and opcodes.

import { bi, type Bi } from '../../../core/i18n';
import { CTRL_OPCODES } from './cpu';

/** The nine kinds of instruction of the course subset, by opcode. */
export interface CtrlRow { id: string; opcode: number; label: Bi; example: string }

export const CTRL_ROWS: CtrlRow[] = [
  { id: 'lui', opcode: CTRL_OPCODES.lui, label: bi('lui', 'lui'), example: 'lui x5, 0x12345' },
  { id: 'auipc', opcode: 0b0010111, label: bi('auipc', 'auipc'), example: 'auipc x5, 1' },
  { id: 'jal', opcode: 0b1101111, label: bi('jal', 'jal'), example: 'jal x1, 16' },
  { id: 'jalr', opcode: 0b1100111, label: bi('jalr', 'jalr'), example: 'jalr x0, 0(x1)' },
  { id: 'branch', opcode: 0b1100011, label: bi('переходы beq … bgeu', 'branches beq … bgeu'), example: 'beq x5, x6, 8' },
  { id: 'load', opcode: 0b0000011, label: bi('загрузки lw, lb, lbu', 'loads lw, lb, lbu'), example: 'lw x5, 4(x6)' },
  { id: 'store', opcode: 0b0100011, label: bi('записи sw, sb', 'stores sw, sb'), example: 'sw x5, 4(x6)' },
  { id: 'opimm', opcode: 0b0010011, label: bi('АЛУ с константой addi … srai', 'ALU with a constant addi … srai'), example: 'addi x5, x6, -1' },
  { id: 'op', opcode: 0b0110011, label: bi('АЛУ с регистрами add … and', 'ALU with registers add … and'), example: 'add x5, x6, x7' },
];

export interface CtrlOption { v: number; label: Bi }
export interface CtrlColumn { id: string; label: Bi; what: Bi; width: number; options: CtrlOption[] }

const yesNo: CtrlOption[] = [{ v: 0, label: bi('0', '0') }, { v: 1, label: bi('1', '1') }];

export const CTRL_COLUMNS: CtrlColumn[] = [
  { id: 'regwrite', width: 1, label: bi('запись в регистр', 'register write'), what: bi('1, если команда записывает результат в регистр rd.', '1 if the instruction writes its result to register rd.'), options: yesNo },
  { id: 'immsel', width: 3, label: bi('формат константы', 'immediate format'), what: bi('Какие поля команды генератор констант собирает в число.', 'Which fields of the instruction the immediate generator assembles into a number.'), options: ['I', 'S', 'B', 'U', 'J'].map((x, v) => ({ v, label: bi(x, x) })) },
  { id: 'asrc', width: 2, label: bi('вход A АЛУ', 'ALU input A'), what: bi('Что получает первый вход АЛУ: регистр rs1, адрес команды PC или ноль.', 'What the first ALU input receives: register rs1, the instruction address PC or zero.'), options: [{ v: 0, label: bi('rs1', 'rs1') }, { v: 1, label: bi('PC', 'PC') }, { v: 2, label: bi('0', '0') }] },
  { id: 'bsrc', width: 1, label: bi('вход B АЛУ', 'ALU input B'), what: bi('Что получает второй вход АЛУ: регистр rs2 или константу.', 'What the second ALU input receives: register rs2 or the immediate.'), options: [{ v: 0, label: bi('rs2', 'rs2') }, { v: 1, label: bi('константа', 'immediate') }] },
  { id: 'alumode', width: 2, label: bi('операция АЛУ', 'ALU operation'), what: bi('Как выбрать код операции АЛУ: всегда сложение, по funct3 и биту 30 (R), по funct3 с битом 30 только у сдвигов (I) или сравнение для перехода.', 'How to choose the ALU operation code: always addition, by funct3 and bit 30 (R), by funct3 with bit 30 only for shifts (I), or a comparison for a branch.'), options: [{ v: 0, label: bi('сложение', 'add') }, { v: 1, label: bi('по funct (R)', 'by funct (R)') }, { v: 2, label: bi('по funct (I)', 'by funct (I)') }, { v: 3, label: bi('сравнение', 'compare') }] },
  { id: 'memwrite', width: 1, label: bi('запись в память', 'memory write'), what: bi('1, если команда записывает в память данных.', '1 if the instruction writes to the data memory.'), options: yesNo },
  { id: 'result', width: 2, label: bi('что пишем в rd', 'what goes to rd'), what: bi('Какой источник выбирает мультиплексор результата: выход АЛУ, слово из памяти или PC + 4.', 'Which source the result multiplexer chooses: the ALU output, the word from memory or PC + 4.'), options: [{ v: 0, label: bi('АЛУ', 'ALU') }, { v: 1, label: bi('память', 'memory') }, { v: 2, label: bi('PC + 4', 'PC + 4') }] },
  { id: 'branch', width: 1, label: bi('условный переход', 'branch'), what: bi('1 у команд условного перехода: следующий адрес зависит от сравнения в АЛУ.', '1 for conditional branches: the next address depends on the comparison in the ALU.'), options: yesNo },
  { id: 'jump', width: 1, label: bi('переход jal', 'jump jal'), what: bi('1 у jal: следующий адрес — PC плюс смещение.', '1 for jal: the next address is PC plus the offset.'), options: yesNo },
  { id: 'jalr', width: 1, label: bi('переход jalr', 'jump jalr'), what: bi('1 у jalr: следующий адрес — выход АЛУ с обнулённым младшим битом.', '1 for jalr: the next address is the ALU output with its lowest bit cleared.'), options: yesNo },
];

