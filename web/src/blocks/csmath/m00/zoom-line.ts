// csmath.m00.zoom-line — «Числовая прямая с лупой» (lesson 0.1). A number
// line seen through a magnifier of 1×, 10×, 100× or 1000×; every fraction
// whose denominator does not exceed the limit N is marked on it. The learner
// puts the point √2 (the number whose square is 2) or the point 3/7 on the
// line and raises N: for 3/7 a fraction lands exactly on the point as soon as
// N reaches 7, while for √2 the closest fraction keeps creeping up and never
// arrives. The word «корень» is not used: lesson 0.2 introduces it.

import { bi, fmt, pluralRu, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { niceStep, ticks } from '../../../engine/scene/plane-math';
import { bestFraction, fractionsIn } from './logic';
import './plane-legend.css';

export interface ZoomState {
  target: number;
  name: string;
  zoom: number;
  maxQ: number;
  lo: number;
  hi: number;
  marks: { p: number; q: number; v: number }[];
  best: { p: number; q: number; err: number };
}

const TARGETS: Record<string, { v: number; name: string; label: Bi }> = {
  sqrt2: { v: Math.SQRT2, name: '√2', label: bi('√2, число, квадрат которого равен 2', '√2, the number whose square is 2') },
  frac: { v: 3 / 7, name: '3/7', label: bi('3/7, обычная дробь', '3/7, an ordinary fraction') },
};

const ru = (v: number, d = 6) => String(Number(v.toFixed(d))).replace('.', ',');
const en = (v: number, d = 6) => String(Number(v.toFixed(d)));
/** The error written so that a beginner reads it: «меньше одной миллионной» instead of 1e-7. */
const errText = (e: number): Bi => (e < 1e-12 ? bi('ноль: дробь попала в точку', 'zero: the fraction hits the point') : e < 1e-6 ? bi('меньше одной миллионной', 'less than one millionth') : bi(ru(e), en(e)));

export function zoomRun(p: Record<string, unknown>): Frame<ZoomState>[] {
  const tg = TARGETS[String(p.target)] ?? TARGETS.sqrt2;
  const zoom = Number(p.zoom) || 1;
  const maxQ = Math.max(1, Math.round(Number(p.maxq) || 1));
  const half = 1.5 / zoom;
  const lo = tg.v - half;
  const hi = tg.v + half;
  const marks = fractionsIn(lo, hi, maxQ, 240);
  const best = bestFraction(tg.v, maxQ);
  // The caption says what the drawing shows now: the closest fraction and its miss (not «the model in its current state»).
  const e = errText(best.err);
  const caption = best.err < 1e-12
    ? bi(`Знаменатель не больше ${maxQ}: дробь ${best.p}/${best.q} попадает в ${tg.name} точно.`, `Denominator at most ${maxQ}: the fraction ${best.p}/${best.q} hits ${tg.name} exactly.`)
    : bi(`Знаменатель не больше ${maxQ}: ближе всего к ${tg.name} дробь ${best.p}/${best.q}, и она промахивается на ${e.ru}.`, `Denominator at most ${maxQ}: the closest fraction to ${tg.name} is ${best.p}/${best.q}, and it misses by ${e.en}.`);
  return [{ id: 'now', caption, state: { target: tg.v, name: tg.name, zoom, maxQ, lo, hi, marks, best } }];
}

export const zoomLineModel: PlaneModel<ZoomState> = {
  id: 'csmath.m00.zoom-line',
  block: 'csmath',
  title: bi('Числовая прямая с лупой', 'The number line under a magnifier'),
  summary: bi(
    'Модель показывает отрезок числовой прямой под лупой. Короткие серые чёрточки отмечают все дроби, у которых знаменатель не больше выбранного предела N, коричневая точка обозначает число, которое вы поставили на прямую, а красная чёрточка отмечает ближайшую к нему дробь. Надпись над прямой показывает, на сколько эта дробь промахивается. Лупа увеличивает отрезок в 10, 100 и 1000 раз, чтобы стали видны промахи, незаметные глазу.',
    'The model shows a piece of the number line under a magnifier. The short grey ticks mark all the fractions whose denominator does not exceed the chosen limit N, the brown point is the number you put on the line, and the red tick marks the fraction closest to it. The label above the line shows by how much that fraction misses. The magnifier enlarges the piece 10, 100 and 1000 times, so that misses too small for the eye become visible.',
  ),
  concepts: ['csmath.number-sets'],
  knobs: [
    { id: 'target', label: bi('Какое число стоит на прямой', 'Which number stands on the line'), kind: 'choice', default: 'sqrt2', options: Object.entries(TARGETS).map(([id, x]) => ({ id, label: x.label })) },
    { id: 'maxq', label: bi('Знаменатель дробей не больше N', 'Denominator of the fractions at most N'), kind: 'range', default: 5, min: 1, max: 60, step: 1 },
    {
      id: 'zoom',
      label: bi('Увеличение лупы', 'Magnification'),
      kind: 'choice',
      default: '1',
      options: [
        { id: '1', label: bi('1×, отрезок длиной 3', '1×, a piece of length 3') },
        { id: '10', label: bi('10×, отрезок длиной 0,3', '10×, a piece of length 0.3') },
        { id: '100', label: bi('100×, отрезок длиной 0,03', '100×, a piece of length 0.03') },
        { id: '1000', label: bi('1000×, отрезок длиной 0,003', '1000×, a piece of length 0.003') },
      ],
    },
  ],
  cards: {
    pl: {
      title: bi('Отрезок числовой прямой', 'A piece of the number line'),
      what: bi('Каждая точка прямой изображает число. Серые чёрточки отмечают дроби p/q, у которых знаменатель q не больше N; чем больше N, тем гуще они стоят. Подписи под прямой обозначают обычные деления, как на линейке.', 'Every point of the line is a number. The grey ticks mark the fractions p/q whose denominator q is at most N; the larger N, the denser they stand. The labels under the line are ordinary divisions, as on a ruler.'),
      who: bi('Ручка «Увеличение лупы» решает, какой отрезок вокруг выбранного числа виден, а ручка «Знаменатель дробей не больше N» решает, какие дроби отмечены.', 'The Magnification knob decides which piece around the chosen number is visible, and the Denominator knob decides which fractions are marked.'),
      whoLabel: bi('Что меняет картину', 'What changes the picture'),
    },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('дроби со знаменателем не больше N', 'fractions with a denominator at most N') },
    { cls: 'pl-fam-accent', text: bi('число, которое вы поставили на прямую', 'the number you put on the line') },
    { cls: 'pl-fam-error', text: bi('ближайшая к нему дробь', 'the fraction closest to it') },
  ],
  asks: [
    {
      id: 'hit',
      prompt: bi('На прямой стоит √2, и вы увеличиваете N. Найдётся ли дробь, которая попадёт в эту точку точно?', '√2 stands on the line, and you raise N. Will some fraction land on this point exactly?'),
      options: [
        { id: 'never', text: bi('Нет: дроби будут подбираться всё ближе, но точного попадания не будет никогда', 'No: fractions will creep ever closer, but there will never be an exact hit') },
        { id: 'big', text: bi('Да, но для этого нужен знаменатель больше 60', 'Yes, but it needs a denominator above 60') },
        { id: 'soon', text: bi('Да, уже при N около 10', 'Yes, already at N of about 10') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'maxq' && p.target === 'sqrt2',
      resolve: () => 'never',
      why: bi('Ни одна дробь не равна √2, сколь угодно большой ни взять знаменатель. Строгое доказательство этого факта будет в модуле 2, в уроке о доказательстве от противного, а модель показывает то же глазами: промах уменьшается, но не исчезает.', 'No fraction equals √2, however large a denominator you take. Module 2 gives a rigorous proof of this fact; the model shows the same to the eye: the miss shrinks but never disappears.'),
    },
  ],
  tasks: [
    { id: 'exact', label: bi('Поставьте на прямую 3/7 и подберите такое N, при котором дробь попадает в точку точно.', 'Put 3/7 on the line and choose an N at which a fraction lands on the point exactly.'), check: { when: "plane.values.frac = 1 && plane.values.err = 0" }, hint: bi('Знаменатель самой дроби 3/7 равен 7.', 'The denominator of 3/7 itself is 7.') },
    { id: 'close', label: bi('Поставьте на прямую √2 и добейтесь, чтобы ближайшая дробь промахивалась меньше чем на 0,001.', 'Put √2 on the line and make the closest fraction miss by less than 0.001.'), check: { when: "plane.values.frac = 0 && plane.values.err < 0.001" }, hint: bi('Увеличьте N до 30 и посмотрите на надпись над прямой.', 'Raise N to 30 and look at the label above the line.') },
  ],
  run: (p) => zoomRun(p),
  size: (n) => (n ? { w: 360, h: 200 } : { w: 640, h: 220 }),
  plane: (f) => {
    const s = f.state;
    const step = niceStep(s.hi - s.lo, 6);
    const labels: PlaneItem[] = ticks(s.lo, s.hi, step).map((x) => ({ t: 'label', at: [x, -0.55], text: en(x, 6), fam: 'muted' }));
    const tickH = (q: number) => 0.35 / Math.sqrt(q);
    const items: PlaneItem[] = [
      { t: 'segment', a: [s.lo, 0], b: [s.hi, 0], fam: 'muted' },
      ...s.marks.map((m): PlaneItem => ({ t: 'segment', a: [m.v, -tickH(m.q)], b: [m.v, tickH(m.q)], fam: 'muted' })),
      { t: 'segment', a: [s.best.p / s.best.q, -0.45], b: [s.best.p / s.best.q, 0.45], fam: 'error' },
      // The label over the closest fraction says how far it misses, as the lesson text promises.
      { t: 'label', at: [s.best.p / s.best.q, 0.62], text: `${s.best.p}/${s.best.q}, ${t(s.best.err < 1e-12 ? bi('попадает точно', 'hits exactly') : fmt(bi('промах {e}', 'misses by {e}'), { e: t(errText(s.best.err)) }))}`, fam: 'error' },
      { t: 'point', at: [s.target, 0], fam: 'accent' },
      { t: 'label', at: [s.target, -0.3], text: s.name, fam: 'accent' },
      ...labels,
    ];
    return { props: { x: [s.lo, s.hi], y: [-1, 1], grid: false, axes: false, numbers: false, items } };
  },
  values: (f) => ({ frac: f.state.name === '3/7' ? 1 : 0, err: f.state.best.err < 1e-12 ? 0 : f.state.best.err, q: f.state.best.q, p: f.state.best.p, maxq: f.state.maxQ, marks: f.state.marks.length }),
  describe: (f) => {
    const s = f.state;
    const e = errText(s.best.err);
    return bi(
      `На прямой стоит ${s.name}. Среди дробей со знаменателем не больше ${s.maxQ} ближе всего дробь ${s.best.p}/${s.best.q}, ${s.best.err < 1e-12 ? 'и она попадает в точку точно' : `и она промахивается на ${e.ru}`}. Лупа увеличивает в ${s.zoom} раз.`,
      `${s.name} stands on the line. Among the fractions with a denominator at most ${s.maxQ} the closest is ${s.best.p}/${s.best.q}, ${s.best.err < 1e-12 ? 'and it hits the point exactly' : `and it misses by ${e.en}`}. The magnifier enlarges ${s.zoom} times.`,
    );
  },
  delta: (prev, next, c) => {
    if (c.kind !== 'param') return null;
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.id === 'maxq') return bi(`Предел знаменателя изменился с ${a.maxQ} на ${b.maxQ}, поэтому на отрезке теперь ${b.marks.length} ${pluralRu(b.marks.length, ['отмеченная дробь', 'отмеченные дроби', 'отмеченных дробей'])}, а ближайшей стала ${b.best.p}/${b.best.q}.`, `The denominator limit changed from ${a.maxQ} to ${b.maxQ}, so the piece now has ${b.marks.length} marked fractions, and the closest is now ${b.best.p}/${b.best.q}.`);
    if (c.id === 'zoom') return bi(`Лупа теперь увеличивает в ${b.zoom} раз: дроби те же, но расстояния между ними видны крупнее.`, `The magnifier now enlarges ${b.zoom} times: the fractions are the same, but the gaps between them look larger.`);
    return bi(`На прямой теперь стоит ${b.name}.`, `${b.name} now stands on the line.`);
  },
  done: bi('Поставьте лупу на 1000× и N = 29: дробь 41/29 промахивается мимо √2 меньше чем на 0,0005, но всё же промахивается.', 'Set the magnifier to 1000× and N = 29: the fraction 41/29 misses √2 by less than 0.0005, but it still misses.'),
};
