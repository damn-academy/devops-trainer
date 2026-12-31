// csmath.m09.staircase — «Лестница из кубиков» (lesson on closed-form sums).
// A staircase of height n has k cubes in column k, 1 + 2 + … + n in all. The
// model copies it, turns the copy upside down and puts it on top: every
// column now holds n + 1 cubes, the shape is an n × (n + 1) rectangle, and the
// staircase is half of it. The break attaches the copy without turning it,
// and the columns come out uneven.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { gauss } from './logic';
import '../csmath.css';
import './m09.css';

export type StairPhase = 'stair' | 'copy' | 'flip' | 'join' | 'count';

export interface StairState {
  n: number;
  phase: StairPhase;
  noflip: boolean;
  total: number;
}

export const stairN = (p: Params): number => Math.max(1, Math.min(12, Math.round(Number(p.n ?? 5))));

export function stairRun(p: Params, broken: Set<string>): Frame<StairState>[] {
  const n = stairN(p), noflip = broken.has('noflip'), total = gauss(n);
  const st = (phase: StairPhase): StairState => ({ n, phase, noflip, total });
  const sum = Array.from({ length: Math.min(n, 6) }, (_, i) => String(i + 1)).join(' + ') + (n > 6 ? ' + … + ' + n : '');
  return [
    { id: 'stair', caption: fmt(bi('Лестница высоты {n}: в первом столбце один кубик, во втором два, в последнем {n}. Всего в ней {s} кубиков, и складывать их по одному долго.', 'A staircase of height {n}: one cube in the first column, two in the second, {n} in the last. It holds {s} cubes, and adding them one by one is slow.'), { n: String(n), s: sum }), focus: 'stair', state: st('stair') },
    { id: 'copy', caption: bi('Рядом построена точная копия лестницы, тёмная.', 'An exact copy of the staircase, the dark one, is built next to it.'), focus: 'copy', state: st('copy') },
    noflip
      ? { id: 'flip', caption: bi('Копию оставили как есть, не переворачивая.', 'The copy is left as it is, not turned over.'), focus: 'copy', state: st('flip') }
      : { id: 'flip', caption: bi('Копию перевернули вверх ногами: теперь её первый столбец самый высокий, а в последнем столбце один кубик.', 'The copy is turned upside down: its first column is now the tallest, and its last column has one cube.'), focus: 'copy', state: st('flip') },
    noflip
      ? { id: 'join', caption: fmt(bi('Копию поставили на лестницу, не перевернув: столбцы выросли до 2, 4, …, {d} кубиков. Фигура не прямоугольник, и сумму по ней не прочитать.', 'The copy is put on the staircase without turning it: the columns grew to 2, 4, …, {d} cubes. The shape is not a rectangle, and the sum cannot be read off it.'), { d: String(2 * n) }), focus: 'stair', state: st('join') }
      : { id: 'join', caption: fmt(bi('Перевёрнутую копию поставили на лестницу. Над столбцом из k кубиков встал столбец из {m} − k кубиков, поэтому в каждом столбце теперь {m} кубиков.', 'The turned copy is put on the staircase. Over a column of k cubes stands a column of {m} − k cubes, so every column now holds {m} cubes.'), { m: String(n + 1) }), focus: 'stair', state: st('join') },
    noflip
      ? { id: 'count', caption: bi('Без переворота столбцы не выравниваются. Переворот нужен, чтобы короткий столбец копии встал на длинный столбец лестницы.', 'Without turning, the columns do not even out. The turn is needed so that a short column of the copy stands on a tall column of the staircase.'), focus: 'stair', state: st('count') }
      : { id: 'count', caption: fmt(bi('Получился прямоугольник {n} × {m}, в нём {n}·{m} = {r} кубиков. Лестница — ровно половина: 1 + 2 + … + {n} = {n}·{m} / 2 = {t}.', 'The result is a {n} × {m} rectangle with {n}·{m} = {r} cubes. The staircase is exactly half: 1 + 2 + … + {n} = {n}·{m} / 2 = {t}.'), { n: String(n), m: String(n + 1), r: String(n * (n + 1)), t: String(total) }), focus: 'stair', state: st('count') },
  ];
}

export const stairScene: Scene<StairState> = {
  id: 'csmath.m09.staircase',
  title: bi('Лестница из кубиков', 'A staircase of cubes'),
  summary: bi(
    'Светлые кубики — лестница высоты n, тёмные — её копия. Модель переворачивает копию и ставит её на лестницу, и из двух лестниц складывается прямоугольник.',
    'The light cubes are a staircase of height n, and the dark ones are its copy. The model turns the copy over and puts it on the staircase, and the two staircases make a rectangle.',
  ),
  legend: [
    { cls: 'm9-a', text: bi('кубик лестницы', 'a cube of the staircase') },
    { cls: 'm9-b', text: bi('кубик копии', 'a cube of the copy') },
  ],
  knobs: [{ id: 'n', label: bi('Высота лестницы n', 'Height of the staircase n'), kind: 'range', default: 5, min: 1, max: 12, step: 1 }],
  breaks: [{ id: 'noflip', label: bi('Ставить копию, не переворачивая', 'Put the copy on without turning it') }],
  breakTitle: bi('Сломайте приём', 'Break the trick'),
  asks: [
    {
      id: 'ten',
      prompt: bi('В лестнице высоты 5 оказалось 15 кубиков. Сколько кубиков в лестнице высоты 10?', 'A staircase of height 5 has 15 cubes. How many cubes are in a staircase of height 10?'),
      options: [{ id: '55', text: bi('55', '55') }, { id: '30', text: bi('30, вдвое больше', '30, twice as many') }, { id: '100', text: bi('100', '100') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'n' && Number(c.value) === 10 && stairN(p) === 5 && !broken?.has('noflip'),
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Две лестницы высоты 10 складываются в прямоугольник 10 × 11 из 110 кубиков, и лестница — половина: 55. Высота выросла вдвое, а кубиков стало почти вчетверо больше, потому что выросли и ширина, и высота.', 'Two staircases of height 10 make a 10 × 11 rectangle of 110 cubes, and the staircase is half: 55. The height doubled, and the cubes grew almost fourfold, because both the width and the height grew.'),
    },
  ],
  cards: {
    stair: { title: bi('Лестница', 'The staircase'), what: bi('Столбец k содержит k кубиков, поэтому кубиков в лестнице 1 + 2 + … + n.', 'Column k holds k cubes, so the staircase has 1 + 2 + … + n cubes.'), who: bi('Ручка «Высота лестницы n».', 'The Height of the staircase n knob.'), whoLabel: bi('Что управляет', 'What controls it') },
    copy: { title: bi('Копия', 'The copy'), what: bi('Та же лестница. Перевёрнутая, она дополняет исходную до прямоугольника: короткий столбец копии встаёт на длинный.', 'The same staircase. Turned over, it completes the original to a rectangle: a short column of the copy stands on a tall one.'), who: bi('Строит модель.', 'The model builds it.'), whoLabel: bi('Кто строит', 'Who builds it') },
  },
  firstTouch: 'knob-n',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 400 } : { w: 760, h: 380 }),
  run: stairRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760, H = nw ? 400 : 380;
    const cell = Math.min(40, Math.floor((W - (nw ? 40 : 260)) / (2 * s.n + 2)), Math.floor((H - 90) / (s.noflip ? 2 * s.n : s.n + 1)));
    const base = H - 50, x0 = 20;
    const top = base - (s.n + 1) * cell;
    const stair = el('stair', stairScene, f.focus === 'stair' ? 'dx-focus' : '');
    for (let k = 1; k <= s.n; k++) for (let r = 0; r < k; r++) stair.append(rect(x0 + (k - 1) * cell, base - (r + 1) * cell, cell - 1, cell - 1, 'm9-a', 2));
    g.append(stair);
    if (s.phase !== 'stair') {
      const copy = el('copy', stairScene, f.focus === 'copy' ? 'dx-focus' : '');
      const joined = s.phase === 'join' || s.phase === 'count';
      const cx = joined ? x0 : x0 + (s.n + 1) * cell;
      for (let k = 1; k <= s.n; k++) {
        const flipped = s.phase !== 'copy' && !s.noflip;
        const h = flipped ? s.n + 1 - k : k;
        for (let r = 0; r < h; r++) {
          // Joined, a column of the copy stands on the k cubes of the staircase; apart, it stands on the base line or hangs from the top line.
          const y = joined ? base - (k + r + 1) * cell : flipped ? top + r * cell : base - (r + 1) * cell;
          copy.append(rect(cx + (k - 1) * cell, y, cell - 1, cell - 1, 'm9-b', 2));
        }
      }
      g.append(copy);
    }
    const tx = nw ? 20 : 20 + (2 * s.n + 3) * cell, ty = nw ? H - 18 : 60;
    if (s.phase === 'count' && !s.noflip) g.append(text(tx, ty, t(fmt(bi('{n}·{m} / 2 = {t}', '{n}·{m} / 2 = {t}'), { n: String(s.n), m: String(s.n + 1), t: String(s.total) })), 'dx-big dx-mono'));
    else g.append(text(tx, ty, t(fmt(bi('кубиков в лестнице: {t}', 'cubes in the staircase: {t}'), { t: s.phase === 'count' ? String(s.total) : '…' })), s.noflip && s.phase === 'count' ? 'dx-big dx-errt' : 'dx-big'));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь высота {n}: прямоугольник {n} × {m}, и кубиков в лестнице {t}.', 'Now the height is {n}: a {n} × {m} rectangle, and the staircase has {t} cubes.'), { n: String(s.n), m: String(s.n + 1), t: String(s.total) });
  },
  done: bi('Поставьте высоту 12 и проверьте ответ: 12·13 / 2 = 78. Затем включите поломку и посмотрите, почему копию нужно перевернуть.', 'Set the height to 12 and check the answer: 12·13 / 2 = 78. Then turn the break on and see why the copy has to be turned over.'),
};
