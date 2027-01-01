// csmath.m14.big-picture — «Большая картина» of the four subspaces after
// Strang (lesson 14.5). Two planes side by side: the inputs x on the left and
// the outputs Ax on the right. For a matrix of rank 1 the left plane shows
// the row space and the null space as two perpendicular lines, the right one
// the column space and the left null space. The learner drags x; the model
// splits it into its row-space part and its null-space part, sends the null
// part to zero and the row part to Ax. The plan suggests a 2 × 3 or 3 × 2
// matrix; the model uses 2 × 2 matrices so that both spaces are true planes
// with true right angles (build/log-w2-b.md). The break splits x along a
// wrong direction, and the row part no longer lands on Ax.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { Obj } from '../../../engine/scene';
import { apply, mat, near, rank, same, vec, type M2, type V2 } from './logic';
import '../m00/plane-legend.css';

export const MATRICES: Record<string, { m: M2; ru: string; en: string }> = {
  diag: { m: [1, 1, -1, -1], ru: 'A = [1 1; −1 −1], ранг 1', en: 'A = [1 1; −1 −1], rank 1' },
  tilt: { m: [1, 0.5, 0, 0], ru: 'A = [1 0,5; 0 0], ранг 1', en: 'A = [1 0.5; 0 0], rank 1' },
  full: { m: [1, 0.5, -0.5, 1], ru: 'A = [1 0,5; −0,5 1], ранг 2', en: 'A = [1 0.5; −0.5 1], rank 2' },
};
/** The centres of the two planes in the drawing. */
export const LEFT: V2 = [-5, 0];
export const RIGHT: V2 = [5, 0];
const W = 10, H = 4.5;

const add = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
const sc = (k: number, a: V2): V2 => [k * a[0], k * a[1]];
const unit = (a: V2): V2 => { const l = Math.hypot(a[0], a[1]); return l ? [a[0] / l, a[1] / l] : [0, 0]; };
const dot = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];

export interface BigState {
  key: string;
  m: M2;
  rank: number;
  x: V2;
  /** Directions of the row space and the column space (rank 1). */
  row: V2;
  col: V2;
  xr: V2;
  xn: V2;
  ax: V2;
  /** What the matrix does to the part called «row part» (equals Ax unless broken). */
  axr: V2;
  axn: V2;
  broken: boolean;
}

export function bigRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<BigState>[] {
  const key = MATRICES[String(p.matrix)] ? String(p.matrix) : 'diag';
  const m = MATRICES[key].m;
  const r = rank([[m[0], m[1]], [m[2], m[3]]]);
  const x: V2 = [Number(p.xx) - LEFT[0], Number(p.xy) - LEFT[1]];
  const firstRow: V2 = near(m[0], 0) && near(m[1], 0) ? [m[2], m[3]] : [m[0], m[1]];
  const firstCol: V2 = near(m[0], 0) && near(m[2], 0) ? [m[1], m[3]] : [m[0], m[2]];
  const row = unit(firstRow), col = unit(firstCol);
  const bad = broken.has('oblique');
  let xr: V2, xn: V2;
  if (r === 2) { xr = x; xn = [0, 0]; }
  else if (!bad) { xr = sc(dot(x, row), row); xn = [x[0] - xr[0], x[1] - xr[1]]; }
  else {
    // Split along the row direction and a wrong second direction (the row turned by 45°, not by 90°).
    const w: V2 = unit([row[0] - row[1], row[1] + row[0]]);
    const d = row[0] * w[1] - row[1] * w[0];
    const alpha = (x[0] * w[1] - x[1] * w[0]) / d, beta = (row[0] * x[1] - row[1] * x[0]) / d;
    xr = sc(alpha, row); xn = sc(beta, w);
  }
  return [{ id: 'now', caption: r === 2
    ? bi('У матрицы ранга 2 ядро состоит из одного нуля, и весь вход x целиком переходит в выход Ax. Тяните x и смотрите, как Ax обходит всю правую плоскость.', 'A matrix of rank 2 has only zero in its null space, and the whole input x goes into the output Ax. Drag x and watch Ax cover the whole right plane.')
    : bi('Вход x разложен на бирюзовую часть из пространства строк и серую часть из ядра; в выход Ax переходит только бирюзовая. Тяните x вдоль серой пунктирной прямой и смотрите, что Ax стоит на месте.', 'The input x is split into a teal row-space part and a grey null-space part; only the teal part reaches the output Ax. Drag x along the grey dashed line and see that Ax stays put.'), state: { key, m, rank: r, x, row, col, xr, xn, ax: apply(m, x), axr: apply(m, xr), axn: apply(m, xn), broken: bad } }];
}

/** A point of the drawing in pixels, for the labels around the lines. */
function px(q: V2, w: number, h: number): [number, number] {
  return [((q[0] + W) / (2 * W)) * w, ((H - q[1]) / (2 * H)) * h];
}

export const bigPictureModel: PlaneModel<BigState> = {
  id: 'csmath.m14.big-picture',
  block: 'csmath',
  title: bi('Большая картина: четыре подпространства', 'The big picture: four subspaces'),
  summary: bi(
    'Слева — плоскость входов x, справа — плоскость выходов Ax. Тяните точку x на левой плоскости. Модель раскладывает x на две части под прямым углом: часть из пространства строк (бирюзовая стрелка вдоль сплошной прямой) и часть из ядра (серая стрелка, параллельная пунктирной прямой). Матрица переводит часть из ядра в ноль, поэтому Ax совпадает с образом одной части из пространства строк. Справа все выходы лежат на прямой пространства столбцов, а перпендикулярная ей прямая — левое ядро, туда Ax не попадает никогда. Щелчок по подписи прямой открывает карточку.',
    'On the left is the plane of inputs x, on the right the plane of outputs Ax. Drag the point x on the left plane. The model splits x into two parts at a right angle: the part in the row space (the teal arrow along the solid line) and the part in the null space (the grey arrow parallel to the dashed line). The matrix sends the null-space part to zero, so Ax equals the image of the row-space part alone. On the right all outputs lie on the line of the column space, and the line perpendicular to it is the left null space, which Ax never reaches. A click on the label of a line opens its card.',
  ),
  concepts: ['csmath.four-subspaces', 'csmath.null-space', 'csmath.column-space'],
  knobs: [
    { id: 'matrix', label: bi('Матрица', 'Matrix'), kind: 'choice', default: 'diag', options: Object.entries(MATRICES).map(([id, s]) => ({ id, label: bi(s.ru, s.en) })) },
    { id: 'xx', label: bi('Вход x: первая координата', 'Input x: first coordinate'), kind: 'range', default: -3, min: -7, max: -3, step: 1, group: bi('Вход x', 'Input x'), format: (v) => String(v - LEFT[0]) },
    { id: 'xy', label: bi('Вход x: вторая координата', 'Input x: second coordinate'), kind: 'range', default: 1, min: -2, max: 2, step: 1, group: bi('Вход x', 'Input x') },
  ],
  breaks: [{ id: 'oblique', label: bi('Раскладывать x не по ядру, а по прямой под углом 45°', 'Split x not along the null space but along a line at 45°') }],
  breakTitle: bi('Сломать разложение', 'Break the split'),
  cards: {
    x: { title: bi('Вход x', 'The input x'), what: bi('Вектор, который умножают на матрицу. Сплошная стрелка — его часть из пространства строк, пунктирная — часть из ядра; вместе они дают x.', 'The vector multiplied by the matrix. The solid arrow is its row-space part, the dashed one its null-space part; together they give x.'), who: bi('Тяните точку по левой плоскости.', 'Drag the point over the left plane.'), whoLabel: bi('Как изменить', 'How to change it') },
    row: { title: bi('Пространство строк', 'The row space'), what: bi('Оболочка строк матрицы. Матрица переводит его в пространство столбцов без потерь: разные точки этой прямой дают разные выходы.', 'The span of the rows of the matrix. The matrix takes it onto the column space without loss: different points of this line give different outputs.'), who: bi('Его размерность равна рангу.', 'Its dimension equals the rank.'), whoLabel: bi('Размерность', 'Dimension') },
    null: { title: bi('Ядро', 'The null space'), what: bi('Все x с Ax = 0. Оно перпендикулярно пространству строк, потому что Ax = 0 значит: x перпендикулярен каждой строке.', 'All x with Ax = 0. It is perpendicular to the row space, because Ax = 0 means that x is perpendicular to every row.'), who: bi('Число столбцов минус ранг.', 'The number of columns minus the rank.'), whoLabel: bi('Размерность', 'Dimension') },
    col: { title: bi('Пространство столбцов', 'The column space'), what: bi('Оболочка столбцов: все возможные выходы Ax. Система Ax = b разрешима, только когда b лежит здесь.', 'The span of the columns: all possible outputs Ax. The system Ax = b is solvable only when b lies here.'), who: bi('Его размерность равна рангу.', 'Its dimension equals the rank.'), whoLabel: bi('Размерность', 'Dimension') },
    left: { title: bi('Левое ядро', 'The left null space'), what: bi('Векторы y с yᵀA = 0; они перпендикулярны всем столбцам, поэтому ни один выход Ax туда не попадает, кроме нуля.', 'The vectors y with yᵀA = 0; they are perpendicular to all columns, so no output Ax lands there except zero.'), who: bi('Число строк минус ранг.', 'The number of rows minus the rank.'), whoLabel: bi('Размерность', 'Dimension') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('вход x и выход Ax', 'the input x and the output Ax') },
    { cls: 'pl-fam-model', text: bi('пространство строк и пространство столбцов, часть x из пространства строк', 'the row space and the column space, the row-space part of x') },
    { cls: 'pl-fam-muted', text: bi('ядро и левое ядро (пунктир), часть x из ядра', 'the null space and the left null space (dashed), the null-space part of x') },
    { cls: 'pl-fam-error', text: bi('образ части из ядра: ноль, а при сломанном разложении — нет', 'the image of the null-space part: zero, and not zero when the split is broken') },
  ],
  asks: [
    {
      id: 'where-ax',
      prompt: bi('Вы уже переставляли x и видели, куда попадает Ax. Матрица ранга 1 сплющивает плоскость. Куда бы вы ни поставили x теперь, где окажется Ax на правой плоскости?', 'You have already moved x and seen where Ax lands. A matrix of rank 1 squashes the plane. Wherever you put x now, where will Ax be on the right plane?'),
      options: [
        { id: 'line', text: bi('Всегда на прямой пространства столбцов', 'Always on the line of the column space') },
        { id: 'anywhere', text: bi('Где угодно: у разных x разные выходы', 'Anywhere: different x give different outputs') },
        { id: 'zero', text: bi('Всегда в нуле, раз матрица сплющивает', 'Always at zero, since the matrix squashes') },
      ],
      trigger: (c, p) => c.kind === 'param' && (c.id === 'xx' || c.id === 'xy') && String(p.matrix) !== 'full' && !(Number(p.xx) === -3 && Number(p.xy) === 1),
      resolve: (f) => (f[f.length - 1].state.rank === 1 ? 'line' : 'anywhere'),
      why: bi('Ax — комбинация столбцов, а при ранге 1 оба столбца лежат на одной прямой, поэтому любая их комбинация тоже на ней. В ноль попадают не все x, а только точки ядра; остальные разбегаются по прямой пространства столбцов.', 'Ax is a combination of the columns, and with rank 1 both columns lie on one line, so every combination of them does too. Not every x goes to zero, only the points of the null space; the rest spread along the line of the column space.'),
    },
  ],
  tasks: [
    { id: 'kernel', label: bi('Поставьте ненулевой x так, чтобы Ax = 0.', 'Place a nonzero x so that Ax = 0.'), check: { when: 'plane.values.innull = true' }, hint: bi('Поставьте x на пунктирную прямую ядра.', 'Put x on the dashed line of the null space.') },
    { id: 'rowonly', label: bi('Поставьте x так, чтобы его часть из ядра исчезла.', 'Place x so that its null-space part vanishes.'), check: { when: 'plane.values.inrow = true' }, hint: bi('Тогда x лежит в пространстве строк, на сплошной прямой.', 'Then x lies in the row space, on the solid line.') },
  ],
  firstTouch: 'knob-xx',
  firstTouchLabel: bi('Сдвиньте x', 'Move x'),
  run: (p, broken) => bigRun(p, broken),
  size: (n) => (n ? { w: 360, h: 200 } : { w: 720, h: 330 }),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const L = (q: V2) => add(LEFT, q), Rt = (q: V2) => add(RIGHT, q);
    const items: PlaneItem[] = [
      { t: 'segment', a: [0, -H], b: [0, H], fam: 'muted' },
    ];
    if (s.rank === 1) {
      const n: V2 = [-s.row[1], s.row[0]], ln: V2 = [-s.col[1], s.col[0]];
      items.push({ t: 'segment', a: L(sc(-4, s.row)), b: L(sc(4, s.row)), fam: 'model' });
      items.push({ t: 'segment', a: L(sc(-4, n)), b: L(sc(4, n)), fam: 'muted', dash: true });
      items.push({ t: 'segment', a: Rt(sc(-4, s.col)), b: Rt(sc(4, s.col)), fam: 'model' });
      items.push({ t: 'segment', a: Rt(sc(-4, ln)), b: Rt(sc(4, ln)), fam: 'muted', dash: true });
      items.push({ t: 'vector', from: L([0, 0]), to: L(s.xr), fam: 'model' });
      items.push({ t: 'vector', from: L(s.xr), to: L(s.x), fam: s.broken ? 'error' : 'muted' });
      items.push({ t: 'point', at: Rt(s.axn), fam: 'error', label: s.broken ? 'A·xₙ ≠ 0' : 'A·xₙ = 0' });
      items.push({ t: 'segment', a: L(s.xr), b: Rt(s.axr), fam: s.broken ? 'error' : 'muted', dash: true });
    }
    items.push({ t: 'vector', from: L([0, 0]), to: L(s.x), fam: 'accent' });
    items.push({ t: 'vector', from: Rt([0, 0]), to: Rt(s.ax), fam: 'accent', label: narrow ? 'Ax' : t(bi(`Ax ${vec(s.ax)}`, `Ax ${vec(s.ax, 'en')}`)) });
    items.push({ t: 'label', at: [-9.6, 4.1], text: 'x ∈ ℝ²', fam: 'accent' });
    items.push({ t: 'label', at: [0.4, 4.1], text: t(bi(`Ax ∈ ℝ², A = ${mat(s.m)}`, `Ax ∈ ℝ², A = ${mat(s.m, 'en')}`)), fam: 'accent' });
    return { props: { x: [-W, W], y: [-H, H], grid: 1, numbers: false, axes: false, items } };
  },
  points: (f) => [{ key: 'x', label: 'x', at: add(LEFT, f.state.x), kx: 'xx', ky: 'xy', card: 'x', within: { x: [-7, -3], y: [-2, 2] } }],
  extra: (f, v) => {
    const s = f.state;
    const w = v.narrow ? 360 : 720, h = v.narrow ? 200 : 330;
    // On a phone each half is 180 px wide, so the labels are shorter and narrower.
    const lw = v.narrow ? 84 : 120;
    const lab = (key: string, q: V2, text: Bi, card: string): Obj => {
      const [x, y] = px(q, w, h);
      return { key, kind: 'text', x: Math.max(2, Math.min(w - lw, x - lw / 2)), y: Math.max(2, Math.min(h - 16, y)), w: lw, h: 14, label: t(text), props: { size: 'small' }, card };
    };
    const short = (long: Bi, brief: Bi) => (v.narrow ? brief : long);
    if (s.rank === 2) {
      return [
        lab('l-row', [-9.6, -3.8], short(bi('строки: вся плоскость, ядро — только 0', 'rows: the whole plane, null space: only 0'), bi('ядро — только 0', 'null space: only 0')), 'row'),
        lab('l-col', [0.4, -3.8], short(bi('столбцы: вся плоскость, левое ядро — только 0', 'columns: the whole plane, left null space: only 0'), bi('левое ядро — только 0', 'left null: only 0')), 'col'),
      ];
    }
    const n: V2 = [-s.row[1], s.row[0]], ln: V2 = [-s.col[1], s.col[0]];
    // A label goes to the end of its line away from the arrow lying on it, and the dashed line's label to the other half of the height.
    const kr = dot(s.xr, s.row) > 0 ? -3.6 : 3.6, kc = dot(s.ax, s.col) > 0 ? -3.6 : 3.6;
    const kn = Math.sign(kr * s.row[1]) === Math.sign(3.6 * n[1]) ? -3.6 : 3.6;
    const kl = Math.sign(kc * s.col[1]) === Math.sign(3.6 * ln[1]) ? -3.6 : 3.6;
    return [
      lab('l-row', add(LEFT, sc(kr, s.row)), short(bi('пространство строк', 'row space'), bi('строки', 'rows')), 'row'),
      lab('l-null', add(LEFT, sc(kn, n)), bi('ядро', 'null space'), 'null'),
      lab('l-col', add(RIGHT, sc(kc, s.col)), short(bi('пространство столбцов', 'column space'), bi('столбцы', 'columns')), 'col'),
      lab('l-left', add(RIGHT, sc(kl, ln)), bi('левое ядро', 'left null space'), 'left'),
    ];
  },
  values: (f) => {
    const s = f.state;
    const nz = !same(s.x, [0, 0]);
    return { rank: s.rank, innull: nz && same(s.ax, [0, 0]), inrow: nz && same(s.xn, [0, 0]) && s.rank === 1, axx: s.ax[0], axy: s.ax[1] };
  },
  describe: (f) => {
    const s = f.state;
    if (s.rank === 2) return bi(`Матрица ${mat(s.m)} ранга 2: ядро состоит из одного нуля, и x = ${vec(s.x)} переходит в Ax = ${vec(s.ax)}.`, `The matrix ${mat(s.m, 'en')} has rank 2: the null space is only zero, and x = ${vec(s.x, 'en')} goes to Ax = ${vec(s.ax, 'en')}.`);
    const br = s.broken ? bi(` Разложение сломано: вторая часть не лежит в ядре, её образ ${vec(s.axn)} не ноль, и образ первой части ${vec(s.axr)} не совпадает с Ax.`, ` The split is broken: the second part is not in the null space, its image ${vec(s.axn, 'en')} is not zero, and the image of the first part ${vec(s.axr, 'en')} differs from Ax.`) : bi('', '');
    return bi(
      `Матрица ${mat(s.m)} ранга 1. x = ${vec(s.x)} = ${vec(s.xr)} из пространства строк + ${vec(s.xn)} из ядра. Ax = ${vec(s.ax)} лежит на прямой пространства столбцов.${br.ru}`,
      `The matrix ${mat(s.m, 'en')} has rank 1. x = ${vec(s.x, 'en')} = ${vec(s.xr, 'en')} in the row space + ${vec(s.xn, 'en')} in the null space. Ax = ${vec(s.ax, 'en')} lies on the line of the column space.${br.en}`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.broken ? bi('Теперь x раскладывается по прямой под углом 45° к пространству строк, а не по ядру. Вторая часть больше не уходит в ноль, и пунктир от первой части промахивается мимо Ax.', 'Now x is split along a line at 45° to the row space instead of the null space. The second part no longer goes to zero, and the dashed line from the first part misses Ax.') : bi('Разложение снова идёт по ядру под прямым углом.', 'The split goes along the null space at a right angle again.');
    if (c.kind !== 'param') return null;
    if (c.id === 'matrix') return b.rank === 2 ? bi('У этой матрицы ранг 2: ядро — только ноль, и выходы заполняют всю правую плоскость.', 'This matrix has rank 2: the null space is only zero, and the outputs fill the whole right plane.') : bi('Матрица ранга 1: слева пространство строк и ядро, справа пространство столбцов и левое ядро.', 'A matrix of rank 1: on the left the row space and the null space, on the right the column space and the left null space.');
    if (b.rank === 1 && same(b.ax, [0, 0]) && !same(b.x, [0, 0])) return bi('x лежит в ядре: вся его длина пришлась на пунктирную часть, и Ax = 0.', 'x lies in the null space: all of it went into the dashed part, and Ax = 0.');
    return bi(`x = ${vec(b.x)}: часть из пространства строк ${vec(b.xr)}, часть из ядра ${vec(b.xn)}. Матрица отправила вторую в ноль, а первую в Ax = ${vec(b.ax)}.`, `x = ${vec(b.x, 'en')}: row-space part ${vec(b.xr, 'en')}, null-space part ${vec(b.xn, 'en')}. The matrix sent the second to zero and the first to Ax = ${vec(b.ax, 'en')}.`);
  },
  done: bi('Двигайте x вдоль пунктира: Ax стоит на месте, потому что меняется только часть из ядра. Двигайте вдоль сплошной прямой: Ax бежит по пространству столбцов.', 'Move x along the dashed line: Ax stays put, because only the null-space part changes. Move it along the solid line: Ax runs along the column space.'),
};
