// csmath.m08.galton — «Доска Гальтона» (lesson 8.3). A board of nails: a
// ball turns left or right on every nail. On every nail the model writes how
// many paths lead to it from the top, row by row, and that is Pascal's
// triangle; then it draws every path to the chosen cell at the bottom. The
// break lets a ball also fall straight down, and the rule «sum of the two
// above» stops holding.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { binom, galtonCounts } from './logic';
import '../csmath.css';
import './m08.css';

export interface GaltonState {
  rows: number;
  /** Rows written so far. */
  shown: number;
  counts: number[][];
  cell: number;
  paths: boolean;
  straight: boolean;
}

export function galtonParams(p: Params, broken: Set<string>): { rows: number; cell: number; straight: boolean } {
  const rows = Math.max(1, Math.min(8, Math.round(Number(p.rows ?? 4))));
  const straight = broken.has('straight');
  const cell = Math.max(0, Math.min(straight ? 2 * rows : rows, Math.round(Number(p.cell ?? 1))));
  return { rows, cell, straight };
}

export function galtonRun(p: Params, broken: Set<string>): Frame<GaltonState>[] {
  const { rows, cell, straight } = galtonParams(p, broken);
  const counts = galtonCounts(rows, straight);
  const st = (shown: number, paths = false): GaltonState => ({ rows, shown, counts, cell, paths, straight });
  const frames: Frame<GaltonState>[] = [{
    id: 'top',
    caption: bi('Шарик входит сверху и попадает на верхний гвоздь. До него ведёт один путь, поэтому на гвозде написано 1.', 'A ball enters at the top and hits the top nail. One path leads to it, so the nail says 1.'),
    focus: 'board',
    state: st(0),
  }];
  for (let r = 1; r <= rows; r++) {
    const row = counts[r].join(', ');
    frames.push({
      id: `row-${r}`,
      caption: straight
        ? fmt(bi('Ряд {r}: шарик может уйти влево, вправо или упасть прямо, поэтому в гвоздь приходят пути от трёх гвоздей над ним: {row}.', 'Row {r}: a ball can go left, right or straight down, so paths come into a nail from three nails above it: {row}.'), { r: String(r), row })
        : r === 1
          ? bi('Ряд 1: с верхнего гвоздя шарик уходит влево или вправо, и к каждому из двух гвоздей ведёт один путь.', 'Row 1: from the top nail the ball goes left or right, and one path leads to each of the two nails.')
          : fmt(bi('Ряд {r}: в гвоздь можно прийти только с двух гвоздей над ним, поэтому число путей к нему — сумма двух чисел над ним: {row}.', 'Row {r}: a nail can be reached only from the two nails above it, so the number of paths to it is the sum of the two numbers above: {row}.'), { r: String(r), row }),
      focus: 'board',
      state: st(r),
    });
  }
  const n = counts[rows][cell];
  frames.push({
    id: 'paths',
    caption: straight
      ? fmt(bi('Число путей к ячейке {c} равно {n}. Это уже не треугольник Паскаля: каждое число здесь — сумма трёх чисел над ним.', '{n} paths lead to cell {c}. This is no longer Pascal’s triangle: every number here is the sum of three numbers above it.'), { c: String(cell), n: String(n) })
      : fmt(bi('Число путей к ячейке {c} равно {n}. Путь состоит из {r} {rt}, и вправо из них ведут {c}, поэтому путей столько, сколько способов выбрать {c} {ct} из {r}: C({r}, {c}) = {n}.', '{n} paths lead to cell {c}. A path is {r} turns, {c} of them to the right, so there are as many paths as ways to choose {c} turns out of {r}: C({r}, {c}) = {n}.'), { c: String(cell), n: String(n), r: String(rows), rt: pluralRu(rows, ['поворота', 'поворотов', 'поворотов']), ct: pluralRu(cell, ['поворот', 'поворота', 'поворотов']) }),
    focus: 'paths',
    state: st(rows, true),
  });
  return frames;
}

/** Every path to bin `cell` as a list of nail indices per row. */
function pathsTo(rows: number, cell: number, cap = 80): number[][] {
  const out: number[][] = [];
  const rec = (acc: number[], r: number, pos: number) => {
    if (out.length >= cap) return;
    if (r === rows) { if (pos === cell) out.push(acc.slice()); return; }
    for (const d of [0, 1]) if (pos + d <= cell && pos + d >= cell - (rows - r - 1)) { acc.push(pos + d); rec(acc, r + 1, pos + d); acc.pop(); }
  };
  rec([0], 0, 0);
  return out;
}

export const galtonScene: Scene<GaltonState> = {
  id: 'csmath.m08.galton',
  title: bi('Доска Гальтона', 'The Galton board'),
  summary: bi(
    'Доска с рядами гвоздей. На каждом гвозде шарик поворачивает влево или вправо. Число на гвозде — сколько путей ведёт к нему сверху. Внизу ячейки, и линии показывают все пути к выбранной ячейке.',
    'A board with rows of nails. On every nail a ball turns left or right. The number on a nail is how many paths lead to it from the top. The cells are at the bottom, and the lines show every path to the chosen cell.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('ряд, записанный последним', 'the row written last') },
    { cls: 'sw-ok', text: bi('выбранная ячейка и пути к ней', 'the chosen cell and the paths to it') },
    { cls: 'sw-err', text: bi('шарик может упасть прямо (при поломке)', 'a ball can fall straight down (with the break)') },
  ],
  knobs: [
    { id: 'rows', label: bi('Рядов гвоздей', 'Rows of nails'), kind: 'range', default: 4, min: 1, max: 8, step: 1 },
    { id: 'cell', label: bi('Ячейка внизу (считая слева от 0)', 'Cell at the bottom (counted from 0 on the left)'), kind: 'range', default: 1, min: 0, max: 8, step: 1 },
  ],
  breaks: [{ id: 'straight', label: bi('Шарик может пролететь гвоздь прямо, а не только влево или вправо', 'A ball can pass a nail straight down, not only left or right') }],
  breakTitle: bi('Сломайте доску', 'Break the board'),
  asks: [
    {
      id: 'row5',
      prompt: bi('Сейчас нижний ряд — 1, 4, 6, 4, 1. Какие числа модель напишет в следующем ряду?', 'The bottom row is now 1, 4, 6, 4, 1. Which numbers will the model write in the next row?'),
      options: [{ id: 'pascal', text: bi('1, 5, 10, 10, 5, 1', '1, 5, 10, 10, 5, 1') }, { id: 'plus', text: bi('1, 5, 7, 7, 5, 1', '1, 5, 7, 7, 5, 1') }, { id: 'same', text: bi('1, 4, 6, 6, 4, 1', '1, 4, 6, 6, 4, 1') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'rows' && Number(c.value) === 5 && Number(p.rows ?? 4) === 4 && !broken?.has('straight'),
      resolve: (f) => (f[f.length - 1].state.counts[5]?.join(',') === '1,5,10,10,5,1' ? 'pascal' : 'plus'),
      why: bi('В гвоздь приходят только с двух гвоздей над ним: 1 + 4 = 5, 4 + 6 = 10, 6 + 4 = 10, 4 + 1 = 5, а по краям один путь.', 'A nail is reached only from the two nails above it: 1 + 4 = 5, 4 + 6 = 10, 6 + 4 = 10, 4 + 1 = 5, and one path at the edges.'),
    },
  ],
  cards: {
    board: { title: bi('Гвозди и числа', 'Nails and numbers'), what: bi('Число на гвозде — сколько разных путей ведёт к нему от верхнего гвоздя. Каждое число равно сумме двух над ним.', 'The number on a nail is how many different paths lead to it from the top nail. Each number is the sum of the two above it.'), who: bi('Ручка «Рядов гвоздей».', 'The Rows of nails knob.'), whoLabel: bi('Что управляет', 'What controls it') },
    paths: { title: bi('Пути к ячейке', 'Paths to a cell'), what: bi('Путь в ячейку c через r рядов — это r поворотов, из которых c вправо. Таких путей столько, сколько способов выбрать c поворотов из r.', 'A path to cell c through r rows is r turns, c of them to the right. There are as many such paths as ways to choose c turns out of r.'), who: bi('Ручка «Ячейка внизу».', 'The Cell at the bottom knob.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  firstTouch: 'knob-rows',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 400 } : { w: 760, h: 400 }),
  run: galtonRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760;
    const widest = s.straight ? 2 * s.rows + 1 : s.rows + 1;
    const dx = Math.min(nw ? 42 : 60, (W - 40) / widest);
    const dy = Math.min(42, 320 / Math.max(s.rows, 1));
    const cx = W / 2, y0 = 26;
    const pos = (r: number, i: number): [number, number] => {
      const width = s.straight ? 2 * r + 1 : r + 1;
      return [cx + (i - (width - 1) / 2) * dx, y0 + r * dy];
    };
    const board = el('board', galtonScene, f.focus === 'board' ? 'dx-focus' : '');
    const pathsG = el('paths', galtonScene, f.focus === 'paths' ? 'dx-focus' : '');
    if (s.paths && !s.straight)
      for (const pth of pathsTo(s.rows, s.cell)) pathsG.append(path(pth.map((i, r) => `${r ? 'L' : 'M'}${pos(r, i)[0]},${pos(r, i)[1]}`).join(' '), 'm8-path'));
    g.append(pathsG);
    for (let r = 0; r <= s.shown; r++) {
      s.counts[r].forEach((v2, i) => {
        const [x, y] = pos(r, i);
        const label = String(v2);
        const w = Math.max(20, label.length * 8 + 8);
        const pick = s.paths && r === s.rows && i === s.cell;
        board.append(rect(x - w / 2, y - 10, w, 20, pick ? 'box box-ok' : r === s.shown && !s.paths ? (s.straight ? 'box box-err' : 'box box-warn') : 'cm-sq-a', 10));
        board.append(text(x, y + 4, label, 'dx-small dx-mono', 0, 'middle'));
      });
    }
    // The nails of the rows not yet written are drawn as dots, so the board is never empty.
    for (let r = s.shown + 1; r <= s.rows; r++) {
      const width = s.straight ? 2 * r + 1 : r + 1;
      for (let i = 0; i < width; i++) { const [x, y] = pos(r, i); board.append(rect(x - 3, y - 3, 6, 6, 'cm-sq-b', 3)); }
    }
    g.append(board);
    const total = s.counts[s.shown].reduce((a, b) => a + b, 0);
    const ty = y0 + s.rows * dy + 36;
    g.append(text(16, ty, t(fmt(bi('путей до ряда {r}: {t}', 'paths to row {r}: {t}'), { r: String(s.shown), t: String(total) })), 'dx-small'));
    if (s.paths) g.append(text(nw ? 16 : W / 2, ty + (nw ? 22 : 0), t(fmt(bi('к ячейке {c}: {n}', 'to cell {c}: {n}'), { c: String(s.cell), n: String(s.counts[s.rows][s.cell]) })), 'dx-big'));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return s.straight
      ? fmt(bi('Рядов {r}, и число путей к ячейке {c} равно {n}.', '{r} rows; {n} paths lead to cell {c}.'), { r: String(s.rows), c: String(s.cell), n: String(s.counts[s.rows][s.cell]) })
      : fmt(bi('Рядов {r}, и число путей к ячейке {c} равно C({r}, {c}) = {n}.', '{r} rows; C({r}, {c}) = {n} paths lead to cell {c}.'), { r: String(s.rows), c: String(s.cell), n: String(binom(s.rows, s.cell)) });
  },
  done: bi('Сложите числа любого ряда: получится степень двойки, потому что каждый из r поворотов — один из двух. Потом включите поломку и посмотрите, как правило «сумма двух над ним» превращается в «сумму трёх».', 'Add up the numbers of any row: you get a power of two, because each of the r turns is one of two. Then turn the break on and see how the rule “the sum of the two above” turns into “the sum of three”.'),
};
