// csintro.bst — «Дерево поиска» (plan, module 11, lesson 11.4). Keys arrive
// one by one and each walks down from the root: smaller goes left, larger
// goes right, until it finds an empty place. The path of comparisons is lit,
// and the counter shows the height. A lookup then walks the same way. The
// «сломай» feeds the same keys in ascending order: every key goes right, the
// tree turns into a chain as tall as the number of keys, and the lookup
// compares with every key on the way, as a walk along a list would. The last
// frame walks the tree in order (left subtree, node, right subtree) and
// collects the keys sorted.

import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

interface Node { key: number; left: number | null; right: number | null }

export interface BstState {
  nodes: Node[];
  /** Keys compared on the current walk, in order. */
  path: number[];
  fresh: number | null;
  found: number | null;
  height: number;
  /** Keys collected by the in-order walk so far. */
  order: number[];
  compares: number;
  /** The keys in the order they arrive. */
  keys: number[];
}

export const BST_KEYS = [50, 30, 70, 20, 40, 60, 80, 35, 65];
const LOOK = 65;

/** Height (nodes on the longest root-to-leaf path) of the tree built from keys (also used by the test). */
export function bstHeight(keys: number[]): number {
  const nodes: Node[] = [];
  let h = 0;
  for (const k of keys) {
    if (!nodes.length) { nodes.push({ key: k, left: null, right: null }); h = 1; continue; }
    let i = 0, d = 1;
    for (;;) {
      const n = nodes[i];
      if (k === n.key) break;
      const side = k < n.key ? 'left' : 'right';
      d++;
      if (n[side] === null) { n[side] = nodes.length; nodes.push({ key: k, left: null, right: null }); h = Math.max(h, d); break; }
      i = n[side]!;
    }
  }
  return h;
}

const snap = (s: BstState): BstState => ({ ...s, nodes: s.nodes.map((n) => ({ ...n })), path: [...s.path], order: [...s.order], keys: [...s.keys] });

export function bstRun(_p: Params, broken: Set<string>): Frame<BstState>[] {
  const sorted = broken.has('sorted');
  const keys = sorted ? [...BST_KEYS].sort((a, b) => a - b) : BST_KEYS;
  const s: BstState = { nodes: [], path: [], fresh: null, found: null, height: 0, order: [], compares: 0, keys };
  const frames: Frame<BstState>[] = [];
  frames.push({ id: 'start', focus: 'queue', state: snap(s),
    caption: sorted
      ? bi('Поломка включена: те же девять ключей приходят по возрастанию, как артикулы, которые склад выдаёт подряд. Дерево пока пустое.', 'With the break on, the same nine keys arrive in ascending order, like article codes the warehouse issues in sequence. The tree is empty for now.')
      : bi('Девять ключей будут приходить по одному слева направо. Дерево пока пустое: первый ключ станет корнем.', 'Nine keys will arrive one by one from left to right. The tree is empty for now: the first key will become the root.') });
  keys.forEach((k, idx) => {
    s.path = [];
    s.found = null;
    if (!s.nodes.length) {
      s.nodes.push({ key: k, left: null, right: null });
      s.fresh = 0;
      s.height = 1;
      frames.push({ id: `ins-${idx}`, focus: 'tree', state: snap(s), caption: fmt(bi('Ключ {k} стал корнем: сравнивать его не с чем.', 'Key {k} became the root: there is nothing to compare it with.'), { k }) });
      return;
    }
    let i = 0, d = 1;
    const turns: string[] = [];
    for (;;) {
      const n = s.nodes[i];
      s.path.push(n.key);
      const side = k < n.key ? 'left' : 'right';
      turns.push(k < n.key ? `${k} < ${n.key}` : `${k} > ${n.key}`);
      d++;
      if (n[side] === null) { n[side] = s.nodes.length; s.nodes.push({ key: k, left: null, right: null }); break; }
      i = n[side]!;
    }
    s.fresh = s.nodes.length - 1;
    s.height = Math.max(s.height, d);
    s.compares = s.path.length;
    frames.push({ id: `ins-${idx}`, focus: 'tree', state: snap(s),
      caption: fmt(bi('Ключ {k} спустился от корня: {turns}. После {c} {cr} на свободном месте появился новый узел, и высота дерева теперь равна {h}.', 'Key {k} went down from the root: {turns}. After {c} {ce} a new node appeared in the free place, and the height of the tree is now {h}.'), { k, turns: turns.join(', '), c: s.path.length, cr: pluralRu(s.path.length, ['сравнения', 'сравнений', 'сравнений']), ce: s.path.length === 1 ? 'comparison' : 'comparisons', h: s.height }) });
  });
  s.fresh = null;
  s.path = [];
  let i: number | null = 0;
  while (i !== null) {
    const n: Node = s.nodes[i];
    s.path.push(n.key);
    if (n.key === LOOK) break;
    i = LOOK < n.key ? n.left : n.right;
  }
  s.found = LOOK;
  s.compares = s.path.length;
  frames.push({ id: 'lookup', focus: 'count', state: snap(s),
    caption: sorted
      ? fmt(bi('Поиск ключа {k} идёт по той же цепочке и сравнивает с {c} ключами. Дерево из ключей по возрастанию вытянулось в цепочку высотой {h}, и поиск в нём не быстрее прохода по списку. Сбалансированные деревья перестраивают себя при вставке, чтобы такого не случалось.', 'The lookup of key {k} goes along the same chain and compares with {c} keys. A tree built from ascending keys has stretched into a chain of height {h}, and a lookup in it is no faster than a walk along a list. Balanced trees rearrange themselves on insertion so that this does not happen.'), { k: LOOK, c: s.path.length, h: s.height })
      : fmt(bi('Поиск ключа {k} идёт тем же путём, что и вставка, и сравнивает только с {c} ключами из девяти: на каждом узле половина дерева отбрасывается. Число сравнений не больше высоты дерева, а она здесь {h}.', 'The lookup of key {k} takes the same path as an insertion and compares with only {c} of the nine keys: at every node half of the tree is discarded. The number of comparisons is at most the height of the tree, which is {h} here.'), { k: LOOK, c: s.path.length, h: s.height }) });
  s.path = [];
  s.found = null;
  const walk = (j: number | null) => {
    if (j === null) return;
    walk(s.nodes[j].left);
    s.order.push(s.nodes[j].key);
    walk(s.nodes[j].right);
  };
  walk(0);
  frames.push({ id: 'inorder', focus: 'order', state: snap(s),
    caption: bi('Обход по порядку выписывает сначала всё левое поддерево, потом сам узел, потом правое поддерево. Каждый ключ левее узла меньше его, поэтому ключи выходят отсортированными.', 'An in-order walk writes out first the whole left subtree, then the node itself, then the right subtree. Every key to the left of a node is smaller than it, so the keys come out sorted.') });
  return frames;
}

/** In-order index (x) and depth (y) of every node. */
function layout(nodes: Node[]): { x: number; d: number }[] {
  const pos: { x: number; d: number }[] = nodes.map(() => ({ x: 0, d: 0 }));
  let c = 0;
  const go = (j: number | null, d: number) => {
    if (j === null) return;
    go(nodes[j].left, d + 1);
    pos[j] = { x: c++, d };
    go(nodes[j].right, d + 1);
  };
  if (nodes.length) go(0, 0);
  return pos;
}

export const bstScene: Scene<BstState> = {
  id: 'csintro.bst',
  title: bi('Дерево поиска', 'The search tree'),
  summary: bi('Ключи приходят по одному и спускаются от корня: меньший уходит налево, а больший направо, пока не найдёт свободное место. Смотрите, сколько сравнений стоят вставка и поиск и что станет с деревом, если ключи придут по возрастанию.', 'Keys arrive one by one and go down from the root: a smaller one goes left, a larger one right, until it finds a free place. Watch how many comparisons an insertion and a lookup cost, and what becomes of the tree if the keys arrive in ascending order.'),
  legend: [
    { cls: 'sw-warn', text: bi('узлы, с которыми сравнивали', 'nodes compared with') },
    { cls: 'sw-ok', text: bi('новый или найденный узел', 'the new or found node') },
  ],
  knobs: [],
  breaks: [{ id: 'sorted', label: bi('Ключи приходят по возрастанию', 'The keys arrive in ascending order') }],
  asks: [{
    id: 'height',
    prompt: bi('Ключи придут по возрастанию: 20, 30, 35 и так далее. Какой высоты получится дерево из девяти ключей?', 'The keys will arrive in ascending order: 20, 30, 35 and so on. How tall will the tree of nine keys be?'),
    options: [{ id: '9', text: bi('Девять: каждый ключ ляжет справа от предыдущего', 'Nine: each key will go to the right of the previous one') }, { id: '4', text: bi('Четыре, как в обычном порядке', 'Four, as in the usual order') }, { id: '1', text: bi('Один: все ключи окажутся в корне', 'One: all the keys will end up in the root') }],
    trigger: (c) => c.kind === 'break' && c.id === 'sorted' && c.on,
    resolve: (frames) => String((frames[frames.length - 1].state as BstState).height),
    why: bi('Каждый новый ключ больше всех прежних, поэтому на каждом узле он сворачивает направо, и дерево вытягивается в цепочку.', 'Each new key is larger than all the earlier ones, so at every node it turns right, and the tree stretches into a chain.'),
  }],
  cards: {
    queue: { title: bi('Ключи на входе', 'Keys on the way in'), what: bi('Ряд показывает порядок, в котором ключи вставляются в дерево, а от этого порядка зависит форма дерева.', 'The row shows the order in which the keys are inserted into the tree, and the shape of the tree depends on this order.'), who: bi('Склад выдаёт артикулы, и каталог вставляет их по мере появления.', 'The warehouse issues codes, and the catalogue inserts them as they appear.'), whoLabel: bi('Откуда берутся', 'Where they come from') },
    tree: { title: bi('Двоичное дерево поиска', 'Binary search tree'), what: bi('У каждого узла не больше двух детей. Все ключи в левом поддереве меньше ключа узла, а все ключи в правом поддереве больше.', 'Every node has at most two children. All keys in the left subtree are smaller than the node’s key, all in the right one are larger.'), who: bi('В уроке вы построите такое дерево из словарей с ключами "left" и "right".', 'In the lesson you build one from dictionaries with the keys "left" and "right".'), whoLabel: bi('Где встречается', 'Where you meet it') },
    count: { title: bi('Сравнения и высота', 'Comparisons and height'), what: bi('Счётчики показывают, со сколькими ключами сравнивали последняя вставка или последний поиск и сколько узлов лежит на самом длинном пути от корня.', 'The counters show how many keys the last insertion or lookup compared with, and how many nodes lie on the longest path from the root.'), who: bi('Вставка и поиск сравнивают не больше ключей, чем высота дерева.', 'An insertion or a lookup compares at most as many keys as the height of the tree.'), whoLabel: bi('Что значат', 'What they mean') },
    order: { title: bi('Обход по порядку', 'In-order walk'), what: bi('Здесь выписаны ключи, собранные обходом «левое поддерево, узел, правое поддерево».', 'Here are the keys collected by the walk “left subtree, node, right subtree”.'), who: bi('Так каталог выдаёт артикулы по возрастанию без отдельной сортировки.', 'This is how the catalogue lists codes in ascending order without a separate sort.'), whoLabel: bi('Зачем', 'What for') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 520 } : { w: 860, h: 420 }),
  run: (p, broken) => bstRun(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 860, H = v.narrow ? 520 : 420;
    const all = s.nodes.map((n) => n.key);
    const top = 64, bottom = H - 70;
    const pos = layout(s.nodes);
    const levels = Math.max(4, s.height);
    const dy = (bottom - top) / Math.max(1, levels - 1);
    const dx = (W - 40) / 9;
    const P = (j: number): [number, number] => [20 + dx * (pos[j].x + 0.5), top + pos[j].d * dy];
    const q = el('queue', bstScene, '');
    const cw = v.narrow ? 38 : 44;
    s.keys.forEach((k, i) => {
      const done = all.includes(k);
      q.append(rect(14 + i * cw, 10, cw - 4, 24, done ? 'box-zombie' : 'box', 4), text(14 + i * cw + (cw - 4) / 2, 27, String(k), 'dx-mono', 0, 'middle'));
    });
    g.append(q);
    const tree = el('tree', bstScene, '');
    s.nodes.forEach((n, j) => {
      for (const c of [n.left, n.right]) if (c !== null) tree.append(line(P(j), P(c), s.path.includes(n.key) && s.path.includes(s.nodes[c].key) ? 'beam' : 'wire-thin'));
    });
    s.nodes.forEach((n, j) => {
      const [x, y] = P(j);
      const cls = j === s.fresh || n.key === s.found ? 'box-ok' : s.path.includes(n.key) ? 'box-warn' : 'box';
      tree.append(rect(x - 18, y - 13, 36, 26, cls, 13), text(x, y + 5, String(n.key), 'dx-mono', 0, 'middle'));
    });
    g.append(tree);
    g.append(el('count', bstScene, '', text(14, H - 40, t(fmt(bi('Сравнений: {c}. Высота дерева: {h}.', 'Comparisons: {c}. Height of the tree: {h}.'), { c: s.compares, h: s.height })), 'dx-big')));
    if (s.order.length) g.append(el('order', bstScene, '', text(14, H - 14, s.order.join(' < '), 'dx-mono dx-okt')));
  },
  done: bi('Включите поломку «Ключи приходят по возрастанию» и сравните высоту и число сравнений при поиске с обычным порядком.', 'Turn on the break “The keys arrive in ascending order” and compare the height and the comparisons of a lookup with the usual order.'),
};
