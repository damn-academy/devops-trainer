// csmath.m16.bowl — «Чаша и седло» (lesson «Положительная определённость и
// квадратичные формы»). The surface z = xᵀAx of a symmetric matrix
// A = [a b; b d] drawn in 3D; the knobs change a, b and d, and the surface
// becomes a bowl (both eigenvalues positive), a saddle (signs differ), a
// trough (one eigenvalue zero) or an upturned bowl. The view «сверху» shows
// the level lines with the eigen directions dashed: the axes of the ellipses
// lie along them. The corner gives the eigenvalues and the verdict of the
// criterion «a > 0 and ad − b² > 0». The break checks only the diagonal,
// a > 0 and d > 0, which calls a saddle positive when b is large.

import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { mat, num, type M2 } from '../m14/logic';
import { eig2 } from './logic';
import '../m00/plane-legend.css';

export type Shape = 'bowl' | 'cap' | 'saddle' | 'trough' | 'flat';
export interface BowlState {
  m: M2;
  l: [number, number];
  v: [number, number][];
  shape: Shape;
  /** The verdict of the criterion a > 0, ad − b² > 0. */
  pd: boolean;
  /** The verdict of the broken test a > 0, d > 0. */
  diagSays: boolean;
  diag: boolean;
  view: string;
  yaw: number;
  pitch: number;
}

export const DEFAULT = { a: 2, b: 0, d: 1 };
const r2 = (x: number, lang: 'ru' | 'en' = 'ru') => num(Math.round(x * 100) / 100, lang);
export const qf = (m: M2) => (x: number, y: number) => m[0] * x * x + 2 * m[1] * x * y + m[3] * y * y;

export function shapeOf(l: [number, number]): Shape {
  const z = (x: number) => Math.abs(x) < 1e-9;
  if (z(l[0]) && z(l[1])) return 'flat';
  if (z(l[0]) || z(l[1])) return 'trough';
  if (l[0] > 0 && l[1] > 0) return 'bowl';
  if (l[0] < 0 && l[1] < 0) return 'cap';
  return 'saddle';
}

const NAMES: Record<Shape, [string, string]> = {
  bowl: ['чаша', 'a bowl'],
  cap: ['перевёрнутая чаша', 'an upturned bowl'],
  saddle: ['седло', 'a saddle'],
  trough: ['жёлоб', 'a trough'],
  flat: ['плоскость', 'a flat plane'],
};

function caption(s: BowlState): Bi {
  const [ru, en] = NAMES[s.shape];
  const lRu = `λ₁ = ${r2(s.l[0])}, λ₂ = ${r2(s.l[1])}`, lEn = `λ₁ = ${r2(s.l[0], 'en')}, λ₂ = ${r2(s.l[1], 'en')}`;
  const why: Record<Shape, [string, string]> = {
    bowl: ['оба собственных значения положительны, и форма растёт в любом направлении от нуля', 'both eigenvalues are positive, and the form grows in every direction from zero'],
    cap: ['оба собственных значения отрицательны, и форма убывает в любом направлении', 'both eigenvalues are negative, and the form falls in every direction'],
    saddle: ['собственные значения разных знаков: вдоль одного собственного направления форма растёт, вдоль другого убывает', 'the eigenvalues have different signs: along one eigen direction the form grows, along the other it falls'],
    trough: ['одно собственное значение равно нулю, и вдоль его направления форма не меняется', 'one eigenvalue is zero, and along its direction the form does not change'],
    flat: ['оба собственных значения равны нулю', 'both eigenvalues are zero'],
  };
  const brRu = s.diag ? ` Поломка смотрит только на диагональ и говорит «${s.diagSays ? 'положительно определена' : 'не определена'}»${s.diagSays !== s.pd ? ', и это неверно' : ''}.` : '';
  const brEn = s.diag ? ` The break looks only at the diagonal and says “${s.diagSays ? 'positive definite' : 'not definite'}”${s.diagSays !== s.pd ? ', which is wrong' : ''}.` : '';
  return bi(
    `Поверхность z = xᵀAx для A = ${mat(s.m)} — ${ru}: ${why[s.shape][0]} (${lRu}).${brRu}`,
    `The surface z = xᵀAx for A = ${mat(s.m, 'en')} is ${en}: ${why[s.shape][1]} (${lEn}).${brEn}`,
  );
}

export function bowlRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<BowlState>[] {
  const a = Number(p.a), b = Number(p.b), d = Number(p.d);
  const m: M2 = [a, b, b, d];
  const e = eig2(m);
  const l: [number, number] = [e.l[0], e.l[1]];
  const v = e.all ? [[1, 0], [0, 1]] as [number, number][] : e.v;
  const s: BowlState = { m, l, v, shape: shapeOf(l), pd: a > 0 && a * d - b * b > 0, diagSays: a > 0 && d > 0, diag: broken.has('diag'), view: String(p.view ?? 'surface'), yaw: Number(p.yaw), pitch: Number(p.pitch) };
  return [{ id: 'now', caption: caption(s), state: s }];
}

const range = (id: string, ru: string, en: string, dflt: number) => ({ id, label: bi(ru, en), kind: 'range' as const, default: dflt, min: -2, max: 2, step: 0.5, group: bi('Матрица A = [a b; b d]', 'The matrix A = [a b; b d]') });
const isDefault = (p: Record<string, unknown>) => Number(p.a) === DEFAULT.a && Number(p.b) === DEFAULT.b && Number(p.d) === DEFAULT.d;
const detOf = (p: Record<string, unknown>) => Number(p.a) * Number(p.d) - Number(p.b) ** 2;

export const bowlModel: PlaneModel<BowlState> = {
  id: 'csmath.m16.bowl',
  block: 'csmath',
  title: bi('Чаша и седло', 'A bowl and a saddle'),
  summary: bi(
    'Поверхность показывает значение квадратичной формы xᵀAx = ax² + 2bxy + dy² над каждой точкой плоскости. Если форма положительна при любом ненулевом x, поверхность — чаша с дном в нуле; если знаки собственных значений разные — седло; если одно из них ноль — жёлоб. Вид сверху рисует линии уровня, на которых форма постоянна, и пунктиром собственные направления A.',
    'The surface shows the value of the quadratic form xᵀAx = ax² + 2bxy + dy² above every point of the plane. If the form is positive for every nonzero x, the surface is a bowl with its bottom at zero; if the eigenvalues have different signs, it is a saddle; if one of them is zero, it is a trough. The top view draws the level lines, where the form is constant, and the eigen directions of A dashed.',
  ),
  concepts: ['csmath.quadratic-form', 'csmath.positive-definite'],
  knobs: [
    range('a', 'a: элемент слева вверху, при x²', 'a: the top-left entry, at x²', DEFAULT.a),
    range('b', 'b: элементы вне диагонали, при 2xy', 'b: the off-diagonal entries, at 2xy', DEFAULT.b),
    range('d', 'd: элемент справа внизу, при y²', 'd: the bottom-right entry, at y²', DEFAULT.d),
    {
      id: 'view', label: bi('Вид', 'View'), kind: 'choice', default: 'surface', group: bi('Вид', 'View'),
      options: [
        { id: 'surface', label: bi('поверхность сбоку', 'the surface from the side') },
        { id: 'levels', label: bi('сверху: линии уровня', 'from above: level lines') },
      ],
    },
    { id: 'yaw', label: bi('Поворот рисунка, градусы', 'Turn of the drawing, degrees'), kind: 'range', default: 30, min: 0, max: 345, step: 15, group: bi('Вид', 'View'), when: (p) => p.view !== 'levels' },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 30, min: 0, max: 90, step: 15, group: bi('Вид', 'View'), when: (p) => p.view !== 'levels' },
  ],
  breaks: [{ id: 'diag', label: bi('Проверять только диагональ: a > 0 и d > 0', 'Check only the diagonal: a > 0 and d > 0') }],
  breakTitle: bi('Сломать проверку', 'Break the test'),
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  cards: {
    plane: { title: bi('Поверхность z = xᵀAx', 'The surface z = xᵀAx'), what: bi('Над точкой (x; y) поднята высота ax² + 2bxy + dy². В нуле высота всегда 0.', 'Above the point (x, y) the height ax² + 2bxy + dy² is raised. At zero the height is always 0.'), who: bi('Тяните рисунок, чтобы повернуть его, и меняйте a, b, d ручками.', 'Drag the drawing to turn it, and change a, b, d with the knobs.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-model', text: bi('линии уровня формы (вид сверху)', 'the level lines of the form (top view)') },
    { cls: 'pl-fam-accent', text: bi('собственные направления A', 'the eigen directions of A') },
    { cls: 'pl-fam-error', text: bi('отрицательные уровни у седла', 'negative levels of a saddle') },
  ],
  asks: [
    {
      id: 'saddle',
      prompt: bi('Вы уже меняли элементы матрицы и видели, как меняется поверхность. Сейчас определитель ad − b² станет отрицательным, а значит, собственные значения будут разных знаков. Какой станет поверхность?', 'You have already changed the entries of the matrix and seen the surface change. Now the determinant ad − b² becomes negative, which means the eigenvalues have different signs. What will the surface become?'),
      options: [
        { id: 'saddle', text: bi('Седлом: вдоль одного направления вверх, вдоль другого вниз', 'A saddle: up along one direction, down along the other') },
        { id: 'cap', text: bi('Перевёрнутой чашей: вниз в любом направлении', 'An upturned bowl: down in every direction') },
        { id: 'trough', text: bi('Жёлобом: вдоль одного направления поверхность ровная', 'A trough: the surface is level along one direction') },
      ],
      trigger: (c, p) => {
        if (c.kind !== 'param' || !['a', 'b', 'd'].includes(c.id) || isDefault(p)) return false;
        return detOf(p) >= 0 && detOf({ ...p, [c.id]: c.value }) < 0;
      },
      resolve: (f) => f[f.length - 1].state.shape,
      why: bi('Определитель равен произведению собственных значений, а их знаки задают форму: вдоль собственного вектора с λ > 0 высота растёт как λt², с λ < 0 убывает. Разные знаки дают седло, и форма уже не положительно определена.', 'The determinant equals the product of the eigenvalues, and their signs set the shape: along an eigenvector with λ > 0 the height grows as λt², with λ < 0 it falls. Different signs give a saddle, and the form is no longer positive definite.'),
    },
    {
      id: 'axes',
      prompt: bi('Вы уже видели чашу сбоку с ненулевым b. Сейчас модель покажет её сверху: линии уровня будут эллипсами. Куда смотрят оси этих эллипсов?', 'You have already seen the bowl from the side with a nonzero b. Now the model shows it from above: the level lines will be ellipses. Where do the axes of these ellipses point?'),
      options: [
        { id: 'eigen', text: bi('Вдоль собственных векторов матрицы A', 'Along the eigenvectors of the matrix A') },
        { id: 'coord', text: bi('Вдоль осей координат x и y', 'Along the coordinate axes x and y') },
        { id: 'diag', text: bi('Всегда вдоль диагоналей y = x и y = −x', 'Always along the diagonals y = x and y = −x') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'view' && c.value === 'levels' && Number(p.b) !== 0 && detOf(p) > 0 && Number(p.a) > 0,
      resolve: () => 'eigen',
      why: bi('В базисе из собственных векторов форма записывается без смешанного члена: λ₁u² + λ₂w². Линия уровня λ₁u² + λ₂w² = c — эллипс с осями вдоль u и w, то есть вдоль собственных векторов; короче та ось, где λ больше.', 'In the basis of eigenvectors the form has no mixed term: λ₁u² + λ₂w². The level line λ₁u² + λ₂w² = c is an ellipse with axes along u and w, that is, along the eigenvectors; the axis with the larger λ is the shorter one.'),
    },
  ],
  tasks: [
    { id: 'tilted-bowl', label: bi('Сделайте наклонную чашу: b ≠ 0, а форма всё ещё положительно определена.', 'Make a tilted bowl: b ≠ 0 while the form is still positive definite.'), check: { when: 'plane.values.b != 0 && plane.values.pd = true' }, hint: bi('Нужно ad > b²: например, a = d = 2 и b = 1.', 'You need ad > b²: for example, a = d = 2 and b = 1.') },
    { id: 'fool', label: bi('Обманите поломку: найдите седло с положительными a и d.', 'Fool the break: find a saddle with positive a and d.'), check: { when: 'plane.values.diagsays = true && plane.values.shape = "saddle"' }, hint: bi('Возьмите b больше, чем √(ad): например, a = d = 1 и b = 1,5.', 'Take b larger than √(ad): for example, a = d = 1 and b = 1.5.') },
  ],
  firstTouch: 'knob-d',
  firstTouchLabel: bi('Уменьшайте d и следите за поверхностью', 'Lower d and watch the surface'),
  run: (p, broken) => bowlRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const q = qf(s.m);
    const lt = `λ₁ = ${r2(s.l[0], lang())}, λ₂ = ${r2(s.l[1], lang())}`;
    const verdict = s.diag ? `a > 0, d > 0 → ${s.diagSays ? t(bi('положительно определена', 'positive definite')) : t(bi('не положительно определена', 'not positive definite'))}` : `a > 0, ad − b² > 0 → ${s.pd ? t(bi('положительно определена', 'positive definite')) : t(bi('не положительно определена', 'not positive definite'))}`;
    if (s.view === 'levels') {
      const lx = narrow ? -2.85 : -4.25;
      const items: PlaneItem[] = [
        { t: 'contour', f: q, levels: [0.5, 1, 2, 4], fam: 'model' },
        { t: 'contour', f: q, levels: [-0.5, -1, -2, -4], fam: 'error' },
      ];
      for (const v of s.v) items.push({ t: 'line', a: [-3 * v[0], -3 * v[1]], b: [3 * v[0], 3 * v[1]], fam: 'accent', dash: true });
      items.push({ t: 'label', at: [lx, 2.7], text: `A = ${mat(s.m, lang())}`, fam: 'accent' }, { t: 'label', at: [lx, 2.35], text: lt, fam: 'accent' }, { t: 'label', at: [lx, 2.0], text: verdict, fam: s.diag && s.diagSays !== s.pd ? 'error' : 'accent' });
      return { props: { x: narrow ? [-3, 3] : [-4.4, 4.4], y: [-3, 3], grid: 1, items } };
    }
    // The heights are divided by 3.5·max(|λ|, 0.75): the form stays below 2.3 on the whole square, so the
    // surface is never cut flat, and the ratio of the steepness along the two eigen directions is kept.
    const k = 3.5 * Math.max(Math.abs(s.l[0]), Math.abs(s.l[1]), 0.75);
    const items: PlaneItem[] = [{ t: 'surface', f: (x, y) => q(x, y) / k, n: 28 }];
    for (const v of s.v) items.push({ t: 'vector3', to: [2 * v[0], 2 * v[1], 0], fam: 'accent' });
    return { props: { d3: { yaw: s.yaw, pitch: s.pitch, radius: 2 }, items } };
  },
  extra: (f, v) => {
    const s = f.state;
    if (s.view === 'levels') return [];
    const lt = `A = ${mat(s.m, lang())}   λ₁ = ${r2(s.l[0], lang())}, λ₂ = ${r2(s.l[1], lang())}`;
    const verdict = s.diag ? `a > 0, d > 0 → ${s.diagSays ? t(bi('положительно определена', 'positive definite')) : t(bi('не положительно определена', 'not positive definite'))}` : `a > 0, ad − b² > 0 → ${s.pd ? t(bi('положительно определена', 'positive definite')) : t(bi('не положительно определена', 'not positive definite'))}`;
    return [
      { key: 'b-head', kind: 'text', x: 8, y: 6, w: v.narrow ? 340 : 420, h: 16, label: lt, props: { size: 'small' } },
      { key: 'b-verdict', kind: 'text', x: 8, y: 24, w: v.narrow ? 340 : 420, h: 16, label: verdict, state: s.diag && s.diagSays !== s.pd ? 'err' : undefined, props: { size: 'small' } },
    ];
  },
  values: (f) => {
    const s = f.state;
    return { a: s.m[0], b: s.m[1], d: s.m[3], l1: s.l[0], l2: s.l[1], shape: s.shape, pd: s.pd, diagsays: s.diagSays, view: s.view };
  },
  describe: (f) => {
    const s = f.state;
    return bi(`A = ${mat(s.m)}, собственные значения ${r2(s.l[0])} и ${r2(s.l[1])}: поверхность — ${NAMES[s.shape][0]}. ${s.pd ? 'Форма положительно определена.' : 'Форма не положительно определена.'}`, `A = ${mat(s.m, 'en')}, eigenvalues ${r2(s.l[0], 'en')} and ${r2(s.l[1], 'en')}: the surface is ${NAMES[s.shape][1]}. ${s.pd ? 'The form is positive definite.' : 'The form is not positive definite.'}`);
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.diag ? bi('Теперь вердикт выносится только по диагонали. Увеличьте b и посмотрите, когда поломка ошибётся.', 'Now the verdict comes from the diagonal only. Raise b and watch when the break goes wrong.') : bi('Вердикт снова выносится по критерию a > 0 и ad − b² > 0.', 'The verdict comes from the criterion a > 0 and ad − b² > 0 again.');
    if (c.kind === 'param' && c.id === 'view') return b.view === 'levels' ? bi('Вид сверху: линии уровня, на которых форма постоянна, и пунктиром собственные направления.', 'The top view: the level lines, where the form is constant, and the eigen directions dashed.') : bi('Снова поверхность сбоку; тяните рисунок, чтобы повернуть его.', 'The surface from the side again; drag the drawing to turn it.');
    if (c.kind !== 'param' || !['a', 'b', 'd'].includes(c.id)) return null;
    return a.shape === b.shape
      ? bi(`Собственные значения стали ${r2(b.l[0])} и ${r2(b.l[1])}; поверхность осталась такой же по форме (${NAMES[b.shape][0]}), изменились наклон её осей и соотношение крутизны вдоль них.`, `The eigenvalues are now ${r2(b.l[0], 'en')} and ${r2(b.l[1], 'en')}; the surface kept its kind (${NAMES[b.shape][1]}), only the tilt of its axes and the ratio of its steepness along them changed.`)
      : bi(`Поверхность стала другой: была ${NAMES[a.shape][0]}, теперь ${NAMES[b.shape][0]}, потому что собственные значения стали ${r2(b.l[0])} и ${r2(b.l[1])}.`, `The surface changed: it was ${NAMES[a.shape][1]}, now it is ${NAMES[b.shape][1]}, because the eigenvalues are now ${r2(b.l[0], 'en')} and ${r2(b.l[1], 'en')}.`);
  },
  done: bi('Найдите жёлоб: сделайте ad = b², например a = 1, b = 1, d = 1. Вдоль собственного направления с λ = 0 поверхность ровная.', 'Find a trough: make ad = b², for example a = 1, b = 1, d = 1. Along the eigen direction with λ = 0 the surface is level.'),
};
