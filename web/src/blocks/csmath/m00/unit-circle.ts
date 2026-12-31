// csmath.m00.unit-circle — «Единичная окружность и радиан» (lesson 0.8). A
// circle of radius 1 with a point on it; the learner turns the angle. The
// projection of the point on the horizontal axis is the cosine, on the
// vertical axis the sine, and the length of the arc from the point (1; 0) is
// the angle in radians. The toggle «Развернуть в волну» lays the height of
// the point out along the horizontal axis as the angle grows: a sine wave.

import { bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { circlePoint } from './logic';
import './plane-legend.css';

export interface CircleState {
  deg: number;
  x: number;
  y: number;
  rad: number;
  wave: boolean;
  units: 'deg' | 'rad';
}

const r2 = (v: number) => Math.round(v * 1000) / 1000;
const ru = (v: number) => String(r2(v)).replace('.', ',').replace('-', '−');
const en = (v: number) => String(r2(v)).replace('-', '−');

export const unitCircleModel: PlaneModel<CircleState> = {
  id: 'csmath.m00.unit-circle',
  block: 'csmath',
  title: bi('Единичная окружность и радиан', 'The unit circle and the radian'),
  summary: bi(
    'Модель показывает окружность радиуса 1 с центром в начале координат и точку на ней. Угол отсчитывают от луча, идущего вправо, против часовой стрелки. Коричневая дуга показывает путь точки от (1; 0), и её длина равна углу в радианах. Бирюзовый горизонтальный отрезок изображает косинус угла, а тёмно-серый вертикальный отрезок изображает синус. В режиме «Развернуть в волну» справа от окружности над каждым углом откладываются обе координаты точки, и получаются волны синуса и косинуса.',
    'The model shows a circle of radius 1 centred at the origin, with a point on it. The angle is measured from the ray pointing right, counterclockwise. The brown arc is the path of the point from (1; 0); its length is the angle in radians. The teal horizontal segment is the cosine of the angle and the dark grey vertical one is the sine. In the mode Unroll into a wave both coordinates of the point are plotted against the angle to the right of the circle, giving the waves of the sine and the cosine.',
  ),
  concepts: ['csmath.angle-radian', 'csmath.sine-cosine'],
  knobs: [
    { id: 'deg', label: bi('Угол в градусах', 'Angle in degrees'), kind: 'range', default: 60, min: 0, max: 360, step: 15 },
    { id: 'units', label: bi('В чём подписан угол', 'How the angle is labelled'), kind: 'choice', default: 'deg', options: [{ id: 'deg', label: bi('в градусах', 'in degrees') }, { id: 'rad', label: bi('в радианах, с дугой длиной в один радиус', 'in radians, with an arc one radius long') }] },
    { id: 'wave', label: bi('Развернуть в волну', 'Unroll into a wave'), kind: 'toggle', default: false },
  ],
  cards: {
    pl: {
      title: bi('Окружность и оси', 'The circle and the axes'),
      what: bi('Радиус окружности равен 1, поэтому координаты точки на ней — сразу косинус и синус угла, без деления на длину гипотенузы. Длина всей окружности равна 2π ≈ 6,283, и полный оборот — это 2π радиан.', 'The radius is 1, so the coordinates of the point are the cosine and sine of the angle directly, with no division by the hypotenuse. The whole circle has length 2π ≈ 6.283, and a full turn is 2π radians.'),
      who: bi('Положение точки задаёт ручка «Угол в градусах».', 'The knob Angle in degrees sets the position of the point.'),
      whoLabel: bi('Что двигает точку', 'What moves the point'),
    },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('дуга от (1; 0) до точки, длина которой равна углу в радианах', 'the arc from (1; 0) to the point: its length is the angle in radians') },
    { cls: 'pl-fam-model', text: bi('косинус: горизонтальная координата точки', 'cosine: the horizontal coordinate of the point') },
    { cls: 'pl-fam-data', text: bi('синус: вертикальная координата точки и его волна', 'sine: the vertical coordinate of the point, and its wave') },
    { cls: 'pl-fam-error', text: bi('дуга длиной в один радиус: угол в 1 радиан', 'an arc one radius long: an angle of 1 radian') },
  ],
  asks: [
    {
      id: 'cos-sign',
      prompt: bi('Угол растёт с 60° до 120°. Какой знак будет у косинуса при 120°?', 'The angle grows from 60° to 120°. What sign will the cosine have at 120°?'),
      options: [
        { id: 'neg', text: bi('Отрицательный: точка уйдёт левее вертикальной оси', 'Negative: the point will move left of the vertical axis') },
        { id: 'pos', text: bi('Положительный, как и при 60°', 'Positive, as at 60°') },
        { id: 'zero', text: bi('Ноль', 'Zero') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'deg' && Number(c.value) === 120,
      resolve: (f) => (f[0].state.x < 0 ? 'neg' : f[0].state.x > 0 ? 'pos' : 'zero'),
      why: bi('Косинус — горизонтальная координата точки. При 90° точка стоит на самом верху, а дальше уходит влево, где горизонтальные координаты отрицательны: cos 120° = −0,5.', 'The cosine is the horizontal coordinate of the point. At 90° the point is at the very top, and after that it moves left, where horizontal coordinates are negative: cos 120° = −0.5.'),
    },
  ],
  tasks: [
    { id: 'rad1', label: bi('Подберите угол, при котором дуга длиннее радиуса, но короче двух радиусов.', 'Choose an angle at which the arc is longer than the radius but shorter than two radii.'), check: { when: 'plane.values.rad > 1 && plane.values.rad < 2' }, hint: bi('Один радиан равен примерно 57°.', 'One radian is about 57°.') },
    { id: 'half', label: bi('Найдите угол, при котором дуга равна π, половине окружности.', 'Find the angle at which the arc equals π, half the circle.'), check: { when: 'plane.values.deg = 180' } },
  ],
  run: (p) => {
    const deg = Number(p.deg);
    const c = circlePoint(deg);
    return [{ id: 'now', caption: bi('Модель в текущем состоянии.', 'The model in its current state.'), state: { deg, ...c, wave: !!p.wave, units: p.units === 'rad' ? 'rad' : 'deg' } } as Frame<CircleState>];
  },
  size: (n) => (n ? { w: 360, h: 260 } : { w: 700, h: 320 }),
  plane: (f) => {
    const s = f.state;
    const items: PlaneItem[] = [
      { t: 'param', f: (tt) => [Math.cos(tt), Math.sin(tt)], t0: 0, t1: 2 * Math.PI, fam: 'muted', sig: 'circle' },
      { t: 'param', f: (tt) => [1.08 * Math.cos(tt), 1.08 * Math.sin(tt)], t0: 0, t1: Math.max(1e-3, s.rad), fam: 'accent', sig: `arc${s.deg}` },
      { t: 'segment', a: [0, 0], b: [s.x, s.y], fam: 'muted' },
      { t: 'segment', a: [0, 0], b: [s.x, 0], fam: 'model', label: 'cos' },
      { t: 'segment', a: [s.x, 0], b: [s.x, s.y], fam: 'data', label: 'sin' },
      { t: 'point', at: [s.x, s.y], fam: 'accent', label: s.units === 'rad' ? `${en(s.rad)} rad` : `${s.deg}°` },
    ];
    if (s.units === 'rad') {
      items.push({ t: 'param', f: (tt) => [1.18 * Math.cos(tt), 1.18 * Math.sin(tt)], t0: 0, t1: 1, fam: 'error', sig: 'one-radian' });
      items.push({ t: 'label', at: [1.32 * Math.cos(0.5), 1.32 * Math.sin(0.5)], text: '1', fam: 'error' });
    }
    if (s.wave) {
      const x0 = 1.6;
      const k = 0.55;
      items.push({ t: 'fn', f: (x) => Math.sin((x - x0) / k), a: x0, b: x0 + k * 2 * Math.PI, fam: 'muted', dash: true, sig: 'wave' });
      items.push({ t: 'fn', f: (x) => Math.sin((x - x0) / k), a: x0, b: x0 + k * Math.max(1e-3, s.rad), fam: 'data', sig: `w${s.deg}` });
      items.push({ t: 'fn', f: (x) => Math.cos((x - x0) / k), a: x0, b: x0 + k * Math.max(1e-3, s.rad), fam: 'model', sig: `c${s.deg}` });
      items.push({ t: 'point', at: [x0 + k * s.rad, s.y], fam: 'data' });
      items.push({ t: 'point', at: [x0 + k * s.rad, s.x], fam: 'model' });
      items.push({ t: 'segment', a: [s.x, s.y], b: [x0 + k * s.rad, s.y], fam: 'muted', dash: true });
      items.push({ t: 'label', at: [x0 + k * Math.PI, -1.25], text: 'π', fam: 'muted' });
      items.push({ t: 'label', at: [x0 + k * 2 * Math.PI, -1.25], text: '2π', fam: 'muted' });
    }
    return { props: { x: s.wave ? [-1.4, 5.3] : [-1.6, 1.6], y: [-1.4, 1.4], grid: 0.5, items } };
  },
  values: (f) => ({ deg: f.state.deg, rad: f.state.rad, cos: f.state.x, sin: f.state.y }),
  describe: (f) => {
    const s = f.state;
    return bi(
      `Угол равен ${s.deg}°, а дуга имеет длину ${ru(s.rad)}, то есть угол равен ${ru(s.rad)} рад. Точка находится в (${ru(s.x)}; ${ru(s.y)}), поэтому косинус равен ${ru(s.x)}, а синус равен ${ru(s.y)}.`,
      `The angle is ${s.deg}°, the arc has length ${en(s.rad)}, that is ${en(s.rad)} radians. The point is at (${en(s.x)}; ${en(s.y)}): the cosine is ${en(s.x)} and the sine ${en(s.y)}.`,
    );
  },
  delta: (prev, next, c) => {
    if (c.kind !== 'param') return null;
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.id === 'units') return b.units === 'rad' ? bi('Угол теперь подписан в радианах, а красная дуга показывает угол, у которого дуга равна радиусу: это один радиан, около 57°.', 'The angle is now labelled in radians, and the red arc shows the angle whose arc equals the radius: one radian, about 57°.') : bi('Угол снова подписан в градусах.', 'The angle is labelled in degrees again.');
    if (c.id === 'wave') return b.wave ? bi('Справа появились две волны: над каждым углом отложены высота точки, то есть синус, и её горизонтальная координата, то есть косинус.', 'Two waves appeared on the right: above each angle the height of the point, the sine, and its horizontal coordinate, the cosine, are plotted.') : bi('Волна убрана, осталась окружность.', 'The wave is gone; the circle remains.');
    return bi(`Угол изменился с ${a.deg}° на ${b.deg}°: точка прошла по окружности дугу длиной ${ru(Math.abs(b.rad - a.rad))}, синус стал равен ${ru(b.y)}, а косинус стал равен ${ru(b.x)}.`, `The angle changed from ${a.deg}° to ${b.deg}°: the point travelled an arc of length ${en(Math.abs(b.rad - a.rad))}, the sine is now ${en(b.y)} and the cosine ${en(b.x)}.`);
  },
  done: bi('Включите волну и проведите угол от 0° до 360°: точка на окружности делает один оборот, а волна совершает одно колебание длиной 2π.', 'Turn on the wave and run the angle from 0° to 360°: the point makes one turn of the circle, and the wave one swing of length 2π.'),
};
