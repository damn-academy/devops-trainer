// csmath.m00.doubling — «Удвоение и прибавление» (lesson 0.4а) and its
// second mode «Сложные проценты» (lesson 0.4б). In the first mode two strips
// grow day by day: one gets one cell a day, the other is multiplied by 2
// (or 1.5, or 1.08); a switch puts the vertical axis on a logarithmic scale,
// where the multiplied strip becomes a straight line. In the second mode a
// deposit of 1 at 100 % a year has its interest added n times a year; the
// balance climbs in n steps, and as n grows the end of the year approaches
// 2.718…, never passing it.

import { bi, pluralRu, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { V2 } from '../../../engine/scene/plane-math';
import { compound, overtakeDay, race } from './logic';
import './plane-legend.css';

export interface DoublingState {
  mode: 'race' | 'interest';
  days: number;
  factor: number;
  log: boolean;
  rows: { day: number; add: number; mul: number }[];
  n: number;
  balance: number[];
}

const big = (v: number): Bi => {
  if (v >= 1e6) {
    const e = Math.floor(Math.log10(v));
    const m = v / 10 ** e;
    return bi(`${m.toFixed(2).replace('.', ',')}·10^${e}`, `${m.toFixed(2)}·10^${e}`);
  }
  const r = Math.round(v * 100) / 100;
  return bi(r.toLocaleString('ru-RU').replace(/\s/g, ' '), r.toLocaleString('en-US'));
};
const dec = (v: number, d = 4): Bi => bi(v.toFixed(d).replace('.', ','), v.toFixed(d));

export function doublingRun(p: Record<string, unknown>): Frame<DoublingState>[] {
  const mode = p.mode === 'interest' ? 'interest' : 'race';
  const days = Math.max(1, Math.round(Number(p.days) || 10));
  const factor = Number(p.factor) || 2;
  const n = Math.max(1, Math.round(Number(p.n) || 1));
  return [{ id: 'now', caption: bi('Модель в текущем состоянии.', 'The model in its current state.'), state: { mode, days, factor, log: !!p.log, rows: race(days, factor), n, balance: compound(n) } }];
}

export const doublingModel: PlaneModel<DoublingState> = {
  id: 'csmath.m00.doubling',
  block: 'csmath',
  title: bi('Удвоение и прибавление', 'Doubling and adding'),
  summary: bi(
    'В режиме «Гонка двух полос» каждая точка показывает число клеток в полосе в конце дня: серые точки принадлежат полосе, к которой каждый день прибавляют одну клетку, а бирюзовые точки принадлежат полосе, которую каждый день умножают на одно и то же число. Переключатель «Логарифмическая шкала по вертикали» меняет вертикальную ось: равные шаги по ней означают не прибавление, а умножение в 10 раз. В режиме «Сложные проценты» лестница показывает вклад в 1 монету под 100 % годовых, когда проценты начисляют n раз в год, а пунктир отмечает уровень 2,718.',
    'In the mode Race of two strips each point is the number of cells in a strip at the end of a day: grey points belong to the strip that gets one cell a day, and teal ones to the strip that is multiplied by the same number every day. The Logarithmic vertical scale switch changes the vertical axis: equal steps along it mean not adding but multiplying by 10. In the mode Compound interest the staircase shows a deposit of 1 coin at 100 % a year when interest is added n times a year, and the dashed line marks the level 2.718.',
  ),
  concepts: ['csmath.exponent-growth', 'csmath.logarithm'],
  knobs: [
    { id: 'mode', label: bi('Что показывает модель', 'What the model shows'), kind: 'choice', default: 'race', options: [{ id: 'race', label: bi('Гонка двух полос', 'Race of two strips') }, { id: 'interest', label: bi('Сложные проценты', 'Compound interest') }] },
    { id: 'days', label: bi('Сколько дней прошло', 'How many days have passed'), kind: 'range', default: 10, min: 1, max: 40, step: 1, when: (p) => p.mode !== 'interest' },
    { id: 'factor', label: bi('Во сколько раз растёт вторая полоса за день', 'How many times the second strip grows in a day'), kind: 'choice', default: '2', options: [{ id: '2', label: bi('в 2 раза', '2 times') }, { id: '1.5', label: bi('в 1,5 раза', '1.5 times') }, { id: '1.08', label: bi('в 1,08 раза, то есть на 8 %', '1.08 times, that is by 8 %') }], when: (p) => p.mode !== 'interest' },
    { id: 'log', label: bi('Логарифмическая шкала по вертикали', 'Logarithmic vertical scale'), kind: 'toggle', default: false, when: (p) => p.mode !== 'interest' },
    { id: 'n', label: bi('Сколько раз в год начисляют проценты', 'How many times a year interest is added'), kind: 'choice', default: '1', options: [1, 2, 4, 12, 52, 365].map((k) => ({ id: String(k), label: bi(String(k), String(k)) })), when: (p) => p.mode === 'interest' },
  ],
  cards: {
    pl: {
      title: bi('Поле графика', 'The plot'),
      what: bi('По горизонтали отложены дни или доли года, а по вертикали отложено число клеток в полосе или сумма на вкладе. На логарифмической шкале подписи по вертикали растут в 10 раз на каждом шаге.', 'Days or parts of a year run horizontally; the number of cells in a strip or the money in the deposit runs vertically. On the logarithmic scale the vertical labels grow 10 times at each step.'),
      who: bi('Что нарисовано, решают ручки над моделью: режим, число дней, множитель, шкала и частота начисления.', 'The knobs above the model decide what is drawn: the mode, the number of days, the factor, the scale and how often interest is added.'),
      whoLabel: bi('Что меняет картину', 'What changes the picture'),
    },
  },
  legend: [
    { cls: 'pl-fam-data', text: bi('полоса, к которой прибавляют одну клетку в день', 'the strip that gets one cell a day') },
    { cls: 'pl-fam-model', text: bi('полоса, которую умножают, и лестница вклада', 'the strip that is multiplied, and the staircase of the deposit') },
    { cls: 'pl-fam-muted', text: bi('пунктир: уровень 2,718 в режиме сложных процентов', 'dashed line: the level 2.718 in the compound-interest mode') },
  ],
  asks: [
    {
      id: 'log-line',
      prompt: bi('Вы включаете логарифмическую шкалу, где каждый шаг вверх означает умножение на 10. Как лягут точки полосы, которую умножают каждый день на одно и то же число?', 'You turn on the logarithmic scale, where every step up means multiplying by 10. How will the points of the strip that is multiplied by the same number every day lie?'),
      options: [
        { id: 'line', text: bi('На прямую линию', 'On a straight line') },
        { id: 'steep', text: bi('На кривую, которая загибается вверх ещё круче', 'On a curve that bends up even more steeply') },
        { id: 'flat', text: bi('На горизонтальную линию', 'On a horizontal line') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'log' && c.value === true && p.mode !== 'interest',
      resolve: () => 'line',
      why: bi('Каждый день число клеток умножается на одно и то же число, а на логарифмической шкале умножение на одно и то же число — это один и тот же шаг вверх. Равные шаги вверх за равные дни и дают прямую.', 'Every day the number of cells is multiplied by the same number, and on a logarithmic scale multiplying by the same number is the same step up. Equal steps up over equal days give a straight line.'),
    },
    {
      id: 'interest-cap',
      prompt: bi('Проценты начисляют всё чаще: раз в месяц, раз в неделю, раз в день. Что будет с вкладом к концу года?', 'Interest is added ever more often: once a month, once a week, once a day. What happens to the deposit by the end of the year?'),
      options: [
        { id: 'cap', text: bi('Он немного растёт, но не переходит уровень 2,72', 'It grows a little but does not cross the level 2.72') },
        { id: 'double', text: bi('С каждым шагом он удваивается', 'It doubles at every step') },
        { id: 'inf', text: bi('Он растёт без предела, если начислять достаточно часто', 'It grows without bound if interest is added often enough') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'n' && p.mode === 'interest' && Number(c.value) >= 12,
      resolve: () => 'cap',
      why: bi('Чем чаще начисляют проценты, тем меньше процент за один раз: при n начислениях вклад умножается на (1 + 1/n) n раз. Рост от частоты быстро замедляется: 2,6130 при 12 начислениях, 2,7146 при 365, и ни при каком n сумма не переходит 2,7183.', 'The more often interest is added, the smaller each portion: with n additions the deposit is multiplied by (1 + 1/n) n times. The gain from frequency slows quickly: 2.6130 with 12 additions, 2.7146 with 365, and no n takes the sum past 2.7183.'),
    },
  ],
  run: (p) => doublingRun(p),
  size: (n) => (n ? { w: 360, h: 320 } : { w: 600, h: 380 }),
  plane: (f) => {
    const s = f.state;
    if (s.mode === 'interest') {
      const n = s.n;
      const items: PlaneItem[] = [
        { t: 'fn', f: (x: number) => (x >= 1 ? s.balance[n] : s.balance[Math.floor(x * n + 1e-9)]), a: 0, b: 1, fam: 'model', sig: `n${n}` },
        { t: 'line', a: [0, Math.E], b: [1, Math.E], fam: 'muted', dash: true, label: '2,718' },
        { t: 'point', at: [1, s.balance[n]], fam: 'model', label: s.balance[n].toFixed(4) },
      ];
      return { props: { x: [-0.05, 1.15], y: [0.8, 3], grid: 0.5, items, xLabel: 't', yLabel: '₽' } };
    }
    const ys = (v: number) => (s.log ? Math.log10(v) : v);
    const top = s.log ? Math.max(1, Math.ceil(Math.log10(s.rows[s.days].mul) + 0.3)) : Math.max(s.rows[s.days].mul, s.rows[s.days].add) * 1.12;
    const addPts: V2[] = s.rows.map((r) => [r.day, ys(r.add)]);
    const mulPts: V2[] = s.rows.map((r) => [r.day, ys(r.mul)]);
    const labels: PlaneItem[] = s.log ? Array.from({ length: top + 1 }, (_, k): PlaneItem => ({ t: 'label', at: [-s.days * 0.02, k], text: k === 0 ? '1' : `10^${k}`, fam: 'muted' })) : [];
    const items: PlaneItem[] = [
      { t: 'cloud', pts: addPts, fam: 'data', r: 3 },
      { t: 'cloud', pts: mulPts, fam: 'model', r: 3 },
      ...labels,
    ];
    return { props: { x: [-s.days * 0.12, s.days + 1], y: [s.log ? -0.3 : -top * 0.04, top], grid: false, numbers: !s.log, items, xLabel: 'd' } };
  },
  values: (f) => {
    const s = f.state;
    const r = s.rows[s.days];
    return { mode: s.mode, day: s.days, add: r.add, mul: r.mul, overtake: overtakeDay(s.factor), n: s.n, balance: s.balance[s.n] };
  },
  describe: (f) => {
    const s = f.state;
    if (s.mode === 'interest') return bi(`Проценты начисляют ${s.n} ${pluralRu(s.n, ['раз', 'раза', 'раз'])} в год, каждый раз по 1/${s.n} от суммы на вкладе. К концу года на вкладе будет ${dec(s.balance[s.n]).ru}.`, `Interest is added ${s.n} times a year, each time 1/${s.n} of the balance. By the end of the year the deposit holds ${dec(s.balance[s.n]).en}.`);
    const r = s.rows[s.days];
    return bi(
      `Позади ${s.days} ${pluralRu(s.days, ['день', 'дня', 'дней'])}. В полосе, к которой каждый день прибавляют одну клетку, число клеток равно ${big(r.add).ru}, а в полосе, которую каждый день умножают на ${String(s.factor).replace('.', ',')}, оно равно ${big(r.mul).ru}. Шкала по вертикали ${s.log ? 'логарифмическая' : 'обычная'}.`,
      `${s.days} days have passed. The strip that gets a cell a day has ${big(r.add).en} cells; the strip multiplied by ${s.factor} has ${big(r.mul).en}. The scale is ${s.log ? 'logarithmic' : 'ordinary'}.`,
    );
  },
  delta: (prev, next, c) => {
    if (c.kind !== 'param') return null;
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.id === 'log') return b.log ? bi('Вертикальная ось стала логарифмической: теперь каждый шаг вверх означает умножение на 10, и точки умножаемой полосы выстроились в прямую.', 'The vertical axis became logarithmic: every step up now means multiplying by 10, and the points of the multiplied strip lined up straight.') : bi('Вертикальная ось снова обычная: равные шаги означают прибавление, и умножаемая полоса снова уходит круто вверх.', 'The vertical axis is ordinary again: equal steps mean adding, and the multiplied strip shoots steeply up again.');
    if (c.id === 'n') return bi(`Начислений в год было ${a.n}, стало ${b.n}. К концу года на вкладе было ${dec(a.balance[a.n]).ru}, стало ${dec(b.balance[b.n]).ru}.`, `There were ${a.n} additions a year, now there are ${b.n}. The year-end balance was ${dec(a.balance[a.n]).en} and is now ${dec(b.balance[b.n]).en}.`);
    if (c.id === 'days') return bi((b.days >= a.days ? `Позади ${b.days} ${pluralRu(b.days, ['день', 'дня', 'дней'])} вместо ${a.days}: прибавляемая полоса выросла на ${b.days - a.days} ${pluralRu(b.days - a.days, ['клетку', 'клетки', 'клеток'])}, а умножаемая полоса выросла в ${String(Math.round(b.factor ** (b.days - a.days) * 100) / 100).replace('.', ',')} раза.` : `Позади ${b.days} ${pluralRu(b.days, ['день', 'дня', 'дней'])} вместо ${a.days}: прибавляемая полоса стала короче на ${a.days - b.days} ${pluralRu(a.days - b.days, ['клетку', 'клетки', 'клеток'])}, а умножаемая полоса уменьшилась в ${String(Math.round(b.factor ** (a.days - b.days) * 100) / 100).replace('.', ',')} раза.`), (b.days >= a.days ? `${b.days} days have passed instead of ${a.days}: the added strip grew by ${b.days - a.days} cells and the multiplied one ${Math.round(b.factor ** (b.days - a.days) * 100) / 100} times.` : `${b.days} days have passed instead of ${a.days}: the added strip is ${a.days - b.days} cells shorter and the multiplied one is ${Math.round(b.factor ** (a.days - b.days) * 100) / 100} times smaller.`));
    return null;
  },
  done: bi('Поставьте множитель 1,08 и 40 дней, затем включите логарифмическую шкалу: даже медленный рост на 8 % в день выглядит на такой шкале прямой, только пологой.', 'Set the factor to 1.08 and 40 days, then turn on the logarithmic scale: even slow growth of 8 % a day is a straight line on such a scale, only a gentle one.'),
};
