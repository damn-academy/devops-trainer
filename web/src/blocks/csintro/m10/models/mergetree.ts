// csintro.mergetree — «Дерево слияния» (plan, module 10, lesson 10.2). The
// row is split in half again and again down to single elements, then the
// levels merge back upward. During a merge two pointers walk along the two
// halves: the smaller of the two pointed elements goes into the result, and
// its pointer moves on. The counter shows the comparisons; the last frame
// sets them beside n·log₂ n: there are log₂ n levels, and each level of
// merging costs at most n comparisons.

import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

/** A number with its noun in both languages, so a caption reads right after a language switch. */
const many = (n: number, ru: [string, string, string], en: [string, string]): Bi => ({ ru: `${n} ${pluralRu(n, ru)}`, en: `${n} ${n === 1 ? en[0] : en[1]}` });
const fmtB = (b: Bi, vars: Record<string, string | number | Bi>): Bi => ({
  ru: fmt(b, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.ru : v]))).ru,
  en: fmt(b, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.en : v]))).en,
});

interface Block {
  lo: number;
  items: number[];
  /** split: shown while splitting; merged: already merged; active: being merged now. */
  st: 'split' | 'merged' | 'active' | 'off';
}

export interface MS {
  n: number;
  levels: Block[][];
  /** The merge in progress: the two halves, the pointers and the result so far. */
  merge: { level: number; left: number[]; right: number[]; i: number; j: number; out: number[] } | null;
  cmp: number;
}

const ROWS: Record<string, number[]> = {
  '8': [38, 27, 43, 3, 9, 82, 10, 15],
  '16': [38, 27, 43, 3, 9, 82, 10, 15, 64, 5, 71, 22, 56, 31, 90, 12],
};

const clone = (lv: Block[][]): Block[][] => lv.map((r) => r.map((b) => ({ ...b, items: [...b.items] })));

/** The merge sort comparisons on a row (also used by the test). */
export function mergeCount(xs: number[]): number {
  let c = 0;
  const sort = (a: number[]): number[] => {
    if (a.length <= 1) return a;
    const m = a.length >> 1;
    const l = sort(a.slice(0, m)), r = sort(a.slice(m));
    const out: number[] = [];
    let i = 0, j = 0;
    while (i < l.length && j < r.length) {
      c++;
      out.push(r[j] < l[i] ? r[j++] : l[i++]);
    }
    return out.concat(l.slice(i), r.slice(j));
  };
  sort(xs);
  return c;
}

export function mergeRun(p: Params): Frame<MS>[] {
  const row = ROWS[String(p.n ?? '8')] ?? ROWS['8'];
  const n = row.length;
  const depth = Math.log2(n);
  const fine = n <= 8;
  const levels: Block[][] = [[{ lo: 0, items: [...row], st: 'split' }]];
  for (let k = 1; k <= depth; k++) levels.push([]);
  const frames: Frame<MS>[] = [{ id: 'start', focus: 'tree', state: { n, levels: clone(levels), merge: null, cmp: 0 }, caption: fmt(bi('Перед вами ряд из {n} чисел. Сортировка слиянием сначала делит его пополам, потом каждую половину снова пополам, пока не останутся одиночные числа.', 'A row of {n} numbers. Merge sort first splits it in half, then each half in half again, until single numbers are left.'), { n }) }];
  // splitting
  for (let k = 1; k <= depth; k++) {
    levels[k] = levels[k - 1].flatMap((b) => {
      const m = b.items.length >> 1;
      return [{ lo: b.lo, items: b.items.slice(0, m), st: 'split' as const }, { lo: b.lo + m, items: b.items.slice(m), st: 'split' as const }];
    });
    frames.push({ id: `split${k}`, focus: 'tree', state: { n, levels: clone(levels), merge: null, cmp: 0 },
      caption: k < depth
        ? fmtB(bi('На уровне {k} каждый кусок делится пополам, и получается {c}, по {s} в каждом.', 'On level {k} each piece is split in half, which gives {c} of {s} each.'), { k, c: many(levels[k].length, ['кусок', 'куска', 'кусков'], ['piece', 'pieces']), s: many(n >> k, ['число', 'числа', 'чисел'], ['number', 'numbers']) })
        : fmt(bi('На уровне {k} остались одиночные числа. Одно число само по себе упорядочено, поэтому деление заканчивается после {k} уровней: {n} можно разделить пополам {k} раза.', 'On level {k} single numbers are left. One number is sorted by itself, and the splitting is over after {k} levels, since {n} can be halved {k} times.'), { k, n }) });
  }
  // merging upward
  let cmp = 0;
  for (let k = depth; k >= 1; k--) {
    for (const b of levels[k]) b.st = 'merged';
    const parents = levels[k - 1];
    for (let pi = 0; pi < parents.length; pi++) {
      const left = levels[k][2 * pi].items, right = levels[k][2 * pi + 1].items;
      levels[k][2 * pi].st = levels[k][2 * pi + 1].st = 'active';
      const out: number[] = [];
      let i = 0, j = 0;
      while (i < left.length && j < right.length) {
        cmp++;
        const takeRight = right[j] < left[i];
        const a = left[i], b = right[j];
        out.push(takeRight ? right[j++] : left[i++]);
        if (fine) frames.push({ id: `m${k}-${pi}-${out.length}`, focus: 'merge', state: { n, levels: clone(levels), merge: { level: k - 1, left, right, i, j, out: [...out] }, cmp },
          caption: fmt(bi('Слияние кусков {l} и {r} сравнивает {a} и {b}. Число {w} меньше, поэтому оно уходит в результат, а указатель его половины сдвигается дальше.', 'Merging {l} and {r} compares {a} and {b}. {w} is smaller, so it goes into the result, and the pointer of its half moves on.'), { l: `[${left.join(', ')}]`, r: `[${right.join(', ')}]`, a, b, w: takeRight ? b : a }) });
      }
      const rest = [...left.slice(i), ...right.slice(j)];
      out.push(...rest);
      parents[pi] = { lo: parents[pi].lo, items: out, st: 'merged' };
      levels[k][2 * pi].st = levels[k][2 * pi + 1].st = 'off';
      frames.push({ id: `mdone${k}-${pi}`, focus: 'merge', state: { n, levels: clone(levels), merge: null, cmp },
        caption: rest.length
          ? fmt(bi('Одна половина кончилась, и остаток другой ({rest}) переходит в результат без сравнений: он уже упорядочен. Получился кусок {o}.', 'One half has run out, and the rest of the other ({rest}) moves into the result without comparisons: it is already sorted. The piece is {o}.'), { rest: rest.join(', '), o: `[${out.join(', ')}]` })
          : fmt(bi('Слияние закончено, и получился упорядоченный кусок {o}.', 'The merge is over, and the sorted piece is {o}.'), { o: `[${out.join(', ')}]` }) });
    }
  }
  const bound = n * depth;
  frames.push({ id: 'end', focus: 'count', state: { n, levels: clone(levels), merge: null, cmp },
    caption: fmtB(bi('Ряд упорядочен. У дерева {d} = log₂ {n} уровня, и на каждом уровне слияние делает не больше {n} сравнений, поэтому всего их не больше n·log₂ n = {b}. На этом ряду понадобилось {c}.', 'The row is sorted. The tree has {d} = log₂ {n} levels, and on each level merging makes at most {n} comparisons, so in all there are at most n·log₂ n = {b}. This row took {c}.'), { d: depth, n, b: bound, c: many(cmp, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']) }) });
  return frames;
}

export const mergeScene: Scene<MS> = {
  id: 'csintro.mergetree',
  title: bi('Дерево слияния', 'The merge tree'),
  summary: bi('Схема рисует сортировку слиянием как дерево: сверху вниз ряд делится пополам до одиночных чисел, а снизу вверх куски сливаются. Во время слияния два указателя идут по половинам, а счётчик считает сравнения.', 'The diagram draws merge sort as a tree: from top to bottom the row is split in half down to single numbers, and from bottom to top the pieces merge. During a merge two pointers walk along the halves, and the counter counts the comparisons.'),
  legend: [
    { cls: 'sw-warn', text: bi('куски, которые сливаются сейчас', 'pieces being merged now') },
    { cls: 'sw-ok', text: bi('слитые упорядоченные куски', 'merged sorted pieces') },
  ],
  knobs: [{ id: 'n', label: bi('Сколько чисел в ряду', 'How many numbers in the row'), kind: 'choice', default: '8', options: [{ id: '8', label: bi('8: каждое сравнение отдельным шагом', '8: every comparison as a step') }, { id: '16', label: bi('16: каждое слияние одним шагом', '16: every merge as one step') }] }],
  asks: [{
    id: 'levels',
    prompt: bi('В ряду станет 16 чисел. Сколько уровней деления будет у дерева?', 'The row will have 16 numbers. How many levels of splitting will the tree have?'),
    options: [{ id: '4', text: bi('4', '4') }, { id: '8', text: bi('8', '8') }, { id: '16', text: bi('16', '16') }],
    trigger: (c) => c.kind === 'param' && c.id === 'n' && String(c.value) === '16',
    resolve: () => '4',
    why: bi('Число 16 делится пополам четыре раза: 8, 4, 2, 1. Поэтому уровней log₂ 16 = 4.', '16 halves four times: 8, 4, 2, 1. That is log₂ 16 = 4.'),
  }],
  cards: {
    tree: { title: bi('Уровни дерева', 'The levels of the tree'), what: bi('В верхней строке стоит исходный ряд, а в каждой следующей — куски вдвое короче. Уровней столько, сколько раз n можно разделить пополам. Бледные куски уже слиты в кусок уровнем выше.', 'The top line is the starting row, and each next one holds pieces half as long. There are as many levels as times n can be halved. Faded pieces have already been merged into a piece one level up.'), who: bi('Число уровней меняет ручка «Сколько чисел в ряду».', 'The knob “How many numbers in the row” changes the number of levels.'), whoLabel: bi('Что меняет', 'What changes it') },
    merge: { title: bi('Слияние', 'The merge'), what: bi('Под деревом показаны две сливаемые половины с указателями ▲ и результат. Меньшее из двух чисел под указателями уходит в результат.', 'Under the tree are the two halves being merged with the pointers ▲ and the result. The smaller of the two numbers under the pointers goes into the result.'), who: bi('Слияние продвигается кнопками шагов.', 'The step buttons move the merge on.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Счётчик сравнений', 'The comparison counter'), what: bi('Счётчик показывает, сколько сравнений уже сделано и сколько их может быть самое большее, то есть n·log₂ n.', 'The counter shows how many comparisons have been made and the most there can be, that is, n·log₂ n.'), who: bi('Счётчик растёт с каждым сравнением.', 'The counter grows with each comparison.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 400 }),
  run: (p) => mergeRun(p),
  draw(g, f, v) {
    const st = f.state;
    const W = v.narrow ? 380 : 860;
    const cell = Math.min(46, Math.floor((W - 40) / (st.n + st.n / 2)));
    const gapFor = (k: number) => (k === 0 ? 0 : cell * 0.5 / Math.max(1, 2 ** (k - 1)));
    const tree = el('tree', mergeScene, '');
    st.levels.forEach((row, k) => {
      const y = 16 + k * 54;
      const gap = gapFor(k);
      const total = st.n * cell + (row.length - 1) * gap * (row.length > 1 ? 1 : 0);
      const x0 = (W - total) / 2;
      row.forEach((b, bi_) => {
        const x = x0 + b.lo * cell + bi_ * gap;
        const cls = b.st === 'active' ? 'box-warn' : b.st === 'merged' ? 'box-ok' : 'box';
        // A piece already merged into its parent stays in place, faded: its numbers have moved one level up.
        const parts = [rect(x, y, b.items.length * cell - 2, 34, cls, 5), ...b.items.map((val, i) => text(x + i * cell + cell / 2 - 1, y + 22, String(val), 'dx-mono dx-small', 0, 'middle'))];
        if (b.st === 'off') for (const node of parts) node.setAttribute('style', 'opacity:0.3');
        tree.append(...parts);
      });
    });
    g.append(tree);
    const yM = 16 + st.levels.length * 54 + 6;
    if (st.merge) {
      const m = st.merge;
      const mg = el('merge', mergeScene, '');
      const half = (xs: number[], ptr: number, x: number, label: string) => {
        mg.append(text(x, yM + 12, label, 'dx-small dx-muted'));
        xs.forEach((val, i) => {
          mg.append(rect(x + i * cell, yM + 18, cell - 3, 28, i < ptr ? 'box pale' : 'box', 4), text(x + i * cell + cell / 2, yM + 37, String(val), 'dx-mono dx-small', 0, 'middle'));
        });
        if (ptr < xs.length) mg.append(text(x + ptr * cell + cell / 2, yM + 60, '▲', 'dx-small', 0, 'middle'));
      };
      half(m.left, m.i, 20, t(bi('левая половина', 'left half')));
      half(m.right, m.j, 20 + (m.left.length + 1) * cell, t(bi('правая половина', 'right half')));
      const xr = v.narrow ? 20 : 20 + (m.left.length + m.right.length + 2) * cell;
      const yr = v.narrow ? yM + 70 : yM;
      mg.append(text(xr, yr + 12, t(bi('результат', 'result')), 'dx-small dx-muted'));
      m.out.forEach((val, i) => mg.append(rect(xr + i * cell, yr + 18, cell - 3, 28, 'box-ok', 4), text(xr + i * cell + cell / 2, yr + 37, String(val), 'dx-mono dx-small', 0, 'middle')));
      g.append(mg);
    }
    const yc = v.narrow ? 400 : 388;
    g.append(el('count', mergeScene, '', text(20, yc, t(fmt(bi('сравнений: {c} (не больше n·log₂ n = {b})', 'comparisons: {c} (at most n·log₂ n = {b})'), { c: st.cmp, b: st.n * Math.log2(st.n) })), 'dx-big')));
  },
  delta: (_a, next, c) => (c.kind === 'param' ? fmt(bi('В ряду теперь {n} чисел, и у дерева {d} уровня деления.', 'The row now has {n} numbers, and the tree has {d} levels of splitting.'), { n: next[0].state.n, d: Math.log2(next[0].state.n) }) : null),
  done: bi('Сравните число сравнений с n·log₂ n при 8 и 16 числах. Затем посмотрите на гонку ниже: там сортировка слиянием работает на тысячах элементов.', 'Compare the number of comparisons with n·log₂ n for 8 and 16 numbers. Then look at the race below: there merge sort runs on thousands of elements.'),
};

export type { Bi };
