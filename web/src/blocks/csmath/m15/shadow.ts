// Model «Тень на плоскость» (csmath.m15.shadow, lesson 15.1): a vector b over
// the plane spanned by a₁ and a₂. The learner moves b with three knobs and
// tilts the plane; the projection p and the error e = b − p are rebuilt, and
// the right angle between e and the plane is marked. The break drops the
// shadow straight down instead of along the perpendicular, and the error
// stops being perpendicular and gets longer.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { Obj } from '../../../engine/scene';
import { add, cross, dot, dropVertical, len, projPlane, scale, sub, type V3 } from './logic';
import { num } from '../m14/logic';
import '../m00/plane-legend.css';

export interface ShadowState {
  a1: V3;
  a2: V3;
  n: V3;
  b: V3;
  p: V3;
  e: V3;
  /** The true projection, also when the broken model drops the shadow vertically. */
  pTrue: V3;
  tilt: number;
  broken: boolean;
  yaw: number;
  pitch: number;
}

const r1 = (x: number) => Math.round(x * 100) / 100;
const v3 = (v: V3, lang: 'ru' | 'en' = 'ru') => `(${v.map((x) => num(r1(x), lang)).join(lang === 'ru' ? '; ' : ', ')})`;

export function shadowRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<ShadowState>[] {
  const tilt = Number(p.tilt);
  const rad = (tilt * Math.PI) / 180;
  const a1: V3 = [2, 0, 0];
  const a2: V3 = [0, 2 * Math.cos(rad), 2 * Math.sin(rad)];
  const n = cross(a1, a2);
  const b: V3 = [Number(p.bx), Number(p.by), Number(p.bz)];
  const pTrue = projPlane(b, a1, a2);
  const bad = broken.has('vertical');
  const pp = bad ? dropVertical(b, n) : pTrue;
  const e = sub(b, pp);
  const s: ShadowState = { a1, a2, n, b, p: pp, e, pTrue, tilt, broken: bad, yaw: Number(p.yaw), pitch: Number(p.pitch) };
  return [{ id: 'now', caption: caption(s), state: s }];
}

function caption(s: ShadowState): Bi {
  if (s.broken) {
    const el = len(s.e), et = len(sub(s.b, s.pTrue));
    return bi(
      `Тень опущена вертикально вниз, а не по перпендикуляру к плоскости: ошибка e не перпендикулярна плоскости, e·a₂ = ${num(r1(dot(s.e, s.a2)))}, и её длина ${num(r1(el))} больше, чем у настоящей проекции, ${num(r1(et))}.`,
      `The shadow is dropped straight down, not along the perpendicular to the plane: the error e is not perpendicular to the plane, e·a₂ = ${num(r1(dot(s.e, s.a2)), 'en')}, and its length ${num(r1(el), 'en')} is greater than that of the true projection, ${num(r1(et), 'en')}.`,
    );
  }
  return bi(
    `Свет падает на плоскость по перпендикуляру, и вектор b = ${v3(s.b)} отбросил на неё тень p = ${v3(s.p)}. Ошибка e = b − p перпендикулярна плоскости: e·a₁ = 0 и e·a₂ = 0. Нажмите «Поднять конец b» или «Наклонить плоскость» и смотрите, сохранится ли прямой угол.`,
    `Light falls on the plane along the perpendicular, and the vector b = ${v3(s.b, 'en')} has cast the shadow p = ${v3(s.p, 'en')} on it. The error e = b − p is perpendicular to the plane: e·a₁ = 0 and e·a₂ = 0. Press “Raise the tip of b” or “Tilt the plane” and watch whether the right angle stays.`,
  );
}

const coord = (id: string, ru: string, en: string, d: number) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -2, max: 2.5, step: 0.5, group: bi('Вектор b', 'The vector b') });

/** Dots along the two legs of a right-angle mark at p. */
function corner(p: V3, u: V3, w: V3): V3[] {
  const lu = len(u), lw = len(w);
  if (lu < 1e-9 || lw < 1e-9) return [];
  const a = scale(0.3 / lu, u), c = scale(0.3 / lw, w);
  const pts: V3[] = [];
  for (let i = 0; i <= 6; i++) pts.push(add(add(p, a), scale(i / 6, c)));
  for (let i = 0; i <= 6; i++) pts.push(add(add(p, c), scale(i / 6, a)));
  return pts;
}

export const shadowModel: PlaneModel<ShadowState> = {
  id: 'csmath.m15.shadow',
  block: 'csmath',
  title: bi('Тень на плоскость', 'A shadow on a plane'),
  summary: bi(
    'Серая плоскость натянута на векторы a₁ и a₂. Коричневый вектор b висит над ней, бирюзовый вектор p — его тень на плоскости, а красный вектор e идёт от тени к концу b. Ручки двигают конец b и наклоняют плоскость; рисунок поворачивается перетаскиванием. Точки у основания e отмечают прямой угол: ошибка e всегда перпендикулярна плоскости, и поэтому p — ближайшая к b точка плоскости.',
    'The grey plane is spanned by the vectors a₁ and a₂. The brown vector b hangs above it, the teal vector p is its shadow on the plane, and the red vector e goes from the shadow to the tip of b. The knobs move the tip of b and tilt the plane; drag the drawing to turn it. The dots at the foot of e mark the right angle: the error e is always perpendicular to the plane, and that is why p is the point of the plane closest to b.',
  ),
  concepts: ['csmath.orthogonality', 'csmath.projection'],
  knobs: [
    coord('bx', 'Конец b: x', 'Tip of b: x', 1.5),
    coord('by', 'Конец b: y', 'Tip of b: y', 1),
    coord('bz', 'Конец b: z, высота над полом', 'Tip of b: z, the height above the floor', 1.5),
    { id: 'tilt', label: bi('Наклон плоскости, градусы', 'Tilt of the plane, degrees'), kind: 'range', default: 0, min: 0, max: 60, step: 15, group: bi('Плоскость', 'The plane') },
    { id: 'yaw', label: bi('Поворот рисунка, градусы', 'Turn of the drawing, degrees'), kind: 'range', default: 35, min: 0, max: 345, step: 15, group: bi('Вид', 'View') },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 20, min: 0, max: 90, step: 15, group: bi('Вид', 'View') },
  ],
  breaks: [{ id: 'vertical', label: bi('Опускать тень вертикально вниз, а не по перпендикуляру', 'Drop the shadow straight down, not along the perpendicular') }],
  breakTitle: bi('Сломать проекцию', 'Break the projection'),
  actions: [
    { id: 'raise', label: bi('Поднять конец b на 0,5', 'Raise the tip of b by 0.5'), apply: (p) => ({ ...p, bz: Number(p.bz) >= 2.5 ? -1 : Number(p.bz) + 0.5 }) },
    { id: 'tilt', label: bi('Наклонить плоскость ещё на 15°', 'Tilt the plane by 15° more'), apply: (p) => ({ ...p, tilt: Number(p.tilt) >= 60 ? 0 : Number(p.tilt) + 15 }) },
  ],
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  cards: {
    plane: { title: bi('Плоскость столбцов', 'The column plane'), what: bi('Все комбинации x₁a₁ + x₂a₂, то есть все векторы вида Ax для матрицы A со столбцами a₁ и a₂.', 'All combinations x₁a₁ + x₂a₂, that is, all vectors Ax for the matrix A with columns a₁ and a₂.'), who: bi('Ручка «Наклон плоскости» поворачивает её вокруг оси x.', 'The knob Tilt of the plane turns it about the x axis.'), whoLabel: bi('Как изменить', 'How to change it') },
    readout: { title: bi('Проверка прямого угла', 'Checking the right angle'), what: bi('Скалярные произведения ошибки e со столбцами a₁ и a₂. Оба равны нулю, только когда e перпендикулярна плоскости.', 'The dot products of the error e with the columns a₁ and a₂. Both are zero only when e is perpendicular to the plane.'), who: bi('Меняются вместе с b и наклоном.', 'They change with b and the tilt.'), whoLabel: bi('Что их меняет', 'What changes them') },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('плоскость и векторы a₁, a₂, на которые она натянута', 'the plane and the vectors a₁, a₂ that span it') },
    { cls: 'pl-fam-accent', text: bi('вектор b', 'the vector b') },
    { cls: 'pl-fam-model', text: bi('тень p и отметка прямого угла', 'the shadow p and the right-angle mark') },
    { cls: 'pl-fam-error', text: bi('ошибка e = b − p', 'the error e = b − p') },
  ],
  asks: [
    {
      id: 'lift',
      prompt: bi('Плоскость горизонтальна, как пол, и вы ещё раз меняете высоту конца b. Что станет с тенью p?', 'The plane is horizontal, like a floor, and you change the height of the tip of b once more. What happens to the shadow p?'),
      options: [
        { id: 'stay', text: bi('Останется на месте: b движется по перпендикуляру к плоскости, и вырастет только e', 'It stays put: b moves along the perpendicular to the plane, and only e grows') },
        { id: 'moves', text: bi('Сдвинется вслед за b', 'It moves after b') },
        { id: 'grows', text: bi('Станет длиннее или короче вместе с b', 'It gets longer or shorter together with b') },
      ],
      // Asked on the second change of the height: the learner has already seen one change happen.
      trigger: (c, p) => ((c.kind === 'param' && c.id === 'bz') || (c.kind === 'action' && c.id === 'raise')) && Number(p.tilt) === 0 && Number(p.bz) !== 1.5,
      resolve: (f) => {
        const s = f[f.length - 1].state;
        return Math.abs(s.p[0] - s.b[0]) < 1e-9 && Math.abs(s.p[1] - s.b[1]) < 1e-9 && Math.abs(s.p[2]) < 1e-9 ? 'stay' : 'moves';
      },
      why: bi('Ошибка e = b − p перпендикулярна плоскости. Когда плоскость горизонтальна, перпендикуляр к ней вертикален, и высота b меняется вдоль него: меняется длина e, а точка плоскости, ближайшая к b, не меняется.', 'The error e = b − p is perpendicular to the plane. When the plane is horizontal, the perpendicular to it is vertical, and the height of b changes along it: the length of e changes, while the point of the plane closest to b does not change.'),
    },
  ],
  tasks: [
    { id: 'inplane', label: bi('Поставьте b так, чтобы ошибка исчезла.', 'Place b so that the error vanishes.'), check: { when: 'plane.values.elen < 0.001 && plane.values.blen > 0' }, hint: bi('Ошибка равна нулю, когда b уже лежит в плоскости. При горизонтальной плоскости это z = 0.', 'The error is zero when b already lies in the plane. With a horizontal plane that is z = 0.') },
    { id: 'normal', label: bi('Поставьте ненулевой b так, чтобы его тень стала нулём.', 'Place a nonzero b so that its shadow becomes zero.'), check: { when: 'plane.values.plen < 0.001 && plane.values.blen > 0' }, hint: bi('Тень нулевая, когда b перпендикулярен плоскости, то есть смотрит по перпендикуляру к a₁ и a₂.', 'The shadow is zero when b is perpendicular to the plane, that is, points along the perpendicular to a₁ and a₂.') },
    { id: 'tilted', label: bi('Наклоните плоскость на 45° и включите поломку: насколько вертикальная тень хуже настоящей?', 'Tilt the plane by 45° and turn on the break: how much worse is the vertical shadow than the true one?'), check: { when: 'plane.values.tilt = 45 && plane.values.broken = true && plane.values.worse > 0.01' }, hint: bi('Нужна плоскость под наклоном и b, который не лежит в ней: сравните длину ошибки в подписи над рисунком.', 'You need a tilted plane and a b that does not lie in it: compare the length of the error in the caption above the drawing.') },
  ],
  firstTouch: 'act-raise',
  run: (p, broken) => shadowRun(p, broken),
  size: (n) => (n ? { w: 360, h: 420 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const items: PlaneItem[] = [
      { t: 'plane3', normal: s.n, d: 0, fam: 'muted' },
      { t: 'vector3', to: s.a1, fam: 'muted', label: 'a₁' },
      { t: 'vector3', to: s.a2, fam: 'muted', label: 'a₂' },
      { t: 'vector3', to: s.b, fam: 'accent', label: 'b' },
    ];
    if (len(s.p) > 1e-9) items.push({ t: 'vector3', to: s.p, fam: 'model', label: 'p' });
    if (len(s.e) > 1e-9) {
      items.push({ t: 'vector3', from: s.p, to: s.b, fam: 'error', label: 'e' });
      if (!s.broken) {
        const along = len(s.p) > 1e-9 ? scale(-1, s.p) : s.a1;
        items.push({ t: 'cloud3', pts: corner(s.p, along, s.e), fam: 'model' });
      }
    }
    const box = narrow ? { x: 0, y: 60, w: 360, h: 360 } : { x: 200, y: 0, w: 440, h: 440 };
    return { props: { d3: { yaw: s.yaw, pitch: s.pitch, radius: 2.5 }, items }, box };
  },
  extra: (f, v) => {
    const s = f.state;
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    const d1 = r1(dot(s.e, s.a1)), d2 = r1(dot(s.e, s.a2));
    const ok = Math.abs(d1) < 1e-9 && Math.abs(d2) < 1e-9;
    const w = v.narrow ? 170 : 190;
    const lines: [string, string | undefined][] = [
      [`b = ${v3(s.b, lang)}`, undefined],
      [`p = ${v3(s.p, lang)}`, undefined],
      [`|e| = ${num(r1(len(s.e)), lang)}`, undefined],
      [`e·a₁ = ${num(d1, lang)}`, ok ? 'ok' : 'err'],
      [`e·a₂ = ${num(d2, lang)}`, ok ? 'ok' : 'err'],
    ];
    if (v.narrow) {
      return lines.map(([text, state], i): Obj => ({ key: `r${i}`, kind: 'text', x: i < 3 ? 6 : 186, y: 4 + 18 * (i < 3 ? i : i - 3), w: 170, h: 16, label: text, state: state as Obj['state'], props: { mono: true, size: 'small' }, card: 'readout' }));
    }
    return lines.map(([text, state], i): Obj => ({ key: `r${i}`, kind: 'text', x: 8, y: 120 + 24 * i, w, h: 18, label: text, state: state as Obj['state'], props: { mono: true }, card: 'readout' }));
  },
  values: (f) => {
    const s = f.state;
    return { elen: len(s.e), plen: len(s.p), blen: len(s.b), tilt: s.tilt, broken: s.broken, worse: len(s.e) - len(sub(s.b, s.pTrue)), perp: Math.abs(dot(s.e, s.a1)) < 1e-9 && Math.abs(dot(s.e, s.a2)) < 1e-9 };
  },
  describe: (f) => {
    const s = f.state;
    return bi(
      `Плоскость наклонена на ${s.tilt}°. b = ${v3(s.b)}, тень p = ${v3(s.p)}, ошибка e = ${v3(s.e)} длины ${num(r1(len(s.e)))}; e·a₁ = ${num(r1(dot(s.e, s.a1)))}, e·a₂ = ${num(r1(dot(s.e, s.a2)))}.`,
      `The plane is tilted by ${s.tilt}°. b = ${v3(s.b, 'en')}, the shadow p = ${v3(s.p, 'en')}, the error e = ${v3(s.e, 'en')} of length ${num(r1(len(s.e)), 'en')}; e·a₁ = ${num(r1(dot(s.e, s.a1)), 'en')}, e·a₂ = ${num(r1(dot(s.e, s.a2)), 'en')}.`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.broken ? bi('Теперь тень падает вертикально вниз. На горизонтальной плоскости это то же самое, а на наклонной ошибка перестаёт быть перпендикулярной и удлиняется.', 'Now the shadow falls straight down. On a horizontal plane this is the same thing, and on a tilted one the error stops being perpendicular and gets longer.') : bi('Тень снова падает по перпендикуляру к плоскости.', 'The shadow falls along the perpendicular to the plane again.');
    if (c.kind !== 'param') return null;
    if (c.id === 'tilt') return bi(`Плоскость повернулась на ${b.tilt}°. Тень p переехала, но e по-прежнему перпендикулярна плоскости.`, `The plane turned to ${b.tilt}°. The shadow p moved, but e is still perpendicular to the plane.`);
    if (c.id === 'yaw' || c.id === 'pitch') return null;
    const moved = len(sub(a.p, b.p)) > 1e-9;
    return moved
      ? bi(`Конец b сдвинулся, тень переехала в ${v3(b.p)}, а длина ошибки стала ${num(r1(len(b.e)))}.`, `The tip of b moved, the shadow went to ${v3(b.p, 'en')}, and the length of the error became ${num(r1(len(b.e)), 'en')}.`)
      : bi(`Конец b сдвинулся вдоль перпендикуляра к плоскости: тень осталась в ${v3(b.p)}, изменилась только ошибка, её длина теперь ${num(r1(len(b.e)))}.`, `The tip of b moved along the perpendicular to the plane: the shadow stayed at ${v3(b.p, 'en')}, only the error changed, its length is now ${num(r1(len(b.e)), 'en')}.`);
  },
  done: bi('Наклоните плоскость и поднимите b: тень сдвигается, а точки прямого угла у основания e остаются на месте. Включите поломку и сравните длину ошибки с настоящей.', 'Tilt the plane and raise b: the shadow moves, and the right-angle dots at the foot of e stay. Turn on the break and compare the length of the error with the true one.'),
};
