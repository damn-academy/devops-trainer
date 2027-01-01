// The circuits of module 9 for the circuit editor (engine/logic/editor): the
// vote circuit built from its Verilog text (lesson arch.hdl-intro) and the
// two-bit adder placed on four-input lookup tables (lesson arch.fpga-lut).
// The adder's check maps the learner's circuit onto tables (engine/logic/
// fpga.ts), runs the same tests on the mapped netlist and counts the
// tables. The learner's full and half adders from module 7 (FA, HA) are in
// its palette, when the learner has them.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import { lutCircuit, mapToLuts } from '../../../engine/logic/fpga';
import type { ChipSpec } from '../../../engine/logic/spec';
import type { CircuitFile, PortDecl } from '../../../engine/logic/types';

export { VOTE_VERILOG } from './verilog-text';

const ports = (...names: string[]): PortDecl[] => names.map((name) => ({ name }));
const bit = (x: number | null) => (x === null ? '?' : String(x));

// ── lesson 1: a circuit from its text ──

export const voteSpec: ChipSpec = {
  id: 'arch.m09.vote',
  name: { ru: 'голосование трёх датчиков', en: 'a vote of three sensors' },
  inputs: ports('a', 'b', 'c'),
  outputs: ports('y'),
  comb(i, o) { o[0] = (i[0] & i[1]) | (i[1] & i[2]) | (i[0] & i[2]); },
  constraints: { palette: ['and', 'or', 'not', 'xor', 'nand', 'nor'] },
};

// ── lesson 2: an adder on lookup tables ──

/**
 * Two two-bit numbers a1 a0 and b1 b0 and their sum s1 s0 with the carry c.
 * Each output depends on at most four inputs, so a correct circuit maps onto
 * three four-input tables; the check allows three.
 */
export const ADD2_INPUTS = ['a1', 'a0', 'b1', 'b0'];
export const add2Spec: ChipSpec = {
  id: 'arch.m09.add2',
  name: { ru: 'сумматор двух двухбитных чисел на ПЛИС', en: 'a two-bit adder on an FPGA' },
  inputs: ports(...ADD2_INPUTS),
  outputs: ports('s1', 's0', 'c'),
  comb(i, o) {
    const sum = (i[0] * 2 + i[1]) + (i[2] * 2 + i[3]);
    o[0] = (sum >> 1) & 1;
    o[1] = sum & 1;
    o[2] = (sum >> 2) & 1;
  },
  constraints: { palette: ['and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor', 'chip:HA', 'chip:FA'] },
  fpga: { k: 4, maxLuts: 3 },
};

/** A reference adder of gates: a half adder on bit 0, a full adder of gates on bit 1. */
export const ADD2_GATES: CircuitFile = circuit('add2', chipDef('add2', ADD2_INPUTS, ['s1', 's0', 'c'],
  [part('x0', 'xor'), part('n0', 'and'), part('x1', 'xor'), part('x2', 'xor'), part('n1', 'and'), part('n2', 'and'), part('o1', 'or')],
  'a0 x0.a; b0 x0.b; x0.y s0; a0 n0.a; b0 n0.b; a1 x1.a; b1 x1.b; x1.y x2.a; n0.y x2.b; x2.y s1; a1 n1.a; b1 n1.b; x1.y n2.a; n0.y n2.b; n1.y o1.a; n2.y o1.b; o1.y c'));

/** The same adder after mapping: three tables, each a ROM of 16 one-bit words. */
export const ADD2_LUTS: CircuitFile = lutCircuit(mapToLuts(ADD2_GATES), ADD2_GATES.chips[0]);

export const add2Demo: Demo = {
  id: 'arch.m09.add2-demo',
  title: { ru: 'Сумматор, разложенный по трём таблицам', en: 'An adder laid out on three tables' },
  mode: 'event',
  file: ADD2_LUTS,
  watch: ['a1', 'a0', 'b1', 'b0', 's1', 's0', 'c'],
  pace: 6000,
  script: [
    { set: { a1: 0, a0: 1, b1: 0, b0: 1 }, caption: (g) => ({ ru: `На входах числа 01 и 01, то есть 1 и 1. Каждая из трёх таблиц получила одни и те же четыре бита как адрес своей строки и выдала слово из этой строки: s1 = ${bit(g('s1'))}, s0 = ${bit(g('s0'))}, перенос c = ${bit(g('c'))}. Вместе это 010, то есть 2.`, en: `The inputs hold the numbers 01 and 01, that is, 1 and 1. Each of the three tables got the same four bits as the address of its row and put out the word from that row: s1 = ${bit(g('s1'))}, s0 = ${bit(g('s0'))}, carry c = ${bit(g('c'))}. Together that is 010, or 2.` }) },
    { set: { a1: 1, b1: 1 }, caption: (g) => ({ ru: `Теперь числа 11 и 11, то есть 3 и 3. Адрес изменился, и каждая таблица выдала другую строку: c s1 s0 = ${bit(g('c'))}${bit(g('s1'))}${bit(g('s0'))}, то есть 6. Ни одного вентиля внутри нет: сумма записана в таблицах заранее.`, en: `Now the numbers are 11 and 11, that is, 3 and 3. The address has changed, and each table put out another row: c s1 s0 = ${bit(g('c'))}${bit(g('s1'))}${bit(g('s0'))}, or 6. There is not a single gate inside: the sum was written into the tables in advance.` }) },
    { set: { a0: 0, b0: 0 }, caption: (g) => ({ ru: `Числа 10 и 10, то есть 2 и 2. Таблицы выдали c s1 s0 = ${bit(g('c'))}${bit(g('s1'))}${bit(g('s0'))}, то есть 4. Нажмите «Собрать самому» и соберите сумматор из вентилей: проверка сама разложит вашу схему по таблицам.`, en: `The numbers 10 and 10, that is, 2 and 2. The tables put out c s1 s0 = ${bit(g('c'))}${bit(g('s1'))}${bit(g('s0'))}, or 4. Press “Build it yourself” and build the adder of gates: the check lays your circuit out on tables itself.` }) },
  ],
};

export const LOGIC_SPECS: ChipSpec[] = [voteSpec, add2Spec];
export const LOGIC_DEMOS: Demo[] = [add2Demo];
