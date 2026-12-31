// csintro.pivot — «Опорный элемент» (plan, module 10, lesson 10.3). One step
// is one partition: the pivot rises above its piece of the row, the other
// elements go left (smaller than the pivot) or right (not smaller), and the
// pivot lands between them in its final place. Then the same happens with
// each part. The counter adds one comparison for every element of the piece
// except the pivot. «Сломать» takes the first element as the pivot of an
// already sorted row: every partition peels off one element, and the
// counter climbs to n(n − 1)/2.

import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

/** A number with its noun in both languages, so a caption reads right after a language switch. */
const many = (n: number, ru: [string, string, string], en: [string, string]): Bi => ({ ru: `${n} ${pluralRu(n, ru)}`, en: `${n} ${n === 1 ? en[0] : en[1]}` });
const fmtB = (b: Bi, vars: Record<string, string | number | Bi>): Bi => ({
  ru: fmt(b, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.ru : v]))).ru,
  en: fmt(b, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.en : v]))).en,
});
const NUM: [[string, string, string], [string, string]] = [['число', 'числа', 'чисел'], ['number', 'numbers']];

export interface PS {
  row: number[];
  /** Places whose element is already final. */
  fixed: boolean[];
  /** The piece partitioned in this frame, its pivot place before and after. */
  piece: { lo: number; hi: number; pivot: number; at: number; less: number } | null;
  cmp: number;
}

const RANDOM: Record<string, number[]> = {
  '8': [41, 7, 63, 25, 90, 12, 56, 33],
  '16': [41, 7, 63, 25, 90, 12, 56, 33, 78, 3, 69, 18, 50, 84, 29, 95],
};

/** The comparisons of the two-list quicksort on a row with a pivot rule (also used by the test). */
export function quickCount(xs: number[], rule: 'middle' | 'first'): number {
  let c = 0;
  const sort = (a: number[]): number[] => {
    if (a.length <= 1) return a;
    const k = rule === 'first' ? 0 : a.length >> 1;
    const p = a[k];
    const rest = [...a.slice(0, k), ...a.slice(k + 1)];
    c += rest.length;
    return [...sort(rest.filter((x) => x < p)), p, ...sort(rest.filter((x) => !(x < p)))];
  };
  sort(xs);
  return c;
}

export function pivotRun(p: Params, broken: Set<string>): Frame<PS>[] {
  const n = Number(p.n ?? 16);
  const bad = broken.has('first-sorted');
  const row = bad ? [...RANDOM[String(n)]].sort((a, b) => a - b) : [...RANDOM[String(n)]];
  const fixed = row.map(() => false);
  const frames: Frame<PS>[] = [{ id: 'start', focus: 'row', state: { row: [...row], fixed: [...fixed], piece: null, cmp: 0 },
    caption: bad
      ? fmt(bi('Ряд из {n} чисел уже упорядочен, а опорным берётся первый элемент куска. Посмотрим, сколько сравнений это будет стоить.', 'The row of {n} numbers is already sorted, and the pivot is the first element of the piece. Let us see how many comparisons this costs.'), { n })
      : fmt(bi('Перед вами ряд из {n} чисел. Опорным берётся элемент в середине куска, а остальные числа сравниваются с ним и расходятся влево и вправо.', 'A row of {n} numbers. The pivot is the element in the middle of the piece; the other numbers are compared with it and go left and right.'), { n }) }];
  let cmp = 0;
  const stack: [number, number][] = [[0, n]];
  while (stack.length) {
    const [lo, hi] = stack.shift()!;
    if (hi - lo <= 0) continue;
    if (hi - lo === 1) {
      fixed[lo] = true;
      continue;
    }
    const piece = row.slice(lo, hi);
    const k = bad ? 0 : piece.length >> 1;
    const pv = piece[k];
    const rest = [...piece.slice(0, k), ...piece.slice(k + 1)];
    const less = rest.filter((x) => x < pv), more = rest.filter((x) => !(x < pv));
    cmp += rest.length;
    const at = lo + less.length;
    row.splice(lo, hi - lo, ...less, pv, ...more);
    fixed[at] = true;
    frames.push({ id: `part${frames.length}`, focus: 'row', state: { row: [...row], fixed: [...fixed], piece: { lo, hi, pivot: lo + k, at, less: less.length }, cmp },
      caption: fmtB(bi('Кусок с места {lo} по {hi} разбивается вокруг опорного элемента {p}. Сортировка сравнила с ним остальные числа куска, всего {r}, и отправила меньшие числа влево, а не меньшие вправо: слева оказалось {l}, справа {m}. Опорный элемент встал на место {at} и больше не сдвинется.', 'The piece from place {lo} to {hi} is partitioned around the pivot {p}. The sort compared the other numbers of the piece with it, {r} in all, and sent the smaller ones left and the rest right: {l} ended up on the left and {m} on the right. The pivot took place {at} and will not move again.'), { lo, hi: hi - 1, p: pv, r: many(rest.length, ...NUM), l: many(less.length, ...NUM), m: many(more.length, ...NUM), at }) });
    stack.push([lo, at], [at + 1, hi]);
  }
  for (let i = 0; i < n; i++) fixed[i] = true;
  const worst = (n * (n - 1)) / 2;
  frames.push({ id: 'end', focus: 'count', state: { row: [...row], fixed: [...fixed], piece: null, cmp },
    caption: bad
      ? fmt(bi('Ряд упорядочен, но ценой {c} сравнений, а это n(n − 1)/2 при n = {n}: каждое разбиение отделяло от куска только опорный элемент, и вторая часть всегда была пустой. Так число сравнений быстрой сортировки дорастает до порядка n².', 'The row is sorted, but at the cost of {c} comparisons, which is n(n − 1)/2 for n = {n}: every partition split off only the pivot, and the other part was always empty. This is how the comparisons of quicksort grow to the order of n².'), { c: cmp, n })
      : fmtB(bi('Ряд упорядочен за {c}. Опорный элемент из середины делил куски примерно поровну, поэтому число сравнений получилось близким к n·log₂ n ≈ {nl}, а не к n(n − 1)/2 = {w}.', 'The row is sorted in {c}. The middle pivot split the pieces roughly evenly, so the count came close to n·log₂ n ≈ {nl}, not to n(n − 1)/2 = {w}.'), { c: many(cmp, ['сравнение', 'сравнения', 'сравнений'], ['comparison', 'comparisons']), nl: Math.round(n * Math.log2(n)), w: worst }) });
  return frames;
}

export const pivotScene: Scene<PS> = {
  id: 'csintro.pivot',
  title: bi('Опорный элемент', 'The pivot'),
  summary: bi('Схема показывает быструю сортировку по шагам: на каждом шаге опорный элемент поднимается над своим куском, меньшие числа уходят влево, а остальные вправо, и опорный встаёт на своё окончательное место. Счётчик внизу считает сравнения.', 'The diagram shows quicksort step by step: at each step the pivot rises above its piece, smaller numbers go left, the rest go right, and the pivot takes its final place. The counter below counts the comparisons.'),
  legend: [
    { cls: 'sw-warn', text: bi('опорный элемент', 'the pivot') },
    { cls: 'sw-ok', text: bi('элемент на окончательном месте', 'an element in its final place') },
  ],
  knobs: [{ id: 'n', label: bi('Сколько чисел в ряду', 'How many numbers in the row'), kind: 'choice', default: '16', options: [{ id: '8', label: bi('8', '8') }, { id: '16', label: bi('16', '16') }] }],
  breaks: [{ id: 'first-sorted', label: bi('Ряд уже упорядочен, а опорным берётся первый элемент куска', 'The row is already sorted, and the pivot is the first element of the piece') }],
  asks: [{
    id: 'worst',
    prompt: bi('Ряд уже упорядочен, а опорным берётся первый элемент куска. Сколько сравнений понадобится на 16 числах?', 'The row is already sorted, and the pivot is the first element. How many comparisons will 16 numbers need?'),
    options: [{ id: '120', text: bi('120', '120') }, { id: '64', text: bi('около 64', 'about 64') }, { id: '15', text: bi('15', '15') }],
    trigger: (c) => c.kind === 'break' && c.on,
    resolve: () => '120',
    why: bi('Каждое разбиение сравнивает опорный со всеми остальными элементами куска и отделяет только его самого, поэтому сравнений набирается 15 + 14 + … + 1 = 120.', 'Each partition compares the pivot with all other elements of the piece and splits off only the pivot itself: 15 + 14 + … + 1 = 120.'),
  }],
  cards: {
    row: { title: bi('Ряд', 'The row'), what: bi('Здесь стоят числа ряда. Рамкой выделен кусок, который разбивается сейчас, опорный элемент приподнят над рядом, а зелёные числа уже стоят на своих местах.', 'The numbers of the row. A frame marks the piece being partitioned now; the pivot is raised above the row, and green numbers already stand in their places.'), who: bi('Ряд меняют кнопки шагов и поломка.', 'The step buttons and the break change the row.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Счётчик сравнений', 'The comparison counter'), what: bi('Каждое разбиение куска из k чисел добавляет k − 1 сравнение, потому что опорный элемент сравнивается со всеми остальными числами куска.', 'Each partition of a piece of k numbers adds k − 1 comparisons: the pivot is compared with all the others.'), who: bi('Счётчик растёт с каждым разбиением.', 'The counter grows with each partition.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 270 } : { w: 860, h: 200 }),
  run: (p, b) => pivotRun(p, b),
  draw(g, f, v) {
    const st = f.state;
    const n = st.row.length;
    const perRow = v.narrow ? 8 : n;
    const cell = v.narrow ? 42 : Math.min(50, Math.floor(820 / n));
    const rowG = el('row', pivotScene, '');
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / perRow), c = i % perRow;
      const x = 20 + c * cell;
      const isPivot = st.piece && i === st.piece.at;
      const y = 40 + r * 78 - (isPivot ? 22 : 0);
      const inPiece = st.piece && i >= st.piece.lo && i < st.piece.hi;
      const cls = isPivot ? 'box-warn' : st.fixed[i] ? 'box-ok' : 'box';
      const box = rect(x, y, cell - 4, 32, cls, 4);
      if (st.piece && !inPiece && !st.fixed[i]) box.setAttribute('style', 'opacity:0.45');
      rowG.append(box, text(x + (cell - 4) / 2, y + 21, String(st.row[i]), 'dx-mono dx-small', 0, 'middle'));
      if (st.piece && inPiece && !isPivot) rowG.append(text(x + (cell - 4) / 2, y + 48, i < st.piece.at ? '<' : '≥', 'dx-small dx-muted', 0, 'middle'));
    }
    g.append(rowG);
    const l1 = t(fmt(bi('сравнений: {c}', 'comparisons: {c}'), { c: st.cmp }));
    const l2 = t(fmt(bi('при n = {n} худший случай n(n − 1)/2 = {w}', 'for n = {n} the worst case n(n − 1)/2 = {w}'), { n, w: (n * (n - 1)) / 2 }));
    g.append(el('count', pivotScene, '', ...(v.narrow ? [text(20, 228, l1, 'dx-big'), text(20, 252, l2, 'dx-small')] : [text(20, 180, `${l1}; ${l2}`, 'dx-big')])));
  },
  delta: (_a, next, c) =>
    c.kind === 'break'
      ? c.on ? bi('Ряд упорядочен заранее, а опорным стал первый элемент куска: так выбирают опорный многие простые реализации.', 'The row is sorted beforehand, and the pivot is now the first element of the piece: many simple implementations choose the pivot this way.') : bi('Ряд снова перемешан, а опорный берётся из середины куска.', 'The row is shuffled again, and the pivot is taken from the middle of the piece.')
      : c.kind === 'param' ? fmt(bi('В ряду теперь {n} чисел.', 'The row now has {n} numbers.'), { n: next[0].state.row.length }) : null,
  done: bi('Пройдите сортировку до конца с опорным элементом из середины, затем включите поломку и сравните счётчики. Модель считает одно сравнение на элемент куска; в коде урока каждый элемент сравнивается с опорным дважды, поэтому проверка насчитает вдвое больше.', 'Go through the sort to the end with the middle pivot, then turn on the break and compare the counters. The model counts one comparison per element of the piece; in the code of the lesson each element is compared with the pivot twice, so the check counts twice as many.'),
};
