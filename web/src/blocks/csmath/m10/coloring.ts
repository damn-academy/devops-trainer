// csmath.m10.coloring — «Расписание экзаменов» (lesson 10.5). Eight exams
// are vertices; an edge means that some student takes both exams, so they
// cannot fall on one day. Days are colours. The greedy schedule takes the
// exams in a given order and puts each on the earliest day free of its
// neighbours. The graph is a «crown»: exams 1, 3, 5, 7 in the top row, 2, 4,
// 6, 8 in the bottom row, and every top exam is linked to every bottom exam
// except the one under it. Two days suffice, the order «top row, then bottom
// row» finds them, and the order by number needs four. The switch adds a
// student who takes exams 1 and 3: a triangle appears, and three days are
// needed. The break checks only the exam placed just before.

import { bi, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { drawGraph } from './draw';
import { bipartite, chromatic, conflicts, greedyColor, type Edge } from './logic';
import '../csmath.css';
import './m10.css';

/** Vertex i is exam i + 1; even indices are the top row (exams 1, 3, 5, 7). */
export const CROWN: Edge[] = [];
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) CROWN.push([2 * a, 2 * b + 1]);
/** The extra student: exams 1 and 3. */
export const EXTRA: Edge = [0, 2];

export const ORDERS: Record<string, number[]> = {
  numbers: [0, 1, 2, 3, 4, 5, 6, 7],
  rows: [0, 2, 4, 6, 1, 3, 5, 7],
};

export interface ColState {
  edges: Edge[];
  order: number[];
  col: number[];
  /** How many exams of the order are placed. */
  shown: number;
  days: number;
  best: number;
  bad: number[];
  cycle: number[] | null;
  stage: 'graph' | 'place' | 'end';
}

export function colEdges(p: Params): Edge[] {
  return p.extra ? [...CROWN, EXTRA] : CROWN;
}

const DAY_RU = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье', 'восьмой день'];
const DAY_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'an eighth day'];
const daysRu = (k: number) => `${k} ${pluralRu(k, ['день', 'дня', 'дней'])}`;
const GEN_RU = ['', 'одного дня', 'двух дней', 'трёх дней', 'четырёх дней', 'пяти дней', 'шести дней', 'семи дней', 'восьми дней'];
const daysEn = (k: number) => `${k} ${k === 1 ? 'day' : 'days'}`;

export function colRun(p: Params, broken: Set<string>): Frame<ColState>[] {
  const edges = colEdges(p);
  const order = ORDERS[String(p.order)] ?? ORDERS.numbers;
  const full = greedyColor(8, edges, order, broken.has('prev'));
  const best = chromatic(8, edges);
  const bip = bipartite(8, edges);
  const cycle = bip.ok ? null : bip.cycle;
  const st = (stage: ColState['stage'], shown: number): ColState => {
    const col = Array(8).fill(-1);
    order.slice(0, shown).forEach((v) => { col[v] = full[v]; });
    return { edges, order, col, shown, days: new Set(col.filter((c) => c >= 0)).size, best, bad: conflicts(edges, col), cycle, stage };
  };
  const frames: Frame<ColState>[] = [{
    id: 'graph',
    caption: bi(`Восемь экзаменов, и линия соединяет два экзамена, если хотя бы один студент сдаёт оба: в один день их ставить нельзя. Расписание берёт экзамены по порядку (${order.map((v) => v + 1).join(', ')}) и ставит каждый в самый ранний свободный день.`, `Eight exams; a line joins two exams if at least one student takes both, so they cannot be on one day. The schedule takes the exams in order (${order.map((v) => v + 1).join(', ')}) and puts each on the earliest free day.`),
    focus: 'graph',
    state: st('graph', 0),
  }];
  order.forEach((v, k) => {
    const c = full[v];
    frames.push({
      id: `p${k + 1}`,
      caption: bi(`Экзамен ${v + 1} ставим на ${DAY_RU[c]}: ${c === 0 ? 'это первый день' : 'раньше этот экзамен поставить нельзя, потому что в каждый ранний день уже стоит связанный с ним экзамен'}${broken.has('prev') && k > 0 ? ' (сломанное расписание сверяется только с предыдущим экзаменом)' : ''}.`, `Exam ${v + 1} goes on ${DAY_EN[c]}: ${c === 0 ? 'it is the first day' : 'it cannot go earlier, because every earlier day already holds an exam linked to it'}${broken.has('prev') && k > 0 ? ' (the broken schedule checks only the previous exam)' : ''}.`),
      focus: 'graph',
      state: st('place', k + 1),
    });
  });
  const end = st('end', 8);
  frames.push({
    id: 'end',
    ...(end.bad.length ? { stop: { tool: t(bi('расписание', 'the schedule')), note: bi('Два связанных экзамена стоят в один день.', 'Two linked exams are on one day.') } } : {}),
    caption: end.bad.length
      ? bi(`Расписание уложилось в ${daysRu(end.days)}, но у связанных экзаменов совпали дни: такие линии красные, и у студентов этих экзаменов в один день два экзамена.`, `The schedule fits into ${daysEn(end.days)}, but linked exams fell on one day: those lines are red, and their students have two exams on one day.`)
      : end.days === best
        ? bi(`Хватило ${GEN_RU[end.days]}, и меньше нельзя: ${cycle ? `экзамены ${cycle.map((v) => v + 1).join(', ')} образуют цикл нечётной длины, а его вершины в два цвета не раскрасить` : 'это наименьшее число цветов, хроматическое число графа'}.`, `${daysEn(end.days)} were enough, and fewer is impossible: ${cycle ? `exams ${cycle.map((v) => v + 1).join(', ')} form a cycle of odd length, whose vertices cannot be coloured with two colours` : 'it is the smallest number of colours, the chromatic number of the graph'}.`)
        : bi(`Понадобилось ${daysRu(end.days)}, хотя хватило бы ${GEN_RU[best]}. Жадное расписание не ошиблось ни разу, но порядок экзаменов заставил его открывать новые дни.`, `It took ${daysEn(end.days)}, though ${best} would do. The greedy schedule never made a mistake, but the order of the exams forced it to open new days.`),
    focus: end.bad.length ? 'graph' : 'days',
    state: end,
  });
  return frames;
}

const POS: Pt[] = Array.from({ length: 8 }, (_, i) => [110 + Math.floor(i / 2) * 140, i % 2 ? 330 : 110] as Pt);
const COLORS = ['m10-c0', 'm10-c1', 'm10-c2', 'm10-c3', 'm10-c4', 'm10-c5', 'm10-c0', 'm10-c1'];
const SHORT_RU = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс', '8'];
const SHORT_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', '8'];

export const colScene: Scene<ColState> = {
  id: 'csmath.m10.coloring',
  title: bi('Расписание экзаменов', 'The exam timetable'),
  summary: bi(
    'Экзамены — вершины, линия — общий студент. Расписание по очереди ставит каждый экзамен в самый ранний день, свободный от связанных с ним экзаменов; день — это цвет вершины.',
    'Exams are vertices, a line is a shared student. The schedule puts each exam in turn on the earliest day free of the exams linked to it; a day is the colour of a vertex.',
  ),
  legend: [
    { cls: 'm10-sw-c', text: bi('цвет вершины — день экзамена; подпись рядом — тот же день словом', 'the colour of a vertex is the day of the exam; the label next to it names the day') },
    { cls: 'sw-warn', text: bi('цикл нечётной длины', 'a cycle of odd length') },
    { cls: 'sw-err', text: bi('два связанных экзамена в один день (при поломке)', 'two linked exams on one day (with the break)') },
  ],
  knobs: [
    { id: 'order', label: bi('Порядок, в котором расписание берёт экзамены', 'The order in which the schedule takes the exams'), kind: 'choice', default: 'numbers', options: [{ id: 'numbers', label: bi('по номерам: 1, 2, 3, …', 'by number: 1, 2, 3, …') }, { id: 'rows', label: bi('верхний ряд, потом нижний', 'top row, then bottom row') }] },
    { id: 'extra', label: bi('Ещё один студент сдаёт экзамены 1 и 3', 'One more student takes exams 1 and 3'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'prev', label: bi('Расписание сверяется только с экзаменом, поставленным перед этим', 'The schedule checks only the exam placed just before')}],
  breakTitle: bi('Сломайте расписание', 'Break the schedule'),
  asks: [
    {
      id: 'extra',
      prompt: bi('Вы уже видели, что в удачном порядке хватает двух дней. Теперь у экзаменов 1 и 3 появился общий студент. Сколько дней понадобится в лучшем расписании?', 'You have already seen that two days suffice in a good order. Now exams 1 and 3 share a student. How many days will the best schedule need?'),
      options: [{ id: '2', text: bi('2', '2') }, { id: '3', text: bi('3', '3') }, { id: '4', text: bi('4', '4') }],
      trigger: (c, p) => c.kind === 'param' && c.id === 'extra' && c.value === true && p.order === 'rows',
      resolve: (f) => String(f[f.length - 1].state.best),
      why: bi('Экзамен 6 связан и с 1, и с 3, а теперь 1 и 3 связаны между собой: получился треугольник 1–3–6. Три вершины, связанные попарно, требуют трёх разных дней. Трёх дней и хватает: жадное расписание в порядке «верхний ряд, потом нижний» их находит.', 'Exam 6 is linked to both 1 and 3, and now 1 and 3 are linked to each other: a triangle 1–3–6 appears. Three pairwise linked vertices need three different days. Three days also suffice: the greedy schedule in the order “top row, then bottom row” finds them.'),
    },
  ],
  cards: {
    graph: { title: bi('Граф экзаменов', 'The exam graph'), what: bi('Каждый верхний экзамен связан со всеми нижними, кроме стоящего под ним. Раскраска — это расписание: соседние вершины должны получить разные цвета.', 'Every top exam is linked to every bottom exam except the one under it. A colouring is a timetable: neighbouring vertices must get different colours.'), who: bi('Порядок экзаменов и переключатель нового студента.', 'The order of the exams and the new-student switch.'), whoLabel: bi('Что управляет', 'What controls it') },
    days: { title: bi('Число дней', 'The number of days'), what: bi('Наименьшее число цветов, которым можно правильно раскрасить граф, называют его хроматическим числом. Жадная раскраска даёт верную раскраску, но не всегда с наименьшим числом цветов.', 'The smallest number of colours that colour a graph properly is its chromatic number. A greedy colouring is always proper, but not always with the fewest colours.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  autoplay: true,
  firstTouch: 'knob-order',
  firstTouchLabel: bi('Смените порядок', 'Change the order'),
  size: () => ({ w: 640, h: 440 }),
  run: colRun,
  draw(g, f) {
    const s = f.state;
    const bad = new Set(s.bad);
    const cyc = new Set<string>();
    if (s.cycle && s.stage === 'end' && !s.bad.length) for (let k = 0; k < s.cycle.length; k++) { const a = s.cycle[k], b = s.cycle[(k + 1) % s.cycle.length]; cyc.add(a < b ? `${a}-${b}` : `${b}-${a}`); }
    const graph = el('graph', colScene, f.focus === 'graph' ? 'dx-focus' : '');
    drawGraph(graph, POS, s.edges, {
      label: (i) => String(i + 1),
      note: (i) => (s.col[i] >= 0 ? t(bi(SHORT_RU[s.col[i]], SHORT_EN[s.col[i]])) : ''),
      vertex: (i) => (s.col[i] >= 0 ? COLORS[s.col[i]] : '') + (s.stage === 'place' && s.order[s.shown - 1] === i ? ' m10-v-now' : ''),
      edge: (i) => { const [a, b] = s.edges[i]; return bad.has(i) ? 'm10-e-err' : cyc.has(a < b ? `${a}-${b}` : `${b}-${a}`) ? 'm10-e-hot' : i === s.edges.length - 1 && s.edges.length > CROWN.length ? 'm10-e-new' : 'm10-e-thin'; },
      r: 17,
    });
    g.append(graph);
    const box = el('days', colScene, f.focus === 'days' ? 'dx-focus' : '');
    box.append(text(320, 410, t(bi(`дней: ${s.days}`, `days: ${s.days}`)), s.stage === 'end' && s.days > s.best ? 'dx-big dx-mono dx-errt' : 'dx-big dx-mono', 0, 'middle'));
    g.append(box);
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    return bi(`Теперь расписанию понадобилось ${daysRu(s.days)}.`, `Now the schedule needs ${daysEn(s.days)}.`);
  },
  done: bi('Включите нового студента и проверьте оба порядка: сколько дней даёт каждый и почему меньше трёх не бывает.', 'Turn the new student on and try both orders: how many days each gives, and why fewer than three is impossible.'),
};
