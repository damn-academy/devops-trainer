// csmath.m04.fifteen — «Головоломка 15» (lesson 4.4). The board starts in
// the position with 14 and 15 swapped. The learner slides tiles into the
// blank; the model counts the inversions (pairs of tiles out of order, read
// row by row) and the row of the blank. A horizontal move changes neither; a
// vertical one changes both by an odd amount, so (inversions + blank row)
// mod 2 never changes. The solved board has 0 and this one has 1, so it cannot be solved.
// The history card follows MCS problem 6.7, Johnson and Story (1879) and the
// account of Slocum and Sonneveld as told by JSTOR Daily.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Act, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { blankRow, inversions, LOYD, parity15, slide, SOLVED, type Board15 } from './logic';

export interface FifteenState {
  board: Board15;
  inv: number;
  row: number;
  parity: number;
  /** The tile that moved in this frame. */
  moved: number | null;
}

type Dir = 'up' | 'down' | 'left' | 'right';
/** The tile that slides into the blank: from below the blank when the tile moves up, and so on. */
const FROM: Record<Dir, [number, number]> = { up: [1, 0], down: [-1, 0], left: [0, 1], right: [0, -1] };
const NAMES: Record<Dir, ReturnType<typeof bi>> = {
  up: bi('Фишку снизу — вверх', 'Tile below: up'),
  down: bi('Фишку сверху — вниз', 'Tile above: down'),
  left: bi('Фишку справа — влево', 'Tile on the right: left'),
  right: bi('Фишку слева — вправо', 'Tile on the left: right'),
};

export function tileFor(b: Board15, d: Dir): number | null {
  const z = b.indexOf(0), r = Math.floor(z / 4) + FROM[d][0], c = (z % 4) + FROM[d][1];
  return r < 0 || r > 3 || c < 0 || c > 3 ? null : b[r * 4 + c];
}

const stateOf = (board: Board15, moved: number | null): FifteenState => ({ board, inv: inversions(board), row: blankRow(board), parity: parity15(board), moved });

export function fifteenRun(p: Params): Frame<FifteenState>[] {
  let board = (p.start === 'solved' ? SOLVED : LOYD).slice();
  const s0 = stateOf(board, null);
  const frames: Frame<FifteenState>[] = [
    {
      id: 'start',
      caption:
        p.start === 'solved'
          ? fmt(bi('Головоломка собрана: беспорядков {i}, пустая клетка стоит в строке {r}, и сумма {i} + {r} чётна. Сделайте несколько ходов и посмотрите, как меняется счётчик.', 'The solved puzzle: {i} inversions, the blank in row {r}, the sum {i} + {r} is even. Make a few moves and watch the counter.'), { i: String(s0.inv), r: String(s0.row) })
          : fmt(bi('Все фишки стоят на своих местах, кроме переставленных 14 и 15. Пара (15, 14) стоит не по порядку, и это единственный беспорядок. Пустая клетка находится в строке {r}, и сумма 1 + {r} = {s} нечётна, а у собранной головоломки она чётна.', 'Everything is in place except 14 and 15: they are swapped. The pair (15, 14) is out of order: that is one inversion. The blank is in row {r}, and the sum 1 + {r} = {s} is odd, while for the solved puzzle it is even.'), { r: String(s0.row), s: String(1 + s0.row) }),
      focus: 'counter',
      state: s0,
    },
  ];
  const moves = String(p.path ?? '').split(',').filter(Boolean) as Dir[];
  moves.forEach((d, i) => {
    const tile = tileFor(board, d);
    if (tile === null) {
      frames.push({ id: `move-${i}`, caption: bi('С этой стороны от пустой клетки фишки нет, поэтому ход не сделан.', 'There is no tile on that side of the blank, so the move was not made.'), focus: 'blank', state: stateOf(board, null) });
      return;
    }
    const before = stateOf(board, null);
    board = slide(board, tile);
    const after = stateOf(board, tile);
    const vertical = d === 'up' || d === 'down';
    frames.push({
      id: `move-${i}`,
      caption: vertical
        ? fmt(bi('Фишка {t} сдвинулась по вертикали и обогнала в порядке чтения три фишки: беспорядков стало {i} вместо {i0}, на нечётное число больше или меньше. Пустая клетка перешла из строки {r0} в соседнюю строку {r}. Сумма изменилась на чётное число, и её чётность осталась прежней: {p}.', 'Tile {t} moved vertically and passed three tiles in reading order: there are now {i} inversions instead of {i0}, an odd number more or fewer. The blank went to the next row, {r0} → {r}. The sum changed by an even number, and its parity stayed the same: {p}.'), { t: String(tile), i: String(after.inv), i0: String(before.inv), r0: String(before.row), r: String(after.row), p: after.parity ? t(bi('нечётна', 'odd')) : t(bi('чётна', 'even')) })
        : fmt(bi('Фишка {t} сдвинулась по горизонтали. Порядок фишек при чтении по строкам не изменился, беспорядков по-прежнему {i}, и пустая клетка осталась в строке {r}. Чётность суммы та же: {p}.', 'Tile {t} moved horizontally. The order of the tiles read row by row did not change, there are still {i} inversions, and the blank stayed in row {r}. The parity of the sum is the same: {p}.'), { t: String(tile), i: String(after.inv), r: String(after.row), p: after.parity ? t(bi('нечётна', 'odd')) : t(bi('чётна', 'even')) }),
      focus: 'counter',
      state: after,
    });
  });
  return frames;
}

const move = (d: Dir): Act => ({ id: d, label: NAMES[d], apply: (p) => ({ ...p, path: [...String(p.path ?? '').split(',').filter(Boolean), d].slice(-60).join(',') }) });

export const fifteenScene: Scene<FifteenState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m04.fifteen',
  title: bi('Головоломка «15»', 'The 15 puzzle'),
  summary: bi(
    'В рамке 4 × 4 стоят пятнадцать фишек и есть одна пустая клетка; соседняя с ней фишка может в неё сдвинуться. Справа счётчик показывает число беспорядков (пар фишек, которые при чтении по строкам стоят не по возрастанию), номер строки пустой клетки сверху и чётность их суммы.',
    'A 4 × 4 frame with fifteen tiles and one blank square; a tile next to the blank may slide into it. On the right is the counter: the number of inversions (pairs of tiles that are not in increasing order when read row by row), the row of the blank counted from the top, and the parity of their sum.',
  ),
  legend: [
    { cls: 'sw-idle', text: bi('фишка', 'a tile') },
    { cls: 'sw-warn', text: bi('пустая клетка', 'the blank') },
    { cls: 'sw-err', text: bi('фишки 14 и 15, переставленные в начале', 'tiles 14 and 15, swapped at the start') },
    { cls: 'sw-ok', text: bi('фишка, которая сдвинулась последней', 'the tile that moved last') },
  ],
  knobs: [
    {
      id: 'start',
      label: bi('Начальная расстановка', 'Starting position'),
      kind: 'choice',
      default: 'loyd',
      options: [
        { id: 'loyd', label: bi('14 и 15 переставлены', '14 and 15 swapped') },
        { id: 'solved', label: bi('собранная', 'solved') },
      ],
    },
    { id: 'path', label: bi('Ходы', 'Moves'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [move('up'), move('down'), move('left'), move('right'), { id: 'reset', label: bi('Начать заново', 'Start again'), apply: (p) => ({ ...p, path: '' }) }],
  asks: [
    {
      id: 'parity',
      prompt: bi('Фишка сейчас сдвинется по вертикали. Что станет с чётностью суммы «беспорядки + строка пустой клетки»?', 'A tile is about to move vertically. What happens to the parity of the sum “inversions + row of the blank”?'),
      options: [
        { id: 'same', text: bi('Останется прежней', 'It stays the same') },
        { id: 'flip', text: bi('Сменится', 'It flips') },
        { id: 'depends', text: bi('Зависит от фишки', 'It depends on the tile') },
      ],
      trigger: (c, p) => c.kind === 'action' && (c.id === 'up' || c.id === 'down') && !String(p.path ?? '').split(',').some((x) => x === 'up' || x === 'down'),
      resolve: (f) => (f[f.length - 1].state.parity === f[0].state.parity ? 'same' : 'flip'),
      why: bi('Вертикальный ход переносит фишку через три другие в порядке чтения, и число беспорядков меняется на 1 или 3. Пустая клетка при этом переходит в соседнюю строку. Нечётное изменение плюс нечётное изменение дают чётное, поэтому чётность суммы не меняется ни от какого хода.', 'A vertical move carries a tile past three others in reading order, and the number of inversions changes by 1 or 3. The blank moves to the next row at the same time. An odd change plus an odd change is even, so no move changes the parity of the sum.'),
    },
  ],
  cards: {
    frame: { title: bi('Рамка и фишки', 'The frame and the tiles'), what: bi('Состоянием головоломки служит расстановка фишек, а переходом служит сдвиг соседней фишки в пустую клетку.', 'The state of the puzzle is the arrangement of the tiles. A transition is sliding a neighbouring tile into the blank.'), who: bi('Вы двигаете фишки кнопками.', 'You move the tiles with the buttons.'), whoLabel: bi('Кто двигает', 'Who moves them') },
    blank: { title: bi('Пустая клетка', 'The blank'), what: bi('Строка пустой клетки, считая сверху, входит в счётчик. Вертикальный ход меняет строку на единицу.', 'Its row, counted from the top, goes into the counter. A vertical move changes the row by one.'), who: bi('Пустая клетка перемещается при каждом ходе.', 'It moves with the moves.'), whoLabel: bi('Как меняется', 'How it changes') },
    counter: { title: bi('Счётчик беспорядков', 'The inversion counter'), what: bi('Беспорядком называется пара фишек, в которой фишка с большим номером стоит раньше фишки с меньшим, если читать по строкам. Сумма «беспорядки + строка пустой клетки» меняет величину, но не меняет чётность, поэтому чётность этой суммы служит инвариантом.', 'An inversion is a pair of tiles in which the larger stands before the smaller when read row by row. The sum “inversions + row of the blank” changes its value but not its parity: it is an invariant.'), who: bi('Модель пересчитывает его после каждого хода.', 'Recomputed after every move.'), whoLabel: bi('Кто считает', 'Who computes it') },
    history: {
      title: bi('История головоломки', 'The history of the puzzle'),
      what: bi(
        'Головоломка стала повальным увлечением в США на рубеже 1879 и 1880 годов: первые экземпляры продавались в Бостоне в декабре 1879 года, а к январю 1880 года головоломку выпускали фабрики игрушек по всей стране. Расстановку с переставленными 14 и 15 предлагали как задачу с призом; дантист Чарльз Певи обещал за её решение вставные зубы, а потом сто долларов. В декабре 1879 года У. Джонсон и У. Стори напечатали в American Journal of Mathematics две заметки, где доказали, что такую расстановку собрать нельзя. Сэма Лойда долго считали автором головоломки, но историки Джерри Слокум и Дик Сонневельд проследили её происхождение до Нойеса Чепмена и показали, что Лойд начал приписывать её себе только в 1891 году.',
        'The puzzle became a craze in the USA at the turn of 1879 and 1880: the first copies were sold in Boston in December 1879, and by January toy makers across the country were producing it. The position with 14 and 15 swapped was offered as a prize problem; the dentist Charles Pevey promised a set of teeth for solving it, and later a hundred dollars. In December 1879 W. W. Johnson and W. E. Story published two notes in the American Journal of Mathematics proving that this position cannot be solved. Sam Loyd was long taken for the puzzle’s inventor, but the historians Jerry Slocum and Dic Sonneveld traced its origin to Noyes Chapman and showed that Loyd began to claim it only in 1891.',
      ),
      who: bi('MCS, задача 6.7; Johnson W. W., Story W. E. Notes on the «15» Puzzle. American Journal of Mathematics 2:4 (1879), 397–404; JSTOR Daily о книге Слокума и Сонневельда «The 15 Puzzle».', 'MCS, problem 6.7; Johnson W. W., Story W. E. Notes on the “15” Puzzle. American Journal of Mathematics 2:4 (1879), 397–404; JSTOR Daily on Slocum and Sonneveld’s book The 15 Puzzle.'),
      whoLabel: bi('Источники', 'Sources'),
    },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 760, h: 330 }),
  run: (p) => fifteenRun(p),
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const cell = n ? 64 : 66;
    const x0 = n ? 62 : 40, y0 = 20;
    const frame = el('frame', fifteenScene, '', rect(x0 - 6, y0 - 6, cell * 4 + 12, cell * 4 + 12, 'sheet', 8));
    s.board.forEach((v2, i) => {
      if (v2 === 0) return;
      const x = x0 + (i % 4) * cell, y = y0 + Math.floor(i / 4) * cell;
      const cls = v2 === s.moved ? 'box box-ok' : v2 === 14 || v2 === 15 ? 'box box-err' : 'box box-proc';
      frame.append(rect(x + 3, y + 3, cell - 6, cell - 6, cls, 6), text(x + cell / 2, y + cell / 2 + 7, String(v2), 'dx-big dx-mono', 0, 'middle'));
    });
    g.append(frame);
    const z = s.board.indexOf(0);
    g.append(el('blank', fifteenScene, f.focus === 'blank' ? 'dx-focus' : '', rect(x0 + (z % 4) * cell + 3, y0 + Math.floor(z / 4) * cell + 3, cell - 6, cell - 6, 'box box-warn', 6)));
    const cx = n ? 20 : x0 + cell * 4 + 50, cy = n ? y0 + cell * 4 + 46 : y0 + 30;
    const c = el('counter', fifteenScene, f.focus === 'counter' ? 'dx-focus' : '');
    c.append(text(cx, cy, t(fmt(bi('беспорядков: {i}', 'inversions: {i}'), { i: String(s.inv) })), 'dx-big'));
    c.append(text(cx, cy + 30, t(fmt(bi('строка пустой клетки: {r}', 'row of the blank: {r}'), { r: String(s.row) })), 'dx-big'));
    c.append(text(cx, cy + 62, t(fmt(bi('сумма {s}: {p}', 'sum {s}: {p}'), { s: String(s.inv + s.row), p: s.parity ? t(bi('нечётная', 'odd')) : t(bi('чётная', 'even')) })), s.parity ? 'dx-big dx-errt' : 'dx-big'));
    c.append(text(cx, cy + 92, t(bi('у собранной головоломки сумма чётная', 'the solved puzzle has an even sum')), 'dx-small dx-muted', n ? 340 : 320));
    g.append(c);
    g.append(el('history', fifteenScene, '', text(cx, cy + (n ? 118 : 130), t(bi('щёлкните, чтобы прочитать историю головоломки', 'click to read the history of the puzzle')), 'dx-small', n ? 340 : 320)));
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'action' && c.id === 'reset') return bi('Фишки вернулись в начальную расстановку.', 'The tiles are back in the starting position.');
    if (c.kind === 'param' && c.id === 'start') return s.parity ? bi('Начальная расстановка теперь с переставленными 14 и 15: сумма нечётна.', 'The starting position now has 14 and 15 swapped: the sum is odd.') : bi('Начальная расстановка теперь собранная: сумма чётна.', 'The starting position is now the solved one: the sum is even.');
    if (c.kind === 'action') return fmt(bi('Теперь беспорядков {i}, пустая клетка стоит в строке {r}, а чётность суммы не изменилась.', '{i} inversions, the blank in row {r}; the parity of the sum did not change.'), { i: String(s.inv), r: String(s.row) });
    return null;
  },
  done: bi('Сколько бы ходов вы ни сделали, сумма остаётся нечётной, а у собранной головоломки она чётна. Поэтому расстановку с переставленными 14 и 15 собрать нельзя: это доказывает инвариант, перебирать ходы не нужно.', 'However many moves you make, the sum stays odd, while for the solved puzzle it is even. So the position with 14 and 15 swapped cannot be solved: the invariant proves it, with no need to try the moves.'),
};
