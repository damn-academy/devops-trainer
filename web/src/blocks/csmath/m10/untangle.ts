// csmath.m10.untangle — «Распутать без пересечений» (lesson 10.7). The
// vertices of a graph stand on fixed places; the learner picks two vertices
// and they swap places, and the model counts the crossings of the straight
// edges. The cube untangles to zero crossings, and then V − E + F = 2 is
// read off the drawing. K₅ and K₃,₃ never reach zero: for K₅ the model shows
// that E = 10 is more than 3V − 6 = 9, for K₃,₃ that E = 9 is more than
// 2V − 4 = 8, because a graph without triangles has faces of at least four
// edges. The break checks K₃,₃ with 3V − 6 and finds no contradiction.

import { h } from '../../../core/dom';
import { bi, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { drawGraph, NAME } from './draw';
import { crossings, type Edge, type Pt } from './logic';
import '../csmath.css';
import './m10.css';

type Kind = 'cube' | 'k5' | 'k33';

export const GRAPHS: Record<Kind, { edges: Edge[]; slots: Pt[]; start: number[] }> = {
  cube: {
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]],
    // Jittered so that no three slots are close to one line: an edge never runs through a third vertex.
    slots: [[145, 58], [506, 65], [518, 398], [139, 378], [213, 183], [421, 167], [440, 291], [212, 282]],
    start: [0, 1, 2, 3, 6, 4, 7, 5],
  },
  k5: {
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]],
    slots: [[320, 50], [130, 390], [510, 390], [280, 250], [370, 250]],
    start: [0, 1, 2, 3, 4],
  },
  k33: {
    edges: [[0, 3], [0, 4], [0, 5], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5]],
    slots: [[320, 50], [120, 390], [520, 390], [320, 170], [250, 300], [390, 300]],
    start: [0, 1, 2, 3, 4, 5],
  },
};

export interface UnState {
  kind: Kind;
  edges: Edge[];
  pos: Pt[];
  cross: [number, number][];
  sel: number;
  /** The break: K₃,₃ is checked with 3V − 6. */
  weak: boolean;
  stage: 'draw' | 'check';
}

const kindOf = (p: Params): Kind => (p.graph === 'k5' || p.graph === 'k33' ? p.graph : 'cube');

/** The place of every vertex: a permutation written as digits, reset when it does not fit the graph. */
export function unPerm(p: Params): number[] {
  const g = GRAPHS[kindOf(p)];
  const s = String(p.perm ?? '');
  const perm = s.split('').map(Number);
  return perm.length === g.start.length && new Set(perm).size === perm.length && perm.every((x) => x >= 0 && x < perm.length) ? perm : g.start;
}

/** The swap that removes the most crossings (the hint). */
export function bestSwap(p: Params): number[] {
  const g = GRAPHS[kindOf(p)];
  const perm = unPerm(p);
  let best = perm, low = crossings(g.edges, perm.map((k) => g.slots[k])).length;
  for (let a = 0; a < perm.length; a++) for (let b = a + 1; b < perm.length; b++) {
    const q = [...perm];
    [q[a], q[b]] = [q[b], q[a]];
    const c = crossings(g.edges, q.map((k) => g.slots[k])).length;
    if (c < low) { low = c; best = q; }
  }
  return best;
}

const crossRu = (k: number) => `${k} ${pluralRu(k, ['пересечение', 'пересечения', 'пересечений'])}`;
const crossEn = (k: number) => `${k} ${k === 1 ? 'crossing' : 'crossings'}`;

export function unRun(p: Params, broken: Set<string>): Frame<UnState>[] {
  const kind = kindOf(p);
  const g = GRAPHS[kind];
  const pos = unPerm(p).map((k) => g.slots[k]);
  const cross = crossings(g.edges, pos);
  const weak = kind === 'k33' && broken.has('weak');
  const sel = p.sel === '' || p.sel === undefined ? -1 : Number(p.sel);
  const st = (stage: UnState['stage']): UnState => ({ kind, edges: g.edges, pos, cross, sel, weak, stage });
  const V = g.start.length, E = g.edges.length;
  const name = { cube: bi('куб', 'the cube'), k5: bi('K₅', 'K₅'), k33: bi('K₃,₃', 'K₃,₃') }[kind];
  const frames: Frame<UnState>[] = [{
    id: 'draw',
    caption: cross.length
      ? bi(`Граф «${name.ru}»: вершин ${V}, рёбер ${E}. Рёбра — прямые, и сейчас у них ${crossRu(cross.length)}; пересекающиеся рёбра красные.`, `The graph ${name.en}: ${V} vertices, ${E} edges. The edges are straight, and now they have ${crossEn(cross.length)}; crossing edges are red.`)
      : bi(`Граф «${name.ru}»: вершин ${V}, рёбер ${E}, и ни одно ребро не пересекает другое.`, `The graph ${name.en}: ${V} vertices, ${E} edges, and no edge crosses another.`),
    focus: 'graph',
    state: st('draw'),
  }];
  let check;
  if (kind === 'cube') {
    check = cross.length
      ? bi('Меняйте вершины местами, пока пересечений не останется. Тогда рисунок разделит плоскость на области, грани, и их можно будет пересчитать.', 'Swap vertices until no crossings are left. Then the drawing splits the plane into regions, faces, and they can be counted.')
      : bi('Пересечений нет, и рисунок делит плоскость на 6 граней: 5 внутри и одну внешнюю. Формула Эйлера: V − E + F = 8 − 12 + 6 = 2.', 'There are no crossings, and the drawing splits the plane into 6 faces: 5 inside and the outer one. Euler’s formula: V − E + F = 8 − 12 + 6 = 2.');
  } else if (kind === 'k5') {
    check = bi('У K₅ все вершины соединены со всеми, поэтому перестановки ничего не меняют. Без пересечений его не нарисовать никак: у планарного графа с V ≥ 3 рёбер не больше 3V − 6 = 9, а у K₅ их 10.', 'In K₅ every vertex is joined to every other, so swaps change nothing. It cannot be drawn without crossings at all: a planar graph with V ≥ 3 has at most 3V − 6 = 9 edges, and K₅ has 10.');
  } else if (weak) {
    check = bi('Проверка по 3V − 6 не нашла противоречия: 9 ≤ 12. Но это не доказывает, что граф планарный: неравенство работает только в одну сторону, а для графа без треугольников нужно более сильное, 2V − 4.', 'The check with 3V − 6 found no contradiction: 9 ≤ 12. But this does not prove the graph planar: the inequality works one way only, and a graph without triangles needs the stronger 2V − 4.');
  } else {
    check = bi('В K₃,₃ нет треугольников: любое ребро соединяет две доли, и цикл из трёх рёбер вернулся бы не в ту долю. Поэтому каждая грань окружена хотя бы четырьмя рёбрами, и у планарного графа без треугольников рёбер не больше 2V − 4 = 8. У K₃,₃ их 9, и без пересечений его не нарисовать.', 'K₃,₃ has no triangles: every edge joins the two sides, and a cycle of three edges would come back to the wrong side. So every face is bounded by at least four edges, and a planar graph without triangles has at most 2V − 4 = 8 edges. K₃,₃ has 9, so it cannot be drawn without crossings.');
  }
  frames.push({ id: 'check', ...(weak ? { stop: { tool: t(bi('проверка планарности', 'the planarity check')), note: bi('Противоречия нет, но это не доказательство планарности.', 'No contradiction, but that does not prove planarity.') } } : {}), caption: check, focus: 'check', state: st('check') });
  return frames;
}

export const unScene: Scene<UnState> = {
  id: 'csmath.m10.untangle',
  title: bi('Распутать без пересечений', 'Untangle without crossings'),
  summary: bi(
    'Вершины графа стоят на местах, рёбра — прямые. Выберите две вершины, и они поменяются местами; модель считает пересечения рёбер.',
    'The vertices of a graph stand on places, and the edges are straight. Pick two vertices and they swap places; the model counts the crossings of the edges.',
  ),
  legend: [
    { cls: 'sw-err', text: bi('ребро, которое пересекает другое', 'an edge that crosses another') },
    { cls: 'sw-warn', text: bi('выбранная вершина', 'the picked vertex') },
  ],
  knobs: [
    { id: 'graph', label: bi('Граф', 'Graph'), kind: 'choice', default: 'cube', options: [{ id: 'cube', label: bi('куб', 'cube') }, { id: 'k5', label: bi('K₅', 'K₅') }, { id: 'k33', label: bi('K₃,₃', 'K₃,₃') }] },
    { id: 'perm', label: bi('Места вершин', 'Places of the vertices'), kind: 'choice', default: '', hidden: true },
    { id: 'sel', label: bi('Выбранная вершина', 'Picked vertex'), kind: 'choice', default: '', hidden: true },
    { id: 'swaps', label: bi('Обмены', 'Swaps'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [{ id: 'hint', label: bi('Сделать самый полезный обмен', 'Make the most useful swap'), apply: (p) => ({ ...p, perm: bestSwap(p).join(''), sel: '', swaps: Number(p.swaps ?? 0) + 1 }) }],
  breaks: [{ id: 'weak', label: bi('Проверять K₃,₃ неравенством E ≤ 3V − 6', 'Check K₃,₃ with the inequality E ≤ 3V − 6'), when: (p) => kindOf(p) === 'k33' }],
  breakTitle: bi('Сломайте проверку', 'Break the check'),
  asks: [
    {
      id: 'planar',
      prompt: bi('Вы уже меняли вершины местами и видели, как меняется число пересечений. Можно ли расставить вершины этого графа совсем без пересечений?', 'You have already swapped vertices and seen the number of crossings change. Can the vertices of this graph be placed with no crossings at all?'),
      options: [{ id: 'yes', text: bi('Да', 'Yes') }, { id: 'no', text: bi('Нет', 'No') }],
      trigger: (c, p) => ((c.kind === 'param' && c.id === 'perm') || (c.kind === 'action' && c.id === 'hint')) && Number(p.swaps) >= 2,
      resolve: (f) => (f[0].state.kind === 'cube' ? 'yes' : 'no'),
      why: bi('Куб распутывается: его можно нарисовать квадратом в квадрате. K₅ и K₃,₃ не распутываются ни при какой расстановке, и это доказывают неравенства E ≤ 3V − 6 и E ≤ 2V − 4, которые следуют из формулы Эйлера.', 'The cube untangles: it can be drawn as a square inside a square. K₅ and K₃,₃ do not untangle in any placement, and the inequalities E ≤ 3V − 6 and E ≤ 2V − 4, which follow from Euler’s formula, prove it.'),
    },
  ],
  cards: {
    graph: { title: bi('Рисунок графа', 'The drawing'), what: bi('Граф планарный, если его можно нарисовать на плоскости без пересечений рёбер. Рёбра здесь прямые; для планарных графов этого всегда достаточно.', 'A graph is planar if it can be drawn in the plane without crossing edges. The edges here are straight; for planar graphs this is always enough.'), who: bi('Кнопки вершин под рисунком и выбор графа.', 'The vertex buttons under the drawing and the graph choice.'), whoLabel: bi('Что управляет', 'What controls it') },
    check: { title: bi('Проверка', 'The check'), what: bi('Формула Эйлера V − E + F = 2 и следствия из неё: E ≤ 3V − 6 и, без треугольников, E ≤ 2V − 4.', 'Euler’s formula V − E + F = 2 and its corollaries: E ≤ 3V − 6 and, without triangles, E ≤ 2V − 4.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  autoplay: true,
  firstTouch: 'v-B',
  firstTouchLabel: bi('Выберите вершину, потом вторую', 'Pick a vertex, then another'),
  size: (n) => (n ? { w: 360, h: 390 } : { w: 640, h: 440 }),
  run: unRun,
  draw(g, f, v) {
    const s = f.state;
    // On a phone the same placement is drawn scaled into a narrower box, so letters keep their size; a uniform scale keeps every crossing.
    const pos: Pt[] = v.narrow ? s.pos.map(([x, y]) => [Math.round(30 + (x - 120) * 0.75), Math.round(86 + (y - 50) * 0.75)]) : s.pos;
    const hot = new Set(s.cross.flat());
    const graph = el('graph', unScene, f.focus === 'graph' ? 'dx-focus' : '');
    drawGraph(graph, pos, s.edges, {
      label: NAME,
      edge: (i) => (hot.has(i) ? 'm10-e-err' : ''),
      vertex: (i) => (i === s.sel ? 'm10-v-odd' : s.kind === 'k33' ? (i < 3 ? 'm10-c0' : 'm10-c1') : ''),
      r: v.narrow ? 15 : 16,
    });
    g.append(graph);
    const box = el('check', unScene, f.focus === 'check' ? 'dx-focus' : '');
    const cx = v.narrow ? 350 : 600;
    box.append(text(cx, v.narrow ? 22 : 40, t(bi('пересечений', 'crossings')), 'dx-small dx-muted', 0, 'end'));
    box.append(text(cx, v.narrow ? 50 : 72, String(s.cross.length), s.cross.length ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono', 0, 'end'));
    if (s.stage === 'check' && s.kind !== 'cube') {
      const V = s.pos.length, E = s.edges.length;
      const bound = s.kind === 'k5' || s.weak ? 3 * V - 6 : 2 * V - 4;
      box.append(text(cx, v.narrow ? 382 : 400, `E = ${E} ${E > bound ? '>' : '≤'} ${s.kind === 'k5' || s.weak ? '3V − 6' : '2V − 4'} = ${bound}`, s.weak ? 'dx-small dx-mono dx-errt' : 'dx-small dx-mono', 0, 'end'));
    }
    g.append(box);
  },
  below(f, p, api) {
    const s = f.state;
    const perm = unPerm(p);
    const pick = (v: number) => {
      if (s.sel < 0) return api.change({ kind: 'param', id: 'sel', value: String(v) });
      if (s.sel === v) return api.change({ kind: 'param', id: 'sel', value: '' });
      const q = [...perm];
      [q[s.sel], q[v]] = [q[v], q[s.sel]];
      api.change({ kind: 'param', id: 'perm', value: q.join('') }, { sel: '', swaps: Number(p.swaps ?? 0) + 1 });
    };
    return h('div.dx-below', {},
      h('p.m10-note', {}, t(s.sel < 0
        ? bi('Выберите вершину, а потом вторую: они поменяются местами.', 'Pick a vertex and then another: they swap places.')
        : bi(`Выбрана вершина ${NAME(s.sel)}. Выберите вторую или нажмите ${NAME(s.sel)} ещё раз, чтобы отменить выбор.`, `Vertex ${NAME(s.sel)} is picked. Pick another, or press ${NAME(s.sel)} again to cancel.`))),
      h('div.m10-pairs', {}, ...perm.map((_, v) => h('button', { type: 'button', 'data-dx-key': `v-${NAME(v)}`, 'aria-pressed': v === s.sel ? 'true' : 'false', 'aria-label': t(bi(`Вершина ${NAME(v)}`, `Vertex ${NAME(v)}`)), onclick: () => pick(v) }, NAME(v)))));
  },
  delta(prev, next, c) {
    if (c.kind === 'param' && c.id === 'sel') return null;
    const a = prev[0].state.cross.length, b = next[0].state.cross.length;
    return bi(`Пересечений было ${a}, стало ${b}.`, `There were ${a} crossings, now there are ${b}.`);
  },
  done: bi('Распутайте куб до нуля пересечений. Потом выберите K₃,₃ и найдите расстановку с одним пересечением: меньше не получится.', 'Untangle the cube to zero crossings. Then choose K₃,₃ and find a placement with one crossing: fewer is impossible.'),
};
