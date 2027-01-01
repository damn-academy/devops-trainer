// csintro.graphsearch — «Поиск на графе» (plan, module 12, lessons 12.2–12.5
// and the lab). One living model for the four searches on the tram map of
// the module or on a grid with walls. The frontier is drawn on the map as
// dashed rings, and the structure that keeps it — a queue, a stack or a
// priority queue — is drawn beside the map as cards in the order it would
// give them out. Expanded stops are filled and ticked, the stop being
// expanded has a double ring, and every stop carries its distance label;
// when a label improves, the old value stays struck through. Edges can be
// closed and their minutes changed by dragging the label (or with the
// buttons beside the edge list); on the grid, cells become walls by a click
// or by the keyboard. A* takes a heuristic: zero, a straight-line or
// Manhattan estimate that never overstates, or one tripled («сломай»: the
// path found is no longer the shortest). Under an editor the same model is a
// panel with the button «Мой алгоритм»: it runs the learner's function on
// the same graph through the layer csintro.graph and replays the order in
// which the function read the neighbours of the stops.

import { h, s } from '../../../../core/dom';
import { bi, fmt, lang, t, type Bi } from '../../../../core/i18n';
import type { Mounted, WidgetCtx, WidgetReg } from '../../../../core/types';
import { registerPanel, type PanelApi } from '../../../../engine/code/panels';
import type { GraphLog } from '../graph-layer';
import { GRID_H, GRID_W, TRAM, adjacency, edgeKey, gridGraph, search, viewAt, type Algo, type Graph, type Heur, type SearchRun, type View } from './graph-core';
import './m12.css';

export interface GraphSearchProps {
  algo?: Algo;
  /** Algorithms the menu offers (all by default). */
  offer?: Algo[];
  mode?: 'tram' | 'grid';
  /** Whether the grid mode is offered. */
  grid?: boolean;
  heur?: Heur;
  start?: string;
  goal?: string;
  /** Edges can be closed and their minutes changed. */
  edit?: boolean;
  /** Weights shown and used (false: every edge counts as one). */
  weighted?: boolean;
  /** The panel under an editor: the learner's function and what it takes after the graph. */
  fn?: string;
  call?: 'start-goal' | 'start';
}

const ALGO: Record<Algo, Bi> = {
  bfs: bi('поиск в ширину', 'breadth-first search'),
  dfs: bi('поиск в глубину', 'depth-first search'),
  dijkstra: bi('алгоритм Дейкстры', 'Dijkstra’s algorithm'),
  astar: bi('A*', 'A*'),
};
const STRUCT: Record<Algo, Bi> = {
  bfs: bi('Очередь: берут из начала', 'Queue: taken from the front'),
  dfs: bi('Стек: берут с верха', 'Stack: taken from the top'),
  dijkstra: bi('Очередь с приоритетом: берут с наименьшим расстоянием', 'Priority queue: the smallest distance is taken'),
  astar: bi('Очередь с приоритетом: берут с наименьшей суммой «пройдено + оценка»', 'Priority queue: the smallest “travelled + estimate” is taken'),
};

const T = {
  algo: bi('Алгоритм', 'Algorithm'),
  start: bi('Откуда', 'From'),
  goal: bi('Куда', 'To'),
  mode: bi('Карта', 'Map'),
  tram: bi('трамвайная сеть', 'the tram network'),
  gridMode: bi('клетчатое поле со стенами', 'a grid with walls'),
  heur: bi('Оценка оставшегося пути для A*', 'Estimate of the remaining path for A*'),
  zero: bi('ноль: A* становится алгоритмом Дейкстры', 'zero: A* becomes Dijkstra’s algorithm'),
  straight: bi('по прямой, не больше настоящего пути', 'straight line, never more than the real path'),
  manhattan: bi('манхэттенское расстояние, не больше настоящего пути', 'Manhattan distance, never more than the real path'),
  over: bi('сломанная: втрое больше, чем по прямой', 'broken: three times the straight line'),
  overGrid: bi('сломанная: втрое больше манхэттенского', 'broken: three times the Manhattan distance'),
  step: bi('Шаг', 'Step'),
  play: bi('Пуск', 'Play'),
  pause: bi('Пауза', 'Pause'),
  reset: bi('Заново', 'Reset'),
  mine: bi('Мой алгоритм', 'My algorithm'),
  mineBusy: bi('Запускаю вашу функцию на этом же графе…', 'Running your function on this same graph…'),
  mineNoFn: bi('В редакторе нет функции `{fn}`: панель запускает функцию с этим именем.', 'The editor has no function `{fn}`: the panel runs the function with this name.'),
  mineErr: bi('Ваша функция завершилась ошибкой: {e}', 'Your function ended with an error: {e}'),
  mineDone: bi('Ваша функция прочитала соседей {n} вершин; ниже они раскрываются в том же порядке. Функция вернула такой ответ: {r}.', 'Your function read the neighbours of {n} vertices; below they are expanded in the same order. The function returned: {r}.'),
  edge: bi('Перегон', 'Stretch'),
  close: bi('Закрыть перегон', 'Close the stretch'),
  open: bi('Открыть перегон', 'Open the stretch'),
  minus: bi('На минуту меньше', 'One minute less'),
  plus: bi('На минуту больше', 'One minute more'),
  counter: bi('Раскрыто вершин: {n}', 'Vertices expanded: {n}'),
  empty: bi('пусто', 'empty'),
  begin: bi('Нажмите «Шаг» или «Пуск»: поиск начнёт со стартовой вершины, которая пока одна лежит на фронте поиска.', 'Press Step or Play: the search starts from the start vertex, which lies in the frontier alone.'),
  gridHelp: bi('На поле стрелки двигают рамку, пробел ставит или убирает стену, S ставит старт, G ставит цель. Щелчок по клетке тоже ставит или убирает стену.', 'On the grid the arrows move the frame, Space puts or removes a wall, S sets the start, G sets the goal. A click on a cell also puts or removes a wall.'),
  minutes: bi('{w} мин', '{w} min'),
  legend: bi('Пунктирное кольцо отмечает вершину на фронте поиска, двойное кольцо отмечает вершину, которую раскрывают сейчас, а закрашенная вершина с галочкой уже раскрыта. Число под вершиной показывает найденное расстояние, а зачёркнутые числа показывают прежние, худшие расстояния.', 'A dashed ring marks a vertex in the frontier, a double ring marks the vertex being expanded now, and a filled vertex with a tick has already been expanded. The number under a vertex is the distance found, and struck-through numbers are earlier, worse distances.'),
};

const nameOf = (g: Graph, id: string) => {
  const n = g.nodes.find((x) => x.id === id);
  return n ? (lang() === 'ru' ? n.ru : n.en) : id;
};

function describeEv(g: Graph, run: SearchRun, k: number, algo: Algo, weighted: boolean): string {
  const e = run.events[k - 1];
  if (!e) return t(T.begin);
  const N = (v: string) => nameOf(g, v);
  const unit = (d: number) => (weighted ? t(fmt(T.minutes, { w: Math.round(d * 10) / 10 })) : String(d));
  switch (e.kind) {
    case 'start': return t(fmt(bi('Стартовая вершина {v} попала на фронт поиска с расстоянием 0.', 'The start vertex {v} went into the frontier with distance 0.'), { v: N(e.v) }));
    case 'take': return t(fmt(algo === 'bfs' || algo === 'dfs'
      ? bi('Поиск забрал с фронта вершину {v} и сейчас просмотрит её соседей.', 'Vertex {v} was taken from the frontier: its neighbours will now be looked at.')
      : bi('Поиск забрал с фронта вершину {v} с наименьшим приоритетом, и её расстояние {d} теперь окончательное.', 'Vertex {v} with the smallest priority was taken from the frontier; its distance {d} is now final.'), { v: N(e.v), d: unit(e.d) }));
    case 'push': return t(fmt(bi('Соседа {v} впервые увидели из {f} и добавили на фронт поиска с расстоянием {d}.', 'Neighbour {v} was seen for the first time from {f} and put into the frontier with distance {d}.'), { v: N(e.v), f: N(e.from), d: unit(e.d) }));
    case 'improve': return t(fmt(bi('Путь до вершины {v} через {f} оказался короче: {d} вместо {o}. Старое расстояние зачёркнуто.', 'Through {f}, {v} is closer: {d} instead of {o}. The old distance is struck through.'), { v: N(e.v), f: N(e.from), d: unit(e.d), o: unit(e.old) }));
    case 'skip': return t(fmt(bi('Вершина {v} уже раскрыта, поэтому её старую запись на фронте поиска пропустили.', 'Vertex {v} has already been expanded, so its old entry in the frontier was skipped.'), { v: N(e.v) }));
    case 'found': return t(fmt(bi('Цель найдена: путь {p} имеет длину {d}, а всего раскрыто вершин: {n}.', 'The goal is found: the path {p} has length {d}, and the number of vertices expanded is {n}.'), { p: e.path.map(N).join(' → '), d: unit(e.d), n: run.expanded.length }));
    case 'none': return t(bi('Фронт поиска опустел, а цель так и не встретилась, значит, до неё нет пути.', 'The frontier is empty, and the goal never appeared: there is no path to it.'));
  }
}

/** The graph as the learner's code receives it: neighbours, or [neighbour, minutes] pairs. */
export function graphForPython(g: Graph, closed: ReadonlySet<string>, weighted: boolean): Record<string, unknown[]> {
  const adj = adjacency(g, closed);
  return Object.fromEntries([...adj.entries()].map(([v, ns]) => [v, ns.map(([u, w]) => (weighted ? [u, w] : u))]));
}

function mountGraph(el: HTMLElement, p: GraphSearchProps, ctx: WidgetCtx | null, api: PanelApi | null): Mounted {
  const offer = p.offer ?? (['bfs', 'dfs', 'dijkstra', 'astar'] as Algo[]);
  let algo: Algo = p.algo ?? offer[0];
  let mode = p.mode ?? 'tram';
  let heur: Heur = p.heur ?? 'straight';
  const weighted = p.weighted ?? true;
  let tram: Graph = { nodes: TRAM.nodes, edges: TRAM.edges.map((e) => ({ ...e })) };
  let closed = new Set<string>();
  let walls = new Set<string>(['4,1', '4,2', '4,3', '4,4', '4,5', '8,2', '8,3', '8,4', '8,5', '8,6', '8,7']);
  let start = p.start ?? 'A', goal = p.goal ?? 'P';
  let gStart = '1,4', gGoal = '10,4';
  let cursor = '0,0';
  let selEdge = 0;
  let run: SearchRun = search(tram, algo, start, goal);
  let k = 0;
  let timer = 0;
  let mine: GraphLog | null = null;
  let mineK = 0;
  let finished = false;

  const graph = (): Graph => (mode === 'grid' ? gridGraph(walls) : weighted ? tram : { ...tram, edges: tram.edges.map((e) => ({ ...e, w: 1 })) });
  const from = () => (mode === 'grid' ? gStart : start);
  const to = () => (mode === 'grid' ? gGoal : goal);

  const status = h('p.m12-status', { role: 'status', 'aria-live': 'polite' }, t(T.begin));
  const counter = h('p.m12-count');
  const structTitle = h('h4', {});
  const structBox = h('div.m12-struct', { role: 'list' });
  const logBox = h('ol.m12-log', { 'aria-label': t(bi('Журнал поиска', 'The search log')) });
  const svg = s('svg', { class: 'm12-svg', role: 'img', tabindex: '0' }) as SVGSVGElement;
  const sel = (label: Bi, opts: [string, string][], value: string, on: (v: string) => void) => {
    const x = h('select', { onchange: (e: Event) => on((e.target as HTMLSelectElement).value) }, ...opts.map(([v, l]) => h('option', { value: v, ...(v === value ? { selected: true } : {}) }, l))) as HTMLSelectElement;
    return { wrap: h('label.m12-knob', {}, t(label), x), el: x };
  };
  const stopOpts = (): [string, string][] => TRAM.nodes.map((n) => [n.id, lang() === 'ru' ? n.ru : n.en]);
  const algoSel = sel(T.algo, offer.map((a) => [a, t(ALGO[a])]), algo, (v) => { algo = v as Algo; rebuild(); });
  const startSel = sel(T.start, stopOpts(), start, (v) => { start = v; rebuild(); });
  const goalSel = sel(T.goal, stopOpts(), goal, (v) => { goal = v; rebuild(); });
  const modeSel = sel(T.mode, [['tram', t(T.tram)], ['grid', t(T.gridMode)]], mode, (v) => { mode = v as 'tram' | 'grid'; rebuild(); });
  const heurSel = sel(T.heur, [], heur, (v) => { heur = v as Heur; rebuild(); });
  const fillHeur = () => {
    const opts: [string, string][] = [['zero', t(T.zero)], ['straight', t(mode === 'grid' ? T.manhattan : T.straight)], ['over', t(mode === 'grid' ? T.overGrid : T.over)]];
    heurSel.el.replaceChildren(...opts.map(([v, l]) => h('option', { value: v, ...(v === heur ? { selected: true } : {}) }, l)));
  };
  const btnStep = h('button.btn', { type: 'button', onclick: () => { pause(); step(); } }, t(T.step));
  const btnPlay = h('button.btn.btn-ghost', { type: 'button', onclick: () => (timer ? pause() : play()) }, t(T.play));
  const btnReset = h('button.btn.btn-ghost', { type: 'button', onclick: () => { mine = null; rebuild(); } }, t(T.reset));
  const btnMine = api && p.fn ? h('button.btn.btn-ghost', { type: 'button', onclick: () => void runMine() }, t(T.mine)) : null;
  const edgeSel = sel(T.edge, [], '0', (v) => { selEdge = Number(v); drawEdgeTools(); draw(); });
  const btnClose = h('button.btn.btn-ghost', { type: 'button', onclick: () => toggleClosed() }, t(T.close));
  const btnMinus = h('button.btn.btn-ghost', { type: 'button', 'aria-label': t(T.minus), onclick: () => bump(-1) }, '−1');
  const btnPlus = h('button.btn.btn-ghost', { type: 'button', 'aria-label': t(T.plus), onclick: () => bump(1) }, '+1');
  const edgeTools = h('div.m12-knobs', {}, edgeSel.wrap, btnClose, ...(weighted ? [btnMinus, btnPlus] : []));
  const gridHelp = h('p.m12-legend', {}, t(T.gridHelp));

  el.append(h('div.m12-w', {},
    h('div.m12-knobs', {}, algoSel.wrap, ...(p.grid ? [modeSel.wrap] : []), startSel.wrap, goalSel.wrap, heurSel.wrap),
    h('div.m12-buttons', {}, btnStep, btnPlay, btnReset, btnMine),
    p.edit ? edgeTools : null,
    gridHelp,
    h('div.m12-main', {}, h('div.m12-map', {}, svg), h('div.m12-side', {}, structTitle, structBox, counter, logBox)),
    h('p.m12-legend', {}, t(T.legend)),
    status));

  function rebuild() {
    pause();
    finished = false;
    run = search(graph(), algo, from(), to(), { closed: mode === 'grid' ? new Set() : closed, heur });
    k = 0;
    mineK = 0;
    logBox.replaceChildren();
    heurSel.wrap.hidden = algo !== 'astar';
    startSel.wrap.hidden = goalSel.wrap.hidden = mode === 'grid';
    edgeTools.hidden = mode === 'grid';
    gridHelp.hidden = mode !== 'grid';
    fillHeur();
    drawEdgeTools();
    status.textContent = t(T.begin);
    draw();
  }

  function drawEdgeTools() {
    edgeSel.el.replaceChildren(...tram.edges.map((e, i) => h('option', { value: String(i), ...(i === selEdge ? { selected: true } : {}) },
      `${nameOf(tram, e.a)} — ${nameOf(tram, e.b)}${weighted ? `, ${t(fmt(T.minutes, { w: e.w }))}` : ''}${closed.has(edgeKey(e.a, e.b)) ? ` (${t(bi('закрыт', 'closed'))})` : ''}`)));
    const e = tram.edges[selEdge];
    btnClose.textContent = t(closed.has(edgeKey(e.a, e.b)) ? T.open : T.close);
  }

  function toggleClosed() {
    const e = tram.edges[selEdge];
    const key = edgeKey(e.a, e.b);
    if (closed.has(key)) closed.delete(key); else closed.add(key);
    rebuild();
    status.textContent = t(fmt(closed.has(key) ? bi('Перегон {a} — {b} закрыт: поиск больше не может по нему проехать.', 'The stretch {a} — {b} is closed: the search can no longer travel along it.') : bi('Перегон {a} — {b} снова открыт.', 'The stretch {a} — {b} is open again.'), { a: nameOf(tram, e.a), b: nameOf(tram, e.b) }));
  }

  function bump(d: number) {
    const e = tram.edges[selEdge];
    e.w = Math.max(1, Math.min(20, e.w + d));
    rebuild();
    status.textContent = t(fmt(bi('Перегон {a} — {b} теперь занимает {w}. Поиск начался заново.', 'The stretch {a} — {b} now takes {w}. The search started again.'), { a: nameOf(tram, e.a), b: nameOf(tram, e.b), w: t(fmt(T.minutes, { w: e.w })) }));
  }

  function step() {
    if (mine) {
      if (mineK < mine.log.length) mineK++;
      status.textContent = mineK < mine.log.length ? t(fmt(bi('Ваша функция читает соседей вершины {v}.', 'Your function reads the neighbours of vertex {v}.'), { v: nameOf(graph(), mine.log[mineK - 1]) })) : t(fmt(T.mineDone, { n: new Set(mine.log).size, r: Array.isArray(mine.result) ? mine.result.map((x) => (typeof x === 'string' ? nameOf(graph(), x) : String(x))).join(' → ') : mine.result && typeof mine.result === 'object' ? Object.entries(mine.result as Record<string, unknown>).map(([k, v]) => `${nameOf(graph(), k)} ${String(v)}`).join(', ') : JSON.stringify(mine.result) }));
      if (mineK >= mine.log.length) pause();
      draw();
      return;
    }
    if (k >= run.events.length) return void pause();
    k++;
    const line = describeEv(graph(), run, k, algo, weighted && mode === 'tram');
    status.textContent = line;
    logBox.prepend(h('li', {}, line));
    while (logBox.children.length > 8) logBox.lastElementChild!.remove();
    if (k === run.events.length && !finished) {
      finished = true;
      pause();
      ctx?.record({ kind: 'x.csintro.graphsearch.done', algo, mode, heur, expanded: run.expanded.length, dist: run.dist } as never);
      ctx?.complete();
    }
    draw();
  }

  function play() {
    btnPlay.textContent = t(T.pause);
    timer = window.setInterval(step, mode === 'grid' ? 120 : 700);
  }
  function pause() {
    if (timer) window.clearInterval(timer);
    timer = 0;
    btnPlay.textContent = t(T.play);
  }

  async function runMine() {
    if (!api || !p.fn || !btnMine) return;
    pause();
    const src = api.source();
    if (!new RegExp(`def\\s+${p.fn}\\s*\\(`).test(src)) return void (status.textContent = t(fmt(T.mineNoFn, { fn: p.fn })));
    btnMine.setAttribute('disabled', '');
    status.textContent = t(T.mineBusy);
    const gp = graphForPython(graph(), mode === 'grid' ? new Set() : closed, weighted && mode === 'tram');
    const args = [JSON.stringify(gp), JSON.stringify(from()), ...(p.call === 'start' ? [] : [JSON.stringify(to())])].join(', ');
    try {
      const r = await api.runner.run({ lang: 'python', src: `${src}\n\nimport csintro_graph\ncsintro_graph.run(${p.fn}, ${args})\n`, layers: ['csintro.graph'], limits: { timeMs: 20_000 } });
      const log = (r.extra?.['csintro.graph'] ?? null) as GraphLog | null;
      if (!r.ok || !log) return void (status.textContent = t(fmt(T.mineErr, { e: r.error ? `${r.error.type}: ${r.error.message}` : '—' })));
      if (!log.ok) return void (status.textContent = t(fmt(T.mineErr, { e: log.error ?? '—' })));
      mine = log;
      mineK = 0;
      logBox.replaceChildren();
      status.textContent = t(bi('Журнал вашей функции получен. Нажимайте «Шаг» или «Пуск», чтобы увидеть, в каком порядке она раскрывала вершины.', 'The log of your function is in. Press Step or Play to see in which order it expanded the vertices.'));
      draw();
    } catch (e) {
      status.textContent = t(fmt(T.mineErr, { e: String(e) }));
    } finally {
      btnMine.removeAttribute('disabled');
    }
  }

  // ── drawing ──

  function mineView(): View {
    const log = mine!.log.slice(0, mineK);
    const done = new Set(log.slice(0, -1));
    const res = mine!.result;
    const path = mineK >= mine!.log.length && Array.isArray(res) && res.every((x) => typeof x === 'string') ? (res as string[]) : null;
    const labels = new Map<string, { d: number; old: number[] }>();
    if (mineK >= mine!.log.length && res && typeof res === 'object' && !Array.isArray(res)) for (const [v, d] of Object.entries(res as Record<string, number>)) if (typeof d === 'number') labels.set(v, { d, old: [] });
    return { frontier: [], done, current: log[log.length - 1] ?? null, labels, path, expanded: new Set(log).size };
  }

  function draw() {
    const g = graph();
    const v = mine ? mineView() : viewAt(run, algo, k);
    const narrow = el.clientWidth > 0 && el.clientWidth < 560;
    const grid = mode === 'grid';
    const W = grid ? GRID_W * 40 : 100 * 6.4, H = grid ? GRID_H * 40 : 64 * 6.4 + 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-label', t(grid ? bi('Клетчатое поле поиска', 'The search grid') : bi('Трамвайная сеть', 'The tram network')));
    const P = (id: string): [number, number] => {
      const n = g.nodes.find((x) => x.id === id)!;
      return grid ? [n.x * 40 + 20, n.y * 40 + 20] : [n.x * 6.4 + 10, n.y * 6.4 + 22];
    };
    const kids: SVGElement[] = [];
    const onPath = new Set<string>();
    if (v.path) for (let i = 1; i < v.path.length; i++) onPath.add(edgeKey(v.path[i - 1], v.path[i]));
    if (grid) {
      for (let r = 0; r < GRID_H; r++) for (let c = 0; c < GRID_W; c++) {
        const id = `${c},${r}`;
        const wall = walls.has(id);
        const cls = wall ? 'm12-wall' : id === gStart ? 'm12-cell is-start' : id === gGoal ? 'm12-cell is-goal' : v.done.has(id) ? 'm12-cell is-done' : v.current === id ? 'm12-cell is-current' : v.frontier.includes(id) ? 'm12-cell is-front' : 'm12-cell';
        const rect = s('rect', { x: String(c * 40 + 1), y: String(r * 40 + 1), width: '38', height: '38', rx: '3', class: cls, 'data-cell': id });
        rect.addEventListener('click', () => { if (id !== gStart && id !== gGoal) { if (walls.has(id)) walls.delete(id); else walls.add(id); cursor = id; rebuild(); } });
        kids.push(rect);
        const l = v.labels.get(id);
        if (l && !wall) kids.push(s('text', { x: String(c * 40 + 20), y: String(r * 40 + 25), class: 'm12-t m12-small', 'text-anchor': 'middle' }, String(l.d)));
        if (id === gStart || id === gGoal) kids.push(s('text', { x: String(c * 40 + 20), y: String(r * 40 + 14), class: 'm12-t m12-small', 'text-anchor': 'middle' }, id === gStart ? 'S' : 'G'));
      }
      if (v.path) kids.push(s('polyline', { points: v.path.map((id) => P(id).join(',')).join(' '), class: 'm12-path' }));
      const [cx, cy] = cursor.split(',').map(Number);
      kids.push(s('rect', { x: String(cx * 40 + 2), y: String(cy * 40 + 2), width: '36', height: '36', rx: '3', class: 'm12-cursor' }));
    } else {
      tram.edges.forEach((e, i) => {
        const [x1, y1] = P(e.a), [x2, y2] = P(e.b);
        const key = edgeKey(e.a, e.b);
        const shut = closed.has(key);
        const cls = shut ? 'm12-edge is-closed' : onPath.has(key) ? 'm12-edge is-path' : i === selEdge && p.edit ? 'm12-edge is-sel' : 'm12-edge';
        const line = s('line', { x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2), class: cls });
        const hit = s('line', { x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2), class: 'm12-hit' });
        if (p.edit) hit.addEventListener('click', () => { selEdge = i; drawEdgeTools(); draw(); });
        kids.push(line, hit);
        if (weighted || shut) {
          const lx = (x1 + x2) / 2, ly = (y1 + y2) / 2;
          const lab = s('g', { class: p.edit && weighted ? 'm12-w-lab is-drag' : 'm12-w-lab' },
            s('rect', { x: String(lx - 14), y: String(ly - 9), width: '28', height: '16', rx: '3' }),
            s('text', { x: String(lx), y: String(ly + 3), class: 'm12-t m12-small', 'text-anchor': 'middle' }, shut ? '✕' : String(e.w)));
          if (p.edit && weighted && !shut) dragWeight(lab, i);
          kids.push(lab);
        }
      });
      for (const n of g.nodes) {
        const [x, y] = P(n.id);
        const isDone = v.done.has(n.id), isCur = v.current === n.id, isFront = v.frontier.includes(n.id);
        const cls = isDone ? 'm12-node is-done' : isCur ? 'm12-node is-current' : isFront ? 'm12-node is-front' : 'm12-node';
        kids.push(s('circle', { cx: String(x), cy: String(y), r: '11', class: cls }));
        if (isCur) kids.push(s('circle', { cx: String(x), cy: String(y), r: '15', class: 'm12-ring' }));
        if (isFront) kids.push(s('circle', { cx: String(x), cy: String(y), r: '15', class: 'm12-ring is-dash' }));
        kids.push(s('text', { x: String(x), y: String(y + 4), class: 'm12-t m12-id', 'text-anchor': 'middle' }, isDone ? '✓' : n.id));
        const nm = narrow ? n.id : nameOf(g, n.id);
        kids.push(s('text', { x: String(x), y: String(y - 17), class: `m12-t m12-small${n.id === from() || n.id === to() ? ' m12-bold' : ''}`, 'text-anchor': 'middle' }, `${nm}${n.id === from() ? ` · ${t(bi('старт', 'start'))}` : n.id === to() ? ` · ${t(bi('цель', 'goal'))}` : ''}`));
        const l = v.labels.get(n.id);
        if (l) {
          const tx = s('text', { x: String(x), y: String(y + 28), class: 'm12-t m12-dist', 'text-anchor': 'middle' });
          for (const o of l.old) tx.append(s('tspan', { class: 'm12-old' }, `${o}`), s('tspan', {}, ' '));
          tx.append(s('tspan', {}, String(Math.round(l.d * 10) / 10)));
          kids.push(tx);
        }
      }
    }
    svg.replaceChildren(...kids);
    structTitle.textContent = mine ? t(bi('Ваша функция', 'Your function')) : t(STRUCT[algo]);
    const prio = (id: string) => v.labels.get(id)?.d;
    structBox.replaceChildren(...(v.frontier.length
      ? v.frontier.map((id, i) => h(`div.m12-card${i === 0 ? '.is-next' : ''}`, { role: 'listitem' }, grid ? id : nameOf(g, id), (algo === 'dijkstra' || algo === 'astar') && prio(id) !== undefined ? h('small', {}, ` ${Math.round(prio(id)! * 10) / 10}`) : null))
      : [h('div.m12-card.is-empty', { role: 'listitem' }, t(T.empty))]));
    counter.textContent = t(fmt(T.counter, { n: v.expanded }));
  }

  function dragWeight(lab: SVGElement, i: number) {
    let x0 = 0, w0 = 0, dragging = false;
    lab.addEventListener('pointerdown', (e: PointerEvent) => { dragging = true; x0 = e.clientX; w0 = tram.edges[i].w; selEdge = i; (lab as Element).setPointerCapture(e.pointerId); e.preventDefault(); });
    lab.addEventListener('pointermove', (e: PointerEvent) => {
      if (!dragging) return;
      const w = Math.max(1, Math.min(20, w0 + Math.round((e.clientX - x0) / 12)));
      if (w !== tram.edges[i].w) { tram.edges[i].w = w; draw(); }
    });
    lab.addEventListener('pointerup', () => { if (dragging) { dragging = false; rebuild(); status.textContent = t(fmt(bi('Перегон теперь занимает {w}. Поиск начался заново.', 'The stretch now takes {w}. The search started again.'), { w: t(fmt(T.minutes, { w: tram.edges[i].w })) })); } });
  }

  svg.addEventListener('keydown', (e: KeyboardEvent) => {
    if (mode !== 'grid') return;
    let [c, r] = cursor.split(',').map(Number);
    const k0 = e.key;
    if (k0 === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (k0 === 'ArrowRight') c = Math.min(GRID_W - 1, c + 1);
    else if (k0 === 'ArrowUp') r = Math.max(0, r - 1);
    else if (k0 === 'ArrowDown') r = Math.min(GRID_H - 1, r + 1);
    else if (k0 === ' ' || k0 === 's' || k0 === 'S' || k0 === 'g' || k0 === 'G') {
      e.preventDefault();
      if (k0 === ' ') { if (cursor !== gStart && cursor !== gGoal) { if (walls.has(cursor)) walls.delete(cursor); else walls.add(cursor); } }
      else if (!walls.has(cursor)) { if (k0.toLowerCase() === 's') gStart = cursor; else gGoal = cursor; }
      rebuild();
      return;
    } else return;
    e.preventDefault();
    cursor = `${c},${r}`;
    draw();
  });

  const onResize = () => draw();
  window.addEventListener('resize', onResize);
  rebuild();
  return {
    dispose() { pause(); window.removeEventListener('resize', onResize); el.replaceChildren(); },
    describe: () => `${counter.textContent ?? ''}. ${status.textContent ?? ''}`,
  };
}

export const graphSearchWidget: WidgetReg = {
  id: 'csintro.graphsearch',
  mount: (el, props, ctx) => mountGraph(el, (props ?? {}) as GraphSearchProps, ctx, null),
};

registerPanel({
  id: 'csintro.graph',
  title: bi('Поиск на графе', 'Graph search'),
  mount: (host, api, props) => mountGraph(host, (props ?? {}) as GraphSearchProps, null, api),
});

/** A graph search section in a lesson. */
export function graphsearch(id: string, p: GraphSearchProps, step: 'look' | 'try' | 'practice' = 'try') {
  return { id, kind: 'widget' as const, step, widget: 'csintro.graphsearch', props: p };
}
