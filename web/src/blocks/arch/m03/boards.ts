// The breadboards of module 3 (widget semi.breadboard of module 2). Every
// board opens with a circuit that already works, and every goal reads the
// solver's values (semi.facts/v1): the current through a part, never the
// layout, so any circuit that gives the asked current passes.

import { bi } from '../../../core/i18n';
import type { BoardKind, BoardLayout, BoardPart } from '../../../engine/semi/board';
import type { BreadboardProps } from '../../../engine/semi/breadboard';

const grid = (cols: number): BoardLayout => ({ cols, rows: 3, ground: 'C1' });

/** Lesson 4: a diode put in backwards. 5 V, an ammeter, 1 kΩ and a diode from C4 to B4; the goal is the forward current, 4.2–4.4 mA. */
export const DIODE_BOARD: BreadboardProps = {
  id: 'arch.m03.diode',
  title: bi('Цепь с диодом', 'A circuit with a diode'),
  layout: grid(4),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 5, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A2' },
    { id: 'am1', kind: 'ammeter', from: 'A2', to: 'A4', fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 1000, fixed: true },
    { id: 'd1', kind: 'diode', from: 'C4', to: 'B4' },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: ['diode', 'wire'],
  firstTouch: { point: 'B4', part: 'd1' },
  intro: bi('Цепь собрана, но амперметр показывает почти ноль: диод D1 стоит анодом к минусу батареи, и на его p-n-переходе обратное смещение.', 'The circuit is built, but the ammeter reads almost zero: the diode D1 has its anode towards the minus of the battery, and its p-n junction is under reverse bias.'),
  goals: [{
    id: 'forward',
    label: bi('Амперметр показывает ток диода в прямом направлении: от 4,2 до 4,4 мА', 'The ammeter shows the diode’s forward current: 4.2 to 4.4 mA'),
    check: { when: 'semi.parts[id=am1].i >= 0.0042 && semi.parts[id=am1].i <= 0.0044 && semi.shorts = 0' },
  }],
};

/** Lesson 4: an LED from 3.3 V. It opens at 330 Ω and about 4.7 mA; the goal is 10 mA ± 10 %. */
export const LED_BOARD: BreadboardProps = {
  id: 'arch.m03.led',
  title: bi('Светодиод от 3,3 В', 'An LED from 3.3 V'),
  layout: grid(4),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A2' },
    { id: 'am1', kind: 'ammeter', from: 'A2', to: 'A4', fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 330 },
    { id: 'led1', kind: 'led', from: 'B4', to: 'C4', color: 'red', fixed: true },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: ['resistor', 'wire'],
  firstTouch: { point: 'B4', part: 'r1' },
  intro: bi('Светодиод светится вполсилы: резистор на 330 Ом пропускает около 4,7 мА, а красному светодиоду нужно 10 мА.', 'The LED glows at half strength: the 330 Ω resistor lets through about 4.7 mA, while the red LED needs 10 mA.'),
  goals: [{
    id: 'ten-ma',
    label: bi('Через светодиод идёт 10 мА ± 10 % (от 9 до 11 мА), и он не перегорел', 'The LED carries 10 mA ± 10 % (9 to 11 mA), and it has not burnt out'),
    check: { when: 'semi.parts[id=led1].i >= 0.009 && semi.parts[id=led1].i <= 0.011 && semi.parts[id=led1].burnt = false && semi.shorts = 0' },
  }],
};

/** The diode currents of the lab, A: five points of the characteristic from 0.05 to 10 mA. */
export const LAB_POINTS: { id: string; lo: number; hi: number; ru: string; en: string }[] = [
  { id: 'd2', lo: 0.00004, hi: 0.00006, ru: '0,05 мА (от 0,04 до 0,06 мА)', en: '0.05 mA (0.04 to 0.06 mA)' },
  { id: 'd3', lo: 0.0004, hi: 0.0006, ru: '0,5 мА (от 0,4 до 0,6 мА)', en: '0.5 mA (0.4 to 0.6 mA)' },
  { id: 'd4', lo: 0.0018, hi: 0.0022, ru: '2 мА (от 1,8 до 2,2 мА)', en: '2 mA (1.8 to 2.2 mA)' },
  { id: 'd5', lo: 0.0045, hi: 0.0055, ru: '5 мА (от 4,5 до 5,5 мА)', en: '5 mA (4.5 to 5.5 mA)' },
  { id: 'd6', lo: 0.009, hi: 0.011, ru: '10 мА (от 9 до 11 мА)', en: '10 mA (9 to 11 mA)' },
];

const labStart = (): BoardPart[] => {
  const parts: BoardPart[] = [{ id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 5, fixed: true }];
  for (let k = 2; k <= 6; k++) {
    parts.push(
      { id: `w${k}`, kind: 'wire', from: `A${k - 1}`, to: `A${k}`, fixed: true },
      { id: `r${k}`, kind: 'resistor', from: `A${k}`, to: `B${k}`, value: 1000 },
      { id: `d${k}`, kind: 'diode', from: `B${k}`, to: `C${k}`, fixed: true },
      { id: `g${k}`, kind: 'wire', from: `C${k}`, to: `C${k - 1}`, fixed: true },
    );
  }
  return parts;
};

const LAB_PALETTE: BoardKind[] = [];

/** The lab: five diode branches on one 5 V battery; the learner sets each resistor so that its diode carries one point's current. */
export const LAB_BOARD: BreadboardProps = {
  id: 'arch.m03.lab',
  title: bi('Пять ветвей с диодами', 'Five diode branches'),
  layout: grid(6),
  start: labStart(),
  palette: LAB_PALETTE,
  firstTouch: { point: 'B2', part: 'r2' },
  intro: bi('Батарея на 5 В питает пять одинаковых ветвей, и в каждой резистор на 1 кОм и диод. Сейчас через все диоды идёт одинаковый ток, около 4,3 мА, и на всех одинаковое напряжение.', 'A 5 V battery feeds five identical branches, each with a 1 kΩ resistor and a diode. Right now all the diodes carry the same current, about 4.3 mA, and have the same voltage.'),
  goals: LAB_POINTS.map((q, k) => ({
    id: q.id,
    label: bi(`Ветвь ${k + 1}: через диод D${k + 2} идёт ${q.ru}`, `Branch ${k + 1}: the diode D${k + 2} carries ${q.en}`),
    check: { when: `semi.parts[id=${q.id}].i >= ${q.lo} && semi.parts[id=${q.id}].i <= ${q.hi} && semi.shorts = 0` },
  })),
};
