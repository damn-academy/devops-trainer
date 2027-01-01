// Reference circuits with their specs: the half and full adder, a 1-bit ALU
// slice (replicated to 4 and 32 bits), a register file of four 8-bit
// registers, an SR latch of NOR gates, a CMOS inverter, NAND and SRAM cell
// of transistors, and the 32-bit register file of the course library. They
// are the engine's own test bench and the starting material for demos.

import { chipDef, circuit, part } from './build';
import type { ChipSpec } from './spec';
import type { ChipDef, CircuitFile } from './types';

export const halfAdderSpec: ChipSpec = {
  id: 'half-adder',
  name: { ru: 'полусумматор', en: 'half adder' },
  inputs: [{ name: 'a' }, { name: 'b' }],
  outputs: [{ name: 's' }, { name: 'c' }],
  comb(i, o) { o[0] = i[0] ^ i[1]; o[1] = i[0] & i[1]; },
};

export const halfAdder = chipDef('half-adder', ['a', 'b'], ['s', 'c'], [part('x', 'xor'), part('n', 'and')], 'a x.a; b x.b; a n.a; b n.b; x.y s; n.y c');

export const fullAdderSpec: ChipSpec = {
  id: 'full-adder',
  name: { ru: 'полный сумматор', en: 'full adder' },
  inputs: [{ name: 'a' }, { name: 'b' }, { name: 'cin' }],
  outputs: [{ name: 's' }, { name: 'cout' }],
  comb(i, o) { const t = i[0] + i[1] + i[2]; o[0] = t & 1; o[1] = t >> 1; },
  slice: { bits: 1, carryIn: 'cin', carryOut: 'cout', widths: [4, 8, 16, 32] },
};

/** The full adder of two half adders and an OR gate. */
export const fullAdder = chipDef(
  'full-adder', ['a', 'b', 'cin'], ['s', 'cout'],
  [part('h1', 'chip:half-adder'), part('h2', 'chip:half-adder'), part('o', 'or')],
  'a h1.a; b h1.b; h1.s h2.a; cin h2.b; h2.s s; h1.c o.a; h2.c o.b; o.y cout',
);

/** The full adder of plain gates (five gates, three levels). */
export const fullAdderGates = chipDef(
  'full-adder', ['a', 'b', 'cin'], ['s', 'cout'],
  [part('x1', 'xor'), part('x2', 'xor'), part('a1', 'and'), part('a2', 'and'), part('o1', 'or')],
  'a x1.a; b x1.b; x1.y x2.a; cin x2.b; x2.y s; a a1.a; b a1.b; x1.y a2.a; cin a2.b; a1.y o1.a; a2.y o1.b; o1.y cout',
);

/** ALU slice: op 0 AND, 1 OR, 2 a + b + cin, 3 a − b (a + ~b + cin). */
export const alu1Spec: ChipSpec = {
  id: 'alu1',
  name: { ru: 'разряд АЛУ', en: 'ALU slice' },
  inputs: [{ name: 'a' }, { name: 'b' }, { name: 'cin' }, { name: 'op', width: 2 }],
  outputs: [{ name: 'y' }, { name: 'cout' }],
  comb(i, o) {
    const a = i[0]; const op = i[3]; const b = op === 3 ? i[1] ^ 1 : i[1]; const c = i[2];
    o[0] = op === 0 ? a & b : op === 1 ? a | b : a ^ b ^ c;
    o[1] = op >= 2 ? (a & b) | (a & c) | (b & c) : 0;
  },
  slice: { bits: 1, carryIn: 'cin', carryOut: 'cout', shared: ['op'], widths: [4, 8, 16, 32] },
};

export const alu1 = chipDef(
  'alu1', ['a', 'b', 'cin', 'op:2'], ['y', 'cout'],
  [
    part('sp', 'split', { params: { parts: [1, 1] } }),
    part('binv', 'and'), part('bx', 'xor'),
    part('an', 'and'), part('orr', 'or'), part('sum', 'xor', { inputs: 3 }),
    part('m1', 'and'), part('m2', 'and'), part('m3', 'and'), part('maj', 'or', { inputs: 3 }),
    part('mx', 'mux', { inputs: 2 }), part('cg', 'and'),
  ],
  `op sp.a; sp.y0 binv.a; sp.y1 binv.b; b bx.a; binv.y bx.b
   a an.a; bx.y an.b; a orr.a; bx.y orr.b; a sum.a; bx.y sum.b; cin sum.c
   a m1.a; bx.y m1.b; a m2.a; cin m2.b; bx.y m3.a; cin m3.b; m1.y maj.a; m2.y maj.b; m3.y maj.c
   an.y mx.d0; orr.y mx.d1; sum.y mx.d2; sum.y mx.d3; op mx.s; mx.y y
   maj.y cg.a; sp.y1 cg.b; cg.y cout`,
);

/** The 32-bit ALU written directly (as a course spec would be), the same function as 32 ripple slices. */
export const alu32Spec: ChipSpec = {
  id: 'alu32',
  name: { ru: '32-разрядное АЛУ', en: '32-bit ALU' },
  inputs: [{ name: 'a', width: 32 }, { name: 'b', width: 32 }, { name: 'cin' }, { name: 'op', width: 2 }],
  outputs: [{ name: 'y', width: 32 }, { name: 'cout' }],
  comb(i, o) {
    const a = i[0]; const op = i[3]; const b = op === 3 ? ~i[1] >>> 0 : i[1];
    if (op === 0) { o[0] = (a & b) >>> 0; o[1] = 0; return; }
    if (op === 1) { o[0] = (a | b) >>> 0; o[1] = 0; return; }
    const t = a + b + i[2];
    o[0] = t >>> 0;
    o[1] = t > 0xffffffff ? 1 : 0;
  },
};

/** Four 8-bit registers, two read ports, one write port on the clock edge. */
export const regfileSpec: ChipSpec = {
  id: 'regfile4x8',
  name: { ru: 'регистровый файл', en: 'register file' },
  inputs: [{ name: 'ra', width: 2 }, { name: 'rb', width: 2 }, { name: 'wa', width: 2 }, { name: 'wd', width: 8 }, { name: 'we' }, { name: 'clk' }],
  outputs: [{ name: 'qa', width: 8 }, { name: 'qb', width: 8 }],
  clock: 'clk',
  state: 4,
  through: ['ra', 'rb'],
  comb(i, o, s) { o[0] = s[i[0]]; o[1] = s[i[1]]; },
  tick(i, s) { if (i[4]) s[i[2]] = i[3]; },
};

export const regfile = chipDef(
  'regfile4x8', ['ra:2', 'rb:2', 'wa:2', 'wd:8', 'we', 'clk'], ['qa:8', 'qb:8'],
  [
    part('dec', 'decoder', { inputs: 2, params: { en: true } }),
    ...[0, 1, 2, 3].map((k) => part(`r${k}`, 'dff', { width: 8, params: { en: true } })),
    part('ma', 'mux', { width: 8, inputs: 2 }), part('mb', 'mux', { width: 8, inputs: 2 }),
  ],
  [
    ['wa', 'dec.s'], ['we', 'dec.en'], ['ra', 'ma.s'], ['rb', 'mb.s'], ['ma.y', 'qa'], ['mb.y', 'qb'],
    ...[0, 1, 2, 3].flatMap((k) => [[`dec.y${k}`, `r${k}.en`], ['wd', `r${k}.d`], ['clk', `r${k}.clk`], [`r${k}.q`, `ma.d${k}`], [`r${k}.q`, `mb.d${k}`]] as [string, string][]),
  ],
);

/** SR latch of two NOR gates: S sets Q to 1, R resets it, both 0 hold. */
export const srLatch = chipDef(
  'sr-latch', ['s', 'r'], ['q', 'nq'],
  [part('n1', 'nor'), part('n2', 'nor')],
  'r n1.a; n2.y n1.b; s n2.a; n1.y n2.b; n1.y q; n2.y nq',
);

/** A level-sensitive spec (no clock): the state follows the inputs after every step. */
export const srLatchSpec: ChipSpec = {
  id: 'sr-latch',
  name: { ru: 'RS-защёлка', en: 'SR latch' },
  inputs: [{ name: 's' }, { name: 'r' }],
  outputs: [{ name: 'q' }],
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { if (i[0]) s[0] = 1; else if (i[1]) s[0] = 0; },
  tests: {
    sequences: [
      [{ set: { s: 1, r: 0 } }, { set: { s: 0, r: 0 } }, { set: { s: 0, r: 1 } }, { set: { s: 0, r: 0 } }, { set: { s: 1, r: 0 } }, { set: { s: 0, r: 0 } }],
      [{ set: { s: 0, r: 1 } }, { set: { s: 0, r: 0 } }, { set: { s: 0, r: 0 } }, { set: { s: 1, r: 0 } }],
    ],
  },
};

export const dLatchSpec: ChipSpec = {
  id: 'd-latch',
  name: { ru: 'защёлка D', en: 'D latch' },
  inputs: [{ name: 'd' }, { name: 'e' }],
  outputs: [{ name: 'q' }],
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { if (i[1]) s[0] = i[0]; },
  tests: {
    sequences: [[{ set: { d: 1, e: 1 } }, { set: { d: 1, e: 0 } }, { set: { d: 0, e: 0 } }, { set: { d: 0, e: 1 } }, { set: { d: 1, e: 0 } }, { set: { d: 1, e: 1 } }, { set: { d: 0, e: 0 } }]],
  },
};

/** D latch of gates: while E is 1, Q follows D; when E drops to 0, Q keeps the last D. */
export const dLatchGates = chipDef(
  'd-latch', ['d', 'e'], ['q'],
  [part('nd', 'not'), part('a1', 'and'), part('a2', 'and'), part('l', 'chip:sr-latch')],
  'd a1.a; e a1.b; d nd.a; nd.y a2.a; e a2.b; a1.y l.s; a2.y l.r; l.q q',
);

// ── Switch level ─────────────────────────────────────────────────────────

export const cmosNot = chipDef(
  'cmos-not', ['a'], ['y'],
  [part('vdd', 'power'), part('gnd', 'ground'), part('p', 'pmos'), part('n', 'nmos')],
  'a p.g; a n.g; vdd.y p.a; p.b y; y n.a; n.b gnd.y',
);

export const cmosNand = chipDef(
  'cmos-nand', ['a', 'b'], ['y'],
  [part('vdd', 'power'), part('gnd', 'ground'), part('p1', 'pmos'), part('p2', 'pmos'), part('n1', 'nmos'), part('n2', 'nmos')],
  'a p1.g; b p2.g; a n1.g; b n2.g; vdd.y p1.a; vdd.y p2.a; p1.b y; p2.b y; y n1.a; n1.b n2.a; n2.b gnd.y',
);

/** A wrong NAND: the nMOS transistors are in parallel, so a = 1, b = 0 shorts power to ground. */
export const cmosNandBroken = chipDef(
  'cmos-nand', ['a', 'b'], ['y'],
  [part('vdd', 'power'), part('gnd', 'ground'), part('p1', 'pmos'), part('p2', 'pmos'), part('n1', 'nmos'), part('n2', 'nmos')],
  'a p1.g; b p2.g; a n1.g; b n2.g; vdd.y p1.a; vdd.y p2.a; p1.b y; p2.b y; y n1.a; n1.b gnd.y; y n2.a; n2.b gnd.y',
);

/** Six-transistor SRAM cell: two cross-coupled inverters, two strong access transistors on the word line. */
export const sram6t = chipDef(
  'sram6t', ['wl', 'bl', 'blb'], ['q', 'qb'],
  [
    part('vdd', 'power'), part('gnd', 'ground'),
    part('p1', 'pmos'), part('n1', 'nmos'), part('p2', 'pmos'), part('n2', 'nmos'),
    part('ax1', 'nmos', { params: { strength: 'strong' } }), part('ax2', 'nmos', { params: { strength: 'strong' } }),
  ],
  `qb p1.g; qb n1.g; vdd.y p1.a; p1.b q; q n1.a; n1.b gnd.y
   q p2.g; q n2.g; vdd.y p2.a; p2.b qb; qb n2.a; n2.b gnd.y
   wl ax1.g; bl ax1.a; ax1.b q; wl ax2.g; blb ax2.a; ax2.b qb`,
);

// ── Reversible ───────────────────────────────────────────────────────────

/** A reversible full adder of two Toffoli and two CNOT gates (one ancilla bit, two garbage outputs). */
export const reversibleAdder: ChipDef = {
  id: 'rev-adder',
  inputs: [{ name: 'a' }, { name: 'b' }, { name: 'c' }, { name: 'z', ancilla: 0 }],
  outputs: [{ name: 'ga', garbage: true }, { name: 'gb', garbage: true }, { name: 's' }, { name: 'cout' }],
  parts: [part('t1', 'toffoli'), part('c1', 'cnot'), part('t2', 'toffoli'), part('c2', 'cnot')],
  wires: [
    ['a', 't1.a'], ['b', 't1.b'], ['z', 't1.c'],
    ['t1.ya', 'c1.a'], ['t1.yb', 'c1.b'],
    ['c1.yb', 't2.a'], ['c', 't2.b'], ['t1.yc', 't2.c'],
    ['t2.ya', 'c2.a'], ['t2.yb', 'c2.b'],
    ['c1.ya', 'ga'], ['c2.ya', 'gb'], ['c2.yb', 's'], ['t2.yc', 'cout'],
  ],
};

// ── Library chips (behavioural only) ─────────────────────────────────────

/** 32 registers of 32 bits, x0 always reads 0: the register file of an RV32 processor. */
export const regfile32Spec: ChipSpec = {
  id: 'regfile32',
  name: { ru: 'регистровый файл RV32', en: 'RV32 register file' },
  inputs: [{ name: 'ra', width: 5 }, { name: 'rb', width: 5 }, { name: 'wa', width: 5 }, { name: 'wd', width: 32 }, { name: 'we' }, { name: 'clk' }],
  outputs: [{ name: 'qa', width: 32 }, { name: 'qb', width: 32 }],
  clock: 'clk',
  state: 32,
  through: ['ra', 'rb'],
  transistors: 32 * 32 * 24,
  comb(i, o, s) { o[0] = s[i[0]]; o[1] = s[i[1]]; },
  tick(i, s) { if (i[4] && i[2]) s[i[2]] = i[3]; },
};

export const REFERENCE_SPECS: ChipSpec[] = [halfAdderSpec, fullAdderSpec, alu1Spec, alu32Spec, regfileSpec, srLatchSpec, dLatchSpec, regfile32Spec];

/** A file with the adder family, the ALU slice and the register file. */
export function referenceFile(main = 'full-adder'): CircuitFile {
  return circuit(main, halfAdder, fullAdder, alu1, regfile, srLatch, dLatchGates);
}
