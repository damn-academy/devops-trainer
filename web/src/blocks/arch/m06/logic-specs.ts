// The circuits of module 6 for the circuit editor (engine/logic/editor):
// the press interlock of lesson 1, the simplified formula of lesson 2, NOT,
// AND, OR and XOR from NAND, one segment of the seven-segment decoder, the
// multiplexers and the decoder, a shared line of tri-state buffers, the
// parity tree of the critical path task, the decimal display of the lab and
// the three word rules of the exam. Specs with `library` put a passed chip
// into the learner's library under that name, so modules 7, 8 and 11 get
// NOT, AND, OR, XOR, MUX2, MUX4, DEC2 and BCD7 as parts.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import type { ChipSpec } from '../../../engine/logic/spec';
import type { CircuitFile, PortDecl } from '../../../engine/logic/types';

const ports = (...names: string[]): PortDecl[] => names.map((name) => ({ name }));

// ── the digits of a seven-segment display ──

/** Segments a–g of each decimal digit, as the lab draws them: 6 with its top bar and 9 with its bottom bar. */
export const SEGMENTS = 'abcdefg';
export const DIGIT_SEGMENTS: string[] = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
/** Whether segment `s` is lit for digit `n` (0–9). */
export const lit = (n: number, s: string): number => (DIGIT_SEGMENTS[n]?.includes(s) ? 1 : 0);
/** The four input bits of a digit, the top bit first. */
export const BCD_IN = ports('b3', 'b2', 'b1', 'b0');
const bcd = (i: ArrayLike<number>) => i[0] * 8 + i[1] * 4 + i[2] * 2 + i[3];
/** The ten codes of the decimal digits; 1010–1111 never come from a decimal counter, so they are not tested. */
export const DIGIT_VECTORS = Array.from({ length: 10 }, (_, n) => ({ b3: (n >> 3) & 1, b2: (n >> 2) & 1, b1: (n >> 1) & 1, b0: n & 1 }));

// ── lesson 1: the press interlock ──

/** The press may go down only when both hands are on the buttons and the guard is not open, or when the setup key is on. */
export const pressSpec: ChipSpec = {
  id: 'arch.m06.press',
  name: { ru: 'блокировка пресса', en: 'press interlock' },
  inputs: ports('l', 'r', 'o', 'k'),
  outputs: ports('press'),
  comb(i, o) { o[0] = (i[0] & i[1] & (i[2] ^ 1)) | i[3]; },
  constraints: { palette: ['and', 'or', 'not'] },
};

// ── lesson 2: a formula made shorter ──

/** ¬(¬a·¬b)·¬(a·¬c), which the laws turn into a·c + ¬a·b: four gates of two inputs at most. */
export const simplifySpec: ChipSpec = {
  id: 'arch.m06.simplify',
  name: { ru: 'формула ¬(¬a·¬b)·¬(a·¬c) в четыре вентиля', en: 'the formula ¬(¬a·¬b)·¬(a·¬c) in four gates' },
  inputs: ports('a', 'b', 'c'),
  outputs: ports('y'),
  comb(i, o) { o[0] = (i[0] | i[1]) & ((i[0] & (i[2] ^ 1)) ^ 1); },
  constraints: { palette: ['and', 'or', 'not'], maxParts: 4, maxFanIn: 2 },
};

// ── lesson 3: everything from NAND ──

export const notNandSpec: ChipSpec = {
  id: 'arch.m06.not-nand',
  name: { ru: 'НЕ из одного НЕ-И', en: 'NOT from one NAND' },
  inputs: ports('a'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[0] ^ 1; },
  constraints: { palette: ['nand'], maxParts: 1 },
  library: { chip: 'NOT', label: { ru: 'НЕ из НЕ-И', en: 'NOT from NAND' } },
};

export const andNandSpec: ChipSpec = {
  id: 'arch.m06.and-nand',
  name: { ru: 'И из двух НЕ-И', en: 'AND from two NANDs' },
  inputs: ports('a', 'b'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[0] & i[1]; },
  constraints: { palette: ['nand', 'chip:NOT'], maxParts: 2, maxFanIn: 2 },
  library: { chip: 'AND', label: { ru: 'И из НЕ-И', en: 'AND from NAND' } },
};

export const orNandSpec: ChipSpec = {
  id: 'arch.m06.or-nand',
  name: { ru: 'ИЛИ из трёх НЕ-И', en: 'OR from three NANDs' },
  inputs: ports('a', 'b'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[0] | i[1]; },
  constraints: { palette: ['nand', 'chip:NOT'], maxParts: 3, maxFanIn: 2 },
  library: { chip: 'OR', label: { ru: 'ИЛИ из НЕ-И', en: 'OR from NAND' } },
};

export const xorNandSpec: ChipSpec = {
  id: 'arch.m06.xor-nand',
  name: { ru: 'исключающее ИЛИ из четырёх НЕ-И', en: 'XOR from four NANDs' },
  inputs: ports('a', 'b'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[0] ^ i[1]; },
  constraints: { palette: ['nand'], maxParts: 4, maxFanIn: 2 },
  library: { chip: 'XOR', label: { ru: 'исключающее ИЛИ из НЕ-И', en: 'XOR from NAND' } },
};

// ── lesson 4: one segment by a Karnaugh map ──

/** Segment e of the display: lit for 0, 2, 6 and 8. With the codes 10–15 free, e = ¬b0·¬b2 + b1·¬b0. */
export const segESpec: ChipSpec = {
  id: 'arch.m06.seg-e',
  name: { ru: 'сегмент e десятичного индикатора', en: 'segment e of a decimal display' },
  inputs: BCD_IN,
  outputs: ports('e'),
  comb(i, o) { o[0] = lit(bcd(i), 'e'); },
  tests: { exhaustive: false, vectors: DIGIT_VECTORS, random: 0, edges: false },
  constraints: { palette: ['and', 'or', 'not'], maxParts: 5, maxFanIn: 2 },
};

// ── lesson 5: multiplexers, the decoder and the shared line ──

export const mux2Spec: ChipSpec = {
  id: 'arch.m06.mux2',
  name: { ru: 'мультиплексор 2 → 1', en: 'multiplexer 2 → 1' },
  inputs: ports('d0', 'd1', 's'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[2] ? i[1] : i[0]; },
  constraints: { palette: ['and', 'or', 'not', 'nand', 'nor'] },
  library: { chip: 'MUX2', label: { ru: 'мультиплексор 2 → 1', en: 'multiplexer 2 → 1' } },
};

export const mux4Spec: ChipSpec = {
  id: 'arch.m06.mux4',
  name: { ru: 'мультиплексор 4 → 1', en: 'multiplexer 4 → 1' },
  inputs: ports('d0', 'd1', 'd2', 'd3', 's0', 's1'),
  outputs: ports('y'),
  comb(i, o) { o[0] = i[i[4] + 2 * i[5]]; },
  constraints: { palette: ['chip:MUX2', 'and', 'or', 'not', 'nand', 'nor'] },
  library: { chip: 'MUX4', label: { ru: 'мультиплексор 4 → 1', en: 'multiplexer 4 → 1' } },
};

export const dec2Spec: ChipSpec = {
  id: 'arch.m06.dec2',
  name: { ru: 'дешифратор 2 → 4', en: 'decoder 2 → 4' },
  inputs: ports('s0', 's1'),
  outputs: ports('y0', 'y1', 'y2', 'y3'),
  comb(i, o) { const k = i[0] + 2 * i[1]; for (let j = 0; j < 4; j++) o[j] = j === k ? 1 : 0; },
  constraints: { palette: ['and', 'not', 'nor', 'nand', 'or'] },
  library: { chip: 'DEC2', label: { ru: 'дешифратор 2 → 4', en: 'decoder 2 → 4' } },
};

/** Two sensors share one line: the select input lets exactly one tri-state buffer drive it. */
export const busSpec: ChipSpec = {
  id: 'arch.m06.bus',
  name: { ru: 'два датчика на общей линии', en: 'two sensors on a shared line' },
  inputs: ports('d0', 'd1', 's'),
  outputs: ports('line'),
  comb(i, o) { o[0] = i[2] ? i[1] : i[0]; },
  constraints: { palette: ['tri', 'not'], noBusConflicts: true },
};

// ── lesson 6: the critical path ──

/** The parity of four bits with two-input gates and a path of at most two gate delays. */
export const parity4Spec: ChipSpec = {
  id: 'arch.m06.parity4',
  name: { ru: 'чётность четырёх битов за две задержки', en: 'the parity of four bits in two gate delays' },
  inputs: ports('a', 'b', 'c', 'd'),
  outputs: ports('p'),
  comb(i, o) { o[0] = i[0] ^ i[1] ^ i[2] ^ i[3]; },
  constraints: { palette: ['xor', 'xnor', 'not', 'and', 'or', 'nand', 'nor'], maxFanIn: 2, maxDelay: 2 },
};

/** The chain the task starts from: ((a ⊕ b) ⊕ c) ⊕ d, three gate delays. */
export const PARITY_CHAIN: CircuitFile = circuit('parity4', chipDef('parity4', ['a', 'b', 'c', 'd'], ['p'],
  [part('x1', 'xor', { x: 220, y: 60 }), part('x2', 'xor', { x: 360, y: 120 }), part('x3', 'xor', { x: 500, y: 180 })],
  'a x1.a; b x1.b; x1.y x2.a; c x2.b; x2.y x3.a; d x3.b; x3.y p'));

// ── lesson 7: the decimal display ──

export const bcd7Spec: ChipSpec = {
  id: 'arch.m06.bcd7',
  name: { ru: 'дешифратор десятичного индикатора', en: 'decimal display decoder' },
  inputs: BCD_IN,
  outputs: ports(...SEGMENTS),
  comb(i, o) { const n = bcd(i); [...SEGMENTS].forEach((s, j) => { o[j] = lit(n, s); }); },
  tests: { exhaustive: false, vectors: DIGIT_VECTORS, random: 0, edges: false },
  constraints: { palette: ['seg7', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor', 'chip:NOT', 'chip:AND', 'chip:OR', 'chip:XOR', 'chip:MUX2', 'chip:MUX4', 'chip:DEC2'] },
  library: { chip: 'BCD7', label: { ru: 'дешифратор индикатора', en: 'display decoder' } },
};

/** The lab starts with the display already wired to the seven outputs, so every step shows a digit. */
export const BCD7_START: CircuitFile = circuit('bcd7', chipDef('bcd7', ['b3', 'b2', 'b1', 'b0'], [...SEGMENTS],
  [part('disp', 'seg7', { x: 600, y: 120, label: 'HEX0', params: { fixed: true } })],
  [...SEGMENTS].map((s) => [s, `disp.${s}`] as [string, string])));

// ── the exam: circuits from a rule in words ──

export const alarmSpec: ChipSpec = {
  id: 'arch.m06.alarm',
  name: { ru: 'сирена склада', en: 'warehouse siren' },
  inputs: ports('g', 'd', 'w', 'p'),
  outputs: ports('siren'),
  comb(i, o) { o[0] = (i[0] & (i[1] | i[2])) | i[3]; },
  constraints: { palette: ['and', 'or', 'not', 'nand', 'nor', 'xor'] },
};

export const majoritySpec: ChipSpec = {
  id: 'arch.m06.majority',
  name: { ru: 'голосование трёх', en: 'a vote of three' },
  inputs: ports('a', 'b', 'c'),
  outputs: ports('y'),
  comb(i, o) { o[0] = (i[0] & i[1]) | (i[0] & i[2]) | (i[1] & i[2]); },
  constraints: { palette: ['and', 'or', 'not', 'nand', 'nor', 'xor'] },
};

export const parity3Spec: ChipSpec = {
  id: 'arch.m06.parity3',
  name: { ru: 'контроль чётности трёх битов', en: 'the parity check of three bits' },
  inputs: ports('a', 'b', 'c'),
  outputs: ports('odd'),
  comb(i, o) { o[0] = i[0] ^ i[1] ^ i[2]; },
  constraints: { palette: ['and', 'or', 'not', 'nand', 'nor', 'xor'] },
};

/** Segment c by a Karnaugh map: dark only for 2, so c = b0 + ¬b1 + b2, three gates of two inputs. */
export const segCSpec: ChipSpec = {
  id: 'arch.m06.seg-c',
  name: { ru: 'сегмент c в три вентиля', en: 'segment c in three gates' },
  inputs: BCD_IN,
  outputs: ports('c'),
  comb(i, o) { o[0] = lit(bcd(i), 'c'); },
  tests: { exhaustive: false, vectors: DIGIT_VECTORS, random: 0, edges: false },
  constraints: { palette: ['and', 'or', 'not'], maxParts: 3, maxFanIn: 2 },
};

// ── demos: circuits that already run when the page opens ──

const bit = (x: number | null) => (x === null ? '?' : String(x));

const PRESS_DEMO = circuit('press-demo', chipDef('press-demo', ['l', 'r', 'o', 'k'], ['press'],
  [part('n1', 'not'), part('g1', 'and', { inputs: 3 }), part('g2', 'or')],
  'o n1.a; l g1.a; r g1.b; n1.y g1.c; g1.y g2.a; k g2.b; g2.y press'));

export const pressDemo: Demo = {
  id: 'arch.m06.press-demo',
  title: { ru: 'Блокировка пресса из трёх вентилей', en: 'A press interlock of three gates' },
  mode: 'event',
  file: PRESS_DEMO,
  watch: ['l', 'r', 'o', 'k', 'press'],
  pace: 5000,
  script: [
    { set: { l: 1, r: 0, o: 0, k: 0 }, caption: (g) => ({ ru: `Оператор положил на кнопку только левую руку. Вентиль И получил единицу от левой кнопки и ноль от правой, поэтому на его выходе ноль, и пресс не опускается: press = ${bit(g('press'))}.`, en: `The operator has put only the left hand on its button. The AND gate gets a 1 from the left button and a 0 from the right one, so its output is 0, and the press stays up: press = ${bit(g('press'))}.` }) },
    { set: { r: 1 }, caption: (g) => ({ ru: `Теперь обе руки на кнопках, а дверца закрыта, и вентиль НЕ превращает ноль датчика дверцы в единицу. Все три входа вентиля И равны единице, и пресс опускается: press = ${bit(g('press'))}.`, en: `Now both hands are on the buttons and the guard is closed, and the NOT gate turns the guard sensor’s 0 into a 1. All three inputs of the AND gate are 1, and the press goes down: press = ${bit(g('press'))}.` }) },
    { set: { o: 1 }, caption: (g) => ({ ru: `Кто-то открыл дверцу. Датчик дал единицу, вентиль НЕ выдал ноль, и вентиль И погас, хотя обе руки на кнопках: press = ${bit(g('press'))}.`, en: `Someone has opened the guard. The sensor gives a 1, the NOT gate outputs 0, and the AND gate goes to 0, although both hands are on the buttons: press = ${bit(g('press'))}.` }) },
    { set: { l: 0, r: 0, k: 1 }, caption: (g) => ({ ru: `Наладчик повернул ключ наладочного режима. Второй вход вентиля ИЛИ получил единицу, и пресс разрешён при любых кнопках и любой дверце: press = ${bit(g('press'))}.`, en: `The setter has turned the setup key. The second input of the OR gate gets a 1, and the press is allowed whatever the buttons and the guard: press = ${bit(g('press'))}.` }) },
  ],
};

export const nandDemo: Demo = {
  id: 'arch.m06.nand-demo',
  title: { ru: 'Вентиль НЕ-И с соединёнными входами', en: 'A NAND gate with its inputs joined' },
  mode: 'event',
  file: circuit('nand-demo', chipDef('nand-demo', ['a'], ['y'], [part('n1', 'nand')], 'a n1.a; a n1.b; n1.y y')),
  watch: ['a', 'y'],
  pace: 4500,
  script: [
    { set: { a: 0 }, caption: (g) => ({ ru: `Оба входа вентиля НЕ-И подключены к одному проводу a, на котором ноль. НЕ-И выдаёт ноль, только когда на обоих входах единицы, поэтому сейчас на выходе y = ${bit(g('y'))}.`, en: `Both inputs of the NAND gate are joined to one wire a, which carries 0. NAND outputs 0 only when both inputs are 1, so the output is now y = ${bit(g('y'))}.` }) },
    { set: { a: 1 }, caption: (g) => ({ ru: `На проводе a единица, и она приходит сразу на оба входа. Теперь оба входа равны единице, и выход стал нулём: y = ${bit(g('y'))}. Вентиль с соединёнными входами работает как НЕ.`, en: `Wire a carries 1, and it reaches both inputs at once. Both inputs are now 1, and the output has become 0: y = ${bit(g('y'))}. A NAND with its inputs joined works as NOT.` }) },
  ],
};

const MUX_DEMO = circuit('mux-demo', chipDef('mux-demo', ['d0', 'd1', 's'], ['y'], [part('m1', 'mux')], 'd0 m1.d0; d1 m1.d1; s m1.s; m1.y y'));

export const muxDemo: Demo = {
  id: 'arch.m06.mux-demo',
  title: { ru: 'Мультиплексор 2 → 1 как готовая деталь', en: 'A 2 → 1 multiplexer as a ready part' },
  mode: 'event',
  file: MUX_DEMO,
  watch: ['d0', 'd1', 's', 'y'],
  pace: 5000,
  script: [
    { set: { d0: 1, d1: 0, s: 0 }, caption: (g) => ({ ru: `На входе выбора s ноль, и мультиплексор передаёт на выход вход d0 = 1: y = ${bit(g('y'))}.`, en: `The select input s is 0, and the multiplexer passes input d0 = 1 to the output: y = ${bit(g('y'))}.` }) },
    { set: { s: 1 }, caption: (g) => ({ ru: `Вход выбора стал единицей, и стрелка перевелась на d1 = 0: y = ${bit(g('y'))}.`, en: `The select input has become 1, and the switch has moved to d1 = 0: y = ${bit(g('y'))}.` }) },
    { set: { d1: 1 }, caption: (g) => ({ ru: `Вход d1 стал единицей, и выход повторил его: y = ${bit(g('y'))}. Пока s = 1, вход d0 на выход не влияет.`, en: `Input d1 has become 1, and the output has followed it: y = ${bit(g('y'))}. While s = 1, input d0 does not affect the output.` }) },
    { set: { d0: 0 }, caption: (g) => ({ ru: `Вход d0 поменялся, но выход остался прежним: y = ${bit(g('y'))}. Мультиплексор смотрит только на тот вход, который выбран.`, en: `Input d0 has changed, but the output stays the same: y = ${bit(g('y'))}. The multiplexer looks only at the input that is selected.` }) },
  ],
};

const DEC_DEMO = circuit('dec-demo', chipDef('dec-demo', ['s0', 's1'], ['y0', 'y1', 'y2', 'y3'],
  [part('mg', 'merge', { params: { parts: [1, 1] } }), part('d1', 'decoder', { inputs: 2 })],
  's0 mg.a0; s1 mg.a1; mg.y d1.s; d1.y0 y0; d1.y1 y1; d1.y2 y2; d1.y3 y3'));

export const decDemo: Demo = {
  id: 'arch.m06.dec-demo',
  title: { ru: 'Дешифратор 2 → 4 как готовая деталь', en: 'A 2 → 4 decoder as a ready part' },
  mode: 'event',
  file: DEC_DEMO,
  watch: ['s0', 's1', 'y0', 'y1', 'y2', 'y3'],
  pace: 4500,
  script: [0, 1, 2, 3].map((k) => ({
    set: { s0: k & 1, s1: (k >> 1) & 1 },
    caption: (g: (name: string) => number | null) => ({
      ru: `На входах s1 s0 записано ${(k >> 1) & 1}${k & 1}, то есть номер ${k}. Единица горит только на выходе y${k}: y0 y1 y2 y3 = ${bit(g('y0'))} ${bit(g('y1'))} ${bit(g('y2'))} ${bit(g('y3'))}.`,
      en: `Inputs s1 s0 hold ${(k >> 1) & 1}${k & 1}, that is, number ${k}. Only output y${k} carries 1: y0 y1 y2 y3 = ${bit(g('y0'))} ${bit(g('y1'))} ${bit(g('y2'))} ${bit(g('y3'))}.`,
    }),
  })),
};

const MUX4_DEMO = circuit('mux4-demo', chipDef('mux4-demo', ['d0', 'd1', 'd2', 'd3', 's0', 's1'], ['y'],
  [part('mg', 'merge', { params: { parts: [1, 1] } }), part('m1', 'mux', { inputs: 2 })],
  's0 mg.a0; s1 mg.a1; mg.y m1.s; d0 m1.d0; d1 m1.d1; d2 m1.d2; d3 m1.d3; m1.y y'));

export const mux4Demo: Demo = {
  id: 'arch.m06.mux4-demo',
  title: { ru: 'Мультиплексор 4 → 1 как готовая деталь', en: 'A 4 → 1 multiplexer as a ready part' },
  mode: 'event',
  file: MUX4_DEMO,
  watch: ['d0', 'd1', 'd2', 'd3', 's0', 's1', 'y'],
  pace: 4500,
  script: [
    { set: { d0: 0, d1: 1, d2: 0, d3: 1, s0: 0, s1: 0 }, caption: (g) => ({ ru: `На входах данных 0, 1, 0, 1, а биты выбора s1 s0 = 00 выбирают d0: y = ${bit(g('y'))}.`, en: `The data inputs carry 0, 1, 0, 1, and select bits s1 s0 = 00 choose d0: y = ${bit(g('y'))}.` }) },
    { set: { s0: 1 }, caption: (g) => ({ ru: `Биты выбора 01 выбирают d1: y = ${bit(g('y'))}.`, en: `Select bits 01 choose d1: y = ${bit(g('y'))}.` }) },
    { set: { s0: 0, s1: 1 }, caption: (g) => ({ ru: `Биты выбора 10 выбирают d2: y = ${bit(g('y'))}.`, en: `Select bits 10 choose d2: y = ${bit(g('y'))}.` }) },
    { set: { s0: 1 }, caption: (g) => ({ ru: `Биты выбора 11 выбирают d3: y = ${bit(g('y'))}. Два бита выбора дают четыре номера, по одному на каждый вход.`, en: `Select bits 11 choose d3: y = ${bit(g('y'))}. Two select bits give four numbers, one for each input.` }) },
  ],
};

const BUS_DEMO = circuit('bus-demo', chipDef('bus-demo', ['d0', 'en0', 'd1', 'en1'], ['line'],
  [part('t0', 'tri'), part('t1', 'tri'), part('l1', 'led')],
  'd0 t0.a; en0 t0.en; d1 t1.a; en1 t1.en; t0.y line; t1.y line; line l1.a'));

const lineWord = (g: (n: string) => number | null) => (g('line') === null ? { ru: 'Z или X', en: 'Z or X' } : { ru: String(g('line')), en: String(g('line')) });

export const busDemo: Demo = {
  id: 'arch.m06.bus-demo',
  title: { ru: 'Два буфера с третьим состоянием на одной линии', en: 'Two tri-state buffers on one line' },
  mode: 'event',
  file: BUS_DEMO,
  watch: ['d0', 'en0', 'd1', 'en1', 'line'],
  pace: 5500,
  script: [
    { set: { d0: 1, en0: 1, d1: 0, en1: 0 }, caption: (g) => ({ ru: `Включён только буфер t0, и он выводит на линию свой бит d0. Буфер t1 выключен и отключил свой выход от линии, хотя на его входе ноль. На линии ${lineWord(g).ru}.`, en: `Only buffer t0 is enabled, and it drives its bit d0 onto the line. Buffer t1 is disabled and has disconnected its output from the line, although its input is 0. The line carries ${lineWord(g).en}.` }) },
    { set: { en0: 0 }, caption: () => ({ ru: 'Выключены оба буфера, и линию не ведёт никто. Она в третьем состоянии Z: не ноль и не единица, а обрыв, и светодиод не может сказать, какой на ней бит.', en: 'Both buffers are disabled, and nobody drives the line. It is in the third state, Z: neither 0 nor 1 but an open wire, and the LED cannot tell which bit it carries.' }) },
    { set: { en1: 1 }, caption: (g) => ({ ru: `Включён только t1, и на линии его бит d1 = ${bit(g('line'))}. Общую линию по очереди ведут разные источники, и никто никому не мешает.`, en: `Only t1 is enabled, and the line carries its bit d1 = ${bit(g('line'))}. Different sources drive the shared line in turn, and nobody gets in anyone’s way.` }) },
    { set: { en0: 1 }, caption: () => ({ ru: 'Включились оба буфера, и один тянет линию к единице, а другой к нулю. Это конфликт на линии: значение X, и в настоящей микросхеме через оба выхода пошёл бы большой ток. Поэтому схема выбора всегда включает не больше одного буфера.', en: 'Both buffers are enabled, and one pulls the line to 1 while the other pulls it to 0. This is a conflict on the line: the value is X, and in a real chip a large current would flow through both outputs. That is why the select logic always enables at most one buffer.' }) },
  ],
};

const CHAIN_DEMO = structuredClone(PARITY_CHAIN);
CHAIN_DEMO.main = 'chain-demo';
CHAIN_DEMO.chips[0].id = 'chain-demo';

export const chainDemo: Demo = {
  id: 'arch.m06.chain-demo',
  title: { ru: 'Цепочка из трёх вентилей: сигнал идёт по очереди', en: 'A chain of three gates: the signal goes one gate at a time' },
  mode: 'event',
  file: CHAIN_DEMO,
  watch: ['a', 'b', 'c', 'd', 'p'],
  pace: 5000,
  script: [
    { set: { a: 1 }, caption: (g) => ({ ru: `Вход a стал единицей. Каждый вентиль отвечает через одну единицу времени, поэтому изменение проходит x1, потом x2, потом x3, и выход p = ${bit(g('p'))} меняется только через три единицы. Посмотрите на осциллограмму: три ступеньки друг за другом.`, en: `Input a has become 1. Each gate answers after one time unit, so the change passes x1, then x2, then x3, and output p = ${bit(g('p'))} changes only after three units. Look at the waveform: three steps one after another.` }) },
    { set: { d: 1 }, caption: (g) => ({ ru: `Теперь изменился вход d. Он подключён к последнему вентилю, и выход p = ${bit(g('p'))} откликнулся через одну единицу. Задержку схемы определяет самый медленный путь, от a до p.`, en: `Now input d has changed. It is connected to the last gate, and output p = ${bit(g('p'))} has answered after one unit. The delay of the circuit is set by the slowest path, from a to p.` }) },
  ],
};

const DIGITS_DEMO = circuit('digits-demo', chipDef('digits-demo', ['b3', 'b2', 'b1', 'b0'], [],
  [part('mg', 'merge', { params: { parts: [1, 1, 1, 1] } }), part('disp', 'hex', { label: 'HEX0' })],
  'b0 mg.a0; b1 mg.a1; b2 mg.a2; b3 mg.a3; mg.y disp.a'));

export const digitsDemo: Demo = {
  id: 'arch.m06.digits-demo',
  title: { ru: 'Готовый индикатор показывает код цифры', en: 'A ready display shows the code of a digit' },
  mode: 'event',
  file: DIGITS_DEMO,
  watch: ['b3', 'b2', 'b1', 'b0'],
  pace: 4000,
  script: [0, 1, 2, 5, 6, 8, 9].map((n) => ({
    set: { b3: (n >> 3) & 1, b2: (n >> 2) & 1, b1: (n >> 1) & 1, b0: n & 1 },
    caption: () => ({
      ru: `На входах код ${n.toString(2).padStart(4, '0')}, и индикатор показывает цифру ${n}. Для неё горят сегменты ${DIGIT_SEGMENTS[n].split('').join(', ')}.`,
      en: `The inputs carry the code ${n.toString(2).padStart(4, '0')}, and the display shows digit ${n}. Its lit segments are ${DIGIT_SEGMENTS[n].split('').join(', ')}.`,
    }),
  })),
};

const SIMPLIFY_DEMO = circuit('simplify-demo', chipDef('simplify-demo', ['a', 'b', 'c'], ['y'],
  [part('na', 'not'), part('nb', 'not'), part('nc', 'not'), part('g1', 'and'), part('i1', 'not'), part('g2', 'and'), part('i2', 'not'), part('g3', 'and')],
  'a na.a; b nb.a; c nc.a; na.y g1.a; nb.y g1.b; g1.y i1.a; a g2.a; nc.y g2.b; g2.y i2.a; i1.y g3.a; i2.y g3.b; g3.y y'));

export const simplifyDemo: Demo = {
  id: 'arch.m06.simplify-demo',
  title: { ru: 'Формула ¬(¬a·¬b)·¬(a·¬c) вентиль за вентилем', en: 'The formula ¬(¬a·¬b)·¬(a·¬c) gate by gate' },
  mode: 'event',
  file: SIMPLIFY_DEMO,
  watch: ['a', 'b', 'c', 'y'],
  pace: 4500,
  script: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 0, 1]].map(([a, b, c]) => ({
    set: { a, b, c },
    caption: (g: (name: string) => number | null) => ({
      ru: `При a = ${a}, b = ${b}, c = ${c} восемь вентилей дают y = ${bit(g('y'))}. Схема повторяет формулу буква в букву: по вентилю на каждое отрицание и каждое произведение.`,
      en: `At a = ${a}, b = ${b}, c = ${c} the eight gates give y = ${bit(g('y'))}. The circuit follows the formula letter by letter: one gate for each negation and each product.`,
    }),
  })),
};

export const LOGIC_SPECS: ChipSpec[] = [
  pressSpec, simplifySpec, notNandSpec, andNandSpec, orNandSpec, xorNandSpec, segESpec,
  mux2Spec, mux4Spec, dec2Spec, busSpec, parity4Spec, bcd7Spec,
  alarmSpec, majoritySpec, parity3Spec, segCSpec,
];
export const LOGIC_DEMOS: Demo[] = [pressDemo, simplifyDemo, nandDemo, digitsDemo, muxDemo, mux4Demo, decDemo, busDemo, chainDemo];
