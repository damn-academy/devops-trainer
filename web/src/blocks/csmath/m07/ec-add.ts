// csmath.m07.ec-add — «Сложение точек» (lesson 7.5). The curve
// y² = x³ + ax + b with knobs a and b. The learner places P and Q on the
// curve (by their x and the upper or lower branch); the model draws the line
// through them, finds its third intersection with the curve and reflects it
// in the x-axis: that is P + Q. When 4a³ + 27b² = 0 the curve has a singular
// point, and the model marks it and says why addition breaks there. The
// knob «Над чем» switches to the field Z₉₇: the same equation gives a cloud
// of points in a 97 × 97 square, and P, 2P, 3P, … jump across it with no
// visible order — the discrete logarithm on a curve.

import { bi, fmt, pluralRu, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { discriminant, ecAddMod, ecAddReal, ecOrder, ecPoints, mod, type Pt } from './logic';
import '../m00/plane-legend.css';

export const FIELD_P = 97;

export interface EcState {
  field: boolean;
  a: number;
  b: number;
  singular: [number, number] | null;
  P: [number, number];
  Q: [number, number];
  /** The third intersection and the sum; null is the point at infinity. */
  third: Pt;
  sum: Pt;
  tangent: boolean;
  cloud: [number, number][];
  multiples: [number, number][];
  k: number;
  order: number;
}

const f3 = (x: number, a: number, b: number) => x ** 3 + a * x + b;

/** A point of the real curve at x on the chosen branch; x moves to the nearest place where the curve exists. */
export function onCurve(x: number, up: boolean, a: number, b: number): [number, number] {
  let best = x;
  if (f3(x, a, b) < 0) {
    for (let d = 0.01; d < 12; d += 0.01) {
      if (f3(x + d, a, b) >= 0) { best = x + d; break; }
      if (f3(x - d, a, b) >= 0) { best = x - d; break; }
    }
  }
  const y = Math.sqrt(Math.max(0, f3(best, a, b)));
  return [Math.round(best * 100) / 100, (up ? 1 : -1) * y];
}

export function ecRun(p: Record<string, unknown>): Frame<EcState>[] {
  const field = String(p.over ?? 'real') === 'field';
  const a = Math.round(Number(p.a ?? -2)), b = Math.round(Number(p.b ?? 2));
  const disc = discriminant(a, b);
  const singular: [number, number] | null = disc === 0 ? [a === 0 ? 0 : (-3 * b) / (2 * a), 0] : null;
  const P = onCurve(Number(p.px ?? -1.5), String(p.ps ?? 'up') === 'up', a, b);
  const Q = onCurve(Number(p.qx ?? 0.5), String(p.qs ?? 'up') === 'up', a, b);
  const tangent = Math.abs(P[0] - Q[0]) < 1e-9 && Math.abs(P[1] - Q[1]) < 1e-9;
  const sum = ecAddReal(P, Q, a);
  const third: Pt = sum ? [sum[0], -sum[1]] : null;
  let cloud: [number, number][] = [], multiples: [number, number][] = [], order = 0;
  const k = Math.round(Number(p.k ?? 6));
  if (field) {
    cloud = ecPoints(mod(a, FIELD_P), mod(b, FIELD_P), FIELD_P);
    const cand = cloud.filter(([, y]) => y !== 0);
    let G: [number, number] | null = null;
    for (const c of cand) {
      const o = ecOrder(c, mod(a, FIELD_P), FIELD_P);
      if (o > order) { order = o; G = c; }
    }
    let R: Pt = null;
    for (let i = 1; i <= k && G; i++) {
      R = ecAddMod(R, G, mod(a, FIELD_P), FIELD_P);
      if (!R) break;
      multiples.push(R);
    }
  }
  const caption = field
    ? bi('Над полем из 97 остатков кривая превратилась в облако точек. Ломаная соединяет P, 2P, 3P, … в порядке прибавления P: следующая точка лежит в облаке, но где — по предыдущей не угадать.', 'Over the field of 97 remainders the curve has turned into a cloud of points. The broken line joins P, 2P, 3P, … in the order P is added: the next point lies in the cloud, but where cannot be guessed from the previous one.')
    : singular
      ? bi('Кривая вырождена: 4a³ + 27b² = 0, и у неё есть особая точка, в которой сложение ломается. Измените a или b.', 'The curve is degenerate: 4a³ + 27b² = 0, and it has a singular point where addition breaks. Change a or b.')
      : !sum
        ? bi('Прямая через P и Q вертикальна, третьей точки на кривой нет, поэтому P + Q равно точке O.', 'The line through P and Q is vertical, there is no third point on the curve, so P + Q is the point O.')
        : tangent
          ? bi('Q совпала с P, поэтому вместо прямой через две точки взята касательная в P. Она пересекает кривую ещё в одной точке, а её отражение — 2P.', 'Q coincides with P, so the tangent at P is taken instead of the line through two points. It meets the curve at one more point, and its reflection is 2P.')
          : bi('Прямая через P и Q пересекает кривую в третьей, серой точке. Её отражение относительно оси x — тёмная точка P + Q.', 'The line through P and Q meets the curve at a third, grey point. Its reflection in the x-axis is the dark point P + Q.');
  return [{ id: 'now', caption, state: { field, a, b, singular, P, Q, third, sum, tangent, cloud, multiples, k, order } }];
}

const r2 = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');
const pt = (q: Pt) => (q ? `(${r2(q[0])}; ${r2(q[1])})` : 'O');
const ptEn = (q: Pt) => (q ? `(${r2(q[0])}, ${r2(q[1])})` : 'O');

export const ecAddModel: PlaneModel<EcState> = {
  id: 'csmath.m07.ec-add',
  block: 'csmath',
  title: bi('Сложение точек кривой', 'Adding points of a curve'),
  summary: bi(
    'Кривая y² = x³ + ax + b. Точки P и Q — янтарные. Прямая через них пересекает кривую в третьей точке (серая), а её отражение относительно оси x — сумма P + Q (тёмная). В режиме «над полем» те же формулы считают по модулю 97: кривая превращается в облако точек, а P, 2P, 3P, … соединены ломаной.',
    'The curve y² = x³ + ax + b. The points P and Q are amber. The line through them meets the curve at a third point (grey), and its mirror image in the x-axis is the sum P + Q (dark). In the field mode the same formulas work modulo 97: the curve turns into a cloud of points, and P, 2P, 3P, … are joined by a broken line.',
  ),
  concepts: ['csmath.elliptic-curve'],
  knobs: [
    { id: 'over', label: bi('Над чем', 'Over what'), kind: 'choice', default: 'real', options: [{ id: 'real', label: bi('над вещественными числами', 'over the reals') }, { id: 'field', label: bi('над полем из 97 остатков', 'over the field of 97 remainders') }] },
    { id: 'a', label: bi('Коэффициент a', 'Coefficient a'), kind: 'range', default: -2, min: -5, max: 5, step: 1 },
    { id: 'b', label: bi('Коэффициент b', 'Coefficient b'), kind: 'range', default: 2, min: -5, max: 8, step: 1 },
    { id: 'px', label: bi('Где точка P: её x', 'Where P is: its x'), kind: 'range', default: -1.5, min: -3, max: 3, step: 0.1, when: (p) => String(p.over ?? 'real') === 'real' },
    { id: 'ps', label: bi('Точка P на ветви', 'P on the branch'), kind: 'choice', default: 'up', options: [{ id: 'up', label: bi('верхней', 'upper') }, { id: 'down', label: bi('нижней', 'lower') }], when: (p) => String(p.over ?? 'real') === 'real' },
    { id: 'qx', label: bi('Где точка Q: её x', 'Where Q is: its x'), kind: 'range', default: 0.5, min: -3, max: 3, step: 0.1, when: (p) => String(p.over ?? 'real') === 'real' },
    { id: 'qs', label: bi('Точка Q на ветви', 'Q on the branch'), kind: 'choice', default: 'up', options: [{ id: 'up', label: bi('верхней', 'upper') }, { id: 'down', label: bi('нижней', 'lower') }], when: (p) => String(p.over ?? 'real') === 'real' },
    { id: 'k', label: bi('Сколько раз прибавить P', 'How many times to add P'), kind: 'range', default: 6, min: 1, max: 40, step: 1, when: (p) => String(p.over ?? 'real') === 'field' },
  ],
  cards: {
    pl: {
      title: bi('Кривая и сложение', 'The curve and addition'),
      what: bi('Прямая через две точки кривой третьей степени пересекает её ещё ровно в одной точке (с учётом касания и точки на бесконечности O). Отражение этой точки — сумма. Так определённое сложение коммутативно, ассоциативно и обратимо: −P — отражение P, а P + (−P) = O.', 'A line through two points of a cubic curve meets it at exactly one more point (counting tangency and the point at infinity O). The mirror image of that point is the sum. Addition defined this way is commutative, associative and invertible: −P is the mirror image of P, and P + (−P) = O.'),
      who: bi('Ручки a, b задают кривую; ручки «Где точка P» и «Где точка Q» ставят точки. Если над выбранным x кривой нет, точка сдвигается к ближайшему x, где она есть.', 'The knobs a and b set the curve; the knobs Where P is and Where Q is place the points. If the curve does not exist above the chosen x, the point moves to the nearest x where it does.'),
      whoLabel: bi('Что управляет', 'What controls it'),
    },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('точки P и Q', 'the points P and Q') },
    { cls: 'pl-fam-muted', text: bi('третье пересечение прямой с кривой', 'the third intersection of the line with the curve') },
    { cls: 'pl-fam-data', text: bi('сумма P + Q, а над полем — точки P, 2P, 3P, …', 'the sum P + Q, and over the field the points P, 2P, 3P, …') },
    { cls: 'pl-fam-error', text: bi('особая точка вырожденной кривой', 'the singular point of a degenerate curve') },
  ],
  actions: [
    { id: 'same', label: bi('Поставить Q в ту же точку, что P', 'Put Q at the same point as P'), apply: (p) => ({ ...p, over: 'real', qx: p.px, qs: p.ps }), when: (p) => String(p.over ?? 'real') === 'real' },
  ],
  asks: [
    {
      id: 'tangent',
      prompt: bi('Теперь Q стоит в той же точке, что P. Через одну точку проходит бесконечно много прямых. Какую возьмёт модель, чтобы найти P + P?', 'Now Q stands at the same point as P. Infinitely many lines pass through one point. Which one will the model take to find P + P?'),
      options: [
        { id: 'tangent', text: bi('Касательную к кривой в точке P', 'The tangent to the curve at P') },
        { id: 'vertical', text: bi('Вертикальную прямую', 'The vertical line') },
        { id: 'none', text: bi('Никакую: P + P не определено', 'None: P + P is not defined') },
      ],
      trigger: (c, p) => (c.kind === 'action' && c.id === 'same') || c.kind === 'param' && (c.id === 'qx' || c.id === 'px') && String(p.over ?? 'real') === 'real' && String(p.ps ?? 'up') === String(p.qs ?? 'up') && Math.abs(Number(c.id === 'qx' ? p.px : p.qx) - Number(c.value)) < 0.05,
      resolve: (f) => (f[0].state.tangent ? 'tangent' : 'none'),
      why: bi('Когда Q приближается к P, прямая через них поворачивается и в пределе становится касательной. Поэтому 2P ищут по касательной: её наклон (3x² + a)/(2y).', 'As Q approaches P, the line through them turns and in the limit becomes the tangent. So 2P is found with the tangent: its slope is (3x² + a)/(2y).'),
    },
  ],
  run: (p) => ecRun(p),
  firstTouch: 'act-same',
  size: (n) => (n ? { w: 360, h: 380 } : { w: 680, h: 420 }),
  plane: (f) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    if (s.field) {
      items.push({ t: 'cloud', pts: s.cloud, fam: 'muted', r: 2 });
      for (let i = 1; i < s.multiples.length; i++) items.push({ t: 'segment', a: s.multiples[i - 1], b: s.multiples[i], fam: 'data' });
      s.multiples.forEach((q, i) => items.push({ t: 'point', at: q, fam: i === 0 ? 'accent' : 'data', ...(i < 3 || i === s.multiples.length - 1 ? { label: i === 0 ? 'P' : `${i + 1}P` } : {}) }));
      return { props: { x: [-2, FIELD_P + 2], y: [-2, FIELD_P + 2], axes: true, numbers: true, items } };
    }
    items.push({ t: 'implicit', f: (x, y) => y * y - f3(x, s.a, s.b), fam: s.singular ? 'error' : 'model' });
    if (s.singular) {
      items.push({ t: 'point', at: s.singular, fam: 'error', label: 'S' });
      return { props: { x: [-4, 5], y: [-10, 10], axes: true, numbers: true, items } };
    }
    if (s.sum && s.third) {
      items.push({ t: 'line', a: s.P, b: s.tangent ? [s.P[0] + 1, s.P[1] + (3 * s.P[0] ** 2 + s.a) / (2 * s.P[1])] : s.Q, fam: 'muted' });
      items.push({ t: 'point', at: s.third, fam: 'muted' });
      items.push({ t: 'segment', a: s.third, b: s.sum, fam: 'muted', dash: true });
      items.push({ t: 'point', at: s.sum, fam: 'data', label: s.tangent ? '2P' : 'P + Q' });
    } else items.push({ t: 'line', a: s.P, b: [s.P[0], s.P[1] + 1], fam: 'muted', dash: true });
    items.push({ t: 'point', at: s.P, fam: 'accent', label: 'P' });
    if (!s.tangent) items.push({ t: 'point', at: s.Q, fam: 'accent', label: 'Q' });
    return { props: { x: [-4, 5], y: [-10, 10], axes: true, numbers: true, items } };
  },
  values: (f) => ({ field: f.state.field, a: f.state.a, b: f.state.b, sumX: f.state.sum ? r2(f.state.sum[0]) : 'O', sumY: f.state.sum ? r2(f.state.sum[1]) : 'O', order: f.state.order, singular: !!f.state.singular }),
  describe: (f): Bi => {
    const s = f.state;
    if (s.field) {
      const last = s.multiples[s.multiples.length - 1];
      return fmt(bi('Над полем из 97 остатков у кривой {c} {cn} и ещё точка на бесконечности. Модель взяла P = ({x}; {y}) с порядком {o}: столько раз нужно прибавить P, чтобы вернуться в O. Точка {k}P = ({u}; {w}).', 'Over the field of 97 remainders the curve has {c} points plus the point at infinity. The model took P = ({x}, {y}) of order {o}: that is how many times P must be added to come back to O. The point {k}P = ({u}, {w}).'), { c: String(s.cloud.length), cn: pluralRu(s.cloud.length, ['точка', 'точки', 'точек']), x: String(s.multiples[0]?.[0] ?? ''), y: String(s.multiples[0]?.[1] ?? ''), o: String(s.order), k: String(s.multiples.length), u: String(last?.[0] ?? ''), w: String(last?.[1] ?? '') });
    }
    if (s.singular) return fmt(bi('4a³ + 27b² = 0: у кривой особая точка S = ({x}; 0), в которой у неё нет касательной. Прямая через особую точку и ещё одну точку не пересекает кривую в третьей, и сложение ломается.', '4a³ + 27b² = 0: the curve has a singular point S = ({x}, 0) with no tangent. A line through the singular point and one more point does not meet the curve at a third point, and addition breaks.'), { x: r2(s.singular[0]) });
    if (!s.sum) return bi('P и Q стоят друг над другом: прямая через них вертикальна и третьей точки на кривой нет. Тогда P + Q = O, точка на бесконечности, а Q = −P.', 'P and Q are one above the other: the line through them is vertical and has no third point on the curve. Then P + Q = O, the point at infinity, and Q = −P.');
    return bi(`P = ${pt(s.P)}, Q = ${pt(s.Q)}. Прямая через них пересекает кривую в ${pt(s.third)}, отражение даёт ${s.tangent ? '2P' : 'P + Q'} = ${pt(s.sum)}.`, `P = ${ptEn(s.P)}, Q = ${ptEn(s.Q)}. The line through them meets the curve at ${ptEn(s.third)}, and the mirror image gives ${s.tangent ? '2P' : 'P + Q'} = ${ptEn(s.sum)}.`);
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b || c.kind !== 'param') return null;
    if (c.id === 'k' && b.field) return fmt(bi('Прибавили P ещё раз: новая точка {k}P прыгнула в другое место облака. По тому, где она стоит, нельзя угадать, сколько раз прибавляли P.', 'P was added once more: the new point {k}P jumped to another place in the cloud. From where it stands, you cannot guess how many times P was added.'), { k: String(b.multiples.length) });
    if ((c.id === 'a' || c.id === 'b') && b.singular && !a.singular) return bi('Кривая выродилась: 4a³ + 27b² стало равно нулю, и у неё появилась особая точка.', 'The curve has degenerated: 4a³ + 27b² became zero, and the curve now has a singular point.');
    return null;
  },
  done: bi('Подвигайте P и Q и проверьте, что третья точка, P + Q и отражение лежат на кривой. Поставьте Q на место P. Затем задайте a = −3, b = 2 и найдите особую точку. Наконец переключитесь на поле и прибавляйте P по одному разу.', 'Move P and Q and check that the third point, P + Q and the mirror image lie on the curve. Put Q where P is. Then set a = −3, b = 2 and find the singular point. Finally, switch to the field and add P one time after another.'),
};
