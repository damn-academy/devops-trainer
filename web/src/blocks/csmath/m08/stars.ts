// csmath.m08.stars — «Шары и перегородки» (lesson 8.4). n identical balls in
// a row and k − 1 bars that the learner moves with buttons; every
// arrangement is signed with the distribution over the boxes, and the list of
// all arrangements is counted against C(n + k − 1, k − 1). The break makes
// the bars different from each other, and every distribution is counted
// (k − 1)! times.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Act, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { binom, fact } from './logic';
import '../csmath.css';
import './m08.css';

export interface StarsState {
  n: number;
  k: number;
  bars: number[];
  /** Balls only, bars placed, or the list of all arrangements. */
  phase: 'balls' | 'bars' | 'all';
  counts: number[];
  total: number;
  labeled: boolean;
}

export function starsParams(p: Params): { n: number; k: number; bars: number[] } {
  const n = Math.max(1, Math.min(8, Math.round(Number(p.n ?? 5))));
  const k = Math.max(2, Math.min(4, Math.round(Number(p.k ?? 3))));
  const slots = n + k - 1;
  let bars = String(p.bars ?? '').split(',').filter((x) => x !== '').map(Number).filter((x) => x >= 0 && x < slots);
  bars = [...new Set(bars)].sort((a, b) => a - b);
  // Fill or trim to k − 1 bars, spread over the row.
  while (bars.length > k - 1) bars.pop();
  for (let i = 0; bars.length < k - 1 && i < slots; i++) {
    const want = Math.round(((bars.length + 1) * slots) / k) - 1;
    const at = [want, ...Array.from({ length: slots }, (_, j) => j)].find((x) => x >= 0 && x < slots && !bars.includes(x));
    if (at === undefined) break;
    bars.push(at);
    bars.sort((a, b) => a - b);
  }
  return { n, k, bars };
}

/** Box counts of an arrangement: the balls between consecutive bars. */
export function boxCounts(n: number, k: number, bars: number[]): number[] {
  const out: number[] = [];
  let prev = -1;
  for (const b of [...bars, n + k - 1]) { out.push(b - prev - 1); prev = b; }
  return out;
}

export function starsRun(p: Params, broken: Set<string>): Frame<StarsState>[] {
  const { n, k, bars } = starsParams(p);
  const labeled = broken.has('labeled');
  const counts = boxCounts(n, k, bars);
  const total = binom(n + k - 1, k - 1) * (labeled ? fact(k - 1) : 1);
  const st = (phase: StarsState['phase']): StarsState => ({ n, k, bars, phase, counts, total, labeled });
  return [
    { id: 'balls', caption: fmt(bi('Одинаковые шары лежат в ряд, всего их {n}. Их нужно разложить по {k} коробкам; коробка может остаться пустой.', '{n} identical balls lie in a row. They have to be put into {k} boxes; a box may stay empty.'), { n: String(n), k: String(k) }), focus: 'row', state: st('balls') },
    { id: 'bars', caption: fmt(bi('Перегородки делят ряд на части по числу коробок, k = {k}: шары до первой перегородки идут в коробку 1, между первой и второй — в коробку 2 и так далее. Сейчас по коробкам {c}.', '{b} bars split the row into {k} parts: the balls before the first bar go into box 1, those between the first and the second into box 2, and so on. The boxes now hold {c}.'), { b: String(k - 1), k: String(k), c: counts.join(', ') }), focus: 'row', state: st('bars') },
    {
      id: 'all',
      caption: labeled
        ? fmt(bi('Перегородки стали разными, и расстановок вышло {t}: каждое распределение по коробкам записано по одному разу на каждый порядок перегородок, а порядков {f}. Шары и перегородки годятся для подсчёта, только когда перегородки одинаковые.', 'The bars became different, and there are {t} arrangements: every distribution over the boxes is written {f} times, once for each order of the bars. Stars and bars counts correctly only when the bars are identical.'), { t: String(total), f: String(fact(k - 1)) })
        : fmt(bi('Все расстановки по очереди: каждая — это выбор {b} мест для перегородок из {s} мест ряда. Их C({s}, {b}) = {t}, и столько же способов разложить шары.', 'All arrangements in turn: each is a choice of {b} places for the bars out of the {s} places of the row. There are C({s}, {b}) = {t} of them, and as many ways to put the balls into boxes.'), { b: String(k - 1), s: String(n + k - 1), t: String(total) }),
      focus: 'list',
      state: st('all'),
    },
  ];
}

const move = (i: number, d: -1 | 1): Act => ({
  id: `b${i + 1}${d < 0 ? 'l' : 'r'}`,
  label: d < 0 ? bi(`Перегородку ${i + 1} влево`, `Bar ${i + 1} to the left`) : bi(`Перегородку ${i + 1} вправо`, `Bar ${i + 1} to the right`),
  apply: (p) => {
    const { n, k, bars } = starsParams(p);
    const next = bars.slice();
    const to = next[i] + d;
    if (to >= 0 && to < n + k - 1 && !next.includes(to)) next[i] = to;
    return { ...p, bars: next.join(',') };
  },
  when: (p) => i < starsParams(p).k - 1,
});

export const starsScene: Scene<StarsState> = {
  id: 'csmath.m08.stars',
  title: bi('Шары и перегородки', 'Stars and bars'),
  summary: bi(
    'Ряд из одинаковых шаров и перегородок. Перегородки делят ряд на коробки, и под каждой частью написано, сколько в ней шаров. Справа или ниже — все расстановки и их счётчик.',
    'A row of identical balls and bars. The bars split the row into boxes, and under each part the number of balls in it is written. On the right or below are all arrangements and their counter.',
  ),
  legend: [
    { cls: 'm8-ball', text: bi('шар', 'a ball') },
    { cls: 'm8-bar', text: bi('перегородка между коробками', 'a bar between boxes') },
    { cls: 'sw-ok', text: bi('текущая расстановка в списке', 'the current arrangement in the list') },
  ],
  knobs: [
    { id: 'n', label: bi('Шаров n', 'Balls n'), kind: 'range', default: 5, min: 1, max: 8, step: 1 },
    { id: 'k', label: bi('Коробок k', 'Boxes k'), kind: 'range', default: 3, min: 2, max: 4, step: 1 },
    { id: 'bars', label: bi('Места перегородок', 'Places of the bars'), kind: 'choice', default: '2,4', hidden: true },
  ],
  actions: [move(0, -1), move(0, 1), move(1, -1), move(1, 1), move(2, -1), move(2, 1)],
  breaks: [{ id: 'labeled', label: bi('Перегородки пронумерованы и считаются разными', 'The bars are numbered and count as different') }],
  breakTitle: bi('Сломайте счёт', 'Break the count'),
  jump: (c, frames) => (c.kind === 'action' ? frames.findIndex((f) => f.id === 'bars') : undefined),
  asks: [
    {
      id: 'four',
      prompt: bi('Пять шаров по трём коробкам раскладываются 21 способом. Сколько способов станет, если коробок четыре?', 'Five balls go into three boxes in 21 ways. How many ways will there be with four boxes?'),
      options: [{ id: '56', text: bi('56', '56') }, { id: '28', text: bi('28', '28') }, { id: '35', text: bi('35', '35') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'k' && Number(c.value) === 4 && starsParams(p).n === 5 && starsParams(p).k === 3 && !broken?.has('labeled'),
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Перегородок станет три, а мест в ряду 5 + 3 = 8. Выбрать 3 места для перегородок из 8 можно C(8, 3) = 56 способами.', 'There will be three bars and 5 + 3 = 8 places in the row. Three places for the bars out of 8 can be chosen in C(8, 3) = 56 ways.'),
    },
  ],
  cards: {
    row: { title: bi('Ряд', 'The row'), what: bi('n шаров и k − 1 перегородок занимают n + k − 1 мест. Расстановка определяется тем, на каких местах стоят перегородки.', 'n balls and k − 1 bars take n + k − 1 places. An arrangement is fixed by the places of the bars.'), who: bi('Кнопки «Перегородку … влево» и «… вправо».', 'The Bar … to the left and … to the right buttons.'), whoLabel: bi('Что управляет', 'What controls it') },
    list: { title: bi('Все расстановки', 'All arrangements'), what: bi('Каждая строка — одна расстановка и одно распределение шаров по коробкам. Их число — C(n + k − 1, k − 1).', 'Every line is one arrangement and one distribution of balls over boxes. Their number is C(n + k − 1, k − 1).'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'act-b1r',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 430 } : { w: 760, h: 380 }),
  run: starsRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const slots = s.n + s.k - 1;
    const step = Math.min(36, ((nw ? 360 : 420) - 20) / slots);
    const x0 = 20, y = 50;
    const row = el('row', starsScene, f.focus === 'row' ? 'dx-focus' : '');
    let ball = 0;
    const barsShown = s.phase !== 'balls';
    const balls: number[] = [];
    for (let i = 0; i < slots; i++) {
      const x = x0 + i * step;
      if (barsShown && s.bars.includes(i)) {
        row.append(rect(x + step / 2 - 3, y - 18, 6, 36, 'm8-bar', 1));
        if (s.labeled) row.append(text(x + step / 2, y - 22, String(s.bars.indexOf(i) + 1), 'dx-small dx-mono', 0, 'middle'));
      } else if (barsShown || ball < s.n) {
        row.append(rect(x + step / 2 - 9, y - 9, 18, 18, 'm8-ball', 9));
        balls.push(x + step / 2);
        ball++;
      }
    }
    if (barsShown) {
      let prev = -1;
      [...s.bars, slots].forEach((b, box) => {
        const mid = x0 + ((prev + 1 + b) / 2) * step;
        row.append(text(mid, y + 34, String(s.counts[box]), 'dx-big dx-mono', 0, 'middle'));
        row.append(text(mid, y + 50, t(fmt(bi('кор. {b}', 'box {b}'), { b: String(box + 1) })), 'dx-small dx-muted', 0, 'middle'));
        prev = b;
      });
    }
    g.append(row);
    if (s.phase !== 'all') return;
    const list = el('list', starsScene, f.focus === 'list' ? 'dx-focus' : '');
    const lx = nw ? 20 : 470, ly = nw ? 140 : 24;
    const all: number[][] = [];
    const rec = (start: number, acc: number[]) => {
      if (acc.length === s.k - 1) return void all.push(acc.slice());
      for (let i = start; i < slots; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
    };
    rec(0, []);
    const cellW = slots * 7 + 10, cellH = 16;
    const cols = Math.max(1, Math.floor(((nw ? 360 : 290)) / (cellW + 4)));
    const rows = Math.floor(((nw ? 430 : 380) - ly - 40) / (cellH + 3));
    all.slice(0, cols * rows).forEach((bs, i) => {
      const x = lx + (i % cols) * (cellW + 4), yy = ly + Math.floor(i / cols) * (cellH + 3);
      const cur = bs.join(',') === s.bars.join(',');
      const str = Array.from({ length: slots }, (_, j) => (bs.includes(j) ? '|' : '●')).join('');
      list.append(rect(x, yy, cellW, cellH, cur ? 'box box-ok' : 'cm-sq-a', 3), text(x + cellW / 2, yy + 12, str, 'dx-small dx-mono', 0, 'middle'));
    });
    if (all.length > cols * rows) list.append(text(lx, (nw ? 430 : 380) - 30, t(fmt(bi('и ещё расстановок: {m}', 'and {m} more arrangements'), { m: String(all.length - cols * rows) })), 'dx-small dx-muted'));
    list.append(text(lx, (nw ? 430 : 380) - 10, t(fmt(bi('расстановок: {t}', 'arrangements: {t}'), { t: String(s.total) })), s.labeled ? 'dx-big dx-errt' : 'dx-big'));
    g.append(list);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'action') return fmt(bi('Перегородка сдвинулась: теперь по коробкам {c}. Шары не изменились, изменились только места перегородок.', 'A bar moved: the boxes now hold {c}. The balls did not change, only the places of the bars did.'), { c: s.counts.join(', ') });
    if (c.kind === 'param') return fmt(bi('Теперь шаров {n}, коробок {k}: расстановок {t}.', 'Now {n} balls and {k} boxes: {t} arrangements.'), { n: String(s.n), k: String(s.k), t: String(s.total) });
    return null;
  },
  done: bi('Поставьте перегородки вплотную друг к другу: средняя коробка останется пустой, и это тоже расстановка. Потом включите поломку и посмотрите, почему перегородки должны быть одинаковыми.', 'Put the bars right next to each other: the middle box stays empty, and that is an arrangement too. Then turn the break on and see why the bars must be identical.'),
};
