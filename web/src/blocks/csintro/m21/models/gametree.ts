// csintro.gametree — «Дерево игры» (plan, module 21, lesson 21.1, plus tier).
// A tic-tac-toe endgame with X to move and three free cells. The tree of all
// continuations hangs below the position: three moves of X, two replies of
// O, one last move. Minimax fills it from the leaves up: a finished game
// gets +1, 0 or −1, a position where X moves takes the largest value of its
// children and a position where O moves takes the smallest. At the root X
// picks the move with the largest value. The break makes the search assume
// that O helps X: every child looks like a win, and X picks a move that
// loses.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { gameTree, minimax, winner, type Board, type GNode } from '../core';

/** X to move; O threatens the diagonal through the top right corner. */
export const POSITION: Board = ['', 'X', '', 'X', 'O', '', 'O', 'O', 'X'];

export interface GtS {
  root: GNode;
  /** Values known so far by node id. */
  values: Record<number, number>;
  hot?: number;
  chosen?: number;
  helping: boolean;
}

const CELL_RU = ['левый верхний угол', 'верхняя середина', 'правый верхний угол', 'левая середина', 'центр', 'правая середина', 'левый нижний угол', 'нижняя середина', 'правый нижний угол'];
const CELL_EN = ['the top left corner', 'the top middle', 'the top right corner', 'the middle left', 'the centre', 'the middle right', 'the bottom left corner', 'the bottom middle', 'the bottom right corner'];
const VAL: Record<string, Bi> = { '1': bi('+1, выигрыш X', '+1, X wins'), '0': bi('0, ничья', '0, a draw'), '-1': bi('−1, выигрыш O', '−1, O wins') };

function nodes(n: GNode): GNode[] {
  return [n, ...n.children.flatMap(nodes)];
}

export function gametreeRun(_p: Params, broken: Set<string>): Frame<GtS>[] {
  const helping = broken.has('helping');
  const root = gameTree(POSITION, 'X');
  const order = minimax(root, helping);
  const frames: Frame<GtS>[] = [];
  const values: Record<number, number> = {};
  frames.push({ id: 'start', focus: 'position', state: { root, values: {}, helping }, caption: bi(
    'Ход крестиков, свободны три клетки. Ноликам не хватает одного знака на диагонали до правого верхнего угла. Программа не знает правил хорошей игры, зато может перебрать все продолжения партии: под позицией висит дерево всех ходов до конца игры.',
    'It is X’s move, and three cells are free. O needs one more mark on the diagonal to the top right corner. The program knows no rules of good play, but it can try every continuation of the game: below the position hangs the tree of all moves to the end of the game.') });
  for (const n of order) {
    if (n === root) break;
    values[n.id] = n.value!;
    const st: GtS = { root, values: { ...values }, hot: n.id, helping };
    const who = n.turn === 'X' ? 'X' : 'O';
    let cap: Bi;
    if (!n.children.length) cap = winner(n.board)
      ? bi(`Партия кончилась: ${winner(n.board) === 'X' ? 'крестики собрали линию' : 'нолики собрали линию'}. Конец партии получает оценку ${VAL[String(n.value)].ru}.`, `The game is over: ${winner(n.board) === 'X' ? 'X has made a line' : 'O has made a line'}. The end of the game gets the score ${VAL[String(n.value)].en}.`)
      : bi(`Клетки кончились, и линии ни у кого нет. Конец партии получает оценку ${VAL[String(n.value)].ru}.`, `The cells have run out, and nobody has a line. The end of the game gets the score ${VAL[String(n.value)].en}.`);
    else if (who === 'O' && !helping) cap = bi(`Здесь ходят нолики, и они выберут худшее для крестиков продолжение, то есть наименьшую оценку детей: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`, `Here O moves, and O will choose the continuation worst for X, that is, the smallest score of the children: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`);
    else if (who === 'O') cap = bi(`Здесь ходят нолики, но сломанный поиск считает, что они подыгрывают крестикам, и берёт наибольшую оценку детей: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`, `Here O moves, but the broken search assumes that O plays along with X and takes the largest score of the children: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`);
    else cap = bi(`Здесь ходят крестики, и они выберут лучшее для себя продолжение, то есть наибольшую оценку детей: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`, `Here X moves, and X will choose the continuation best for itself, that is, the largest score of the children: ${n.value === 1 ? '+1' : n.value === 0 ? '0' : '−1'}.`);
    frames.push({ id: `v${n.id}`, focus: 'tree', state: st, caption: cap });
  }
  values[root.id] = root.value!;
  const best = root.children.reduce((a, b) => (b.value! > a.value! ? b : a));
  const honest = gameTree(POSITION, 'X');
  minimax(honest);
  const real = honest.children.find((c) => c.move === best.move)!.value!;
  const st: GtS = { root, values: { ...values }, hot: best.id, chosen: best.move, helping };
  frames.push({
    id: 'done', focus: 'tree', state: st,
    caption: real === 1
      ? bi(`Крестики ставят знак в ${CELL_RU[best.move]}: этот ход закрывает диагональ ноликов и сразу создаёт крестикам две угрозы, а закрыть обе нолики не успеют. Остальные два хода проигрывают: нолики занимают угол и собирают диагональ.`, `X puts its mark in ${CELL_EN[best.move]}: this move blocks O’s diagonal and at once creates two threats for X, and O cannot block both. The other two moves lose: O takes the corner and completes the diagonal.`)
      : bi(`Сломанный поиск видит у всех трёх ходов оценку +1 и берёт первый, ${CELL_RU[best.move]}. На самом деле этот ход проигрывает: нолики не станут подыгрывать, займут правый верхний угол и соберут диагональ.`, `The broken search sees the score +1 for all three moves and takes the first, ${CELL_EN[best.move]}. In fact this move loses: O will not play along, will take the top right corner and complete the diagonal.`),
    ...(real === 1 ? {} : { stop: { tool: `move: ${best.move}  real value: ${real}`, note: bi('Минимакс предполагает, что противник играет как можно лучше для себя. Это предположение и делает выбор надёжным: оценка хода — то, что крестики получат при любой игре ноликов.', 'Minimax assumes that the opponent plays as well as possible for itself. That assumption is what makes the choice reliable: the score of a move is what X gets however O plays.') } }),
  });
  return frames;
}

const Lay = (narrow: boolean) => (narrow ? { W: 380, H: 520, cell: 9, top: 16, gap: 120 } : { W: 860, H: 460, cell: 14, top: 16, gap: 140 });

function miniBoard(b: Board, x: number, y: number, c: number, cls: string, moved: number): SVGElement[] {
  const out: SVGElement[] = [rect(x - 2, y - 2, c * 3 + 4, c * 3 + 4, cls, 3)];
  b.forEach((v, i) => {
    const cx = x + (i % 3) * c, cy = y + Math.floor(i / 3) * c;
    out.push(rect(cx, cy, c - 1, c - 1, i === moved ? 'box-warn' : 'box pale', 1));
    if (v) out.push(text(cx + (c - 1) / 2, cy + c * 0.75, v, 'dx-small', 0, 'middle'));
  });
  return out;
}

export const gametreeScene: Scene<GtS> = {
  id: 'csintro.gametree',
  title: bi('Дерево игры', 'The game tree'),
  summary: bi(
    'Сверху позиция, ниже три хода крестиков, ещё ниже ответы ноликов и последние ходы. Только что сделанный ход выделен в каждой маленькой доске. Число под доской — оценка минимакса: +1 значит выигрыш крестиков, 0 ничья, −1 выигрыш ноликов.',
    'At the top is the position, below it the three moves of X, and lower still the replies of O and the last moves. The move just made is highlighted on each small board. The number under a board is the minimax score: +1 means X wins, 0 a draw, −1 O wins.'),
  legend: [{ cls: 'sw-warn', text: bi('ход, который привёл к этой позиции', 'the move that led to this position') }],
  knobs: [],
  breaks: [{ id: 'helping', label: bi('Поиск считает, что нолики подыгрывают крестикам', 'The search assumes that O plays along with X') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите поиск до конца.', 'The break opens once you have watched the search to the end.'),
  cards: {
    position: { title: bi('Позиция', 'The position'), what: bi('Корень дерева: доска, на которой сейчас ходят крестики.', 'The root of the tree: the board on which X now moves.'), who: bi('Поломка «Поиск считает, что нолики подыгрывают крестикам» меняет оценки, но не позицию.', 'The break “The search assumes that O plays along with X” changes the scores but not the position.'), whoLabel: bi('Что меняет', 'What changes it') },
    tree: { title: bi('Дерево игры', 'The game tree'), what: bi('Все продолжения партии. Оценки идут от концов партий вверх: где ходят крестики, берётся наибольшая оценка детей, где нолики — наименьшая.', 'All continuations of the game. Scores go up from the ends of games: where X moves, the largest score of the children is taken, where O moves, the smallest.'), who: bi('Функция `wins` в разделе «Подробнее» этого урока делает то же для игры со спичками.', 'The function `wins` in the “More” section of this lesson does the same for a game with matches.'), whoLabel: bi('Где в коде', 'Where in code') },
  },
  size: (narrow) => { const l = Lay(narrow); return { w: l.W, h: l.H }; },
  run: gametreeRun,
  draw(g, f, v) {
    const s = f.state;
    const l = Lay(v.narrow);
    const all = nodes(s.root);
    const leaves = all.filter((n) => !n.children.length);
    const pos = new Map<number, [number, number]>();
    let li = 0;
    const place = (n: GNode): number => {
      const x = n.children.length ? n.children.map(place).reduce((a, b) => a + b, 0) / n.children.length : 30 + ((li++ + 0.5) * (l.W - 60)) / leaves.length;
      pos.set(n.id, [x, l.top + n.depth * l.gap]);
      return x;
    };
    place(s.root);
    const bw = l.cell * 3;
    const parts: SVGElement[] = [];
    for (const n of all) for (const c of n.children) {
      const [x1, y1] = pos.get(n.id)!, [x2, y2] = pos.get(c.id)!;
      parts.push(line([x1, y1 + bw + 20], [x2, y2 - 4], c.move === s.chosen && n === s.root ? 'beam' : 'wire'));
    }
    for (const n of all) {
      if (n === s.root) continue;
      const [x, y] = pos.get(n.id)!;
      parts.push(...miniBoard(n.board, x - bw / 2, y, l.cell, n.id === s.hot ? 'box-warn' : 'box', n.move));
      const val = s.values[n.id];
      if (val !== undefined) parts.push(text(x, y + bw + 15, val > 0 ? '+1' : val < 0 ? '−1' : '0', val > 0 ? 'dx-small dx-pop' : 'dx-small', 0, 'middle'));
    }
    g.append(el('tree', gametreeScene, '', ...parts));
    const [rx, ry] = pos.get(s.root.id)!;
    const rv = s.values[s.root.id];
    g.append(el('position', gametreeScene, '', ...miniBoard(s.root.board, rx - bw / 2, ry, l.cell, 'box-proc', -1),
      text(rx + bw / 2 + 10, ry + bw / 2 + 4, rv === undefined ? t(bi('ходят крестики', 'X to move')) : t(bi(`оценка позиции ${rv > 0 ? '+1' : rv < 0 ? '−1' : '0'}`, `score of the position ${rv > 0 ? '+1' : rv < 0 ? '−1' : '0'}`)), 'dx-small')));
  },
  delta: (_a, _n, c) => (c.kind === 'break' ? (c.on ? bi('Поиск сломан: теперь он считает, что нолики выбирают лучший для крестиков ход.', 'The search is broken: it now assumes that O picks the move best for X.') : bi('Поиск снова считает, что нолики играют за себя.', 'The search again assumes that O plays for itself.')) : null),
  jump: (c) => (c.kind === 'break' ? 0 : undefined),
  done: bi('Включите поломку и сравните: оценки ходов ноликов меняются, и крестики выбирают ход, который на самом деле проигрывает.', 'Turn the break on and compare: the scores of O’s positions change, and X picks a move that in fact loses.'),
};
