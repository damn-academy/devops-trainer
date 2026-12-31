// csmath.m05.prime-count — «Счётчик простых» (lesson 5.5). The step graph of
// π(x), the number of primes up to x, next to the curve x/ln x, with the knob
// «до x» from 100 to 10⁷. Up to 10⁴ the primes are counted live; above, the
// graph joins the exact values of a table computed once with a sieve up to
// 10⁷ (logic.ts, PI_TABLE). The model shows the ratio π(x)/(x/ln x), which
// creeps towards 1. The break «десятичный логарифм» draws x/lg x instead: the
// curve misses by a factor of ln 10 ≈ 2.3.

import { bi, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { PI_TABLE, primeCount, primesUpTo } from './logic';
import '../m00/plane-legend.css';

export const XS = ['100', '1000', '10000', '100000', '1000000', '10000000'];

export interface CountState {
  X: number;
  /** (x, π(x)) points of the graph. */
  pts: [number, number][];
  live: boolean;
  pi: number;
  approx: number;
  ratio: number;
  lg: boolean;
}

const fmtRu = (v: number) => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, ' ');
const fmtEn = (v: number) => Math.round(v).toLocaleString('en-US');
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export function countRun(p: Record<string, unknown>, broken: Set<string>): Frame<CountState>[] {
  const X = Number(p.x) || 1000;
  const lg = broken.has('lg');
  let pts: [number, number][];
  const live = X <= 10_000;
  if (live) {
    const ps = primesUpTo(X);
    pts = [[0, 0]];
    ps.forEach((q, i) => { pts.push([q, i]); pts.push([q, i + 1]); });
    pts.push([X, ps.length]);
  } else {
    const j = Math.round(Math.log10(X));
    pts = PI_TABLE[j].map((v, k) => [(X * k) / 40, v]);
  }
  const pi = primeCount(X);
  const approx = X / (lg ? Math.log10(X) : Math.log(X));
  const ratio = pi / approx;
  const fr = (v: number) => String(r3(v)).replace('.', ',');
  const caption = lg
    ? bi(`Вместо натурального логарифма взят десятичный: x/lg x до ${fmtRu(X)} равно ${fmtRu(approx)}, а простых ${fmtRu(pi)}. Отношение ${fr(ratio)} далеко от 1, и с ростом x к 1 не идёт.`, `The decimal logarithm is used instead of the natural one: x/lg x up to ${fmtEn(X)} is ${fmtEn(approx)}, while there are ${fmtEn(pi)} primes. The ratio ${r3(ratio)} is far from 1 and does not approach 1 as x grows.`)
    : bi(`До ${fmtRu(X)} простых ${fmtRu(pi)}, а x/ln x ≈ ${fmtRu(approx)}. Ступенчатая линия π(x) идёт выше гладкой кривой, и их отношение равно ${fr(ratio)}.`, `Up to ${fmtEn(X)} there are ${fmtEn(pi)} primes, while x/ln x ≈ ${fmtEn(approx)}. The stepped line π(x) runs above the smooth curve, and their ratio is ${r3(ratio)}.`);
  return [{ id: 'now', caption, state: { X, pts, live, pi, approx, ratio, lg } }];
}

export const primeCountModel: PlaneModel<CountState> = {
  id: 'csmath.m05.prime-count',
  block: 'csmath',
  title: bi('Счётчик простых чисел', 'The prime counter'),
  summary: bi(
    'Ступенчатая тёмная линия — π(x), число простых чисел, не превосходящих x: на каждом простом она поднимается на единицу. Бирюзовая кривая — x/ln x. Ручка «До какого x» меняет масштаб от 100 до десяти миллионов. Под рисунком модель показывает оба числа и их отношение.',
    'The dark step line is π(x), the number of primes not exceeding x: it rises by one at every prime. The teal curve is x/ln x. The knob Up to which x changes the scale from 100 to ten million. Under the drawing the model shows both numbers and their ratio.',
  ),
  concepts: ['csmath.prime-distribution'],
  knobs: [{ id: 'x', label: bi('До какого x', 'Up to which x'), kind: 'choice', default: '1000', options: XS.map((v) => ({ id: v, label: bi(fmtRu(Number(v)), fmtEn(Number(v))) })) }],
  breaks: [{ id: 'lg', label: bi('Взять десятичный логарифм: x/lg x вместо x/ln x', 'Take the decimal logarithm: x/lg x instead of x/ln x') }],
  breakTitle: bi('Сломайте оценку', 'Break the estimate'),
  cards: {
    pl: {
      title: bi('График π(x) и кривая x/ln x', 'The graph of π(x) and the curve x/ln x'),
      what: bi('Обе линии растут, но всё медленнее: простые редеют. Разница между ними растёт, а отношение π(x)/(x/ln x) подходит к 1. Это и утверждает теорема о распределении простых.', 'Both lines grow, but ever more slowly: primes thin out. The gap between them grows, while the ratio π(x)/(x/ln x) approaches 1. This is what the prime number theorem states.'),
      who: bi('До 10 000 простые считает модель; дальше точки взяты из таблицы, посчитанной решетом до 10⁷.', 'Up to 10 000 the model counts the primes itself; beyond that the points come from a table computed with a sieve up to 10⁷.'),
      whoLabel: bi('Откуда числа', 'Where the numbers come from'),
    },
  },
  legend: [
    { cls: 'pl-fam-data', text: bi('π(x): сколько простых не больше x', 'π(x): how many primes are at most x') },
    { cls: 'pl-fam-model', text: bi('кривая x/ln x', 'the curve x/ln x') },
    { cls: 'pl-fam-error', text: bi('кривая x/lg x (при поломке)', 'the curve x/lg x (with the break)') },
  ],
  asks: [
    {
      id: 'ratio',
      prompt: bi('При x = 10⁶ отношение π(x)/(x/ln x) равно примерно 1,085. Каким оно станет при x = 10⁷?', 'At x = 10⁶ the ratio π(x)/(x/ln x) is about 1.085. What will it be at x = 10⁷?'),
      options: [
        { id: 'closer', text: bi('Ближе к 1', 'Closer to 1') },
        { id: 'farther', text: bi('Дальше от 1', 'Farther from 1') },
        { id: 'same', text: bi('Таким же', 'The same') },
      ],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'x' && c.value === '10000000' && String(p.x) === '1000000' && !broken?.has('lg'),
      resolve: (f) => (Math.abs(f[0].state.ratio - 1) < 0.085 ? 'closer' : 'farther'),
      why: bi('При 10⁷ простых 664 579, а x/ln x ≈ 620 421, и отношение около 1,071. Оно подходит к 1, но медленно: теорема говорит о пределе отношения, а разность π(x) − x/ln x при этом растёт.', 'Up to 10⁷ there are 664 579 primes, while x/ln x ≈ 620 421, and the ratio is about 1.071. It approaches 1, but slowly: the theorem speaks about the limit of the ratio, while the difference π(x) − x/ln x keeps growing.'),
    },
  ],
  run: (p, broken) => countRun(p, broken),
  firstTouch: 'knob-x',
  size: (n) => (n ? { w: 360, h: 300 } : { w: 680, h: 360 }),
  plane: (f) => {
    const s = f.state;
    const top = Math.max(s.pi, s.approx) * 1.1;
    const items: PlaneItem[] = [];
    for (let i = 1; i < s.pts.length; i++) items.push({ t: 'segment', a: s.pts[i - 1], b: s.pts[i], fam: 'data' });
    const f2 = (x: number) => (x < 3 ? NaN : x / (s.lg ? Math.log10(x) : Math.log(x)));
    items.push({ t: 'fn', f: f2, a: 3, b: s.X, fam: s.lg ? 'error' : 'model', label: s.lg ? 'x/lg x' : 'x/ln x' });
    items.push({ t: 'label', at: [s.X * 0.62, s.pi * 1.02], text: 'π(x)', fam: 'data' });
    // The extra 8 % on the right leaves room for the label of the last tick.
    return { props: { x: [0, s.X * 1.08], y: [0, top], axes: true, numbers: true, items } };
  },
  values: (f) => ({ x: f.state.X, pi: f.state.pi, approx: Math.round(f.state.approx), ratio: r3(f.state.ratio) }),
  describe: (f): Bi => {
    const s = f.state;
    const ln = s.lg ? 'lg' : 'ln';
    return bi(
      `До ${fmtRu(s.X)} простых чисел ${fmtRu(s.pi)}, а x/${ln} x ≈ ${fmtRu(s.approx)}. Отношение равно ${String(r3(s.ratio)).replace('.', ',')}.`,
      `Up to ${fmtEn(s.X)} there are ${fmtEn(s.pi)} primes, while x/${ln} x ≈ ${fmtEn(s.approx)}. The ratio is ${r3(s.ratio)}.`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'param') return bi(`Отношение π(x)/(x/ln x) было ${String(r3(a.ratio)).replace('.', ',')}, а при x = ${fmtRu(b.X)} стало ${String(r3(b.ratio)).replace('.', ',')}.`, `The ratio π(x)/(x/ln x) was ${r3(a.ratio)}, and at x = ${fmtEn(b.X)} it is ${r3(b.ratio)}.`);
    if (c.kind === 'break') return b.lg ? bi(`С десятичным логарифмом оценка равна ${fmtRu(b.approx)}, и отношение упало до ${String(r3(b.ratio)).replace('.', ',')}: lg x меньше ln x в ln 10 ≈ 2,3 раза.`, `With the decimal logarithm the estimate is ${fmtEn(b.approx)}, and the ratio dropped to ${r3(b.ratio)}: lg x is smaller than ln x by a factor of ln 10 ≈ 2.3.`) : bi('Снова натуральный логарифм.', 'The natural logarithm again.');
    return null;
  },
  done: bi('Пройдите все шесть масштабов и выпишите отношение: 1,15, 1,16, 1,13, 1,10, 1,08, 1,07. Оно убывает к 1 очень медленно, и именно поэтому теорему так трудно было заметить и доказать.', 'Go through all six scales and write down the ratio: 1.15, 1.16, 1.13, 1.10, 1.08, 1.07. It decreases towards 1 very slowly, which is exactly why the theorem was so hard to notice and to prove.'),
};
