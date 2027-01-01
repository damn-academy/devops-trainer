// csmath.m04.robot — «Робот, который ходит по диагонали» (lesson 4.4), after
// the diagonally moving robot of MCS §6.2.1. The robot starts in the corner
// (0, 0) of an 8 × 8 board and moves only diagonally; the learner tries to
// bring it to the neighbouring square (1, 0). Every move changes both
// coordinates by one, so the parity of x + y never changes: the squares with
// an odd sum, (1, 0) among them, stay out of reach.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Act, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { robotMove, type Diag } from './logic';
import '../csmath.css';
import './m04.css';

export const SIZE = 8;
const TARGET: [number, number] = [1, 0];

export interface RobotState {
  pos: [number, number];
  trail: [number, number][];
  /** The last move ran off the board and was not made. */
  blocked: boolean;
}

const NAMES: Record<Diag, ReturnType<typeof bi>> = {
  ne: bi('Вверх и вправо', 'Up and right'),
  nw: bi('Вверх и влево', 'Up and left'),
  se: bi('Вниз и вправо', 'Down and right'),
  sw: bi('Вниз и влево', 'Down and left'),
};

const sumText = (p: [number, number]) => fmt(bi('{x} + {y} = {s}, чётная', '{x} + {y} = {s}, even'), { x: String(p[0]), y: String(p[1]), s: String(p[0] + p[1]) });

export function robotRun(p: Params): Frame<RobotState>[] {
  const moves = String(p.path ?? '').split(',').filter(Boolean) as Diag[];
  let pos: [number, number] = [0, 0];
  const trail: [number, number][] = [pos];
  const frames: Frame<RobotState>[] = [
    {
      id: 'start',
      caption: bi('Робот стоит в углу, в клетке (0, 0). За один ход он сдвигается по диагонали: обе координаты меняются на единицу. Робот должен попасть на соседнюю клетку (1, 0), обведённую красной рамкой.', 'The robot stands in the corner, on square (0, 0). In one move it shifts diagonally: both coordinates change by one. The goal is the neighbouring square (1, 0), outlined in red.'),
      focus: 'robot',
      state: { pos, trail: trail.slice(), blocked: false },
    },
  ];
  moves.forEach((d, i) => {
    const next = robotMove(pos, d, SIZE);
    if (!next) {
      frames.push({ id: `move-${i}`, caption: fmt(bi('Ход «{d}» вывел бы робота за край доски, поэтому он остался на месте.', 'The move “{d}” would take the robot off the board, so it stayed put.'), { d: t(NAMES[d]) }), focus: 'robot', state: { pos, trail: trail.slice(), blocked: true } });
      return;
    }
    const prev = pos;
    pos = next;
    trail.push(pos);
    frames.push({
      id: `move-${i}`,
      caption: fmt(bi('Ход «{d}» перевёл робота из ({a}, {b}) в ({x}, {y}). Каждая координата изменилась на единицу, поэтому сумма изменилась на −2, 0 или +2 и осталась чётной: {s}.', 'The move “{d}” took the robot from ({a}, {b}) to ({x}, {y}). Each coordinate changed by one, so the sum changed by −2, 0 or +2 and stayed even: {s}.'), { d: t(NAMES[d]), a: String(prev[0]), b: String(prev[1]), x: String(pos[0]), y: String(pos[1]), s: t(sumText(pos)) }),
      focus: 'sum',
      state: { pos, trail: trail.slice(), blocked: false },
    });
  });
  return frames;
}

const move = (d: Diag): Act => ({
  id: d,
  label: NAMES[d],
  apply: (p) => ({ ...p, path: [...String(p.path ?? '').split(',').filter(Boolean), d].slice(-40).join(',') }),
});

export const robotScene: Scene<RobotState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m04.robot',
  title: bi('Робот, который ходит по диагонали', 'The diagonally moving robot'),
  summary: bi(
    'Перед вами доска 8 × 8 с координатами от 0 до 7, клетка (0, 0) находится внизу слева. Робот ходит только по диагонали. Клетки с чётной суммой координат закрашены серым, клетки с нечётной суммой оставлены белыми; клетка (1, 0), до которой нужно дойти, обведена красной рамкой. Под доской счётчик показывает сумму координат робота.',
    'An 8 × 8 board with coordinates from 0 to 7, square (0, 0) at the bottom left. The robot moves only diagonally. Squares with an even coordinate sum are shaded grey, and squares with an odd sum are left white; the square (1, 0) to be reached is outlined in red. Under the board a counter shows the sum of the robot’s coordinates.',
  ),
  legend: [
    { cls: 'cm-sq-b', text: bi('клетка с чётной суммой координат', 'a square with an even coordinate sum') },
    { cls: 'cm-sq-a', text: bi('клетка с нечётной суммой координат', 'a square with an odd coordinate sum') },
    { cls: 'sw-ok', text: bi('робот и его след', 'the robot and its trail') },
    { cls: 'sw-err', text: bi('цель (1, 0): сумма 1, нечётная', 'the goal (1, 0): sum 1, odd') },
  ],
  knobs: [{ id: 'path', label: bi('Ходы', 'Moves'), kind: 'choice', default: '', hidden: true }],
  actions: [move('ne'), move('nw'), move('se'), move('sw'), { id: 'reset', label: bi('Вернуть робота в угол', 'Put the robot back in the corner'), apply: (p) => ({ ...p, path: '' }) }],
  asks: [
    {
      id: 'reach',
      prompt: bi('Попадёт ли робот на клетку (1, 0), если ему разрешено сделать сколько угодно ходов?', 'Can the robot, making as many moves as it likes, get onto square (1, 0)?'),
      options: [
        { id: 'yes', text: bi('Да, если ходов достаточно', 'Yes, with enough moves') },
        { id: 'no', text: bi('Нет, никогда', 'No, never') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id !== 'reset' && !String(p.path ?? ''),
      resolve: (f) => (f.some((x) => x.state.pos[0] === TARGET[0] && x.state.pos[1] === TARGET[1]) ? 'yes' : 'no'),
      why: bi('Сумма координат вначале равна 0, а каждый ход меняет её на −2, 0 или +2. Значит, сумма всегда чётна, а у клетки (1, 0) она равна 1. Чётность суммы и есть инвариант: свойство, которое верно в начале и сохраняется каждым ходом.', 'The coordinate sum is 0 at the start, and every move changes it by −2, 0 or +2. So it is always even, and square (1, 0) has sum 1. This is an invariant: a property that holds at the start and is kept by every move.'),
    },
  ],
  cards: {
    board: { title: bi('Доска', 'The board'), what: bi('Доска изображает множество состояний робота, и каждая клетка соответствует одному состоянию (x, y). Закрашены клетки с чётной суммой x + y.', 'The set of the robot’s states: each square is one state (x, y). Squares with an even sum x + y are shaded.'), who: bi('Задаёт модель.', 'The model sets it.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
    robot: { title: bi('Робот', 'The robot'), what: bi('Робот показывает текущее состояние. Переходом служит ход по диагонали: (x, y) → (x ± 1, y ± 1).', 'The current state. A transition is a diagonal move: (x, y) → (x ± 1, y ± 1).'), who: bi('Вы ходите кнопками со стрелками.', 'You move it with the arrow buttons.'), whoLabel: bi('Кто двигает', 'Who moves it') },
    target: { title: bi('Цель (1, 0)', 'The goal (1, 0)'), what: bi('Соседняя клетка, до которой робот пытается дойти. Её сумма 1 нечётна.', 'The neighbouring square the robot tries to reach. Its sum 1 is odd.'), who: bi('Задача из главы MCS о конечных автоматах.', 'The problem from the MCS chapter on state machines.'), whoLabel: bi('Откуда', 'Where from') },
    sum: { title: bi('Сумма координат', 'The coordinate sum'), what: bi('Счётчик показывает x + y для текущей клетки. Сумма меняется, но её чётность не меняется никогда.', 'x + y for the current square. It changes, but its parity never does.'), who: bi('Считает модель после каждого хода.', 'The model computes it after every move.'), whoLabel: bi('Кто считает', 'Who computes it') },
  },
  size: (n) => (n ? { w: 380, h: 440 } : { w: 760, h: 400 }),
  run: (p) => robotRun(p),
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const cell = n ? 40 : 42;
    const x0 = n ? 30 : 40, y0 = 20;
    const X = (x: number) => x0 + x * cell, Y = (y: number) => y0 + (SIZE - 1 - y) * cell;
    const board = el('board', robotScene, '');
    for (let x = 0; x < SIZE; x++)
      for (let y = 0; y < SIZE; y++) {
        board.append(rect(X(x), Y(y), cell, cell, (x + y) % 2 === 0 ? 'cm-sq-b' : 'cm-sq-a', 0));
        if (y === 0) board.append(text(X(x) + cell / 2, Y(0) + cell + 14, String(x), 'dx-small dx-mono dx-muted', 0, 'middle'));
        if (x === 0) board.append(text(X(0) - 8, Y(y) + cell / 2 + 4, String(y), 'dx-small dx-mono dx-muted', 0, 'end'));
      }
    for (const [x, y] of s.trail) board.append(rect(X(x) + cell / 2 - 3, Y(y) + cell / 2 - 3, 6, 6, 'box box-ok', 3));
    g.append(board);
    g.append(el('target', robotScene, '', rect(X(TARGET[0]) + 6, Y(TARGET[1]) + 6, cell - 12, cell - 12, 'box box-err', 4), text(X(TARGET[0]) + cell / 2, Y(TARGET[1]) + cell / 2 + 4, '1', 'dx-small dx-errt', 0, 'middle')));
    g.append(el('robot', robotScene, f.focus === 'robot' ? 'dx-focus' : '', rect(X(s.pos[0]) + 8, Y(s.pos[1]) + 8, cell - 16, cell - 16, s.blocked ? 'box box-warn' : 'box box-ok', 8)));
    const tx = n ? x0 : x0 + SIZE * cell + 40, ty = n ? y0 + SIZE * cell + 50 : y0 + 30;
    g.append(el('sum', robotScene, f.focus === 'sum' ? 'dx-focus' : '', text(tx, ty, t(fmt(bi('сумма координат: {s}', 'coordinate sum: {s}'), { s: t(sumText(s.pos)) })), 'dx-big')));
    if (!n) g.append(text(tx, ty + 30, t(bi('ход меняет сумму на −2, 0 или +2', 'a move changes the sum by −2, 0 or +2')), 'dx-small', 300));
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'action' && c.id === 'reset') return bi('Робот вернулся в угол (0, 0).', 'The robot is back in the corner (0, 0).');
    if (c.kind === 'action') return s.blocked ? bi('Модель не сделала ход, потому что он вывел бы робота за край доски.', 'The move off the board was not made.') : fmt(bi('Робот теперь стоит в клетке ({x}, {y}), и сумма координат равна {s}.', 'The robot is now at ({x}, {y}); the sum is {s}.'), { x: String(s.pos[0]), y: String(s.pos[1]), s: String(s.pos[0] + s.pos[1]) });
    return null;
  },
  done: bi('Попробуйте любой путь: робот побывает на многих закрашенных клетках, но ни разу не встанет на белую. Чётность суммы служит инвариантом, поэтому робот никогда не попадёт на клетку (1, 0).', 'Try any path: the robot visits many shaded squares but never lands on a light one. The parity of the sum is an invariant, and square (1, 0) cannot be reached.'),
};
