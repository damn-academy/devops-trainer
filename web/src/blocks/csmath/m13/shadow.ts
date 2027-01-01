// csmath.m13.shadow — «Тень вектора» (lesson 13.3). The vector v is a
// direction the learner drags; u is set by its length and by the angle it
// makes with v. A lamp shines perpendicular to v, and u casts a shadow on
// the line of v: its signed length is u·v / |v|, which turns negative when
// the angle passes 90°. The model writes the dot product both ways, by
// coordinates and as |u||v| cos θ, so the learner sees they agree. The break
// «Забыть разделить на длину v» draws the shadow as u·v itself, which
// misses the foot of the perpendicular whenever |v| ≠ 1.

import { bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { dot, len, num, scale, shadowFoot, vec, type Vec } from './logic';
import '../m00/plane-legend.css';

export interface ShadowState {
  u: Vec;
  v: Vec;
  theta: number;
  ulen: number;
  dot: number;
  shadow: number;
  foot: Vec;
  drawn: Vec;
  broken: boolean;
}

export function shadowRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<ShadowState>[] {
  const v: Vec = [Number(p.vx), Number(p.vy)];
  const theta = Number(p.angle);
  const ulen = Number(p.ulen);
  const base = Math.atan2(v[1], v[0]);
  const t = base + (theta * Math.PI) / 180;
  const r = (x: number) => Math.round(x * 1e9) / 1e9;
  const u: Vec = [r(ulen * Math.cos(t)), r(ulen * Math.sin(t))];
  const d = r(dot(u, v));
  const lv = len(v);
  const shadow = lv ? r(d / lv) : 0;
  const foot = lv ? shadowFoot(u, v) : [0, 0];
  const bad = broken.has('no-divide');
  const drawn = lv ? scale((bad ? d : shadow) / lv, v) : [0, 0];
  return [{ id: 'now', caption: bi('Меняйте угол θ и длину u, тяните конец v: тень u на прямой v меняет длину, а при тупом угле краснеет и уходит за начало координат. Две строки внизу считают скалярное произведение двумя способами, и числа в них совпадают.', 'Change the angle θ and the length of u, drag the tip of v: the shadow of u on the line of v changes its length, and with an obtuse angle it turns red and falls behind the origin. The two lines at the bottom compute the dot product in two ways, and their numbers agree.'), state: { u, v, theta, ulen, dot: d, shadow, foot, drawn, broken: bad } }];
}

export const shadowModel: PlaneModel<ShadowState> = {
  id: 'csmath.m13.shadow',
  block: 'csmath',
  title: bi('Тень вектора', 'The shadow of a vector'),
  summary: bi(
    'Вектор v задаёт направление, его конец можно тянуть. Вектор u задан длиной и углом θ, который он образует с v. Лампа светит перпендикулярно прямой v, и u отбрасывает на эту прямую тень: бирюзовый отрезок, пока угол острый, и красный, когда он тупой. Пунктир — луч света от конца u. Внизу скалярное произведение посчитано двумя способами: по координатам и через длины и косинус угла.',
    'The vector v sets a direction; you can drag its tip. The vector u is given by its length and by the angle θ it makes with v. A lamp shines perpendicular to the line of v, and u casts a shadow on that line: a teal segment while the angle is acute and a red one when it is obtuse. The dashed line is the ray of light from the tip of u. Below, the dot product is computed two ways: by coordinates and through the lengths and the cosine of the angle.',
  ),
  concepts: ['csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine'],
  knobs: [
    { id: 'vx', label: bi('Конец v: x', 'Tip of v: x'), kind: 'range', default: 2, min: -4, max: 4, step: 1, group: bi('Направление v', 'Direction v') },
    { id: 'vy', label: bi('Конец v: y', 'Tip of v: y'), kind: 'range', default: 0, min: -4, max: 4, step: 1, group: bi('Направление v', 'Direction v') },
    { id: 'angle', label: bi('Угол θ между u и v, градусы', 'The angle θ between u and v, degrees'), kind: 'range', default: 60, min: 0, max: 180, step: 15, group: bi('Вектор u', 'Vector u') },
    { id: 'ulen', label: bi('Длина u', 'Length of u'), kind: 'range', default: 3, min: 1, max: 4, step: 0.5, group: bi('Вектор u', 'Vector u') },
  ],
  breaks: [{ id: 'no-divide', label: bi('Забыть разделить на длину v: рисовать тень длиной u·v', 'Forget to divide by the length of v: draw the shadow with length u·v') }],
  breakTitle: bi('Сломать формулу тени', 'Break the shadow formula'),
  cards: {
    v: { title: bi('Направление v', 'Direction v'), what: bi('Вектор, на прямую которого падает тень. Длина тени от длины v не зависит, а скалярное произведение растёт вместе с ней: u·v = |v| · (длина тени).', 'The vector whose line receives the shadow. The length of the shadow does not depend on the length of v, while the dot product grows with it: u·v = |v| · (length of the shadow).'), who: bi('Тяните конец стрелки или меняйте ручки «Конец v».', 'Drag the tip of the arrow or change the knobs Tip of v.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('вектор v, задающий направление', 'the vector v that sets the direction') },
    { cls: 'pl-fam-data', text: bi('вектор u и луч света от его конца', 'the vector u and the ray of light from its tip') },
    { cls: 'pl-fam-model', text: bi('тень при остром угле: скалярное произведение положительно', 'the shadow at an acute angle: the dot product is positive') },
    { cls: 'pl-fam-error', text: bi('тень при тупом угле: скалярное произведение отрицательно', 'the shadow at an obtuse angle: the dot product is negative') },
  ],
  asks: [
    {
      id: 'obtuse',
      prompt: bi('Вы уже поворачивали u и видели, как меняется тень. Теперь угол θ вырастет больше 90°, а длины u и v останутся прежними. Какой знак будет у скалярного произведения u·v?', 'You have already turned u and seen the shadow change. Now the angle θ will grow past 90°, and the lengths of u and v stay the same. What sign will the dot product u·v have?'),
      options: [
        { id: 'neg', text: bi('Отрицательный: тень ляжет за начало координат', 'Negative: the shadow falls behind the origin') },
        { id: 'pos', text: bi('Положительный: длины ведь положительны', 'Positive: lengths are positive after all') },
        { id: 'zero', text: bi('Ноль: векторы уже не направлены друг на друга', 'Zero: the vectors no longer point towards each other') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'angle' && Number(c.value) > 90 && Number(p.angle) <= 90 && Number(p.angle) !== 60,
      resolve: (f) => {
        const d = f[f.length - 1].state.dot;
        return d < 0 ? 'neg' : d > 0 ? 'pos' : 'zero';
      },
      why: bi('u·v = |u||v| cos θ, а косинус угла больше 90° отрицателен: точка единичной окружности уходит левее вертикальной оси. Длины положительны, но знак даёт косинус, и тень ложится на прямую v по другую сторону от начала.', 'u·v = |u||v| cos θ, and the cosine of an angle above 90° is negative: the point of the unit circle moves left of the vertical axis. The lengths are positive, but the cosine sets the sign, and the shadow falls on the line of v on the other side of the origin.'),
    },
  ],
  tasks: [
    { id: 'zero', label: bi('Сделайте скалярное произведение равным нулю.', 'Make the dot product zero.'), check: { when: 'plane.values.dot = 0 && plane.values.vlen > 0' }, hint: bi('Тень исчезает, когда свет падает вдоль u.', 'The shadow disappears when the light falls along u.') },
    { id: 'neg', label: bi('Добейтесь отрицательной тени.', 'Get a negative shadow.'), check: { when: 'plane.values.shadow < 0' } },
    { id: 'unit', label: bi('Сделайте длину v равной 1 и сравните длину тени со скалярным произведением.', 'Make the length of v equal to 1 and compare the length of the shadow with the dot product.'), check: { when: 'plane.values.vlen = 1' }, hint: bi('Например, v = (1; 0) или v = (0; −1).', 'For example, v = (1; 0) or v = (0; −1).') },
  ],
  firstTouch: 'knob-angle',
  firstTouchLabel: bi('Поверните u', 'Turn u'),
  run: (p, broken) => shadowRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 440, h: 440 }),
  plane: (f) => {
    const s = f.state;
    const P = (x: Vec) => x as [number, number];
    const items: PlaneItem[] = [];
    if (len(s.v)) items.push({ t: 'line', a: [0, 0], b: P(s.v), fam: 'muted', dash: true });
    items.push({ t: 'segment', a: P(s.u), b: P(s.foot), fam: 'data', dash: true });
    if (Math.hypot(s.drawn[0], s.drawn[1]) > 1e-9) items.push({ t: 'segment', a: [0, 0], b: P(s.drawn), fam: s.dot < 0 ? 'error' : 'model', label: s.broken ? `u·v = ${num(s.dot, 'en')}` : num(s.shadow, 'en') });
    items.push({ t: 'vector', to: P(s.v), fam: 'accent' });
    items.push({ t: 'vector', to: P(s.u), fam: 'data', label: 'u' });
    items.push({ t: 'label', at: [-4.8, -3.9], text: `u·v = ${num(s.u[0], 'en')}·${num(s.v[0], 'en')} + ${num(s.u[1], 'en')}·${num(s.v[1], 'en')} = ${num(s.dot, 'en')}`, fam: 'muted' });
    items.push({ t: 'label', at: [-4.8, -4.6], text: `|u||v|cos θ = ${num(s.ulen, 'en')}·${num(len(s.v), 'en')}·cos ${s.theta}° = ${num(s.ulen * len(s.v) * Math.cos((s.theta * Math.PI) / 180), 'en')}`, fam: 'muted' });
    return { props: { x: [-5, 5], y: [-5, 5], grid: 1, items } };
  },
  points: (f) => [{ key: 'v', label: 'v', at: f.state.v as [number, number], kx: 'vx', ky: 'vy', card: 'v', coords: true, within: { x: [-4, 4], y: [-4, 4] } }],
  values: (f) => ({ dot: f.state.dot, shadow: f.state.shadow, vlen: Math.round(len(f.state.v) * 1e9) / 1e9, angle: f.state.theta }),
  describe: (f) => {
    const s = f.state;
    const brokeRu = s.broken ? ` Формула сломана: нарисован отрезок длиной u·v = ${num(s.dot, 'ru')}, и его конец не совпадает с основанием луча света.` : '';
    const brokeEn = s.broken ? ` The formula is broken: the segment drawn has length u·v = ${num(s.dot, 'en')}, and its end misses the foot of the ray of light.` : '';
    return bi(
      `u = ${vec(s.u, 'ru')}, v = ${vec(s.v, 'ru')}, угол ${s.theta}°. Скалярное произведение u·v = ${num(s.dot, 'ru')}, длина тени u·v/|v| = ${num(s.shadow, 'ru')}.${brokeRu}`,
      `u = ${vec(s.u, 'en')}, v = ${vec(s.v, 'en')}, angle ${s.theta}°. The dot product u·v = ${num(s.dot, 'en')}, the length of the shadow u·v/|v| = ${num(s.shadow, 'en')}.${brokeEn}`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.broken ? bi(`Теперь тень рисуется длиной u·v вместо u·v/|v|. При |v| = ${num(len(b.v), 'ru')} отрезок ${len(b.v) === 1 ? 'совпадает с тенью, потому что делить на 1 нечего' : 'уходит мимо основания луча: длина тени не равна скалярному произведению, пока v не единичной длины'}.`, `Now the shadow is drawn with length u·v instead of u·v/|v|. With |v| = ${num(len(b.v), 'en')} the segment ${len(b.v) === 1 ? 'matches the shadow, because there is nothing to divide by' : 'misses the foot of the ray: the shadow is not the dot product unless v has length 1'}.`) : bi('Тень снова считается как u·v/|v|.', 'The shadow is computed as u·v/|v| again.');
    if (c.kind !== 'param') return null;
    return bi(`Скалярное произведение изменилось с ${num(a.dot, 'ru')} на ${num(b.dot, 'ru')}, длина тени — с ${num(a.shadow, 'ru')} на ${num(b.shadow, 'ru')}.`, `The dot product changed from ${num(a.dot, 'en')} to ${num(b.dot, 'en')}, the length of the shadow from ${num(a.shadow, 'en')} to ${num(b.shadow, 'en')}.`);
  },
  done: bi('Проведите угол от 0° до 180°: тень укорачивается, исчезает при 90° и вырастает по другую сторону, а скалярное произведение повторяет её знак.', 'Run the angle from 0° to 180°: the shadow shortens, vanishes at 90° and grows on the other side, and the dot product follows its sign.'),
};
