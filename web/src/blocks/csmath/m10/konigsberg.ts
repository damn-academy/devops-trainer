// csmath.m10.konigsberg — «Мосты Кёнигсберга» (lesson 10.3). Four parts of
// land are the vertices and the seven bridges are the edges of a multigraph.
// A walk sets out and crosses one bridge per step, following Fleury's rule:
// it never takes a bridge that would cut it off from the bridges still
// left. With seven bridges every part of land has an odd number of bridges,
// so every walk gets stuck. The switch builds an eighth bridge between the
// banks: two odd parts remain, and a walk from one of them crosses every
// bridge once. The break makes the walk take the first bridge it sees.

import { bi, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { drawGraph } from './draw';
import { degrees, walk, type Edge } from './logic';
import '../csmath.css';
import './m10.css';

/** 0 the north bank, 1 the south bank, 2 the island, 3 the eastern land. */
export const LAND = [bi('север', 'north'), bi('юг', 'south'), bi('остров', 'island'), bi('восток', 'east')];
const LAND_FULL = [bi('северный берег', 'the north bank'), bi('южный берег', 'the south bank'), bi('остров', 'the island'), bi('восточная часть', 'the eastern land')];
const LETTER = ['N', 'S', 'I', 'E'];
/** The seven bridges, numbered 1–7 in this order, and the eighth between the banks. */
export const BRIDGES: Edge[] = [[2, 3], [0, 3], [1, 3], [2, 0], [2, 0], [2, 1], [2, 1]];
export const EIGHTH: Edge = [0, 1];

export interface KbState {
  edges: Edge[];
  deg: number[];
  start: number;
  /** Bridges crossed so far, in order. */
  crossed: number[];
  at: number;
  /** The walk is over: all crossed, or stuck. */
  over: boolean;
  all: boolean;
  stage: 'map' | 'walk' | 'end' | 'count';
}

export function kbEdges(p: Params): Edge[] {
  return p.bridge ? [...BRIDGES, EIGHTH] : BRIDGES;
}

const bridgesRu = (k: number) => `${k} ${pluralRu(k, ['мост', 'моста', 'мостов'])}`;
const bridgesEn = (k: number) => `${k} ${k === 1 ? 'bridge' : 'bridges'}`;

export function kbRun(p: Params, broken: Set<string>): Frame<KbState>[] {
  const edges = kbEdges(p);
  const deg = degrees(4, edges);
  const start = Math.max(0, Math.min(3, Number(p.start ?? 2)));
  const w = walk(4, edges, start, broken.has('blind'));
  const all = w.order.length === edges.length;
  const st = (stage: KbState['stage'], k: number): KbState => ({ edges, deg, start, crossed: w.order.slice(0, k), at: w.at[k], over: k === w.order.length, all, stage });
  const odd = deg.flatMap((d, i) => (d % 2 ? [i] : []));
  const frames: Frame<KbState>[] = [{
    id: 'map',
    caption: bi(
      `Каждая часть суши — вершина, каждый мост — ребро; мостов ${edges.length}. Число у вершины — сколько мостов ведёт на эту сушу. Прогулка начинается: ${LAND_FULL[start].ru}.`,
      `Each part of land is a vertex and each bridge an edge; there are ${edges.length} bridges. The number at a vertex is how many bridges lead to that land. The walk starts at ${LAND_FULL[start].en}.`,
    ),
    focus: 'map',
    state: st('map', 0),
  }];
  w.order.forEach((e, k) => {
    frames.push({
      id: `w${k + 1}`,
      caption: bi(
        `Шаг ${k + 1}: мост ${e + 1}, теперь прогулка на суше «${LAND[w.at[k + 1]].ru}». Пройдено ${bridgesRu(k + 1)} из ${edges.length}.`,
        `Step ${k + 1}: bridge ${e + 1}; the walk is now on the land “${LAND[w.at[k + 1]].en}”. ${k + 1} of ${edges.length} bridges crossed.`,
      ),
      focus: 'map',
      state: st('walk', k + 1),
    });
  });
  const left = edges.length - w.order.length;
  frames.push({
    id: 'end',
    ...(!all ? { stop: { tool: t(bi('прогулка', 'the walk')), note: bi('Мосты отсюда кончились, а непройденные остались.', 'No bridges are left from here, but some remain uncrossed.') } } : {}),
    caption: all
      ? bi(`Прогулка прошла все ${bridgesRu(edges.length)} по одному разу и закончилась на суше «${LAND[w.at[w.at.length - 1]].ru}».`, `The walk crossed all ${edges.length} bridges once each and ended on the land “${LAND[w.at[w.at.length - 1]].en}”.`)
      : bi(`Прогулка застряла на суше «${LAND[w.at[w.at.length - 1]].ru}»: все мосты отсюда уже пройдены, а непройденными остались ${bridgesRu(left)}.`, `The walk is stuck on the land “${LAND[w.at[w.at.length - 1]].en}”: every bridge from here is crossed, and ${bridgesEn(left)} remain uncrossed.`),
    focus: 'map',
    state: st('end', w.order.length),
  });
  frames.push({
    id: 'count',
    caption: odd.length > 2
      ? bi(`Суш с нечётным числом мостов ${odd.length}. Если прогулка проходит через сушу, она входит и выходит, тратя два моста, поэтому нечётной может быть только суша начала и суша конца. Таких здесь больше двух, и обойти все мосты по одному разу нельзя, с какой суши ни начни.`, `There are ${odd.length} lands with an odd number of bridges. When a walk passes through a land it enters and leaves, using two bridges, so only the land where it starts and the land where it ends can be odd. Here there are more than two, so no walk crosses every bridge once, wherever it starts.`)
      : odd.length === 2
        ? bi(`Нечётных суш теперь две: ${LAND_FULL[odd[0]].ru} и ${LAND_FULL[odd[1]].ru}. Прогулка по всем мостам существует, но начинаться и заканчиваться она должна на них.`, `There are now two odd lands: ${LAND_FULL[odd[0]].en} and ${LAND_FULL[odd[1]].en}. A walk over all the bridges exists, but it must start and end on them.`)
        : bi('Нечётных суш нет: прогулка может начаться где угодно и вернётся туда же.', 'There are no odd lands: the walk may start anywhere and returns to where it began.'),
    focus: 'count',
    state: st('count', w.order.length),
  });
  return frames;
}

const POS: Pt[] = [[300, 70], [300, 370], [200, 220], [480, 220]];

export const kbScene: Scene<KbState> = {
  id: 'csmath.m10.konigsberg',
  title: bi('Мосты Кёнигсберга', 'The bridges of Königsberg'),
  summary: bi(
    'Четыре части суши и мосты между ними, нарисованные как граф. Прогулка проходит по одному мосту за шаг и пытается пройти каждый мост ровно один раз.',
    'Four parts of land and the bridges between them, drawn as a graph. The walk crosses one bridge per step and tries to cross every bridge exactly once.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('мост уже пройден', 'a bridge already crossed') },
    { cls: 'sw-warn', text: bi('суша, где сейчас прогулка; при подсчёте — суша с нечётным числом мостов', 'the land where the walk is now; in the count, a land with an odd number of bridges') },
  ],
  knobs: [
    { id: 'bridge', label: bi('Построить восьмой мост между северным и южным берегом', 'Build an eighth bridge between the north and south banks'), kind: 'toggle', default: false },
    { id: 'start', label: bi('С какой суши начать', 'Which land to start from'), kind: 'choice', default: '2', options: [0, 1, 2, 3].map((i) => ({ id: String(i), label: LAND[i] })) },
  ],
  breaks: [{ id: 'blind', label: bi('Прогулка идёт по первому попавшемуся мосту, не проверяя, не отрежет ли он её от остальных', 'The walk takes the first bridge it sees without checking whether it cuts it off from the rest') }],
  breakTitle: bi('Сломайте правило прогулки', 'Break the walking rule'),
  asks: [
    {
      id: 'start',
      prompt: bi('Вы уже построили восьмой мост и видели прогулку по всем мостам. Теперь прогулка начнётся с той суши, которую вы выбрали. Пройдёт ли она все восемь мостов?', 'You have already built the eighth bridge and seen a walk over all the bridges. Now the walk starts from the land you chose. Will it cross all eight bridges?'),
      options: [
        { id: 'yes', text: bi('Да, пройдёт', 'Yes, it will') },
        { id: 'no', text: bi('Нет, застрянет, и часть мостов останется непройденной', 'No, it will get stuck with some bridges left') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'start' && !!p.bridge,
      resolve: (f) => (f[f.length - 1].state.all ? 'yes' : 'no'),
      why: bi('С восьмым мостом нечётных суш две: остров и восточная часть. Прогулка по всем мостам начинается на одной из них и кончается на другой. С берега, где мостов чётное число, такую прогулку не начать: в конце ей пришлось бы вернуться туда же, а для этого нечётных суш не должно быть вовсе.', 'With the eighth bridge there are two odd lands: the island and the eastern land. A walk over all the bridges starts on one of them and ends on the other. It cannot start on a bank with an even number of bridges: it would have to come back there at the end, and for that there must be no odd lands at all.'),
    },
  ],
  cards: {
    map: { title: bi('Карта как граф', 'The map as a graph'), what: bi('Эйлер заметил, что форма берегов и длина мостов не важны: важно только, какой мост какие части суши соединяет. Так карта стала графом.', 'Euler noticed that the shape of the banks and the length of the bridges do not matter: only which bridge joins which parts of land. So the map became a graph.'), who: bi('Переключатель восьмого моста и выбор начала.', 'The eighth-bridge switch and the start choice.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Подсчёт нечётных суш', 'Counting odd lands'), what: bi('Прогулка по всем мостам по одному разу есть, только когда нечётных суш ноль или две, а мосты не распались на отдельные части.', 'A walk over every bridge once exists only when there are zero or two odd lands and the bridges do not fall into separate parts.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  autoplay: true,
  firstTouch: 'knob-bridge',
  firstTouchLabel: bi('Постройте мост', 'Build the bridge'),
  size: () => ({ w: 640, h: 440 }),
  run: kbRun,
  draw(g, f) {
    const s = f.state;
    const map = el('map', kbScene, f.focus === 'map' ? 'dx-focus' : '');
    map.append(text(300, 34, t(bi('северный берег', 'north bank')), 'dx-small dx-muted', 0, 'middle'));
    map.append(text(300, 420, t(bi('южный берег', 'south bank')), 'dx-small dx-muted', 0, 'middle'));
    map.append(text(200, 262, t(bi('остров', 'island')), 'dx-small dx-muted', 0, 'middle'));
    map.append(text(480, 262, t(bi('восток', 'east')), 'dx-small dx-muted', 0, 'middle'));
    const crossed = new Set(s.crossed);
    const last = s.crossed[s.crossed.length - 1];
    drawGraph(map, POS, s.edges, {
      label: (i) => LETTER[i],
      note: (i) => String(s.deg[i]),
      vertex: (i) => (s.stage === 'count' ? (s.deg[i] % 2 ? 'm10-v-odd' : '') : i === s.at ? 'm10-v-odd' : ''),
      edge: (i) => (i === last && s.stage === 'walk' ? 'm10-e-hot' : crossed.has(i) ? 'm10-e-ok' : s.stage === 'end' && !s.all ? 'm10-e-err' : ''),
      edgeLabel: (i) => String(i + 1),
      bend: (i) => (i === 7 ? [60, 220] : undefined),
      r: 18,
    });
    g.append(map);
    const box = el('count', kbScene, f.focus === 'count' ? 'dx-focus' : s.stage !== 'count' ? 'pale' : '');
    box.append(text(560, 120, t(bi('пройдено', 'crossed')), 'dx-small dx-muted', 0, 'middle'));
    box.append(text(560, 150, `${s.crossed.length}/${s.edges.length}`, s.over && !s.all ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono', 0, 'middle'));
    const odd = s.deg.filter((d) => d % 2).length;
    box.append(text(560, 320, t(bi('нечётных суш', 'odd lands')), 'dx-small dx-muted', 0, 'middle'));
    box.append(text(560, 350, s.stage === 'count' ? String(odd) : '…', s.stage === 'count' && odd > 2 ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono', 0, 'middle'));
    g.append(box);
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1].state;
    if (c.kind !== 'param') return null;
    return s.all
      ? bi('Теперь прогулка проходит все мосты по одному разу.', 'Now the walk crosses every bridge once.')
      : bi(`Прогулка застревает: непройденными остаются ${bridgesRu(s.edges.length - s.crossed.length)}.`, `The walk gets stuck with ${bridgesEn(s.edges.length - s.crossed.length)} left.`);
  },
  done: bi('Начните прогулку с каждой из четырёх суш при семи и при восьми мостах и сверьте, где она проходит все мосты, с числами у вершин.', 'Start the walk from each of the four lands with seven and with eight bridges, and compare where it crosses every bridge with the numbers at the vertices.'),
};
