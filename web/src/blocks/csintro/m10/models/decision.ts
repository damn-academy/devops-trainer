// csintro.decision — «Дерево решений» (plan, module 10, lesson 10.4). Any
// sort that only compares can be drawn as a tree: each fork is a comparison,
// each leaf one of the orders of the elements. For three elements there are
// six orders, so the tree needs six leaves, and a tree of depth 2 has at
// most four: three comparisons in the worst case cannot be avoided
// (log₂ 6 ≈ 2.58). The knob picks the hidden order of a, b and c; the steps
// walk the path from the root to a leaf. «Сломать» cuts the tree at depth 2:
// two orders now share a leaf, and for one of them the answer is wrong.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

interface Node {
  id: string;
  /** A comparison «x < y?» or a leaf with an order. */
  q?: [string, string];
  yes?: string;
  no?: string;
  leaf?: string;
  x: number;
  y: number;
}

const FULL: Node[] = [
  { id: 'r', q: ['a', 'b'], yes: 'L', no: 'R', x: 430, y: 30 },
  { id: 'L', q: ['b', 'c'], yes: 'abc', no: 'L2', x: 220, y: 100 },
  { id: 'R', q: ['a', 'c'], yes: 'bac', no: 'R2', x: 640, y: 100 },
  { id: 'abc', leaf: 'abc', x: 120, y: 175 },
  { id: 'L2', q: ['a', 'c'], yes: 'acb', no: 'cab', x: 320, y: 175 },
  { id: 'bac', leaf: 'bac', x: 540, y: 175 },
  { id: 'R2', q: ['b', 'c'], yes: 'bca', no: 'cba', x: 740, y: 175 },
  { id: 'acb', leaf: 'acb', x: 260, y: 250 },
  { id: 'cab', leaf: 'cab', x: 380, y: 250 },
  { id: 'bca', leaf: 'bca', x: 680, y: 250 },
  { id: 'cba', leaf: 'cba', x: 800, y: 250 },
];

/** The cut tree: the third comparisons are gone, and their forks became guessing leaves. */
const CUT: Node[] = FULL.filter((n) => !['acb', 'cab', 'bca', 'cba'].includes(n.id)).map((n) => (n.id === 'L2' ? { id: 'L2', leaf: 'acb', x: n.x, y: n.y } : n.id === 'R2' ? { id: 'R2', leaf: 'bca', x: n.x, y: n.y } : n));

const ORDERS = ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'];
/** Values of a, b, c for a hidden order: the order lists the elements from the smallest. */
const valuesFor = (order: string): Record<string, number> => Object.fromEntries([...order].map((ch, i) => [ch, [3, 5, 8][i]]));
const pretty = (order: string) => [...order].join(' < ');

export interface DS {
  nodes: Node[];
  path: string[];
  vals: Record<string, number>;
  order: string;
  answer: string | null;
  cut: boolean;
}

/** The depth of a tree (the most comparisons on a path). */
export function depth(nodes: Node[]): number {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const d = (id: string): number => {
    const n = by.get(id)!;
    return n.leaf ? 0 : 1 + Math.max(d(n.yes!), d(n.no!));
  };
  return d('r');
}

export const leaves = (nodes: Node[]) => nodes.filter((n) => n.leaf).length;

export function decisionRun(p: Params, broken: Set<string>): Frame<DS>[] {
  const cut = broken.has('depth2');
  const nodes = cut ? CUT : FULL;
  const order = String(p.order ?? 'cab');
  const vals = valuesFor(order);
  const by = new Map(nodes.map((n) => [n.id, n]));
  const base = { nodes, vals, order, cut };
  const frames: Frame<DS>[] = [{ id: 'start', focus: 'tree', state: { ...base, path: ['r'], answer: null },
    caption: cut
      ? bi('Дерево обрезано на глубине 2: в нём не больше двух сравнений на любом пути, а листьев только четыре. А перестановок у трёх элементов шесть.', 'The tree is cut at depth 2: it has at most two comparisons on any path, and only four leaves. Three elements, however, have six orders.')
      : fmt(bi('Сортировку трёх элементов a, b, c, которая только сравнивает их, можно нарисовать деревом: в каждой развилке стоит вопрос «x < y?», а в каждом листе записана одна из шести перестановок. Сейчас a = {a}, b = {b}, c = {c}.', 'A sort of three elements a, b, c that only compares them can be drawn as a tree: each fork asks “x < y?”, and each leaf holds one of the six orders. Now a = {a}, b = {b}, c = {c}.'), vals) }];
  let id = 'r';
  const path = ['r'];
  for (;;) {
    const node = by.get(id)!;
    if (node.leaf) {
      const right = node.leaf === order;
      frames.push({ id: 'leaf', focus: 'count', state: { ...base, path: [...path], answer: node.leaf },
        caption: right
          ? fmt(bi('Путь пришёл в лист с порядком {o}, и на это понадобилось {k} сравнения. Самый длинный путь в дереве состоит из трёх сравнений, потому что дереву глубины 2 не хватает места для шести листьев: log₂ 6 ≈ 2,58.', 'The path has reached the leaf with the order {o}, which took {k} comparisons. The longest path in the tree has three comparisons, because a tree of depth 2 has no room for six leaves: log₂ 6 ≈ 2.58.'), { o: pretty(node.leaf), k: path.length - 1 })
          : fmt(bi('Лист называет порядок {o}, а на самом деле порядок {r}. Двух сравнений не хватило, чтобы различить эти две перестановки, и сортировка выдала неверный порядок. Любой сортировке трёх элементов сравнениями в худшем случае нужно три сравнения.', 'The leaf names the order {o}, while in fact the order is {r}. Two comparisons were not enough to tell these two orders apart, and the sort gave a wrong order. Any comparison sort of three elements needs three comparisons in the worst case.'), { o: pretty(node.leaf), r: pretty(order) }),
        ...(right ? {} : { stop: { tool: 'sort', note: bi('Сортировка выдала неверный порядок.', 'The sort gave a wrong order.') } }) });
      break;
    }
    const [x, y] = node.q!;
    const yes = vals[x] < vals[y];
    id = yes ? node.yes! : node.no!;
    path.push(id);
    frames.push({ id: `q${path.length}`, focus: 'tree', state: { ...base, path: [...path], answer: null },
      caption: fmt(bi('В развилке «{x} < {y}?» сортировка сравнивает {vx} и {vy}. Ответ «{ans}», поэтому путь идёт {dir}.', 'At the fork “{x} < {y}?” the sort compares {vx} and {vy}. The answer is “{ansE}”, so the path goes {dirE}.'), { x, y, vx: vals[x], vy: vals[y], ans: yes ? 'да' : 'нет', ansE: yes ? 'yes' : 'no', dir: yes ? 'влево' : 'вправо', dirE: yes ? 'left' : 'right' }) });
  }
  return frames;
}

export const decisionScene: Scene<DS> = {
  id: 'csintro.decision',
  title: bi('Дерево решений', 'The decision tree'),
  summary: bi('Схема рисует сортировку трёх элементов сравнениями в виде дерева: каждая развилка означает сравнение двух элементов, а каждый лист — одну из шести перестановок. Путь от корня до листа показывает, какие сравнения сделала сортировка на этом входе.', 'The diagram draws a comparison sort of three elements as a tree: each fork is a comparison of two elements, and each leaf is one of the six orders. The path from the root to a leaf shows which comparisons the sort made on this input.'),
  legend: [
    { cls: 'sw-warn', text: bi('путь на этом входе', 'the path on this input') },
    { cls: 'sw-ok', text: bi('лист с верным порядком', 'a leaf with the right order') },
    { cls: 'sw-err', text: bi('лист с неверным порядком', 'a leaf with a wrong order') },
  ],
  knobs: [{ id: 'order', label: bi('Каким на самом деле окажется порядок a, b, c (от меньшего)', 'What the order of a, b, c turns out to be (from the smallest)'), kind: 'choice', default: 'cab', options: ORDERS.map((o) => ({ id: o, label: bi(pretty(o), pretty(o)) })) }],
  breaks: [{ id: 'depth2', label: bi('Обрезать дерево до двух сравнений на любом пути', 'Cut the tree down to two comparisons on any path') }],
  asks: [{
    id: 'leaves',
    prompt: bi('Сколько листьев нужно дереву, чтобы сортировать три элемента?', 'How many leaves does the tree need to sort three elements?'),
    options: [{ id: '6', text: bi('6', '6') }, { id: '3', text: bi('3', '3') }, { id: '8', text: bi('8', '8') }],
    trigger: (c) => c.kind === 'param' && c.id === 'order',
    resolve: () => '6',
    why: bi('Три элемента можно расставить 3 · 2 · 1 = 6 способами, и для каждого нужен свой лист, иначе две перестановки получат один ответ.', 'Three elements can be arranged in 3 · 2 · 1 = 6 ways, and each needs a leaf of its own; otherwise two orders would get one answer.'),
  }],
  cards: {
    tree: { title: bi('Дерево', 'The tree'), what: bi('В каждой развилке стоит вопрос «x < y?»: ответ «да» ведёт влево, а ответ «нет» вправо. Глубиной дерева называют самое большое число сравнений на одном пути.', 'Each fork asks “x < y?”: the answer “yes” leads left, “no” right. The depth of the tree is the largest number of comparisons on one path.'), who: bi('Ручка порядка выбирает путь, а поломка обрезает дерево.', 'The order knob picks the path, and the break cuts the tree.'), whoLabel: bi('Что меняет', 'What changes it') },
    count: { title: bi('Лист', 'The leaf'), what: bi('В листе записан порядок, который выдаёт сортировка. Листьев должно быть не меньше, чем перестановок, то есть n! для n элементов, и отсюда следует нижняя граница log₂(n!) сравнений.', 'A leaf holds the order the sort gives. There must be at least as many leaves as orders: n! for n elements, hence the lower bound of log₂(n!) comparisons.'), who: bi('Лист появляется, когда путь доходит до конца.', 'A leaf appears when the path reaches its end.'), whoLabel: bi('Когда появляется', 'When it appears') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 340 } : { w: 860, h: 320 }),
  run: (p, b) => decisionRun(p, b),
  draw(g, f, v) {
    const st = f.state;
    const sx = v.narrow ? 380 / 900 : 1;
    const by = new Map(st.nodes.map((n) => [n.id, n]));
    const tree = el('tree', decisionScene, '');
    for (const n of st.nodes) {
      for (const c of [n.yes, n.no]) {
        if (!c || !by.has(c)) continue;
        const m = by.get(c)!;
        const on = st.path.includes(n.id) && st.path.includes(c);
        tree.append(line([n.x * sx, n.y + 16], [m.x * sx, m.y - 4], on ? 'wire' : 'wire-thin'));
      }
    }
    for (const n of st.nodes) {
      const on = st.path.includes(n.id);
      const w = v.narrow ? (n.leaf ? 44 : 58) : 96;
      if (n.leaf) {
        const isEnd = st.answer !== null && on;
        const cls = isEnd ? (n.leaf === st.order ? 'box-ok' : 'box-err') : on ? 'box-warn' : 'box';
        tree.append(rect(n.x * sx - w / 2, n.y - 4, w, 28, cls, 4), text(n.x * sx, n.y + 14, v.narrow ? n.leaf : pretty(n.leaf), 'dx-small dx-mono', 0, 'middle'));
      } else {
        tree.append(rect(n.x * sx - w / 2, n.y - 4, w, 28, on ? 'box-warn' : 'box', 14), text(n.x * sx, n.y + 14, `${n.q![0]} < ${n.q![1]}?`, 'dx-small dx-mono', 0, 'middle'));
      }
    }
    g.append(tree);
    const line1 = t(fmt(bi('a = {a}, b = {b}, c = {c}; сравнений на пути: {k}', 'a = {a}, b = {b}, c = {c}; comparisons on the path: {k}'), { ...st.vals, k: st.path.length - 1 }));
    const line2 = t(fmt(bi('листьев в дереве: {l}, глубина {d}', 'leaves in the tree: {l}, depth {d}'), { l: leaves(st.nodes), d: depth(st.nodes) }));
    g.append(el('count', decisionScene, '', ...(v.narrow ? [text(20, 304, line1, 'dx-small'), text(20, 324, line2, 'dx-small')] : [text(20, 306, `${line1}; ${line2}`, 'dx-small')])));
  },
  delta: (_a, next, c) =>
    c.kind === 'break'
      ? c.on ? bi('Третьи сравнения убраны, и на их месте стоят листья, которые угадывают порядок.', 'The third comparisons are removed, and leaves that guess the order stand in their place.') : bi('Дерево снова полное: в нём шесть листьев, а его глубина равна трём.', 'The tree is full again: it has six leaves, and its depth is three.')
      : c.kind === 'param' ? fmt(bi('Теперь a = {a}, b = {b}, c = {c}.', 'Now a = {a}, b = {b}, c = {c}.'), next[0].state.vals) : null,
  done: bi('Пройдите путь для каждой из шести перестановок и заметьте, на каких нужно три сравнения. Затем обрежьте дерево и найдите перестановку, на которой сортировка ошибается.', 'Walk the path for each of the six orders and notice which ones need three comparisons. Then cut the tree and find the order on which the sort goes wrong.'),
};
