// csmath.m04.tromino — «Плитки уголками» (lesson 4.1). A 2ⁿ × 2ⁿ board with
// one cell cut out is tiled by L-shaped pieces of three cells. The run goes
// level by level: the board splits into four quarters, one piece goes in
// the centre so that each quarter has exactly one cell taken, and every
// quarter becomes the same problem of size 2ⁿ⁻¹. It is the inductive step
// over n made visible.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import './m04.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { tile, type Tromino } from './logic';

export interface TrominoState {
  n: number;
  hole: [number, number];
  /** Pieces placed so far: all pieces with depth below this level. */
  level: number;
  pieces: Tromino[];
  placed: number;
  total: number;
}

const HOLES: Record<string, (size: number) => [number, number]> = {
  corner: () => [0, 0],
  inner: (s) => [Math.floor(s / 2) - 1 + (s > 2 ? 1 : 0), Math.floor(s / 3)],
  edge: (s) => [s - 1, Math.floor(s / 2)],
};

export function trominoRun(p: Params): Frame<TrominoState>[] {
  const n = Number(p.n) || 3;
  const size = 2 ** n;
  const hole = (HOLES[String(p.hole)] ?? HOLES.corner)(size);
  const pieces = tile(n, hole);
  const total = pieces.length;
  const at = (level: number): TrominoState => ({ n, hole, level, pieces, placed: pieces.filter((x) => x.depth < level).length, total });
  // The first frame already shows the first level: the board with its cut-out cell, the quarters
  // and the piece in the centre (UX report 31.12.2026, #1: the rule «show first»).
  const frames: Frame<TrominoState>[] = [];
  for (let level = 1; level <= n; level++) {
    const q = 2 ** (n - level);
    const first = level === 1;
    const placed = pieces.filter((x) => x.depth < level).length;
    const opening = fmt(bi('Из доски {s} × {s} вырезана одна клетка, тёмная в красной рамке, а все остальные клетки (их {c}) нужно без наложений покрыть уголками из трёх клеток.', 'One cell of the {s} × {s} board is cut out, the dark one in a red frame, and the other {c} cells must be covered by L-shaped pieces of three cells without overlaps.'), { s: String(size), c: String(size * size - 1) });
    frames.push({
      id: level === n ? 'done' : `level-${level}`,
      caption:
        level === n
          ? fmt(bi('{open}Четверти дошли до размера 2 × 2 с одной занятой клеткой, и каждую закрыл один уголок. Доска покрыта полностью: каждая клетка, кроме вырезанной, закрашена цветом своего уголка, и уголков понадобилось {t}. Каждый уровень сводил задачу размера 2ᵏ к четырём задачам размера 2ᵏ⁻¹, а задача 1 × 1 решена сразу: это и есть индукция по n.', '{open}The quarters have shrunk to 2 × 2 with one cell taken, and one piece closed each of them. The board is fully covered: every cell except the cut-out one has the colour of its piece, and it took {t} pieces. Every level reduced a problem of size 2ᵏ to four problems of size 2ᵏ⁻¹, and the 1 × 1 problem is solved at once: this is induction on n.'), { open: first ? `${t(opening)} ` : '', t: String(total) })
          : first
            ? fmt(bi('{open} Доска разделена на четыре четверти {q} × {q}, и в центр положен первый уголок: он занимает по клетке в трёх четвертях, где нет вырезанной клетки. Теперь в каждой четверти занята ровно одна клетка, так что каждая четверть стала той же задачей меньшего размера.', '{open} The board is split into four {q} × {q} quarters, and the first piece lies in the centre: it takes one cell in each of the three quarters without the cut-out cell. Now each quarter has exactly one cell taken, so each quarter is the same problem at a smaller size.'), { open: t(opening), q: String(q) })
            : fmt(bi('Каждая четверть разделена так же, на четыре части {q} × {q}, и в её центр положен уголок нового цвета. Положено уголков: {p}.', 'Each quarter is split the same way, into four {q} × {q} parts, with a piece of a new colour in its centre. Pieces placed: {p}.'), { q: String(q), p: String(placed) }),
      focus: level === n ? 'board' : 'centre',
      state: at(level),
    });
  }
  return frames;
}

/** One strong colour per level, far from the pale empty cells (UX report 31.12.2026, #1). */
export const TILE_CLASSES = ['m4-tile-0', 'm4-tile-1', 'm4-tile-2', 'm4-tile-3', 'm4-tile-4'];

export const trominoScene: Scene<TrominoState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m04.tromino',
  title: bi('Плитки уголками', 'Tiling with L-shaped pieces'),
  summary: bi(
    'На квадратной доске со стороной 2ⁿ вырезана одна клетка: она закрашена тёмным и обведена красной рамкой. Уголком называется фигура из трёх клеток в форме буквы Г, и цвет уголка показывает уровень, на котором его положили.',
    'A square board with side 2ⁿ has one cell cut out: it is dark with a red frame. A piece is an L-shaped figure of three cells, and the colour of a piece shows the level at which it was placed.',
  ),
  legend: [
    { cls: 'sw-m4-hole', text: bi('вырезанная клетка: тёмная, в красной рамке', 'the cut-out cell: dark, in a red frame') },
    { cls: 'sw-m4-cell', text: bi('клетка, которую ещё не покрыли', 'a cell not covered yet') },
    { cls: 'sw-m4-t0', text: bi('уголок первого уровня, в центре всей доски', 'the first-level piece, in the centre of the whole board') },
    { cls: 'sw-m4-t1', text: bi('уголки второго уровня', 'pieces of the second level') },
    { cls: 'sw-m4-t2', text: bi('уголки третьего уровня; дальше идут малиновый и бирюзовый', 'pieces of the third level; crimson and teal come next') },
  ],
  knobs: [
    { id: 'n', label: bi('Показатель n: сторона доски 2ⁿ', 'Exponent n: the board side is 2ⁿ'), kind: 'choice', default: '3', options: ['1', '2', '3', '4', '5'].map((x) => ({ id: x, label: bi(`${x} (${2 ** Number(x)} × ${2 ** Number(x)})`, `${x} (${2 ** Number(x)} × ${2 ** Number(x)})`) })) },
    {
      id: 'hole',
      label: bi('Где вырезана клетка', 'Where the cell is cut out'),
      kind: 'choice',
      default: 'corner',
      options: [
        { id: 'corner', label: bi('в углу', 'in a corner') },
        { id: 'inner', label: bi('внутри', 'inside') },
        { id: 'edge', label: bi('у края', 'at an edge') },
      ],
    },
  ],
  asks: [
    {
      id: 'count',
      prompt: bi('Первый уголок уже лежит в центре. Сколько уголков понадобится, чтобы покрыть всю доску 8 × 8 с одной вырезанной клеткой?', 'The first piece already lies in the centre. How many pieces will it take to cover the whole 8 × 8 board with one cell cut out?'),
      options: [
        { id: '21', text: bi('21', '21') },
        { id: '16', text: bi('16', '16') },
        { id: '22', text: bi('22', '22') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'level-2' && String(p.n) === '3',
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Клеток остаётся 64 − 1 = 63, а уголок закрывает три, поэтому уголков 63 / 3 = 21. Модель кладёт один уголок в центр и по пять уголков в каждую четверть 4 × 4.', '64 − 1 = 63 cells remain, and a piece covers three, so there are 63 / 3 = 21 pieces. The model places them as 1 in the centre and 5 in each 4 × 4 quarter.'),
    },
  ],
  cards: {
    board: { title: bi('Доска', 'The board'), what: bi('Доска представляет собой квадрат со стороной 2ⁿ. Утверждение P(n): такую доску с любой одной вырезанной клеткой можно покрыть уголками.', 'A square with side 2ⁿ. The statement P(n): such a board with any one cell cut out can be covered by pieces.'), who: bi('Размер задаёт ручка «Показатель n».', 'The knob Exponent n sets the size.'), whoLabel: bi('Что управляет', 'What controls it') },
    hole: { title: bi('Вырезанная клетка', 'The cut-out cell'), what: bi('Эту клетку покрывать не нужно. Доказательство работает для любого её места, поэтому в четвертях она может оказаться где угодно.', 'The cell that need not be covered. The proof works for any place of it, so in the quarters it may end up anywhere.'), who: bi('Ручка «Где вырезана клетка».', 'The knob Where the cell is cut out.'), whoLabel: bi('Что управляет', 'What controls it') },
    centre: { title: bi('Уголок в центре', 'The piece in the centre'), what: bi('Уголок в центре занимает по одной клетке в трёх четвертях, где нет вырезанной клетки. После него в каждой четверти ровно одна клетка занята, и к каждой применимо P(n − 1).', 'It takes one cell in each of the three quarters without the cut-out cell. After it every quarter has exactly one cell taken, and P(n − 1) applies to each.'), who: bi('Модель кладёт такой уголок на каждом уровне.', 'The model places one at each level.'), whoLabel: bi('Кто кладёт', 'Who places it') },
    count: { title: bi('Счётчик уголков', 'The piece counter'), what: bi('Счётчик показывает, сколько уголков уже положено. Сколько их нужно всего, он показывает в конце раскладки: (4ⁿ − 1)/3.', 'How many pieces are placed so far. At the end of the tiling it also shows how many are needed in all: (4ⁿ − 1)/3.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  size: (n) => (n ? { w: 380, h: 420 } : { w: 760, h: 380 }),
  run: (p) => trominoRun(p),
  draw(g, f, v) {
    const s = f.state, narrow = v.narrow;
    const side = 2 ** s.n;
    const B = 320;
    const cell = B / side;
    const x0 = narrow ? 30 : 40, y0 = narrow ? 70 : 30;
    const board = el('board', trominoScene, f.focus === 'board' ? 'dx-focus' : '');
    // The empty cells are drawn one by one, pale, so a covered cell never looks like an empty one.
    for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) board.append(rect(x0 + c * cell, y0 + r * cell, cell, cell, 'm4-cell', 0));
    const edges: SVGElement[] = [];
    for (const p of s.pieces) {
      if (p.depth >= s.level) continue;
      // The pieces of the last level each fill a 2 × 2 block and touch one another, so every other
      // block is a lighter shade of the level colour, like a chessboard (persona rerun, 01.01.2027).
      const [r0, c0] = p.cells.reduce(([a, b], [r, c]) => [Math.min(a, r), Math.min(b, c)], [side, side]);
      const alt = p.depth === s.n - 1 && s.n > 1 && (Math.floor(r0 / 2) + Math.floor(c0 / 2)) % 2 === 1;
      const cls = `${TILE_CLASSES[Math.min(p.depth, TILE_CLASSES.length - 1)]}${alt ? ' m4-tile-alt' : ''}`;
      const grp = el(p.depth === s.level - 1 && s.level < s.n ? 'centre' : 'board', trominoScene, '');
      for (const [r, c] of p.cells) grp.append(rect(x0 + c * cell, y0 + r * cell, cell, cell, cls, 0));
      // The outline of the whole L: an edge of a cell is drawn where the neighbour is not part of the same piece,
      // so pieces of one colour still read as separate L shapes.
      const has = (r: number, c: number) => p.cells.some(([a, b]) => a === r && b === c);
      const d: string[] = [];
      for (const [r, c] of p.cells) {
        const X = x0 + c * cell, Y = y0 + r * cell;
        if (!has(r - 1, c)) d.push(`M${X} ${Y}h${cell}`);
        if (!has(r + 1, c)) d.push(`M${X} ${Y + cell}h${cell}`);
        if (!has(r, c - 1)) d.push(`M${X} ${Y}v${cell}`);
        if (!has(r, c + 1)) d.push(`M${X + cell} ${Y}v${cell}`);
      }
      edges.push(path(d.join(''), 'm4-tile-edge'));
      board.append(grp);
    }
    // The outlines go over all the fills, so a later piece does not paint over an earlier piece's edge.
    for (const e of edges) board.append(e);
    if (s.level < s.n) {
      const q = 2 ** (s.n - s.level);
      for (let k = q; k < side; k += q) {
        board.append(line([x0 + k * cell, y0], [x0 + k * cell, y0 + B], 'wire-dash'));
        board.append(line([x0, y0 + k * cell], [x0 + B, y0 + k * cell], 'wire-dash'));
      }
    }
    g.append(board);
    g.append(el('hole', trominoScene, f.focus === 'hole' ? 'dx-focus' : '', rect(x0 + s.hole[1] * cell + 1.5, y0 + s.hole[0] * cell + 1.5, cell - 3, cell - 3, 'm4-hole', 1)));
    const cx = narrow ? x0 : x0 + B + 40, cy = narrow ? 30 : y0 + 30;
    // The total stays hidden until the board is covered: the model asks for it on the way (UX report, #13).
    const finished = s.level >= s.n;
    const counter = finished
      ? fmt(bi('уголков: {p} из {t}', 'pieces: {p} of {t}'), { p: String(s.placed), t: String(s.total) })
      : fmt(bi('уголков положено: {p}', 'pieces placed: {p}'), { p: String(s.placed) });
    g.append(el('count', trominoScene, '', text(cx, cy, t(counter), 'dx-big')));
    if (!narrow) {
      g.append(text(cx, cy + 34, t(fmt(bi('доска {s} × {s}, клеток без вырезанной: {c}', 'board {s} × {s}, cells without the cut-out one: {c}'), { s: String(side), c: String(side * side - 1) })), 'dx-small', 340));
      if (finished) g.append(text(cx, cy + 60, t(fmt(bi('всего уголков: (4ⁿ − 1)/3 = {t}', 'pieces in all: (4ⁿ − 1)/3 = {t}'), { t: String(s.total) })), 'dx-small dx-mono'));
    }
  },
  delta(_prev, next, c) {
    const b = next[next.length - 1]?.state;
    // The size alone: the number of pieces is the answer to the question under the model.
    if (c.kind === 'param' && b) return c.id === 'n'
      ? fmt(bi('Теперь доска имеет размер {s} × {s}, и модель начала раскладку заново с первого уголка.', 'The board is now {s} × {s}, and the model has started the tiling again from the first piece.'), { s: String(2 ** b.n) })
      : bi('Вырезанная клетка переехала, и модель начала раскладку заново: центральный уголок теперь занимает другие клетки.', 'The cut-out cell has moved, and the model has started the tiling again: the centre piece now takes other cells.');
    return null;
  },
  // A new board starts from its first level, which is already on screen.
  jump: () => 0,
  done: bi('Поставьте n = 5 и вырежьте клетку внутри: та же схема из четырёх четвертей и уголка в центре покрывает доску 32 × 32 тремястами сорока одним уголком.', 'Set n = 5 and cut a cell out inside: the same scheme of four quarters and a piece in the centre covers the 32 × 32 board with three hundred and forty-one pieces.'),
};
