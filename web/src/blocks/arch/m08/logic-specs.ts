// The circuits of module 8 for the circuit editor (engine/logic/editor): the
// D latch of NAND gates, the edge-triggered D flip-flop of two latches, the
// 4-bit register with write enable, the 4-bit counter with reset, the
// recogniser of the sequence 1011, the register file of eight 8-bit
// registers with two read ports, the SRAM cell of transistors, the traffic
// light of the lab and the machines of the exam. Sequential specs are
// checked by clock sequences: the engine sets the inputs, gives a clock
// edge and compares the outputs after every period. A step with `high`
// changes inputs while the clock is high, which tells a flip-flop from a
// latch. Specs with `library` put a passed chip into the learner's library,
// so module 11 gets DLATCH, DFF, REG4, CNT4 and REGFILE8 as parts.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import type { ChipSpec, SeqStep } from '../../../engine/logic/spec';
import type { CircuitFile, PortDecl } from '../../../engine/logic/types';

const ports = (...names: string[]): PortDecl[] => names.map((n) => { const [name, w] = n.split(':'); return w ? { name, width: Number(w) } : { name }; });
const tick = (set: Record<string, number>, high?: Record<string, number>): SeqStep => ({ set, ...(high ? { high } : {}) });
const hold = (set: Record<string, number>): SeqStep => ({ set, tick: false });

// ── lesson 1: the D latch ──

/** While e is 1, q follows d; when e drops to 0, q keeps the last d. A level-sensitive spec: no clock. */
export const dlatchSpec: ChipSpec = {
  id: 'arch.m08.dlatch',
  name: { ru: 'защёлка D из НЕ-И', en: 'D latch of NAND gates' },
  inputs: ports('d', 'e'),
  outputs: ports('q'),
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { if (i[1]) s[0] = i[0]; },
  tests: {
    // d and e never change in the same step: that is a race the lesson shows on the RS model, not a test.
    sequences: [
      [{ set: { d: 1, e: 1 } }, { set: { d: 0 } }, { set: { d: 1 } }, { set: { e: 0 } }, { set: { d: 0 } }, { set: { d: 1 } }, { set: { d: 0 } }, { set: { e: 1 } }, { set: { e: 0 } }, { set: { d: 1 } }],
      [{ set: { d: 0, e: 1 } }, { set: { e: 0 } }, { set: { d: 1 } }, { set: { e: 1 } }, { set: { e: 0 } }, { set: { d: 0 } }, { set: { e: 1 } }, { set: { d: 1 } }, { set: { e: 0 } }],
    ],
  },
  constraints: { palette: ['nand'], maxFanIn: 2 },
  library: { chip: 'DLATCH', label: { ru: 'защёлка D', en: 'D latch' } },
};

// ── lesson 2: the D flip-flop ──

/** q takes d on the rising edge of clk and keeps it for the whole period, whatever d does meanwhile. */
export const dffSpec: ChipSpec = {
  id: 'arch.m08.dff',
  name: { ru: 'триггер D по фронту', en: 'edge-triggered D flip-flop' },
  inputs: ports('d', 'clk'),
  outputs: ports('q'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { s[0] = i[0]; },
  tests: {
    sequences: [
      [tick({ d: 1 }), tick({ d: 0 }), hold({ d: 1 }), tick({ d: 1 }), hold({ d: 0 }), hold({ d: 1 }), tick({ d: 0 }), tick({ d: 0 })],
      // While the clock is high, d changes: a latch open on the high clock lets the change through, a flip-flop does not.
      [tick({ d: 1 }, { d: 0 }), tick({ d: 0 }, { d: 1 }), tick({ d: 1 }, { d: 0 }), hold({ d: 1 }), tick({ d: 1 }, { d: 0 })],
    ],
  },
  constraints: { palette: ['nand', 'not', 'and', 'or', 'nor', 'chip:DLATCH'] },
  library: { chip: 'DFF', label: { ru: 'триггер D', en: 'D flip-flop' } },
};

// ── lesson 3: the register and the counter ──

/** Four flip-flops with one write enable: on the edge, q takes d only when we is 1. */
export const reg4Spec: ChipSpec = {
  id: 'arch.m08.reg4',
  name: { ru: 'регистр на 4 бита с разрешением записи', en: '4-bit register with write enable' },
  inputs: ports('d:4', 'we', 'clk'),
  outputs: ports('q:4'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { if (i[1]) s[0] = i[0] & 15; },
  tests: {
    sequences: [
      [tick({ d: 9, we: 1 }), tick({ d: 6, we: 0 }), tick({ d: 3, we: 0 }), tick({ d: 3, we: 1 }), hold({ d: 12 }), tick({ d: 15, we: 1 }), tick({ d: 0, we: 0 }), tick({ d: 0, we: 1 })],
    ],
    randomSequences: { count: 3, length: 12 },
  },
  constraints: { palette: ['dff', 'mux', 'and', 'or', 'not', 'nand', 'nor', 'split', 'merge', 'chip:DFF', 'chip:MUX2'] },
  library: { chip: 'REG4', label: { ru: 'регистр на 4 бита', en: '4-bit register' } },
};

/** Counts clock edges from 0 to 15 and over to 0; rst = 1 on an edge sets 0 (a synchronous reset). */
export const cnt4Spec: ChipSpec = {
  id: 'arch.m08.cnt4',
  name: { ru: 'счётчик на 4 бита со сбросом', en: '4-bit counter with reset' },
  inputs: ports('rst', 'clk'),
  outputs: ports('q:4'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; },
  tick(i, s) { s[0] = i[0] ? 0 : (s[0] + 1) & 15; },
  tests: {
    sequences: [
      Array.from({ length: 18 }, () => tick({ rst: 0 })),
      [tick({ rst: 0 }), tick({ rst: 0 }), tick({ rst: 0 }), tick({ rst: 1 }), tick({ rst: 0 }), tick({ rst: 0 }), tick({ rst: 1 }), tick({ rst: 1 }), tick({ rst: 0 })],
    ],
    randomSequences: { count: 2, length: 20 },
  },
  constraints: { palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'mux', 'const', 'split', 'merge', 'chip:DFF', 'chip:REG4', 'chip:MUX2', 'chip:XOR', 'chip:HA', 'chip:FA', 'chip:ADD4'] },
  library: { chip: 'CNT4', label: { ru: 'счётчик на 4 бита', en: '4-bit counter' } },
};

// ── lesson 4: finite state machines ──

/** Moore machine: y = 1 for one period after the input bits x, read on the edges, were 1, 0, 1, 1 (overlaps count). */
export const seq1011Spec: ChipSpec = {
  id: 'arch.m08.seq1011',
  name: { ru: 'распознаватель последовательности 1011', en: 'recogniser of the sequence 1011' },
  inputs: ports('x', 'clk'),
  outputs: ports('y'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { o[0] = s[0] === 0b1011 ? 1 : 0; },
  tick(i, s) { s[0] = ((s[0] << 1) | i[0]) & 15; },
  tests: {
    sequences: [
      [1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1].map((x) => tick({ x })),
      [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1].map((x) => tick({ x })),
    ],
    randomSequences: { count: 3, length: 20 },
  },
  constraints: { palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'mux', 'split', 'merge', 'const', 'chip:DFF', 'chip:REG4'] },
};

// ── lesson 5: the register file ──

/** Eight 8-bit registers: wd goes into register wa on the edge when we = 1; qa and qb show registers ra and rb at once. */
export const regfile8Spec: ChipSpec = {
  id: 'arch.m08.regfile8',
  name: { ru: 'регистровый файл 8 × 8 с двумя портами чтения', en: 'register file 8 × 8 with two read ports' },
  inputs: ports('ra:3', 'rb:3', 'wa:3', 'wd:8', 'we', 'clk'),
  outputs: ports('qa:8', 'qb:8'),
  clock: 'clk',
  state: 8,
  through: ['ra', 'rb'],
  comb(i, o, s) { o[0] = s[i[0] & 7]; o[1] = s[i[1] & 7]; },
  tick(i, s) { if (i[4]) s[i[2] & 7] = i[3] & 255; },
  tests: {
    sequences: [
      [
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => tick({ wa: k, wd: 0x11 * (k + 1) + k, we: 1, ra: 7 - k, rb: k })),
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => hold({ ra: k, rb: (k + 3) & 7 })),
        tick({ wa: 2, wd: 0xff, we: 0, ra: 2, rb: 2 }),
        tick({ wa: 5, wd: 0xa5, we: 1, ra: 5, rb: 2 }),
      ],
    ],
    randomSequences: { count: 3, length: 16 },
  },
  constraints: { palette: ['dff', 'mux', 'decoder', 'and', 'or', 'not', 'nand', 'nor', 'split', 'merge', 'const', 'chip:DFF', 'chip:REG4', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2'] },
  library: { chip: 'REGFILE8', label: { ru: 'регистровый файл 8 × 8', en: 'register file 8 × 8' } },
};

// ── lesson 6: the SRAM cell ──

/** The cell of transistors: with wl = 1 and opposite bit lines the cell takes bl; with wl = 0 it keeps its bit. */
export const sramSpec: ChipSpec = {
  id: 'arch.m08.sram',
  name: { ru: 'ячейка SRAM из шести транзисторов', en: 'six-transistor SRAM cell' },
  inputs: ports('wl', 'bl', 'blb'),
  outputs: ports('q', 'qb'),
  mode: 'switch',
  state: 1,
  comb(_i, o, s) { o[0] = s[0]; o[1] = s[0] ^ 1; },
  tick(i, s) { if (i[0] && i[1] !== i[2]) s[0] = i[1]; },
  tests: {
    sequences: [
      [{ set: { wl: 1, bl: 1, blb: 0 } }, { set: { wl: 0 } }, { set: { bl: 0, blb: 1 } }, { set: { wl: 1 } }, { set: { wl: 0 } }, { set: { bl: 1, blb: 0 } }, { set: { wl: 1 } }, { set: { wl: 0 } }],
    ],
  },
  constraints: { palette: ['nmos', 'pmos', 'power', 'ground'] },
};

/** The task starts with the access transistors on the word line (strong enough to win a write) and the supply; the learner adds the two inverters. */
export const SRAM_START: CircuitFile = circuit('sram', chipDef('sram', ['wl', 'bl', 'blb'], ['q', 'qb'], [
  part('vdd', 'power', { x: 330, y: 30, params: { fixed: true } }),
  part('gnd', 'ground', { x: 330, y: 330, params: { fixed: true } }),
  part('ax1', 'nmos', { x: 170, y: 150, params: { strength: 'strong', fixed: true } }),
  part('ax2', 'nmos', { x: 490, y: 150, params: { strength: 'strong', fixed: true } }),
], 'wl ax1.g; wl ax2.g; bl ax1.a; blb ax2.a; ax1.b q; ax2.b qb'));

// ── the lab: the traffic light with a pedestrian button ──

/** Phases of the traffic light. */
export const PH = { green: 0, yellow: 1, walk: 2 } as const;
/** Clock periods of each phase: green lasts at least this long, yellow and walk exactly this long. */
export const TIMES = { green: 3, yellow: 2, walk: 4 } as const;

/** The traffic light's state in one word: phase (bits 0–1), timer (bits 2–3), pedestrian request (bit 4). */
export const trafficWord = (ph: number, t: number, r: number) => ph | (t << 2) | (r << 4);

/** The next state of the traffic light from the state word and the button (the spec's model and the ROM of the demo). */
export function trafficNext(w: number, btn: number): number {
  const ph = w & 3, t = (w >> 2) & 3, r = (w >> 4) & 1;
  if (ph === PH.green) {
    const req = r | btn;
    if (t >= TIMES.green - 1 && req) return trafficWord(PH.yellow, 0, 0);
    return trafficWord(PH.green, Math.min(t + 1, TIMES.green - 1), req);
  }
  if (ph === PH.yellow) return t >= TIMES.yellow - 1 ? trafficWord(PH.walk, 0, 0) : trafficWord(PH.yellow, t + 1, 0);
  if (ph === PH.walk) return t >= TIMES.walk - 1 ? trafficWord(PH.green, 0, 0) : trafficWord(PH.walk, t + 1, 0);
  return trafficWord(PH.green, 0, 0);
}

const b = (btn: number) => tick({ btn });
const run = (...presses: number[]) => presses.map(b);

/**
 * Cars see green (cg), yellow (cy) or red (cr); pedestrians see walk. Green lasts at least three periods
 * and ends only after the button was pressed; a press during green is remembered until it is served, a
 * press during yellow or walk is ignored. Yellow lasts two periods and walk four, then green again.
 */
export const trafficSpec: ChipSpec = {
  id: 'arch.m08.traffic',
  name: { ru: 'светофор с кнопкой пешехода', en: 'traffic light with a pedestrian button' },
  inputs: ports('btn', 'clk'),
  outputs: ports('cg', 'cy', 'cr', 'walk'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { const ph = s[0] & 3; o[0] = ph === PH.green ? 1 : 0; o[1] = ph === PH.yellow ? 1 : 0; o[2] = ph === PH.walk ? 1 : 0; o[3] = o[2]; },
  tick(i, s) { s[0] = trafficNext(s[0], i[0]); },
  tests: {
    // The ten scenarios of the plan: presses in every phase, short and long, early and late.
    sequences: [
      run(0, 0, 0, 0, 0, 0, 0, 0), // 1: nobody presses, the cars keep green
      run(1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), // 2: a press at once waits for the shortest green
      run(0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0), // 3: a press after the shortest green: yellow at the next edge
      run(0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0), // 4: a press at the end of green and on through yellow
      run(0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0), // 5: a press during yellow is ignored
      run(0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0), // 6: presses during walk are ignored, green comes back
      run(0, 1, 0, 0, 0, 0, 0, 0, 0), // 7: one short press in the middle of green is remembered
      run(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1), // 8: the button held down: the cycle repeats
      run(1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0), // 9: two presses in one green make one walk
      run(0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0), // 10: a press on the first period of the new green
    ],
  },
  constraints: { palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'mux', 'decoder', 'split', 'merge', 'const', 'chip:DFF', 'chip:REG4', 'chip:CNT4', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2'] },
};

/**
 * The traffic light as a state register and a table: the ROM holds the next state for every state word
 * and button (the «Автомат на ладони» model and the lab's demo run it in the engine).
 */
export const TRAFFIC_ROM = Array.from({ length: 64 }, (_, a) => trafficNext(a & 31, (a >> 5) & 1));
export const trafficRomChip = chipDef('traffic', ['btn', 'clk'], ['cg', 'cy', 'cr', 'walk'], [
  part('st', 'dff', { width: 5 }),
  part('mg', 'merge', { params: { parts: [5, 1] } }),
  part('rom', 'rom', { width: 5, params: { addr: 6, data: TRAFFIC_ROM } }),
  part('sp', 'split', { params: { parts: [2, 3] } }),
  part('dec', 'decoder', { inputs: 2 }),
], 'clk st.clk; st.q mg.a0; btn mg.a1; mg.y rom.a; rom.d st.d; st.q sp.a; sp.y0 dec.s; dec.y0 cg; dec.y1 cy; dec.y2 cr; dec.y2 walk');

// ── the exam: machines from a description and a counter to repair ──

/** A code lock: buttons a and b; open after a, b, b. A wrong button starts over (a wrong a already counts as the first press). */
export const lockSpec: ChipSpec = {
  id: 'arch.m08.x.lock',
  name: { ru: 'кодовый замок', en: 'code lock' },
  inputs: ports('a', 'b', 'clk'),
  outputs: ports('open'),
  clock: 'clk',
  state: 1,
  comb(_i, o, s) { o[0] = s[0] === 3 ? 1 : 0; },
  tick(i, s) {
    const a = i[0], bb = i[1], p = s[0];
    if (a && bb) s[0] = 0;
    else if (a) s[0] = 1;
    else if (bb) s[0] = p === 1 ? 2 : p === 2 ? 3 : 0;
  },
  tests: {
    sequences: [
      [tick({ a: 1, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 0, b: 1 }), tick({ a: 0, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 1, b: 0 }), tick({ a: 0, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 1, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 0, b: 1 })],
      [tick({ a: 1, b: 0 }), tick({ a: 1, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 1, b: 1 }), tick({ a: 0, b: 1 }), tick({ a: 1, b: 0 }), tick({ a: 0, b: 1 }), tick({ a: 0, b: 0 }), tick({ a: 0, b: 1 })],
    ],
    randomSequences: { count: 3, length: 16 },
  },
  constraints: { palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'mux', 'decoder', 'split', 'merge', 'const', 'chip:DFF', 'chip:REG4'] },
};

/** A lift for three floors: it takes a call only while standing, the lowest floor pressed first, and moves one floor per period. */
export const liftSpec: ChipSpec = {
  id: 'arch.m08.x.lift',
  name: { ru: 'лифт на три этажа', en: 'lift for three floors' },
  inputs: ports('c0', 'c1', 'c2', 'clk'),
  outputs: ports('f:2', 'up', 'down'),
  clock: 'clk',
  state: 2,
  comb(_i, o, s) { o[0] = s[0]; o[1] = s[0] < s[1] ? 1 : 0; o[2] = s[0] > s[1] ? 1 : 0; },
  tick(i, s) {
    if (s[0] === s[1]) { const k = [0, 1, 2].find((n) => i[n]); if (k !== undefined) s[1] = k; }
    else s[0] += s[1] > s[0] ? 1 : -1;
  },
  tests: {
    sequences: [
      [tick({ c0: 0, c1: 0, c2: 1 }), tick({ c2: 0 }), tick({}), tick({}), tick({ c0: 1 }), tick({ c0: 0, c1: 1 }), tick({ c1: 0 }), tick({}), tick({ c1: 1, c2: 1 }), tick({ c1: 0, c2: 0 }), tick({}), tick({})],
    ],
    randomSequences: { count: 3, length: 16 },
  },
  constraints: { palette: ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'mux', 'decoder', 'split', 'merge', 'const', 'chip:DFF', 'chip:REG4', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2'] },
};

/** A recogniser of 1101 (Moore, overlaps count): the exam's variant of the lesson's task. */
export const seq1101Spec: ChipSpec = {
  ...seq1011Spec,
  id: 'arch.m08.x.seq1101',
  name: { ru: 'распознаватель последовательности 1101', en: 'recogniser of the sequence 1101' },
  comb(_i, o, s) { o[0] = s[0] === 0b1101 ? 1 : 0; },
  tests: {
    sequences: [[1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1].map((x) => tick({ x }))],
    randomSequences: { count: 3, length: 20 },
  },
};

/** The counter of the repair task: the same behaviour as CNT4, under its own id so the exam reads its own fact. */
export const cntFixSpec: ChipSpec = { ...cnt4Spec, id: 'arch.m08.x.cnt-fix', name: { ru: 'счётчик после ремонта', en: 'the repaired counter' }, library: undefined };

/**
 * The broken counter of the exam: the toggle of bit 2 is driven by q1 alone instead of q1·q0, so after
 * 0010 the counter jumps to 0111 instead of 0011 (the fault a learner finds by clock steps).
 */
export const BROKEN_COUNTER: CircuitFile = circuit('cnt-fix', chipDef('cnt-fix', ['rst', 'clk'], ['q:4'], [
  part('st', 'dff', { width: 4, x: 520, y: 180 }),
  part('sp', 'split', { params: { parts: [1, 1, 1, 1] }, x: 100, y: 180 }),
  part('n0', 'not', { x: 220, y: 60 }),
  part('x1', 'xor', { x: 220, y: 130 }),
  part('a1', 'and', { x: 220, y: 200 }),
  part('x2', 'xor', { x: 330, y: 200 }),
  part('a2', 'and', { x: 330, y: 270 }),
  part('x3', 'xor', { x: 440, y: 270 }),
  part('nr', 'not', { x: 100, y: 330 }),
  part('r0', 'and', { x: 330, y: 60 }), part('r1', 'and', { x: 440, y: 120 }), part('r2', 'and', { x: 440, y: 200 }), part('r3', 'and', { x: 520, y: 300 }),
  part('mg', 'merge', { params: { parts: [1, 1, 1, 1] }, x: 600, y: 60 }),
], `clk st.clk; st.q sp.a; st.q q; rst nr.a
   sp.y0 n0.a; sp.y0 x1.a; sp.y1 x1.b; sp.y0 a1.a; sp.y1 a1.b
   sp.y2 x2.a; sp.y1 x2.b; a1.y a2.a; sp.y2 a2.b; sp.y3 x3.a; a2.y x3.b
   n0.y r0.a; nr.y r0.b; x1.y r1.a; nr.y r1.b; x2.y r2.a; nr.y r2.b; x3.y r3.a; nr.y r3.b
   r0.y mg.a0; r1.y mg.a1; r2.y mg.a2; r3.y mg.a3; mg.y st.d`));

// ── demos: circuits that already run when the page opens ──

const v = (x: number | null) => (x === null ? '?' : String(x));

export const dlatchDemo: Demo = {
  id: 'arch.m08.dlatch-demo',
  title: { ru: 'Защёлка D как готовая деталь', en: 'A D latch as a ready part' },
  mode: 'event',
  file: circuit('dlatch-demo', chipDef('dlatch-demo', ['d', 'e'], ['q'], [part('l1', 'dlatch')], 'd l1.d; e l1.e; l1.q q')),
  watch: ['d', 'e', 'q'],
  pace: 5000,
  script: [
    { set: { d: 1, e: 1 }, caption: (g) => ({ ru: `Вход разрешения e равен 1, поэтому защёлка прозрачна: выход повторяет вход данных, q = ${v(g('q'))}.`, en: `The enable input e is 1, so the latch is transparent: the output follows the data input, q = ${v(g('q'))}.` }) },
    { set: { d: 0 }, caption: (g) => ({ ru: `Пока e = 1, выход идёт за d: d стал нулём, и q = ${v(g('q'))}.`, en: `While e = 1, the output follows d: d has become 0, and q = ${v(g('q'))}.` }) },
    { set: { d: 1 }, caption: (g) => ({ ru: `d снова единица, и выход сразу тоже: q = ${v(g('q'))}.`, en: `d is 1 again, and so is the output at once: q = ${v(g('q'))}.` }) },
    { set: { e: 0 }, caption: (g) => ({ ru: `Разрешение сняли, e = 0. Защёлка закрылась и хранит последнее значение d: q = ${v(g('q'))}.`, en: `The enable has been taken away, e = 0. The latch has closed and keeps the last value of d: q = ${v(g('q'))}.` }) },
    { set: { d: 0 }, caption: (g) => ({ ru: `Вход d стал нулём, но защёлка закрыта, и выход не изменился: q = ${v(g('q'))}. Так схема помнит бит.`, en: `Input d has become 0, but the latch is closed, and the output has not changed: q = ${v(g('q'))}. This is how the circuit remembers a bit.` }) },
  ],
};

export const dffDemo: Demo = {
  id: 'arch.m08.dff-demo',
  title: { ru: 'Триггер D как готовая деталь', en: 'A D flip-flop as a ready part' },
  mode: 'event',
  file: circuit('dff-demo', chipDef('dff-demo', ['d', 'clk'], ['q'], [part('f1', 'dff')], 'd f1.d; clk f1.clk; f1.q q')),
  watch: ['d', 'clk', 'q'],
  pace: 5000,
  script: [
    { set: { d: 1 }, caption: (g) => ({ ru: `На вход d пришла единица, но фронта такта ещё не было, и выход не изменился: q = ${v(g('q'))}.`, en: `Input d has received a 1, but there has been no clock edge yet, and the output has not changed: q = ${v(g('q'))}.` }) },
    { tick: 1, caption: (g) => ({ ru: `Такт перешёл из 0 в 1, и в этот миг триггер записал d: теперь q = ${v(g('q'))}.`, en: `The clock went from 0 to 1, and at that moment the flip-flop stored d: now q = ${v(g('q'))}.` }) },
    { set: { d: 0 }, caption: (g) => ({ ru: `Вход d стал нулём между фронтами, а выход держит записанное: q = ${v(g('q'))}.`, en: `Input d has become 0 between edges, and the output keeps what was stored: q = ${v(g('q'))}.` }) },
    { tick: 1, caption: (g) => ({ ru: `Следующий фронт такта, и триггер записал ноль: q = ${v(g('q'))}.`, en: `The next clock edge, and the flip-flop has stored the zero: q = ${v(g('q'))}.` }) },
  ],
};

export const regDemo: Demo = {
  id: 'arch.m08.reg-demo',
  title: { ru: 'Регистр на 4 бита с разрешением записи', en: 'A 4-bit register with write enable' },
  mode: 'event',
  file: circuit('reg-demo', chipDef('reg-demo', ['d:4', 'we', 'clk'], ['q:4'], [part('r1', 'dff', { width: 4, params: { en: true } })], 'd r1.d; we r1.en; clk r1.clk; r1.q q')),
  watch: ['d', 'we', 'q'],
  pace: 5000,
  script: [
    { set: { d: 9, we: 1 }, tick: 1, caption: (g) => ({ ru: `Разрешение записи we = 1, и на фронте такта регистр записал число с входа: q = ${v(g('q'))}.`, en: `Write enable we = 1, and on the clock edge the register stored the number at its input: q = ${v(g('q'))}.` }) },
    { set: { d: 5, we: 0 }, tick: 1, caption: (g) => ({ ru: `На входе 5, но we = 0, и фронт такта прошёл без записи: регистр по-прежнему хранит q = ${v(g('q'))}.`, en: `The input is 5, but we = 0, and the clock edge passed without a write: the register still holds q = ${v(g('q'))}.` }) },
    { set: { we: 1 }, tick: 1, caption: (g) => ({ ru: `Разрешение вернули, и на следующем фронте регистр взял 5: q = ${v(g('q'))}.`, en: `The enable is back, and on the next edge the register took 5: q = ${v(g('q'))}.` }) },
  ],
};

export const seqDemo: Demo = {
  id: 'arch.m08.seq-demo',
  title: { ru: 'Автомат, который ищет 1011 в потоке битов', en: 'A machine that looks for 1011 in a stream of bits' },
  mode: 'event',
  file: circuit('seq-demo', chipDef('seq-demo', ['x', 'clk'], ['y'], [part('m', 'chip:finder')], 'x m.x; clk m.clk; m.y y'),
    chipDef('finder', ['x', 'clk'], ['y'], [part('h', 'dff', { width: 4 }), part('sp', 'split', { params: { parts: [1, 1, 1, 1] } }), part('mg', 'merge', { params: { parts: [1, 1, 1, 1] } }), part('n', 'not'), part('g', 'and', { inputs: 4 })],
      'clk h.clk; h.q sp.a; x mg.a0; sp.y0 mg.a1; sp.y1 mg.a2; sp.y2 mg.a3; mg.y h.d; sp.y3 g.a; sp.y2 n.a; n.y g.b; sp.y1 g.c; sp.y0 g.d; g.y y')),
  watch: ['x', 'y'],
  pace: 3500,
  script: [1, 0, 1, 1, 0, 1, 1, 0].map((x, k) => ({
    set: { x }, tick: 1,
    caption: (g) => ({
      ru: `Такт ${k + 1}: автомат прочитал бит ${x}. ${g('y') ? 'Последние четыре бита — 1, 0, 1, 1, и выход y = 1.' : `Последовательность 1011 ещё не сложилась, y = ${v(g('y'))}.`}`,
      en: `Clock ${k + 1}: the machine has read bit ${x}. ${g('y') ? 'The last four bits are 1, 0, 1, 1, and output y = 1.' : `The sequence 1011 has not formed yet, y = ${v(g('y'))}.`}`,
    }),
  })),
};

export const rfDemo: Demo = {
  id: 'arch.m08.rf-demo',
  title: { ru: 'Регистровый файл как готовая деталь', en: 'A register file as a ready part' },
  mode: 'event',
  file: circuit('rf-demo', chipDef('rf-demo', ['ra:2', 'rb:2', 'wa:2', 'wd:8', 'we', 'clk'], ['qa:8', 'qb:8'],
    [part('d', 'decoder', { inputs: 2, params: { en: true } }), ...[0, 1, 2, 3].map((k) => part(`r${k}`, 'dff', { width: 8, params: { en: true } })), part('ma', 'mux', { width: 8, inputs: 2 }), part('mb', 'mux', { width: 8, inputs: 2 })],
    [['wa', 'd.s'], ['we', 'd.en'], ['ra', 'ma.s'], ['rb', 'mb.s'], ['ma.y', 'qa'], ['mb.y', 'qb'], ...[0, 1, 2, 3].flatMap((k) => [[`d.y${k}`, `r${k}.en`], ['wd', `r${k}.d`], ['clk', `r${k}.clk`], [`r${k}.q`, `ma.d${k}`], [`r${k}.q`, `mb.d${k}`]] as [string, string][])])),
  watch: ['ra', 'rb', 'wa', 'wd', 'we', 'qa', 'qb'],
  pace: 5500,
  script: [
    { set: { wa: 1, wd: 0x2a, we: 1, ra: 1, rb: 0 }, tick: 1, caption: (g) => ({ ru: `Дешифратор выбрал регистр 1 по адресу записи wa, и на фронте такта в него записалось 0x2A. Порт чтения A смотрит на регистр 1: qa = ${v(g('qa'))}.`, en: `The decoder picked register 1 by the write address wa, and on the clock edge 0x2A went into it. Read port A looks at register 1: qa = ${v(g('qa'))}.` }) },
    { set: { wa: 2, wd: 0x07 }, tick: 1, caption: (g) => ({ ru: `Теперь запись идёт в регистр 2: там 7. Порт A всё ещё показывает регистр 1, qa = ${v(g('qa'))}.`, en: `Now the write goes to register 2: it holds 7. Port A still shows register 1, qa = ${v(g('qa'))}.` }) },
    { set: { we: 0, ra: 2, rb: 1 }, caption: (g) => ({ ru: `Запись выключена, а оба порта читают одновременно: qa = ${v(g('qa'))} из регистра 2 и qb = ${v(g('qb'))} из регистра 1.`, en: `Writing is off, and both ports read at once: qa = ${v(g('qa'))} from register 2 and qb = ${v(g('qb'))} from register 1.` }) },
  ],
};

export const trafficDemo: Demo = {
  id: 'arch.m08.traffic-demo',
  title: { ru: 'Светофор с кнопкой пешехода как готовая деталь', en: 'A traffic light with a pedestrian button as a ready part' },
  mode: 'event',
  file: circuit('traffic-demo', chipDef('traffic-demo', ['btn', 'clk'], ['cg', 'cy', 'cr', 'walk'], [part('tl', 'chip:traffic')], 'btn tl.btn; clk tl.clk; tl.cg cg; tl.cy cy; tl.cr cr; tl.walk walk'), trafficRomChip),
  watch: ['btn', 'cg', 'cy', 'cr', 'walk'],
  pace: 3000,
  script: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0].map((btn, k) => ({
    set: { btn }, tick: 1,
    caption: (g) => {
      const light = g('cg') ? { ru: 'машинам горит зелёный', en: 'the cars have green' } : g('cy') ? { ru: 'машинам горит жёлтый', en: 'the cars have yellow' } : { ru: 'машинам красный, пешеходы идут', en: 'the cars have red, and pedestrians walk' };
      return { ru: `Такт ${k + 1}${btn ? ', кнопку нажали' : ''}: ${light.ru}.`, en: `Clock ${k + 1}${btn ? ', the button was pressed' : ''}: ${light.en}.` };
    },
  })),
};

/** The counter with the fault fixed (bit 2 toggles on q1·q0): the demo of the counter task runs it as a closed chip. */
const counterChip = (() => {
  const def = structuredClone(BROKEN_COUNTER.chips[0]);
  def.id = 'counter';
  def.wires = def.wires.map(([a, b]) => (a === 'sp.y1' && b === 'x2.b' ? ['a1.y', 'x2.b'] : [a, b]) as [string, string]);
  return def;
})();

export const cntDemo: Demo = {
  id: 'arch.m08.cnt-demo',
  title: { ru: 'Счётчик на 4 бита со сбросом как готовая деталь', en: 'A 4-bit counter with reset as a ready part' },
  mode: 'event',
  file: circuit('cnt-demo', chipDef('cnt-demo', ['rst', 'clk'], ['q:4'], [part('c', 'chip:counter')], 'rst c.rst; clk c.clk; c.q q'), counterChip),
  watch: ['rst', 'q'],
  pace: 3000,
  script: [
    ...[1, 2, 3, 4, 5].map((n) => ({ set: { rst: 0 }, tick: 1, caption: (g: (n: string) => number | null) => ({ ru: `Фронт такта ${n}: счётчик прибавил единицу, q = ${v(g('q'))}.`, en: `Clock edge ${n}: the counter has added one, q = ${v(g('q'))}.` }) })),
    { set: { rst: 1 }, tick: 1, caption: (g) => ({ ru: `На входе сброса rst = 1, и на фронте счётчик вернулся к нулю: q = ${v(g('q'))}.`, en: `The reset input rst = 1, and on the edge the counter has returned to zero: q = ${v(g('q'))}.` }) },
    { set: { rst: 0 }, tick: 1, caption: (g) => ({ ru: `Сброс сняли, и счёт пошёл заново: q = ${v(g('q'))}.`, en: `The reset is off, and counting starts again: q = ${v(g('q'))}.` }) },
  ],
};

export const sramDemo: Demo = {
  id: 'arch.m08.sram-demo',
  title: { ru: 'Ячейка SRAM из шести транзисторов', en: 'A six-transistor SRAM cell' },
  mode: 'switch',
  file: circuit('sram-demo', chipDef('sram-demo', ['wl', 'bl', 'blb'], ['q', 'qb'], [part('c', 'chip:cell')], 'wl c.wl; bl c.bl; blb c.blb; c.q q; c.qb qb'),
    chipDef('cell', ['wl', 'bl', 'blb'], ['q', 'qb'], [
      part('vdd', 'power'), part('gnd', 'ground'), part('p1', 'pmos'), part('n1', 'nmos'), part('p2', 'pmos'), part('n2', 'nmos'),
      part('ax1', 'nmos', { params: { strength: 'strong' } }), part('ax2', 'nmos', { params: { strength: 'strong' } }),
    ], `qb p1.g; qb n1.g; vdd.y p1.a; p1.b q; q n1.a; n1.b gnd.y
       q p2.g; q n2.g; vdd.y p2.a; p2.b qb; qb n2.a; n2.b gnd.y
       wl ax1.g; bl ax1.a; ax1.b q; wl ax2.g; blb ax2.a; ax2.b qb`)),
  watch: ['wl', 'bl', 'blb', 'q', 'qb'],
  pace: 5000,
  script: [
    { set: { wl: 1, bl: 1, blb: 0 }, caption: (g) => ({ ru: `Линия слова wl = 1, на линиях бита 1 и 0: ключи доступа перебили кольцо, и ячейка записала q = ${v(g('q'))}.`, en: `Word line wl = 1, the bit lines carry 1 and 0: the access switches have overpowered the ring, and the cell has stored q = ${v(g('q'))}.` }) },
    { set: { wl: 0 }, caption: (g) => ({ ru: `Линию слова выключили, и кольцо инверторов само держит q = ${v(g('q'))}.`, en: `The word line is off, and the ring of inverters holds q = ${v(g('q'))} on its own.` }) },
    { set: { bl: 0, blb: 1 }, caption: (g) => ({ ru: `На линиях бита теперь 0 и 1, но линия слова выключена, и ячейка их не видит: q = ${v(g('q'))}.`, en: `The bit lines now carry 0 and 1, but the word line is off, and the cell does not see them: q = ${v(g('q'))}.` }) },
    { set: { wl: 1 }, caption: (g) => ({ ru: `Линию слова включили, и ячейка записала ноль: q = ${v(g('q'))}.`, en: `The word line is on, and the cell has stored a zero: q = ${v(g('q'))}.` }) },
  ],
};

export const LOGIC_SPECS: ChipSpec[] = [dlatchSpec, dffSpec, reg4Spec, cnt4Spec, seq1011Spec, regfile8Spec, sramSpec, trafficSpec, lockSpec, liftSpec, seq1101Spec, cntFixSpec];
export const LOGIC_DEMOS: Demo[] = [dlatchDemo, dffDemo, regDemo, cntDemo, seqDemo, rfDemo, sramDemo, trafficDemo];
