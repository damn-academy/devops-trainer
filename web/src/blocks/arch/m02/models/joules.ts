// arch.m02.joules — «Счётчик джоулей» (plan §6, module 2). One node of a
// gate switches back and forth. On every rising edge a bucket of charge
// Q = CV flows from the supply into the node's capacitance: the supply
// gives Q·V = CV² of energy, half of it turns into heat in the resistance
// of the path and half stays in the capacitance. On the falling edge the
// stored half runs to ground and turns into heat too. The counter adds the
// joules, and the last step multiplies one node by the number of nodes, the
// share that switches and the frequency: that is the power of the chip and
// the reading of its thermometer.

import { bi, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../deep/explainers/kit';
import { CHIPS } from '../../data/chips';
import './models.css';
import { C_PER_UM } from './wire';

/**
 * Nodes of the model chip that can switch. A round model number: the same
 * order as the billion transistors of the textbook chip below, whose
 * switching power Harris works out in Lecture 7.
 */
export const NODES = 1e9;

// The capacitance choices come from the 65 nm textbook chip in data/chips.ts
// (Harris, Lecture 7): a transistor carries 1 fF/µm of gate and 0.8 fF/µm of
// diffusion per micrometre of width; a logic transistor is 12 λ = 0.3 µm wide,
// a memory transistor 4 λ = 0.1 µm. A node between two inverters joins the
// drains of one nMOS and one pMOS with the gates of the next nMOS and pMOS,
// which is the gate and the diffusion of two transistors: 2 · W · 1.8 fF/µm.
const H = CHIPS.find((c) => c.id === 'harris-65nm-soc')!.facts as Record<string, number>;
const perUm = (H.gateCapFFPerUm + H.diffCapFFPerUm) * 1e-15;
const nodeOf = (widthLambda: number): number => 2 * widthLambda * H.lambdaUm * perUm;
/** A node between two inverters of memory-sized transistors, of logic-sized ones, and the logic node with 5 µm of wire (Lecture 14: 0.2 fF/µm). */
export const NODE_CAPS = {
  memory: nodeOf(H.memoryWidthLambda),
  logic: nodeOf(H.logicWidthLambda),
  wired: nodeOf(H.logicWidthLambda) + 5 * C_PER_UM,
};
const capId = (c: number): string => String(Number(c.toPrecision(3)));
const capLabel = (c: number, l: 'ru' | 'en'): string => { const x = String(Number((c * 1e15).toPrecision(3))); return `${l === 'ru' ? x.replace('.', ',') : x} ${l === 'ru' ? 'фФ' : 'fF'}`; };

export interface JouleState {
  v: number;
  c: number;
  f: number;
  alpha: number;
  /** Edges so far in this run. */
  edges: number;
  /** Which way the last edge went. */
  edge: 'none' | 'rise' | 'fall' | 'chip';
  /** Energy taken from the supply so far, J. */
  drawn: number;
  /** Energy turned into heat so far, J. */
  heat: number;
  /** Energy per cycle (rise and fall) of one node, J: C·V². */
  perCycle: number;
  /** Power of the whole chip, W. */
  power: number;
}

export const chipPower = (v: number, c: number, f: number, alpha: number): number => NODES * alpha * c * v * v * f;

/** A number of joules or watts with an SI prefix in the page's notation. */
export function eng(x: number, unit: Bi, lang: 'ru' | 'en'): string {
  const pre: [number, Bi][] = [[1, bi('', '')], [1e-3, bi('м', 'm')], [1e-6, bi('мк', 'µ')], [1e-9, bi('н', 'n')], [1e-12, bi('п', 'p')], [1e-15, bi('ф', 'f')]];
  const a = Math.abs(x);
  if (a === 0) return `0 ${unit[lang]}`;
  const [k, p] = pre.find(([k]) => a >= k * 0.9995) ?? pre[pre.length - 1];
  const s = Number((x / k).toPrecision(3)).toString();
  return `${lang === 'ru' ? s.replace('.', ',') : s} ${p[lang]}${unit[lang]}`;
}

const J = bi('Дж', 'J');
const Wt = bi('Вт', 'W');

export function joulesRun(p: Params): Frame<JouleState>[] {
  const v = Number(p.v ?? 1);
  const c = Number(p.c ?? capId(NODE_CAPS.logic));
  const f = Number(p.f ?? 2e9);
  const alpha = Number(p.alpha ?? 0.05);
  const perCycle = c * v * v;
  const power = chipPower(v, c, f, alpha);
  const base = { v, c, f, alpha, perCycle, power };
  const both = (ru: (l: 'ru') => string, en: (l: 'en') => string): Bi => bi(ru('ru'), en('en'));
  const frames: Frame<JouleState>[] = [{
    id: 'rest',
    caption: both(
      (l) => `Узел вентиля разряжен, на его выходе 0. Ёмкость узла ${eng(c, bi('Ф', 'F'), l)}, питание ${eng(v, bi('В', 'V'), l)}. Счётчик энергии стоит на нуле.`,
      (l) => `The gate’s node is discharged, and its output is 0. The node’s capacitance is ${eng(c, bi('Ф', 'F'), l)} and the supply ${eng(v, bi('В', 'V'), l)}. The energy counter stands at zero.`,
    ),
    focus: 'node',
    state: { ...base, edges: 0, edge: 'none', drawn: 0, heat: 0 },
  }];
  let drawn = 0, heat = 0;
  for (let k = 1; k <= 4; k++) {
    const rise = k % 2 === 1;
    if (rise) { drawn += perCycle; heat += perCycle / 2; } else heat += perCycle / 2;
    frames.push({
      id: `e${k}`,
      caption: rise
        ? both(
          (l) => `Выход переключается с 0 на 1. Из питания в ёмкость узла перетекает ведёрко заряда Q = CV, и питание отдаёт энергию CV² = ${eng(perCycle, J, l)}. Половина этой энергии нагрела сопротивление пути, а половина осталась в ёмкости.`,
          (l) => `The output switches from 0 to 1. A bucket of charge Q = CV flows from the supply into the node’s capacitance, and the supply gives up CV² = ${eng(perCycle, J, l)} of energy. Half of it heated the resistance of the path, and half stayed in the capacitance.`,
        )
        : both(
          (l) => `Выход переключается с 1 на 0. Заряд из ёмкости уходит в землю, и запасённая половина, ${eng(perCycle / 2, J, l)}, тоже превращается в тепло. Питание на этом фронте ничего не отдаёт.`,
          (l) => `The output switches from 1 to 0. The charge in the capacitance runs to ground, and the stored half, ${eng(perCycle / 2, J, l)}, also turns into heat. The supply gives nothing on this edge.`,
        ),
      focus: rise ? 'supply' : 'ground',
      state: { ...base, edges: k, edge: rise ? 'rise' : 'fall', drawn, heat },
    });
  }
  const ghz = f / 1e9;
  frames.push({
    id: 'chip',
    caption: both(
      (l) => `Один узел за один цикл, подъём и спуск, тратит ${eng(perCycle, J, l)}. В кристалле модели миллиард узлов, в каждом цикле переключаются ${Math.round(alpha * 100)} % из них, а частота ${ghz} ГГц означает ${ghz} ${pluralRu(ghz, ['миллиард', 'миллиарда', 'миллиардов'])} циклов в секунду. Перемножив, получаем мощность ${eng(power, Wt, l)}: столько тепла кристалл отдаёт каждую секунду.`,
      (l) => `One node spends ${eng(perCycle, J, l)} per cycle, up and down. The model chip has a billion nodes, ${Math.round(alpha * 100)} % of them switch in each cycle, and a frequency of ${ghz} GHz means ${ghz} billion cycles per second. Multiplied together, this gives a power of ${eng(power, Wt, l)}: that much heat leaves the chip every second.`,
    ),
    focus: 'thermo',
    state: { ...base, edges: 4, edge: 'chip', drawn, heat },
  });
  return frames;
}

const vLabel = (v: number, l: 'ru' | 'en') => `${String(v).replace('.', l === 'ru' ? ',' : '.')} ${l === 'ru' ? 'В' : 'V'}`;

export const joulesScene: Scene<JouleState> = {
  id: 'arch.m02.joules',
  title: bi('Счётчик джоулей', 'The joule counter'),
  summary: bi(
    'Слева питание, посередине узел вентиля с его ёмкостью, внизу земля. Синие ведёрка — заряд, который при переключении на 1 перетекает из питания в ёмкость, а при переключении на 0 уходит в землю. Оранжевые — энергия, которая превратилась в тепло. Рядом стоят счётчик энергии и термометр кристалла.',
    'On the left is the supply, in the middle the gate’s node with its capacitance, at the bottom the ground. The blue buckets are charge that flows from the supply into the capacitance when the output switches to 1 and runs to ground when it switches to 0. The orange ones are energy that has turned into heat. Next to them are the energy counter and the chip’s thermometer.',
  ),
  legend: [
    { cls: 'sw-m2bucket', text: bi('ведёрко заряда Q = CV', 'a bucket of charge Q = CV') },
    { cls: 'sw-m2heat', text: bi('энергия, которая стала теплом', 'energy that has become heat') },
  ],
  knobs: [
    { id: 'v', label: bi('Напряжение питания', 'Supply voltage'), kind: 'choice', default: '1', group: bi('Один узел', 'One node'), options: [0.5, 0.75, 1, 1.2].map((v) => ({ id: String(v), label: bi(vLabel(v, 'ru'), vLabel(v, 'en')) })) },
    { id: 'c', label: bi('Ёмкость узла вместе с проводами', 'Capacitance of the node with its wires'), kind: 'choice', default: capId(NODE_CAPS.logic), group: bi('Один узел', 'One node'),
      options: [NODE_CAPS.memory, NODE_CAPS.logic, NODE_CAPS.wired].map((c) => ({ id: capId(c), label: bi(capLabel(c, 'ru'), capLabel(c, 'en')) })) },
    { id: 'f', label: bi('Частота переключений', 'Switching frequency'), kind: 'choice', default: '2000000000', group: bi('Весь кристалл', 'The whole chip'),
      options: [1e9, 2e9, 3e9, 4e9].map((f) => ({ id: String(f), label: bi(`${f / 1e9} ГГц`, `${f / 1e9} GHz`) })) },
    { id: 'alpha', label: bi('Доля узлов, которые переключаются в каждом цикле', 'Share of nodes that switch in each cycle'), kind: 'choice', default: '0.05', group: bi('Весь кристалл', 'The whole chip'),
      options: [0.02, 0.05, 0.1].map((a) => ({ id: String(a), label: bi(`${Math.round(a * 100)} %`, `${Math.round(a * 100)} %`) })) },
  ],
  asks: [{
    id: 'half-v',
    prompt: bi('Напряжение питания снижают с 1 до 0,5 В, ёмкость, частота и доля узлов остаются прежними. Во сколько раз изменится мощность кристалла?', 'The supply voltage goes down from 1 to 0.5 V, and the capacitance, frequency and share of nodes stay the same. By what factor does the chip’s power change?'),
    options: [
      { id: '4', text: bi('Станет вчетверо меньше', 'It becomes four times smaller') },
      { id: '2', text: bi('Станет вдвое меньше', 'It becomes half as large') },
      { id: '8', text: bi('Станет в восемь раз меньше', 'It becomes eight times smaller') },
      { id: '1', text: bi('Не изменится: переключений столько же', 'It stays the same: there are as many switchings') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'v' && String(c.value) === '0.5' && String(p.v ?? '1') === '1',
    resolve: (f) => { const s = f[f.length - 1].state as JouleState; const r = chipPower(1, s.c, s.f, s.alpha) / s.power; return String(Math.round(r)); },
    why: bi('Напряжение входит в энергию дважды: ведёрко заряда Q = CV вдвое меньше, и каждый кулон несёт вдвое меньше энергии. Поэтому CV² уменьшается вчетверо.', 'The voltage enters the energy twice: the bucket of charge Q = CV is half as large, and each coulomb carries half the energy. So CV² becomes four times smaller.'),
  }],
  cards: {
    supply: { title: bi('Питание', 'The supply'), what: bi('Источник напряжения V, от которого работает кристалл. При каждом переключении узла на 1 питание отдаёт заряд Q = CV и энергию Q · V = CV².', 'The voltage source V that powers the chip. Each time a node switches to 1, the supply gives the charge Q = CV and the energy Q · V = CV².'), who: bi('Ручка «Напряжение питания».', 'The “Supply voltage” knob.'), whoLabel: bi('Что его меняет', 'What changes it') },
    node: { title: bi('Узел вентиля', 'The gate’s node'), what: bi('Выход вентиля вместе с проводами и входами, которые к нему подключены. Всё это вместе ведёт себя как конденсатор ёмкостью C, и чтобы поднять на нём напряжение до V, нужно принести заряд CV. Три значения ёмкости на ручке взяты из учебного примера Харриса для процесса 65 нм при 1 В: каждый микрометр ширины транзистора даёт 1 фФ ёмкости затвора и 0,8 фФ у стока и истока. Узел между двумя инверторами соединяет стоки двух транзисторов со входами двух следующих, поэтому у логических транзисторов шириной 0,3 мкм он выходит 1,08 фФ, у транзисторов размера ячейки памяти шириной 0,1 мкм — 0,36 фФ, а если к логическому узлу добавить 5 мкм провода по 0,2 фФ на микрометр, получится 2,08 фФ.', 'A gate’s output together with the wires and inputs connected to it. All of this acts as a capacitor of capacitance C, and raising its voltage to V takes a charge of CV. The three capacitance values on the knob come from Harris’s textbook example for a 65 nm process at 1 V: each micrometre of a transistor’s width gives 1 fF of gate capacitance and 0.8 fF at its drain and source. A node between two inverters joins the drains of two transistors to the inputs of the next two, so with logic transistors 0.3 µm wide it comes to 1.08 fF, with memory-cell-sized transistors 0.1 µm wide to 0.36 fF, and adding 5 µm of wire at 0.2 fF per micrometre to the logic node gives 2.08 fF.'), who: bi('Ручка «Ёмкость узла вместе с проводами».', 'The “Capacitance of the node with its wires” knob.'), whoLabel: bi('Что её меняет', 'What changes it') },
    ground: { title: bi('Земля', 'The ground'), what: bi('Провод с нулевым напряжением. При переключении на 0 заряд из ёмкости уходит в землю, а энергия, которая в ней хранилась, превращается в тепло.', 'The wire at zero voltage. When the node switches to 0, the charge in the capacitance runs to ground, and the energy stored in it turns into heat.'), who: bi('Всё, что ушло в землю, уже стало теплом.', 'Everything that reaches ground has already become heat.'), whoLabel: bi('Куда уходит энергия', 'Where the energy goes') },
    counter: { title: bi('Счётчик энергии', 'The energy counter'), what: bi('Сколько энергии питание отдало одному узлу с начала прогона и сколько её уже стало теплом. За полный цикл, подъём и спуск, обе цифры растут на CV².', 'How much energy the supply has given one node since the start of the run and how much of it has already become heat. Over a full cycle, up and down, both numbers grow by CV².'), who: bi('Растёт на каждом фронте.', 'Grows on every edge.'), whoLabel: bi('Когда меняется', 'When it changes') },
    thermo: { title: bi('Термометр кристалла', 'The chip’s thermometer'), what: bi('Мощность всего кристалла: миллиард узлов, умноженный на долю тех, что переключаются, на энергию цикла CV² и на частоту. Столько джоулей тепла кристалл отдаёт каждую секунду, и их нужно отвести радиатором.', 'The power of the whole chip: a billion nodes times the share that switches, times the cycle energy CV², times the frequency. That many joules of heat leave the chip every second, and a heat sink has to carry them away.'), who: bi('Ручки «Частота переключений» и «Доля узлов».', 'The “Switching frequency” and “Share of nodes” knobs.'), whoLabel: bi('Что его меняет', 'What changes it') },
  },
  autoplay: true,
  firstTouch: 'knob-v',
  size: (narrow) => (narrow ? { w: 380, h: 520 } : { w: 900, h: 330 }),
  run: (p) => joulesRun(p),
  draw(g, f, v) {
    const s = f.state;
    const l = t(bi('ru', 'en')) as 'ru' | 'en';
    const nw = v.narrow;
    const sx = 30, sy = 40, nx = nw ? 200 : 260, ny = 150, gy = 280;
    g.append(el('supply', joulesScene, f.focus === 'supply' ? 'dx-focus' : '', rect(sx, sy, 110, 60, 'box-ok', 8), text(sx + 55, sy + 24, t(bi('питание', 'supply')), 'dx-small', 0, 'middle'), text(sx + 55, sy + 48, vLabel(s.v, l), 'dx-big dx-mono', 0, 'middle')));
    g.append(line([sx + 110, sy + 30], [nx, sy + 30], 'm2-line'), line([nx, sy + 30], [nx, ny - 20], 'm2-line'));
    const high = s.edge === 'rise';
    g.append(el('node', joulesScene, f.focus === 'node' ? 'dx-focus' : '', rect(nx - 45, ny - 20, 90, 8, 'm2-plate', 2), rect(nx - 45, ny + 4, 90, 8, 'm2-plate', 2),
      text(nx + 56, ny, `C = ${eng(s.c, bi('Ф', 'F'), l)}`, 'dx-small dx-mono'), text(nx + 56, ny + 18, high ? t(bi('выход: 1', 'output: 1')) : t(bi('выход: 0', 'output: 0')), 'dx-small')));
    g.append(line([nx, ny + 12], [nx, gy], 'm2-line'));
    g.append(el('ground', joulesScene, f.focus === 'ground' ? 'dx-focus' : '', line([nx - 40, gy], [nx + 40, gy], 'm2-line'), line([nx - 26, gy + 8], [nx + 26, gy + 8], 'm2-line'), line([nx - 12, gy + 16], [nx + 12, gy + 16], 'm2-line'), text(nx - 50, gy + 4, t(bi('земля', 'ground')), 'dx-small', 0, 'end')));
    // the bucket of the last edge
    const bucket = (at: Pt, from: Pt | undefined, cls: string, label: string) => {
      const b = mover(from, at, v, rect(-22, -12, 44, 24, cls, 5), text(0, 4, label, 'dx-small dx-mono', 0, 'middle'));
      g.append(b);
    };
    if (s.edge === 'rise') {
      bucket([nx, ny - 44], [sx + 110, sy + 30], 'm2-bucket', 'Q');
      bucket([nx - 90, ny - 4], [nx - 45, sy + 30], 'm2-heat', '½');
    }
    if (s.edge === 'fall') {
      bucket([nx, gy - 30], [nx, ny - 44], 'm2-bucket', 'Q');
      bucket([nx - 90, gy - 40], [nx, ny], 'm2-heat', '½');
    }
    // counter
    const cx = nw ? 30 : 500, cy = nw ? 330 : 40;
    g.append(el('counter', joulesScene, f.focus === 'counter' ? 'dx-focus' : '', rect(cx, cy, 210, 92, 'box', 8),
      text(cx + 10, cy + 20, t(bi('отдало питание', 'given by the supply')), 'dx-small dx-muted'), text(cx + 10, cy + 42, eng(s.drawn, J, l), 'dx-big dx-mono'),
      text(cx + 10, cy + 64, t(bi('стало теплом', 'became heat')), 'dx-small dx-muted'), text(cx + 10, cy + 84, eng(s.heat, J, l), 'dx-mono')));
    // thermometer
    const tx = nw ? 270 : 760, ty = nw ? 320 : 30;
    const share = s.edge === 'chip' ? Math.min(1, s.power / 200) : 0;
    const th = 200;
    g.append(el('thermo', joulesScene, f.focus === 'thermo' ? 'dx-focus' : '', rect(tx, ty, 26, th, 'm2-thermo', 13), rect(tx + 5, ty + 5 + (th - 10) * (1 - share), 16, (th - 10) * share, 'm2-mercury', 8),
      text(tx + 13, ty - 10, t(bi('мощность кристалла', 'chip power')), 'dx-small dx-muted', 0, 'middle'),
      text(tx + 13, ty + th + 20, s.edge === 'chip' ? eng(s.power, Wt, l) : '—', 'dx-small dx-mono', 0, 'middle'),
      text(tx + 36, ty + 10, '200 ' + t(Wt), 'dx-small dx-muted'), text(tx + 36, ty + th, '0', 'dx-small dx-muted')));
  },
  delta(prev, next, c) {
    const a = prev[prev.length - 1].state, b = next[next.length - 1].state;
    if (c.kind !== 'param') return null;
    const r = b.power / a.power;
    const ratio = (l: 'ru' | 'en') => (r >= 1 ? `${Number(r.toPrecision(3))}` : `${Number((1 / r).toPrecision(3))}`).replace('.', l === 'ru' ? ',' : '.');
    return bi(
      `Мощность кристалла была ${eng(a.power, Wt, 'ru')}, стала ${eng(b.power, Wt, 'ru')}: в ${ratio('ru')} раза ${r >= 1 ? 'больше' : 'меньше'}.`,
      `The chip’s power was ${eng(a.power, Wt, 'en')} and is now ${eng(b.power, Wt, 'en')}: ${ratio('en')} times ${r >= 1 ? 'more' : 'less'}.`,
    );
  },
  done: bi('Удвойте частоту и посмотрите на термометр: мощность растёт вдвое. Затем снизьте напряжение с 1 до 0,75 В: мощность падает почти вдвое, хотя частота осталась высокой. Поэтому процессор, которому не нужна полная скорость, снижает и частоту, и напряжение.', 'Double the frequency and watch the thermometer: the power doubles. Then lower the voltage from 1 to 0.75 V: the power drops almost by half, even though the frequency stays high. That is why a processor that does not need full speed lowers both its frequency and its voltage.'),
};
