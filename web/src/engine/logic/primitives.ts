// The primitives of the engine: their ports, names for the learner, CMOS
// cost and default delay. The meaning of each primitive is in exec.ts (event
// and cycle modes share it) and in switch.ts (transistors).

import type { Bi } from '../../core/i18n';
import type { Part } from './types';

export type Dir = 'in' | 'out' | 'io';
export interface PortSpec {
  name: string;
  width: number;
  dir: Dir;
}

export const Op = { NOT: 1, BUF: 2, AND: 3, OR: 4, NAND: 5, NOR: 6, XOR: 7, XNOR: 8, TRI: 9, MUX: 10, DEC: 11, SPLIT: 12, MERGE: 13, DLATCH: 14, DFF: 15, ROM: 16, RAM: 17, CELEM: 18, TOFF: 19, FRED: 20, CNOT: 21, KBD: 22, FB: 23, BEHAV: 24, RESOLVE: 25 } as const;
export type OpCode = (typeof Op)[keyof typeof Op];

export type Family = 'gate' | 'wiring' | 'seq' | 'memory' | 'source' | 'sink' | 'switch' | 'reversible' | 'async' | 'chip';

export interface PrimInfo {
  name: Bi;
  family: Family;
  op?: OpCode;
  /** Default delay in event mode. */
  delay: number;
  ports(p: Part): PortSpec[];
}

const w = (p: Part) => Math.max(1, Math.min(32, p.width ?? 1));
const n = (p: Part, lo: number, hi: number, def: number) => Math.max(lo, Math.min(hi, p.inputs ?? def));
const P = (name: string, width: number, dir: Dir = 'in'): PortSpec => ({ name, width, dir });
const LETTERS = 'abcdefgh';
const numParam = (p: Part, k: string, def: number) => (typeof p.params?.[k] === 'number' ? (p.params[k] as number) : def);
const boolParam = (p: Part, k: string) => p.params?.[k] === true;

/** Bit widths of the pieces of a splitter or merger (low bits first). */
export function pieces(p: Part): number[] {
  const ps = p.params?.parts;
  if (Array.isArray(ps) && ps.length && ps.every((x) => typeof x === 'number' && x >= 1)) return ps as number[];
  return Array.from({ length: w(p) }, () => 1);
}

const gate = (ru: string, en: string, op: OpCode): PrimInfo => ({
  name: { ru, en },
  family: 'gate',
  op,
  delay: 1,
  ports: (p) => [...Array.from({ length: n(p, 2, 8, 2) }, (_, i) => P(LETTERS[i], w(p))), P('y', w(p), 'out')],
});

export const PRIMS: Record<string, PrimInfo> = {
  not: { name: { ru: 'НЕ', en: 'NOT' }, family: 'gate', op: Op.NOT, delay: 1, ports: (p) => [P('a', w(p)), P('y', w(p), 'out')] },
  buf: { name: { ru: 'буфер', en: 'buffer' }, family: 'gate', op: Op.BUF, delay: 1, ports: (p) => [P('a', w(p)), P('y', w(p), 'out')] },
  and: gate('И', 'AND', Op.AND),
  or: gate('ИЛИ', 'OR', Op.OR),
  nand: gate('НЕ-И', 'NAND', Op.NAND),
  nor: gate('НЕ-ИЛИ', 'NOR', Op.NOR),
  xor: gate('исключающее ИЛИ', 'XOR', Op.XOR),
  xnor: gate('исключающее ИЛИ-НЕ', 'XNOR', Op.XNOR),
  tri: { name: { ru: 'буфер с третьим состоянием', en: 'tri-state buffer' }, family: 'gate', op: Op.TRI, delay: 1, ports: (p) => [P('a', w(p)), P('en', 1), P('y', w(p), 'out')] },
  mux: {
    name: { ru: 'мультиплексор', en: 'multiplexer' }, family: 'gate', op: Op.MUX, delay: 1,
    ports: (p) => { const s = n(p, 1, 3, 1); return [...Array.from({ length: 1 << s }, (_, i) => P(`d${i}`, w(p))), P('s', s), P('y', w(p), 'out')]; },
  },
  decoder: {
    name: { ru: 'дешифратор', en: 'decoder' }, family: 'gate', op: Op.DEC, delay: 1,
    ports: (p) => { const s = n(p, 1, 5, 2); return [P('s', s), ...(boolParam(p, 'en') ? [P('en', 1)] : []), ...Array.from({ length: 1 << s }, (_, i) => P(`y${i}`, 1, 'out'))]; },
  },
  split: {
    name: { ru: 'разветвитель шины', en: 'bus splitter' }, family: 'wiring', op: Op.SPLIT, delay: 0,
    ports: (p) => { const ps = pieces(p); return [P('a', ps.reduce((a, b) => a + b, 0)), ...ps.map((k, i) => P(`y${i}`, k, 'out'))]; },
  },
  merge: {
    name: { ru: 'сборщик шины', en: 'bus merger' }, family: 'wiring', op: Op.MERGE, delay: 0,
    ports: (p) => { const ps = pieces(p); return [...ps.map((k, i) => P(`a${i}`, k)), P('y', ps.reduce((a, b) => a + b, 0), 'out')]; },
  },
  const: { name: { ru: 'константа', en: 'constant' }, family: 'source', delay: 0, ports: (p) => [P('y', w(p), 'out')] },
  dlatch: { name: { ru: 'защёлка D', en: 'D latch' }, family: 'seq', op: Op.DLATCH, delay: 1, ports: (p) => [P('d', w(p)), P('e', 1), P('q', w(p), 'out')] },
  dff: {
    name: { ru: 'триггер D', en: 'D flip-flop' }, family: 'seq', op: Op.DFF, delay: 1,
    ports: (p) => [P('d', w(p)), P('clk', 1), ...(boolParam(p, 'en') ? [P('en', 1)] : []), ...(boolParam(p, 'rst') ? [P('rst', 1)] : []), P('q', w(p), 'out')],
  },
  rom: { name: { ru: 'ПЗУ', en: 'ROM' }, family: 'memory', op: Op.ROM, delay: 1, ports: (p) => [P('a', numParam(p, 'addr', 4)), P('d', w(p), 'out')] },
  ram: {
    name: { ru: 'ОЗУ', en: 'RAM' }, family: 'memory', op: Op.RAM, delay: 1,
    ports: (p) => [P('a', numParam(p, 'addr', 4)), P('din', w(p)), P('we', 1), P('clk', 1), P('dout', w(p), 'out')],
  },
  nmos: { name: { ru: 'транзистор nMOS', en: 'nMOS transistor' }, family: 'switch', delay: 0, ports: () => [P('g', 1), P('a', 1, 'io'), P('b', 1, 'io')] },
  pmos: { name: { ru: 'транзистор pMOS', en: 'pMOS transistor' }, family: 'switch', delay: 0, ports: () => [P('g', 1), P('a', 1, 'io'), P('b', 1, 'io')] },
  power: { name: { ru: 'питание', en: 'power' }, family: 'switch', delay: 0, ports: () => [P('y', 1, 'io')] },
  ground: { name: { ru: 'земля', en: 'ground' }, family: 'switch', delay: 0, ports: () => [P('y', 1, 'io')] },
  pullup: { name: { ru: 'подтягивающий резистор', en: 'pull-up resistor' }, family: 'switch', delay: 0, ports: () => [P('y', 1, 'io')] },
  toffoli: { name: { ru: 'вентиль Тоффоли', en: 'Toffoli gate' }, family: 'reversible', op: Op.TOFF, delay: 1, ports: () => [P('a', 1), P('b', 1), P('c', 1), P('ya', 1, 'out'), P('yb', 1, 'out'), P('yc', 1, 'out')] },
  fredkin: { name: { ru: 'вентиль Фредкина', en: 'Fredkin gate' }, family: 'reversible', op: Op.FRED, delay: 1, ports: () => [P('c', 1), P('a', 1), P('b', 1), P('yc', 1, 'out'), P('ya', 1, 'out'), P('yb', 1, 'out')] },
  cnot: { name: { ru: 'вентиль CNOT', en: 'CNOT gate' }, family: 'reversible', op: Op.CNOT, delay: 1, ports: () => [P('a', 1), P('b', 1), P('ya', 1, 'out'), P('yb', 1, 'out')] },
  celem: { name: { ru: 'C-элемент Мюллера', en: 'Muller C-element' }, family: 'async', op: Op.CELEM, delay: 1, ports: (p) => [P('a', w(p)), P('b', w(p)), P('y', w(p), 'out')] },
  switch: { name: { ru: 'переключатель', en: 'switch' }, family: 'source', delay: 0, ports: (p) => [P('y', w(p), 'out')] },
  button: { name: { ru: 'кнопка', en: 'button' }, family: 'source', delay: 0, ports: () => [P('y', 1, 'out')] },
  clock: { name: { ru: 'генератор такта', en: 'clock' }, family: 'source', delay: 0, ports: () => [P('y', 1, 'out')] },
  led: { name: { ru: 'светодиод', en: 'LED' }, family: 'sink', delay: 0, ports: () => [P('a', 1)] },
  // A lamp between its wire and ground: an indicator like the LED, and in switch mode a load that pulls its
  // node weakly to 0, so a lamp with no path to power is dark rather than holding charge.
  lamp: { name: { ru: 'лампа', en: 'lamp' }, family: 'sink', delay: 0, ports: () => [P('a', 1)] },
  // The virtual VGA monitor: sync and colour wires sampled on every pixel clock (vga.ts rebuilds the picture).
  vga: {
    name: { ru: 'монитор VGA', en: 'VGA monitor' }, family: 'sink', delay: 0,
    ports: (p) => [P('hs', 1), P('vs', 1), P('c', numParam(p, 'bpp', 1))],
  },
  seg7: { name: { ru: 'семисегментный индикатор', en: 'seven-segment display' }, family: 'sink', delay: 0, ports: () => [...'abcdefg'].map((c) => P(c, 1)).concat([P('dp', 1)]) },
  hex: { name: { ru: 'шестнадцатеричный индикатор', en: 'hex display' }, family: 'sink', delay: 0, ports: () => [P('a', 4)] },
  keyboard: { name: { ru: 'порт клавиатуры', en: 'keyboard port' }, family: 'memory', op: Op.KBD, delay: 1, ports: () => [P('rd', 1), P('clk', 1), P('d', 8, 'out'), P('av', 1, 'out')] },
  framebuffer: {
    name: { ru: 'кадровый буфер', en: 'framebuffer' }, family: 'memory', op: Op.FB, delay: 0,
    ports: (p) => [P('x', numParam(p, 'xbits', 6)), P('y', numParam(p, 'ybits', 6)), P('c', numParam(p, 'bpp', 1)), P('we', 1), P('clk', 1)],
  },
};

/** CMOS transistor cost of one primitive in this model. */
export function transistors(p: Part): number {
  const k = w(p);
  const m = p.inputs ?? 2;
  switch (p.type) {
    case 'not': return 2 * k;
    case 'buf': return 4 * k;
    case 'nand': case 'nor': return 2 * m * k;
    case 'and': case 'or': return (2 * m + 2) * k;
    case 'xor': case 'xnor': return 12 * (Math.max(2, m) - 1) * k;
    case 'tri': return 8 * k;
    case 'mux': { const s = n(p, 1, 3, 1); return (1 << s) * 6 * k + 2 * s; }
    case 'decoder': { const s = n(p, 1, 5, 2); return (1 << s) * (2 * s + 2) + 2 * s; }
    case 'dlatch': return 12 * k;
    case 'dff': return 24 * k;
    case 'celem': return 12 * k;
    case 'rom': return (1 << numParam(p, 'addr', 4)) * k;
    case 'ram': return 6 * (1 << numParam(p, 'addr', 4)) * k;
    case 'nmos': case 'pmos': return 1;
    default: return 0;
  }
}

/** The name of a part for the learner: `вентиль И g3` / `AND gate g3`. */
export function partTitle(type: string, path: string): Bi {
  const info = PRIMS[type];
  if (info?.family === 'gate' && type !== 'mux' && type !== 'decoder' && type !== 'tri' && type !== 'buf') {
    return { ru: `вентиль ${info.name.ru} ${path}`, en: `${info.name.en} gate ${path}` };
  }
  if (info) return { ru: `${info.name.ru} ${path}`, en: `${info.name.en} ${path}` };
  return { ru: `микросхема ${path}`, en: `chip ${path}` };
}
