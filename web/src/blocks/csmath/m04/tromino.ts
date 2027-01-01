// csmath.m04.tromino — «Плитки уголками» (lesson 4.1). A 2ⁿ × 2ⁿ board with
// one cell cut out is tiled by L-shaped pieces of three cells. The run goes
// level by level: the board splits into four quarters, one piece goes in
// the centre so that each quarter has exactly one cell taken, and every
// quarter becomes the same problem of size 2ⁿ⁻¹. It is the inductive step
// over n made visible.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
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
  const frames: Frame<TrominoState>[] = [
    {
      id: 'start',
      caption: fmt(bi('Перед вами доска {s} × {s}, из которой вырезана одна клетка. Все остальные клетки нужно без наложений покрыть уголками из трёх клеток. Число этих клеток {c} делится на 3, но из этого ещё не следует, что доску можно покрыть.', 'A {s} × {s} board with one cell cut out. The other {c} cells must be covered by L-shaped pieces of three cells without overlaps. {c} is divisible by 3, but that alone does not mean the board can be covered.'), { s: String(size), c: String(size * size - 1) }),
      focus: 'hole',
      state: at(0),
    },
  ];
  for (let level = 1; level <= n; level++) {
    const q = 2 ** (n - level);
    const first = level === 1;
    frames.push({
      id: level === n ? 'done' : `level-${level}`,
      caption:
        level === n
          ? fmt(bi('Четверти дошли до размера 2 × 2 с одной занятой клеткой, и каждую закрывает один уголок. Доска покрыта полностью, и число уголков равно {t}. Каждый уровень сводил задачу размера 2ᵏ к четырём задачам размера 2ᵏ⁻¹, а задача 1 × 1 решена сразу: это и есть индукция по n.', 'The quarters have shrunk to 2 × 2 with one cell taken, and one piece closes each of them. The board is covered by {t} pieces. Every level reduced a problem of size 2ᵏ to four problems of size 2ᵏ⁻¹, and the 1 × 1 problem is solved at once: this is induction on n.'), { t: String(total) })
          : first
            ? fmt(bi('Доска делится на четыре четверти {q} × {q}. Вырезанная клетка лежит в одной из них, а в центр кладётся уголок, который занимает по клетке в трёх остальных. Теперь в каждой четверти ровно одна занятая клетка, так что каждая четверть представляет ту же задачу меньшего размера.', 'The board splits into four {q} × {q} quarters. The cut-out cell lies in one of them, and a piece goes in the centre taking one cell in each of the other three. Now each quarter has exactly one cell taken: it is the same problem at a smaller size.'), { q: String(q) })
            : fmt(bi('Каждая четверть делится так же: на четыре части {q} × {q}, а в её центр кладётся уголок. Число положенных уголков дошло до {p}.', 'Each quarter splits the same way: into four {q} × {q} parts and a piece in the centre. There are {p} pieces now.'), { q: String(q), p: String(pieces.filter((x) => x.depth < level).length) }),
      focus: level === n ? 'board' : 'centre',
      state: at(level),
    });
  }
  return frames;
}

const DEPTH_CLS = ['fill-warn', 'fill-ok', 'box-proc', 'sheet-upper', 'sheet'];

export const trominoScene: Scene<TrominoState> = {
  id: 'csmath.m04.tromino',
  title: bi('Плитки уголками', 'Tiling with L-shaped pieces'),
  summary: bi(
    'На квадратной доске со стороной 2ⁿ вырезана одна клетка, она обведена красным. Уголком называется фигура из трёх клеток в форме буквы Г. Модель кладёт уголки уровень за уровнем: цвет уголка показывает уровень, на котором его положили, а тонкие линии делят доску на четверти текущего уровня.',
    'A square board with side 2ⁿ and one cell cut out (outlined in red). A piece is an L-shaped figure of three cells. The model places pieces level by level: the colour of a piece shows the level at which it was placed, and thin lines split the board into the quarters of the current level.',
  ),
  legend: [
    { cls: 'sw-err', text: bi('вырезанная клетка', 'the cut-out cell') },
    { cls: 'sw-warn', text: bi('уголок первого уровня, в центре всей доски', 'the first-level piece, in the centre of the whole board') },
    { cls: 'sw-ok', text: bi('уголки следующих уровней', 'pieces of the following levels') },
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
      prompt: bi('Сколько уголков понадобится для доски 8 × 8 с одной вырезанной клеткой?', 'How many pieces does an 8 × 8 board with one cell cut out need?'),
      options: [
        { id: '21', text: bi('21', '21') },
        { id: '16', text: bi('16', '16') },
        { id: '22', text: bi('22', '22') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'level-1' && String(p.n) === '3',
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Клеток остаётся 64 − 1 = 63, а уголок закрывает три, поэтому уголков 63 / 3 = 21. Модель кладёт один уголок в центр и по пять уголков в каждую четверть 4 × 4.', '64 − 1 = 63 cells remain, and a piece covers three, so there are 63 / 3 = 21 pieces. The model places them as 1 in the centre and 5 in each 4 × 4 quarter.'),
    },
  ],
  cards: {
    board: { title: bi('Доска', 'The board'), what: bi('Доска представляет собой квадрат со стороной 2ⁿ. Утверждение P(n): такую доску с любой одной вырезанной клеткой можно покрыть уголками.', 'A square with side 2ⁿ. The statement P(n): such a board with any one cell cut out can be covered by pieces.'), who: bi('Размер задаёт ручка «Показатель n».', 'The knob Exponent n sets the size.'), whoLabel: bi('Что управляет', 'What controls it') },
    hole: { title: bi('Вырезанная клетка', 'The cut-out cell'), what: bi('Эту клетку покрывать не нужно. Доказательство работает для любого её места, поэтому в четвертях она может оказаться где угодно.', 'The cell that need not be covered. The proof works for any place of it, so in the quarters it may end up anywhere.'), who: bi('Ручка «Где вырезана клетка».', 'The knob Where the cell is cut out.'), whoLabel: bi('Что управляет', 'What controls it') },
    centre: { title: bi('Уголок в центре', 'The piece in the centre'), what: bi('Уголок в центре занимает по одной клетке в трёх четвертях, где нет вырезанной клетки. После него в каждой четверти ровно одна клетка занята, и к каждой применимо P(n − 1).', 'It takes one cell in each of the three quarters without the cut-out cell. After it every quarter has exactly one cell taken, and P(n − 1) applies to each.'), who: bi('Модель кладёт такой уголок на каждом уровне.', 'The model places one at each level.'), whoLabel: bi('Кто кладёт', 'Who places it') },
    count: { title: bi('Счётчик уголков', 'The piece counter'), what: bi('Счётчик показывает, сколько уголков уже положено и сколько нужно всего: (4ⁿ − 1)/3.', 'How many pieces are placed and how many are needed in all: (4ⁿ − 1)/3.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  size: (n) => (n ? { w: 380, h: 420 } : { w: 760, h: 380 }),
  run: (p) => trominoRun(p),
  draw(g, f, v) {
    const s = f.state, narrow = v.narrow;
    const side = 2 ** s.n;
    const B = narrow ? 320 : 320;
    const cell = B / side;
    const x0 = narrow ? 30 : 40, y0 = narrow ? 70 : 30;
    const board = el('board', trominoScene, f.focus === 'board' ? 'dx-focus' : '', rect(x0, y0, B, B, 'sheet', 0));
    for (const p of s.pieces) {
      if (p.depth >= s.level) continue;
      const cls = DEPTH_CLS[Math.min(p.depth, DEPTH_CLS.length - 1)];
      const grp = el(p.depth === s.level - 1 ? 'centre' : 'board', trominoScene, '');
      for (const [r, c] of p.cells) grp.append(rect(x0 + c * cell + 0.5, y0 + r * cell + 0.5, cell - 1, cell - 1, `box ${cls}`, 1));
      board.append(grp);
    }
    if (s.level < s.n) {
      const q = 2 ** (s.n - s.level);
      for (let k = q; k < side; k += q) {
        board.append(line([x0 + k * cell, y0], [x0 + k * cell, y0 + B], 'wire-dash'));
        board.append(line([x0, y0 + k * cell], [x0 + B, y0 + k * cell], 'wire-dash'));
      }
    }
    g.append(board);
    g.append(el('hole', trominoScene, f.focus === 'hole' ? 'dx-focus' : '', rect(x0 + s.hole[1] * cell + 0.5, y0 + s.hole[0] * cell + 0.5, cell - 1, cell - 1, 'box box-err', 1)));
    const cx = narrow ? x0 : x0 + B + 40, cy = narrow ? 30 : y0 + 30;
    g.append(el('count', trominoScene, '', text(cx, cy, t(fmt(bi('уголков: {p} из {t}', 'pieces: {p} of {t}'), { p: String(s.placed), t: String(s.total) })), 'dx-big')));
    if (!narrow) {
      g.append(text(cx, cy + 34, t(fmt(bi('доска {s} × {s}, клеток без вырезанной: {c}', 'board {s} × {s}, cells without the cut-out one: {c}'), { s: String(side), c: String(side * side - 1) })), 'dx-small', 340));
      g.append(text(cx, cy + 60, t(bi('всего уголков: (4ⁿ − 1)/3', 'pieces in all: (4ⁿ − 1)/3')), 'dx-small dx-mono'));
    }
  },
  delta(prev, next, c) {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (c.kind === 'param' && b) return fmt(bi('Теперь доска имеет размер {s} × {s}, и уголков понадобится {t}.', 'The board is now {s} × {s}: it needs {t} pieces.'), { s: String(2 ** b.n), t: String(b.total) });
    void a;
    return null;
  },
  done: bi('Поставьте n = 5 и вырежьте клетку внутри: та же схема из четырёх четвертей и уголка в центре покрывает доску 32 × 32 тремястами сорока одним уголком.', 'Set n = 5 and cut a cell out inside: the same scheme of four quarters and a piece in the centre covers the 32 × 32 board with three hundred and forty-one pieces.'),
};
