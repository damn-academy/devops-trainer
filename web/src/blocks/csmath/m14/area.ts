// csmath.m14.area — «Площадь единичного квадрата» (lesson 14.6). The unit
// square with a small corner triangle that shows its orientation; the learner
// drags where î and ĵ go, and the square becomes a parallelogram whose area
// is written as the determinant ad − bc. A negative determinant turns the
// square over (the corner triangle is mirrored and the shape turns red), a
// zero one squashes it into a segment and the lamp «обратимо» goes out. The
// break forgets the term bc, so the «area» stops matching the picture.

import { bi, t } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { apply, mat, near, num, type M2, type V2 } from './logic';
import '../m00/plane-legend.css';

const SQUARE: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** A triangle in the corner at the origin, pointing along î: under a mirror image it flips. */
const CORNER: V2[] = [[0.08, 0.08], [0.55, 0.08], [0.08, 0.3]];

export interface AreaState {
  m: M2;
  det: number;
  shown: number;
  broken: boolean;
}

export function areaRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<AreaState>[] {
  const m: M2 = [Number(p.ax), Number(p.bx), Number(p.ay), Number(p.by)];
  const d = m[0] * m[3] - m[1] * m[2];
  const bad = broken.has('no-bc');
  const caption = near(d, 0)
    ? bi('Стороны фигуры легли на одну прямую: квадрат сплющен в отрезок, площадь равна нулю, и лампа «обратимо» погасла. Уведите конец î или ĵ с этой прямой.', 'The sides of the shape lie on one line: the square is squashed into a segment, the area is zero, and the lamp “invertible” is off. Move the tip of î or ĵ off that line.')
    : d < 0
      ? bi(`Треугольник в углу перевернулся, и фигура покраснела: квадрат отражён, поэтому определитель отрицательный, ${num(d)}. Площадь фигуры равна ${num(Math.abs(d))}.`, `The corner triangle has flipped and the shape has turned red: the square is mirrored, so the determinant is negative, ${num(d, 'en')}. The area of the shape is ${num(Math.abs(d), 'en')}.`)
      : bi(`Квадрат площади 1 стал параллелограммом на столбцах матрицы, и его площадь равна ${num(d)}. Тяните концы î и ĵ и смотрите, как меняется это число внизу.`, `The square of area 1 has become a parallelogram on the columns of the matrix, and its area is ${num(d, 'en')}. Drag the tips of î and ĵ and watch this number at the bottom change.`);
  return [{ id: 'now', caption, state: { m, det: d, shown: bad ? m[0] * m[3] : d, broken: bad } }];
}

const range = (id: string, ru: string, en: string, d: number, group: [string, string]) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -3, max: 3, step: 0.5, group: bi(group[0], group[1]) });

export const areaModel: PlaneModel<AreaState> = {
  id: 'csmath.m14.area',
  block: 'csmath',
  title: bi('Площадь единичного квадрата', 'The area of the unit square'),
  summary: bi(
    'Серый квадрат со стороной 1 — до преобразования, закрашенная фигура — после. Тяните концы î и ĵ: квадрат превращается в параллелограмм на этих векторах, а надпись показывает его площадь со знаком — определитель ad − bc. Маленький треугольник в углу показывает, где у квадрата «лицо»: когда определитель становится отрицательным, треугольник переворачивается, а фигура краснеет. При нулевом определителе квадрат сплющивается в отрезок, и лампа «обратимо» гаснет.',
    'The grey square with side 1 is before the map, the filled shape is after it. Drag the tips of î and ĵ: the square becomes the parallelogram on these vectors, and the label shows its signed area, the determinant ad − bc. The small triangle in the corner shows which side of the square faces you: when the determinant turns negative, the triangle flips over and the shape turns red. With a zero determinant the square squashes into a segment, and the lamp “invertible” goes out.',
  ),
  concepts: ['csmath.determinant'],
  knobs: [
    range('ax', 'Куда переходит î: x', 'Where î goes: x', 2, ['Первый столбец', 'First column']),
    range('ay', 'Куда переходит î: y', 'Where î goes: y', 0, ['Первый столбец', 'First column']),
    range('bx', 'Куда переходит ĵ: x', 'Where ĵ goes: x', 0, ['Второй столбец', 'Second column']),
    range('by', 'Куда переходит ĵ: y', 'Where ĵ goes: y', 1, ['Второй столбец', 'Second column']),
  ],
  breaks: [{ id: 'no-bc', label: bi('Считать площадь как a·d, забыв про b·c', 'Compute the area as a·d, forgetting b·c') }],
  breakTitle: bi('Сломать формулу', 'Break the formula'),
  cards: {
    i: { title: bi('Конец î', 'The tip of î'), what: bi('Куда переходит сторона квадрата вдоль оси x. Координаты (a; c) — первый столбец матрицы.', 'Where the side of the square along the x axis goes. The coordinates (a, c) are the first column of the matrix.'), who: bi('Тяните точку; шаг — половина клетки.', 'Drag the point; the step is half a cell.'), whoLabel: bi('Как изменить', 'How to change it') },
    j: { title: bi('Конец ĵ', 'The tip of ĵ'), what: bi('Куда переходит сторона квадрата вдоль оси y. Координаты (b; d) — второй столбец матрицы.', 'Where the side of the square along the y axis goes. The coordinates (b, d) are the second column of the matrix.'), who: bi('Тяните точку; шаг — половина клетки.', 'Drag the point; the step is half a cell.'), whoLabel: bi('Как изменить', 'How to change it') },
    lamp: { title: bi('Лампа «обратимо»', 'The lamp “invertible”'), what: bi('Горит, пока определитель не ноль: тогда фигура не сплющена, и по результату можно восстановить, откуда пришла каждая точка.', 'It is lit while the determinant is not zero: then the shape is not squashed, and from the result one can recover where every point came from.'), who: bi('Поставьте î и ĵ на одну прямую, и лампа погаснет.', 'Put î and ĵ on one line, and the lamp goes out.'), whoLabel: bi('Как погасить', 'How to turn it off') },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('единичный квадрат до преобразования', 'the unit square before the map') },
    { cls: 'pl-fam-model', text: bi('его образ при положительном определителе', 'its image with a positive determinant') },
    { cls: 'pl-fam-error', text: bi('образ при отрицательном определителе: квадрат перевёрнут', 'the image with a negative determinant: the square is turned over') },
  ],
  asks: [
    {
      id: 'shear-area',
      prompt: bi('Вы уже сдвигали ĵ и видели, как меняется площадь. Сейчас î = (2; 0), и вы снова перетаскиваете конец ĵ. При каком его положении площадь останется равной 2?', 'You have already moved ĵ and seen the area change. Now î = (2, 0), and you drag the tip of ĵ again. Where can it go so that the area stays 2?'),
      options: [
        { id: 'height', text: bi('В любую точку на высоте 1: площадь — основание 2 на высоту', 'Anywhere at height 1: the area is the base 2 times the height') },
        { id: 'circle', text: bi('Только на окружность радиуса 1: длина ĵ не должна меняться', 'Only onto the circle of radius 1: the length of ĵ must not change') },
        { id: 'only', text: bi('Только обратно в (0; 1): любой наклон меняет площадь', 'Only back to (0, 1): any tilt changes the area') },
      ],
      trigger: (c, p) => c.kind === 'param' && (c.id === 'bx' || c.id === 'by') && p.ax === 2 && p.ay === 0 && !(p.bx === 0 && p.by === 1),
      resolve: (f) => {
        const s = f[f.length - 1].state;
        // With î = (2; 0) the determinant is 2·d: it depends on the height d of ĵ only.
        return near(s.det, 2 * s.m[3]) ? 'height' : 'only';
      },
      why: bi('Когда î лежит на оси x, у параллелограмма основание 2, а высота — это вторая координата ĵ. Сдвиг конца ĵ вбок наклоняет фигуру, но не меняет ни основания, ни высоты, поэтому площадь та же: det = 2·d − 0·b = 2d.', 'When î lies on the x axis, the parallelogram has base 2, and the height is the second coordinate of ĵ. Moving the tip of ĵ sideways tilts the shape but changes neither the base nor the height, so the area stays: det = 2·d − 0·b = 2d.'),
    },
  ],
  tasks: [
    { id: 'flip', label: bi('Переверните квадрат: сделайте определитель отрицательным.', 'Turn the square over: make the determinant negative.'), check: { when: 'plane.values.det < 0' }, hint: bi('Поменяйте местами концы î и ĵ или отразите одну сторону.', 'Swap the tips of î and ĵ, or mirror one side.') },
    { id: 'squash', label: bi('Сплющите квадрат в отрезок, не делая î и ĵ нулевыми.', 'Squash the square into a segment without making î or ĵ zero.'), check: { when: 'plane.values.det = 0 && plane.values.ilen > 0 && plane.values.jlen > 0' }, hint: bi('Поставьте ĵ на прямую, на которой лежит î, например î = (1; 1), ĵ = (2; 2).', 'Put ĵ on the line of î, for example î = (1, 1), ĵ = (2, 2).') },
    { id: 'six', label: bi('Получите площадь 6, не ставя î и ĵ на оси.', 'Get the area 6 without putting î or ĵ on the axes.'), check: { when: 'plane.values.det = 6 && plane.values.a != 0 && plane.values.c != 0 && plane.values.b != 0 && plane.values.d != 0' }, hint: bi('Площадь равна ad − bc. Например, î = (2; 1) и ĵ = (1; 3,5) дают 2·3,5 − 1·1 = 6.', 'The area is ad − bc. For example, î = (2, 1) and ĵ = (1, 3.5) give 2·3.5 − 1·1 = 6.') },
  ],
  firstTouch: 'knob-bx',
  firstTouchLabel: bi('Сдвиньте ĵ вбок', 'Move ĵ sideways'),
  run: (p, broken) => areaRun(p, broken),
  plane: (f) => {
    const s = f.state;
    const img = SQUARE.map((q) => apply(s.m, q));
    const fam = s.det < 0 ? 'error' : 'model';
    const items: PlaneItem[] = [{ t: 'polygon', pts: SQUARE, fam: 'muted' }];
    if (near(s.det, 0)) {
      const pts = img.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      items.push({ t: 'segment', a: pts[0], b: pts[pts.length - 1], fam: 'error', label: 'det = 0' });
    } else {
      items.push({ t: 'polygon', pts: img, fam });
      items.push({ t: 'polygon', pts: CORNER.map((q) => apply(s.m, q)), fam: s.det < 0 ? 'error' : 'accent' });
    }
    items.push({ t: 'vector', to: [s.m[0], s.m[2]], fam: 'accent' });
    items.push({ t: 'vector', to: [s.m[1], s.m[3]], fam: 'accent' });
    const formula = s.broken ? `a·d = ${num(s.shown, 'en')} (?)` : `det = ad − bc = ${num(s.m[0], 'en')}·${num(s.m[3], 'en')} − ${num(s.m[1], 'en')}·${num(s.m[2], 'en')} = ${num(s.det, 'en')}`;
    items.push({ t: 'label', at: [-4.7, -4.4], text: formula, fam: s.broken ? 'error' : fam });
    items.push({ t: 'label', at: [-4.7, 4.3], text: `A = ${mat(s.m, 'en')}`, fam: 'accent' });
    return { props: { x: [-5, 5], y: [-5, 5], grid: 1, matrix: s.m, items } };
  },
  points: (f) => [
    { key: 'i', label: 'î', at: [f.state.m[0], f.state.m[2]], kx: 'ax', ky: 'ay', card: 'i', step: 0.5, coords: true, within: { x: [-3, 3], y: [-3, 3] } },
    { key: 'j', label: 'ĵ', at: [f.state.m[1], f.state.m[3]], kx: 'bx', ky: 'by', card: 'j', step: 0.5, coords: true, within: { x: [-3, 3], y: [-3, 3] } },
  ],
  extra: (f, v) => {
    const w = v.narrow ? 360 : 420;
    const on = !near(f.state.det, 0);
    return [{ key: 'lamp', kind: 'lamp', x: w - 30, y: 10, w: 18, h: 18, state: on ? 'on' : 'off', label: t(on ? bi('обратимо', 'invertible') : bi('необратимо', 'not invertible')), card: 'lamp' }];
  },
  values: (f) => {
    const s = f.state;
    return { det: s.det, a: s.m[0], b: s.m[1], c: s.m[2], d: s.m[3], invertible: !near(s.det, 0), ilen: Math.hypot(s.m[0], s.m[2]), jlen: Math.hypot(s.m[1], s.m[3]) };
  },
  describe: (f) => {
    const s = f.state;
    const ru = near(s.det, 0) ? 'квадрат сплющен в отрезок, площадь 0, преобразование необратимо' : s.det < 0 ? `площадь ${num(-s.det)}, квадрат перевёрнут, поэтому знак минус` : `площадь ${num(s.det)}, ориентация сохранена`;
    const en = near(s.det, 0) ? 'the square is squashed into a segment, the area is 0, the map is not invertible' : s.det < 0 ? `the area is ${num(-s.det, 'en')}, the square is turned over, hence the minus sign` : `the area is ${num(s.det, 'en')}, the orientation is kept`;
    const br = s.broken ? bi(` Формула сломана: модель показывает a·d = ${num(s.shown)}, а настоящая площадь другая.`, ` The formula is broken: the model shows a·d = ${num(s.shown, 'en')}, while the real area is different.`) : bi('', '');
    return bi(`A = ${mat(s.m)}, определитель ${num(s.det)}: ${ru}.${br.ru}`, `A = ${mat(s.m, 'en')}, determinant ${num(s.det, 'en')}: ${en}.${br.en}`);
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.broken ? bi('Теперь модель считает площадь как a·d. Пока b или c равны нулю, это совпадает с картинкой, но стоит наклонить обе стороны, и число перестаёт быть площадью закрашенной фигуры.', 'Now the model computes the area as a·d. While b or c is zero this matches the picture, but tilt both sides, and the number stops being the area of the filled shape.') : bi('Формула снова ad − bc.', 'The formula is ad − bc again.');
    if (c.kind !== 'param') return null;
    if (Math.sign(a.det) !== Math.sign(b.det)) {
      if (near(b.det, 0)) return bi('Стороны легли на одну прямую: квадрат сплющился в отрезок, площадь стала нулём, и лампа «обратимо» погасла, потому что разные точки плоскости теперь попадают в одну.', 'The sides fell on one line: the square squashed into a segment, the area became zero, and the lamp “invertible” went out, because different points of the plane now land on the same one.');
      if (b.det < 0) return bi(`Определитель стал отрицательным (${num(b.det)}): квадрат перевернулся, как картинка в зеркале, и треугольник в углу смотрит в другую сторону.`, `The determinant turned negative (${num(b.det, 'en')}): the square flipped over like a picture in a mirror, and the corner triangle points the other way.`);
      return bi(`Определитель снова положительный (${num(b.det)}): квадрат лежит «лицом» к нам.`, `The determinant is positive again (${num(b.det, 'en')}): the square faces us.`);
    }
    return bi(`Площадь фигуры теперь ${num(Math.abs(b.det))}: определитель ${num(b.det)} = ${num(b.m[0])}·${num(b.m[3])} − ${num(b.m[1])}·${num(b.m[2])}.`, `The area of the shape is now ${num(Math.abs(b.det), 'en')}: the determinant ${num(b.det, 'en')} = ${num(b.m[0], 'en')}·${num(b.m[3], 'en')} − ${num(b.m[1], 'en')}·${num(b.m[2], 'en')}.`);
  },
  done: bi('Поверните квадрат так, чтобы площадь не менялась, а потом поставьте стороны на одну прямую: лампа гаснет в тот момент, когда определитель становится нулём.', 'Tilt the square so that the area does not change, then put the sides on one line: the lamp goes out exactly when the determinant becomes zero.'),
};
