// csmath.m08.venn-count — «Сколько раз посчитано» (lesson 8.6). Three sets
// of numbers from 1 to N: divisible by 2, by 3 and by 5. Every region of the
// Venn diagram carries a badge with its size, and the badge colour says how
// many times the running sum has counted that region. The learner adds the
// three sets, subtracts the pairwise intersections and adds back the triple
// one; after each step the colours show what is over- or undercounted. The
// break forgets to add back the triple intersection.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import '../csmath.css';
import './m08.css';

/** Region keys: which of the sets (2, 3, 5) contain the region. */
export const REGIONS = ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc'] as const;
export type Region = (typeof REGIONS)[number];
const DIV: Record<'a' | 'b' | 'c', number> = { a: 2, b: 3, c: 5 };

export interface VennState {
  N: number;
  stage: number;
  sizes: Record<Region, number>;
  /** How many times the running sum counts each region. */
  times: Record<Region, number>;
  sum: number;
  union: number;
  sets: { a: number; b: number; c: number; ab: number; ac: number; bc: number; abc: number };
  forgot: boolean;
}

/** The sizes of the seven regions for the numbers 1…N. */
export function vennSizes(N: number): Record<Region, number> {
  const out = Object.fromEntries(REGIONS.map((r) => [r, 0])) as Record<Region, number>;
  for (let x = 1; x <= N; x++) {
    const key = (['a', 'b', 'c'] as const).filter((s) => x % DIV[s] === 0).join('');
    if (key) out[key as Region]++;
  }
  return out;
}

/** How many times step `stage` of inclusion–exclusion counts a region lying in m sets. */
export function timesCounted(m: number, stage: number): number {
  const c2 = (m * (m - 1)) / 2, c3 = m === 3 ? 1 : 0;
  return (stage >= 1 ? m : 0) - (stage >= 2 ? c2 : 0) + (stage >= 3 ? c3 : 0);
}

export function vennParams(p: Params, broken: Set<string>): { N: number; stage: number } {
  const N = [30, 60, 100].includes(Number(p.N)) ? Number(p.N) : 30;
  const max = broken.has('forget') ? 2 : 3;
  return { N, stage: Math.max(1, Math.min(max, Math.round(Number(p.stage ?? 1)))) };
}

export function vennRun(p: Params, broken: Set<string>): Frame<VennState>[] {
  const { N, stage } = vennParams(p, broken);
  const forgot = broken.has('forget');
  const sizes = vennSizes(N);
  const fl = (d: number) => Math.floor(N / d);
  const sets = { a: fl(2), b: fl(3), c: fl(5), ab: fl(6), ac: fl(10), bc: fl(15), abc: fl(30) };
  const union = REGIONS.reduce((s, r) => s + sizes[r], 0);
  const st = (s: number): VennState => {
    const times = Object.fromEntries(REGIONS.map((r) => [r, timesCounted(r.length, s)])) as Record<Region, number>;
    const sum = REGIONS.reduce((acc, r) => acc + sizes[r] * times[r], 0);
    return { N, stage: s, sizes, times, sum, union, sets, forgot };
  };
  const s1 = sets.a + sets.b + sets.c, s2 = s1 - sets.ab - sets.ac - sets.bc;
  const frames: Frame<VennState>[] = [
    {
      id: 'sets',
      caption: fmt(bi('Среди чисел от 1 до {N} нужно сосчитать те, что делятся хотя бы на одно из чисел 2, 3 и 5. Каждый круг — числа, которые делятся на своё число; в каждой области стоит, сколько в ней чисел.', 'Among the numbers from 1 to {N} we need to count those divisible by at least one of 2, 3 and 5. Each circle is the numbers divisible by its number; every region shows how many numbers it holds.'), { N: String(N) }),
      focus: 'diagram',
      state: st(0),
    },
    {
      id: 'stage-1',
      caption: fmt(bi('Сложили три круга: {a} + {b} + {c} = {s}. Области, где круги пересекаются, посчитаны дважды (жёлтые), а центр — трижды (красный), поэтому {s} больше настоящего ответа.', 'We added the three circles: {a} + {b} + {c} = {s}. The regions where circles overlap are counted twice (yellow) and the centre three times (red), so {s} is more than the real answer.'), { a: String(sets.a), b: String(sets.b), c: String(sets.c), s: String(s1) }),
      focus: 'diagram',
      state: st(1),
    },
  ];
  if (stage >= 2)
    frames.push({
      id: 'stage-2',
      caption: forgot
        ? fmt(bi('Вычли три попарных пересечения: {s1} − {ab} − {ac} − {bc} = {s2}, и на этом остановились. Центр теперь не посчитан ни разу (пунктир), поэтому {s2} меньше настоящего ответа {u} на {abc}: забыли вернуть числа, которые делятся на 2, 3 и 5 сразу.', 'We subtracted the three pairwise intersections: {s1} − {ab} − {ac} − {bc} = {s2}, and stopped there. The centre is now counted zero times (dashed), so {s2} is {abc} less than the real answer {u}: we forgot to add back the numbers divisible by 2, 3 and 5 at once.'), { s1: String(s1), ab: String(sets.ab), ac: String(sets.ac), bc: String(sets.bc), s2: String(s2), u: String(union), abc: String(sets.abc) })
        : fmt(bi('Вычли три попарных пересечения: {s1} − {ab} − {ac} − {bc} = {s2}. Двойные области теперь посчитаны по разу, но центр лежит во всех трёх пересечениях и вычтен трижды: он не посчитан ни разу (пунктир).', 'We subtracted the three pairwise intersections: {s1} − {ab} − {ac} − {bc} = {s2}. The double regions are now counted once, but the centre lies in all three intersections and was subtracted three times: it is counted zero times (dashed).'), { s1: String(s1), ab: String(sets.ab), ac: String(sets.ac), bc: String(sets.bc), s2: String(s2) }),
      focus: 'diagram',
      state: st(2),
    });
  if (stage >= 3)
    frames.push({
      id: 'stage-3',
      caption: fmt(bi('Прибавили тройное пересечение: {s2} + {abc} = {u}. Теперь каждая область посчитана ровно один раз, и {u} — число чисел от 1 до {N}, которые делятся хотя бы на одно из 2, 3 и 5.', 'We added the triple intersection: {s2} + {abc} = {u}. Every region is now counted exactly once, and {u} is how many numbers from 1 to {N} are divisible by at least one of 2, 3 and 5.'), { s2: String(s2), abc: String(sets.abc), u: String(union), N: String(N) }),
      focus: 'sum',
      state: st(3),
    });
  return frames;
}

export const vennScene: Scene<VennState> = {
  id: 'csmath.m08.venn-count',
  title: bi('Сколько раз посчитано', 'How many times counted'),
  summary: bi(
    'Три круга: числа, которые делятся на 2, на 3 и на 5. В каждой области стоит, сколько в ней чисел, а цвет показывает, сколько раз текущая сумма её посчитала. Справа или ниже — сама сумма.',
    'Three circles: the numbers divisible by 2, by 3 and by 5. Each region shows how many numbers it holds, and its colour shows how many times the current sum has counted it. The sum itself is on the right or below.',
  ),
  legend: [
    { cls: 'm8-t1', text: bi('посчитано один раз', 'counted once') },
    { cls: 'm8-t2', text: bi('посчитано дважды', 'counted twice') },
    { cls: 'm8-t3', text: bi('посчитано трижды', 'counted three times') },
    { cls: 'm8-tneg', text: bi('не посчитано (пунктир)', 'not counted (dashed)') },
  ],
  knobs: [
    { id: 'N', label: bi('Числа от 1 до', 'Numbers from 1 to'), kind: 'choice', default: '30', options: [{ id: '30', label: bi('30', '30') }, { id: '60', label: bi('60', '60') }, { id: '100', label: bi('100', '100') }] },
    { id: 'stage', label: bi('Шаг', 'Step'), kind: 'range', default: 1, min: 1, max: 3, step: 1, hidden: true },
  ],
  actions: [
    { id: 'pairs', label: bi('Вычесть попарные пересечения', 'Subtract the pairwise intersections'), apply: (p) => ({ ...p, stage: 2 }), when: (p) => Number(p.stage ?? 1) === 1 },
    { id: 'triple', label: bi('Прибавить тройное пересечение', 'Add the triple intersection'), apply: (p) => ({ ...p, stage: 3 }), when: (p) => Number(p.stage ?? 1) === 2 },
    { id: 'again', label: bi('Начать сначала', 'Start again'), apply: (p) => ({ ...p, stage: 1 }), when: (p) => Number(p.stage ?? 1) === 3 },
  ],
  breaks: [{ id: 'forget', label: bi('Забыть вернуть тройное пересечение', 'Forget to add back the triple intersection') }],
  breakTitle: bi('Сломайте подсчёт', 'Break the count'),
  asks: [
    {
      id: 'centre',
      prompt: bi('Сейчас центр посчитан трижды. Сколько раз он будет посчитан после того, как вычтем три попарных пересечения?', 'The centre is now counted three times. How many times will it be counted after we subtract the three pairwise intersections?'),
      options: [{ id: '0', text: bi('Ни разу', 'Zero times') }, { id: '1', text: bi('Один раз', 'Once') }, { id: '2', text: bi('Дважды', 'Twice') }],
      trigger: (c) => c.kind === 'action' && c.id === 'pairs',
      resolve: (f) => String(f[f.length - 1].state.times.abc),
      why: bi('Центр лежит во всех трёх попарных пересечениях, поэтому из трёх раз вычитаются три: 3 − 3 = 0. Поэтому в конце тройное пересечение прибавляют обратно.', 'The centre lies in all three pairwise intersections, so three are subtracted from three: 3 − 3 = 0. That is why the triple intersection is added back at the end.'),
    },
  ],
  cards: {
    diagram: { title: bi('Круги и области', 'Circles and regions'), what: bi('Каждое число от 1 до N лежит ровно в одной области. Цвет области — сколько раз текущая сумма учла каждое её число.', 'Every number from 1 to N lies in exactly one region. The colour of a region is how many times the current sum has counted each of its numbers.'), who: bi('Кнопки под схемой.', 'The buttons under the model.'), whoLabel: bi('Что управляет', 'What controls it') },
    sum: { title: bi('Сумма', 'The sum'), what: bi('Сумма совпадает с настоящим числом, только когда каждая область посчитана ровно один раз.', 'The sum equals the real count only when every region is counted exactly once.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'act-pairs',
  autoplay: true,
  jump: (c, frames) => (c.kind === 'action' ? frames.length - 1 : undefined),
  size: (nw) => (nw ? { w: 380, h: 470 } : { w: 760, h: 360 }),
  run: vennRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const cx = nw ? 190 : 210, cy = nw ? 160 : 180, R = nw ? 92 : 104, d = R * 0.62;
    const centers = { a: [cx - d, cy - d * 0.55], b: [cx + d, cy - d * 0.55], c: [cx, cy + d * 0.75] } as const;
    const dia = el('diagram', vennScene, f.focus === 'diagram' ? 'dx-focus' : '');
    for (const k of ['a', 'b', 'c'] as const) {
      const [x, y] = centers[k];
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', String(x)); circle.setAttribute('cy', String(y)); circle.setAttribute('r', String(R));
      circle.setAttribute('class', 'wire');
      dia.append(circle);
      const lx = k === 'a' ? x - R * 0.75 : k === 'b' ? x + R * 0.75 : x;
      const ly = k === 'c' ? y + R + 18 : y - R + 2;
      dia.append(text(lx, ly, t(fmt(bi('делятся на {d}', 'divisible by {d}'), { d: String(DIV[k]) })), 'dx-small', 0, 'middle'));
    }
    // Badge positions: the middle of each region.
    const mid = (...ks: ('a' | 'b' | 'c')[]): [number, number] => {
      const all = ['a', 'b', 'c'] as const;
      const out = all.filter((k) => !ks.includes(k));
      let x = ks.reduce((acc, k) => acc + centers[k][0], 0) / ks.length;
      let y = ks.reduce((acc, k) => acc + centers[k][1], 0) / ks.length;
      if (ks.length < 3) {
        const ox = out.reduce((acc, k) => acc + centers[k][0], 0) / out.length;
        const oy = out.reduce((acc, k) => acc + centers[k][1], 0) / out.length;
        const len = Math.hypot(x - ox, y - oy) || 1;
        const push = ks.length === 1 ? R * 0.55 : R * 0.32;
        x += ((x - ox) / len) * push; y += ((y - oy) / len) * push;
      }
      return [x, y];
    };
    const pos: Record<Region, [number, number]> = { a: mid('a'), b: mid('b'), c: mid('c'), ab: mid('a', 'b'), ac: mid('a', 'c'), bc: mid('b', 'c'), abc: mid('a', 'b', 'c') };
    for (const r of REGIONS) {
      const [x, y] = pos[r];
      const tm = s.times[r];
      const cls = s.stage === 0 ? 'm8-t0' : tm <= 0 ? 'm8-tneg' : `m8-t${Math.min(tm, 3)}`;
      dia.append(rect(x - 17, y - 12, 34, 24, cls, 12));
      dia.append(text(x, y + 5, String(s.sizes[r]), 'dx-small dx-mono', 0, 'middle'));
      if (s.stage > 0) dia.append(text(x + 19, y - 8, `×${tm}`, 'dx-small dx-muted'));
    }
    g.append(dia);
    const sumG = el('sum', vennScene, f.focus === 'sum' ? 'dx-focus' : '');
    const x0 = nw ? 20 : 440, y0 = nw ? 380 : 90;
    const { a, b, c, ab, ac, bc, abc } = s.sets;
    const lines = [
      `${a} + ${b} + ${c} = ${a + b + c}`,
      `${a + b + c} − ${ab} − ${ac} − ${bc} = ${a + b + c - ab - ac - bc}`,
      `${a + b + c - ab - ac - bc} + ${abc} = ${s.union}`,
    ];
    lines.slice(0, s.stage).forEach((ln, i) => sumG.append(text(x0, y0 + i * 24, ln, i === s.stage - 1 ? 'dx-mono dx-big' : 'dx-mono dx-small dx-muted')));
    if (s.stage > 0) {
      const ok = s.sum === s.union;
      sumG.append(text(x0, y0 + 3 * 24 + 6, t(fmt(bi('сумма {s}, на самом деле {u}', 'the sum is {s}, the real count is {u}'), { s: String(s.sum), u: String(s.union) })), ok ? 'dx-big' : s.forgot ? 'dx-big dx-errt' : 'dx-small'));
    }
    g.append(sumG);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь числа от 1 до {N}: всего подходящих {u}.', 'Now the numbers from 1 to {N}: {u} of them fit.'), { N: String(s.N), u: String(s.union) });
  },
  done: bi('Выберите числа до 60 или до 100 и пройдите три шага снова: числа в кругах меняются, а цвета после каждого шага остаются теми же. Это и есть формула включений и исключений.', 'Choose the numbers up to 60 or 100 and go through the three steps again: the numbers in the circles change, but the colours after each step stay the same. That is the inclusion–exclusion formula.'),
};
