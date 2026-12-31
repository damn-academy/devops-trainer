// csmath.m16.near-parallel — «Почти параллельные прямые» (lesson «Число
// обусловленности и численная устойчивость»). Two lines meet at X = (1; 1):
// a system of two equations. The model shakes the right-hand sides by ±ε,
// as measurement or rounding errors do, and in four frames adds three
// shaken pairs of lines at a time with their intersection points. When the
// lines are nearly parallel, the points fly far from X along the lines; the
// corner gives the condition number κ = σ₁/σ₂ of the system and the spread.
// «Сблизить прямые вдвое» halves the angle. The break rounds the
// coefficients of the lines to one decimal place.

import { bi, lang, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { num, type M2, type V2 } from '../m14/logic';
import { cond2, meet } from './logic';
import '../m00/plane-legend.css';

export const X: V2 = [1, 1];
export const ANGLES = ['60', '30', '15', '8', '4', '2'];
export const NOISES = ['0.05', '0.1', '0.2'];
const THETA1 = 24;
// Fixed shakes in −1…1, so a run is the same on every screen.
const SHAKES: V2[] = [[0.9, -0.7], [-0.8, 0.6], [0.3, 1], [-1, -0.2], [0.7, 0.8], [-0.4, -0.9], [1, 0.1], [-0.6, 0.95], [0.15, -1], [-0.95, 0.4], [0.55, -0.3], [-0.2, 0.7]];
type Row = [number, number, number];

export interface NearState {
  angle: number;
  eps: number;
  rows: [Row, Row];
  /** The shaken pairs shown so far and their intersection points. */
  shaken: { rows: [Row, Row]; at: V2 | null }[];
  kappa: number;
  /** The largest distance of a shaken intersection from X, over all twelve shakes. */
  spread: number;
  rounded: { rows: [Row, Row]; at: V2 | null } | null;
  batch: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const rowOf = (deg: number): Row => { const n: V2 = [-Math.sin(rad(deg)), Math.cos(rad(deg))]; return [n[0], n[1], n[0] * X[0] + n[1] * X[1]]; };
const r2 = (x: number, lg: 'ru' | 'en' = 'ru') => num(Math.round(x * 100) / 100, lg);
const rnd1 = (x: number) => Math.round(x * 10) / 10;

/** The spread of the intersection for an angle and a shake size, over the twelve fixed shakes. */
export function spreadOf(angle: number, eps: number): number {
  const rows: [Row, Row] = [rowOf(THETA1), rowOf(THETA1 + angle)];
  return Math.max(...SHAKES.map(([s1, s2]) => {
    const q = meet([rows[0][0], rows[0][1], rows[0][2] + eps * s1], [rows[1][0], rows[1][1], rows[1][2] + eps * s2])!;
    return Math.hypot(q[0] - X[0], q[1] - X[1]);
  }));
}

function caption(i: number, s: NearState): Bi {
  const k = r2(s.kappa), ke = r2(s.kappa, 'en');
  if (s.rounded) {
    const at = s.rounded.at;
    if (!at) return bi(`Поломка округлила коэффициенты до одного знака, и прямые под углом ${s.angle}° стали одной и той же прямой: у округлённой системы нет единственного решения.`, `The break rounded the coefficients to one decimal place, and the lines at ${s.angle}° became one and the same line: the rounded system has no unique solution.`);
    const d = Math.hypot(at[0] - X[0], at[1] - X[1]);
    return bi(`Поломка округлила коэффициенты до одного знака. Красная точка — пересечение округлённых прямых, она в ${r2(d)} от верного решения X при κ = ${k}.`, `The break rounded the coefficients to one decimal place. The red point is where the rounded lines meet; it is ${r2(d, 'en')} away from the true solution X with κ = ${ke}.`);
  }
  if (i === 0) return bi(
    `Две прямые под углом ${s.angle}° пересекаются в точке X = (1; 1). Сейчас модель будет сдвигать прямые на случайные ±${num(s.eps)}, как сдвигают их ошибки измерений, и отмечать, где они пересекутся.`,
    `Two lines at ${s.angle}° meet at the point X = (1, 1). Now the model will shift the lines by random ±${num(s.eps, 'en')}, as measurement errors shift them, and mark where they meet.`,
  );
  if (i < 3) return bi(`Сдвинуто пар прямых: ${s.shaken.length}. Красные точки — их пересечения; они ложатся вдоль прямых, а не вокруг X кругом.`, `Pairs of lines shifted: ${s.shaken.length}. The red points are where they meet; they lie along the lines, not in a circle around X.`);
  return bi(
    `Все двенадцать сдвигов: прямые сдвигались не больше чем на ${num(s.eps)}, а пересечение ушло от X на ${r2(s.spread)}. Число обусловленности этой системы κ = ${k}: во столько раз относительная ошибка решения может превзойти относительную ошибку данных.`,
    `All twelve shifts: the lines moved by at most ${num(s.eps, 'en')}, while the intersection left X by up to ${r2(s.spread, 'en')}. The condition number of this system is κ = ${ke}: this is how many times the relative error of the solution may exceed the relative error of the data.`,
  );
}

export function nearRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<NearState>[] {
  const angle = Number(p.angle), eps = Number(p.noise);
  const rows: [Row, Row] = [rowOf(THETA1), rowOf(THETA1 + angle)];
  const m: M2 = [rows[0][0], rows[0][1], rows[1][0], rows[1][1]];
  const kappa = cond2(m);
  const all = SHAKES.map(([s1, s2]) => {
    const r: [Row, Row] = [[rows[0][0], rows[0][1], rows[0][2] + eps * s1], [rows[1][0], rows[1][1], rows[1][2] + eps * s2]];
    return { rows: r, at: meet(r[0], r[1]) };
  });
  const spread = spreadOf(angle, eps);
  let rounded: NearState['rounded'] = null;
  if (broken.has('round')) {
    const r: [Row, Row] = [rows[0].map(rnd1) as Row, rows[1].map(rnd1) as Row];
    rounded = { rows: r, at: meet(r[0], r[1]) };
  }
  return [0, 1, 2, 3].map((b) => {
    const s: NearState = { angle, eps, rows, shaken: all.slice(0, 4 * b), kappa, spread, rounded, batch: b };
    return { id: `b${b}`, caption: caption(b, s), state: s };
  });
}

const lineItem = (r: Row, fam: 'model' | 'muted' | 'error' | 'accent', dash = false): PlaneItem => {
  // Two points of the line a·x + b·y = c, far apart.
  const n: V2 = [r[0], r[1]], nn = r[0] * r[0] + r[1] * r[1];
  const p0: V2 = [(r[2] * n[0]) / nn, (r[2] * n[1]) / nn], dir: V2 = [-n[1], n[0]];
  return { t: 'line', a: [p0[0] - 20 * dir[0], p0[1] - 20 * dir[1]], b: [p0[0] + 20 * dir[0], p0[1] + 20 * dir[1]], fam, dash };
};
const nextAngle = (a: string) => ANGLES[Math.min(ANGLES.length - 1, ANGLES.indexOf(a) + 1)] ?? a;

export const nearModel: PlaneModel<NearState> = {
  id: 'csmath.m16.near-parallel',
  block: 'csmath',
  title: bi('Почти параллельные прямые', 'Nearly parallel lines'),
  summary: bi(
    'Две прямые — это система из двух уравнений, а их пересечение X — её решение. Правые части уравнений известны с ошибкой ±ε, поэтому прямые могут стоять чуть иначе. Модель сдвигает их двенадцать раз и отмечает красным, где сдвинутые прямые пересеклись. Чем меньше угол между прямыми, тем дальше разлетаются точки: так выглядит плохо обусловленная система.',
    'Two lines are a system of two equations, and where they meet, X, is its solution. The right-hand sides are known up to an error of ±ε, so the lines may sit slightly differently. The model shifts them twelve times and marks in red where the shifted lines meet. The smaller the angle between the lines, the farther the points fly: this is what an ill-conditioned system looks like.',
  ),
  concepts: ['csmath.condition-number'],
  knobs: [
    { id: 'angle', label: bi('Угол между прямыми', 'The angle between the lines'), kind: 'choice', default: '60', options: ANGLES.map((a) => ({ id: a, label: bi(`${a}°`, `${a}°`) })) },
    { id: 'noise', label: bi('Ошибка правых частей ±ε', 'The error of the right-hand sides ±ε'), kind: 'choice', default: '0.1', options: NOISES.map((e) => ({ id: e, label: bi(`±${e.replace('.', ',')}`, `±${e}`) })) },
  ],
  actions: [{ id: 'closer', label: bi('Сблизить прямые вдвое', 'Bring the lines twice as close'), apply: (p) => ({ ...p, angle: nextAngle(String(p.angle)) }), when: (p) => String(p.angle) !== ANGLES[ANGLES.length - 1] }],
  breaks: [{ id: 'round', label: bi('Округлить коэффициенты прямых до одного знака после запятой', 'Round the coefficients of the lines to one decimal place') }],
  breakTitle: bi('Сломать данные', 'Break the data'),
  cards: {
    x: { title: bi('Решение X', 'The solution X'), what: bi('Точка, где пересекаются точные прямые: решение системы без ошибок в данных.', 'The point where the exact lines meet: the solution of the system without errors in the data.'), who: bi('Меняйте угол между прямыми и размер ошибки.', 'Change the angle between the lines and the size of the error.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-model', text: bi('точные прямые и их пересечение X', 'the exact lines and where they meet, X') },
    { cls: 'pl-fam-muted', text: bi('прямые, сдвинутые на ±ε', 'the lines shifted by ±ε') },
    { cls: 'pl-fam-error', text: bi('пересечения сдвинутых прямых', 'where the shifted lines meet') },
  ],
  asks: [
    {
      id: 'spread',
      prompt: bi('Вы уже сближали прямые и видели, как разлетаются красные точки. Вы сближаете их ещё вдвое. Во сколько раз примерно вырастет разброс точек?', 'You have already brought the lines closer and seen the red points fly apart. You bring them twice as close again. About how many times will the spread of the points grow?'),
      options: [
        { id: 'two', text: bi('Примерно вдвое: разброс растёт как 1 / sin угла', 'About twice: the spread grows as 1 / sin of the angle') },
        { id: 'four', text: bi('Вчетверо: разброс растёт как квадрат', 'Four times: the spread grows as a square') },
        { id: 'same', text: bi('Не изменится: ошибка данных осталась той же', 'It will not change: the data error stayed the same') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'closer' && String(p.angle) !== '60',
      resolve: (f) => {
        const s = f[f.length - 1].state;
        const ratio = s.spread / spreadOf(Number(ANGLES[Math.max(0, ANGLES.indexOf(String(s.angle)) - 1)]), s.eps);
        return ratio > 1.4 && ratio < 3 ? 'two' : ratio >= 3 ? 'four' : 'same';
      },
      why: bi('Сдвиг прямой на ε сдвигает точку пересечения вдоль другой прямой на ε / sin α, где α — угол между ними. При малых углах sin α почти пропорционален α, поэтому вдвое меньший угол даёт почти вдвое больший разброс. Число обусловленности системы растёт так же.', 'Shifting a line by ε moves the intersection along the other line by ε / sin α, where α is the angle between them. For small angles sin α is nearly proportional to α, so half the angle gives nearly twice the spread. The condition number of the system grows the same way.'),
    },
    {
      id: 'noise',
      prompt: bi('Вы уже меняли ошибку правых частей и видели облако красных точек. Вы меняете её снова. Как облако зависит от ε?', 'You have already changed the error of the right-hand sides and seen the cloud of red points. You change it again. How does the cloud depend on ε?'),
      options: [
        { id: 'linear', text: bi('Пропорционально: вдвое большая ε — вдвое больший разброс', 'In proportion: twice the ε gives twice the spread') },
        { id: 'square', text: bi('Как квадрат ε', 'As the square of ε') },
        { id: 'none', text: bi('Никак: разброс задаёт только угол', 'Not at all: only the angle sets the spread') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'noise' && String(p.noise) !== '0.1',
      resolve: (f) => { const s = f[f.length - 1].state; return Math.abs(spreadOf(s.angle, 2 * s.eps) / s.spread - 2) < 1e-6 ? 'linear' : 'square'; },
      why: bi('Система линейна: решение при сдвинутых правых частях равно X + A⁻¹δ, и сдвиг A⁻¹δ пропорционален δ. Угол задаёт множитель, а ε — масштаб.', 'The system is linear: the solution with shifted right-hand sides is X + A⁻¹δ, and the shift A⁻¹δ is proportional to δ. The angle sets the factor, and ε sets the scale.'),
    },
  ],
  tasks: [
    { id: 'kappa10', label: bi('Подберите угол, при котором κ больше 10.', 'Choose an angle at which κ is greater than 10.'), check: { when: 'plane.values.kappa > 10' }, hint: bi('κ растёт, когда прямые сближаются: попробуйте 8° и меньше.', 'κ grows as the lines come closer: try 8° and less.') },
    { id: 'parallel', label: bi('Найдите угол, при котором после округления до одного знака у системы не остаётся единственного решения.', 'Find an angle at which the system has no unique solution after rounding to one decimal place.'), check: { when: 'plane.values.roundedParallel = true' }, hint: bi('Включите поломку и сближайте прямые.', 'Turn on the break and bring the lines closer.') },
  ],
  autoplay: true,
  firstTouch: 'act-closer',
  firstTouchLabel: bi('Сблизьте прямые', 'Bring the lines closer'),
  run: (p, broken) => nearRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 640, h: 440 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const lg = lang();
    const items: PlaneItem[] = [];
    const lastBatch = s.shaken.slice(Math.max(0, s.shaken.length - 4));
    for (const sh of lastBatch) items.push(lineItem(sh.rows[0], 'muted', true), lineItem(sh.rows[1], 'muted', true));
    items.push(lineItem(s.rows[0], 'model'), lineItem(s.rows[1], 'model'));
    const pts = s.shaken.flatMap((sh) => (sh.at ? [sh.at] : []));
    if (pts.length) items.push({ t: 'cloud', pts, fam: 'error', r: 3.5 });
    items.push({ t: 'point', at: X, fam: 'model', label: 'X' });
    if (s.rounded) {
      items.push(lineItem(s.rounded.rows[0], 'error', true), lineItem(s.rounded.rows[1], 'error', true));
      if (s.rounded.at) items.push({ t: 'point', at: s.rounded.at, fam: 'error', label: '≈X' });
    }
    const lx = narrow ? -4.7 : -6.0, ly = narrow ? 6.4 : 5.5;
    items.push({ t: 'label', at: [lx, ly], text: `κ = ${r2(s.kappa, lg)}`, fam: 'accent' });
    items.push({ t: 'label', at: [lx, ly - 0.6], text: `ε = ${num(s.eps, lg)}, max |Δx| = ${r2(s.spread, lg)}`, fam: 'accent' });
    return { props: { x: narrow ? [-5, 7] : [-6.3, 8.3], y: narrow ? [-5, 7] : [-4, 6], grid: 1, items } };
  },
  values: (f) => {
    const s = f.state;
    return { angle: s.angle, eps: s.eps, kappa: s.kappa, spread: s.spread, shown: s.shaken.length, roundedParallel: !!s.rounded && !s.rounded.at };
  },
  describe: (f) => {
    const s = f.state;
    return bi(`Прямые под углом ${s.angle}°, ошибка ±${num(s.eps)}, число обусловленности ${r2(s.kappa)}. Пересечения сдвинутых прямых уходят от X до ${r2(s.spread)}.`, `Lines at ${s.angle}°, error ±${num(s.eps, 'en')}, condition number ${r2(s.kappa, 'en')}. The intersections of the shifted lines leave X by up to ${r2(s.spread, 'en')}.`);
  },
  delta: (prev, next, c) => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.rounded ? bi('Коэффициенты прямых округлены до одного знака. Красный пунктир — округлённые прямые.', 'The coefficients of the lines are rounded to one decimal place. The red dashes are the rounded lines.') : bi('Коэффициенты снова точные.', 'The coefficients are exact again.');
    if (c.kind === 'action' || (c.kind === 'param' && c.id === 'angle')) return bi(`Угол стал ${b.angle}° вместо ${a.angle}°: число обусловленности κ было ${r2(a.kappa)}, а стало ${r2(b.kappa)}, разброс был ${r2(a.spread)}, а стал ${r2(b.spread)}.`, `The angle is now ${b.angle}° instead of ${a.angle}°: the condition number κ went from ${r2(a.kappa, 'en')} to ${r2(b.kappa, 'en')}, and the spread from ${r2(a.spread, 'en')} to ${r2(b.spread, 'en')}.`);
    if (c.kind === 'param' && c.id === 'noise') return bi(`Ошибка стала ±${num(b.eps)}, разброс — ${r2(b.spread)}; число обусловленности не изменилось.`, `The error is now ±${num(b.eps, 'en')}, the spread ${r2(b.spread, 'en')}; the condition number did not change.`);
    return null;
  },
  done: bi('Сравните углы 60° и 2°: при одной и той же ошибке данных разброс решения отличается примерно в двадцать пять раз.', 'Compare the angles 60° and 2°: with the same data error, the spread of the solution differs about twenty-five times.'),
};
