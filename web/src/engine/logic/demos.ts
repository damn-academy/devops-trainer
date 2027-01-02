// Running presets for the editor: a circuit that already works when the
// page opens, with a script of input changes and a sentence after each step
// about what has just happened in the circuit (the project rule: show first,
// then let the learner act). `DemoPlayer.step()` advances the script; the
// editor draws `values` and shows `caption`.

import type { Bi } from '../../core/i18n';
import { chipDef, circuit, part } from './build';
import { mapLibrary, type ChipModel } from './chip';
import { CycleSim } from './cycle';
import { EventSim } from './event';
import { flatten } from './flatten';
import { fullAdderGates, srLatch, cmosNand, reversibleAdder } from './refs';
import { SwitchSim } from './switch';
import type { Simulator } from './sim';
import type { CircuitFile, Mode, Val } from './types';

export interface DemoStep {
  set?: Record<string, number>;
  /** Clock periods to run after setting inputs. */
  tick?: number;
  /** The sentence shown after the step, from the values of the circuit. */
  caption(get: (name: string) => number | null): Bi;
}

export interface Demo {
  id: string;
  title: Bi;
  mode: Mode;
  file: CircuitFile;
  /** Nets whose values the caption and the view follow. */
  watch: string[];
  script: DemoStep[];
  /** Milliseconds a step stays on screen (the editor may use reading time instead). */
  pace?: number;
  /**
   * Behavioural models of chips the file declares by their ports only (a processor of module 11 made of the
   * learner's ALU32 and register file): the demo runs them as models, and the editor draws them from the ports.
   */
  models?: Record<string, ChipModel>;
}

const n = (x: number | null) => (x === null ? '?' : String(x));

const adderSteps: DemoStep[] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({
  set: { a: k & 1, b: (k >> 1) & 1, cin: (k >> 2) & 1 },
  caption: (get) => {
    const a = get('a'); const b = get('b'); const c = get('cin'); const s = get('s'); const co = get('cout');
    const sum = (a ?? 0) + (b ?? 0) + (c ?? 0);
    return {
      ru: `На входах A = ${n(a)}, B = ${n(b)} и перенос Cin = ${n(c)}. Сумматор складывает три бита: ${n(a)} + ${n(b)} + ${n(c)} = ${sum}, в двоичной записи ${sum.toString(2).padStart(2, '0')}, поэтому на выходе суммы S = ${n(s)}, а на выходе переноса Cout = ${n(co)}.`,
      en: `The inputs are A = ${n(a)}, B = ${n(b)} and carry Cin = ${n(c)}. The adder adds three bits: ${n(a)} + ${n(b)} + ${n(c)} = ${sum}, or ${sum.toString(2).padStart(2, '0')} in binary, so the sum output S = ${n(s)} and the carry output Cout = ${n(co)}.`,
    };
  },
}));

/** A 4-bit counter: four flip-flops and an incrementer of half adders. */
const counter = chipDef(
  'counter4', ['clk'], ['q:4'],
  [
    part('r', 'dff', { width: 4 }),
    part('sp', 'split', { params: { parts: [1, 1, 1, 1] } }),
    part('one', 'const', { params: { value: 1 } }),
    part('h0', 'chip:half-adder'), part('h1', 'chip:half-adder'), part('h2', 'chip:half-adder'), part('h3', 'chip:half-adder'),
    part('mg', 'merge', { params: { parts: [1, 1, 1, 1] } }),
  ],
  `clk r.clk; r.q q; r.q sp.a
   sp.y0 h0.a; one.y h0.b; sp.y1 h1.a; h0.c h1.b; sp.y2 h2.a; h1.c h2.b; sp.y3 h3.a; h2.c h3.b
   h0.s mg.a0; h1.s mg.a1; h2.s mg.a2; h3.s mg.a3; mg.y r.d`,
);

const halfAdderDef = chipDef('half-adder', ['a', 'b'], ['s', 'c'], [part('x', 'xor'), part('n', 'and')], 'a x.a; b x.b; a n.a; b n.b; x.y s; n.y c');

export const DEMOS: Demo[] = [
  {
    id: 'full-adder',
    title: { ru: 'Полный сумматор складывает три бита', en: 'A full adder adds three bits' },
    mode: 'event',
    file: circuit('full-adder', fullAdderGates),
    watch: ['a', 'b', 'cin', 's', 'cout'],
    script: adderSteps,
    pace: 4000,
  },
  {
    id: 'sr-latch',
    title: { ru: 'Защёлка из двух вентилей НЕ-ИЛИ помнит бит', en: 'A latch of two NOR gates remembers a bit' },
    mode: 'event',
    file: circuit('sr-latch', srLatch),
    watch: ['s', 'r', 'q', 'nq'],
    script: [
      { set: { s: 1, r: 0 }, caption: (g) => ({ ru: `Вход S получил 1, и защёлка перешла в состояние Q = ${n(g('q'))}: выход второго вентиля упал в 0 и через обратную связь держит первый вентиль в единице.`, en: `Input S got 1, and the latch went to Q = ${n(g('q'))}: the output of the second gate fell to 0 and, through the feedback, holds the first gate at 1.` }) },
      { set: { s: 0, r: 0 }, caption: (g) => ({ ru: `Оба входа вернулись в 0, а выход Q остался равен ${n(g('q'))}: защёлка помнит последнюю команду, потому что вентили держат друг друга.`, en: `Both inputs are back at 0, and output Q stays at ${n(g('q'))}: the latch remembers the last command because the gates hold each other.` }) },
      { set: { s: 0, r: 1 }, caption: (g) => ({ ru: `Вход R получил 1, и защёлка сбросилась: Q = ${n(g('q'))}.`, en: `Input R got 1, and the latch reset: Q = ${n(g('q'))}.` }) },
      { set: { s: 0, r: 0 }, caption: (g) => ({ ru: `Оба входа снова в 0, и выход Q по-прежнему равен ${n(g('q'))}: теперь защёлка хранит ноль.`, en: `Both inputs are at 0 again, and output Q still equals ${n(g('q'))}: now the latch stores a zero.` }) },
    ],
    pace: 4500,
  },
  {
    id: 'counter',
    title: { ru: 'Счётчик из триггеров прибавляет единицу на каждом такте', en: 'A counter of flip-flops adds one on every clock' },
    mode: 'cycle',
    file: circuit('counter4', counter, halfAdderDef),
    watch: ['q'],
    script: Array.from({ length: 16 }, () => ({
      tick: 1,
      caption: (g) => ({ ru: `Пришёл такт, и триггеры записали то, что подготовили полусумматоры: теперь счётчик показывает ${n(g('q'))}, а полусумматоры уже считают ${((g('q') ?? 0) + 1) % 16} для следующего такта.`, en: `A clock edge came, and the flip-flops stored what the half adders had prepared: the counter now shows ${n(g('q'))}, and the half adders are already computing ${((g('q') ?? 0) + 1) % 16} for the next clock.` }),
    })),
    pace: 2500,
  },
  {
    id: 'cmos-nand',
    title: { ru: 'Вентиль НЕ-И из четырёх транзисторов', en: 'A NAND gate of four transistors' },
    mode: 'switch',
    file: circuit('cmos-nand', cmosNand),
    watch: ['a', 'b', 'y'],
    script: [0, 1, 2, 3].map((k) => ({
      set: { a: k & 1, b: k >> 1 },
      caption: (g) => (g('a') === 1 && g('b') === 1
        ? { ru: 'Оба входа равны 1: оба nMOS-транзистора открыты и соединяют выход с землёй, оба pMOS закрыты, поэтому Y = 0.', en: 'Both inputs are 1: both nMOS transistors conduct and connect the output to ground, both pMOS are off, so Y = 0.' }
        : { ru: `A = ${n(g('a'))}, B = ${n(g('b'))}: хотя бы один pMOS-транзистор открыт и соединяет выход с питанием, а цепочка nMOS разорвана, поэтому Y = ${n(g('y'))}.`, en: `A = ${n(g('a'))}, B = ${n(g('b'))}: at least one pMOS transistor conducts and connects the output to power, while the nMOS chain is broken, so Y = ${n(g('y'))}.` }),
    })),
    pace: 4500,
  },
  {
    id: 'reversible-adder',
    title: { ru: 'Обратимый сумматор не теряет ни одного бита', en: 'A reversible adder loses no bit' },
    mode: 'cycle',
    file: circuit('rev-adder', reversibleAdder),
    watch: ['a', 'b', 'c', 's', 'cout', 'ga', 'gb'],
    script: [3, 5, 6, 7].map((k) => ({
      set: { a: k & 1, b: (k >> 1) & 1, c: (k >> 2) & 1, z: 0 },
      caption: (g) => ({ ru: `Входы A = ${n(g('a'))}, B = ${n(g('b'))}, C = ${n(g('c'))} дают сумму ${n(g('s'))} и перенос ${n(g('cout'))}, а выходы мусора ${n(g('ga'))} и ${n(g('gb'))} сохраняют остальное, так что по выходам входы восстанавливаются однозначно.`, en: `Inputs A = ${n(g('a'))}, B = ${n(g('b'))}, C = ${n(g('c'))} give sum ${n(g('s'))} and carry ${n(g('cout'))}, while the garbage outputs ${n(g('ga'))} and ${n(g('gb'))} keep the rest, so the inputs can be recovered from the outputs.` }),
    })),
    pace: 4500,
  },
];

export function demoById(id: string): Demo | undefined {
  return DEMOS.find((d) => d.id === id);
}

export interface DemoFrame {
  index: number;
  caption: Bi;
  values: Record<string, Val>;
}

/** Plays a demo in a loop: the circuit is running before the learner touches anything. */
export class DemoPlayer {
  readonly sim: Simulator;
  private k = 0;
  constructor(readonly demo: Demo) {
    const models = demo.models;
    const nl = flatten(demo.file, { library: mapLibrary([]), ...(models ? { behavioural: (id: string) => models[id] } : {}) });
    this.sim = demo.mode === 'switch' ? new SwitchSim(nl) : demo.mode === 'cycle' ? new CycleSim(nl) : new EventSim(nl);
  }
  step(): DemoFrame {
    const st = this.demo.script[this.k % this.demo.script.length];
    const index = this.k % this.demo.script.length;
    this.k++;
    for (const [name, v] of Object.entries(st.set ?? {})) this.sim.set(name, v);
    this.sim.settle();
    if (st.tick) this.sim.tick(st.tick);
    const get = (name: string) => { const v = this.sim.get(name); return v.d === 0 ? null : v.v & v.d; };
    return { index, caption: st.caption(get), values: Object.fromEntries(this.demo.watch.map((w) => [w, this.sim.get(w)])) };
  }
}
