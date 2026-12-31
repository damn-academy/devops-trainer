// csintro.hanoi — «Ханойские башни» (lesson 7.3). Three pegs and n discs;
// a move takes the top disc of one peg to another, never onto a smaller
// disc. The learner first moves the discs by hand with six buttons and sees
// the counter of moves; then «Решить рекурсивно» plays the recursive
// solution: to move n discs from A to C, move n − 1 discs to B, move the
// biggest disc to C, then move the n − 1 discs from B to C. Under the pegs
// (for up to four discs) the tree of that solution: each node is one call
// hanoi(k, from, to) and holds exactly one move, so the tree has 2ⁿ − 1
// nodes, as many as there are moves.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m07-models.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type Peg = 'A' | 'B' | 'C';
export interface Move { from: Peg; to: Peg }
const PEGS: Peg[] = ['A', 'B', 'C'];

/** The recursive solution with the call (k, from, to) that makes each move. */
export function hanoiMoves(n: number, from: Peg = 'A', via: Peg = 'B', to: Peg = 'C', out: (Move & { k: number; node: number; depth: number })[] = [], depth = 0, lo = 0): (Move & { k: number; node: number; depth: number })[] {
  if (n === 0) return out;
  // in-order numbering of the call tree: the node of this call sits after its left subtree
  const left = 2 ** (n - 1) - 1;
  hanoiMoves(n - 1, from, to, via, out, depth + 1, lo);
  out.push({ from, to, k: n, node: lo + left, depth });
  hanoiMoves(n - 1, via, from, to, out, depth + 1, lo + left + 1);
  return out;
}

export interface HState {
  n: number;
  pegs: Record<Peg, number[]>;
  moves: number;
  last?: Move;
  illegal?: Move;
  auto: boolean;
  /** The call that made the last move (auto mode). */
  call?: { k: number; from: Peg; to: Peg; node: number };
  done: boolean;
}

const startPegs = (n: number): Record<Peg, number[]> => ({ A: Array.from({ length: n }, (_, i) => n - i), B: [], C: [] });

export function hanoiRun(p: Params): Frame<HState>[] {
  const n = Number(p.n ?? 3);
  const auto = !!p.auto;
  const pegs = startPegs(n);
  const clone = () => ({ A: [...pegs.A], B: [...pegs.B], C: [...pegs.C] });
  const fr: Frame<HState>[] = [{ id: 'm-0', focus: 'pegs', caption: fmt(bi('Все диски, а их здесь {n}, лежат на стержне A, самый большой внизу. Их нужно перенести на стержень C: за ход берут верхний диск одного стержня и кладут на другой, но никогда не кладут больший диск на меньший.', 'Peg A holds {n} discs, the biggest at the bottom. All of them have to go to peg C: a move takes the top disc of one peg and puts it on another, but never puts a bigger disc on a smaller one.'), { n }), state: { n, pegs: clone(), moves: 0, auto, done: false } }];
  const minimal = 2 ** n - 1;
  if (auto) {
    hanoiMoves(n).forEach((m, i) => {
      pegs[m.to].push(pegs[m.from].pop()!);
      const done = pegs.C.length === n;
      fr.push({
        id: `a-${i + 1}`,
        focus: 'pegs',
        caption: done
          ? fmt(bi('Последним ходом {f} → {t} все диски собраны на стержне C. Число ходов рекурсивного решения равно {m}, то есть 2 в степени {n} минус 1. Каждый лишний диск удваивает число ходов и добавляет к нему ещё один ход.', 'With the last move {f} → {t}, all the discs are on peg C. The recursive solution made {m} moves, that is, 2 to the power {n}, minus 1. Each extra disc doubles the number of moves and adds one more move.'), { f: m.from, t: m.to, m: i + 1, n })
          : m.k === 1
            ? fmt(bi('Ход {i}: вызов hanoi(1, {f} → {t}) переносит один диск сразу, потому что его вызовы для нуля дисков ничего не делают.', 'Move {i}: the call hanoi(1, {f} → {t}) moves a single disc at once, because its calls for zero discs do nothing.'), { i: i + 1, f: m.from, t: m.to })
            : fmt(bi('Ход {i}: вызов hanoi({k}, {f} → {t}) уже убрал на третий стержень верхние диски, а их {k1}, и теперь переносит свой самый большой диск {f} → {t}. Следом этот вызов перенесёт убранные диски поверх большого.', 'Move {i}: the call hanoi({k}, {f} → {t}) has already moved the {k1} top discs to the third peg and now moves its biggest disc {f} → {t}. Next it moves those {k1} discs on top of it.'), { i: i + 1, k: m.k, k1: m.k - 1, f: m.from, t: m.to }),
        state: { n, pegs: clone(), moves: i + 1, last: m, auto, call: { k: m.k, from: m.from, to: m.to, node: m.node }, done },
      });
    });
    return fr;
  }
  const list = String(p.moves ?? '').split(',').filter(Boolean);
  let count = 0;
  for (const [i, s] of list.entries()) {
    const m = { from: s[0] as Peg, to: s[1] as Peg };
    const disc = pegs[m.from][pegs[m.from].length - 1];
    const onto = pegs[m.to][pegs[m.to].length - 1];
    if (disc === undefined || (onto !== undefined && onto < disc)) {
      fr.push({
        id: `m-${i + 1}`,
        focus: 'pegs',
        caption: disc === undefined
          ? fmt(bi('На стержне {f} нет дисков, поэтому переносить нечего. Схема не сделала этот ход, выберите другой.', 'Peg {f} has no discs, so there is nothing to move. The diagram did not make this move; choose another.'), { f: m.from })
          : fmt(bi('Диск {d} нельзя положить на диск {o}, потому что диск {d} больше. Схема не сделала этот ход, выберите другой.', 'Disc {d} cannot go onto disc {o}, because disc {d} is bigger. The diagram did not make this move; choose another.'), { d: disc, o: onto }),
        state: { n, pegs: clone(), moves: count, illegal: m, auto, done: false },
      });
      continue;
    }
    pegs[m.to].push(pegs[m.from].pop()!);
    count++;
    const done = pegs.C.length === n;
    fr.push({
      id: `m-${i + 1}`,
      focus: 'pegs',
      caption: done
        ? count === minimal
          ? fmt(bi('Все диски перенесены на стержень C, и число сделанных ходов равно {c}. Меньшим числом ходов не обойтись: для такого числа дисков нужно не меньше чем 2 в степени {n} минус 1, то есть {c}. Теперь нажмите «Решить рекурсивно» и сравните.', 'All the discs are on peg C in {c} moves. Fewer is impossible: {n} discs need at least 2 to the power {n} minus 1, that is {c} moves. Now press “Solve recursively” and compare.'), { c: count, n })
          : fmt(bi('Все диски перенесены на стержень C, и число сделанных ходов равно {c}. Головоломку можно решить за меньшее число ходов, равное {m}: нажмите «Решить рекурсивно» и посмотрите, как это сделать.', 'All the discs are on peg C in {c} moves. It can be done in {m}: press “Solve recursively” and see how.'), { c: count, m: minimal })
        : fmt(bi('Диск {d} перенесён со стержня {f} на стержень {t}. Сделано ходов: {c}.', 'Disc {d} moved from peg {f} to peg {t}. Moves made: {c}.'), { d: pegs[m.to][pegs[m.to].length - 1], f: m.from, t: m.to, c: count }),
      state: { n, pegs: clone(), moves: count, last: m, auto, done },
    });
  }
  return fr;
}

const moveAct = (from: Peg, to: Peg) => ({
  id: `mv-${from}${to}`,
  label: bi(`${from} → ${to}`, `${from} → ${to}`),
  when: (p: Params) => !p.auto,
  apply: (p: Params): Params => ({ ...p, moves: [...String(p.moves ?? '').split(',').filter(Boolean), `${from}${to}`].join(',') }),
});

export const hanoiScene: Scene<HState> = {
  id: 'csintro.hanoi',
  title: bi('Ханойские башни', 'The towers of Hanoi'),
  summary: bi(
    'На схеме три стержня A, B и C и диски разного размера. Кнопки «A → B» и другие переносят верхний диск, а счётчик считает ходы. Кнопка «Решить рекурсивно» показывает решение функцией hanoi, и под стержнями растёт дерево её вызовов: каждый узел обозначает один вызов, и каждый вызов делает один ход.',
    'Three pegs A, B and C and discs of different sizes. The buttons “A → B” and the others move the top disc, and the counter counts the moves. The button “Solve recursively” shows the solution by the function hanoi, and under the pegs the tree of its calls grows: each node is one call and one move.',
  ),
  legend: [
    { cls: 'cs-node-now', text: bi('вызов, который делает этот ход', 'the call making this move') },
  ],
  knobs: [
    { id: 'n', label: bi('Сколько дисков', 'How many discs'), kind: 'range', default: 3, min: 1, max: 6, step: 1 },
    { id: 'moves', label: bi('Ходы', 'Moves'), kind: 'choice', default: '', hidden: true },
    { id: 'auto', label: bi('Рекурсивное решение', 'The recursive solution'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    ...PEGS.flatMap((a) => PEGS.filter((b) => b !== a).map((b) => moveAct(a, b))),
    { id: 'solve', label: bi('Решить рекурсивно', 'Solve recursively'), when: (p) => !p.auto, apply: (p) => ({ ...p, auto: true, moves: '' }) },
    { id: 'reset', label: bi('Начать заново руками', 'Start again by hand'), apply: (p) => ({ ...p, auto: false, moves: '' }) },
  ],
  asks: [
    {
      id: 'moves3',
      prompt: bi('На стержне A три диска. Сколько ходов сделает рекурсивное решение?', 'Peg A holds three discs. How many moves will the recursive solution make?'),
      options: [
        { id: '7', text: bi('7', '7') },
        { id: '8', text: bi('8', '8') },
        { id: '9', text: bi('9', '9') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'solve' && Number(p.n) === 3,
      resolve: (f) => String(f[f.length - 1].state.moves),
      why: bi('Два диска переносятся за 3 хода, поэтому для трёх дисков нужно 3 хода, чтобы убрать верхние два диска, 1 ход для большого диска и ещё 3 хода, чтобы вернуть два диска на него: 3 + 1 + 3 = 7.', 'Two discs take 3 moves, so three discs take 3 moves to clear the top two away, 1 move for the big disc and 3 more to put the two back on it: 3 + 1 + 3 = 7.'),
    },
  ],
  cards: {
    pegs: { title: bi('Стержни и диски', 'The pegs and discs'), what: bi('Каждый стержень работает как стопка: брать с него можно только верхний диск. Больший диск никогда не лежит на меньшем.', 'Each peg is a pile: only the top disc can be taken. A bigger disc never lies on a smaller one.'), who: bi('Диски переносят кнопки ходов над схемой или функция hanoi.', 'The move buttons above the diagram or the function hanoi move the discs.'), whoLabel: bi('Кто переносит диски', 'Who moves the discs') },
    counter: { title: bi('Счётчик ходов', 'The move counter'), what: bi('Счётчик показывает, сколько ходов сделано. Наименьшее возможное число ходов для n дисков равно 2ⁿ − 1.', 'The counter shows how many moves have been made. The smallest possible number of moves for n discs is 2ⁿ − 1.'), who: bi('Каждый сделанный ход прибавляет единицу; запрещённый правилами ход не считается.', 'Each move made adds one; a move the rules forbid does not count.'), whoLabel: bi('Что его меняет', 'What changes it') },
    tree: { title: bi('Дерево вызовов hanoi', 'The tree of hanoi calls'), what: bi('Вызов hanoi(k, откуда → куда) делает два вызова для k − 1 дисков и между ними один свой ход. Поэтому узлов в дереве столько же, сколько ходов.', 'The call hanoi(k, from → to) makes two calls for k − 1 discs and one move of its own between them. So the tree has as many nodes as there are moves.'), who: bi('Дерево рисуется, когда дисков четыре или меньше.', 'The tree is drawn when there are four discs or fewer.'), whoLabel: bi('Когда видно', 'When shown') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 470 } : { w: 860, h: 400 }),
  run: (p) => hanoiRun(p),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const W = narrow ? 380 : 520;
    const baseY = narrow ? 190 : 230;
    const gap = W / 3;
    const maxW = gap - 14;
    const pegsEl = el('pegs', hanoiScene, '');
    PEGS.forEach((pg, i) => {
      const cx = gap * i + gap / 2;
      pegsEl.append(line([cx, baseY], [cx, baseY - 26 - st.n * 18], 'cs-peg'), line([cx - maxW / 2, baseY], [cx + maxW / 2, baseY], 'cs-peg'), text(cx, baseY + 18, pg, 'dx-mono', 0, 'middle'));
      st.pegs[pg].forEach((d, j) => {
        const w = 22 + (maxW - 22) * (d / Math.max(1, st.n));
        const moved = st.last && st.last.to === pg && j === st.pegs[pg].length - 1;
        pegsEl.append(rect(cx - w / 2, baseY - 18 * (j + 1), w, 16, `cs-disc cs-disc-${d}${moved ? ' cs-disc-moved' : ''}`, 5), text(cx, baseY - 18 * j - 6, String(d), 'dx-small dx-mono', 0, 'middle'));
      });
      if (st.illegal && (st.illegal.from === pg || st.illegal.to === pg)) pegsEl.append(rect(cx - maxW / 2 - 4, baseY - 30 - st.n * 18, maxW + 8, 34 + st.n * 18, 'box-err cs-flash', 6));
    });
    g.append(pegsEl);
    g.append(el('counter', hanoiScene, '', rect(10, 8, narrow ? 360 : 240, 26, 'box', 5), text(20, 25, t(fmt(bi('Ходов: {m}; наименьшее возможное: {min}', 'Moves: {m}; the fewest possible: {min}'), { m: st.moves, min: 2 ** st.n - 1 })), 'dx-small dx-mono')));
    if (st.n <= 4) {
      const all = hanoiMoves(st.n);
      const tx0 = narrow ? 10 : 540, tw = narrow ? 360 : 310, ty0 = narrow ? 250 : 40;
      const count = all.length;
      const dx = tw / count;
      const dy = narrow ? 44 : 60;
      const pos = (m: { node: number; depth: number }): [number, number] => [tx0 + dx * (m.node + 0.5), ty0 + 20 + m.depth * dy];
      const tree = el('tree', hanoiScene, '', text(tx0, ty0, t(bi('Дерево вызовов рекурсивного решения', 'The call tree of the recursive solution')), 'dx-small dx-muted'));
      for (const m of all) {
        const parent = all.find((q) => q.depth === m.depth - 1 && Math.abs(q.node - m.node) === 2 ** (st.n - m.depth - 1));
        if (parent) tree.append(line(pos(parent), pos(m), 'wire-thin'));
      }
      const doneNodes = st.auto ? new Set(all.slice(0, st.moves).map((m) => m.node)) : new Set<number>();
      for (const m of all) {
        const [x, y] = pos(m);
        const now = st.call && st.call.node === m.node;
        tree.append(rect(x - Math.min(26, dx / 2 - 1), y - 11, Math.min(52, dx - 2), 22, now ? 'box-warn cs-node-now' : doneNodes.has(m.node) ? 'box-ok' : 'box', 4), text(x, y + 4, `${m.from}→${m.to}`, 'dx-small dx-mono', 0, 'middle'));
      }
      g.append(tree);
    }
  },
  delta(_prev, next, c) {
    const st = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'n') return fmt(bi('Число дисков теперь равно {n}, и головоломка начинается заново. Наименьшее число ходов для неё равно {m}.', 'There are now {n} discs, and everything starts again: the fewest moves for them is {m}.'), { n: st.n, m: 2 ** st.n - 1 });
    return null;
  },
  doneFor(frames) {
    const st = frames[frames.length - 1].state;
    if (!st.done) return { ok: false, text: bi('Диски ещё не все на стержне C. Продолжайте переносить их кнопками или нажмите «Решить рекурсивно».', 'Not all the discs are on peg C yet. Keep moving them with the buttons or press “Solve recursively”.') };
    return { ok: true, text: fmt(bi('Головоломка решена, и число сделанных ходов равно {m}. Измените число дисков и посмотрите, как растёт наименьшее число ходов: 1, 3, 7, 15, 31, 63.', 'Done in {m} moves. Change the number of discs and see how the fewest moves grow: 1, 3, 7, 15, 31, 63.'), { m: st.moves }) };
  },
};
