// The circuits of module 4 for the circuit editor (engine/logic/editor): CMOS
// gates built from nMOS and pMOS transistors in the engine's switch mode.
// Each spec is checked for every input combination three ways: the output
// matches the function, no combination joins power to ground through
// conducting transistors (the short path is highlighted), and no output is
// left joined to neither power nor ground (it would only keep its old
// charge). The `transistors` field is the size of the reference circuit,
// shown to the learner next to the count of their own circuit.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { Demo } from '../../../engine/logic/demos';
import type { ChipSpec } from '../../../engine/logic/spec';
import type { CircuitFile } from '../../../engine/logic/types';

const gate = (id: string, inputs: string[], name: ChipSpec['name'], f: (i: ArrayLike<number>) => number, transistors: number): ChipSpec => ({
  id,
  name,
  inputs: inputs.map((n) => ({ name: n })),
  outputs: [{ name: 'y' }],
  mode: 'switch',
  transistors,
  comb(i, o) { o[0] = f(i) & 1; },
});

export const invSpec = gate('arch.m04.inv', ['a'], { ru: 'КМОП-инвертор: y = НЕ a', en: 'a CMOS inverter: y = NOT a' }, (i) => 1 - i[0], 2);
export const nand2Spec = gate('arch.m04.nand2', ['a', 'b'], { ru: 'НЕ-И на транзисторах: y = НЕ (a И b)', en: 'NAND from transistors: y = NOT (a AND b)' }, (i) => 1 - (i[0] & i[1]), 4);
export const nor2Spec = gate('arch.m04.nor2', ['a', 'b'], { ru: 'НЕ-ИЛИ на транзисторах: y = НЕ (a ИЛИ b)', en: 'NOR from transistors: y = NOT (a OR b)' }, (i) => 1 - (i[0] | i[1]), 4);
export const nand3Spec = gate('arch.m04.nand3', ['a', 'b', 'c'], { ru: 'НЕ-И на три входа: y = НЕ (a И b И c)', en: 'three-input NAND: y = NOT (a AND b AND c)' }, (i) => 1 - (i[0] & i[1] & i[2]), 6);
export const aoi21Spec = gate('arch.m04.aoi21', ['a', 'b', 'c'], { ru: 'И-ИЛИ-НЕ: y = НЕ ((a И b) ИЛИ c)', en: 'AND-OR-INVERT: y = NOT ((a AND b) OR c)' }, (i) => 1 - ((i[0] & i[1]) | i[2]), 6);
/** The exam pool. */
export const aoi22Spec = gate('arch.m04.aoi22', ['a', 'b', 'c', 'd'], { ru: 'И-ИЛИ-НЕ на четыре входа: y = НЕ ((a И b) ИЛИ (c И d))', en: 'four-input AND-OR-INVERT: y = NOT ((a AND b) OR (c AND d))' }, (i) => 1 - ((i[0] & i[1]) | (i[2] & i[3])), 8);
export const oai21Spec = gate('arch.m04.oai21', ['a', 'b', 'c'], { ru: 'ИЛИ-И-НЕ: y = НЕ ((a ИЛИ b) И c)', en: 'OR-AND-INVERT: y = NOT ((a OR b) AND c)' }, (i) => 1 - ((i[0] | i[1]) & i[2]), 6);
/** The inverted majority: y = 0 when at least two of the three inputs are 1. */
export const nmajSpec = gate('arch.m04.nmaj', ['a', 'b', 'c'], { ru: 'инверсия большинства: y = 0, когда единиц на входах хотя бы две', en: 'inverted majority: y = 0 when at least two inputs are 1' }, (i) => 1 - ((i[0] & i[1]) | (i[0] & i[2]) | (i[1] & i[2])), 12);

const rails = () => [
  part('vdd', 'power', { x: 360, y: 30, params: { fixed: true } }),
  part('gnd', 'ground', { x: 360, y: 470, params: { fixed: true } }),
];

/** Where the learner starts: the ports of the gate, power and ground, no transistors. */
const start = (id: string, inputs: string[]): CircuitFile => circuit(id, chipDef(id, inputs, ['y'], rails(), ''));
export const INV_START = start('m04-inv', ['a']);
export const NAND2_START = start('m04-nand2', ['a', 'b']);
export const NOR2_START = start('m04-nor2', ['a', 'b']);
export const NAND3_START = start('m04-nand3', ['a', 'b', 'c']);
export const AOI21_START = start('m04-aoi21', ['a', 'b', 'c']);
export const AOI22_START = start('m04-aoi22', ['a', 'b', 'c', 'd']);
export const OAI21_START = start('m04-oai21', ['a', 'b', 'c']);
export const NMAJ_START = start('m04-nmaj', ['a', 'b', 'c']);

// ── reference circuits (used by the tests and the demos) ─────────────────────

const P = (id: string, kind: 'pmos' | 'nmos', x: number, y: number) => part(id, kind, { x, y });

export const INV_REF = circuit('m04-inv', chipDef('m04-inv', ['a'], ['y'],
  [part('vdd', 'power', { x: 90, y: 130, params: { fixed: true } }), part('gnd', 'ground', { x: 90, y: 360, params: { fixed: true } }), P('p', 'pmos', 250, 120), P('n', 'nmos', 250, 300)],
  'a p.g; a n.g; vdd.y p.a; p.b y; y n.b; n.a gnd.y'));

export const NAND2_REF = circuit('m04-nand2', chipDef('m04-nand2', ['a', 'b'], ['y'],
  [part('vdd', 'power', { x: 80, y: 110, params: { fixed: true } }), part('gnd', 'ground', { x: 80, y: 420, params: { fixed: true } }), P('p1', 'pmos', 200, 100), P('p2', 'pmos', 360, 100), P('n1', 'nmos', 280, 250), P('n2', 'nmos', 280, 370)],
  'a p1.g; b p2.g; a n1.g; b n2.g; vdd.y p1.a; vdd.y p2.a; p1.b y; p2.b y; y n1.b; n1.a n2.b; n2.a gnd.y'));

export const NOR2_REF = circuit('m04-nor2', chipDef('m04-nor2', ['a', 'b'], ['y'],
  [...rails(), P('p1', 'pmos', 360, 110), P('p2', 'pmos', 360, 210), P('n1', 'nmos', 280, 350), P('n2', 'nmos', 440, 350)],
  'a p1.g; b p2.g; a n1.g; b n2.g; vdd.y p1.a; p1.b p2.a; p2.b y; y n1.a; y n2.a; n1.b gnd.y; n2.b gnd.y'));

export const NAND3_REF = circuit('m04-nand3', chipDef('m04-nand3', ['a', 'b', 'c'], ['y'],
  [...rails(), P('p1', 'pmos', 240, 150), P('p2', 'pmos', 360, 150), P('p3', 'pmos', 480, 150), P('n1', 'nmos', 360, 270), P('n2', 'nmos', 360, 340), P('n3', 'nmos', 360, 410)],
  'a p1.g; b p2.g; c p3.g; a n1.g; b n2.g; c n3.g; vdd.y p1.a; vdd.y p2.a; vdd.y p3.a; p1.b y; p2.b y; p3.b y; y n1.a; n1.b n2.a; n2.b n3.a; n3.b gnd.y'));

/** y = NOT(ab + c): pull-down (a series b) parallel c; pull-up (a parallel b) series c. */
export const AOI21_REF = circuit('m04-aoi21', chipDef('m04-aoi21', ['a', 'b', 'c'], ['y'],
  [...rails(), P('pa', 'pmos', 280, 110), P('pb', 'pmos', 440, 110), P('pc', 'pmos', 360, 210), P('na', 'nmos', 280, 320), P('nb', 'nmos', 280, 410), P('nc', 'nmos', 440, 360)],
  'a pa.g; b pb.g; c pc.g; a na.g; b nb.g; c nc.g; vdd.y pa.a; vdd.y pb.a; pa.b pc.a; pb.b pc.a; pc.b y; y na.a; na.b nb.a; nb.b gnd.y; y nc.a; nc.b gnd.y'));

/** A wrong AOI: the pMOS of c is in parallel with a and b, where it must be in series. */
export const AOI21_BROKEN = circuit('m04-aoi21', chipDef('m04-aoi21', ['a', 'b', 'c'], ['y'],
  [...rails(), P('pa', 'pmos', 280, 110), P('pb', 'pmos', 440, 110), P('pc', 'pmos', 360, 210), P('na', 'nmos', 280, 320), P('nb', 'nmos', 280, 410), P('nc', 'nmos', 440, 360)],
  'a pa.g; b pb.g; c pc.g; a na.g; b nb.g; c nc.g; vdd.y pa.a; vdd.y pb.a; vdd.y pc.a; pa.b y; pb.b y; pc.b y; y na.a; na.b nb.a; nb.b gnd.y; y nc.a; nc.b gnd.y'));

export const AOI22_REF = circuit('m04-aoi22', chipDef('m04-aoi22', ['a', 'b', 'c', 'd'], ['y'],
  [...rails(), P('pa', 'pmos', 240, 110), P('pb', 'pmos', 340, 110), P('pc', 'pmos', 300, 210), P('pd', 'pmos', 420, 210), P('na', 'nmos', 260, 320), P('nb', 'nmos', 260, 410), P('nc', 'nmos', 460, 320), P('nd', 'nmos', 460, 410)],
  'a pa.g; b pb.g; c pc.g; d pd.g; a na.g; b nb.g; c nc.g; d nd.g; vdd.y pa.a; vdd.y pb.a; pa.b pc.a; pb.b pc.a; pc.a pd.a; pc.b y; pd.b y; y na.a; na.b nb.a; nb.b gnd.y; y nc.a; nc.b nd.a; nd.b gnd.y'));

export const OAI21_REF = circuit('m04-oai21', chipDef('m04-oai21', ['a', 'b', 'c'], ['y'],
  [...rails(), P('pa', 'pmos', 280, 110), P('pb', 'pmos', 280, 210), P('pc', 'pmos', 440, 160), P('na', 'nmos', 280, 320), P('nb', 'nmos', 440, 320), P('nc', 'nmos', 360, 410)],
  'a pa.g; b pb.g; c pc.g; a na.g; b nb.g; c nc.g; vdd.y pa.a; pa.b pb.a; pb.b y; vdd.y pc.a; pc.b y; y na.a; y nb.a; na.b nc.a; nb.b nc.a; nc.b gnd.y'));

/** Inverted majority: pull-down ab + ac + bc as three series pairs in parallel, pull-up its complement (a+b)(a+c)(b+c). */
export const NMAJ_REF = circuit('m04-nmaj', chipDef('m04-nmaj', ['a', 'b', 'c'], ['y'],
  [
    ...rails(),
    P('n1', 'nmos', 200, 320), P('n2', 'nmos', 200, 410), P('n3', 'nmos', 360, 320), P('n4', 'nmos', 360, 410), P('n5', 'nmos', 520, 320), P('n6', 'nmos', 520, 410),
    P('p1', 'pmos', 200, 90), P('p2', 'pmos', 300, 90), P('p3', 'pmos', 200, 160), P('p4', 'pmos', 300, 160), P('p5', 'pmos', 200, 230), P('p6', 'pmos', 300, 230),
  ],
  [
    'a n1.g; b n2.g; a n3.g; c n4.g; b n5.g; c n6.g',
    'y n1.a; n1.b n2.a; n2.b gnd.y; y n3.a; n3.b n4.a; n4.b gnd.y; y n5.a; n5.b n6.a; n6.b gnd.y',
    'a p1.g; b p2.g; a p3.g; c p4.g; b p5.g; c p6.g',
    'vdd.y p1.a; vdd.y p2.a; p1.b p3.a; p2.b p3.a; p3.a p4.a; p3.b p5.a; p4.b p5.a; p5.a p6.a; p5.b y; p6.b y',
  ].join('; ')));

// ── demos ────────────────────────────────────────────────────────────────────

export const invDemo: Demo = {
  id: 'arch.m04.inv-demo',
  title: { ru: 'КМОП-инвертор: открыт ровно один транзистор', en: 'A CMOS inverter: exactly one transistor is on' },
  mode: 'switch',
  file: INV_REF,
  watch: ['a', 'y'],
  pace: 5000,
  script: [
    { set: { a: 0 }, caption: () => ({ ru: 'На входе a ноль. pMOS открыт и соединяет выход с питанием, nMOS закрыт: на выходе единица.', en: 'Input a is 0. The pMOS is on and joins the output to the supply, and the nMOS is off: the output is 1.' }) },
    { set: { a: 1 }, caption: () => ({ ru: 'На входе a единица. Теперь открыт nMOS и соединяет выход с землёй, а pMOS закрыт: на выходе ноль. Пути от питания к земле нет ни в одном из двух случаев.', en: 'Input a is 1. Now the nMOS is on and joins the output to ground, and the pMOS is off: the output is 0. In neither case is there a path from the supply to ground.' }) },
  ],
};

export const nandDemo: Demo = {
  id: 'arch.m04.nand-demo',
  title: { ru: 'НЕ-И: nMOS последовательно, pMOS параллельно', en: 'NAND: nMOS in series, pMOS in parallel' },
  mode: 'switch',
  file: NAND2_REF,
  watch: ['a', 'b', 'y'],
  pace: 5500,
  script: [
    { set: { a: 0, b: 0 }, caption: () => ({ ru: 'Оба входа в нуле. Оба pMOS открыты, оба nMOS закрыты: выход соединён с питанием, на нём единица.', en: 'Both inputs are 0. Both pMOS are on and both nMOS are off: the output is joined to the supply and carries 1.' }) },
    { set: { a: 1, b: 0 }, caption: () => ({ ru: 'a = 1, b = 0. Верхний nMOS открылся, но нижний закрыт, и цепочка к земле разорвана. Зато pMOS входа b открыт и держит выход у питания: на выходе единица.', en: 'a = 1, b = 0. The upper nMOS has turned on, but the lower one is off, so the chain to ground is broken. The pMOS of input b is on and holds the output at the supply: the output is 1.' }) },
    { set: { a: 1, b: 1 }, caption: () => ({ ru: 'Оба входа в единице. Оба nMOS открыты, цепочка к земле замкнулась, оба pMOS закрыты: на выходе ноль. Это единственное сочетание, при котором выход падает в ноль.', en: 'Both inputs are 1. Both nMOS are on, the chain to ground is closed, and both pMOS are off: the output is 0. This is the only combination at which the output drops to 0.' }) },
  ],
};

export const LOGIC_SPECS: ChipSpec[] = [invSpec, nand2Spec, nor2Spec, nand3Spec, aoi21Spec, aoi22Spec, oai21Spec, nmajSpec];
export const LOGIC_DEMOS: Demo[] = [invDemo, nandDemo];
