// csmath.m14.grid — «Решётка, которую тянут за базис» (lessons 14.1 and
// 14.2). The learner drags the tips of the basis vectors î and ĵ; the grid of
// the plane follows them evenly and stays a grid, a flag drawn on the plane
// moves with it, and the matrix whose columns are the tips is written in the
// corner. The point x = (1; 2) keeps its steps along the new grid, which is
// the matrix–vector product as a combination of columns. The mode «Два
// преобразования подряд» applies a second map B first and A after it, and
// the mode «Сравнить AB и BA» draws both orders at once. The break adds a
// shift after the map: the origin leaves its place and the map is no longer
// linear.

import { bi, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { apply, det, mat, mul, same, vec, type M2, type V2 } from './logic';
import '../m00/plane-legend.css';

/** The flag: a pole from the origin up and a cloth to the right, so a turn and a mirror image are easy to tell. */
export const FLAG: V2[] = [[0, 0], [0, 2], [1.2, 1.6], [0, 1.2]];
export const X: V2 = [1, 2];
export const SECOND: Record<string, { m: M2; ru: string; en: string }> = {
  rot: { m: [0, -1, 1, 0], ru: 'поворот на 90° против часовой стрелки', en: 'a turn by 90° anticlockwise' },
  stretch: { m: [2, 0, 0, 1], ru: 'растяжение вдвое вдоль оси x', en: 'a stretch by 2 along the x axis' },
  shear: { m: [1, 1, 0, 1], ru: 'сдвиг: ĵ наклоняется к (1; 1)', en: 'a shear: ĵ leans to (1; 1)' },
  flip: { m: [1, 0, 0, -1], ru: 'отражение относительно оси x', en: 'a mirror image in the x axis' },
};
const SHIFT: V2 = [1, 0];

export interface GridState {
  a: M2;
  b: M2;
  mode: string;
  second: string;
  /** The total map drawn by the grid: A, or AB in the two modes. */
  total: M2;
  ab: M2;
  ba: M2;
  x: V2;
  ax: V2;
  shift: boolean;
}

export function gridRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<GridState>[] {
  const a: M2 = [Number(p.ax), Number(p.bx), Number(p.ay), Number(p.by)];
  const second = String(p.second ?? 'rot');
  const b = (SECOND[second] ?? SECOND.rot).m;
  const mode = String(p.mode ?? 'one');
  const ab = mul(a, b), ba = mul(b, a);
  const total = mode === 'one' ? a : ab;
  const shift = broken.has('shift');
  const ax0 = apply(total, X);
  const axv: V2 = shift ? [ax0[0] + SHIFT[0], ax0[1] + SHIFT[1]] : ax0;
  return [{ id: 'now', caption: gridCaption(mode, a, second), state: { a, b, mode, second, total, ab, ba, x: X, ax: axv, shift } }];
}

/** The caption above the drawing: what is shown now and what to do with it. */
function gridCaption(mode: string, a: M2, second: string): Bi {
  const sec = SECOND[second] ?? SECOND.rot;
  if (mode === 'ab') return bi(
    `Серый флажок B — картинка после первого шага (${sec.ru}). Бирюзовая сетка показывает второй шаг A, и он переносит серый флажок в бирюзовый флажок AB. Тяните концы î и ĵ, чтобы изменить A.`,
    `The grey flag B is the picture after the first step (${sec.en}). The teal grid shows the second step A, which carries the grey flag to the teal flag AB. Drag the tips of î and ĵ to change A.`,
  );
  if (mode === 'compare') return bi(
    'Бирюзовый флажок прошёл сначала B, потом A, а красный — сначала A, потом B. Меняйте A концами î и ĵ и смотрите, когда флажки совпадают.',
    'The teal flag went through B first and then A, the red one through A first and then B. Change A with the tips of î and ĵ and watch when the flags coincide.',
  );
  if (Math.abs(det(a)) < 1e-9) return bi(
    `Концы î и ĵ лежат на одной прямой через начало координат, поэтому вся плоскость сплющена на эту прямую: флажок стал отрезком, и точка Ax тоже на ней. Уведите конец î или ĵ с прямой, и сетка снова покроет плоскость.`,
    `The tips of î and ĵ lie on one line through the origin, so the whole plane is squashed onto that line: the flag has become a segment, and the point Ax is on it too. Move the tip of î or ĵ off the line, and the grid covers the plane again.`,
  );
  return bi(
    `Сетка построена по столбцам матрицы: î переходит в ${vec([a[0], a[2]])}, ĵ — в ${vec([a[1], a[3]])}. Тяните концы î и ĵ и следите, куда переедут флажок и точка x.`,
    `The grid is built on the columns of the matrix: î goes to ${vec([a[0], a[2]], 'en')}, ĵ goes to ${vec([a[1], a[3]], 'en')}. Drag the tips of î and ĵ and watch where the flag and the point x go.`,
  );
}

const moveAll = (m: M2, pts: V2[], shift: boolean): V2[] => pts.map((q) => {
  const r = apply(m, q);
  return shift ? [r[0] + SHIFT[0], r[1] + SHIFT[1]] : r;
});

const range = (id: string, ru: string, en: string, d: number, group: [string, string]) => ({ id, label: bi(ru, en), kind: 'range' as const, default: d, min: -3, max: 3, step: 1, group: bi(group[0], group[1]) });

export const gridModel: PlaneModel<GridState> = {
  id: 'csmath.m14.grid',
  block: 'csmath',
  title: bi('Решётка, которую тянут за базис', 'A grid pulled by its basis'),
  summary: bi(
    'Серая сетка — плоскость до преобразования, бирюзовая — после. Тяните концы векторов î и ĵ: вся сетка следует за ними, линии остаются прямыми, параллельными и равноотстоящими, а флажок едет вместе с сеткой. Координаты концов — столбцы матрицы A, она подписана в углу. Точка x стоит на шаг вдоль î и на два шага вдоль ĵ и после преобразования попадает в Ax, на те же шаги по новой сетке.',
    'The grey grid is the plane before the map, the teal one after it. Drag the tips of the vectors î and ĵ: the whole grid follows them, its lines stay straight, parallel and evenly spaced, and the flag rides along with the grid. The coordinates of the tips are the columns of the matrix A written in the corner. The point x sits one step along î and two steps along ĵ, and after the map it lands at Ax, the same steps along the new grid.',
  ),
  concepts: ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-vector'],
  knobs: [
    range('ax', 'Куда переходит î: x', 'Where î goes: x', 1, ['Первый столбец A', 'First column of A']),
    range('ay', 'Куда переходит î: y', 'Where î goes: y', 0, ['Первый столбец A', 'First column of A']),
    range('bx', 'Куда переходит ĵ: x', 'Where ĵ goes: x', 0, ['Второй столбец A', 'Second column of A']),
    range('by', 'Куда переходит ĵ: y', 'Where ĵ goes: y', 1, ['Второй столбец A', 'Second column of A']),
    {
      id: 'mode', label: bi('Что показать', 'What to show'), kind: 'choice', default: 'one', group: bi('Режим', 'Mode'),
      options: [
        { id: 'one', label: bi('одно преобразование A', 'one map A') },
        { id: 'ab', label: bi('сначала B, потом A', 'first B, then A') },
        { id: 'compare', label: bi('сравнить AB и BA', 'compare AB and BA') },
      ],
    },
    {
      id: 'second', label: bi('Преобразование B', 'The map B'), kind: 'choice', default: 'rot', group: bi('Режим', 'Mode'), when: (p) => p.mode !== 'one',
      options: Object.entries(SECOND).map(([id, s]) => ({ id, label: bi(s.ru, s.en) })),
    },
  ],
  breaks: [{ id: 'shift', label: bi('После преобразования сдвигать всё на (1; 0)', 'Shift everything by (1; 0) after the map') }],
  breakTitle: bi('Сломать линейность', 'Break linearity'),
  cards: {
    i: { title: bi('Конец î', 'The tip of î'), what: bi('Куда преобразование переводит базисный вектор î = (1; 0). Его координаты — первый столбец матрицы.', 'Where the map sends the basis vector î = (1; 0). Its coordinates are the first column of the matrix.'), who: bi('Тяните точку или меняйте ручки «Куда переходит î».', 'Drag the point or change the knobs Where î goes.'), whoLabel: bi('Как изменить', 'How to change it') },
    j: { title: bi('Конец ĵ', 'The tip of ĵ'), what: bi('Куда преобразование переводит базисный вектор ĵ = (0; 1). Его координаты — второй столбец матрицы.', 'Where the map sends the basis vector ĵ = (0; 1). Its coordinates are the second column of the matrix.'), who: bi('Тяните точку или меняйте ручки «Куда переходит ĵ».', 'Drag the point or change the knobs Where ĵ goes.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('концы î и ĵ, которые можно тянуть', 'the tips of î and ĵ you can drag') },
    { cls: 'pl-fam-muted', text: bi('флажок и сетка до преобразования', 'the flag and the grid before the map') },
    { cls: 'pl-fam-model', text: bi('сетка и флажок после преобразования (в двух других режимах — флажок AB)', 'the grid and the flag after the map (in the other two modes, the flag AB)') },
    { cls: 'pl-fam-error', text: bi('точка Ax; в сравнении — флажок после BA', 'the point Ax; when comparing, the flag after BA') },
  ],
  asks: [
    {
      id: 'x-follows',
      prompt: bi('Вы уже тянули базисный вектор и видели, как сетка поехала за ним. Точка x стоит на шаг вдоль î и на два шага вдоль ĵ. Вы снова тянете конец одного из базисных векторов. Где окажется точка после преобразования?', 'You have already dragged a basis vector and seen the grid follow it. The point x sits one step along î and two steps along ĵ. You drag the tip of one of the basis vectors again. Where will the point be after the map?'),
      options: [
        { id: 'combo', text: bi('В конце вектора î + 2ĵ: точка сохраняет свои шаги по новой сетке', 'At the tip of î + 2ĵ: the point keeps its steps along the new grid') },
        { id: 'stay', text: bi('Останется в (1; 2): двигаются только линии сетки', 'It stays at (1; 2): only the grid lines move') },
        { id: 'follow', text: bi('Сдвинется на столько же, на сколько сдвинулся конец вектора', 'It moves by the same amount as the tip of the vector') },
      ],
      trigger: (c, p) => c.kind === 'param' && ['ax', 'ay', 'bx', 'by'].includes(c.id) && String(p.mode ?? 'one') === 'one' && !(p.ax === 1 && p.ay === 0 && p.bx === 0 && p.by === 1),
      resolve: (f) => {
        const s = f[f.length - 1].state;
        const combo: V2 = [s.total[0] + 2 * s.total[1], s.total[2] + 2 * s.total[3]];
        return same(s.ax, combo) ? 'combo' : same(s.ax, X) ? 'stay' : 'follow';
      },
      why: bi('Преобразование переводит сетку в сетку, поэтому точка, которая была «шаг по î и два шага по ĵ», остаётся такой и после: Ax = 1·(новый î) + 2·(новый ĵ). Это и есть умножение матрицы на вектор: комбинация столбцов с координатами вектора.', 'The map takes the grid to a grid, so the point that was “one step along î and two along ĵ” stays so afterwards: Ax = 1·(new î) + 2·(new ĵ). This is the matrix–vector product: the combination of the columns with the coordinates of the vector.'),
    },
    {
      id: 'order',
      prompt: bi('Вы уже задали A и видели, куда флажок попадает, когда сначала действует B, а потом A. Сейчас модель сравнит два порядка: AB (сначала B, потом A) и BA (сначала A, потом B). Попадут ли два флажка в одно место?', 'You have already set A and seen where the flag lands when B acts first and A second. Now the model compares two orders: AB (first B, then A) and BA (first A, then B). Will the two flags land in the same place?'),
      options: [
        { id: 'same', text: bi('Да: от перестановки множителей результат не меняется', 'Yes: swapping the factors does not change the result') },
        { id: 'differ', text: bi('Как правило, нет: порядок действий меняет результат', 'As a rule, no: the order of the actions changes the result') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'mode' && c.value === 'compare' && !(p.ax === 1 && p.ay === 0 && p.bx === 0 && p.by === 1),
      resolve: (f) => (same(f[f.length - 1].state.ab, f[f.length - 1].state.ba) ? 'same' : 'differ'),
      why: bi('Например, растянуть вдоль x и потом повернуть — не то же, что повернуть и потом растянуть вдоль x: во втором случае растягивается уже повёрнутый флажок, и растяжение приходится на другое его направление. Совпадают порядки только у особых пар, например у двух поворотов.', 'For example, stretching along x and then turning is not the same as turning and then stretching along x: in the second case the stretch acts on the already turned flag, along another of its directions. The orders agree only for special pairs, such as two turns.'),
    },
  ],
  tasks: [
    { id: 'rot90', label: bi('Подберите A, которая поворачивает флажок на 90° против часовой стрелки.', 'Choose A that turns the flag by 90° anticlockwise.'), check: { when: 'plane.values.a = 0 && plane.values.c = 1 && plane.values.b = -1 && plane.values.d = 0' }, hint: bi('При повороте î = (1; 0) переходит в (0; 1), а ĵ = (0; 1) — в (−1; 0).', 'Under the turn î = (1; 0) goes to (0; 1), and ĵ = (0; 1) goes to (−1; 0).') },
    { id: 'mirror', label: bi('Отразите флажок относительно оси y, чтобы полотнище смотрело влево.', 'Mirror the flag in the y axis so that the cloth points left.'), check: { when: 'plane.values.a = -1 && plane.values.c = 0 && plane.values.b = 0 && plane.values.d = 1' }, hint: bi('Отражение меняет знак у x и не трогает y: куда тогда переходят î и ĵ?', 'The mirror image changes the sign of x and leaves y alone: where do î and ĵ go then?') },
    { id: 'order', label: bi('В режиме сравнения найдите A, при которой AB и BA совпадают, хотя A не единичная.', 'In the compare mode find A for which AB and BA agree although A is not the identity.'), check: { when: 'plane.values.compare = true && plane.values.commute = true && plane.values.identity = false' }, hint: bi('С поворотом перестановочны другие повороты и растяжения в одинаковое число раз по обеим осям, например A = [2 0; 0 2].', 'A turn commutes with other turns and with stretching equally along both axes, for example A = [2 0; 0 2].') },
  ],
  firstTouch: 'knob-ax',
  firstTouchLabel: bi('Растяните î', 'Stretch î'),
  run: (p, broken) => gridRun(p, broken),
  size: (n) => (n ? { w: 360, h: 360 } : { w: 440, h: 440 }),
  plane: (f) => {
    const s = f.state;
    const items: PlaneItem[] = [];
    const shiftPts = (pts: V2[]) => moveAll(s.total, pts, s.shift);
    items.push({ t: 'polygon', pts: FLAG, fam: 'muted' });
    // A polygon carries no label of its own, so the name of a flag is written next to the tip of its cloth.
    const flag = (pts: V2[], fam: 'muted' | 'model' | 'error', label: string) => {
      items.push({ t: 'polygon', pts, fam }, { t: 'label', at: [pts[2][0] + 0.2, pts[2][1] + 0.2], text: label, fam });
    };
    if (s.mode === 'compare') {
      flag(moveAll(s.ab, FLAG, s.shift), 'model', 'AB');
      flag(moveAll(s.ba, FLAG, s.shift), 'error', 'BA');
    } else {
      if (s.mode === 'ab') flag(FLAG.map((q) => apply(s.b, q)), 'muted', 'B');
      flag(shiftPts(FLAG), 'model', s.mode === 'ab' ? 'AB' : 'A');
      if (s.mode === 'one') {
        if (same(s.ax, X)) items.push({ t: 'point', at: X, fam: 'error', label: 'x = Ax' });
        else items.push({ t: 'point', at: X, fam: 'muted', label: 'x' }, { t: 'point', at: s.ax, fam: 'error', label: 'Ax' });
      }
    }
    // The arrows end at the draggable tips: the columns of A in every mode.
    const [origin, ti, tj] = moveAll(s.a, [[0, 0], [1, 0], [0, 1]], s.shift);
    items.push({ t: 'vector', from: origin, to: ti, fam: 'accent' });
    items.push({ t: 'vector', from: origin, to: tj, fam: 'accent' });
    const top = s.mode === 'one' ? `A = ${mat(s.a, 'en')}` : `A = ${mat(s.a, 'en')}, B = ${mat(s.b, 'en')}`;
    items.push({ t: 'label', at: [-5.6, 5.3], text: top, fam: 'accent' });
    if (s.mode === 'ab') items.push({ t: 'label', at: [-5.6, 4.6], text: `AB = ${mat(s.ab, 'en')}`, fam: 'model' });
    if (s.mode === 'compare') {
      items.push({ t: 'label', at: [-5.6, 4.6], text: `AB = ${mat(s.ab, 'en')}`, fam: 'model' });
      items.push({ t: 'label', at: [-5.6, 3.9], text: `BA = ${mat(s.ba, 'en')}`, fam: 'error' });
    }
    return { props: { x: [-6, 6], y: [-6, 6], grid: 1, matrix: s.mode === 'compare' ? undefined : s.mode === 'ab' ? s.a : s.total, items } };
  },
  points: (f) => {
    // The tips are drawn where A sends î and ĵ; in the two modes they still set A.
    const s = f.state;
    return [
      { key: 'i', label: 'î', at: [s.a[0], s.a[2]], kx: 'ax', ky: 'ay', card: 'i', coords: true, within: { x: [-3, 3], y: [-3, 3] } },
      { key: 'j', label: 'ĵ', at: [s.a[1], s.a[3]], kx: 'bx', ky: 'by', card: 'j', coords: true, within: { x: [-3, 3], y: [-3, 3] } },
    ];
  },
  values: (f) => {
    const s = f.state;
    return { a: s.a[0], b: s.a[1], c: s.a[2], d: s.a[3], det: det(s.a), axx: s.ax[0], axy: s.ax[1], compare: s.mode === 'compare', commute: same(s.ab, s.ba), identity: same(s.a, [1, 0, 0, 1]) };
  },
  describe: (f) => {
    const s = f.state;
    const sec = SECOND[s.second] ?? SECOND.rot;
    const base = bi(
      `Матрица A = ${mat(s.a)}: î переходит в ${vec([s.a[0], s.a[2]])}, ĵ — в ${vec([s.a[1], s.a[3]])}. Точка x = (1; 2) переходит в Ax = ${vec(s.ax)}.`,
      `The matrix A = ${mat(s.a, 'en')}: î goes to ${vec([s.a[0], s.a[2]], 'en')}, ĵ goes to ${vec([s.a[1], s.a[3]], 'en')}. The point x = (1, 2) goes to Ax = ${vec(s.ax, 'en')}.`,
    );
    const modeRu = s.mode === 'ab' ? ` Сначала B (${sec.ru}), потом A: вместе это AB = ${mat(s.ab)}.` : s.mode === 'compare' ? ` B — ${sec.ru}. AB = ${mat(s.ab)}, BA = ${mat(s.ba)}: ${same(s.ab, s.ba) ? 'порядки совпадают' : 'флажки попадают в разные места'}.` : '';
    const modeEn = s.mode === 'ab' ? ` First B (${sec.en}), then A: together this is AB = ${mat(s.ab, 'en')}.` : s.mode === 'compare' ? ` B is ${sec.en}. AB = ${mat(s.ab, 'en')}, BA = ${mat(s.ba, 'en')}: ${same(s.ab, s.ba) ? 'the orders agree' : 'the flags land in different places'}.` : '';
    const brRu = s.shift ? ' Преобразование сломано: после него всё сдвинуто на (1; 0), и начало координат ушло со своего места.' : '';
    const brEn = s.shift ? ' The map is broken: everything is shifted by (1, 0) after it, and the origin has left its place.' : '';
    return bi(base.ru + modeRu + brRu, base.en + modeEn + brEn);
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.shift ? bi('Теперь после преобразования всё сдвигается на (1; 0). Начало координат переехало, и Ax уже не равно комбинации столбцов: так ведёт себя сдвиг, а не линейное отображение, которое всегда оставляет ноль на месте.', 'Now everything is shifted by (1, 0) after the map. The origin has moved, and Ax no longer equals the combination of the columns: this is how a shift behaves, not a linear map, which always keeps zero in place.') : bi('Сдвиг убран: начало координат снова на месте.', 'The shift is removed: the origin is back in place.');
    if (c.kind !== 'param') return null;
    if (c.id === 'mode') return b.mode === 'ab' ? bi(`Теперь сначала действует B, флажок после него серый, а затем A: сетка показывает A, а бирюзовый флажок — общее действие AB = ${mat(b.ab)}.`, `Now B acts first, the flag after it is grey, and then A: the grid shows A, and the teal flag the total action AB = ${mat(b.ab, 'en')}.`) : b.mode === 'compare' ? bi(`Бирюзовый флажок прошёл сначала B, потом A; красный — сначала A, потом B. ${same(b.ab, b.ba) ? 'Они совпали.' : 'Они в разных местах, значит, AB ≠ BA.'}`, `The teal flag went through B first, then A; the red one through A first, then B. ${same(b.ab, b.ba) ? 'They coincide.' : 'They are in different places, so AB ≠ BA.'}`) : bi('Снова одно преобразование A.', 'One map A again.');
    if (c.id === 'second') return bi(`B теперь — ${(SECOND[b.second] ?? SECOND.rot).ru}.`, `B is now ${(SECOND[b.second] ?? SECOND.rot).en}.`);
    if (b.mode !== 'one') return bi(`A теперь ${mat(b.a)}, поэтому AB = ${mat(b.ab)} и BA = ${mat(b.ba)}${b.mode === 'compare' ? (same(b.ab, b.ba) ? ': флажки совпали' : ': флажки в разных местах') : ''}.`, `A is now ${mat(b.a, 'en')}, so AB = ${mat(b.ab, 'en')} and BA = ${mat(b.ba, 'en')}${b.mode === 'compare' ? (same(b.ab, b.ba) ? ': the flags coincide' : ': the flags are in different places') : ''}.`);
    return bi(`Первый столбец A стал ${vec([b.a[0], b.a[2]])}, второй — ${vec([b.a[1], b.a[3]])}. Сетка перестроилась по ним, и точка x перешла в ${vec(b.ax)} = 1·${vec([b.total[0], b.total[2]])} + 2·${vec([b.total[1], b.total[3]])}.`, `The first column of A is now ${vec([b.a[0], b.a[2]], 'en')}, the second ${vec([b.a[1], b.a[3]], 'en')}. The grid was rebuilt on them, and the point x went to ${vec(b.ax, 'en')} = 1·${vec([b.total[0], b.total[2]], 'en')} + 2·${vec([b.total[1], b.total[3]], 'en')}.`);
  },
  done: bi('Поставьте î и ĵ на одну прямую: сетка сплющится в линию, и вся плоскость уйдёт на эту прямую. К этому случаю курс вернётся через два урока.', 'Put î and ĵ on one line: the grid squashes into a line, and the whole plane goes onto it. The course returns to this case two lessons later.'),
};
