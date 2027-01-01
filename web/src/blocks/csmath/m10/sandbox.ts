// csmath.m10.sandbox — «Песочница графов» (lessons 10.1, 10.2 and 10.9).
// Six vertices on a circle; the buttons under the drawing draw or erase the
// edge between two vertices. The view `degrees` (lesson 10.1) writes the
// degree at every vertex, adds the degrees up to 2E and marks the odd
// vertices, whose number is always even; the break counts every edge at one
// end only, and the sum turns odd, which no graph allows. The view `parts`
// (lesson 10.2) colours the connected components and looks for a path from
// A to F. The view `matrix` (lesson 10.9) shows the adjacency matrix and its
// square, whose entry counts the walks of two steps.

import { h } from '../../../core/dom';
import { bi, pluralRu, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { drawGraph, NAME, ring } from './draw';
import { adjacency, components, degrees, findPath, matMul, type Edge } from './logic';
import '../csmath.css';
import './m10.css';

export const N = 6;
/** All 15 pairs of the six vertices, in the order of the hidden bit string. */
export const PAIRS: Edge[] = [];
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) PAIRS.push([i, j]);
const bitsOf = (edges: Edge[]) => PAIRS.map(([a, b]) => (edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a)) ? '1' : '0')).join('');

/** The opening graph of each view: A–B, B–C, C–A, C–D, D–E for degrees; two parts for components; a square with a diagonal for the matrix. */
export const START: Record<View, string> = {
  degrees: bitsOf([[0, 1], [1, 2], [0, 2], [2, 3], [3, 4]]),
  parts: bitsOf([[0, 1], [1, 2], [0, 2], [3, 4], [4, 5]]),
  matrix: bitsOf([[0, 1], [1, 2], [2, 3], [0, 3], [0, 2]]),
};
type View = 'degrees' | 'parts' | 'matrix';

export interface SandboxState {
  view: View;
  edges: Edge[];
  deg: number[];
  /** The degrees as the counter sees them (each edge at its first end only, with the break). */
  counted: number[];
  sum: number;
  odd: number[];
  parts: number[][];
  path: number[] | null;
  broken: boolean;
  stage: 'graph' | 'sum' | 'odd' | 'parts' | 'path' | 'matrix' | 'square';
}

const viewOf = (p: Params): View => (p.view === 'parts' || p.view === 'matrix' ? p.view : 'degrees');

export function sandboxEdges(p: Params): Edge[] {
  const bits = String(p.g || START[viewOf(p)]);
  return PAIRS.filter((_, k) => bits[k] === '1');
}

const names = (vs: number[]) => vs.map(NAME).join(', ');

export function sandboxRun(p: Params, broken: Set<string>): Frame<SandboxState>[] {
  const view = viewOf(p);
  const edges = sandboxEdges(p);
  const deg = degrees(N, edges);
  const one = view === 'degrees' && broken.has('one-end');
  const counted = one ? Array.from({ length: N }, (_, i) => edges.filter(([u]) => u === i).length) : deg;
  const sum = counted.reduce((a, b) => a + b, 0);
  const odd = counted.flatMap((d, i) => (d % 2 ? [i] : []));
  const parts = components(N, edges);
  const path = findPath(N, edges, 0, 5);
  const st = (stage: SandboxState['stage']): SandboxState => ({ view, edges, deg, counted, sum, odd, parts, path, broken: one, stage });
  const E = edges.length;
  const first: Frame<SandboxState> = { id: 'graph', focus: 'graph', state: st('graph'), caption: bi(
    `Граф — это вершины и рёбра между ними. Здесь шесть вершин и ${E} ${pluralRu(E, ['ребро', 'ребра', 'рёбер'])}${view === 'degrees' ? '; число у вершины — её степень, то есть сколько рёбер к ней подходит' : ''}.`,
    `A graph is vertices and edges between them. Here there are six vertices and ${E} ${E === 1 ? 'edge' : 'edges'}${view === 'degrees' ? '; the number at a vertex is its degree, that is, how many edges meet it' : ''}.`,
  ) };
  if (view === 'parts') {
    return [
      first,
      {
        id: 'parts',
        caption: parts.length === 1
          ? bi('Из любой вершины можно дойти до любой другой по рёбрам, поэтому граф связен: у него одна компонента связности.', 'From any vertex you can walk along edges to any other, so the graph is connected: it has one connected component.')
          : bi(`Граф распался на ${parts.length} ${pluralRu(parts.length, ['часть', 'части', 'частей'])}: внутри части по рёбрам можно дойти куда угодно, а между частями рёбер нет. Такие части называют компонентами связности, и модель красит их разными цветами.`, `The graph falls into ${parts.length} parts: inside a part you can walk anywhere along edges, but no edge joins two parts. Such parts are called connected components, and the model paints them in different colours.`),
        focus: 'graph',
        state: st('parts'),
      },
      {
        id: 'path',
        caption: path
          ? bi(`Путь из A в F: ${path.map(NAME).join(' – ')}. В нём ${path.length - 1} ${pluralRu(path.length - 1, ['ребро', 'ребра', 'рёбер'])}, и модель нашла самый короткий, проверяя вершины слоями по удалению от A.`, `A path from A to F: ${path.map(NAME).join(' – ')}. It has ${path.length - 1} ${path.length - 1 === 1 ? 'edge' : 'edges'}, and the model found the shortest one by checking the vertices in layers by their distance from A.`)
          : bi('Пути из A в F нет: эти вершины лежат в разных компонентах, и никакое движение по рёбрам не выводит из своей компоненты. Проведите ребро между частями, и путь появится.', 'There is no path from A to F: these vertices lie in different components, and no walk along edges leaves its own component. Draw an edge between the parts, and a path appears.'),
        focus: 'path',
        state: st('path'),
      },
    ];
  }
  if (view === 'matrix') {
    const a2 = matMul(adjacency(N, edges), adjacency(N, edges));
    return [
      first,
      {
        id: 'matrix',
        caption: bi('Под рисунком граф записан таблицей: в строке A и столбце B стоит 1, если между A и B есть ребро, и 0, если нет. Это матрица смежности; у неориентированного графа она симметрична.', 'Under the drawing the graph is written as a table: row A, column B holds 1 if there is an edge between A and B, and 0 if not. This is the adjacency matrix; for an undirected graph it is symmetric.'),
        focus: 'graph',
        state: st('matrix'),
      },
      {
        id: 'square',
        caption: bi(`Вторая таблица — квадрат матрицы. Её клетка в строке A и столбце C равна ${a2[0][2]}: столько маршрутов из двух рёбер ведёт из A в C, потому что каждое слагаемое суммы по промежуточной вершине равно 1, только если оба ребра есть.`, `The second table is the square of the matrix. Its cell in row A, column C is ${a2[0][2]}: that many walks of two edges lead from A to C, because each term of the sum over the middle vertex is 1 only when both edges exist.`),
        focus: 'graph',
        state: st('square'),
      },
    ];
  }
  const terms = counted.join(' + ');
  return [
    first,
    {
      id: 'sum',
      caption: one
        ? bi(`Счётчик прибавил каждое ребро только одному концу: ${terms} = ${sum}. Сумма совпала с числом рёбер, а не с удвоенным.`, `The counter added each edge to one end only: ${terms} = ${sum}. The sum equals the number of edges, not twice that number.`)
        : bi(`Сложим степени: ${terms} = ${sum}. Это ${E === 0 ? 'ноль' : `вдвое больше числа рёбер, 2·${E}`}: каждое ребро прибавило по единице обоим своим концам.`, `Add the degrees: ${terms} = ${sum}. This is ${E === 0 ? 'zero' : `twice the number of edges, 2·${E}`}: each edge added one to both of its ends.`),
      focus: 'sum',
      state: st('sum'),
    },
    {
      id: 'odd',
      ...(one && odd.length % 2 === 1 ? { stop: { tool: t(bi('счётчик степеней', 'the degree counter')), note: bi('Сумма степеней нечётна.', 'The sum of degrees is odd.') } } : {}),
      caption: one && odd.length % 2 === 1
        ? bi(`Нечётных чисел у вершин теперь ${odd.length} — нечётное количество, и сумма ${sum} нечётна. У настоящего графа так не бывает: сумма степеней всегда равна удвоенному числу рёбер, поэтому чётна.`, `There are now ${odd.length} odd numbers at the vertices, an odd count, and the sum ${sum} is odd. A real graph never does this: the sum of degrees always equals twice the number of edges, so it is even.`)
        : odd.length === 0
          ? bi('Вершин нечётной степени нет. Ноль — чётное число, и лемма о рукопожатиях выполняется.', 'There are no vertices of odd degree. Zero is even, and the handshake lemma holds.')
          : bi(`Вершин нечётной степени ${odd.length}: ${names(odd)}. Их всегда чётное число: сумма степеней чётна, а сумма с нечётным числом нечётных слагаемых была бы нечётной.`, `There are ${odd.length} vertices of odd degree: ${names(odd)}. Their number is always even: the sum of degrees is even, and a sum with an odd number of odd terms would be odd.`),
      focus: 'odd',
      state: st('odd'),
    },
  ];
}

const W = 640, H = 440;
const PART = ['m10-c0', 'm10-c1', 'm10-c2', 'm10-c3', 'm10-c4', 'm10-c5'];

export const sandboxScene: Scene<SandboxState> = {
  id: 'csmath.m10.sandbox',
  title: bi('Песочница графов', 'The graph sandbox'),
  summary: bi(
    'Шесть вершин на круге и рёбра между ними. Кнопки под рисунком проводят и стирают рёбра; модель считает степени вершин, их сумму и вершины нечётной степени.',
    'Six vertices on a circle and edges between them. The buttons under the drawing draw and erase edges; the model counts the degrees of the vertices, their sum and the vertices of odd degree.',
  ),
  legend: [
    { cls: 'm10-sw-v', text: bi('вершина; число рядом, когда оно показано, — её степень', 'a vertex; the number next to it, when shown, is its degree') },
    { cls: 'm10-sw-c', text: bi('цвет вершины при поиске частей — её компонента связности', 'the colour of a vertex in the parts view is its connected component') },
    { cls: 'sw-warn', text: bi('вершина нечётной степени', 'a vertex of odd degree') },
    { cls: 'sw-err', text: bi('счёт, которого у графа быть не может (при поломке)', 'a count no graph can have (with the break)') },
  ],
  knobs: [
    { id: 'g', label: bi('Рёбра', 'Edges'), kind: 'choice', default: '', hidden: true },
    { id: 'view', label: bi('Вид', 'View'), kind: 'choice', default: 'degrees', hidden: true },
    { id: 'moves', label: bi('Ходы', 'Moves'), kind: 'range', default: 0, hidden: true },
    { id: 'op', label: bi('Последний ход', 'Last move'), kind: 'choice', default: '', hidden: true },
  ],
  breaks: [{ id: 'one-end', label: bi('Счётчик прибавляет ребро только к одному его концу', 'The counter adds an edge to one of its ends only'), when: (p) => viewOf(p) === 'degrees' }],
  breakTitle: bi('Сломайте счёт', 'Break the count'),
  asks: [
    {
      id: 'sum-step',
      prompt: bi('Вы уже проводили и стирали рёбра и видели, как меняются степени. Вы проводите ещё одно ребро. На сколько вырастет сумма степеней?', 'You have already drawn and erased edges and seen the degrees change. You draw one more edge. By how much will the sum of degrees grow?'),
      options: [
        { id: 'two', text: bi('На 2', 'By 2') },
        { id: 'one', text: bi('На 1', 'By 1') },
        { id: 'depends', text: bi('Зависит от того, какие вершины соединить', 'It depends on which vertices are joined') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'g' && viewOf(p) === 'degrees' && Number(p.moves) >= 2 && p.op === 'add',
      resolve: (f) => (f[0].state.broken ? 'one' : 'two'),
      why: bi('Новое ребро подходит к двум вершинам, и степень каждой из них растёт на единицу, поэтому сумма растёт на 2, какие бы вершины вы ни соединили. Отсюда и лемма: сумма степеней равна 2E.', 'A new edge meets two vertices, and the degree of each grows by one, so the sum grows by 2 whichever vertices you join. That is the lemma: the sum of degrees equals 2E.'),
    },
    {
      id: 'parts-step',
      prompt: bi('Вы уже проводили рёбра и видели, как части графа сливаются. Вы проводите ещё одно ребро. На сколько при этом может уменьшиться число частей?', 'You have already drawn edges and seen parts of the graph merge. You draw one more edge. By how much can the number of parts drop?'),
      options: [
        { id: 'one', text: bi('Не больше чем на одну', 'By at most one') },
        { id: 'two', text: bi('Может и на две', 'It may drop by two') },
        { id: 'never', text: bi('Оно никогда не уменьшается', 'It never drops') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'g' && viewOf(p) === 'parts' && Number(p.moves) >= 2 && p.op === 'add',
      resolve: () => 'one',
      why: bi('Ребро соединяет две вершины. Если они в одной части, частей не меньше; если в разных, эти две части сливаются в одну, а остальные не меняются. Поэтому граф с n вершинами и меньше чем n − 1 ребром не может быть связным.', 'An edge joins two vertices. If they are in one part, the number of parts stays; if they are in different parts, those two merge into one and the rest do not change. That is why a graph with n vertices and fewer than n − 1 edges cannot be connected.'),
    },
  ],
  cards: {
    graph: { title: bi('Граф', 'The graph'), what: bi('Вершины — точки, рёбра — линии между парами вершин. Степень вершины — сколько рёбер к ней подходит.', 'Vertices are points, edges are lines between pairs of vertices. The degree of a vertex is how many edges meet it.'), who: bi('Кнопки рёбер под рисунком.', 'The edge buttons under the drawing.'), whoLabel: bi('Что управляет', 'What controls it') },
    sum: { title: bi('Сумма степеней', 'The sum of degrees'), what: bi('Каждое ребро прибавляет по единице двум вершинам, поэтому сумма степеней равна удвоенному числу рёбер.', 'Each edge adds one to two vertices, so the sum of degrees equals twice the number of edges.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
    odd: { title: bi('Нечётные вершины', 'Odd vertices'), what: bi('Вершин нечётной степени всегда чётное число: иначе сумма степеней была бы нечётной.', 'The number of vertices of odd degree is always even: otherwise the sum of degrees would be odd.'), who: bi('Отмечает модель.', 'The model marks them.'), whoLabel: bi('Кто отмечает', 'Who marks') },
    path: { title: bi('Путь', 'The path'), what: bi('Путь — последовательность вершин, в которой соседние соединены рёбрами. Его ищут слоями: сначала соседи A, потом их соседи.', 'A path is a sequence of vertices in which neighbours are joined by edges. It is found in layers: first the neighbours of A, then their neighbours.'), who: bi('Ищет модель.', 'The model searches.'), whoLabel: bi('Кто ищет', 'Who searches') },
  },
  autoplay: true,
  firstTouch: (p) => (viewOf(p) === 'parts' ? 'edge-CD' : viewOf(p) === 'matrix' ? 'edge-BD' : 'edge-DF'),
  firstTouchLabel: bi('Проведите это ребро', 'Draw this edge'),
  size: () => ({ w: W, h: H }),
  run: sandboxRun,
  draw(g, f) {
    const s = f.state;
    const pos = ring(N, 230, 215, 150);
    const comp = new Map<number, number>();
    s.parts.forEach((part, k) => part.forEach((v) => comp.set(v, k)));
    const onPath = new Set<string>();
    if (s.stage === 'path' && s.path) for (let k = 1; k < s.path.length; k++) { const a = s.path[k - 1], b = s.path[k]; onPath.add(a < b ? `${a}-${b}` : `${b}-${a}`); }
    const graph = el('graph', sandboxScene, f.focus === 'graph' ? 'dx-focus' : '');
    drawGraph(graph, pos, s.edges, {
      label: NAME,
      note: s.view === 'degrees' ? (i) => String(s.counted[i]) : undefined,
      vertex: (i) => (s.view === 'degrees' && s.stage === 'odd' && s.counted[i] % 2 ? (s.broken ? 'm10-v-err' : 'm10-v-odd') : s.view === 'parts' && s.stage !== 'graph' ? PART[comp.get(i)! % PART.length] : ''),
      edge: (i) => { const [a, b] = s.edges[i]; return onPath.has(`${a}-${b}`) ? 'm10-e-ok' : ''; },
      r: 17,
    });
    g.append(graph);
    const x = 440;
    if (s.view === 'degrees') {
      const sum = el('sum', sandboxScene, f.focus === 'sum' ? 'dx-focus' : s.stage === 'graph' ? 'pale' : '');
      sum.append(text(x, 120, t(bi('сумма степеней', 'sum of degrees')), 'dx-small dx-muted'));
      sum.append(text(x, 150, s.stage === 'graph' ? '…' : String(s.sum), s.broken ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono'));
      sum.append(text(x, 180, t(bi(`рёбер: ${s.edges.length}`, `edges: ${s.edges.length}`)), 'dx-small dx-mono'));
      g.append(sum);
      const odd = el('odd', sandboxScene, f.focus === 'odd' ? 'dx-focus' : s.stage !== 'odd' ? 'pale' : '');
      odd.append(text(x, 240, t(bi('нечётных вершин', 'odd vertices')), 'dx-small dx-muted'));
      odd.append(text(x, 270, s.stage === 'odd' ? String(s.odd.length) : '…', s.broken && s.odd.length % 2 ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono'));
      g.append(odd);
    } else if (s.view === 'parts') {
      const box = el('path', sandboxScene, f.focus === 'path' ? 'dx-focus' : '');
      box.append(text(x, 140, t(bi('компонент связности', 'connected components')), 'dx-small dx-muted'));
      box.append(text(x, 170, s.stage === 'graph' ? '…' : String(s.parts.length), 'dx-big dx-mono'));
      box.append(text(x, 230, t(bi('путь из A в F', 'path from A to F')), 'dx-small dx-muted'));
      box.append(text(x, 258, s.stage !== 'path' ? '…' : s.path ? s.path.map(NAME).join('–') : t(bi('нет', 'none')), s.stage === 'path' && !s.path ? 'dx-big dx-errt' : 'dx-big dx-mono'));
      g.append(box);
    }
  },
  below(f, p, api) {
    const s = f.state;
    const bits = String(p.g || START[s.view]);
    const toggle = (k: number) => {
      const on = bits[k] === '1';
      const next = bits.slice(0, k) + (on ? '0' : '1') + bits.slice(k + 1);
      api.change({ kind: 'param', id: 'g', value: next }, { moves: Number(p.moves ?? 0) + 1, op: on ? 'del' : 'add' });
    };
    const buttons = PAIRS.map(([a, b], k) => {
      const on = bits[k] === '1';
      const name = `${NAME(a)}–${NAME(b)}`;
      return h('button', { type: 'button', 'data-dx-key': `edge-${NAME(a)}${NAME(b)}`, 'aria-pressed': on ? 'true' : 'false', 'aria-label': t(bi(`Ребро ${name}: ${on ? 'есть' : 'нет'}`, `Edge ${name}: ${on ? 'present' : 'absent'}`)), onclick: () => toggle(k) }, name);
    });
    const parts: HTMLElement[] = [
      h('p.m10-note', {}, t(bi('Рёбра. Нажатая кнопка — ребро есть; нажмите, чтобы провести или стереть его.', 'Edges. A pressed button means the edge is there; press it to draw or erase the edge.'))),
      h('div.m10-pairs', {}, ...buttons),
    ];
    // After the learner's first edge both tables stay under the drawing: a replay must not hide what the click changed.
    const touched = Number(p.moves ?? 0) > 0;
    if (s.view === 'matrix' && (touched || s.stage === 'matrix' || s.stage === 'square')) {
      const a = adjacency(N, s.edges);
      const table = (m: number[][], label: Bi) => h('table.m10-matrix', { 'aria-label': t(label) },
        h('tr', {}, h('th', {}, ''), ...m.map((_, j) => h('th', { scope: 'col' }, NAME(j)))),
        ...m.map((row, i) => h('tr', {}, h('th', { scope: 'row' }, NAME(i)), ...row.map((x, j) => h(i === 0 && j === 2 && (touched || s.stage === 'square') && m !== a ? 'td.m10-hit' : 'td', {}, String(x))))));
      parts.push(h('div.m10-tables', {},
        h('div', {}, h('h5', {}, 'A'), table(a, bi('Матрица смежности', 'The adjacency matrix'))),
        ...(touched || s.stage === 'square' ? [h('div', {}, h('h5', {}, 'A²'), table(matMul(a, a), bi('Квадрат матрицы смежности', 'The square of the adjacency matrix')))] : [])));
    }
    return h('div.dx-below', {}, ...parts);
  },
  delta(prev, next, c) {
    if (c.kind !== 'param' || c.id !== 'g') return null;
    const a = prev[0].state, b = next[0].state;
    if (b.view === 'parts') return bi(`Частей было ${a.parts.length}, стало ${b.parts.length}.`, `There were ${a.parts.length} parts, now there are ${b.parts.length}.`);
    if (b.view === 'matrix') {
      const a2 = matMul(adjacency(N, b.edges), adjacency(N, b.edges))[0][2];
      return bi(`Рёбер стало ${b.edges.length}; в клетке (A, C) второй таблицы теперь ${a2}.`, `There are now ${b.edges.length} edges; cell (A, C) of the second table now holds ${a2}.`);
    }
    return bi(`Рёбер стало ${b.edges.length}, сумма степеней ${b.sum}.`, `There are now ${b.edges.length} edges, and the sum of degrees is ${b.sum}.`);
  },
  doneFor(_frames, p) {
    if (viewOf(p) === 'parts') return { ok: true, text: bi('Соедините все шесть вершин в одну часть самым малым числом рёбер и посчитайте, сколько рёбер понадобилось.', 'Join all six vertices into one part with the fewest edges and count how many edges it took.') };
    if (viewOf(p) === 'matrix') return { ok: true, text: bi('Сотрите ребро A–C и посмотрите, какое число встанет в клетку (A, A) второй таблицы: оно равно степени A.', 'Erase the edge A–C and see what number appears in cell (A, A) of the second table: it equals the degree of A.') };
    return null;
  },
  done: bi('Проведите рёбра так, чтобы нечётных вершин стало четыре, а потом так, чтобы их не осталось совсем. Попробуйте получить одну нечётную вершину и убедитесь, что это невозможно.', 'Draw edges so that there are four odd vertices, and then so that there are none. Try to get a single odd vertex and see that it cannot be done.'),
};
