// csmath.m10.kruskal — «Прокладка кабеля» (lesson 10.4). Six villages and
// nine roads with the price of laying cable along each. Kruskal's algorithm
// takes the cheapest road first and every next road in order of price,
// refusing a road whose villages are already joined, because it would close
// a cycle; the model shows that cycle. At the end the total is compared with
// the cheapest of all spanning trees, found by trying them all. The knob
// changes the price of the road B–D; the break takes the cheapest roads
// without checking for cycles, and one village stays without cable.

import { bi, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { drawGraph, NAME } from './draw';
import { bruteMst, components, Dsu, kruskal, type Edge, type KruskalStep } from './logic';
import '../csmath.css';
import './m10.css';

export const ROADS: Edge[] = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]];
export const PRICE = [4, 2, 5, 7, 3, 3, 1, 8, 4];
/** The index of the road B–D, whose price the knob sets. */
export const BD = 3;

export interface KrState {
  w: number[];
  steps: KruskalStep[];
  /** How many steps are shown. */
  shown: number;
  taken: number[];
  total: number;
  best: number;
  blind: boolean;
  parts: number;
  stage: 'map' | 'step' | 'total';
}

export function krPrices(p: Params): number[] {
  const w = [...PRICE];
  w[BD] = Math.max(1, Math.min(9, Math.round(Number(p.bd ?? PRICE[BD]))));
  return w;
}

const villagesRu = (k: number) => `${k} ${pluralRu(k, ['деревня', 'деревни', 'деревень'])}`;

export function krRun(p: Params, broken: Set<string>): Frame<KrState>[] {
  const w = krPrices(p);
  const blind = broken.has('nocycle');
  const r = kruskal(6, ROADS, w, !blind);
  const best = bruteMst(6, ROADS, w);
  const name = (i: number) => `${NAME(ROADS[i][0])}–${NAME(ROADS[i][1])}`;
  const st = (stage: KrState['stage'], shown: number): KrState => {
    const taken = r.steps.slice(0, shown).filter((s) => s.taken).map((s) => s.edge);
    return { w, steps: r.steps, shown, taken, total: taken.reduce((a, i) => a + w[i], 0), best, blind, parts: components(6, taken.map((i) => ROADS[i])).length, stage };
  };
  const frames: Frame<KrState>[] = [{
    id: 'map',
    caption: bi('Шесть деревень нужно соединить кабелем, и класть его можно только вдоль дорог. Число на дороге — цена кабеля на ней. Нужна самая дешёвая сеть, в которой из любой деревни можно дойти до любой.', 'Six villages must be joined by cable, and it can only be laid along roads. The number on a road is the price of cable along it. The cheapest network in which every village reaches every other is needed.'),
    focus: 'map',
    state: st('map', 0),
  }];
  const dsu = new Dsu(6);
  r.steps.forEach((s, k) => {
    const closes = s.taken && !dsu.union(ROADS[s.edge][0], ROADS[s.edge][1]);
    frames.push({
      id: `s${k + 1}`,
      caption: closes
        ? bi(`Следующая дорога — ${name(s.edge)} за ${w[s.edge]}. Её деревни уже соединены, но сломанный алгоритм циклы не проверяет и берёт дорогу.`, `The next road is ${name(s.edge)} at ${w[s.edge]}. Its villages are already joined, but the broken algorithm does not check for cycles and takes the road.`)
        : s.taken
        ? bi(`Самая дешёвая из оставшихся дорог — ${name(s.edge)} за ${w[s.edge]}. Её деревни ещё не соединены кабелем, поэтому дорогу берём.`, `The cheapest remaining road is ${name(s.edge)} at ${w[s.edge]}. Its villages are not yet joined by cable, so the road is taken.`)
        : bi(`Следующая дорога — ${name(s.edge)} за ${w[s.edge]}, но её деревни уже соединены через ${s.cycle!.map(NAME).join('–')}. Кабель по ней замкнул бы цикл и ничего не добавил, поэтому дорогу пропускаем.`, `The next road is ${name(s.edge)} at ${w[s.edge]}, but its villages are already joined through ${s.cycle!.map(NAME).join('–')}. Cable along it would close a cycle and add nothing, so the road is skipped.`),
      focus: 'map',
      state: st('step', k + 1),
    });
  });
  const end = st('total', r.steps.length);
  frames.push({
    id: 'total',
    ...(blind && end.parts > 1 ? { stop: { tool: t(bi('кабельная сеть', 'the cable network')), note: bi('Одна деревня осталась без кабеля.', 'One village is left without cable.') } } : {}),
    caption: blind && end.parts > 1
      ? bi(`Взяты пять самых дешёвых дорог, но среди них есть цикл, и кабель распался на ${end.parts} ${pluralRu(end.parts, ['часть', 'части', 'частей'])}: одна из деревень осталась без связи. Без проверки циклов жадный выбор тратит ребро впустую.`, `The five cheapest roads are taken, but they contain a cycle, and the cable falls into ${end.parts} parts: one village is left unconnected. Without the cycle check the greedy choice wastes an edge.`)
      : bi(`Взято ${r.taken.length} ${pluralRu(r.taken.length, ['дорога', 'дороги', 'дорог'])}, на одну меньше, чем деревень, и все ${villagesRu(6)} соединены. Сумма ${end.total}; перебор всех остовных деревьев даёт минимум ${best}, и он совпал.`, `${r.taken.length} roads are taken, one fewer than the villages, and all six villages are joined. The total is ${end.total}; trying every spanning tree gives the minimum ${best}, and it matches.`),
    focus: 'total',
    state: end,
  });
  return frames;
}

const POS: Pt[] = [[90, 110], [90, 330], [250, 220], [400, 330], [400, 110], [550, 220]];

export const krScene: Scene<KrState> = {
  id: 'csmath.m10.kruskal',
  title: bi('Прокладка кабеля', 'Laying cable'),
  summary: bi(
    'Шесть деревень и дороги с ценой кабеля. Алгоритм Краскала берёт дороги от дешёвых к дорогим и пропускает те, что замкнули бы цикл.',
    'Six villages and roads with the price of cable. Kruskal’s algorithm takes roads from cheap to dear and skips those that would close a cycle.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('дорога, по которой уже идёт кабель', 'a road the cable already runs along') },
    { cls: 'sw-warn', text: bi('пропущенная дорога и цикл, который она замкнула бы', 'a skipped road and the cycle it would close') },
    { cls: 'sw-err', text: bi('деревня без кабеля (при поломке)', 'a village without cable (with the break)') },
  ],
  knobs: [{ id: 'bd', label: bi('Цена кабеля по дороге B–D', 'The price of cable along road B–D'), kind: 'range', default: PRICE[BD], min: 1, max: 9, step: 1 }],
  breaks: [{ id: 'nocycle', label: bi('Брать самые дешёвые дороги, не проверяя циклы', 'Take the cheapest roads without checking for cycles') }],
  breakTitle: bi('Сломайте алгоритм', 'Break the algorithm'),
  asks: [
    {
      id: 'bd',
      prompt: bi('Вы уже меняли цену дороги B–D и видели, как меняется сеть. Вы меняете цену ещё раз. Войдёт ли дорога B–D в сеть при новой цене?', 'You have already changed the price of road B–D and seen the network change. You change the price once more. Will road B–D be in the network at the new price?'),
      options: [
        { id: 'yes', text: bi('Да, войдёт', 'Yes, it will') },
        { id: 'no', text: bi('Нет, не войдёт', 'No, it will not') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'bd' && Number(p.bd) !== PRICE[BD],
      resolve: (f) => (f[f.length - 1].state.taken.includes(BD) ? 'yes' : 'no'),
      why: bi('Деревню B соединяют с остальными дороги A–B за 4, B–C за 5 и B–D. Дорога B–D входит в сеть, если она дешевле 4: тогда алгоритм дойдёт до неё раньше, чем до A–B. При цене 4 и дороже деревня B уже будет подключена, и B–D замкнёт цикл.', 'Village B is joined to the rest by roads A–B at 4, B–C at 5 and B–D. Road B–D enters the network if it is cheaper than 4: then the algorithm reaches it before A–B. At 4 or more village B is already connected, and B–D would close a cycle.'),
    },
  ],
  cards: {
    map: { title: bi('Дороги и цены', 'Roads and prices'), what: bi('Остовное дерево соединяет все деревни без циклов; у него на одно ребро меньше, чем вершин. Нужно самое дешёвое из них.', 'A spanning tree joins all villages without cycles; it has one edge fewer than vertices. The cheapest of them is needed.'), who: bi('Ручка цены дороги B–D.', 'The knob for the price of road B–D.'), whoLabel: bi('Что управляет', 'What controls it') },
    total: { title: bi('Сумма и минимум', 'Total and minimum'), what: bi('Модель перебирает все наборы из пяти дорог без циклов и сравнивает самую дешёвую сеть с той, что построил алгоритм.', 'The model tries every set of five roads without cycles and compares the cheapest network with the one the algorithm built.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  autoplay: true,
  firstTouch: 'knob-bd',
  firstTouchLabel: bi('Сделайте дорогу B–D дешевле', 'Make road B–D cheaper'),
  size: () => ({ w: 640, h: 440 }),
  run: krRun,
  draw(g, f) {
    const s = f.state;
    const cur = s.stage === 'step' ? s.steps[s.shown - 1] : undefined;
    const cyc = new Set<string>();
    if (cur?.cycle) for (let k = 1; k < cur.cycle.length; k++) { const a = cur.cycle[k - 1], b = cur.cycle[k]; cyc.add(a < b ? `${a}-${b}` : `${b}-${a}`); }
    const taken = new Set(s.taken);
    const lonely = s.stage === 'total' && s.parts > 1 ? components(6, s.taken.map((i) => ROADS[i])).filter((c) => c.length === 1).flat() : [];
    const map = el('map', krScene, f.focus === 'map' ? 'dx-focus' : '');
    drawGraph(map, POS, ROADS, {
      label: NAME,
      edge: (i) => { const [a, b] = ROADS[i]; return cur && !cur.taken && i === cur.edge ? 'm10-e-skip' : cyc.has(`${a}-${b}`) ? 'm10-e-hot' : taken.has(i) ? 'm10-e-ok' : 'm10-e-dim'; },
      vertex: (i) => (lonely.includes(i) ? 'm10-v-err' : ''),
      edgeLabel: (i) => String(s.w[i]),
      r: 17,
    });
    g.append(map);
    const box = el('total', krScene, f.focus === 'total' ? 'dx-focus' : '');
    box.append(text(320, 30, t(bi(`сумма: ${s.total}`, `total: ${s.total}`)), 'dx-big dx-mono', 0, 'middle'));
    if (s.stage === 'total') box.append(text(320, 420, t(bi(`минимум по перебору: ${s.best}`, `minimum by trying all: ${s.best}`)), s.blind && s.parts > 1 ? 'dx-small dx-errt' : 'dx-small dx-mono', 0, 'middle'));
    g.append(box);
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    return bi(`Сеть стоит ${s.total}, и дорога B–D ${s.taken.includes(BD) ? 'в неё входит' : 'в неё не входит'}.`, `The network costs ${s.total}, and road B–D is ${s.taken.includes(BD) ? 'in it' : 'not in it'}.`);
  },
  done: bi('Найдите самую высокую цену дороги B–D, при которой она ещё входит в сеть, и объясните ответ через деревню B.', 'Find the highest price of road B–D at which it still enters the network, and explain the answer through village B.'),
};
