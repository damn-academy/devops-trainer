// The circuits of module 7 for the circuit editor (engine/logic/editor): the
// half adder and the full adder from the learner's chips, the 4-bit ripple
// adder, subtraction through the same adder, the 4-bit carry-lookahead block
// with a limit on its delay, the 1-bit ALU slice that the engine replicates
// to 32 bits, the 4-bit ALU with flags, and the lab: the 32-bit shifter and
// the 32-bit ALU with the interface the processor of module 11 expects. The
// exam adds three blocks from a spec. Specs with `library` put a passed chip
// into the learner's library: HA, FA, ADD4, ADDSUB4, CLA4, ALU1 (and its
// replica ALU1x32), ALU4, SHIFT32 and ALU32.
//
// The operation code of ALU32 (arith.ts, ALU_OPS) is bit 30 of the
// instruction on top of funct3: 0000 add, 1000 sub, 0001 sll, 0010 slt,
// 0011 sltu, 0100 xor, 0101 srl, 1101 sra, 0110 or, 0111 and. Bit 3 matters
// only for 000 and 101. Outputs: y (32 bits) and zero (y = 0).

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import { replicate } from '../../../engine/logic/library';
import type { ChipSpec, Inputs } from '../../../engine/logic/spec';
import type { ChipDef, PortDecl } from '../../../engine/logic/types';
import { FA_GATES, rippleDef } from './adders32';
import { addFlags, alu, alu4Flags, ALU4_OPS, ALU_OPS, hex, opCode, shift32, signed, subFlags } from './arith';

const ports = (...names: string[]): PortDecl[] => names.map((s) => { const [name, w] = s.split(':'); return w ? { name, width: Number(w) } : { name }; });

const GATES = ['not', 'and', 'or', 'xor', 'nand', 'nor', 'xnor'];
const M6 = ['chip:NOT', 'chip:AND', 'chip:OR', 'chip:XOR', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2'];
const WIRING = ['split', 'merge', 'const'];

// ── lesson 3: adders ──

export const haSpec: ChipSpec = {
  id: 'arch.m07.ha',
  name: { ru: 'полусумматор', en: 'half adder' },
  inputs: ports('a', 'b'),
  outputs: ports('s', 'c'),
  comb(i, o) { o[0] = i[0] ^ i[1]; o[1] = i[0] & i[1]; },
  constraints: { palette: ['xor', 'and', 'chip:XOR', 'chip:AND'], maxParts: 2 },
  library: { chip: 'HA', label: { ru: 'полусумматор', en: 'half adder' } },
};

export const faSpec: ChipSpec = {
  id: 'arch.m07.fa',
  name: { ru: 'полный сумматор', en: 'full adder' },
  inputs: ports('a', 'b', 'cin'),
  outputs: ports('s', 'cout'),
  comb(i, o) { const t = i[0] + i[1] + i[2]; o[0] = t & 1; o[1] = t >> 1; },
  constraints: { palette: ['chip:HA', 'chip:XOR', 'chip:AND', 'chip:OR', 'xor', 'and', 'or'] },
  slice: { bits: 1, carryIn: 'cin', carryOut: 'cout', widths: [4, 8, 16, 32] },
  library: { chip: 'FA', label: { ru: 'полный сумматор', en: 'full adder' } },
};

export const add4Spec: ChipSpec = {
  id: 'arch.m07.add4',
  name: { ru: 'четырёхразрядный сумматор', en: '4-bit adder' },
  inputs: ports('a:4', 'b:4', 'cin'),
  outputs: ports('s:4', 'cout'),
  comb(i, o) { const r = addFlags(i[0], i[1], i[2], 4); o[0] = r.y; o[1] = r.f.c; },
  constraints: { palette: ['chip:FA', 'chip:HA', 'xor', 'and', 'or', ...WIRING] },
  slice: { bits: 4, carryIn: 'cin', carryOut: 'cout', widths: [8, 16, 32] },
  library: { chip: 'ADD4', label: { ru: 'сумматор на 4 разряда', en: '4-bit adder' } },
};

export const addsub4Spec: ChipSpec = {
  id: 'arch.m07.addsub4',
  name: { ru: 'сумматор-вычитатель на 4 разряда', en: '4-bit adder-subtractor' },
  inputs: ports('a:4', 'b:4', 'sub'),
  outputs: ports('s:4', 'cout'),
  comb(i, o) { const r = i[2] ? subFlags(i[0], i[1], 4) : addFlags(i[0], i[1], 0, 4); o[0] = r.y; o[1] = r.f.c; },
  constraints: { palette: ['chip:ADD4', 'chip:FA', 'chip:XOR', 'chip:NOT', 'xor', 'not', 'and', 'or', 'mux', ...WIRING] },
  library: { chip: 'ADDSUB4', label: { ru: 'сумматор-вычитатель', en: 'adder-subtractor' } },
};

// ── lesson 4: fast carry ──

/** The 4-bit adder whose slowest path is at most 5 gate delays; the ripple adder of FA chips takes 9. */
export const cla4Spec: ChipSpec = {
  id: 'arch.m07.cla4',
  name: { ru: 'сумматор на 4 разряда с ускоренным переносом', en: '4-bit carry-lookahead adder' },
  inputs: ports('a:4', 'b:4', 'cin'),
  outputs: ports('s:4', 'cout'),
  comb(i, o) { const r = addFlags(i[0], i[1], i[2], 4); o[0] = r.y; o[1] = r.f.c; },
  constraints: { palette: [...GATES, ...WIRING, 'chip:FA', 'chip:HA', 'chip:XOR', 'chip:AND', 'chip:OR'], maxDelay: 5 },
  library: { chip: 'CLA4', label: { ru: 'сумматор с ускоренным переносом', en: 'carry-lookahead adder' } },
};

// ── lesson 5: the ALU ──

/**
 * One bit of an ALU: op 0 AND, 1 OR, 2 XOR, 3 the sum with the carry; binv
 * inverts b before everything, so a − b is binv = 1, cin = 1, op = 3. The
 * carry out is the carry of the sum whatever op is. The engine replicates a
 * passed slice to 32 bits (ALU1x32).
 */
export const alu1Spec: ChipSpec = {
  id: 'arch.m07.alu1',
  name: { ru: 'разряд АЛУ', en: 'ALU slice' },
  inputs: ports('a', 'b', 'cin', 'binv', 'op:2'),
  outputs: ports('y', 'cout'),
  comb(i, o) {
    const a = i[0], b = i[1] ^ i[3], c = i[2], op = i[4];
    o[0] = op === 0 ? a & b : op === 1 ? a | b : op === 2 ? a ^ b : a ^ b ^ c;
    o[1] = (a & b) | (a & c) | (b & c);
  },
  constraints: { palette: [...GATES, 'mux', ...WIRING, 'chip:FA', 'chip:HA', ...M6] },
  slice: { bits: 1, carryIn: 'cin', carryOut: 'cout', shared: ['binv', 'op'], widths: [4, 8, 16, 32] },
  library: { chip: 'ALU1', label: { ru: 'разряд АЛУ', en: 'ALU slice' }, replicate: [32] },
};

const ALU4_VECTORS: Inputs[] = ALU4_OPS.flatMap((name) => Array.from({ length: 256 }, (_, k) => ({ a: k & 15, b: k >> 4, op: opCode(name) })));

export const alu4Spec: ChipSpec = {
  id: 'arch.m07.alu4',
  name: { ru: 'четырёхразрядное АЛУ с флагами', en: '4-bit ALU with flags' },
  inputs: ports('a:4', 'b:4', 'op:4'),
  outputs: ports('y:4', 'z', 'n', 'c', 'v'),
  comb(i, o) { const f = alu4Flags(i[0], i[1], i[2]); o[0] = alu(i[0], i[1], i[2], 4); o[1] = f.z; o[2] = f.n; o[3] = f.c; o[4] = f.v; },
  tests: { exhaustive: false, vectors: ALU4_VECTORS, random: 0, edges: false },
  constraints: { palette: [...GATES, 'mux', 'decoder', ...WIRING, 'chip:ALU1', 'chip:ADD4', 'chip:ADDSUB4', 'chip:CLA4', 'chip:FA', 'chip:HA', ...M6] },
  library: { chip: 'ALU4', label: { ru: 'АЛУ на 4 разряда с флагами', en: '4-bit ALU with flags' } },
};

// ── lesson 8: the lab ──

const SHIFT_VECTORS: Inputs[] = [
  { a: 0x80000000, sh: 31, right: 1, arith: 1 }, { a: 0x80000000, sh: 31, right: 1, arith: 0 }, { a: 1, sh: 31, right: 0, arith: 0 },
  { a: 0xffffffff, sh: 0, right: 1, arith: 1 }, { a: 0x12345678, sh: 4, right: 0, arith: 1 }, { a: 0xf0000000, sh: 4, right: 1, arith: 1 },
  { a: 0x7fffffff, sh: 1, right: 1, arith: 1 }, { a: 0x00000001, sh: 16, right: 0, arith: 0 },
];

export const shift32Spec: ChipSpec = {
  id: 'arch.m07.shift32',
  name: { ru: '32-разрядный сдвигатель', en: '32-bit shifter' },
  inputs: ports('a:32', 'sh:5', 'right', 'arith'),
  outputs: ports('y:32'),
  comb(i, o) { o[0] = shift32(i[0], i[1], i[2], i[3]); },
  tests: { random: 128, vectors: SHIFT_VECTORS },
  constraints: { palette: [...GATES, 'mux', 'buf', ...WIRING] },
  library: { chip: 'SHIFT32', label: { ru: 'сдвигатель на 32 разряда', en: '32-bit shifter' } },
};

/** The edge cases of every operation: overflow, zero, the minimum negative, shifts by 0 and 31. */
export const ALU32_EDGES: Inputs[] = ALU_OPS.flatMap((o) => [
  [0x7fffffff, 1], [0x80000000, 1], [0x80000000, 0x80000000], [0, 0], [5, 5], [0xffffffff, 1], [1, 0xffffffff], [0x80000000, 31], [0x12345678, 0x24],
].map(([a, b]) => ({ a, b, op: o.code })));

export const alu32Spec: ChipSpec = {
  id: 'arch.m07.alu32',
  name: { ru: '32-разрядное АЛУ для процессора', en: '32-bit ALU for the processor' },
  inputs: ports('a:32', 'b:32', 'op:4'),
  outputs: ports('y:32', 'zero'),
  comb(i, o) { o[0] = alu(i[0], i[1], i[2], 32); o[1] = o[0] === 0 ? 1 : 0; },
  tests: { random: 256, vectors: ALU32_EDGES },
  constraints: { palette: [...GATES, 'mux', 'decoder', 'buf', ...WIRING, 'chip:ALU1x32', 'chip:SHIFT32', 'chip:ALU1', 'chip:ALU4', 'chip:ADD4', 'chip:CLA4', 'chip:FA', ...M6] },
  library: { chip: 'ALU32', label: { ru: 'АЛУ на 32 разряда', en: '32-bit ALU' } },
};

// ── the exam: blocks from a spec ──

const EXAM_PALETTE = [...GATES, 'mux', ...WIRING, 'chip:ADD4', 'chip:ADDSUB4', 'chip:CLA4', 'chip:ALU4', 'chip:FA', 'chip:HA', ...M6];

export const cmp4Spec: ChipSpec = {
  id: 'arch.m07.cmp4',
  name: { ru: 'сравнение чисел со знаком', en: 'signed comparison' },
  inputs: ports('a:4', 'b:4'),
  outputs: ports('lt', 'eq'),
  comb(i, o) { o[0] = signed(i[0], 4) < signed(i[1], 4) ? 1 : 0; o[1] = i[0] === i[1] ? 1 : 0; },
  constraints: { palette: EXAM_PALETTE },
};

export const borrow4Spec: ChipSpec = {
  id: 'arch.m07.borrow4',
  name: { ru: 'вычитатель с флагом заимствования', en: 'subtractor with a borrow flag' },
  inputs: ports('a:4', 'b:4'),
  outputs: ports('d:4', 'borrow'),
  comb(i, o) { o[0] = subFlags(i[0], i[1], 4).y; o[1] = i[0] < i[1] ? 1 : 0; },
  constraints: { palette: EXAM_PALETTE },
};

export const satinc4Spec: ChipSpec = {
  id: 'arch.m07.satinc4',
  name: { ru: 'инкрементор с насыщением', en: 'saturating incrementer' },
  inputs: ports('a:4'),
  outputs: ports('y:4'),
  comb(i, o) { o[0] = Math.min(i[0] + 1, 15); },
  constraints: { palette: EXAM_PALETTE },
};

// ── demos: circuits that already run when the page opens ──

const n = (x: number | null) => (x === null ? '?' : String(x));
const b4 = (x: number | null) => (x === null ? '????' : (x >>> 0).toString(2).padStart(4, '0'));
const h32 = (x: number | null) => (x === null ? '?' : `0x${hex(x, 32)}`);

export const HA_GATES: ChipDef = chipDef('ha-demo', ['a', 'b'], ['s', 'c'], [part('x', 'xor'), part('n', 'and')], 'a x.a; b x.b; a n.a; b n.b; x.y s; n.y c');

export const haDemo: Demo = {
  id: 'arch.m07.ha-demo',
  title: { ru: 'Сложение двух битов', en: 'Adding two bits' },
  mode: 'event',
  file: circuit('ha-demo', HA_GATES),
  watch: ['a', 'b', 's', 'c'],
  pace: 5000,
  script: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => ({
    set: { a, b },
    caption: (g: (x: string) => number | null) => ({
      ru: `Складываем ${a} + ${b} = ${a + b}, в двоичной записи ${(a + b).toString(2).padStart(2, '0')}. Исключающее ИЛИ даёт младший разряд суммы s = ${n(g('s'))}, а вентиль И даёт перенос в старший разряд c = ${n(g('c'))}.`,
      en: `We add ${a} + ${b} = ${a + b}, or ${(a + b).toString(2).padStart(2, '0')} in binary. The XOR gate gives the low digit of the sum, s = ${n(g('s'))}, and the AND gate gives the carry into the next digit, c = ${n(g('c'))}.`,
    }),
  })),
};

export const faDemo: Demo = {
  id: 'arch.m07.fa-demo',
  title: { ru: 'Полный сумматор', en: 'A full adder' },
  mode: 'event',
  file: circuit('fa-gates', FA_GATES),
  watch: ['a', 'b', 'cin', 's', 'cout'],
  pace: 5500,
  script: [0, 1, 3, 5, 7].map((k) => ({
    set: { a: k & 1, b: (k >> 1) & 1, cin: (k >> 2) & 1 },
    caption: (g: (x: string) => number | null) => {
      const a = k & 1, b = (k >> 1) & 1, c = (k >> 2) & 1, t = a + b + c;
      return {
        ru: `Складываем три бита: a = ${a}, b = ${b} и перенос из младшего разряда cin = ${c}. Сумма ${t} в двоичной записи ${t.toString(2).padStart(2, '0')}, поэтому бит суммы s = ${n(g('s'))}, а перенос в старший разряд cout = ${n(g('cout'))}.`,
        en: `We add three bits: a = ${a}, b = ${b} and the carry from the lower place cin = ${c}. The sum ${t} is ${t.toString(2).padStart(2, '0')} in binary, so the sum bit is s = ${n(g('s'))} and the carry into the next place is cout = ${n(g('cout'))}.`,
      };
    },
  })),
};

/** A 4-bit ripple adder of four full adders: the carry goes from bit 0 to bit 3. */
export const RIPPLE4: ChipDef = rippleDef(4, 'ripple4');

export const rippleDemo: Demo = {
  id: 'arch.m07.ripple-demo',
  title: { ru: 'Перенос бежит по четырём сумматорам', en: 'The carry runs through four adders' },
  mode: 'event',
  file: circuit('ripple4', RIPPLE4, FA_GATES),
  watch: ['a', 'b', 'cin', 's', 'cout'],
  pace: 6000,
  script: [[3, 1], [7, 1], [15, 1], [9, 5]].map(([a, b]) => ({
    set: { a, b, cin: 0 },
    caption: (g: (x: string) => number | null) => ({
      ru: `Складываем ${b4(a)} (${a}) и ${b4(b)} (${b}). Каждый полный сумматор ждёт перенос от соседа справа, поэтому сумма s = ${b4(g('s'))} устанавливается разряд за разрядом, а перенос из старшего разряда cout = ${n(g('cout'))}. На осциллограмме видно, как разряды меняются по очереди.`,
      en: `We add ${b4(a)} (${a}) and ${b4(b)} (${b}). Each full adder waits for the carry from its neighbour on the right, so the sum s = ${b4(g('s'))} settles digit by digit, and the carry out of the top digit is cout = ${n(g('cout'))}. The waveform shows the digits changing one after another.`,
    }),
  })),
};

/** The 4-bit adder-subtractor: b passes through XOR gates with sub, and sub is also the carry into bit 0. */
export const ADDSUB4_DEMO: ChipDef = chipDef('addsub4-demo', ['a:4', 'b:4', 'sub'], ['s:4', 'cout'],
  [part('ms', 'merge', { params: { parts: [1, 1, 1, 1] } }), part('x', 'xor', { width: 4 }), part('add', 'chip:ripple4')],
  'sub ms.a0; sub ms.a1; sub ms.a2; sub ms.a3; b x.a; ms.y x.b; a add.a; x.y add.b; sub add.cin; add.s s; add.cout cout');

export const addsubDemo: Demo = {
  id: 'arch.m07.addsub-demo',
  title: { ru: 'Вычитание на сумматоре', en: 'Subtraction on an adder' },
  mode: 'event',
  file: circuit('addsub4-demo', ADDSUB4_DEMO, RIPPLE4, FA_GATES),
  watch: ['a', 'b', 'sub', 's', 'cout'],
  pace: 6500,
  script: [[7, 2, 0], [7, 2, 1], [2, 7, 1], [5, 5, 1]].map(([a, b, sub]) => ({
    set: { a, b, sub },
    caption: (g: (x: string) => number | null) => ({
      ru: sub
        ? `sub = 1: вентили исключающего ИЛИ перевернули все разряды b = ${b4(b)} в ${b4(~b & 15)}, а sub пришёл ещё и на вход переноса. Сумматор считает ${a} + ${~b & 15} + 1, и на выходе s = ${b4(g('s'))}, то есть ${a} − ${b} по модулю 16, перенос cout = ${n(g('cout'))}.`
        : `sub = 0: вентили исключающего ИЛИ пропускают b без изменений, и сумматор складывает ${a} + ${b}: s = ${b4(g('s'))}, перенос cout = ${n(g('cout'))}.`,
      en: sub
        ? `sub = 1: the XOR gates have flipped every bit of b = ${b4(b)} into ${b4(~b & 15)}, and sub has also come into the carry input. The adder computes ${a} + ${~b & 15} + 1, and the output is s = ${b4(g('s'))}, that is ${a} − ${b} modulo 16, with carry cout = ${n(g('cout'))}.`
        : `sub = 0: the XOR gates pass b unchanged, and the adder adds ${a} + ${b}: s = ${b4(g('s'))}, carry cout = ${n(g('cout'))}.`,
    }),
  })),
};

/** The 1-bit ALU of the worked example: b inverted by binv, four results, a multiplexer picks one by op. */
export const ALU1_GATES: ChipDef = chipDef('alu1-demo', ['a', 'b', 'cin', 'binv', 'op:2'], ['y', 'cout'],
  [
    part('bx', 'xor'), part('an', 'and'), part('orr', 'or'), part('xr', 'xor'), part('sum', 'xor'),
    part('m1', 'and'), part('m2', 'and'), part('m3', 'and'), part('maj', 'or', { inputs: 3 }),
    part('mx', 'mux', { inputs: 2 }),
  ],
  `b bx.a; binv bx.b
   a an.a; bx.y an.b; a orr.a; bx.y orr.b; a xr.a; bx.y xr.b; xr.y sum.a; cin sum.b
   a m1.a; bx.y m1.b; a m2.a; cin m2.b; bx.y m3.a; cin m3.b; m1.y maj.a; m2.y maj.b; m3.y maj.c
   an.y mx.d0; orr.y mx.d1; xr.y mx.d2; sum.y mx.d3; op mx.s; mx.y y; maj.y cout`);

const OPW = [{ ru: 'И', en: 'AND' }, { ru: 'ИЛИ', en: 'OR' }, { ru: 'исключающее ИЛИ', en: 'XOR' }, { ru: 'сумму с переносом', en: 'the sum with the carry' }];

export const alu1Demo: Demo = {
  id: 'arch.m07.alu1-demo',
  title: { ru: 'Один разряд АЛУ', en: 'One bit of an ALU' },
  mode: 'event',
  file: circuit('alu1-demo', ALU1_GATES),
  watch: ['a', 'b', 'cin', 'binv', 'op', 'y', 'cout'],
  pace: 6000,
  script: [
    { a: 1, b: 1, cin: 0, binv: 0, op: 0 }, { a: 1, b: 0, cin: 0, binv: 0, op: 1 }, { a: 1, b: 1, cin: 0, binv: 0, op: 2 },
    { a: 1, b: 1, cin: 1, binv: 0, op: 3 }, { a: 1, b: 1, cin: 1, binv: 1, op: 3 },
  ].map((v) => ({
    set: v,
    caption: (g: (x: string) => number | null) => ({
      ru: `На входах a = ${v.a}, b = ${v.b}, cin = ${v.cin}, binv = ${v.binv}. Все четыре результата считаются одновременно, а мультиплексор по коду op = ${v.op} пропускает на выход ${OPW[v.op].ru}: y = ${n(g('y'))}, перенос cout = ${n(g('cout'))}.${v.binv ? ' Вход binv перевернул b, и с cin = 1 разряд вычитает.' : ''}`,
      en: `The inputs are a = ${v.a}, b = ${v.b}, cin = ${v.cin}, binv = ${v.binv}. All four results are computed at once, and the multiplexer passes ${OPW[v.op].en} to the output by the code op = ${v.op}: y = ${n(g('y'))}, carry cout = ${n(g('cout'))}.${v.binv ? ' Input binv has flipped b, and with cin = 1 the slice subtracts.' : ''}`,
    }),
  })),
};

/** The slice replicated to 32 bits by the engine, as the lab uses it. */
const ALU1X32 = (() => {
  const r = replicate('alu1-demo', { ...alu1Spec, id: 'alu1-demo' }, 32);
  return { ...r.def, id: 'alu1x32-demo' };
})();

export const sliceDemo: Demo = {
  id: 'arch.m07.slice-demo',
  title: { ru: 'Разряд АЛУ, размноженный до 32 разрядов', en: 'An ALU slice replicated to 32 bits' },
  mode: 'event',
  file: circuit('alu1x32-demo', ALU1X32, ALU1_GATES),
  watch: ['a', 'b', 'cin', 'binv', 'op', 'y', 'cout'],
  pace: 6500,
  script: [
    { a: 0x7fffffff, b: 1, cin: 0, binv: 0, op: 3 }, { a: 5, b: 7, cin: 1, binv: 1, op: 3 }, { a: 0xf0f0f0f0, b: 0xff00ff00, cin: 0, binv: 0, op: 2 },
  ].map((v) => ({
    set: v,
    caption: (g: (x: string) => number | null) => ({
      ru: `Тридцать две копии одного разряда соединены цепочкой переносов. При a = ${h32(v.a)}, b = ${h32(v.b)}, op = ${v.op}, binv = ${v.binv}, cin = ${v.cin} на выходе y = ${h32(g('y'))}, перенос из старшего разряда cout = ${n(g('cout'))}.`,
      en: `Thirty-two copies of one slice are joined by a chain of carries. With a = ${h32(v.a)}, b = ${h32(v.b)}, op = ${v.op}, binv = ${v.binv}, cin = ${v.cin} the output is y = ${h32(g('y'))}, and the carry out of the top bit is cout = ${n(g('cout'))}.`,
    }),
  })),
};

/** Four copies of the slice: the 4-bit ALU the engine makes from one checked bit. */
const ALU1X4 = (() => {
  const r = replicate('alu1-demo', { ...alu1Spec, id: 'alu1-demo' }, 4);
  return { ...r.def, id: 'alu1x4-demo' };
})();

export const alu4Demo: Demo = {
  id: 'arch.m07.alu4-demo',
  title: { ru: 'Четыре копии разряда АЛУ', en: 'Four copies of an ALU slice' },
  mode: 'event',
  file: circuit('alu1x4-demo', ALU1X4, ALU1_GATES),
  watch: ['a', 'b', 'cin', 'binv', 'op', 'y', 'cout'],
  pace: 6000,
  script: [
    { a: 6, b: 3, cin: 0, binv: 0, op: 3 }, { a: 6, b: 3, cin: 1, binv: 1, op: 3 }, { a: 6, b: 3, cin: 0, binv: 0, op: 0 }, { a: 6, b: 3, cin: 0, binv: 0, op: 2 },
  ].map((v) => ({
    set: v,
    caption: (g: (x: string) => number | null) => ({
      ru: `Четыре одинаковых разряда АЛУ стоят рядом, перенос идёт от младшего к старшему. При a = ${b4(v.a)}, b = ${b4(v.b)}, op = ${v.op}, binv = ${v.binv}, cin = ${v.cin} АЛУ выдаёт ${OPW[v.op].ru}${v.binv ? ' с перевёрнутым b, то есть разность' : ''}: y = ${b4(g('y'))}, перенос cout = ${n(g('cout'))}.`,
      en: `Four identical ALU slices stand side by side, and the carry runs from the lowest to the highest. With a = ${b4(v.a)}, b = ${b4(v.b)}, op = ${v.op}, binv = ${v.binv}, cin = ${v.cin} the ALU outputs ${OPW[v.op].en}${v.binv ? ' with b flipped, that is the difference' : ''}: y = ${b4(g('y'))}, carry cout = ${n(g('cout'))}.`,
    }),
  })),
};

/** One stage of a barrel shifter: it shifts a left by 16 places when bit 4 of sh is 1. */
const SHIFT_STAGE = chipDef('shift-stage', ['a:32', 'sh:5'], ['y:32'],
  [
    part('ss', 'split', { params: { parts: [4, 1] } }),
    part('sp', 'split', { params: { parts: [16, 16] } }),
    part('k0', 'const', { width: 16, params: { value: 0 } }),
    part('mg', 'merge', { params: { parts: [16, 16] } }),
    part('mx', 'mux', { width: 32, inputs: 1 }),
  ],
  'sh ss.a; a sp.a; k0.y mg.a0; sp.y0 mg.a1; a mx.d0; mg.y mx.d1; ss.y1 mx.s; mx.y y');

export const shiftDemo: Demo = {
  id: 'arch.m07.shift-demo',
  title: { ru: 'Одна ступень сдвигателя', en: 'One stage of a shifter' },
  mode: 'event',
  file: circuit('shift-stage', SHIFT_STAGE),
  watch: ['a', 'sh', 'y'],
  pace: 6000,
  script: [[0x00001234, 0], [0x00001234, 16], [0x00001234, 20]].map(([a, sh]) => ({
    set: { a, sh },
    caption: (g: (x: string) => number | null) => ({
      ru: `На входе a = ${h32(a)}, sh = ${sh}. Ступень смотрит только на бит 4 числа sh, он стоит ${(sh >> 4) & 1}. ${(sh >> 4) & 1 ? 'Мультиплексор выбрал провода, сдвинутые на 16 разрядов влево: младшая половина стала старшей, а снизу пришли нули.' : 'Мультиплексор пропустил a без сдвига.'} Выход y = ${h32(g('y'))}. Остальные биты sh достанутся ступеням на 8, 4, 2 и 1 разряд.`,
      en: `The input is a = ${h32(a)}, sh = ${sh}. The stage looks only at bit 4 of sh, which is ${(sh >> 4) & 1}. ${(sh >> 4) & 1 ? 'The multiplexer has chosen the wires shifted 16 places left: the low half has become the high half, and zeros have come in at the bottom.' : 'The multiplexer has passed a through unshifted.'} The output is y = ${h32(g('y'))}. The other bits of sh go to the stages of 8, 4, 2 and 1 places.`,
    }),
  })),
};

export const LOGIC_SPECS: ChipSpec[] = [
  haSpec, faSpec, add4Spec, addsub4Spec, cla4Spec, alu1Spec, alu4Spec, shift32Spec, alu32Spec,
  cmp4Spec, borrow4Spec, satinc4Spec,
];
export const LOGIC_DEMOS: Demo[] = [haDemo, faDemo, rippleDemo, addsubDemo, alu1Demo, alu4Demo, sliceDemo, shiftDemo];
