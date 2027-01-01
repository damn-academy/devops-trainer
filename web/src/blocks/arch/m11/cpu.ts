// The course processor of module 11, written in code: the control table and
// the control unit it turns into, the immediate generator, the register files
// built from the learner's REGFILE8, the fetch unit and the single-cycle
// RV32 processor with the ports of cpu.rv32.v1. The editor tasks check the
// learner's own circuits against the specs in logic-specs.ts; these circuits
// are the reference the tests run, the demos show and the models compute
// with. Every chip uses only parts a learner has by this module: primitives,
// split and merge, and the library chips ALU32, REGFILE8, REGFILE32, IMMGEN
// and CTRL.

import type { Bi } from '../../../core/i18n';
import { chipDef, part } from '../../../engine/logic/build';
import type { ChipModel } from '../../../engine/logic/chip';
import type { ChipDef, Part, Wire } from '../../../engine/logic/types';

// ── the control table ──

/** The nine kinds of instruction of the course subset and their opcodes (the texts of the table are in ctrl-text.ts). */
export const CTRL_OPCODES: Record<string, number> = {
  lui: 0b0110111, auipc: 0b0010111, jal: 0b1101111, jalr: 0b1100111, branch: 0b1100011, load: 0b0000011, store: 0b0100011, opimm: 0b0010011, op: 0b0110011,
};

/** The signals of the control word, low bits first, with their widths. */
export const CTRL_SIGNALS: { id: string; width: number }[] = [
  { id: 'regwrite', width: 1 }, { id: 'immsel', width: 3 }, { id: 'asrc', width: 2 }, { id: 'bsrc', width: 1 }, { id: 'alumode', width: 2 },
  { id: 'memwrite', width: 1 }, { id: 'result', width: 2 }, { id: 'branch', width: 1 }, { id: 'jump', width: 1 }, { id: 'jalr', width: 1 },
];

/** The reference table; null marks a signal the instruction does not use (any value works). */
export const CTRL_REF: Record<string, Record<string, number | null>> = {
  lui: { regwrite: 1, immsel: 3, asrc: 2, bsrc: 1, alumode: 0, memwrite: 0, result: 0, branch: 0, jump: 0, jalr: 0 },
  auipc: { regwrite: 1, immsel: 3, asrc: 1, bsrc: 1, alumode: 0, memwrite: 0, result: 0, branch: 0, jump: 0, jalr: 0 },
  jal: { regwrite: 1, immsel: 4, asrc: null, bsrc: null, alumode: null, memwrite: 0, result: 2, branch: 0, jump: 1, jalr: 0 },
  jalr: { regwrite: 1, immsel: 0, asrc: 0, bsrc: 1, alumode: 0, memwrite: 0, result: 2, branch: 0, jump: 0, jalr: 1 },
  branch: { regwrite: 0, immsel: 2, asrc: 0, bsrc: 0, alumode: 3, memwrite: 0, result: null, branch: 1, jump: 0, jalr: 0 },
  load: { regwrite: 1, immsel: 0, asrc: 0, bsrc: 1, alumode: 0, memwrite: 0, result: 1, branch: 0, jump: 0, jalr: 0 },
  store: { regwrite: 0, immsel: 1, asrc: 0, bsrc: 1, alumode: 0, memwrite: 1, result: null, branch: 0, jump: 0, jalr: 0 },
  opimm: { regwrite: 1, immsel: 0, asrc: 0, bsrc: 1, alumode: 2, memwrite: 0, result: 0, branch: 0, jump: 0, jalr: 0 },
  op: { regwrite: 1, immsel: null, asrc: 0, bsrc: 0, alumode: 1, memwrite: 0, result: 0, branch: 0, jump: 0, jalr: 0 },
};

/** Bit offsets of the signals in the word of the control ROM (low bits first, the order of CTRL_SIGNALS). */
export const CTRL_BITS: Record<string, number> = (() => {
  let off = 0;
  return Object.fromEntries(CTRL_SIGNALS.map((c) => { const at = off; off += c.width; return [c.id, at]; }));
})();
export const CTRL_WORD_BITS = CTRL_SIGNALS.reduce((a, c) => a + c.width, 0);

/** A table as a control word per row (unused signals become 0). */
export function ctrlWord(values: Record<string, number | null>): number {
  let w = 0;
  for (const c of CTRL_SIGNALS) w |= ((values[c.id] ?? 0) & ((1 << c.width) - 1)) << CTRL_BITS[c.id];
  return w >>> 0;
}

/** The 32 words of the control ROM, addressed by opcode bits 6–2; unknown opcodes write nothing. */
export function ctrlRom(table: Record<string, Record<string, number | null>> = CTRL_REF): number[] {
  const rom = new Array<number>(32).fill(0);
  for (const [id, opcode] of Object.entries(CTRL_OPCODES)) rom[(opcode >> 2) & 31] = ctrlWord(table[id] ?? {});
  return rom;
}

/** The ALU operation code for a mode of the table, funct3 and bit 30 (the fixed logic inside CTRL). */
export function aluOpFor(mode: number, f3: number, b30: number): number {
  switch (mode & 3) {
    case 0: return 0;
    case 1: return (b30 << 3) | f3;
    case 2: return ((f3 === 5 ? b30 : 0) << 3) | f3;
    default: return f3 & 4 ? (f3 & 2 ? 0b0011 : 0b0010) : 0b1000;
  }
}

export const CTRL_OUTPUTS = ['regwrite', 'immsel:3', 'asrc:2', 'bsrc', 'aluop:4', 'memwrite', 'result:2', 'branch', 'jump', 'jalr'];
export const CTRL_INPUTS = ['op:7', 'f3:3', 'b30'];

/** What the control unit outputs for an opcode, funct3 and bit 30, from a ROM of `ctrlRom`. */
export function ctrlOut(rom: number[], op: number, f3: number, b30: number): Record<string, number> {
  const w = rom[(op >> 2) & 31];
  const get = (id: string) => (w >>> CTRL_BITS[id]) & ((1 << CTRL_SIGNALS.find((c) => c.id === id)!.width) - 1);
  return { regwrite: get('regwrite'), immsel: get('immsel'), asrc: get('asrc'), bsrc: get('bsrc'), aluop: aluOpFor(get('alumode'), f3, b30), memwrite: get('memwrite'), result: get('result'), branch: get('branch'), jump: get('jump'), jalr: get('jalr') };
}

/** The behavioural model of the control unit (the spec of CTRL and CTRL0). */
export function ctrlModel(rom = ctrlRom()): ChipModel {
  return {
    inputs: CTRL_INPUTS.map(port),
    outputs: CTRL_OUTPUTS.map(port),
    comb(i, o) {
      const x = ctrlOut(rom, i[0], i[1], i[2]);
      o[0] = x.regwrite; o[1] = x.immsel; o[2] = x.asrc; o[3] = x.bsrc; o[4] = x.aluop; o[5] = x.memwrite; o[6] = x.result; o[7] = x.branch; o[8] = x.jump; o[9] = x.jalr;
    },
  };
}

function port(s: string) { const [name, w] = s.split(':'); return w ? { name, width: Number(w) } : { name }; }

/**
 * The control unit as a circuit: a ROM of 32 words addressed by opcode bits
 * 6–2 holds the control word of the table, a splitter hands out its fields,
 * and a small fixed circuit turns the ALU mode, funct3 and bit 30 into the
 * operation code of ALU32. This is what the engine builds from the learner's
 * table (lesson arch.control-unit).
 */
export function ctrlChip(id: string, rom = ctrlRom(), name?: Bi): ChipDef {
  const W = CTRL_SIGNALS.map((c) => c.width);
  const parts: Part[] = [
    part('opsp', 'split', { params: { parts: [2, 5] } }),
    part('rom', 'rom', { width: CTRL_WORD_BITS, params: { addr: 5, data: rom } }),
    part('fields', 'split', { params: { parts: W } }),
    part('f3sp', 'split', { params: { parts: [1, 1, 1] } }),
    part('nf1', 'not'), part('nf2', 'not'),
    part('is5', 'and', { inputs: 3 }),
    part('sh', 'and'),
    part('lt', 'and'),
    part('z1', 'const', { params: { value: 0 } }),
    part('z4', 'const', { width: 4, params: { value: 0 } }),
    part('mR', 'merge', { params: { parts: [3, 1] } }),
    part('mI', 'merge', { params: { parts: [3, 1] } }),
    part('mB', 'merge', { params: { parts: [1, 1, 1, 1] } }),
    part('opmux', 'mux', { width: 4, inputs: 2 }),
  ];
  const fieldOut = (k: number) => `fields.y${k}`;
  const wires: Wire[] = [
    ['op', 'opsp.a'], ['opsp.y1', 'rom.a'], ['rom.d', 'fields.a'],
    [fieldOut(0), 'regwrite'], [fieldOut(1), 'immsel'], [fieldOut(2), 'asrc'], [fieldOut(3), 'bsrc'], [fieldOut(4), 'opmux.s'],
    [fieldOut(5), 'memwrite'], [fieldOut(6), 'result'], [fieldOut(7), 'branch'], [fieldOut(8), 'jump'], [fieldOut(9), 'jalr'],
    ['f3', 'f3sp.a'],
    ['f3sp.y1', 'nf1.a'], ['f3sp.y2', 'nf2.a'],
    ['f3sp.y0', 'is5.a'], ['nf1.y', 'is5.b'], ['f3sp.y2', 'is5.c'],
    ['b30', 'sh.a'], ['is5.y', 'sh.b'],
    ['f3sp.y2', 'lt.a'], ['f3sp.y1', 'lt.b'],
    ['z4.y', 'opmux.d0'],
    ['f3', 'mR.a0'], ['b30', 'mR.a1'], ['mR.y', 'opmux.d1'],
    ['f3', 'mI.a0'], ['sh.y', 'mI.a1'], ['mI.y', 'opmux.d2'],
    ['lt.y', 'mB.a0'], ['f3sp.y2', 'mB.a1'], ['z1.y', 'mB.a2'], ['nf2.y', 'mB.a3'], ['mB.y', 'opmux.d3'],
    ['opmux.y', 'aluop'],
  ];
  const d = chipDef(id, CTRL_INPUTS, CTRL_OUTPUTS, parts, wires);
  return name ? { ...d, name } : d;
}

// ── the immediate generator ──

/** The immediate of instruction `insn` in format `sel` (0 I, 1 S, 2 B, 3 U, 4 J; other values give 0). */
export function immValue(insn: number, sel: number): number {
  const x = insn | 0;
  switch (sel & 7) {
    case 0: return (x >> 20) >>> 0;
    case 1: return (((x >> 25) << 5) | ((x >>> 7) & 31)) >>> 0;
    case 2: return (((x >> 31) << 12) | (((x >>> 7) & 1) << 11) | (((x >>> 25) & 63) << 5) | (((x >>> 8) & 15) << 1)) >>> 0;
    case 3: return (x & 0xfffff000) >>> 0;
    case 4: return (((x >> 31) << 20) | (((x >>> 12) & 255) << 12) | (((x >>> 20) & 1) << 11) | (((x >>> 21) & 1023) << 1)) >>> 0;
    default: return 0;
  }
}

/** The immediate generator from splitters, mergers and one multiplexer (the reference of the task in lesson 2). */
export const immgenDef: ChipDef = chipDef('IMMGEN', ['insn:32', 'sel:3'], ['imm:32'], [
  // insn, low bits first: 0–6 opcode, 7, 8–11, 12–14, 15–19, 20, 21–24, 25–30, 31
  part('f', 'split', { params: { parts: [7, 1, 4, 3, 5, 1, 4, 6, 1] } }),
  part('z0', 'const', { width: 20, params: { value: 0 } }),
  part('z1', 'const', { width: 20, params: { value: 0xfffff } }),
  part('sx', 'mux', { width: 20 }),
  part('sx12', 'split', { params: { parts: [12, 8] } }),
  part('zero1', 'const', { params: { value: 0 } }),
  part('zero12', 'const', { width: 12, params: { value: 0 } }),
  part('zero32', 'const', { width: 32, params: { value: 0 } }),
  part('iI', 'merge', { params: { parts: [1, 4, 6, 1, 20] } }),
  part('iS', 'merge', { params: { parts: [1, 4, 6, 1, 20] } }),
  part('iB', 'merge', { params: { parts: [1, 4, 6, 1, 20] } }),
  part('iU', 'merge', { params: { parts: [12, 3, 5, 1, 4, 6, 1] } }),
  part('iJ', 'merge', { params: { parts: [1, 4, 6, 1, 3, 5, 12] } }),
  part('out', 'mux', { width: 32, inputs: 3 }),
], [
  ['insn', 'f.a'],
  ['z0.y', 'sx.d0'], ['z1.y', 'sx.d1'], ['f.y8', 'sx.s'], ['sx.y', 'sx12.a'],
  ['f.y5', 'iI.a0'], ['f.y6', 'iI.a1'], ['f.y7', 'iI.a2'], ['f.y8', 'iI.a3'], ['sx.y', 'iI.a4'],
  ['f.y1', 'iS.a0'], ['f.y2', 'iS.a1'], ['f.y7', 'iS.a2'], ['f.y8', 'iS.a3'], ['sx.y', 'iS.a4'],
  ['zero1.y', 'iB.a0'], ['f.y2', 'iB.a1'], ['f.y7', 'iB.a2'], ['f.y1', 'iB.a3'], ['sx.y', 'iB.a4'],
  ['zero12.y', 'iU.a0'], ['f.y3', 'iU.a1'], ['f.y4', 'iU.a2'], ['f.y5', 'iU.a3'], ['f.y6', 'iU.a4'], ['f.y7', 'iU.a5'], ['f.y8', 'iU.a6'],
  ['zero1.y', 'iJ.a0'], ['f.y6', 'iJ.a1'], ['f.y7', 'iJ.a2'], ['f.y5', 'iJ.a3'], ['f.y3', 'iJ.a4'], ['f.y4', 'iJ.a5'], ['sx12.y0', 'iJ.a6'],
  ['iI.y', 'out.d0'], ['iS.y', 'out.d1'], ['iB.y', 'out.d2'], ['iU.y', 'out.d3'], ['iJ.y', 'out.d4'], ['zero32.y', 'out.d5'], ['zero32.y', 'out.d6'], ['zero32.y', 'out.d7'],
  ['sel', 'out.s'], ['out.y', 'imm'],
]);

// ── register files from the learner's REGFILE8 ──

/** Eight registers of 32 bits: four REGFILE8, one per byte, share the addresses. */
export const rf8x32Def: ChipDef = chipDef('RF8x32', ['ra:3', 'rb:3', 'wa:3', 'wd:32', 'we', 'clk'], ['qa:32', 'qb:32'], [
  part('b0', 'chip:REGFILE8'), part('b1', 'chip:REGFILE8'), part('b2', 'chip:REGFILE8'), part('b3', 'chip:REGFILE8'),
  part('wsp', 'split', { params: { parts: [8, 8, 8, 8] } }),
  part('ma', 'merge', { params: { parts: [8, 8, 8, 8] } }),
  part('mb', 'merge', { params: { parts: [8, 8, 8, 8] } }),
], [
  ['wd', 'wsp.a'],
  ...[0, 1, 2, 3].flatMap((k): Wire[] => [['ra', `b${k}.ra`], ['rb', `b${k}.rb`], ['wa', `b${k}.wa`], ['we', `b${k}.we`], ['clk', `b${k}.clk`], [`wsp.y${k}`, `b${k}.wd`], [`b${k}.qa`, `ma.a${k}`], [`b${k}.qb`, `mb.a${k}`]]),
  ['ma.y', 'qa'], ['mb.y', 'qb'],
]);

/**
 * 32 registers of 32 bits: four RF8x32 banks chosen by the top two address
 * bits. Register x0 is never written (the write enable is cut when wa = 0),
 * so it always reads 0.
 */
export const regfile32Def: ChipDef = chipDef('REGFILE32', ['ra:5', 'rb:5', 'wa:5', 'wd:32', 'we', 'clk'], ['qa:32', 'qb:32'], [
  part('k0', 'chip:RF8x32'), part('k1', 'chip:RF8x32'), part('k2', 'chip:RF8x32'), part('k3', 'chip:RF8x32'),
  part('sa', 'split', { params: { parts: [3, 2] } }), part('sb', 'split', { params: { parts: [3, 2] } }), part('sw', 'split', { params: { parts: [3, 2] } }),
  part('wab', 'split', { params: { parts: [1, 1, 1, 1, 1] } }),
  part('nz', 'or', { inputs: 5 }),
  part('go', 'and'),
  part('dec', 'decoder', { inputs: 2, params: { en: true } }),
  part('ma', 'mux', { width: 32, inputs: 2 }), part('mb', 'mux', { width: 32, inputs: 2 }),
], [
  ['ra', 'sa.a'], ['rb', 'sb.a'], ['wa', 'sw.a'], ['wa', 'wab.a'],
  ...[0, 1, 2, 3, 4].map((k): Wire => [`wab.y${k}`, `nz.${'abcde'[k]}`]),
  ['we', 'go.a'], ['nz.y', 'go.b'],
  ['sw.y1', 'dec.s'], ['go.y', 'dec.en'],
  ...[0, 1, 2, 3].flatMap((k): Wire[] => [['sa.y0', `k${k}.ra`], ['sb.y0', `k${k}.rb`], ['sw.y0', `k${k}.wa`], ['wd', `k${k}.wd`], ['clk', `k${k}.clk`], [`dec.y${k}`, `k${k}.we`], [`k${k}.qa`, `ma.d${k}`], [`k${k}.qb`, `mb.d${k}`]]),
  ['sa.y1', 'ma.s'], ['sb.y1', 'mb.s'],
  ['ma.y', 'qa'], ['mb.y', 'qb'],
]);

// ── the fetch unit of lesson 1 ──

/** The program the fetch unit of lesson 1 holds in its ROM: 16 words, a loop back to 0 at the end. */
export const FETCH_ROM: number[] = [
  0x00500293, 0x00700313, 0x006283b3, 0x40628e33, 0x00129e93, 0x0062cf33, 0x0072a023, 0x0002af83,
  0x00128293, 0xfe62cee3, 0x00000013, 0x00000013, 0x00000013, 0x00000013, 0x00000013, 0xfc5ff06f,
];

/** PC register with synchronous reset, the learner's ALU32 as the +4 adder, and the instruction ROM. */
export const fetchDef: ChipDef = chipDef('FETCH', ['clk', 'rst'], ['pc:32', 'insn:32'], [
  part('pc', 'dff', { width: 32, params: { rst: true } }),
  part('add', 'chip:ALU32'),
  part('four', 'const', { width: 32, params: { value: 4 } }),
  part('opadd', 'const', { width: 4, params: { value: 0 } }),
  part('ps', 'split', { params: { parts: [2, 4, 26] } }),
  part('imem', 'rom', { width: 32, params: { addr: 4, data: FETCH_ROM, fixed: true } }),
], 'clk pc.clk; rst pc.rst; pc.q add.a; four.y add.b; opadd.y add.op; add.y pc.d; pc.q ps.a; ps.y1 imem.a; imem.d insn; pc.q pc');

// ── the processor ──

export const CPU_IN = ['clk', 'rst', 'imem_data:32', 'dmem_rdata:32'];
export const CPU_OUT = ['imem_addr:32', 'dmem_addr:32', 'dmem_wdata:32', 'dmem_we', 'dmem_size:2', 'rf_we', 'rf_wa:5', 'rf_wd:32'];

/**
 * The single-cycle processor of the course subset of RV32I from the
 * learner's chips: PC register, two ALU32 as adders (PC + 4 and PC + imm),
 * CTRL, REGFILE32, IMMGEN, ALU32, the load extension, the result
 * multiplexer and the next-PC multiplexer with the branch decision.
 * `fault` plants one of the faults of the exam.
 */
export function cpuDef(ctrl = 'CTRL', fault?: 'wb-mux' | 'imm-bit' | 'no-jalr-clear'): ChipDef {
  const parts: Part[] = [
    part('pc', 'dff', { width: 32, params: { rst: true } }),
    part('add4', 'chip:ALU32'), part('addt', 'chip:ALU32'), part('alu', 'chip:ALU32'),
    part('four', 'const', { width: 32, params: { value: 4 } }),
    part('opadd', 'const', { width: 4, params: { value: 0 } }),
    part('zero', 'const', { width: 32, params: { value: 0 } }),
    part('fld', 'split', { params: { parts: [7, 5, 3, 5, 5, 7] } }),
    part('f7', 'split', { params: { parts: [5, 1, 1] } }),
    part('f3b', 'split', { params: { parts: [1, 1, 1] } }),
    part('f3lo', 'split', { params: { parts: [2, 1] } }),
    part('ctrl', `chip:${ctrl}`),
    part('rf', 'chip:REGFILE32'),
    part('imm', 'chip:IMMGEN'),
    part('amux', 'mux', { width: 32, inputs: 2 }),
    part('bmux', 'mux', { width: 32 }),
    // the load extension: lb with the sign, lbu with zeros, lw the whole word
    part('ldb', 'split', { params: { parts: [8, 24] } }),
    part('ld7', 'split', { params: { parts: [7, 1] } }),
    part('hi0', 'const', { width: 24, params: { value: 0 } }),
    part('hi1', 'const', { width: 24, params: { value: 0xffffff } }),
    part('sgn', 'mux', { width: 24 }),
    part('sext', 'merge', { params: { parts: [8, 24] } }),
    part('zext', 'merge', { params: { parts: [8, 24] } }),
    part('lsel', 'merge', { params: { parts: [1, 1] } }),
    part('ld', 'mux', { width: 32, inputs: 2 }),
    part('res', 'mux', { width: 32, inputs: 2 }),
    // the branch decision and the next PC
    part('y0', 'split', { params: { parts: [1, 31] } }),
    part('cond', 'mux'),
    part('neq', 'xor'),
    part('take', 'and'),
    part('go', 'or'),
    part('psel', 'merge', { params: { parts: [1, 1] } }),
    part('z1', 'const', { params: { value: 0 } }),
    part('jr', 'merge', { params: { parts: [1, 31] } }),
    part('next', 'mux', { width: 32, inputs: 2 }),
  ];
  const wires: Wire[] = [
    ['clk', 'pc.clk'], ['rst', 'pc.rst'], ['next.y', 'pc.d'], ['pc.q', 'imem_addr'],
    ['pc.q', 'add4.a'], ['four.y', 'add4.b'], ['opadd.y', 'add4.op'],
    ['pc.q', 'addt.a'], ['imm.imm', 'addt.b'], ['opadd.y', 'addt.op'],
    ['imem_data', 'fld.a'], ['fld.y5', 'f7.a'], ['fld.y2', 'f3b.a'], ['fld.y2', 'f3lo.a'],
    ['fld.y0', 'ctrl.op'], ['fld.y2', 'ctrl.f3'], ['f7.y1', 'ctrl.b30'],
    ['fld.y3', 'rf.ra'], ['fld.y4', 'rf.rb'], ['fld.y1', 'rf.wa'], ['ctrl.regwrite', 'rf.we'], ['clk', 'rf.clk'], ['res.y', 'rf.wd'],
    ['imem_data', 'imm.insn'], ['ctrl.immsel', 'imm.sel'],
    ['rf.qa', 'amux.d0'], ['pc.q', 'amux.d1'], ['zero.y', 'amux.d2'], ['zero.y', 'amux.d3'], ['ctrl.asrc', 'amux.s'],
    ['rf.qb', 'bmux.d0'], [fault === 'imm-bit' ? 'zero.y' : 'imm.imm', 'bmux.d1'], ['ctrl.bsrc', 'bmux.s'],
    ['amux.y', 'alu.a'], ['bmux.y', 'alu.b'], ['ctrl.aluop', 'alu.op'],
    ['dmem_rdata', 'ldb.a'], ['ldb.y0', 'ld7.a'], ['hi0.y', 'sgn.d0'], ['hi1.y', 'sgn.d1'], ['ld7.y1', 'sgn.s'],
    ['ldb.y0', 'sext.a0'], ['sgn.y', 'sext.a1'], ['ldb.y0', 'zext.a0'], ['hi0.y', 'zext.a1'],
    ['f3b.y1', 'lsel.a0'], ['f3b.y2', 'lsel.a1'],
    ['sext.y', 'ld.d0'], ['dmem_rdata', 'ld.d1'], ['zext.y', 'ld.d2'], ['dmem_rdata', 'ld.d3'], ['lsel.y', 'ld.s'],
    [fault === 'wb-mux' ? 'dmem_rdata' : 'alu.y', 'res.d0'], ['ld.y', 'res.d1'], ['add4.y', 'res.d2'], ['add4.y', 'res.d3'], ['ctrl.result', 'res.s'],
    ['alu.y', 'y0.a'], ['alu.zero', 'cond.d0'], ['y0.y0', 'cond.d1'], ['f3b.y2', 'cond.s'],
    ['cond.y', 'neq.a'], ['f3b.y0', 'neq.b'], ['ctrl.branch', 'take.a'], ['neq.y', 'take.b'],
    ['ctrl.jump', 'go.a'], ['take.y', 'go.b'], ['go.y', 'psel.a0'], ['ctrl.jalr', 'psel.a1'],
    [fault === 'no-jalr-clear' ? 'y0.y0' : 'z1.y', 'jr.a0'], ['y0.y1', 'jr.a1'],
    ['add4.y', 'next.d0'], ['addt.y', 'next.d1'], ['jr.y', 'next.d2'], ['jr.y', 'next.d3'], ['psel.y', 'next.s'],
    ['alu.y', 'dmem_addr'], ['rf.qb', 'dmem_wdata'], ['ctrl.memwrite', 'dmem_we'], ['f3lo.y0', 'dmem_size'],
    ['ctrl.regwrite', 'rf_we'], ['fld.y1', 'rf_wa'], ['res.y', 'rf_wd'],
  ];
  return chipDef('CPU', CPU_IN, CPU_OUT, parts, wires);
}

/** A chip declared by its ports only, for a file whose chip runs as a behavioural model (demos, models). */
export function shell(id: string, m: ChipModel, name?: Bi): ChipDef {
  return { id, inputs: m.inputs, outputs: m.outputs, parts: [], wires: [], ...(name ? { name } : {}) };
}
