// The breadboards of module 2 (widget semi.breadboard). Every board opens
// with a circuit that already works; every goal reads the solver's values
// (semi.facts/v1), so any circuit that gives the asked value passes.
// Module 2 has no diodes or LEDs in its palettes: they come in module 3.

import { bi } from '../../../core/i18n';
import type { BreadboardProps } from '../../../engine/semi/breadboard';
import type { BoardKind, BoardLayout } from '../../../engine/semi/board';

const PAL: BoardKind[] = ['resistor', 'wire'];
const grid = (pins: BoardLayout['pins'] = {}): BoardLayout => ({ cols: 4, rows: 3, ground: 'C1', pins });

/** Lesson 1: Ohm's law. A 5 V battery, an ammeter and a resistor; the goal is 2 mA. */
export const OHM_BOARD: BreadboardProps = {
  id: 'arch.m02.ohm',
  title: bi('Цепь: батарея, амперметр и резистор', 'The circuit: a battery, an ammeter and a resistor'),
  layout: grid(),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 5, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A2' },
    { id: 'am1', kind: 'ammeter', from: 'A2', to: 'A4', fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'C4', value: 1000 },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: PAL,
  firstTouch: { point: 'A4', part: 'r1' },
  intro: bi('Цепь уже собрана и работает: батарея на 5 В гонит ток через амперметр и резистор на 1 кОм, и амперметр показывает 5 мА.', 'The circuit is already built and working: a 5 V battery drives a current through the ammeter and a 1 kΩ resistor, and the ammeter reads 5 mA.'),
  goals: [{
    id: 'two-ma',
    label: bi('Амперметр показывает 2 мА (от 1,96 до 2,04 мА), короткого замыкания нет', 'The ammeter reads 2 mA (1.96 to 2.04 mA), and there is no short circuit'),
    check: { when: 'semi.parts[id=am1].i >= 0.00196 && semi.parts[id=am1].i <= 0.00204 && semi.shorts = 0' },
  }],
};

/** Lesson 1: Kirchhoff's current law. Two branches draw 3 mA from a 6 V battery; the goal is 5 mA in the common wire. */
export const KCL_BOARD: BreadboardProps = {
  id: 'arch.m02.kcl',
  title: bi('Цепь с развилкой', 'A circuit with a junction'),
  layout: grid(),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 6, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A2', fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A2', to: 'C2', value: 3000 },
    { id: 'w2', kind: 'wire', from: 'A2', to: 'A3' },
    { id: 'r2', kind: 'resistor', from: 'A3', to: 'C3', value: 6000 },
    { id: 'w3', kind: 'wire', from: 'C3', to: 'C2' },
    { id: 'w4', kind: 'wire', from: 'C2', to: 'C1' },
  ],
  palette: PAL,
  firstTouch: { point: 'A2', part: 'w1' },
  intro: bi('Цепь работает: от батареи на 6 В ток идёт по общему проводу w1 к развилке A2 и там делится между резисторами R1 и R2.', 'The circuit works: from the 6 V battery the current runs along the common wire w1 to the junction A2 and splits there between the resistors R1 and R2.'),
  goals: [{
    id: 'five-ma',
    label: bi('По общему проводу w1 идёт 5 мА (от 4,9 до 5,1 мА), короткого замыкания нет', 'The common wire w1 carries 5 mA (4.9 to 5.1 mA), and there is no short circuit'),
    check: { when: 'semi.parts[id=w1].i >= 0.0049 && semi.parts[id=w1].i <= 0.0051 && semi.shorts = 0' },
  }],
};

const gate = (label: 'gate') => ({ B4: { name: label, label: bi('вход вентиля', 'gate input') } });

/** Lesson 2: a 1 V driver charges a 0.2 pF gate input; the goal is half the supply in 0.5 ns ±10 %. */
export const RC_BOARD: BreadboardProps = {
  id: 'arch.m02.rc',
  title: bi('Выход вентиля заряжает вход следующего', 'A gate output charges the next input'),
  layout: grid(gate('gate')),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 1, fixed: true },
    { id: 'sw1', kind: 'switch', from: 'A1', to: 'A4', closed: true, fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 10000 },
    { id: 'c1', kind: 'capacitor', from: 'B4', to: 'C4', value: 0.2e-12, fixed: true },
    { id: 'w1', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: PAL,
  transient: { windowNs: 5 },
  firstTouch: { part: 'r1' },
  intro: bi('Переключатель замкнут в момент 0, и выход на 1 В заряжает вход вентиля ёмкостью 0,2 пФ через резистор 10 кОм. График ниже показывает, как медленно растёт напряжение на входе.', 'The switch closes at time 0, and the 1 V output charges a 0.2 pF gate input through a 10 kΩ resistor. The graph below shows how slowly the input voltage rises.'),
  goals: [{
    id: 'half',
    label: bi('Напряжение на входе вентиля доходит до половины питания за 0,5 нс (от 0,45 до 0,55 нс)', 'The voltage on the gate input reaches half the supply in 0.5 ns (0.45 to 0.55 ns)'),
    check: { when: 'semi.charge[label=gate].halfNs >= 0.45 && semi.charge[label=gate].halfNs <= 0.55 && semi.shorts = 0' },
  }],
};

const out = { B4: { name: 'out', label: bi('выход', 'output') } };

/** The lab, part 1: a divider that gives 1.2 V from 3.3 V within 5 %. */
export const DIVIDER_BOARD: BreadboardProps = {
  id: 'arch.m02.lab-divider',
  title: bi('Делитель напряжения', 'A voltage divider'),
  layout: grid(out),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A4' },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 1000 },
    { id: 'r2', kind: 'resistor', from: 'B4', to: 'C4', value: 1000 },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: PAL,
  firstTouch: { point: 'B4' },
  intro: bi('На плате работает делитель из двух одинаковых резисторов по 1 кОм, и на выходе B4 половина от 3,3 В, то есть 1,65 В.', 'The board holds a working divider of two equal 1 kΩ resistors, and the output B4 has half of 3.3 V, that is 1.65 V.'),
  goals: [{
    id: 'v12',
    label: bi('На выходе 1,2 В с точностью 5 % (от 1,14 до 1,26 В), короткого замыкания нет', 'The output is 1.2 V within 5 % (1.14 to 1.26 V), and there is no short circuit'),
    check: { when: 'semi.nodes[label=out].v >= 1.14 && semi.nodes[label=out].v <= 1.26 && semi.shorts = 0' },
  }],
};

/** The lab, part 2: charge a 1 pF gate input from 3.3 V to half the supply in 2 ns ±10 %. */
export const LAB_RC_BOARD: BreadboardProps = {
  id: 'arch.m02.lab-rc',
  title: bi('Зарядить вход до порога за 2 нс', 'Charge the input to the threshold in 2 ns'),
  layout: grid(gate('gate')),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 3.3, fixed: true },
    { id: 'sw1', kind: 'switch', from: 'A1', to: 'A4', closed: false },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 1000 },
    { id: 'c1', kind: 'capacitor', from: 'B4', to: 'C4', value: 1e-12, fixed: true },
    { id: 'w1', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: ['resistor', 'wire', 'switch'],
  transient: { windowNs: 10 },
  firstTouch: { part: 'sw1' },
  intro: bi('Переключатель пока разомкнут, поэтому вход вентиля ёмкостью 1 пФ не заряжается и график лежит на нуле. Замкните переключатель, и выход на 3,3 В начнёт заряжать вход через резистор 1 кОм.', 'The switch is open for now, so the 1 pF gate input does not charge and the graph lies at zero. Close the switch, and the 3.3 V output will start charging the input through a 1 kΩ resistor.'),
  goals: [{
    id: 'half2',
    label: bi('Вход доходит до половины питания, 1,65 В, за 2 нс (от 1,8 до 2,2 нс)', 'The input reaches half the supply, 1.65 V, in 2 ns (1.8 to 2.2 ns)'),
    check: { when: 'semi.charge[label=gate].halfNs >= 1.8 && semi.charge[label=gate].halfNs <= 2.2 && semi.shorts = 0' },
  }],
};

/** The exam board: a 5 V battery and a divider to change; the exam task says which voltage to get. */
export const EXAM_BOARD: BreadboardProps = {
  id: 'arch.exam.m02.bench',
  machine: 'bench',
  title: bi('Плата экзамена: делитель от батареи на 5 В', 'The exam board: a divider from a 5 V battery'),
  layout: grid(out),
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 5, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A4' },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 1000 },
    { id: 'r2', kind: 'resistor', from: 'B4', to: 'C4', value: 1000 },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: PAL,
};
