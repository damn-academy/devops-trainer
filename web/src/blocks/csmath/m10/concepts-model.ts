// csmath.m10.concepts — «Граф понятий курса» (lesson 10.8). The real
// concept graph of part 1 of this course: a vertex per concept, an edge from
// a concept to every concept built on it. Kahn's algorithm takes, layer by
// layer, the concepts whose prerequisites are all placed, and lays them out
// from left to right; at the end every edge points to the right. The knob
// narrows the graph to module 1, where the names fit on the drawing. The
// break adds an edge that closes a cycle, and the sort stops with concepts
// left over.

import { h } from '../../../core/dom';
import { bi, pluralRu, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { PART1, PART1_EDGES } from './concept-graph';
import { findCycle, kahnLayers, type Edge } from './logic';
import '../csmath.css';
import './m10.css';

type Scope = 'p1' | 'm1';

export interface CgState {
  scope: Scope;
  /** Original PART1 indices of the vertices in this scope. */
  ids: number[];
  edges: Edge[];
  layers: number[][];
  /** How many layers are placed. */
  shown: number;
  rest: number[];
  cycle: number[];
  extra: Edge | null;
  stage: 'graph' | 'layer' | 'end';
}

const scopeOf = (p: Params): Scope => (p.scope === 'm1' ? 'm1' : 'p1');
const term = (i: number): Bi => bi(PART1[i][1], PART1[i][2]);
const idOf = (s: string) => PART1.findIndex((c) => c[0] === s);

/** The graph of a scope with local indices, and the edge the break adds (it closes a cycle). */
export function cgGraph(scope: Scope, loop: boolean): { ids: number[]; edges: Edge[]; extra: Edge | null } {
  const ids = PART1.flatMap((c, i) => (scope === 'p1' || c[3] === 1 ? [i] : []));
  const at = new Map(ids.map((g, k) => [g, k]));
  const edges: Edge[] = PART1_EDGES.filter(([a, b]) => at.has(a) && at.has(b)).map(([a, b]) => [at.get(a)!, at.get(b)!]);
  // «Высказывание» would need «индукцию» (part 1) or «естественный вывод» (module 1): both are built on it.
  const from = at.get(idOf(scope === 'p1' ? 'induction' : 'natural-deduction'))!;
  const extra: Edge | null = loop ? [from, at.get(idOf('proposition'))!] : null;
  return { ids, edges: extra ? [...edges, extra] : edges, extra };
}

const conceptsRu = (k: number) => `${k} ${pluralRu(k, ['понятие', 'понятия', 'понятий'])}`;
const conceptsEn = (k: number) => `${k} ${k === 1 ? 'concept' : 'concepts'}`;

export function cgRun(p: Params, broken: Set<string>): Frame<CgState>[] {
  const scope = scopeOf(p);
  const { ids, edges, extra } = cgGraph(scope, broken.has('loop'));
  const n = ids.length;
  const { layers, rest } = kahnLayers(n, edges);
  const cycle = rest.length ? findCycle(n, edges, rest) : [];
  const st = (stage: CgState['stage'], shown: number): CgState => ({ scope, ids, edges, layers, shown, rest, cycle, extra, stage });
  const names = (vs: number[], k = 3) => ({ ru: vs.slice(0, k).map((v) => `«${PART1[ids[v]][1]}»`).join(', '), en: vs.slice(0, k).map((v) => `“${PART1[ids[v]][2]}”`).join(', ') });
  const frames: Frame<CgState>[] = [{
    id: 'graph',
    caption: bi(
      `Граф понятий ${scope === 'p1' ? 'первой части курса' : 'модуля 1'}: ${conceptsRu(n)}, рёбер ${edges.length}. Ребро идёт от понятия к понятию, которое на нём строится. Нужно выстроить понятия в ряд так, чтобы каждое стояло после всех своих предпосылок.`,
      `The concept graph of ${scope === 'p1' ? 'part 1 of the course' : 'module 1'}: ${conceptsEn(n)}, ${edges.length} edges. An edge goes from a concept to a concept built on it. The concepts must be lined up so that each comes after all its prerequisites.`,
    ),
    focus: 'graph',
    state: st('graph', 0),
  }];
  layers.forEach((layer, k) => {
    const nm = names(layer);
    frames.push({
      id: `l${k + 1}`,
      caption: bi(
        `Слой ${k + 1}: ${conceptsRu(layer.length)}, в которые не входит ни одно ребро от ещё не поставленных понятий, например ${nm.ru}. Их ставим в ряд и стираем их рёбра.`,
        `Layer ${k + 1}: ${conceptsEn(layer.length)} with no edge coming in from a concept not yet placed, for instance ${nm.en}. They go into the line, and their edges are erased.`,
      ),
      focus: 'graph',
      state: st('layer', k + 1),
    });
  });
  const cyc = { ru: cycle.map((v) => PART1[ids[v]][1]).join(' → '), en: cycle.map((v) => PART1[ids[v]][2]).join(' → ') };
  frames.push({
    id: 'end',
    ...(rest.length ? { stop: { tool: t(bi('сортировка', 'the sort')), note: bi('Очередь пуста, а ряд не заполнен: в графе цикл.', 'The queue is empty but the line is not full: the graph has a cycle.') } } : {}),
    caption: rest.length
      ? bi(`Сортировка остановилась: у каждого из оставшихся понятий (их ${rest.length}) есть входящее ребро от другого оставшегося, и поставить первым нечего. Причина — цикл: ${cyc.ru} → ${PART1[ids[cycle[0]]][1]}.`, `The sort has stopped: each of the ${rest.length} remaining concepts has an incoming edge from another remaining one, and nothing can go first. The reason is a cycle: ${cyc.en} → ${PART1[ids[cycle[0]]][2]}.`)
      : bi(`Все ${conceptsRu(n)} стоят в ряд, и каждое ребро ведёт слева направо. Порядок, в котором курс вводит понятия, — тоже топологический порядок этого графа, один из многих.`, `All ${conceptsEn(n)} are lined up, and every edge points from left to right. The order in which the course introduces the concepts is also a topological order of this graph, one of many.`),
    focus: rest.length ? 'graph' : 'line',
    state: st('end', layers.length),
  });
  return frames;
}

const W = 640, H = 440;
const MOD = ['m10-c0', 'm10-c1', 'm10-c2', 'm10-c3', 'm10-c4'];

/** Where each vertex is drawn: by layer once placed, by module before that; the leftover of a cycle on the right. */
function layout(s: CgState): Pt[] {
  const n = s.ids.length;
  const pos: Pt[] = Array(n);
  const cols = s.scope === 'm1' ? 3 : Math.max(s.layers.length + (s.rest.length ? 1 : 0), 5);
  const cw = (W - 40) / cols;
  const placed = new Map<number, number>();
  s.layers.slice(0, s.shown).forEach((l, k) => l.forEach((v) => placed.set(v, k)));
  const byCol = new Map<number, number[]>();
  for (let v = 0; v < n; v++) {
    const c = placed.has(v) ? placed.get(v)! : s.stage === 'end' ? cols - 1 : s.scope === 'm1' ? v % 3 : PART1[s.ids[v]][3];
    (byCol.get(c) ?? byCol.set(c, []).get(c)!).push(v);
  }
  for (const [c, vs] of byCol) {
    const gap = Math.min(s.scope === 'm1' ? 52 : 36, (H - 60) / Math.max(vs.length, 1));
    vs.forEach((v, k) => { pos[v] = [Math.round(20 + cw * (c + 0.5)), Math.round(40 + gap * (k + 0.5))]; });
  }
  return pos;
}

export const cgScene: Scene<CgState> = {
  id: 'csmath.m10.concepts',
  title: bi('Граф понятий курса', 'The concept graph of the course'),
  summary: bi(
    'Настоящий граф понятий этого курса: точка — понятие, ребро — «на этом понятии строится то». Сортировка снимает понятия слоями и выстраивает их слева направо.',
    'The real concept graph of this course: a dot is a concept, an edge means “this concept is built on that one”. The sort takes the concepts off in layers and lines them up from left to right.',
  ),
  legend: [
    { cls: 'm10-sw-c', text: bi('цвет точки — модуль, где понятие вводится (0–4)', 'the colour of a dot is the module that introduces the concept (0–4)') },
    { cls: 'sw-warn', text: bi('рёбра, которые входят в только что поставленный слой', 'the edges entering the layer just placed') },
    { cls: 'sw-err', text: bi('цикл и понятия, которые не получили места (при поломке)', 'the cycle and the concepts left without a place (with the break)') },
  ],
  knobs: [{ id: 'scope', label: bi('Какую часть графа сортировать', 'Which part of the graph to sort'), kind: 'choice', default: 'p1', options: [{ id: 'p1', label: bi('часть 1 целиком', 'all of part 1') }, { id: 'm1', label: bi('только модуль 1: логика', 'module 1 only: logic') }] }],
  breaks: [{ id: 'loop', label: bi('Добавить ребро, по которому «высказывание» требует понятия, построенного на нём самом', 'Add an edge by which “proposition” needs a concept built on it') }],
  breakTitle: bi('Сломайте граф', 'Break the graph'),
  asks: [
    {
      id: 'loop',
      prompt: bi('Вы уже видели, как сортировка снимает понятия слоями. Теперь в граф добавлено ребро, которое замыкает цикл. Что сделает сортировка?', 'You have already seen the sort take concepts off in layers. Now an edge that closes a cycle is added to the graph. What will the sort do?'),
      options: [
        { id: 'stop', text: bi('Остановится, и часть понятий так и не получит места', 'It will stop, and some concepts never get a place') },
        { id: 'one', text: bi('Выстроит все понятия, нарушив одно ребро', 'It will line up all concepts, breaking one edge') },
        { id: 'loop', text: bi('Будет работать бесконечно', 'It will run forever') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'loop' && c.on,
      resolve: (f) => (f[f.length - 1].state.rest.length ? 'stop' : 'one'),
      why: bi('Понятие получает место, когда все рёбра, входящие в него, стёрты. У понятий цикла всегда остаётся входящее ребро от соседа по циклу, поэтому ни одно из них не освободится первым, а за ними застрянут и все понятия, построенные на них. Сортировка заканчивается за конечное число шагов: просто очередь пустеет раньше, чем ряд заполнен.', 'A concept gets a place when every edge entering it is erased. The concepts of a cycle always keep an incoming edge from their neighbour on the cycle, so none of them is freed first, and every concept built on them is stuck too. The sort ends in finitely many steps: the queue just runs empty before the line is full.'),
    },
  ],
  cards: {
    graph: { title: bi('Граф понятий', 'The concept graph'), what: bi('Рёбра взяты из уроков: если урок вводит понятие X и пользуется понятием Y, из Y в X идёт ребро.', 'The edges come from the lessons: if a lesson introduces concept X and uses concept Y, an edge goes from Y to X.'), who: bi('Выбор части графа.', 'The choice of the part of the graph.'), whoLabel: bi('Что управляет', 'What controls it') },
    line: { title: bi('Ряд понятий', 'The line of concepts'), what: bi('Топологический порядок: каждое понятие стоит после всех своих предпосылок. Он существует тогда и только тогда, когда в графе нет ориентированных циклов.', 'A topological order: each concept comes after all its prerequisites. It exists if and only if the graph has no directed cycles.'), who: bi('Строит алгоритм Кана.', 'Kahn’s algorithm builds it.'), whoLabel: bi('Кто строит', 'Who builds it') },
  },
  autoplay: true,
  firstTouch: 'knob-scope',
  firstTouchLabel: bi('Покажите только модуль 1', 'Show module 1 only'),
  size: () => ({ w: W, h: H }),
  run: cgRun,
  draw(g, f) {
    const s = f.state;
    const pos = layout(s);
    const placed = new Set(s.layers.slice(0, s.shown).flat());
    const fresh = new Set(s.stage === 'layer' ? s.layers[s.shown - 1] : []);
    const cyc = new Set<string>();
    s.cycle.forEach((v, k) => cyc.add(`${v}-${s.cycle[(k + 1) % s.cycle.length]}`));
    const left = s.stage === 'end' && s.rest.length > 0;
    const graph = el('graph', cgScene, f.focus === 'graph' ? 'dx-focus' : '');
    s.edges.forEach(([a, b]) => {
      const cls = left && cyc.has(`${a}-${b}`) ? 'm10-arc m10-e-err' : fresh.has(b) ? 'm10-arc m10-e-hot' : placed.has(a) && placed.has(b) ? 'm10-arc m10-arc-done' : 'm10-arc';
      graph.append(line(pos[a], pos[b], cls));
    });
    s.ids.forEach((gi, v) => {
      const r = s.scope === 'm1' ? 8 : 6;
      const bad = left && s.rest.includes(v);
      graph.append(rect(pos[v][0] - r, pos[v][1] - r, 2 * r, 2 * r, `m10-v ${MOD[PART1[gi][3]]}${bad ? ' m10-v-err' : ''}${placed.has(v) || s.stage !== 'graph' ? '' : ' m10-v-wait'}`, r));
      if (s.scope === 'm1') graph.append(text(pos[v][0] + 12, pos[v][1] + 4, t(term(gi)), 'dx-small', 22, 'start', 12));
    });
    g.append(graph);
    const box = el('line', cgScene, f.focus === 'line' ? 'dx-focus' : '');
    box.append(text(20, 22, t(bi(`в ряду: ${placed.size} из ${s.ids.length}`, `in line: ${placed.size} of ${s.ids.length}`)), left ? 'dx-small dx-mono dx-errt' : 'dx-small dx-mono'));
    g.append(box);
  },
  below(f) {
    const s = f.state;
    if (s.stage !== 'layer' || s.scope === 'm1') return null;
    const layer = s.layers[s.shown - 1];
    return h('div.dx-below', {}, h('p.m10-note', {}, t(bi(`Слой ${s.shown}: ${layer.map((v) => PART1[s.ids[v]][1]).join(', ')}.`, `Layer ${s.shown}: ${layer.map((v) => PART1[s.ids[v]][2]).join(', ')}.`))));
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    return bi(`Слоёв ${s.layers.length}, в ряд встали ${s.layers.flat().length} из ${s.ids.length}.`, `${s.layers.length} layers; ${s.layers.flat().length} of ${s.ids.length} concepts are in line.`);
  },
  done: bi('Найдите на рисунке модуля 1 понятие, которое можно было бы ввести раньше, чем его вводит курс, и проверьте по рёбрам, что порядок от этого не сломается.', 'Find a concept in the module 1 drawing that could be introduced earlier than the course does, and check against the edges that the order would not break.'),
};
