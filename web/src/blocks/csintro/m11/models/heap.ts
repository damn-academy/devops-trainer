// csintro.heap — «Куча срочных заказов» (plan, module 11, lesson 11.5, plus).
// Orders with an urgency (smaller is more urgent) go into a min-heap drawn
// twice: as a tree and as the Python list it is stored in, where the
// children of place k sit in places 2k+1 and 2k+2 (as the heapq docs say).
// A new order goes to the end and rises while it is more urgent than its
// parent; taking the most urgent one moves the last order to the root, and
// it sinks below its more urgent child. Every swap is a step. The «сломай»
// skips the rising: the list stays a plain list, and the order taken first
// is not the most urgent one.

import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface HeapState {
  heap: number[];
  /** Places being compared or swapped now. */
  hi: number[];
  taken: number[];
  swaps: number;
}

export const HEAP_IN = [5, 3, 8, 1, 9, 2, 7];

/** A plain min-heap push and pop with swap counts (also used by the test). */
export function heapPush(h: number[], x: number): number {
  h.push(x);
  let i = h.length - 1, sw = 0;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p] <= h[i]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
    sw++;
  }
  return sw;
}

export function heapPop(h: number[]): number {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < h.length && h[l] < h[m]) m = l;
      if (r < h.length && h[r] < h[m]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}

const snap = (s: HeapState): HeapState => ({ heap: [...s.heap], hi: [...s.hi], taken: [...s.taken], swaps: s.swaps });

export function heapRun(_p: Params, broken: Set<string>): Frame<HeapState>[] {
  const noSift = broken.has('nosift');
  const s: HeapState = { heap: [], hi: [], taken: [], swaps: 0 };
  const frames: Frame<HeapState>[] = [{ id: 'start', focus: 'tree', state: snap(s),
    caption: bi('Заказы будут приходить со срочностью 5, 3, 8, 1, 9, 2, 7: чем меньше число, тем срочнее заказ. Куча пока пуста.', 'Orders will arrive with urgency 5, 3, 8, 1, 9, 2, 7: the smaller the number, the more urgent the order. The heap is empty for now.') }];
  HEAP_IN.forEach((x, n) => {
    s.heap.push(x);
    let i = s.heap.length - 1;
    s.hi = [i];
    const moves: string[] = [];
    while (!noSift && i > 0) {
      const p = (i - 1) >> 1;
      if (s.heap[p] <= s.heap[i]) break;
      [s.heap[p], s.heap[i]] = [s.heap[i], s.heap[p]];
      moves.push(`${x} ↔ ${s.heap[i]}`);
      s.swaps++;
      i = p;
    }
    s.hi = [i];
    frames.push({ id: `push-${n}`, focus: 'tree', state: snap(s),
      caption: noSift
        ? fmt(bi('Поломка включена: заказ {x} встал в конец списка и остался там, хотя может быть срочнее своего родителя.', 'With the break on, order {x} went to the end of the list and stayed there, although it may be more urgent than its parent.'), { x })
        : moves.length
          ? fmt(bi('Заказ {x} встал в конец и поднялся, меняясь с менее срочным родителем: {m}. Теперь над ним нет заказа менее срочного, чем он.', 'Order {x} went to the end and rose, swapping with a less urgent parent: {m}. Now there is no order above it that is less urgent than it.'), { x, m: moves.join(', ') })
          : fmt(bi('Заказ {x} встал в конец списка, а его родитель срочнее или равен ему по срочности, поэтому подниматься новому заказу не нужно.', 'Order {x} went to the end: its parent is more urgent or equal, so it does not need to rise.'), { x }) });
  });
  for (let k = 0; k < 3; k++) {
    const top = s.heap[0];
    s.taken.push(top);
    const last = s.heap.pop()!;
    let steps = 0;
    if (s.heap.length) {
      s.heap[0] = last;
      let i = 0;
      while (!noSift) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < s.heap.length && s.heap[l] < s.heap[m]) m = l;
        if (r < s.heap.length && s.heap[r] < s.heap[m]) m = r;
        if (m === i) break;
        [s.heap[m], s.heap[i]] = [s.heap[i], s.heap[m]];
        s.swaps++;
        steps++;
        i = m;
      }
      s.hi = [i];
    }
    const best = Math.min(top, ...s.heap);
    frames.push({ id: `pop-${k}`, focus: 'taken', state: snap(s),
      caption: noSift
        ? top === best
          ? fmt(bi('Поломка включена: из корня взяли заказ {x}, и пока он оказался самым срочным лишь случайно.', 'With the break on, order {x} was taken from the root, and so far it happened to be the most urgent only by chance.'), { x: top })
          : fmt(bi('Поломка включена: из корня взяли заказ {x}, хотя в куче ждёт более срочный заказ {b}. Без подъёма и спуска в корне лежит не самый срочный заказ.', 'With the break on, order {x} was taken from the root, although the more urgent order {b} is waiting in the heap. Without rising and sinking, the root does not hold the most urgent order.'), { x: top, b: best })
        : steps === 0
          ? fmt(bi('Сборщик взял из корня заказ {x}, самый срочный. Последний заказ перешёл в корень и остался там, потому что он срочнее своих детей или равен им.', 'A picker took order {x} from the root, the most urgent one. The last order moved to the root and stayed there, because it is at least as urgent as its children.'), { x: top })
          : fmt(bi('Сборщик взял из корня заказ {x}, самый срочный. Последний заказ перешёл в корень и опустился на {d} {dr}, каждый раз меняясь с более срочным из двух детей.', 'A picker took order {x} from the root, the most urgent one. The last order moved to the root and sank {d} {de}, each time swapping with the more urgent of its two children.'), { x: top, d: steps, dr: pluralRu(steps, ['уровень', 'уровня', 'уровней']), de: steps === 1 ? 'level' : 'levels' }) });
  }
  frames.push({ id: 'end', focus: 'count', state: snap({ ...s, hi: [] }),
    caption: noSift
      ? bi('Без подъёма и спуска список остаётся списком в порядке прихода, и брать из его начала значит брать заказ, пришедший первым, а не самый срочный.', 'Without rising and sinking the list is just a list in the order of arrival, and taking from the front means taking the first to arrive, not the most urgent.')
      : fmt(bi('Всего заказы поменялись местами {s} {sr}. Каждый подъём или спуск проходит не больше уровней, чем есть в дереве, а уровней около log₂ n, поэтому и вставка, и взятие самого срочного заказа стоят O(log n).', 'Orders swapped places {s} {se} in total. Each rise or sink passes through at most as many levels as the tree has, and there are about log₂ n levels, so both inserting and taking the most urgent order cost O(log n).'), { s: s.swaps, sr: pluralRu(s.swaps, ['раз', 'раза', 'раз']), se: s.swaps === 1 ? 'time' : 'times' }) });
  return frames;
}

export const heapScene: Scene<HeapState> = {
  id: 'csintro.heap',
  title: bi('Куча срочных заказов', 'A heap of urgent orders'),
  summary: bi('Срочные заказы лежат в куче: это дерево, в котором каждый родитель срочнее своих детей, поэтому самый срочный заказ всегда в корне. Под деревом тот же порядок показан как список Python, в котором куча хранится на самом деле.', 'Urgent orders lie in a heap: a tree in which every parent is more urgent than its children, so the most urgent order is always at the root. Below the tree the same order is shown as the Python list the heap is actually stored in.'),
  legend: [{ cls: 'sw-warn', text: bi('заказ, который только что поднялся или опустился', 'the order that has just risen or sunk') }],
  knobs: [],
  breaks: [{ id: 'nosift', label: bi('Не поднимать и не опускать заказы', 'Do not raise or sink the orders') }],
  asks: [{
    id: 'root',
    prompt: bi('Пришёл заказ срочности 1, а в корне лежит 3. Где окажется новый заказ?', 'An order of urgency 1 has arrived, and the root holds 3. Where will the new order end up?'),
    options: [{ id: 'root', text: bi('В корне: он поднимется, пока родитель менее срочный', 'At the root: it rises while its parent is less urgent') }, { id: 'end', text: bi('В конце списка', 'At the end of the list') }],
    trigger: (c) => c.kind === 'frame' && c.id === 'push-3',
    resolve: (frames) => ((frames.find((f) => f.id === 'push-3')?.state as HeapState).heap[0] === 1 ? 'root' : 'end'),
    why: bi('Новый заказ меняется с родителем, пока родитель менее срочный, а срочнее единицы заказов нет.', 'The new order swaps with its parent while the parent is less urgent, and no order is more urgent than 1.'),
  }],
  cards: {
    tree: { title: bi('Куча как дерево', 'The heap as a tree'), what: bi('Каждый родитель срочнее своих детей или равен им. Дерево заполняется по уровням слева направо, поэтому оно всегда невысокое.', 'Every parent is more urgent than its children or equal to them. The tree fills level by level from left to right, so it is always short.'), who: bi('Модуль heapq хранит такое дерево в обычном списке.', 'The module heapq keeps such a tree in an ordinary list.'), whoLabel: bi('Где встречается', 'Where you meet it') },
    list: { title: bi('Куча как список', 'The heap as a list'), what: bi('Дети заказа на месте k лежат на местах 2k + 1 и 2k + 2, а родитель лежит на месте (k − 1) // 2. Самый срочный заказ всегда на месте 0.', 'The children of the order in place k lie in places 2k + 1 and 2k + 2, and its parent in place (k − 1) // 2. The most urgent order is always in place 0.'), who: bi('Так `heapq.heappush` и `heapq.heappop` работают со списком.', 'This is how `heapq.heappush` and `heapq.heappop` work with a list.'), whoLabel: bi('Где встречается', 'Where you meet it') },
    taken: { title: bi('Взятые заказы', 'Orders taken'), what: bi('Здесь по порядку выписаны заказы, которые сборщики забрали из корня.', 'The orders pickers took from the root, in order.'), who: bi('Очередь с приоритетом выдаёт заказы начиная с самого срочного.', 'A priority queue gives them out starting from the most urgent.'), whoLabel: bi('Что видно', 'What you see') },
    count: { title: bi('Обмены', 'Swaps'), what: bi('Счётчик показывает, сколько раз заказы поменялись местами при подъёме и спуске.', 'How many times orders swapped places while rising and sinking.'), who: bi('Число обменов на одну операцию не больше числа уровней дерева.', 'The swaps per operation are at most the number of levels of the tree.'), whoLabel: bi('Что значат', 'What they mean') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 360 } : { w: 760, h: 320 }),
  run: (p, broken) => heapRun(p, broken),
  draw(g, f, v) {
    const s = f.state;
    const W = v.narrow ? 380 : 760;
    const P = (k: number): [number, number] => {
      const d = Math.floor(Math.log2(k + 1));
      const first = 2 ** d - 1;
      const slots = 2 ** d;
      return [((k - first + 0.5) * W) / slots, 30 + d * 56];
    };
    const tree = el('tree', heapScene, '');
    s.heap.forEach((_x, k) => { if (k > 0) tree.append(line(P((k - 1) >> 1), P(k), 'wire-thin')); });
    s.heap.forEach((x, k) => {
      const [cx, cy] = P(k);
      tree.append(rect(cx - 17, cy - 13, 34, 26, s.hi.includes(k) ? 'box-warn' : k === 0 ? 'box-ok' : 'box', 13), text(cx, cy + 5, String(x), 'dx-mono', 0, 'middle'));
    });
    g.append(tree);
    const ly = v.narrow ? 220 : 210;
    const cw = v.narrow ? 46 : 52;
    const list = el('list', heapScene, '', text(14, ly - 8, t(bi('список heap:', 'the list heap:')), 'dx-small dx-muted'));
    s.heap.forEach((x, k) => list.append(rect(14 + k * cw, ly, cw - 4, 28, s.hi.includes(k) ? 'box-warn' : 'box', 3), text(14 + k * cw + (cw - 4) / 2, ly + 19, String(x), 'dx-mono', 0, 'middle'), text(14 + k * cw + (cw - 4) / 2, ly + 42, String(k), 'dx-small dx-muted', 0, 'middle')));
    g.append(list);
    const by = v.narrow ? 300 : 290;
    g.append(el('taken', heapScene, '', text(14, by, t(fmt(bi('Взяты: {xs}', 'Taken: {xs}'), { xs: s.taken.join(', ') || '—' })), 'dx-big')));
    g.append(el('count', heapScene, '', text(v.narrow ? 14 : 380, v.narrow ? by + 24 : by, t(fmt(bi('Обменов: {n}', 'Swaps: {n}'), { n: s.swaps })), 'dx-big')));
  },
  done: bi('Включите поломку и посмотрите, какой заказ сборщик возьмёт первым, если кучу не упорядочивать.', 'Turn on the break and see which order a picker takes first if the heap is not kept in order.'),
};
