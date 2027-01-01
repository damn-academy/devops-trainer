// csmath.m13.unit-balls — «Единичные шары» (lesson 13.4). The «unit circle»
// of the ℓp norm, all points at distance 1 from the origin, for p = 1, 1.5,
// 2, 3 and ∞: a diamond, a rounded diamond, a circle, a rounded square, a
// square. A grid of dots is coloured by whether each dot is inside, and the
// learner drags a point P whose three norms are written next to it. The
// toggle «Прямая x + 2y = 2» grows the ball until it first touches the
// line: for ℓ₁ the touch is at a corner on an axis, where one coordinate is
// zero (a sparse answer, which module 22 returns to). The break «Взять
// p = 1/2» shows a shape that is no longer a norm: the triangle inequality
// fails.

import { bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { lp, lpCircle, num, touch, type Vec } from './logic';
import '../m00/plane-legend.css';

export interface BallsState {
  p: number;
  pt: Vec;
  n1: number;
  n2: number;
  ninf: number;
  np: number;
  line: boolean;
  touchAt: Vec | null;
  touchR: number;
  half: boolean;
}

const P_OF: Record<string, number> = { '1': 1, '1.5': 1.5, '2': 2, '3': 3, inf: Infinity };
/** The line of the «constraint» toggle: a·x + b·y = c. */
export const LINE = { a: 1, b: 2, c: 2 };

export function ballsRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<BallsState>[] {
  const half = broken.has('p-half');
  const pv = half ? 0.5 : (P_OF[String(p.p)] ?? 2);
  const pt: Vec = [Number(p.px), Number(p.py)];
  const line = !!p.line && !half;
  const t = line ? touch(pv, LINE.a, LINE.b, LINE.c) : null;
  return [{ id: 'now', caption: bi('Меняйте показатель p ручкой нормы и смотрите, как меняется форма единичного шара; тяните точку P и сравнивайте три её нормы. Переключатель прямой x + 2y = 2 раздувает шар, пока он не коснётся этой прямой.', 'Change the exponent p with the norm knob and watch the shape of the unit ball change; drag the point P and compare its three norms. The switch of the line x + 2y = 2 inflates the ball until it touches that line.'), state: { p: pv, pt, n1: lp(pt, 1), n2: lp(pt, 2), ninf: lp(pt, Infinity), np: lp(pt, pv), line, touchAt: t?.at ?? null, touchR: t?.r ?? 0, half } }];
}

const pName = (p: number) => (p === Infinity ? '∞' : String(p));
const pRu = (p: number) => (p === Infinity ? '∞' : String(p).replace('.', ','));

export const unitBallsModel: PlaneModel<BallsState> = {
  id: 'csmath.m13.unit-balls',
  block: 'csmath',
  title: bi('Единичные шары разных норм', 'Unit balls of different norms'),
  summary: bi(
    'Коричневая кривая — все точки, до которых от начала координат расстояние 1, если мерить расстояние нормой ℓp; внутри неё единичный шар. Ручка p меняет норму: при p = 1 шар — ромб, при p = 2 — обычный круг, при p = ∞ — квадрат. Тёмные точки сетки лежат внутри шара, бледные снаружи. Точку P можно тянуть, рядом с ней три её нормы. Переключатель прямой x + 2y = 2 раздувает шар, пока он не коснётся прямой x + 2y = 2, и отмечает точку касания.',
    'The brown curve is all points at distance exactly 1 from the origin when distance is measured by the ℓp norm; inside it is the unit ball. The knob p changes the norm: at p = 1 the ball is a diamond, at p = 2 an ordinary disc, at p = ∞ a square. Dark grid dots lie inside the ball, pale ones outside. You can drag the point P; its three norms are written next to it. The toggle Line inflates the ball until it touches the line x + 2y = 2 and marks the point of contact.',
  ),
  concepts: ['csmath.lp-norms'],
  knobs: [
    { id: 'p', label: bi('Норма ℓp: показатель p', 'The ℓp norm: the exponent p'), kind: 'choice', default: '2', options: [{ id: '1', label: bi('p = 1, сумма модулей', 'p = 1, the sum of absolute values') }, { id: '1.5', label: bi('p = 1,5', 'p = 1.5') }, { id: '2', label: bi('p = 2, обычная длина', 'p = 2, the ordinary length') }, { id: '3', label: bi('p = 3', 'p = 3') }, { id: 'inf', label: bi('p = ∞, наибольший модуль', 'p = ∞, the largest absolute value') }] },
    { id: 'px', label: bi('Точка P: x', 'Point P: x'), kind: 'range', default: 1, min: -2, max: 2, step: 0.25, group: bi('Точка P', 'Point P') },
    { id: 'py', label: bi('Точка P: y', 'Point P: y'), kind: 'range', default: 0.5, min: -2, max: 2, step: 0.25, group: bi('Точка P', 'Point P') },
    { id: 'line', label: bi('Прямая x + 2y = 2: где её касается раздутый шар', 'The line x + 2y = 2: where the inflated ball touches it'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'p-half', label: bi('Взять p = 1/2: «шар», который уже не норма', 'Take p = 1/2: a “ball” that is no longer a norm') }],
  breakTitle: bi('Сломать норму', 'Break the norm'),
  cards: {
    P: { title: bi('Точка P', 'Point P'), what: bi('Вектор, длину которого модель мерит тремя нормами: ℓ₁ — сумма модулей координат, ℓ₂ — корень из суммы квадратов, ℓ∞ — наибольший модуль. Точка внутри шара, если её норма ℓp меньше 1.', 'A vector whose length the model measures with three norms: ℓ₁ is the sum of the absolute values of the coordinates, ℓ₂ the root of the sum of squares, ℓ∞ the largest absolute value. The point is inside the ball if its ℓp norm is below 1.'), who: bi('Тяните точку или меняйте ручки «Точка P».', 'Drag the point or change the knobs Point P.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-data', text: bi('граница единичного шара нормы ℓp', 'the boundary of the unit ball of the ℓp norm') },
    { cls: 'pl-fam-model', text: bi('точки сетки внутри шара', 'grid dots inside the ball') },
    { cls: 'pl-fam-error', text: bi('прямая x + 2y = 2 и точка, где её касается раздутый шар', 'the line x + 2y = 2 and the point where the inflated ball touches it') },
  ],
  asks: [
    {
      id: 'l1-corner',
      prompt: bi('Вы видели, где раздутый шар касается прямой x + 2y = 2. Сейчас норма станет ℓ₁, и шар превратится в ромб. Где раздуваемый ромб впервые коснётся прямой?', 'You saw where the inflated ball touches the line x + 2y = 2. Now the norm becomes ℓ₁, and the ball turns into a diamond. Where will the inflating diamond first touch the line?'),
      options: [
        { id: 'corner', text: bi('Вершиной на оси: в точке, где x = 0', 'With a corner on an axis: at a point where x = 0') },
        { id: 'middle', text: bi('Серединой стороны, обе координаты ненулевые', 'With the middle of a side, both coordinates nonzero') },
        { id: 'nowhere', text: bi('Нигде: ромб пройдёт мимо прямой', 'Nowhere: the diamond will miss the line') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'p' && String(c.value) === '1' && p.line === true,
      resolve: (f) => {
        const t = f[f.length - 1].state.touchAt;
        return !t ? 'nowhere' : Math.abs(t[0]) < 1e-12 || Math.abs(t[1]) < 1e-12 ? 'corner' : 'middle';
      },
      why: bi('Стороны ромба наклонены под 45°, а прямая x + 2y = 2 положе, поэтому раздуваемый ромб первым дотягивается до неё вершиной (0; 1). В этой точке одна координата равна нулю. Так ℓ₁ выбирает разреженные ответы, где много нулей; к этому вернётся модуль об оптимизации.', 'The sides of the diamond slope at 45°, and the line x + 2y = 2 is flatter, so the inflating diamond reaches it first with the corner (0; 1). At this point one coordinate is zero. This is how ℓ₁ picks sparse answers with many zeros; the module on optimization comes back to it.'),
    },
  ],
  tasks: [
    { id: 'between', label: bi('Поставьте P внутрь квадрата ℓ∞, но снаружи ромба ℓ₁.', 'Put P inside the ℓ∞ square but outside the ℓ₁ diamond.'), check: { when: 'plane.values.ninf < 1 && plane.values.n1 > 1' }, hint: bi('Ищите у угла квадрата: в точке (0,5; 0,5) норма ℓ₁ равна 1, поэтому отойдите чуть дальше от осей, оставаясь внутри квадрата.', 'Look near a corner of the square: at (0.5; 0.5) the ℓ₁ norm is exactly 1, so move a little further from the axes while staying inside the square.') },
    { id: 'inf', label: bi('Переключите норму на ℓ∞ и найдите точку на границе квадрата, у которой обе координаты ненулевые.', 'Switch to the ℓ∞ norm and find a point on the boundary of the square with both coordinates nonzero.'), check: { when: 'plane.values.pinf = true && plane.values.np = 1 && plane.values.nz = true' } },
  ],
  firstTouch: 'knob-line',
  firstTouchLabel: bi('Включите прямую', 'Turn on the line'),
  run: (p, broken) => ballsRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 440, h: 440 }),
  plane: (f) => {
    const s = f.state;
    const inside: [number, number][] = [], outside: [number, number][] = [];
    for (let x = -2; x <= 2.001; x += 0.25) for (let y = -2; y <= 2.001; y += 0.25) (lp([x, y], s.p) <= 1 + 1e-9 ? inside : outside).push([x, y]);
    const items: PlaneItem[] = [
      { t: 'cloud', pts: outside, fam: 'muted', r: 1.6 },
      { t: 'cloud', pts: inside, fam: 'model', r: 2 },
      { t: 'param', f: (t) => lpCircle(s.p, t), t0: 0, t1: 2 * Math.PI, fam: s.half ? 'error' : 'data', sig: `ball${s.p}` },
    ];
    if (s.line && s.touchAt) {
      items.push({ t: 'line', a: [0, 1], b: [2, 0], fam: 'error', label: 'x + 2y = 2' });
      const r = s.touchR;
      items.push({ t: 'param', f: (t) => { const q = lpCircle(s.p, t); return [r * q[0], r * q[1]]; }, t0: 0, t1: 2 * Math.PI, fam: 'muted', sig: `ballr${s.p}` });
      items.push({ t: 'point', at: s.touchAt as [number, number], fam: 'error', label: `(${num(s.touchAt[0], 'en')}; ${num(s.touchAt[1], 'en')})` });
    }
    if (s.half) {
      items.push({ t: 'point', at: [1, 0], fam: 'error', label: 'a' });
      items.push({ t: 'point', at: [0, 1], fam: 'error', label: 'b' });
      items.push({ t: 'point', at: [1, 1], fam: 'error', label: 'a + b' });
    }
    items.push({ t: 'label', at: [-2.4, -2.4], text: `ℓ₁ = ${num(s.n1, 'en')}   ℓ₂ = ${num(s.n2, 'en')}   ℓ∞ = ${num(s.ninf, 'en')}`, fam: 'muted' });
    return { props: { x: [-2.5, 2.5], y: [-2.5, 2.5], grid: 0.5, items } };
  },
  points: (f) => [{ key: 'P', label: 'P', at: f.state.pt as [number, number], kx: 'px', ky: 'py', card: 'P', coords: true, step: 0.25, within: { x: [-2, 2], y: [-2, 2] } }],
  values: (f) => {
    const s = f.state;
    const r = (x: number) => Math.round(x * 1e9) / 1e9;
    return { n1: r(s.n1), n2: r(s.n2), ninf: r(s.ninf), np: r(s.np), pinf: s.p === Infinity, nz: s.pt[0] !== 0 && s.pt[1] !== 0, touchx: s.touchAt ? r(s.touchAt[0]) : 'none', touchy: s.touchAt ? r(s.touchAt[1]) : 'none' };
  },
  describe: (f) => {
    const s = f.state;
    const inRu = s.np < 1 - 1e-9 ? 'внутри шара' : s.np > 1 + 1e-9 ? 'снаружи шара' : 'на его границе';
    const inEn = s.np < 1 - 1e-9 ? 'inside the ball' : s.np > 1 + 1e-9 ? 'outside the ball' : 'on its boundary';
    const tRu = s.touchAt ? ` Раздутый шар касается прямой x + 2y = 2 в точке (${num(s.touchAt[0], 'ru')}; ${num(s.touchAt[1], 'ru')}).` : '';
    const tEn = s.touchAt ? ` The inflated ball touches the line x + 2y = 2 at (${num(s.touchAt[0], 'en')}; ${num(s.touchAt[1], 'en')}).` : '';
    const hRu = s.half ? ' При p = 1/2 «шар» вогнут, и неравенство треугольника нарушено: у векторов a = (1; 0) и b = (0; 1) «длины» равны 1, а у их суммы — 4.' : '';
    const hEn = s.half ? ' At p = 1/2 the “ball” is caved in, and the triangle inequality fails: the vectors a = (1; 0) and b = (0; 1) have “length” 1 each, and their sum has 4.' : '';
    return bi(
      `Норма ℓ${pRu(s.p)}. Точка P = (${num(s.pt[0], 'ru')}; ${num(s.pt[1], 'ru')}): ℓ₁ = ${num(s.n1, 'ru')}, ℓ₂ = ${num(s.n2, 'ru')}, ℓ∞ = ${num(s.ninf, 'ru')}; она ${inRu}.${tRu}${hRu}`,
      `The ℓ${pName(s.p)} norm. The point P = (${num(s.pt[0], 'en')}; ${num(s.pt[1], 'en')}): ℓ₁ = ${num(s.n1, 'en')}, ℓ₂ = ${num(s.n2, 'en')}, ℓ∞ = ${num(s.ninf, 'en')}; it is ${inEn}.${tEn}${hEn}`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.half ? bi('При p = 1/2 граница вогнулась внутрь, как звезда. Такая формула уже не норма: длина суммы (1; 1) получается 4, больше суммы длин 1 + 1, а норма так себя вести не может.', 'At p = 1/2 the boundary caves inwards like a star. This formula is no longer a norm: the length of the sum (1; 1) comes out 4, more than the sum of lengths 1 + 1, and a norm cannot behave like that.') : bi('Норма снова настоящая.', 'The norm is a real one again.');
    if (c.kind !== 'param') return null;
    if (c.id === 'p') return bi(`Показатель p изменился с ${pRu(a.p)} на ${pRu(b.p)}: шар стал ${b.p === 1 ? 'ромбом' : b.p === 2 ? 'кругом' : b.p === Infinity ? 'квадратом' : b.p < 2 ? 'скруглённым ромбом' : 'скруглённым квадратом'}, а норма точки P теперь ${num(b.np, 'ru')}.`, `The exponent p changed from ${pName(a.p)} to ${pName(b.p)}: the ball became ${b.p === 1 ? 'a diamond' : b.p === 2 ? 'a disc' : b.p === Infinity ? 'a square' : b.p < 2 ? 'a rounded diamond' : 'a rounded square'}, and the norm of P is now ${num(b.np, 'en')}.`);
    if (c.id === 'line') return b.touchAt ? bi(`Шар раздут в ${num(b.touchR, 'ru')} раза и касается прямой в точке (${num(b.touchAt[0], 'ru')}; ${num(b.touchAt[1], 'ru')}).`, `The ball is inflated ${num(b.touchR, 'en')} times and touches the line at (${num(b.touchAt[0], 'en')}; ${num(b.touchAt[1], 'en')}).`) : bi('Прямая убрана.', 'The line is hidden.');
    return bi(`Точка P теперь (${num(b.pt[0], 'ru')}; ${num(b.pt[1], 'ru')}), её норма ℓ${pRu(b.p)} равна ${num(b.np, 'ru')}.`, `The point P is now (${num(b.pt[0], 'en')}; ${num(b.pt[1], 'en')}), and its ℓ${pName(b.p)} norm is ${num(b.np, 'en')}.`);
  },
  done: bi('Включите прямую и пройдите p от 1 до ∞: точка касания переезжает с вершины ромба на оси через середину к углу квадрата.', 'Turn on the line and run p from 1 to ∞: the point of contact moves from the corner of the diamond on the axis, through the middle, to the corner of the square.'),
};
