// csintro.calltree — «Дерево вызовов» (lesson 7.3). fib(n) calls fib(n − 1)
// and fib(n − 2), and the calls grow into a tree, one node per call, in the
// order Python makes them. Equal calls share a colour, so the learner sees
// the same subtree computed again and again; the counter of calls reaches 25
// for fib(6). The toggle «remember the answers» keeps every answer found: a
// call whose answer is already remembered becomes a leaf that takes the
// answer ready-made, and the counter stops at 11 for fib(6) — 7 calls that
// compute and 4 that look up (both numbers checked by a run in the course
// test, tests/csintro-m07-models.test.ts).

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m07-models.css';
import { el, line, path, rect, text, type Frame, type Scene } from '../../../deep/explainers/kit';

export interface Node {
  id: number;
  n: number;
  parent: number | null;
  depth: number;
  /** The answer was taken from memory, no children. */
  memo: boolean;
  value: number;
  /** Order in which the call returned. */
  done: number;
  x: number;
}

/** The calls of fib(n) in the order Python makes them (with or without remembering answers), with tree positions. */
export function fibCalls(n: number, remember: boolean): Node[] {
  const nodes: Node[] = [];
  const known = new Map<number, number>();
  let doneCounter = 0;
  const call = (k: number, parent: number | null, depth: number): number => {
    const me: Node = { id: nodes.length, n: k, parent, depth, memo: false, value: 0, done: 0, x: 0 };
    nodes.push(me);
    if (remember && known.has(k)) {
      me.memo = true;
      me.value = known.get(k)!;
    } else if (k < 2) me.value = k;
    else me.value = call(k - 1, me.id, depth + 1) + call(k - 2, me.id, depth + 1);
    if (remember) known.set(k, me.value);
    me.done = ++doneCounter;
    return me.value;
  };
  call(n, null, 0);
  // leaves get consecutive slots, inner nodes sit over the middle of their children
  let slot = 0;
  const place = (id: number): number => {
    const kids = nodes.filter((x) => x.parent === id);
    nodes[id].x = kids.length ? kids.map((k) => place(k.id)).reduce((a, b) => a + b, 0) / kids.length : slot++;
    return nodes[id].x;
  };
  place(0);
  return nodes;
}

export interface TState {
  n: number;
  remember: boolean;
  nodes: Node[];
  /** Calls shown so far. */
  shown: number;
}

export function treeRun(n: number, remember: boolean): Frame<TState>[] {
  const nodes = fibCalls(n, remember);
  const fr: Frame<TState>[] = [];
  const st = (shown: number): TState => ({ n, remember, nodes, shown });
  const total = nodes.length;
  const computed = nodes.filter((x) => !x.memo).length;
  const seen = new Map<number, number>();
  nodes.forEach((nd, i) => {
    const times = (seen.get(nd.n) ?? 0) + 1;
    seen.set(nd.n, times);
    let cap;
    if (i === 0) cap = fmt(bi('Программа вызывает fib({n}). Этот вызов первый, и он стоит в корне дерева. Чтобы ответить, функции нужны fib({a}) и fib({b}), и она вызывает их по очереди, сначала fib({a}).', 'The program calls fib({n}). This is the first call, and it sits at the root of the tree. To answer, the function needs fib({a}) and fib({b}), and it calls them in turn, fib({a}) first.'), { n, a: n - 1, b: n - 2 });
    else if (nd.memo) cap = fmt(bi('Для вызова fib({k}) ответ {v} уже найден раньше и запомнен, поэтому функция возвращает его сразу, и под этим вызовом новых вызовов не появляется.', 'For the call fib({k}), the answer {v} was found earlier and remembered, so the function returns it at once, and no new calls appear under this call.'), { k: nd.n, v: nd.value });
    else if (nd.n < 2) cap = fmt(bi('Вызов fib({k}) попадает в базовый случай, и функция сразу возвращает {k}. Такой вызов становится листом дерева: своих вызовов у него нет.', 'The call fib({k}) hits the base case, and the function returns {k} at once. Such a call is a leaf of the tree: it makes no calls of its own.'), { k: nd.n });
    else if (times > 1) cap = fmt(bi('Вызов fib({k}) уже был, и сейчас он происходит в {c}-й раз. Функция ничего не помнит и заново строит под ним такое же поддерево того же цвета.', 'The call fib({k}) has happened before, and this is occurrence number {c}. The function remembers nothing and builds the same subtree of the same colour under it again.'), { k: nd.n, c: times });
    else cap = fmt(bi('Вызов fib({k}) нужен впервые. Чтобы ответить, он вызывает fib({a}), а потом fib({b}).', 'The call fib({k}) is needed for the first time. To answer, it calls fib({a}) and then fib({b}).'), { k: nd.n, a: nd.n - 1, b: nd.n - 2 });
    fr.push({ id: `c-${i}`, focus: i === 0 ? 'tree' : 'tree', caption: cap, state: st(i + 1) });
  });
  fr.push({
    id: 'end',
    focus: 'counter',
    caption: remember
      ? fmt(bi('fib({n}) = {v}. Всего вызовов было {total}: {c} из них вычисляют ответ, по одному на каждое число от {n} до 0, а {m} берут готовый ответ из памяти.', 'fib({n}) = {v}. There were {total} calls: {c} of them compute an answer, one for each number from {n} down to 0, and {m} take a ready answer from memory.'), { n, v: nodes[0].value, total, c: computed, m: total - computed })
      : fmt(bi('fib({n}) = {v}, и всего для этого понадобилось вызовов: {total}. Большая часть из них повторяет уже сделанную работу: посмотрите, сколько раз встретились fib(2) и fib(1).', 'fib({n}) = {v}, and it took {total} calls. Most of them repeat work already done: see how many times fib(2) and fib(1) appear.'), { n, v: nodes[0].value, total }),
    state: st(total),
  });
  return fr;
}

const COLOURS = 8;

export const calltreeScene: Scene<TState> = {
  id: 'csintro.calltree',
  title: bi('Дерево вызовов', 'The call tree'),
  summary: bi(
    'Каждый кружок обозначает один вызов fib, а число в кружке показывает его аргумент. Линия идёт от вызова к тем вызовам, которые он сделал, и вызовы появляются в том порядке, в каком их делает Python. Одинаковые вызовы покрашены в один цвет. Кружок с пунктиром обозначает вызов, который взял готовый ответ из памяти. Внизу стоит счётчик вызовов.',
    'Each circle is one call of fib, and the number in it is its argument. A line goes from a call to the calls it made; calls appear in the order Python makes them. Equal calls have the same colour. A dashed circle is a call that took a ready answer from memory. The counter of calls is at the bottom.',
  ),
  legend: [
    { cls: 'cs-node-memo', text: bi('ответ взят из памяти', 'answer taken from memory') },
  ],
  knobs: [
    { id: 'n', label: bi('Какое число Фибоначчи считаем: fib(…)', 'Which Fibonacci number we compute: fib(…)'), kind: 'range', default: 6, min: 3, max: 7, step: 1 },
    { id: 'remember', label: bi('Запоминать найденные ответы', 'Remember the answers found'), kind: 'toggle', default: false },
  ],
  asks: [
    {
      id: 'memo6',
      prompt: bi('Без запоминания fib(6) делает 25 вызовов. Сколько вызовов будет, если каждый найденный ответ запоминать, а повторный вызов брать ответ из памяти?', 'Without remembering, fib(6) makes 25 calls. How many calls will there be if every answer found is remembered and a repeated call takes the answer from memory?'),
      options: [
        { id: '11', text: bi('11', '11') },
        { id: '7', text: bi('7', '7') },
        { id: '25', text: bi('По-прежнему 25', 'Still 25') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'remember' && c.value === true && Number(p.n) === 6,
      resolve: (f) => String(f[f.length - 1].state.nodes.length),
      why: bi('Вычисляют ответ семь вызовов, по одному на каждое число от 6 до 0. Но четыре вызова всё равно происходят: каждый из них спрашивает память и сразу получает готовый ответ.', 'Seven calls compute an answer, one for each number from 6 down to 0. But four calls still happen: each of them asks the memory and gets a ready answer at once.'),
    },
  ],
  cards: {
    tree: { title: bi('Дерево вызовов', 'The call tree'), what: bi('Каждый вызов fib становится узлом дерева, а линии ведут от вызова к вызовам, которые он сделал. Вызовы fib(0) и fib(1) становятся листьями, потому что базовый случай отвечает сразу.', 'Each call of fib is a node, and lines lead from a call to the calls it made. The calls fib(0) and fib(1) are leaves: the base case answers at once.'), who: bi('Узлы появляются, когда Python делает вызовы: по одному узлу на вызов, слева направо и сверху вниз.', 'Nodes appear as Python makes the calls: one node per call, left to right and top down.') },
    counter: { title: bi('Счётчик вызовов', 'The call counter'), what: bi('Счётчик показывает, сколько раз функция fib была вызвана с начала программы. Это число можно проверить в коде: заведите глобальный счётчик и прибавляйте единицу в первой строке функции.', 'The counter shows how many times the function fib has been called since the program started. You can check this number in code: keep a global counter and add one in the first line of the function.'), who: bi('Каждый вызов прибавляет единицу.', 'Each call adds one.') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 380 }),
  run: (p) => treeRun(Number(p.n ?? 6), !!p.remember),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const W = narrow ? 380 : 860;
    const leaves = Math.max(...st.nodes.map((x) => x.x)) + 1;
    const dx = Math.min(narrow ? 34 : 60, (W - 40) / Math.max(1, leaves));
    const x0 = (W - dx * (leaves - 1)) / 2;
    const maxDepth = Math.max(...st.nodes.map((x) => x.depth));
    const dy = Math.min(56, (narrow ? 330 : 300) / Math.max(1, maxDepth + 0.5));
    const r = narrow ? 11 : 14;
    const pos = (nd: Node): [number, number] => [x0 + nd.x * dx, 30 + nd.depth * dy];
    const shown = st.nodes.slice(0, st.shown);
    const tree = el('tree', calltreeScene, '');
    for (const nd of shown) if (nd.parent !== null) tree.append(line(pos(st.nodes[nd.parent]), pos(nd), 'wire-thin'));
    shown.forEach((nd, i) => {
      const [x, y] = pos(nd);
      const cls = `cs-node cs-fib-${nd.n % COLOURS}${nd.memo ? ' cs-node-memo' : ''}${i === st.shown - 1 && f.id !== 'end' ? ' cs-node-now' : ''}`;
      tree.append(path(`M${x - r},${y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`, cls), text(x, y + 4, String(nd.n), 'dx-mono dx-small', 0, 'middle'));
    });
    g.append(tree);
    const computed = shown.filter((x) => !x.memo).length;
    const by = narrow ? 395 : 355;
    g.append(el('counter', calltreeScene, '', rect(20, by - 18, narrow ? 340 : 420, 28, 'box', 5), text(30, by, st.remember
      ? t(fmt(bi('Вызовов: {k}, из них из памяти: {m}', 'Calls: {k}, of them from memory: {m}'), { k: shown.length, m: shown.length - computed }))
      : t(fmt(bi('Вызовов: {k}', 'Calls: {k}'), { k: shown.length })), 'dx-mono')));
  },
};
