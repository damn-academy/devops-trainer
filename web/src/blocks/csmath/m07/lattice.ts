// csmath.m07.lattice — «Решётка и шум» (lesson 7.6). A lattice in the plane
// given by two basis vectors; the same lattice has a «good», almost
// orthogonal basis and a «bad», stretched one. The learner drags the target
// point T and finds the nearest lattice point by rounding the coordinates of
// T in the basis (Babai rounding). With the good basis rounding lands on the
// nearest point; with the bad basis it often misses, and the drawn
// parallelogram of the basis shows why. The knob «Шум» blurs the lattice
// points as in a toy LWE problem.

import { bi, fmt, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { babai, closest, dist, rng, type V2 } from './logic';
import '../m00/plane-legend.css';

export const GOOD: [V2, V2] = [[3, 1], [-1, 2]];
export const BAD: [V2, V2] = [[3, 1], [8, 5]];

export interface LatticeState {
  bad: boolean;
  b1: V2;
  b2: V2;
  t: V2;
  coeffs: V2;
  rounded: V2;
  nearest: V2;
  miss: number;
  noise: number;
  points: V2[];
  noisy: V2[];
}

export function latticeRun(p: Record<string, unknown>): Frame<LatticeState>[] {
  const bad = String(p.basis ?? 'good') === 'bad';
  const [b1, b2] = bad ? BAD : GOOD;
  const t: V2 = [Number(p.tx ?? 1.5), Number(p.ty ?? 2)];
  const { coeffs, point } = babai(t, b1, b2);
  const nearest = closest(t, GOOD[0], GOOD[1]);
  const noise = Number(p.noise ?? 0);
  const points: V2[] = [];
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const q: V2 = [i * GOOD[0][0] + j * GOOD[1][0], i * GOOD[0][1] + j * GOOD[1][1]];
    if (Math.abs(q[0]) <= 9 && Math.abs(q[1]) <= 9) points.push(q);
  }
  const r = rng(7);
  const noisy = noise > 0 ? points.map(([x, y]) => [x + noise * (2 * r() - 1), y + noise * (2 * r() - 1)] as V2) : [];
  const miss = dist(point, t) - dist(nearest, t) > 1e-9;
  const caption = noise > 0
    ? bi('Каждая точка решётки сдвинута шумом. Так выглядят правые части уравнений LWE: по сдвинутым точкам нужно угадать саму решётку и ближайшую к цели точку.', 'Every lattice point is moved by noise. This is what the right-hand sides of LWE equations look like: from the moved points one has to guess the lattice itself and the point nearest to the target.')
    : miss
      ? bi('Округление координат T в этом базисе дало тёмную точку, но ближайшая точка решётки — бирюзовая: клетка базиса вытянута, и угол, ближний по координатам, далёк по расстоянию.', 'Rounding the coordinates of T in this basis gave the dark point, but the nearest lattice point is the teal one: the cell of the basis is stretched, and the corner close in coordinates is far in distance.')
      : bi('Округление координат T в этом базисе попало в ближайшую точку решётки: тёмная и бирюзовая точки совпали.', 'Rounding the coordinates of T in this basis hit the nearest lattice point: the dark and teal points coincide.');
  return [{ id: 'now', caption, state: { bad, b1, b2, t, coeffs, rounded: point, nearest, miss: dist(point, t) - dist(nearest, t), noise, points, noisy } }];
}

const r2 = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');

export const latticeModel: PlaneModel<LatticeState> = {
  id: 'csmath.m07.lattice',
  block: 'csmath',
  title: bi('Решётка и шум', 'A lattice and noise'),
  summary: bi(
    'Серые точки — решётка: все целые комбинации двух базисных векторов, нарисованных стрелками из начала координат. Янтарная точка T — цель, её можно тащить. Тёмная точка — что дало округление координат T в выбранном базисе; бирюзовая — настоящая ближайшая точка решётки. Параллелограмм — ячейка базиса, в которой лежит T.',
    'The grey dots are the lattice: all integer combinations of two basis vectors, drawn as arrows from the origin. The amber point T is the target, and you can drag it. The dark point is what rounding the coordinates of T in the chosen basis gave; the teal one is the true nearest lattice point. The parallelogram is the cell of the basis that contains T.',
  ),
  concepts: ['csmath.lattice', 'csmath.lwe'],
  knobs: [
    { id: 'basis', label: bi('Базис той же решётки', 'Basis of the same lattice'), kind: 'choice', default: 'good', options: [{ id: 'good', label: bi('хороший: (3, 1) и (−1, 2)', 'good: (3, 1) and (−1, 2)') }, { id: 'bad', label: bi('плохой: (3, 1) и (8, 5)', 'bad: (3, 1) and (8, 5)') }] },
    { id: 'tx', label: bi('Цель T: x', 'Target T: x'), kind: 'range', default: 1.5, min: -6, max: 6, step: 0.5 },
    { id: 'ty', label: bi('Цель T: y', 'Target T: y'), kind: 'range', default: 2, min: -6, max: 6, step: 0.5 },
    { id: 'noise', label: bi('Шум: насколько сдвинуты точки', 'Noise: how far the points are moved'), kind: 'choice', default: '0', options: [{ id: '0', label: bi('нет', 'none') }, { id: '0.4', label: bi('слабый', 'weak') }, { id: '1.2', label: bi('сильный', 'strong') }] },
  ],
  cards: {
    pl: {
      title: bi('Решётка и округление', 'The lattice and rounding'),
      what: bi('Точку T записывают как u·b₁ + v·b₂ с дробными u и v, округляют u и v до целых и получают точку решётки. С почти перпендикулярным базисом ячейка похожа на квадрат, и округление почти всегда попадает в ближайшую точку: из 625 целей на сетке с шагом 0,5 от −6 до 6 оно не промахнулось ни разу. С вытянутым базисом ячейка — узкий длинный параллелограмм, и угол ячейки, ближайший по координатам, может быть далеко по расстоянию: на той же сетке оно промахивается в 400 случаях из 625, то есть в 64 %.', 'The point T is written as u·b₁ + v·b₂ with fractional u and v; rounding u and v to whole numbers gives a lattice point. With an almost perpendicular basis the cell looks like a square, and rounding almost always lands on the nearest point: of 625 targets on a grid with step 0.5 from −6 to 6 it misses none. With a stretched basis the cell is a long narrow parallelogram, and the corner nearest in coordinates may be far away in distance: on the same grid it misses in 400 cases out of 625, that is, 64% of the time.'),
      who: bi('Ручка «Базис» и точка T, которую можно тащить.', 'The knob Basis and the point T, which you can drag.'),
      whoLabel: bi('Что управляет', 'What controls it'),
    },
    T: {
      title: bi('Цель T', 'The target T'),
      what: bi('Точка, к которой ищут ближайшую точку решётки.', 'The point whose nearest lattice point is sought.'),
      who: bi('Тащите её мышью или пальцем, либо меняйте ручки «Цель T».', 'Drag it with the mouse or a finger, or use the knobs Target T.'),
      whoLabel: bi('Что управляет', 'What controls it'),
    },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('точки решётки', 'lattice points') },
    { cls: 'pl-fam-accent', text: bi('цель T', 'the target T') },
    { cls: 'pl-fam-data', text: bi('результат округления', 'the result of rounding') },
    { cls: 'pl-fam-model', text: bi('ближайшая точка решётки и базисные векторы', 'the nearest lattice point and the basis vectors') },
  ],
  asks: [
    {
      id: 'bad',
      prompt: bi('Сейчас округление в хорошем базисе нашло ближайшую к T точку. Что будет, если переключить на плохой базис той же решётки?', 'Right now rounding in the good basis found the point nearest to T. What happens if you switch to the bad basis of the same lattice?'),
      options: [
        { id: 'miss', text: bi('Округление укажет на точку дальше ближайшей', 'Rounding will point at a point farther than the nearest one') },
        { id: 'same', text: bi('Ответ не изменится: решётка та же', 'The answer will not change: the lattice is the same') },
        { id: 'off', text: bi('Получится точка вне решётки', 'It will give a point outside the lattice') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'basis' && c.value === 'bad' && Number(p.tx ?? 1.5) === 1.5 && Number(p.ty ?? 2) === 2,
      resolve: (f) => (f[0].state.miss > 1e-6 ? 'miss' : 'same'),
      why: bi('Решётка и ближайшая точка не изменились, но округление теперь идёт по координатам в вытянутой ячейке, и ближайший по координатам угол (5, 4) стоит от T на 4,03, а ближайшая точка (2, 3) — на 1,12. Целые комбинации любых двух базисов одной решётки — точки решётки, поэтому вне её ответ не окажется.', 'The lattice and the nearest point did not change, but rounding now works with coordinates in a stretched cell, and the corner nearest in coordinates, (5, 4), is 4.03 from T, while the nearest point (2, 3) is 1.12 away. Integer combinations of any basis of the lattice are lattice points, so the answer cannot leave it.'),
    },
  ],
  run: (p) => latticeRun(p),
  firstTouch: 'knob-basis',
  size: (n) => (n ? { w: 360, h: 360 } : { w: 560, h: 420 }),
  points: (f) => [{ key: 'T', label: 'T', at: f.state.t, kx: 'tx', ky: 'ty', card: 'T', step: 0.5, within: { x: [-6, 6], y: [-6, 6] }, fam: 'accent' }],
  plane: (f) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    items.push({ t: 'cloud', pts: s.noise > 0 ? s.noisy : s.points, fam: 'muted', r: s.noise > 0 ? 3 : 2.5 });
    const [u, v] = [Math.floor((s.t[0] * s.b2[1] - s.b2[0] * s.t[1]) / (s.b1[0] * s.b2[1] - s.b2[0] * s.b1[1])), Math.floor((s.b1[0] * s.t[1] - s.t[0] * s.b1[1]) / (s.b1[0] * s.b2[1] - s.b2[0] * s.b1[1]))];
    const corner = (i: number, j: number): V2 => [i * s.b1[0] + j * s.b2[0], i * s.b1[1] + j * s.b2[1]];
    if (s.noise === 0) items.push({ t: 'polygon', pts: [corner(u, v), corner(u + 1, v), corner(u + 1, v + 1), corner(u, v + 1)], fam: 'data' });
    items.push({ t: 'vector', to: s.b1, fam: 'model', label: 'b₁' });
    items.push({ t: 'vector', to: s.b2, fam: 'model', label: 'b₂' });
    if (s.noise === 0) {
      items.push({ t: 'segment', a: s.t, b: s.nearest, fam: 'model', dash: true });
      items.push({ t: 'point', at: s.nearest, fam: 'model' });
      items.push({ t: 'segment', a: s.t, b: s.rounded, fam: 'data' });
      items.push({ t: 'point', at: s.rounded, fam: 'data' });
    }
    return { props: { x: [-9, 9], y: [-7, 9], axes: true, numbers: true, items } };
  },
  values: (f) => ({ bad: f.state.bad, roundedX: f.state.rounded[0], roundedY: f.state.rounded[1], nearestX: f.state.nearest[0], nearestY: f.state.nearest[1], miss: Math.round(f.state.miss * 100) / 100, noise: f.state.noise }),
  describe: (f): Bi => {
    const s = f.state;
    if (s.noise > 0) return bi('Каждая точка решётки сдвинута на случайный малый вектор. По сдвинутым точкам базис и саму решётку восстанавливать трудно; в размерности 2 это ещё видно глазом, а в размерностях в сотни, которые используют стандарты, такую задачу не умеют решать ни обычные, ни квантовые алгоритмы.', 'Every lattice point is moved by a small random vector. Recovering the basis and the lattice itself from the moved points is hard; in dimension 2 the eye still sees it, but in the dimensions of hundreds that the standards use, neither ordinary nor quantum algorithms are known to solve the problem.');
    const ok = s.miss < 1e-6;
    return fmt(bi('T = ({tx}; {ty}) = {u}·b₁ + {v}·b₂. Округление даёт ({rx}; {ry}) на расстоянии {d1}, ближайшая точка ({nx}; {ny}) на расстоянии {d2}. {verdict}', 'T = ({tx}, {ty}) = {u}·b₁ + {v}·b₂. Rounding gives ({rx}, {ry}) at distance {d1}; the nearest point is ({nx}, {ny}) at distance {d2}. {verdict}'), {
      tx: r2(s.t[0]), ty: r2(s.t[1]),
      u: r2((s.t[0] * s.b2[1] - s.b2[0] * s.t[1]) / (s.b1[0] * s.b2[1] - s.b2[0] * s.b1[1])),
      v: r2((s.b1[0] * s.t[1] - s.t[0] * s.b1[1]) / (s.b1[0] * s.b2[1] - s.b2[0] * s.b1[1])),
      rx: r2(s.rounded[0]), ry: r2(s.rounded[1]), d1: r2(dist(s.rounded, s.t)), nx: r2(s.nearest[0]), ny: r2(s.nearest[1]), d2: r2(dist(s.nearest, s.t)),
      verdict: ok ? '✓' : '✗',
    });
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b || c.kind !== 'param') return null;
    if (c.id === 'basis') return b.miss > 1e-6 ? bi('Базис сменился, решётка осталась той же, а округление промахнулось мимо ближайшей точки.', 'The basis changed, the lattice stayed the same, and rounding missed the nearest point.') : bi('Базис сменился, решётка осталась той же, и округление по-прежнему нашло ближайшую точку.', 'The basis changed, the lattice stayed the same, and rounding still found the nearest point.');
    if (c.id === 'noise') return b.noise > 0 ? bi('Точки размыты шумом: так выглядит задача обучения с ошибками в размерности 2.', 'The points are blurred by noise: this is what the learning-with-errors problem looks like in dimension 2.') : bi('Шум убран, решётка снова ровная.', 'The noise is gone, and the lattice is regular again.');
    return null;
  },
  done: bi('С хорошим базисом потаскайте T по плоскости и убедитесь, что тёмная и бирюзовая точки почти всегда совпадают. Переключитесь на плохой базис и найдите несколько мест, где они расходятся. Затем включите шум.', 'With the good basis drag T around and see that the dark and teal points almost always coincide. Switch to the bad basis and find a few places where they part. Then turn on the noise.'),
};
