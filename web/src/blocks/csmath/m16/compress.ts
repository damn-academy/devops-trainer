// csmath.m16.compress — «Сжатие картинки» (lesson «SVD»). Our generated grey
// picture of 64 × 64 pixels (a gradient, a disc, a tilted bar, a chequered
// patch and the letters SVD; no outside image) is the matrix A. The model
// assembles it from the terms σᵢuᵢvᵢᵀ of its SVD: the frames add terms up to
// the rank k, so the picture sharpens on screen. Next to it are the bars of
// the singular values (kept ones teal), the numbers stored, the share of the
// kept «energy» Σσᵢ² and the squared error, which equals the sum of the
// dropped σᵢ². The break keeps the k smallest terms instead of the largest.

import { s as svg } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { defineKind, type Obj, type Placed } from '../../../engine/scene';
import { num } from '../m14/logic';
import { frob2, lowRank, picture, svdJacobi } from './logic';
import '../m00/plane-legend.css';

/** «из 1 слагаемого», «из 21 слагаемого», «из 5 слагаемых». */
const termsRu = (n: number): string => (n % 10 === 1 && n % 100 !== 11 ? 'слагаемого' : 'слагаемых');

export const SIZE = 64;
export const DEFAULT_K = 8;

let cache: { img: number[][]; d: ReturnType<typeof svdJacobi>; total: number } | null = null;
/** The picture and its SVD, computed once. */
export function data() {
  if (!cache) {
    const img = picture(SIZE);
    const d = svdJacobi(img);
    cache = { img, d, total: d.s.reduce((a, x) => a + x * x, 0) };
  }
  return cache;
}

export interface CompressState {
  /** The number of terms shown in this frame. */
  r: number;
  /** The rank set by the knob. */
  k: number;
  smallest: boolean;
  img: number[][];
  s: number[];
  /** Σσᵢ² of the kept terms over the total. */
  energy: number;
  /** The squared Frobenius error and the sum of the dropped σᵢ². */
  err2: number;
  dropped: number;
}

/**
 * The ranks of the frames: those of 1, 2 and 4 below k, then k. The first
 * frames do not depend on k, so a change of k keeps the learner on the last
 * frame (the kit jumps to the first frame whose id changed).
 */
export const ranksTo = (k: number) => [...[1, 2, 4].filter((r) => r < k), k];
export const stored = (k: number) => k * (SIZE + SIZE + 1);
const pct = (x: number, lg: 'ru' | 'en') => `${num(Math.round(x * 1000) / 10, lg)} %`;

function approx(r: number, smallest: boolean) {
  const { d } = data();
  if (!smallest) return lowRank(d, r);
  // The break: the last r terms, the ones with the smallest singular values.
  const n = d.s.length;
  const pick = { s: d.s.slice(n - r), u: d.u.map((row) => row.slice(n - r)), v: d.v.map((row) => row.slice(n - r)) };
  return lowRank(pick, r);
}

function caption(st: CompressState, last: boolean): Bi {
  const lgr = pct(st.energy, 'ru'), lge = pct(st.energy, 'en');
  if (st.smallest) return bi(
    `Поломка оставила слагаемые с самыми маленькими σ, их ${st.r}. Они почти не несут картинки: сохранено ${lgr} энергии, и на экране шум вместо узора.`,
    `The break kept the terms with the smallest σ, ${st.r} of them. They carry almost nothing of the picture: ${lge} of the energy is kept, and the screen shows noise instead of the pattern.`,
  );
  if (st.r === 1) return bi(
    `Одно слагаемое σ₁u₁v₁ᵀ: каждая строка картинки — одна и та же строка v₁ᵀ, умноженная на своё число. Получились размытые полосы, но общая яркость уже верная: сохранено ${lgr} энергии.`,
    `One term σ₁u₁v₁ᵀ: every row of the picture is the same row v₁ᵀ times its own number. The result is blurred stripes, but the overall brightness is already right: ${lge} of the energy is kept.`,
  );
  if (!last) return bi(`Слагаемых ${st.r}: проступают круг, полоса и шахматный квадрат, сохранено ${lgr} энергии.`, `${st.r} terms: the disc, the bar and the chequered square show through, and ${lge} of the energy is kept.`);
  return bi(
    `Ранг ${st.k}: хранится ${stored(st.k)} из ${SIZE * SIZE} чисел, сохранено ${lgr} энергии. Квадрат ошибки равен сумме квадратов отброшенных сингулярных чисел.`,
    `Rank ${st.k}: ${stored(st.k)} numbers are stored instead of ${SIZE * SIZE}, and ${lge} of the energy is kept. The squared error equals the sum of the squares of the dropped singular values.`,
  );
}

export function compressRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<CompressState>[] {
  const k = Math.max(1, Math.min(SIZE, Math.round(Number(p.k))));
  const smallest = broken.has('smallest');
  const { img, d, total } = data();
  const rs = ranksTo(k);
  return rs.map((r, i) => {
    const a = approx(r, smallest);
    const kept = smallest ? d.s.slice(d.s.length - r) : d.s.slice(0, r);
    const keptSq = kept.reduce((x, y) => x + y * y, 0);
    const st: CompressState = { r, k, smallest, img: a, s: d.s, energy: keptSq / total, err2: frob2(img, a), dropped: total - keptSq };
    return { id: i === rs.length - 1 ? 'final' : `r${r}`, caption: caption(st, i === rs.length - 1), state: st };
  });
}

// ── the picture as a library kind ─────────────────────────────────────────

defineKind('cs-pixels', {
  size: [256, 256],
  draw(o: Placed) {
    const img = (o.props?.img as number[][] | undefined) ?? [];
    const n = img.length || 1;
    const px = o.w / n;
    const out: SVGElement[] = [svg('rect', { x: 0, y: 0, width: o.w, height: o.h, fill: 'rgb(128,128,128)', class: 'cs-pixels-bg' })];
    // Runs of equal grey in a row become one rectangle, so the drawing has hundreds of elements, not thousands.
    const level = (x: number) => Math.max(0, Math.min(23, Math.round(x * 23)));
    img.forEach((row, i) => {
      let j0 = 0;
      for (let j = 1; j <= row.length; j++) {
        if (j < row.length && level(row[j]) === level(row[j0])) continue;
        const g = Math.round((level(row[j0]) / 23) * 255);
        out.push(svg('rect', { x: (j0 * px).toFixed(2), y: (i * px).toFixed(2), width: ((j - j0) * px + 0.4).toFixed(2), height: (px + 0.4).toFixed(2), fill: `rgb(${g},${g},${g})` }));
        j0 = j;
      }
    });
    return out;
  },
});

const isDefault = (p: Record<string, unknown>) => Number(p.k) === DEFAULT_K;

export const compressModel: PlaneModel<CompressState> = {
  id: 'csmath.m16.compress',
  block: 'csmath',
  title: bi('Сжатие картинки', 'Compressing a picture'),
  summary: bi(
    'Серая картинка 64 × 64 — это матрица из 4096 чисел яркости. Её SVD записывает картинку суммой слагаемых σᵢuᵢvᵢᵀ, и каждое следующее слагаемое весит меньше предыдущего. Модель собирает картинку из первых k слагаемых: справа столбики сингулярных чисел (бирюзовые оставлены), под картинкой — сколько чисел хранится, какая доля «энергии» Σσᵢ² сохранена и какова ошибка.',
    'The grey picture of 64 × 64 is a matrix of 4096 brightness values. Its SVD writes the picture as a sum of terms σᵢuᵢvᵢᵀ, and each next term weighs less than the one before. The model assembles the picture from the first k terms: on the right are the bars of the singular values (the teal ones are kept), and under the picture are how many numbers are stored, what share of the “energy” Σσᵢ² is kept and how large the error is.',
  ),
  concepts: ['csmath.svd', 'csmath.low-rank-approx'],
  knobs: [{ id: 'k', label: bi('Ранг k: сколько слагаемых оставить', 'Rank k: how many terms to keep'), kind: 'range', default: DEFAULT_K, min: 1, max: 64, step: 1 }],
  actions: [
    { id: 'more', label: bi('Добавить одно слагаемое', 'Add one term'), apply: (p) => ({ ...p, k: Math.min(SIZE, Number(p.k) + 1) }) },
  ],
  breaks: [{ id: 'smallest', label: bi('Оставлять k слагаемых с самыми маленькими σ', 'Keep the k terms with the smallest σ') }],
  breakTitle: bi('Сломать выбор слагаемых', 'Break the choice of terms'),
  cards: {
    pic: { title: bi('Картинка ранга k', 'The picture of rank k'), what: bi('Сумма первых k слагаемых σᵢuᵢvᵢᵀ. Каждое слагаемое — матрица ранга 1: столбец uᵢ, умноженный на строку vᵢᵀ и на число σᵢ.', 'The sum of the first k terms σᵢuᵢvᵢᵀ. Each term is a matrix of rank 1: the column uᵢ times the row vᵢᵀ and the number σᵢ.'), who: bi('Ручка «Ранг k» и кнопка «Добавить одно слагаемое».', 'The knob Rank k and the button Add one term.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-model', text: bi('оставленные сингулярные числа', 'the kept singular values') },
    { cls: 'pl-fam-muted', text: bi('отброшенные сингулярные числа', 'the dropped singular values') },
  ],
  asks: [
    {
      id: 'error-drop',
      prompt: bi('Вы уже добавляли слагаемое и видели, как картинка становится чётче. Вы добавляете следующее слагаемое с номером k + 1. На сколько уменьшится квадрат ошибки?', 'You have already added a term and seen the picture sharpen. You add the next term, number k + 1. By how much will the squared error drop?'),
      options: [
        { id: 'sq', text: bi('На σ²ₖ₊₁, квадрат сингулярного числа этого слагаемого', 'By σ²ₖ₊₁, the square of the singular value of this term') },
        { id: 'lin', text: bi('На σₖ₊₁, само сингулярное число этого слагаемого', 'By σₖ₊₁, the singular value of this term itself') },
        { id: 'half', text: bi('Вдвое: каждое слагаемое уменьшает ошибку в два раза', 'By half: each term halves the error') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'more' && !isDefault(p),
      resolve: (f) => { const st = f[f.length - 1].state; return Math.abs(st.err2 - st.dropped) < 1e-6 * Math.max(1, st.dropped) ? 'sq' : 'lin'; },
      why: bi('Слагаемые σᵢuᵢvᵢᵀ перпендикулярны друг другу как матрицы, поэтому квадрат ошибки складывается из квадратов отброшенных слагаемых, как в теореме Пифагора: ‖A − Aₖ‖² = σ²ₖ₊₁ + … + σ²ₙ. Добавленное слагаемое убирает из этой суммы своё σ².', 'The terms σᵢuᵢvᵢᵀ are perpendicular to each other as matrices, so the squared error is the sum of the squares of the dropped terms, as in Pythagoras: ‖A − Aₖ‖² = σ²ₖ₊₁ + … + σ²ₙ. An added term removes its own σ² from this sum.'),
    },
    {
      id: 'storage',
      prompt: bi('Вы уже видели под картинкой, сколько чисел хранит ранг k: k·(64 + 64 + 1). Вы поднимаете ранг дальше. С какого k хранение слагаемых перестаёт экономить место по сравнению с 4096 пикселями?', 'You have already seen under the picture how many numbers rank k stores: k·(64 + 64 + 1). You raise the rank further. From which k does storing the terms stop saving space compared with the 4096 pixels?'),
      options: [
        { id: 'k32', text: bi('С k = 32: 32 · 129 = 4128 уже больше 4096', 'From k = 32: 32 · 129 = 4128 is already more than 4096') },
        { id: 'k64', text: bi('Только с k = 64, когда слагаемых столько же, сколько столбцов', 'Only from k = 64, when there are as many terms as columns') },
        { id: 'never', text: bi('Никогда: слагаемые всегда занимают меньше места', 'Never: the terms always take less space') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'k' && Number(c.value) >= 16 && Number(p.k) < 16 && !isDefault(p),
      resolve: () => (stored(32) > SIZE * SIZE && stored(31) <= SIZE * SIZE ? 'k32' : 'k64'),
      why: bi('Каждое слагаемое хранит столбец из 64 чисел, строку из 64 чисел и одно σ, всего 129 чисел. Уже при k = 32 это 4128 чисел, больше самой картинки. Сжатие выгодно, когда хватает небольшого ранга, а это бывает, когда сингулярные числа быстро убывают.', 'Each term stores a column of 64 numbers, a row of 64 numbers and one σ, 129 numbers in all. At k = 32 this is already 4128 numbers, more than the picture itself. Compression pays off when a small rank is enough, which happens when the singular values fall fast.'),
    },
  ],
  tasks: [
    { id: 'ninety-nine', label: bi('Найдите наименьший ранг, при котором сохранено не меньше 99 % энергии.', 'Find the smallest rank that keeps at least 99 % of the energy.'), check: { when: 'plane.values.energy >= 0.99 && plane.values.energyPrev < 0.99' }, hint: bi('Добавляйте по одному слагаемому и смотрите на строку «энергия» под картинкой.', 'Add one term at a time and watch the line “energy” under the picture.') },
    { id: 'quarter', label: bi('Оставьте ранг, при котором картинка занимает не больше четверти исходного объёма, и узор ещё узнаётся.', 'Keep a rank at which the picture takes at most a quarter of the original size and the pattern is still recognisable.'), check: { when: 'plane.values.k >= 4 && plane.values.ratio <= 0.25' }, hint: bi('k · 129 ≤ 1024 даёт k ≤ 7.', 'k · 129 ≤ 1024 gives k ≤ 7.') },
  ],
  autoplay: true,
  firstTouch: 'act-more',
  firstTouchLabel: bi('Добавьте слагаемое', 'Add a term'),
  run: (p, broken) => compressRun(p, broken),
  size: (n) => (n ? { w: 360, h: 560 } : { w: 700, h: 400 }),
  plane: (f, _p, narrow) => {
    const st = f.state;
    const n = 32;
    const top = st.s[1] * 1.25;
    const kept = (i: number) => (st.smallest ? i >= st.s.length - st.r : i < st.r);
    const items: PlaneItem[] = [
      { t: 'bars', bars: st.s.slice(0, n).map((x, i) => ({ x: i + 0.6, w: 0.8, h: Math.min(x, top * 1.5), label: i === 0 ? `σ₁ = ${num(Math.round(x * 10) / 10, lang())}` : undefined })).filter((_, i) => kept(i)), fam: 'model' },
      { t: 'bars', bars: st.s.slice(0, n).map((x, i) => ({ x: i + 0.6, w: 0.8, h: Math.min(x, top * 1.5) })).filter((_, i) => !kept(i)), fam: 'muted' },
    ];
    const box = narrow ? { x: 0, y: 330, w: 360, h: 230 } : { x: 330, y: 0, w: 370, h: 400 };
    return { props: { x: [0, n + 1], y: [0, top], grid: false, items, xLabel: 'i', yLabel: 'σᵢ' }, box };
  },
  extra: (f, v) => {
    const st = f.state;
    const lg = lang();
    const side = v.narrow ? 220 : 300;
    const x0 = v.narrow ? 70 : 10, y0 = 6;
    const ty = y0 + side + 10;
    const line = (key: string, y: number, label: string, state?: string): Obj => ({ key, kind: 'text', x: v.narrow ? 10 : 10, y, w: v.narrow ? 340 : 310, h: 16, label, state, props: { size: 'small' } });
    return [
      { key: 'pic', kind: 'cs-pixels', x: x0, y: y0, w: side, h: side, card: 'pic', props: { img: st.img } },
      line('c-rank', ty, t(bi(`ранг ${st.r}: ${stored(st.r)} из ${SIZE * SIZE} чисел (${pct(stored(st.r) / (SIZE * SIZE), 'ru')})`, `rank ${st.r}: ${stored(st.r)} of ${SIZE * SIZE} numbers (${pct(stored(st.r) / (SIZE * SIZE), 'en')})`))),
      line('c-energy', ty + 18, t(bi(`энергия: ${pct(st.energy, 'ru')}`, `energy: ${pct(st.energy, 'en')}`)), st.smallest ? 'err' : undefined),
      line('c-error', ty + 36, `‖A − Aₖ‖² = ${num(Math.round(st.err2 * 100) / 100, lg)} = Σ σᵢ² (i > ${st.r})`),
    ];
  },
  values: (f) => {
    const st = f.state;
    const { d, total } = data();
    const prev = st.r > 1 ? d.s.slice(0, st.r - 1).reduce((a, x) => a + x * x, 0) / total : 0;
    return { k: st.r, energy: st.energy, energyPrev: st.smallest ? 1 : prev, ratio: stored(st.r) / (SIZE * SIZE), err2: st.err2, dropped: st.dropped, smallest: st.smallest };
  },
  describe: (f) => {
    const st = f.state;
    return bi(`Картинка собрана из ${st.r} ${termsRu(st.r)}${st.smallest ? ' с самыми маленькими σ' : ''}: хранится ${stored(st.r)} из ${SIZE * SIZE} чисел, сохранено ${pct(st.energy, 'ru')} энергии.`, `The picture is assembled from ${st.r} ${st.r === 1 ? 'term' : 'terms'}${st.smallest ? ' with the smallest σ' : ''}: ${stored(st.r)} numbers of ${SIZE * SIZE} are stored, and ${pct(st.energy, 'en')} of the energy is kept.`);
  },
  delta: (_prev, next, c) => {
    const st = next[next.length - 1]?.state;
    if (!st) return null;
    if (c.kind === 'break') return st.smallest ? bi('Теперь оставлены слагаемые с самого конца списка. Сравните картинку и долю энергии с тем, что было.', 'Now the terms from the very end of the list are kept. Compare the picture and the share of energy with what there was.') : bi('Снова оставлены первые, самые тяжёлые слагаемые.', 'The first, heaviest terms are kept again.');
    if (c.kind === 'action' || c.kind === 'param') return bi(`Ранг ${st.k}: сохранено ${pct(st.energy, 'ru')} энергии, квадрат ошибки ${num(Math.round(st.err2 * 100) / 100)}.`, `Rank ${st.k}: ${pct(st.energy, 'en')} of the energy is kept, and the squared error is ${num(Math.round(st.err2 * 100) / 100, 'en')}.`);
    return null;
  },
  done: bi('Сравните, какие части картинки появляются раньше: ровные области и горизонтальные края проступают при малом ранге, а наклонная полоса требует многих слагаемых.', 'Compare which parts of the picture appear first: flat areas and horizontal edges show at a small rank, while the tilted bar needs many terms.'),
};
