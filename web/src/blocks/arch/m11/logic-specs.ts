// The circuits of module 11 for the circuit editor: the register file of
// 8 × 32 from four of the learner's REGFILE8, the register file of 32 × 32
// from four such banks, the fetch unit, the immediate generator, the control
// unit built by hand (the Advanced path; the table of lesson 5 builds the
// same chip), and the single-cycle processor, checked by co-simulation with
// the rvlab reference (ChipSpec.cosim, engine/logic/cosim-run.ts) on the
// test programs of programs.ts: the ALU instructions in lesson 2, loads and
// stores in lesson 3, branches and jumps in lesson 4, the learner's own
// control unit in lesson 5 and the whole set in the lab. The demos run the
// reference circuits of cpu.ts with the library chips as models.

import { bi } from '../../../core/i18n';
import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { ChipModel } from '../../../engine/logic/chip';
import type { Demo } from '../../../engine/logic/demos';
import type { ChipSpec, CosimProgram, SeqStep } from '../../../engine/logic/spec';
import type { CircuitFile, PortDecl } from '../../../engine/logic/types';
import { alu } from '../m07/arith';
import { CPU_IN, CPU_OUT, CTRL_INPUTS, CTRL_OUTPUTS, ctrlChip, ctrlModel, ctrlRom, cpuDef, FETCH_ROM, fetchDef, immgenDef, immValue, rf8x32Def, shell } from './cpu';
import { ALL_PROGRAMS, ALU_PROGRAMS, MEM_PROGRAMS, P_HALF_LH, P_HALF_LHU } from './programs';

const ports = (...names: string[]): PortDecl[] => names.map((n) => { const [name, w] = n.split(':'); return w ? { name, width: Number(w) } : { name }; });
const tick = (set: Record<string, number>): SeqStep => ({ set });
const hold = (set: Record<string, number>): SeqStep => ({ set, tick: false });
const hex = (x: number | null) => (x === null ? '?' : `0x${(x >>> 0).toString(16).toUpperCase()}`);

// ── behavioural models of the learner's chips (the demos and models run them) ──

export const ALU32_MODEL: ChipModel = {
  inputs: ports('a:32', 'b:32', 'op:4'),
  outputs: ports('y:32', 'zero'),
  comb(i, o) { o[0] = alu(i[0], i[1], i[2], 32); o[1] = o[0] === 0 ? 1 : 0; },
};

export const REGFILE8_MODEL: ChipModel = {
  inputs: ports('ra:3', 'rb:3', 'wa:3', 'wd:8', 'we', 'clk'),
  outputs: ports('qa:8', 'qb:8'),
  clock: 'clk', state: 8, through: ['ra', 'rb'],
  comb(i, o, s) { o[0] = s[i[0] & 7]; o[1] = s[i[1] & 7]; },
  tick(i, s) { if (i[4]) s[i[2] & 7] = i[3] & 255; },
};

// ── lesson 2: register files ──

export const rf8x32Spec: ChipSpec = {
  id: 'arch.m11.rf8x32',
  name: bi('регистровый файл 8 × 32 из четырёх REGFILE8', 'register file 8 × 32 from four REGFILE8'),
  inputs: ports('ra:3', 'rb:3', 'wa:3', 'wd:32', 'we', 'clk'),
  outputs: ports('qa:32', 'qb:32'),
  clock: 'clk', state: 8, through: ['ra', 'rb'],
  comb(i, o, s) { o[0] = s[i[0] & 7]; o[1] = s[i[1] & 7]; },
  tick(i, s) { if (i[4]) s[i[2] & 7] = i[3] >>> 0; },
  tests: {
    sequences: [[
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => tick({ wa: k, wd: (0x11111111 * (k + 1)) >>> 0, we: 1, ra: 7 - k, rb: k })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => hold({ ra: k, rb: (k + 5) & 7 })),
      tick({ wa: 3, wd: 0xdeadbeef, we: 0, ra: 3, rb: 3 }),
      tick({ wa: 6, wd: 0x80000001, we: 1, ra: 6, rb: 2 }),
    ]],
    randomSequences: { count: 3, length: 16 },
  },
  constraints: { palette: ['chip:REGFILE8', 'split', 'merge', 'const'] },
  library: { chip: 'RF8x32', label: bi('регистровый файл 8 × 32', 'register file 8 × 32') },
};

export const regfile32Spec: ChipSpec = {
  id: 'arch.m11.regfile32',
  name: bi('регистровый файл 32 × 32, x0 всегда 0', 'register file 32 × 32, x0 always 0'),
  inputs: ports('ra:5', 'rb:5', 'wa:5', 'wd:32', 'we', 'clk'),
  outputs: ports('qa:32', 'qb:32'),
  clock: 'clk', state: 32, through: ['ra', 'rb'],
  transistors: 32 * 32 * 24,
  comb(i, o, s) { o[0] = s[i[0] & 31]; o[1] = s[i[1] & 31]; },
  tick(i, s) { if (i[4] && (i[2] & 31)) s[i[2] & 31] = i[3] >>> 0; },
  tests: {
    sequences: [[
      tick({ wa: 0, wd: 0xffffffff, we: 1, ra: 0, rb: 0 }),
      ...Array.from({ length: 32 }, (_, k) => tick({ wa: k, wd: (0x01010101 * k + 0x80000000 * (k & 1)) >>> 0, we: 1, ra: (k + 31) & 31, rb: k })),
      ...Array.from({ length: 32 }, (_, k) => hold({ ra: k, rb: 31 - k })),
      tick({ wa: 9, wd: 0x12345678, we: 0, ra: 9, rb: 0 }),
      tick({ wa: 17, wd: 0xcafef00d, we: 1, ra: 17, rb: 16 }),
    ]],
    randomSequences: { count: 3, length: 24 },
  },
  constraints: { palette: ['chip:RF8x32', 'chip:REGFILE8', 'split', 'merge', 'decoder', 'mux', 'and', 'or', 'not', 'nor', 'const', 'chip:DEC2', 'chip:MUX2', 'chip:MUX4', 'chip:AND', 'chip:OR', 'chip:NOT'] },
  library: { chip: 'REGFILE32', label: bi('регистровый файл 32 × 32', 'register file 32 × 32') },
};

export const REGFILE32_MODEL: ChipModel = regfile32Spec;

// ── lesson 1: the fetch unit ──

export const fetchSpec: ChipSpec = {
  id: 'arch.m11.fetch',
  name: bi('узел выборки команд', 'instruction fetch unit'),
  inputs: ports('clk', 'rst'),
  outputs: ports('pc:32', 'insn:32'),
  clock: 'clk', state: 1,
  comb(_i, o, s) { o[0] = s[0]; o[1] = FETCH_ROM[(s[0] >>> 2) & 15]; },
  tick(i, s) { s[0] = i[1] ? 0 : (s[0] + 4) >>> 0; },
  tests: {
    sequences: [
      [tick({ rst: 1 }), ...Array.from({ length: 18 }, () => tick({ rst: 0 })), tick({ rst: 1 }), tick({ rst: 0 }), tick({ rst: 0 })],
    ],
  },
  constraints: { palette: ['dff', 'chip:ALU32', 'const', 'split', 'merge', 'rom', 'mux'] },
};

/** The task circuit of the fetch unit: the ports and the instruction ROM with its program, fixed in place. */
export const FETCH_START: CircuitFile = circuit('FETCH', chipDef('FETCH', ['clk', 'rst'], ['pc:32', 'insn:32'], [
  part('imem', 'rom', { width: 32, params: { addr: 4, data: FETCH_ROM, fixed: true }, x: 330, y: 200 }),
], 'imem.d insn'));

// ── lesson 2: the immediate generator ──

export const IMMGEN_EDGES = [0x00000000, 0xffffffff, 0x80000000, 0x7fffffff, 0xfff00093, 0x80000fef, 0xfe000f23, 0x000ff06f].flatMap((insn) => [0, 1, 2, 3, 4].map((sel) => ({ insn, sel })));

export const immgenSpec: ChipSpec = {
  id: 'arch.m11.immgen',
  name: bi('генератор констант форматов I, S, B, U, J', 'immediate generator for formats I, S, B, U, J'),
  inputs: ports('insn:32', 'sel:3'),
  outputs: ports('imm:32'),
  comb(i, o) { o[0] = immValue(i[0], i[1]); },
  tests: { random: 160, vectors: IMMGEN_EDGES },
  constraints: { palette: ['split', 'merge', 'mux', 'const', 'chip:MUX2', 'chip:MUX4'] },
  library: { chip: 'IMMGEN', label: bi('генератор констант', 'immediate generator') },
};

/** Rows of the phone table of the immediate generator: one instruction of each format. */
export const IMMGEN_PHONE_ROWS = [
  { insn: 0xfff00093, sel: 0 }, { insn: 0x00a12423, sel: 1 }, { insn: 0xfe628ee3, sel: 2 }, { insn: 0x123452b7, sel: 3 }, { insn: 0x010000ef, sel: 4 },
];

// ── lesson 5: the control unit ──

export const ctrlSpec: ChipSpec = {
  ...ctrlModel(),
  id: 'arch.m11.ctrl',
  name: bi('блок управления однотактного процессора', 'control unit of the single-cycle processor'),
  tests: {
    exhaustive: true,
  },
  constraints: { palette: ['rom', 'split', 'merge', 'and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor', 'mux', 'decoder', 'const', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2', 'chip:AND', 'chip:OR', 'chip:NOT', 'chip:XOR'] },
  library: { chip: 'CTRL', label: bi('блок управления', 'control unit') },
};

/** The control unit the course lends for lessons 2–4, until the learner fills the table of lesson 5. */
export const CTRL0 = ctrlChip('CTRL0', ctrlRom(), bi('схема управления курса', 'the course’s control circuit'));

// ── the processor ──

const CPU_BASE = ['dff', 'mux', 'split', 'merge', 'const', 'and', 'or', 'not', 'xor', 'xnor', 'nand', 'nor', 'chip:ALU32', 'chip:REGFILE32', 'chip:IMMGEN', 'chip:CTRL', 'chip:MUX2', 'chip:MUX4'];
export const CPU_PALETTE_LENT = [...CPU_BASE, 'chip:CTRL0'];
export const CPU_PALETTE_OWN = CPU_BASE;

/** The outputs through which a single-cycle processor shows the write port of its register file. */
export const CPU_REGFILE = { we: 'rf_we', addr: 'rf_wa', data: 'rf_wd' };

function cpuSpec(id: string, name: [string, string], programs: CosimProgram[], palette: string[]): ChipSpec {
  return {
    id,
    name: bi(...name),
    inputs: ports(...CPU_IN),
    outputs: ports(...CPU_OUT),
    clock: 'clk',
    // The processor is checked by co-simulation; its own outputs are not a function the spec could give.
    comb(_i, o) { o.fill(0); },
    cosim: { programs, regfile: CPU_REGFILE, maxInstructions: 2000, dataBase: 0x1000 },
    constraints: { palette },
  };
}

export const cpuAluSpec = cpuSpec('arch.m11.cpu-alu', ['процессор: команды АЛУ, lui и auipc', 'processor: ALU instructions, lui and auipc'], ALU_PROGRAMS, CPU_PALETTE_LENT);
export const cpuMemSpec = cpuSpec('arch.m11.cpu-mem', ['процессор: загрузки и записи', 'processor: loads and stores'], MEM_PROGRAMS, CPU_PALETTE_LENT);
export const cpuBranchSpec = cpuSpec('arch.m11.cpu-branch', ['процессор: переходы', 'processor: branches and jumps'], ALL_PROGRAMS, CPU_PALETTE_LENT);
export const cpuOwnSpec = cpuSpec('arch.m11.cpu-own', ['процессор с вашим блоком управления', 'processor with your control unit'], ALL_PROGRAMS, CPU_PALETTE_OWN);
export const cpuLabSpec = cpuSpec('arch.m11.cpu-lab', ['процессор проходит все тесты', 'the processor passes every test'], [...ALL_PROGRAMS].reverse(), CPU_PALETTE_OWN);
export const cpuLhSpec = cpuSpec('arch.m11.cpu-lh', ['процессор с командой lh', 'processor with lh'], [P_HALF_LH, ...ALL_PROGRAMS], CPU_PALETTE_LENT);
export const cpuLhuSpec = cpuSpec('arch.m11.cpu-lhu', ['процессор с командой lhu', 'processor with lhu'], [P_HALF_LHU, ...ALL_PROGRAMS], CPU_PALETTE_LENT);
export const cpuFaultSpec = cpuSpec('arch.m11.cpu-fault', ['исправленный процессор', 'the repaired processor'], ALL_PROGRAMS, CPU_PALETTE_LENT);

/** The task circuit of the processor: its ports and the lent control unit (defined in the file, so it always runs). */
export const CPU_START: CircuitFile = circuit('CPU', chipDef('CPU', CPU_IN, CPU_OUT, [], []), CTRL0);

/** The faulty processor of the exam: the reference with one fault, the lent control unit, and the ports of the library chips it needs. */
export function faultyCpu(fault: 'wb-mux' | 'imm-bit' | 'no-jalr-clear'): CircuitFile {
  return circuit('CPU', cpuDef('CTRL0', fault), CTRL0);
}

// ── demos ──

const MODELS = { ALU32: ALU32_MODEL, REGFILE32: REGFILE32_MODEL, IMMGEN: immgenSpec, REGFILE8: REGFILE8_MODEL, RF8x32: rf8x32Spec };

export const fetchDemo: Demo = {
  id: 'arch.m11.fetch-demo',
  title: bi('Узел выборки: счётчик команд, сумматор +4 и память команд', 'The fetch unit: the program counter, the +4 adder and the instruction memory'),
  mode: 'cycle',
  file: circuit('FETCH', fetchDef, shell('ALU32', ALU32_MODEL, bi('АЛУ на 32 разряда', '32-bit ALU'))),
  models: { ALU32: ALU32_MODEL },
  watch: ['pc', 'insn'],
  pace: 4500,
  script: [
    { set: { rst: 1 }, tick: 1, caption: (g) => bi(`Сброс: на фронте такта регистр PC записал ноль, и память команд выдаёт слово по адресу 0: insn = ${hex(g('insn'))}.`, `Reset: on the clock edge register PC stored zero, and the instruction memory gives out the word at address 0: insn = ${hex(g('insn'))}.`) },
    ...Array.from({ length: 6 }, (_, k) => ({
      set: { rst: 0 }, tick: 1,
      caption: (g: (n: string) => number | null) => bi(`Такт ${k + 1}: сумматор прибавил 4, и PC стал ${hex(g('pc'))}. Память команд выдала следующее слово программы: insn = ${hex(g('insn'))}.`, `Clock ${k + 1}: the adder added 4, and PC became ${hex(g('pc'))}. The instruction memory gave out the next word of the program: insn = ${hex(g('insn'))}.`),
    })),
  ],
};

export const rfDemo: Demo = {
  id: 'arch.m11.rf-demo',
  title: bi('Четыре REGFILE8 хранят по байту каждого слова', 'Four REGFILE8 hold one byte of each word'),
  mode: 'cycle',
  file: circuit('RF8x32', rf8x32Def, shell('REGFILE8', REGFILE8_MODEL, bi('регистровый файл 8 × 8', 'register file 8 × 8'))),
  models: { REGFILE8: REGFILE8_MODEL },
  watch: ['qa', 'qb'],
  pace: 5000,
  script: [
    { set: { wa: 1, wd: 0x12345678, we: 1, ra: 1, rb: 0 }, tick: 1, caption: (g) => bi(`Слово 0x12345678 разрезано на четыре байта, и каждый REGFILE8 записал свой байт в регистр 1. Порт A собирает байты обратно: qa = ${hex(g('qa'))}.`, `Word 0x12345678 is cut into four bytes, and each REGFILE8 stored its byte in register 1. Port A puts the bytes back together: qa = ${hex(g('qa'))}.`) },
    { set: { wa: 5, wd: 0x80000001 }, tick: 1, caption: (g) => bi(`В регистр 5 записано 0x80000001. Порт A по-прежнему читает регистр 1: qa = ${hex(g('qa'))}.`, `Register 5 now holds 0x80000001. Port A still reads register 1: qa = ${hex(g('qa'))}.`) },
    { set: { we: 0, ra: 5, rb: 1 }, caption: (g) => bi(`Оба порта читают одновременно: qa = ${hex(g('qa'))} из регистра 5 и qb = ${hex(g('qb'))} из регистра 1.`, `Both ports read at once: qa = ${hex(g('qa'))} from register 5 and qb = ${hex(g('qb'))} from register 1.`) },
  ],
};

const RF32_DEMO_FILE = circuit('RF-DEMO', chipDef('RF-DEMO', ['ra:5', 'rb:5', 'wa:5', 'wd:32', 'we', 'clk'], ['qa:32', 'qb:32'], [part('rf', 'chip:REGFILE32')], 'ra rf.ra; rb rf.rb; wa rf.wa; wd rf.wd; we rf.we; clk rf.clk; rf.qa qa; rf.qb qb'), shell('REGFILE32', REGFILE32_MODEL, bi('регистровый файл 32 × 32', 'register file 32 × 32')));

export const rf32Demo: Demo = {
  id: 'arch.m11.rf32-demo',
  title: bi('Регистр x0 не записывается', 'Register x0 is never written'),
  mode: 'cycle',
  file: RF32_DEMO_FILE,
  models: { REGFILE32: REGFILE32_MODEL },
  watch: ['qa', 'qb'],
  pace: 5000,
  script: [
    { set: { wa: 7, wd: 42, we: 1, ra: 7, rb: 0 }, tick: 1, caption: (g) => bi(`В регистр x7 записано 42: qa = ${hex(g('qa'))}.`, `Register x7 now holds 42: qa = ${hex(g('qa'))}.`) },
    { set: { wa: 0, wd: 0xffffffff, ra: 0, rb: 7 }, tick: 1, caption: (g) => bi(`Запись в x0 пришла с we = 1, но регистровый файл её не выполнил: qa = ${hex(g('qa'))}, потому что x0 в RISC-V всегда равен нулю.`, `A write to x0 came with we = 1, but the register file did not carry it out: qa = ${hex(g('qa'))}, because x0 in RISC-V is always zero.`) },
    { set: { we: 0, wa: 31, ra: 31, rb: 7 }, caption: (g) => bi(`Регистр x31 ещё не записывали, поэтому qa = ${hex(g('qa'))}, а порт B читает x7: qb = ${hex(g('qb'))}.`, `Register x31 has not been written yet, so qa = ${hex(g('qa'))}, and port B reads x7: qb = ${hex(g('qb'))}.`) },
  ],
};

export const immgenDemo: Demo = {
  id: 'arch.m11.immgen-demo',
  title: bi('Генератор констант собирает число из полей команды', 'The immediate generator assembles a number from the fields of an instruction'),
  mode: 'cycle',
  file: circuit('IMMGEN', immgenDef),
  watch: ['insn', 'sel', 'imm'],
  pace: 5500,
  script: [
    { set: { insn: 0xfff00093, sel: 0 }, caption: (g) => bi(`Команда addi x1, x0, -1 в формате I: биты 31–20 равны 0xFFF, знаковый бит 1 размножен на старшие 20 разрядов, и imm = ${hex(g('imm'))}, то есть −1.`, `Instruction addi x1, x0, -1 in the I format: bits 31–20 are 0xFFF, the sign bit 1 is copied into the top 20 places, and imm = ${hex(g('imm'))}, that is −1.`) },
    { set: { insn: 0x00a12423, sel: 1 }, caption: (g) => bi(`Команда sw x10, 8(x2) в формате S: смещение разрезано на биты 31–25 и 11–7, генератор склеил их обратно, imm = ${hex(g('imm'))}.`, `Instruction sw x10, 8(x2) in the S format: the offset is cut into bits 31–25 and 11–7, and the generator glued them back, imm = ${hex(g('imm'))}.`) },
    { set: { insn: 0xfe628ee3, sel: 2 }, caption: (g) => bi(`Команда перехода назад в формате B: младший бит смещения всегда 0, поэтому он не хранится в команде, imm = ${hex(g('imm'))}, то есть −4.`, `A backward branch in the B format: the lowest bit of the offset is always 0, so the instruction does not store it, imm = ${hex(g('imm'))}, that is −4.`) },
    { set: { insn: 0x123452b7, sel: 3 }, caption: (g) => bi(`Команда lui x5, 0x12345 в формате U: двадцать старших битов идут на своё место, младшие двенадцать равны нулю, imm = ${hex(g('imm'))}.`, `Instruction lui x5, 0x12345 in the U format: the top twenty bits go to their place, the low twelve are zero, imm = ${hex(g('imm'))}.`) },
  ],
};

export const ctrlDemo: Demo = {
  id: 'arch.m11.ctrl-demo',
  title: bi('Блок управления: код операции выбирает строку таблицы', 'The control unit: the opcode picks a row of the table'),
  mode: 'cycle',
  file: circuit('CTRL0', CTRL0),
  watch: ['op', 'regwrite', 'memwrite', 'result'],
  pace: 5500,
  script: [
    { set: { op: 0b0110011, f3: 0, b30: 1 }, caption: (g) => bi(`Код операции 0110011 (add, sub и другие команды с регистрами): ПЗУ выдало строку, где regwrite = ${g('regwrite')}, memwrite = ${g('memwrite')}, а код операции АЛУ aluop = ${g('aluop')} собран из funct3 и бита 30, то есть вычитание.`, `Opcode 0110011 (add, sub and other register instructions): the ROM gave out the row where regwrite = ${g('regwrite')}, memwrite = ${g('memwrite')}, and the ALU operation code aluop = ${g('aluop')} is made of funct3 and bit 30, that is subtraction.`) },
    { set: { op: 0b0000011, f3: 2, b30: 0 }, caption: (g) => bi(`Код 0000011 (загрузка): regwrite = ${g('regwrite')}, АЛУ складывает адрес, а result = ${g('result')} выбирает слово из памяти.`, `Opcode 0000011 (a load): regwrite = ${g('regwrite')}, the ALU adds the address, and result = ${g('result')} picks the word from memory.`) },
    { set: { op: 0b0100011, f3: 2, b30: 0 }, caption: (g) => bi(`Код 0100011 (запись в память): regwrite = ${g('regwrite')}, memwrite = ${g('memwrite')}, генератор констант получает формат S (immsel = ${g('immsel')}).`, `Opcode 0100011 (a store): regwrite = ${g('regwrite')}, memwrite = ${g('memwrite')}, and the immediate generator gets the S format (immsel = ${g('immsel')}).`) },
  ],
};

/** The demo program of the running computer: the sum 1 + 2 + … + 6 into data word 4, then a loop in place. */
export const DEMO_PROGRAM_SOURCE = `  addi x5, x0, 0
  addi x6, x0, 1
  addi x7, x0, 6
loop:
  add  x5, x5, x6
  sw   x5, 16(x0)
  addi x6, x6, 1
  bge  x7, x6, loop
  lw   x8, 16(x0)
done:
  jal  x0, done`;
export const DEMO_PROGRAM = [0x00000293, 0x00100313, 0x00600393, 0x006282b3, 0x00502823, 0x00130313, 0xfe63dae3, 0x01002403, 0x0000006f];

/** The processor with its memories: a ROM of 32 words for the program and a RAM of 64 words for data. */
export const computerDef = chipDef('COMPUTER', ['clk', 'rst'], ['pc:32', 'insn:32', 'rd_value:32', 'mem16:32'], [
  part('cpu', 'chip:CPU'),
  part('ia', 'split', { params: { parts: [2, 5, 25] } }),
  part('imem', 'rom', { width: 32, params: { addr: 5, data: [...DEMO_PROGRAM, ...new Array(32 - DEMO_PROGRAM.length).fill(0x13)] } }),
  part('da', 'split', { params: { parts: [2, 6, 24] } }),
  part('dmem', 'ram', { width: 32, params: { addr: 6 } }),
  part('four', 'const', { width: 6, params: { value: 4 } }),
  part('peek', 'ram', { width: 32, params: { addr: 6 } }),
], [
  ['clk', 'cpu.clk'], ['rst', 'cpu.rst'],
  ['cpu.imem_addr', 'ia.a'], ['ia.y1', 'imem.a'], ['imem.d', 'cpu.imem_data'],
  ['cpu.dmem_addr', 'da.a'], ['da.y1', 'dmem.a'], ['cpu.dmem_wdata', 'dmem.din'], ['cpu.dmem_we', 'dmem.we'], ['clk', 'dmem.clk'], ['dmem.dout', 'cpu.dmem_rdata'],
  // A second RAM that takes the same writes and is always read at word 4 shows the result of the program.
  ['four.y', 'peek.a'], ['cpu.dmem_wdata', 'peek.din'], ['cpu.dmem_we', 'peek.we'], ['clk', 'peek.clk'], ['peek.dout', 'mem16'],
  ['cpu.imem_addr', 'pc'], ['imem.d', 'insn'], ['cpu.rf_wd', 'rd_value'],
]);

export const COMPUTER_FILE: CircuitFile = circuit('COMPUTER', computerDef, cpuDef('CTRL0'), CTRL0,
  shell('ALU32', ALU32_MODEL, bi('АЛУ на 32 разряда', '32-bit ALU')), shell('REGFILE32', REGFILE32_MODEL, bi('регистровый файл 32 × 32', 'register file 32 × 32')), shell('IMMGEN', immgenSpec, bi('генератор констант', 'immediate generator')));

const DEMO_TEXT = ['addi x5, x0, 0', 'addi x6, x0, 1', 'addi x7, x0, 6', 'add x5, x5, x6', 'sw x5, 16(x0)', 'addi x6, x6, 1', 'bge x7, x6, loop', 'lw x8, 16(x0)', 'jal x0, done'];

export const cpuDemo: Demo = {
  id: 'arch.m11.cpu-demo',
  title: bi('Однотактный процессор с памятью считает сумму 1 + 2 + … + 6', 'A single-cycle processor with memory computes 1 + 2 + … + 6'),
  mode: 'cycle',
  file: COMPUTER_FILE,
  models: MODELS,
  watch: ['pc', 'insn', 'rd_value', 'mem16'],
  pace: 3500,
  script: [
    { set: { rst: 1 }, tick: 1, caption: () => bi('Сброс: PC = 0, и память команд выдаёт первую команду программы, addi x5, x0, 0.', 'Reset: PC = 0, and the instruction memory gives out the first instruction of the program, addi x5, x0, 0.') },
    ...Array.from({ length: 30 }, () => ({
      set: { rst: 0 }, tick: 1,
      caption: (g: (n: string) => number | null) => {
        const pc = g('pc') ?? 0;
        const txt = DEMO_TEXT[(pc >>> 2) % DEMO_TEXT.length];
        return bi(`За один такт процессор выполнил команду и перешёл к адресу ${hex(pc)}, где стоит ${txt}. В слове памяти 16 сейчас ${g('mem16') ?? '?'}: это накопленная сумма.`, `In one clock the processor executed an instruction and moved to address ${hex(pc)}, which holds ${txt}. Memory word 16 now holds ${g('mem16') ?? '?'}: the running sum.`);
      },
    })),
  ],
};

export const LOGIC_SPECS: ChipSpec[] = [rf8x32Spec, regfile32Spec, fetchSpec, immgenSpec, ctrlSpec, cpuAluSpec, cpuMemSpec, cpuBranchSpec, cpuOwnSpec, cpuLabSpec, cpuLhSpec, cpuLhuSpec, cpuFaultSpec];
export const LOGIC_DEMOS: Demo[] = [fetchDemo, rfDemo, rf32Demo, immgenDemo, ctrlDemo, cpuDemo];
export { CTRL_INPUTS, CTRL_OUTPUTS };
