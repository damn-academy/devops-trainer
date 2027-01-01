// csmath.m09.race — «Гонка функций» (lesson on O, Ω and Θ). Six algorithms
// do log₂ n, n, n log₂ n, n², n³ and 2ⁿ steps on n items; a computer does 10⁹
// steps a second. The bars show how many steps each needs at the chosen n on
// a scale of powers of ten, the dashed line is the budget of one second, and
// every bar says up to which n its algorithm fits the budget. The switch
// «константа 1000 у меньшего роста» makes the linear algorithm 1000 times
// slower per step: n² still overtakes 1000·n, from n = 1000 on. The break
// draws the bars on an ordinary scale, where everything but the largest
// collapses to nothing.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import '../csmath.css';
import './m09.css';

export interface RaceFn { id: string; label: string; log10: (n: number) => number; fit: number }

const LOG2_10 = Math.log2(10);
/** log₁₀ of the steps of each algorithm on n items; `fit` is the largest n within 10⁹ steps. */
export const RACE_FNS: RaceFn[] = [
  { id: 'log', label: 'log₂ n', log10: (n) => Math.log10(Math.max(1, Math.log2(n))), fit: Infinity },
  { id: 'n', label: 'n', log10: (n) => Math.log10(n), fit: 1e9 },
  { id: 'nlog', label: 'n log₂ n', log10: (n) => Math.log10(n) + Math.log10(Math.max(1, Math.log2(n))), fit: 39620077 },
  { id: 'n2', label: 'n²', log10: (n) => 2 * Math.log10(n), fit: 31622 },
  { id: 'n3', label: 'n³', log10: (n) => 3 * Math.log10(n), fit: 1000 },
  { id: 'exp', label: '2ⁿ', log10: (n) => n / LOG2_10, fit: 29 },
];

export const RACE_NS = [10, 100, 1000, 1e4, 1e6, 1e9];

export interface RaceState {
  n: number;
  slow: boolean;
  linear: boolean;
  /** How many bars the frame shows. */
  shown: number;
  steps: number[];
  /** For the switch: the first n at which n² exceeds 1000·n. */
  cross: number;
}

export const raceN = (p: Params): number => {
  const n = Number(p.n ?? 1000);
  return RACE_NS.includes(n) ? n : 1000;
};

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number): string => String(k).split('').map((d) => SUP[Number(d)]).join('');

/** «≈ 10¹²» for a power of ten given by its logarithm. */
export const pow10 = (l: number): string => (l < 3 ? String(Math.round(10 ** l)) : `≈ 10${sup(Math.round(l))}`);

/** A whole number with groups of three digits: a non-breaking space in Russian, a comma in English. */
const group = (v: number): Bi => bi(Math.round(v).toLocaleString('en-US').replace(/,/g, '\u00a0'), Math.round(v).toLocaleString('en-US'));

/** The time of 10^l steps at 10⁹ steps a second, in words. */
export function timeOf(l: number): Bi {
  const s = l - 9;
  if (s < -3) return bi('меньше миллисекунды', 'under a millisecond');
  if (s < 0) return fmt(bi('{v} мс', '{v} ms'), { v: String(Math.round(10 ** (s + 3))) });
  const sec = 10 ** s;
  if (sec < 60) return fmt(bi('{v} с', '{v} s'), { v: String(Math.round(sec)) });
  if (sec < 3600) return fmt(bi('{v} мин', '{v} min'), { v: String(Math.round(sec / 60)) });
  if (sec < 86400) return fmt(bi('{v} ч', '{v} h'), { v: String(Math.round(sec / 3600)) });
  const years = sec / 31557600;
  if (years < 1) return fmt(bi('{v} сут', '{v} days'), { v: String(Math.round(sec / 86400)) });
  if (years < 1e9) return fmt(bi('около 10{e} лет', 'about 10{e} years'), { e: sup(Math.max(0, Math.round(Math.log10(years)))) });
  return bi('больше миллиарда лет', 'over a billion years');
}

export function raceRun(p: Params, broken: Set<string>): Frame<RaceState>[] {
  const n = raceN(p), slow = !!p.c, linear = broken.has('linear');
  const steps = RACE_FNS.map((f) => f.log10(n) + (slow && f.id === 'n' ? 3 : 0));
  const st = (shown: number): RaceState => ({ n, slow, linear, shown, steps, cross: 1001 });
  const frames: Frame<RaceState>[] = RACE_FNS.map((f, i) => {
    const fitText = f.fit === Infinity ? bi('в бюджет укладывается при любом разумном n', 'fits the budget for any reasonable n') : fmt(bi('в бюджет одной секунды укладывается до n = {m}', 'fits the one-second budget up to n = {me}'), { m: group(f.fit).ru, me: group(f.fit).en });
    const label = slow && f.id === 'n' ? '1000·n' : f.label;
    const time = timeOf(steps[i]);
    return {
      id: f.id,
      caption: fmt(bi('{f}: при n = {n} число шагов {s}, {t}. Этот алгоритм {fit}.', '{f}: at n = {ne} this is {s} steps, {te}. This algorithm {fitEn}.'), {
        f: label, n: group(n).ru, ne: group(n).en, s: pow10(steps[i]), t: time.ru, te: time.en, fit: fitText.ru, fitEn: fitText.en,
      }),
      focus: 'bars',
      state: st(i + 1),
    };
  });
  frames.push({
    id: 'all',
    caption: slow
      ? fmt(bi('Линейный алгоритм теперь делает 1000·n шагов. При n ≤ 1000 он не быстрее квадратичного, но с n = 1001 квадратичный отстаёт, и дальше разрыв только растёт: при n = 10⁶ он в 1000 раз медленнее.', 'The linear algorithm now does 1000·n steps. For n ≤ 1000 it is no faster than the quadratic one, but from n = 1001 on the quadratic one falls behind, and the gap only grows: at n = 10⁶ it is 1000 times slower.'), {})
      : bi('Порядок полос не зависит от n: чем быстрее растёт функция, тем раньше алгоритм выходит за бюджет. Каждый следующий ряд роста в конце концов обгоняет предыдущий, какой бы множитель ни стоял перед ним.', 'The order of the bars does not depend on n: the faster a function grows, the sooner its algorithm leaves the budget. Each next kind of growth eventually overtakes the previous one, whatever factor stands in front of it.'),
    focus: 'budget',
    state: st(RACE_FNS.length),
  });
  return frames;
}

export const raceScene: Scene<RaceState> = {
  id: 'csmath.m09.race',
  title: bi('Гонка функций', 'A race of functions'),
  summary: bi(
    'Шесть алгоритмов обрабатывают n элементов, компьютер делает 10⁹ шагов в секунду. Длина полосы — число шагов по шкале степеней десяти: каждое деление в 10 раз больше предыдущего. Пунктир — бюджет в одну секунду.',
    'Six algorithms process n items, and the computer does 10⁹ steps a second. The length of a bar is the number of steps on a scale of powers of ten: each mark is 10 times the one before. The dashed line is a budget of one second.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('укладывается в одну секунду', 'fits in one second') },
    { cls: 'sw-err', text: bi('не укладывается', 'does not fit') },
    { cls: 'm9-budget', text: bi('бюджет: 10⁹ шагов, одна секунда', 'the budget: 10⁹ steps, one second') },
  ],
  knobs: [
    { id: 'n', label: bi('Число элементов n', 'Number of items n'), kind: 'choice', default: '1000', options: RACE_NS.map((v) => ({ id: String(v), label: bi(pow10Label(v), pow10Label(v)) })) },
    { id: 'c', label: bi('Константа 1000 у меньшего роста: линейный алгоритм делает 1000·n шагов', 'A constant of 1000 on the slower growth: the linear algorithm does 1000·n steps'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'linear', label: bi('Рисовать полосы в обычной шкале, а не в степенях десяти', 'Draw the bars on an ordinary scale, not in powers of ten') }],
  breakTitle: bi('Сломайте шкалу', 'Break the scale'),
  asks: [
    {
      id: 'cross',
      prompt: bi('Линейный алгоритм станет делать 1000·n шагов, а квадратичный по-прежнему n². С какого n квадратичный станет медленнее линейного?', 'The linear algorithm will do 1000·n steps, and the quadratic one still n². From which n will the quadratic one be slower than the linear one?'),
      options: [{ id: '1001', text: bi('С n = 1001', 'From n = 1001') }, { id: '1000000', text: bi('С n = 10⁶', 'From n = 10⁶') }, { id: 'never', text: bi('Никогда: множитель 1000 слишком велик', 'Never: a factor of 1000 is too large') }],
      trigger: (c) => c.kind === 'param' && c.id === 'c' && c.value === true,
      resolve: (f) => String(f[f.length - 1].state.cross),
      why: bi('n² > 1000·n ровно тогда, когда n > 1000. Множитель сдвигает порог, после которого квадрат обгоняет, но не отменяет его: поэтому в O-оценках множители не пишут.', 'n² > 1000·n exactly when n > 1000. The factor moves the point where the square overtakes, but it does not cancel it: this is why factors are dropped in O-bounds.'),
    },
  ],
  cards: {
    bars: { title: bi('Полосы', 'The bars'), what: bi('Каждая полоса — число шагов одного алгоритма при текущем n, по шкале степеней десяти. Подпись справа — время при 10⁹ шагов в секунду.', 'Each bar is the number of steps of one algorithm at the current n, on a scale of powers of ten. The label on the right is the time at 10⁹ steps a second.'), who: bi('Ручка «Число элементов n».', 'The Number of items n knob.'), whoLabel: bi('Что управляет', 'What controls it') },
    budget: { title: bi('Бюджет', 'The budget'), what: bi('10⁹ шагов, около одной секунды. Полоса правее пунктира — алгоритм не успевает за секунду.', '10⁹ steps, about one second. A bar to the right of the dashed line is an algorithm that does not finish within a second.'), who: bi('Задан моделью.', 'Set by the model.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
  },
  firstTouch: 'knob-c',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 380 } : { w: 760, h: 340 }),
  run: raceRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760;
    const x0 = nw ? 78 : 100, x1 = W - (nw ? 20 : 220), rowH = nw ? 46 : 42, y0 = 30;
    const maxL = 30;
    const scaleX = (l: number) => {
      if (s.linear) {
        const top = Math.max(...s.steps.slice(0, s.shown).map((v2) => Math.min(v2, maxL)));
        return x0 + (x1 - x0) * Math.min(1, 10 ** (Math.min(l, maxL) - top));
      }
      return x0 + ((x1 - x0) * Math.min(l, maxL)) / maxL;
    };
    const bars = el('bars', raceScene, f.focus === 'bars' ? 'dx-focus' : '');
    RACE_FNS.forEach((fn, i) => {
      const y = y0 + i * rowH;
      const label = s.slow && fn.id === 'n' ? '1000·n' : fn.label;
      bars.append(text(x0 - 8, y + 16, label, 'dx-mono', 0, 'end'));
      if (i >= s.shown) return;
      const l = s.steps[i];
      const ok = l <= 9;
      const xEnd = Math.max(x0 + 2, scaleX(l));
      bars.append(rect(x0, y + 4, xEnd - x0, 18, ok ? 'box box-ok' : 'box box-err', 3));
      const tag = `${pow10(l)} · ${t(timeOf(l))}`;
      if (nw) bars.append(text(x0, y + 36, tag, 'dx-small dx-mono'));
      else bars.append(text(x1 + 10, y + 16, tag, 'dx-small dx-mono'));
    });
    g.append(bars);
    const budget = el('budget', raceScene, f.focus === 'budget' ? 'dx-focus' : '');
    const bx = s.linear ? null : scaleX(9);
    const yb = y0 + RACE_FNS.length * rowH;
    if (bx !== null) {
      budget.append(line([bx, y0 - 6], [bx, yb], 'm9-budget'));
      budget.append(text(bx, y0 - 10, t(bi('1 секунда', '1 second')), 'dx-small dx-errt', 0, 'middle'));
    }
    if (!s.linear) for (const k of [0, 10, 20, 30]) budget.append(text(scaleX(k), yb + 14, `10${sup(k)}`, 'dx-small dx-muted', 0, 'middle'));
    else budget.append(text(x0, yb + 14, t(bi('обычная шкала: короткие полосы сжались в точку', 'ordinary scale: the short bars shrank to a dot')), 'dx-small dx-errt'));
    g.append(budget);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param' || c.id !== 'n') return null;
    const fit = RACE_FNS.filter((_fn, i) => s.steps[i] <= 9).map((fn) => (s.slow && fn.id === 'n' ? '1000·n' : fn.label));
    return fmt(bi('При n = {n} в секунду укладываются: {l}.', 'At n = {n} these fit in a second: {l}.'), { n: pow10Label(s.n), l: fit.join(', ') || '—' });
  },
  done: bi('Пройдите n от 10 до 10⁹ и посмотрите, как алгоритмы по очереди выходят за пунктир. Затем включите поломку: в обычной шкале видна только самая длинная полоса, поэтому рост и сравнивают по степеням.', 'Go through n from 10 to 10⁹ and watch the algorithms leave the dashed line one by one. Then turn the break on: on an ordinary scale only the longest bar is visible, which is why growth is compared in powers.'),
};

function pow10Label(v: number): string {
  return v < 1e4 ? String(v) : `10${sup(Math.round(Math.log10(v)))}`;
}
