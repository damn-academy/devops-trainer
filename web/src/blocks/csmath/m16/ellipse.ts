// csmath.m16.ellipse — «Круг в эллипс» (lesson «SVD»). The unit circle with
// two perpendicular vectors v₁, v₂ and a marked point p goes through the
// three steps of the SVD A = UΣVᵀ in four frames: the turn Vᵀ puts v₁ and v₂
// on the axes, the stretch Σ pulls the circle along the axes by σ₁ and σ₂,
// and the turn U (a mirror image as well when det A < 0) puts the ellipse in
// place. The dashed outline and the grey point Ap show where A itself takes
// the circle and p, so the last frame lands on them. The break skips the
// first turn Vᵀ: the ellipse is the same set, but p lands in the wrong place.

import { bi, lang, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { apply, det, mat, num, type M2, type V2 } from '../m14/logic';
import { svd2, type Svd2 } from './logic';
import '../m00/plane-legend.css';

const CIRCLE: V2[] = Array.from({ length: 48 }, (_, k) => [Math.cos((2 * Math.PI * k) / 48), Math.sin((2 * Math.PI * k) / 48)]);
export const P0: V2 = [Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)];
const IDS = ['circle', 'vt', 'sigma', 'u'];
export const DEFAULT = { a: 2, b: 1, c: 0, d: 1 };

export interface EllipseState {
  m: M2;
  d: Svd2;
  step: number;
  /** The map applied so far: identity, Vᵀ, ΣVᵀ, UΣVᵀ (without Vᵀ when broken). */
  sofar: M2;
  skip: boolean;
}

const r2 = (x: number, lg: 'ru' | 'en' = 'ru') => num(Math.round(x * 100) / 100, lg);
const mul = (x: M2, y: M2): M2 => [x[0] * y[0] + x[1] * y[2], x[0] * y[1] + x[1] * y[3], x[2] * y[0] + x[3] * y[2], x[2] * y[1] + x[3] * y[3]];
export const matrixOf = (p: Record<string, unknown>): M2 => [Number(p.a), Number(p.b), Number(p.c), Number(p.d)];

/** The three factors as 2 × 2 matrices [a b; c d]. */
export function factors(d: Svd2): { vt: M2; s: M2; u: M2 } {
  return {
    vt: [d.v[0][0], d.v[0][1], d.v[1][0], d.v[1][1]],
    s: [d.s[0], 0, 0, d.s[1]],
    u: [d.u[0][0], d.u[1][0], d.u[0][1], d.u[1][1]],
  };
}

function caption(i: number, s: EllipseState): Bi {
  const m = s.m, d = s.d;
  if (i === 0) return bi(
    `Единичный круг, два перпендикулярных вектора v₁ и v₂ и точка p. Сейчас A = ${mat(m)} превратит круг в эллипс, и модель разложит это действие на три шага.`,
    `The unit circle, two perpendicular vectors v₁ and v₂ and a point p. Now A = ${mat(m, 'en')} turns the circle into an ellipse, and the model splits this action into three steps.`,
  );
  if (i === 1) return s.skip
    ? bi('Поломка пропускает поворот Vᵀ: круг и векторы остались на месте, и v₁ не лёг на ось x.', 'The break skips the turn Vᵀ: the circle and the vectors stayed in place, and v₁ did not land on the x axis.')
    : bi('Шаг 1, поворот Vᵀ: круг повернулся так, что v₁ лёг на ось x, а v₂ на ось y. Сам круг от поворота не изменился, сдвинулась только точка p.', 'Step 1, the turn Vᵀ: the circle turned so that v₁ landed on the x axis and v₂ on the y axis. The circle itself did not change; only the point p moved.');
  if (i === 2) return bi(
    `Шаг 2, растяжение Σ: вдоль оси x круг растянут в σ₁ = ${r2(d.s[0])} раза, вдоль оси y в σ₂ = ${r2(d.s[1])} раза. Получился эллипс с осями на осях координат.`,
    `Step 2, the stretch Σ: along the x axis the circle is stretched by σ₁ = ${r2(d.s[0], 'en')}, along the y axis by σ₂ = ${r2(d.s[1], 'en')}. The result is an ellipse with its axes on the coordinate axes.`,
  );
  const turn = det(m) < 0 ? bi('поворот с отражением', 'a turn with a mirror image') : bi('поворот', 'a turn');
  if (s.skip) return bi(`Шаг 3, ${turn.ru} U: эллипс встал на место пунктира, потому что поворот круга его не меняет, но точка p попала не в Ap. Без Vᵀ произведение UΣ — другая матрица.`, `Step 3, ${turn.en} U: the ellipse took the place of the dashed outline, because turning a circle does not change it, but the point p did not land on Ap. Without Vᵀ the product UΣ is a different matrix.`);
  return bi(
    `Шаг 3, ${turn.ru} U: эллипс встал на место пунктира, а точка p попала в Ap. Полуоси эллипса равны σ₁ = ${r2(d.s[0])} и σ₂ = ${r2(d.s[1])} и лежат вдоль u₁ = Av₁/σ₁ и u₂ = Av₂/σ₂.`,
    `Step 3, ${turn.en} U: the ellipse took the place of the dashed outline, and the point p landed on Ap. The semi-axes of the ellipse are σ₁ = ${r2(d.s[0], 'en')} and σ₂ = ${r2(d.s[1], 'en')} and lie along u₁ = Av₁/σ₁ and u₂ = Av₂/σ₂.`,
  );
}

export function ellipseRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<EllipseState>[] {
  const m = matrixOf(p);
  const d = svd2(m);
  const f = factors(d);
  const skip = broken.has('skip');
  const I: M2 = [1, 0, 0, 1];
  const vt = skip ? I : f.vt;
  const maps: M2[] = [I, vt, mul(f.s, vt), mul(f.u, mul(f.s, vt))];
  return maps.map((sofar, i) => {
    const s: EllipseState = { m, d, step: i, sofar, skip };
    return { id: IDS[i], caption: caption(i, s), state: s };
  });
}

const range = (id: string, ru: string, en: string, dflt: number) => ({ id, label: bi(ru, en), kind: 'range' as const, default: dflt, min: -3, max: 3, step: 0.5, group: bi('Матрица A = [a b; c d]', 'The matrix A = [a b; c d]') });
const isDefault = (p: Record<string, unknown>) => (['a', 'b', 'c', 'd'] as const).every((k) => Number(p[k]) === DEFAULT[k]);

export const ellipseModel: PlaneModel<EllipseState> = {
  id: 'csmath.m16.ellipse',
  block: 'csmath',
  title: bi('Круг в эллипс', 'A circle into an ellipse'),
  summary: bi(
    'Любая матрица 2 × 2 переводит единичный круг в эллипс, и это действие раскладывается на три простых шага: поворот Vᵀ, растяжение Σ вдоль осей и поворот U. Модель проигрывает шаги по одному. Бирюзовый контур — круг после сделанных шагов, пунктир — куда круг переводит сама матрица A, коричневые стрелки — векторы v₁ и v₂, которые после всех шагов становятся полуосями эллипса.',
    'Every 2 × 2 matrix takes the unit circle to an ellipse, and this action splits into three simple steps: the turn Vᵀ, the stretch Σ along the axes and the turn U. The model plays the steps one by one. The teal outline is the circle after the steps done so far, the dashed outline is where the matrix A itself takes the circle, and the brown arrows are the vectors v₁ and v₂, which become the semi-axes of the ellipse after all the steps.',
  ),
  concepts: ['csmath.svd'],
  knobs: [
    range('a', 'a: куда попадёт î по x', 'a: where î lands in x', DEFAULT.a),
    range('c', 'c: куда попадёт î по y', 'c: where î lands in y', DEFAULT.c),
    range('b', 'b: куда попадёт ĵ по x', 'b: where ĵ lands in x', DEFAULT.b),
    range('d', 'd: куда попадёт ĵ по y', 'd: where ĵ lands in y', DEFAULT.d),
  ],
  breaks: [{ id: 'skip', label: bi('Пропустить первый поворот Vᵀ', 'Skip the first turn Vᵀ') }],
  breakTitle: bi('Сломать разложение', 'Break the decomposition'),
  cards: {
    v: { title: bi('Векторы v₁ и v₂', 'The vectors v₁ and v₂'), what: bi('Правые сингулярные векторы: перпендикулярные векторы длины 1, которые A переводит в перпендикулярные полуоси эллипса σ₁u₁ и σ₂u₂.', 'The right singular vectors: perpendicular vectors of length 1 that A takes to the perpendicular semi-axes σ₁u₁ and σ₂u₂ of the ellipse.'), who: bi('Их задаёт матрица: меняйте a, b, c, d.', 'The matrix sets them: change a, b, c, d.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-model', text: bi('круг после сделанных шагов', 'the circle after the steps done so far') },
    { cls: 'pl-fam-muted', text: bi('пунктир и точка Ap: куда ведёт сама матрица A', 'the dashed outline and the point Ap: where A itself leads') },
    { cls: 'pl-fam-accent', text: bi('векторы v₁ и v₂ после сделанных шагов', 'the vectors v₁ and v₂ after the steps done so far') },
    { cls: 'pl-fam-error', text: bi('точка p после сделанных шагов', 'the point p after the steps done so far') },
  ],
  asks: [
    {
      id: 'semi',
      prompt: bi('Вы уже меняли матрицу и видели, как круг проходит три шага. Сейчас Σ растянет повёрнутый круг вдоль осей. Чему будут равны полуоси эллипса?', 'You have already changed the matrix and seen the circle go through the three steps. Now Σ stretches the turned circle along the axes. What will the semi-axes of the ellipse be?'),
      options: [
        { id: 'sv', text: bi('Корням из собственных значений матрицы AᵀA', 'The square roots of the eigenvalues of AᵀA') },
        { id: 'eig', text: bi('Модулям собственных значений самой матрицы A', 'The absolute values of the eigenvalues of A itself') },
        { id: 'cols', text: bi('Длинам столбцов матрицы A, то есть |Aî| и |Aĵ|', 'The lengths of the columns of A, that is, |Aî| and |Aĵ|') },
      ],
      trigger: (c, p, broken) => c.kind === 'frame' && c.id === 'sigma' && !isDefault(p) && !broken?.has('skip'),
      resolve: (f) => {
        const s = f[f.length - 1].state;
        const g: M2 = [s.m[0] ** 2 + s.m[2] ** 2, s.m[0] * s.m[1] + s.m[2] * s.m[3], 0, s.m[1] ** 2 + s.m[3] ** 2];
        // σ₁² + σ₂² is the trace of AᵀA, the sum of its eigenvalues.
        return Math.abs(s.d.s[0] ** 2 + s.d.s[1] ** 2 - (g[0] + g[3])) < 1e-6 ? 'sv' : 'cols';
      },
      why: bi('Длина Av в квадрате равна |Av|² = vᵀAᵀAv. Наибольшее и наименьшее значения этой формы на единичных векторах — собственные значения AᵀA, поэтому полуоси равны их корням. Собственные значения самой A с полуосями совпадают только у симметричной матрицы, с точностью до знака.', 'The squared length of Av is |Av|² = vᵀAᵀAv. The largest and smallest values of this form on unit vectors are the eigenvalues of AᵀA, so the semi-axes are their square roots. The eigenvalues of A itself match the semi-axes, up to sign, only for a symmetric matrix.'),
    },
    {
      id: 'flat',
      prompt: bi('Вы уже меняли матрицу и видели эллипс. Сейчас её столбцы станут параллельными, и det A = 0. Во что превратится круг?', 'You have already changed the matrix and seen the ellipse. Now its columns become parallel, and det A = 0. What will the circle turn into?'),
      options: [
        { id: 'segment', text: bi('В отрезок: σ₂ = 0, и эллипс сплющится', 'A segment: σ₂ = 0, and the ellipse is squashed flat') },
        { id: 'small', text: bi('В маленький круг вокруг начала координат', 'A small circle around the origin') },
        { id: 'same', text: bi('В такой же эллипс, повёрнутый на 90°', 'The same ellipse turned by 90°') },
      ],
      trigger: (c, p) => {
        if (c.kind !== 'param' || !['a', 'b', 'c', 'd'].includes(c.id) || isDefault(p)) return false;
        const q = { ...p, [c.id]: c.value };
        return Math.abs(det(matrixOf(p))) > 1e-9 && Math.abs(det(matrixOf(q))) < 1e-9 && matrixOf(q).some((x) => x !== 0);
      },
      resolve: (f) => (f[f.length - 1].state.d.s[1] < 1e-9 ? 'segment' : 'small'),
      why: bi('|det A| = σ₁σ₂: определитель — это во сколько раз меняется площадь, а площадь эллипса в σ₁σ₂ раз больше площади круга. Когда det A = 0, второе сингулярное число равно нулю, и весь круг уходит на одну прямую — пространство столбцов.', '|det A| = σ₁σ₂: the determinant is how many times the area changes, and the area of the ellipse is σ₁σ₂ times that of the circle. When det A = 0, the second singular value is zero, and the whole circle goes onto one line, the column space.'),
    },
  ],
  tasks: [
    { id: 'circle', label: bi('Подберите матрицу, при которой круг остаётся кругом, но радиуса 2.', 'Find a matrix for which the circle stays a circle, but of radius 2.'), check: { when: 'plane.values.s1 = 2 && plane.values.s2 = 2' }, hint: bi('Нужно σ₁ = σ₂ = 2, например a = d = 2, b = c = 0.', 'You need σ₁ = σ₂ = 2, for example a = d = 2, b = c = 0.') },
    { id: 'thin', label: bi('Сделайте эллипс в пять с лишним раз длиннее, чем он широк: σ₁/σ₂ > 5.', 'Make the ellipse more than five times longer than it is wide: σ₁/σ₂ > 5.'), check: { when: 'plane.values.ratio > 5' }, hint: bi('Сделайте столбцы почти параллельными, например a = 2, b = 2, c = 1, d = 1,5.', 'Make the columns nearly parallel, for example a = 2, b = 2, c = 1, d = 1.5.') },
  ],
  autoplay: true,
  firstTouch: 'knob-b',
  firstTouchLabel: bi('Измените b и проиграйте шаги снова', 'Change b and play the steps again'),
  run: (p, broken) => ellipseRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const lg = lang();
    const items: PlaneItem[] = [];
    const target = CIRCLE.map((q) => apply(s.m, q));
    target.forEach((q, i) => { if (i % 2 === 0) items.push({ t: 'segment', a: q, b: target[(i + 1) % target.length], fam: 'muted' }); });
    items.push({ t: 'polygon', pts: CIRCLE.map((q) => apply(s.sofar, q)), fam: 'model' });
    s.d.v.forEach((v, i) => items.push({ t: 'vector', to: apply(s.sofar, v), fam: 'accent', label: i === 0 ? 'v₁' : 'v₂' }));
    items.push({ t: 'point', at: apply(s.m, P0), fam: 'muted', label: 'Ap' });
    items.push({ t: 'point', at: apply(s.sofar, P0), fam: 'error', label: 'p' });
    const lx = narrow ? -4.7 : -6.3, ly = narrow ? 4.4 : 4.0;
    items.push({ t: 'label', at: [lx, ly], text: `A = ${mat(s.m, lg)}`, fam: 'accent' });
    items.push({ t: 'label', at: [lx, ly - 0.6], text: `σ₁ = ${r2(s.d.s[0], lg)}, σ₂ = ${r2(s.d.s[1], lg)}`, fam: 'accent' });
    return { props: { x: narrow ? [-5, 5] : [-6.55, 6.55], y: narrow ? [-5, 5] : [-4.5, 4.5], grid: 1, items } };
  },
  values: (f) => {
    const s = f.state;
    const r = (x: number) => Math.round(x * 1e6) / 1e6;
    const pd = apply(s.sofar, P0), pa = apply(s.m, P0);
    return { s1: r(s.d.s[0]), s2: r(s.d.s[1]), ratio: s.d.s[1] < 1e-9 ? 1e9 : s.d.s[0] / s.d.s[1], det: det(s.m), step: s.step, landed: Math.hypot(pd[0] - pa[0], pd[1] - pa[1]) < 1e-6 };
  },
  describe: (f) => {
    const s = f.state;
    const step = [bi('исходный круг', 'the original circle'), bi('после поворота Vᵀ', 'after the turn Vᵀ'), bi('после растяжения Σ', 'after the stretch Σ'), bi('после поворота U', 'after the turn U')][s.step];
    return bi(`A = ${mat(s.m)}, σ₁ = ${r2(s.d.s[0])}, σ₂ = ${r2(s.d.s[1])}; на рисунке ${step.ru}.`, `A = ${mat(s.m, 'en')}, σ₁ = ${r2(s.d.s[0], 'en')}, σ₂ = ${r2(s.d.s[1], 'en')}; the drawing shows ${step.en}.`);
  },
  delta: (_prev, next, c) => {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'break') return s.skip ? bi('Теперь первый поворот пропущен. Проиграйте шаги и сравните, куда попадут точка p и точка Ap.', 'Now the first turn is skipped. Play the steps and compare where the point p and the point Ap land.') : bi('Все три шага снова на месте.', 'All three steps are back in place.');
    if (c.kind !== 'param') return null;
    return bi(`A = ${mat(s.m)}: сингулярные числа стали ${r2(s.d.s[0])} и ${r2(s.d.s[1])}. Проиграйте шаги, чтобы увидеть новые повороты.`, `A = ${mat(s.m, 'en')}: the singular values are now ${r2(s.d.s[0], 'en')} and ${r2(s.d.s[1], 'en')}. Play the steps to see the new turns.`);
  },
  done: bi('Сделайте det A отрицательным, например a = 1, d = −1: третий шаг станет поворотом с отражением, и точка p обойдёт эллипс в обратную сторону.', 'Make det A negative, for example a = 1, d = −1: the third step becomes a turn with a mirror image, and the point p goes round the ellipse the other way.'),
};
