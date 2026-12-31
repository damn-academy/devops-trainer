// origami.x.eng-miura — the Miura panel. A sheet with Koryo Miura's crease
// pattern (rows of equal parallelograms, straight creases in one direction
// and zigzag creases in the other) folds and unfolds in one motion: every
// crease turns at once, and pulling two opposite corners opens the whole
// sheet. The geometry is exact: the vertex positions of the folded sheet
// follow Schenk and Guest, "Geometry of Miura-folded metamaterials", PNAS
// 110 (2013) 3276–3281, for parallelogram sides a, b, angle γ between them
// and the fold angle θ of the facets against the horizontal plane:
//   H = a·sinθ·sinγ, S = b·cosθ·tanγ / √(1 + cos²θ·tan²γ),
//   L = a·√(1 − sin²θ·sin²γ), V = b / √(1 + cos²θ·tan²γ).
// Vertex (i, j) is at (i·S, j·L + V·[i odd], H·[j odd]). Both the width and
// the length grow as the sheet opens, which is the negative in-plane
// Poisson ratio the same paper describes.
//
// Knobs: the parallelogram angle (90° turns the pattern into a plain grid
// that folds only in one direction, the map-fold case), the number of
// cells, and a free fold angle. Break: one crease segment folded the other
// way, so its two vertices break Maekawa's theorem and the sheet locks.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { faces2, geo, project, rad, type Cam, type Face3, type Seg3, type V3, cross, sub, dot, engRegister, bboxOfPaths } from './eng-kit';

export interface MiuraGeo { verts: V3[][]; m: number; n: number; S: number; L: number; V: number; H: number }

/** The folded Miura sheet: m × n parallelograms with sides a (along the straight creases) and b, angle γ, fold angle θ (0 = flat). */
export function miura(m: number, n: number, gammaDeg: number, thetaDeg: number, a = 1, b = 1): MiuraGeo {
  const g = rad(gammaDeg), th = rad(thetaDeg);
  const H = a * Math.sin(th) * Math.sin(g);
  const L = a * Math.sqrt(Math.max(0, 1 - Math.sin(th) ** 2 * Math.sin(g) ** 2));
  let S: number, V: number;
  if (gammaDeg >= 89.999) {
    // tanγ → ∞: the zigzag straightens out and the b-creases stop folding.
    S = b;
    V = 0;
  } else {
    const k = Math.sqrt(1 + Math.cos(th) ** 2 * Math.tan(g) ** 2);
    S = (b * Math.cos(th) * Math.tan(g)) / k;
    V = b / k;
  }
  const verts: V3[][] = [];
  for (let i = 0; i <= m; i++) {
    const col: V3[] = [];
    for (let j = 0; j <= n; j++) col.push([i * S, j * L + (i % 2 ? V : 0), j % 2 ? H : 0]);
    verts.push(col);
  }
  return { verts, m, n, S, L, V, H };
}

/** Width, length and height of the box the folded sheet fits in. */
export function miuraBox(g: MiuraGeo): { w: number; l: number; h: number } {
  return { w: g.m * g.S, l: g.n * g.L + g.V, h: g.H };
}

export type Assign = 'M' | 'V';
export interface Crease { id: string; i0: number; j0: number; i1: number; j1: number; as: Assign }

/** The crease assignment of the pattern, read from the sheet folded to 30° (seen from above). */
export function miuraCreases(m: number, n: number, gammaDeg: number): Crease[] {
  const gm = miura(m, n, gammaDeg, 30);
  const v = gm.verts;
  const up = (A: V3, B: V3, D: V3): V3 => { const c = cross(sub(B, A), sub(D, A)); return c[2] < 0 ? [-c[0], -c[1], -c[2]] : c; };
  const cen = (ps: V3[]): V3 => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length, ps.reduce((s, p) => s + p[2], 0) / ps.length];
  const face = (i: number, j: number): V3[] => [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]];
  const kind = (f1: V3[], f2: V3[], a: V3, b: V3): Assign => {
    const n1 = up(f1[0], f1[1], f1[3]);
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    return dot(sub(cen(f2), mid), n1) > 0 ? 'V' : 'M';
  };
  const out: Crease[] = [];
  // straight creases: between columns, along j
  for (let i = 1; i < m; i++) for (let j = 0; j < n; j++) out.push({ id: `a${i}-${j}`, i0: i, j0: j, i1: i, j1: j + 1, as: kind(face(i - 1, j), face(i, j), v[i][j], v[i][j + 1]) });
  // zigzag creases: between rows, along i
  for (let j = 1; j < n; j++) for (let i = 0; i < m; i++) out.push({ id: `b${j}-${i}`, i0: i, j0: j, i1: i + 1, j1: j, as: kind(face(i, j - 1), face(i, j), v[i][j], v[i + 1][j]) });
  return out;
}

/** Maekawa's count at every interior vertex: |M − V|. */
export function maekawaAt(m: number, n: number, cs: Crease[]): Map<string, number> {
  const at = new Map<string, { M: number; V: number }>();
  for (const c of cs) for (const [i, j] of [[c.i0, c.j0], [c.i1, c.j1]]) {
    if (i <= 0 || i >= m || j <= 0 || j >= n) continue;
    const k = `${i},${j}`;
    const e = at.get(k) ?? { M: 0, V: 0 };
    e[c.as]++;
    at.set(k, e);
  }
  return new Map([...at].map(([k, e]) => [k, Math.abs(e.M - e.V)]));
}

/** The crease segment the break folds the other way: an interior straight crease near the middle. */
export function flippedId(m: number, n: number): string {
  return `a${Math.floor(m / 2)}-${Math.floor(n / 2)}`;
}

export interface MState {
  theta: number;
  /** The angle the paper moves from in this frame (for the morph). */
  from: number;
  pull: boolean;
  locked: boolean;
  phase: 'flat' | 'fold' | 'packed' | 'pull' | 'open' | 'free' | 'lock';
}

const pct = (x: number) => Math.round(x * 100);

function footprint(m: number, n: number, gamma: number, theta: number): number {
  const b0 = miuraBox(miura(m, n, gamma, 0));
  const b1 = miuraBox(miura(m, n, gamma, theta));
  return (b1.w * b1.l) / (b0.w * b0.l);
}

export function runMiura(p: Params, broken: Set<string>): Frame<MState>[] {
  const m = Number(p.cells), n = Number(p.cells), gamma = Number(p.gamma);
  const grid = gamma >= 90;
  const st = (theta: number, from: number, phase: MState['phase'], extra: Partial<MState> = {}): MState => ({ theta, from, phase, pull: false, locked: false, ...extra });
  const frames: Frame<MState>[] = [];
  frames.push({
    id: 'flat', focus: 'sheet', state: st(0, 0, 'flat'),
    caption: grid
      ? bi('Перед нами лист, расчерченный на одинаковые прямоугольники, как обычная дорожная карта, которую складывают в гармошку и потом ещё раз поперёк. Красные штрихпунктирные линии на нём обозначают горы, а синие пунктирные обозначают долины.', 'This sheet is ruled into equal rectangles, the way an ordinary road map is folded. Red dash-dot lines are mountains, blue dashed lines are valleys.')
      : bi(`Перед нами лист, расчерченный на одинаковые параллелограммы с углом ${gamma}°: это узор Корё Миуры. Красные штрихпунктирные линии на нём обозначают горы, а синие пунктирные обозначают долины. Вдоль одного направления складки идут прямо, вдоль другого ломаются зигзагом.`, `This sheet is ruled into equal parallelograms with a ${gamma}° angle: this is Koryo Miura's pattern. Red dash-dot lines are mountains, blue dashed lines are valleys. In one direction the creases run straight, in the other they zigzag.`),
  });
  if (broken.has('flip')) {
    frames.push({
      id: 'lock', focus: 'bad', state: st(0, 0, 'lock', { locked: true }),
      caption: bi('Одну короткую складку в середине листа согнули не в ту сторону: была гора, стала долина. Теперь в двух её вершинах сходятся по две горы и две долины, а теорема Маэкавы требует, чтобы горы и долины в вершине различались ровно на две.', 'One short crease in the middle of the sheet was folded the wrong way: a mountain became a valley. Now two mountains and two valleys meet at each of its two vertices, while Maekawa’s theorem requires the mountains and valleys at a vertex to differ by exactly two.'),
      stop: { tool: '|M − V| = |2 − 2| = 0 ≠ 2', note: bi('Узор Миуры складывается одним движением только тогда, когда каждая вершина складывается плоско. Одна неверная складка блокирует весь лист: соседние вершины связаны жёсткими гранями и не могут двигаться порознь.', 'The Miura pattern folds in one motion only when every vertex folds flat. One wrong crease locks the whole sheet: the neighbouring vertices are linked by rigid facets and cannot move separately.') },
    });
    return frames;
  }
  if (grid) {
    frames.push({ id: 'fold1', focus: 'sheet', state: st(45, 0, 'fold'), caption: bi('Начинаем сжимать лист. Складываются только складки одного направления, и лист собирается в гармошку. Складки второго направления остаются плоскими: при прямом угле они не могут повернуться одновременно с первыми.', 'We start to compress the sheet. Only the creases of one direction fold, and the sheet gathers into an accordion. The creases of the other direction stay flat: with a right angle they cannot turn together with the first ones.') });
    frames.push({ id: 'packed', focus: 'width', state: st(85, 45, 'packed'), caption: bi(`Гармошка сложилась, но вместо компактной стопки получилась длинная полоса, и лист по-прежнему занимает ${pct(footprint(m, n, gamma, 85))} % прежней площади. Чтобы уменьшить его дальше, полосу придётся складывать второй раз поперёк, отдельным движением, как карту.`, `The accordion is folded, but it is a long strip: the sheet takes ${pct(footprint(m, n, gamma, 85))}% of its former area. To make it smaller, the strip has to be folded a second time across, in a separate motion, like a map.`) });
    frames.push({ id: 'open', focus: 'sheet', state: st(0, 85, 'open'), caption: bi('Раскрываем обратно. Чтобы раскрыть настоящую карту, сложенную в двух направлениях, нужны два движения в обратном порядке. Переключите угол параллелограмма, и посмотрите, как узор Миуры обходится одним.', 'We open it back. A real map folded in two directions takes two motions in reverse order to open. Switch the parallelogram angle and see how the Miura pattern does it in one.') });
  } else {
    frames.push({ id: 'fold1', focus: 'sheet', state: st(35, 0, 'fold'), caption: bi('Начинаем сжимать лист. Поворачиваются сразу все складки, и прямые, и зигзагообразные, причём каждый параллелограмм остаётся плоским: бумага нигде не гнётся, она только поворачивается по складкам.', 'We start to compress the sheet. All creases turn at once, straight and zigzag alike, and every parallelogram stays flat: the paper bends nowhere, it only turns about the creases.') });
    frames.push({ id: 'fold2', focus: 'width', state: st(65, 35, 'fold'), caption: bi(`Лист продолжает складываться и сжимается сразу в обоих направлениях: ширина и длина уменьшаются одновременно. Сейчас он занимает ${pct(footprint(m, n, gamma, 65))} % прежней площади.`, `The sheet keeps folding and shrinks in both directions at once: the width and the length decrease together. It now takes ${pct(footprint(m, n, gamma, 65))}% of its former area.`) });
    frames.push({ id: 'packed', focus: 'height', state: st(85, 65, 'packed'), caption: bi(`Лист почти сложен в плотную стопку: он занимает ${pct(footprint(m, n, gamma, 85))} % прежней площади, а толщину стопки задаёт только толщина самого материала. В таком виде панель отправляют на орбиту.`, `The sheet is almost folded into a tight stack: it takes ${pct(footprint(m, n, gamma, 85))}% of its former area, and only the thickness of the material sets the thickness of the stack. This is how a panel rides into orbit.`) });
    frames.push({ id: 'pull', focus: 'corner', state: st(40, 85, 'pull', { pull: true }), caption: bi('Тянем только за два противоположных угла. Раскрывается весь лист сразу: каждая складка связана с соседними через жёсткие грани, и у узора одна степень свободы, поэтому одно движение управляет всеми складками.', 'We pull only at two opposite corners. The whole sheet opens at once: every crease is linked to its neighbours through rigid facets, the pattern has one degree of freedom, and so one motion drives every crease.') });
    frames.push({ id: 'open', focus: 'length', state: st(0, 40, 'open', { pull: true }), caption: bi('Лист раскрылся полностью. Обратите внимание на ширину и длину: при раскрытии они растут вместе, а обычный материал, если тянуть его вдоль, сужается поперёк. В этом и состоит отрицательный коэффициент Пуассона, о котором пишут Шенк и Гест.', 'The sheet is fully open. Look at the width and the length: they grew together as it opened, while an ordinary material pulled lengthwise narrows across. This is the negative Poisson ratio that Schenk and Guest describe.') });
  }
  const free = Number(p.fold);
  if (free > 0) frames.push({ id: 'free', focus: 'sheet', state: st(free, 0, 'free'), caption: bi(`Лист сложен на угол ${free}°: он занимает ${pct(footprint(m, n, gamma, free))} % прежней площади. Двигайте ручку и следите за шириной, длиной и высотой.`, `The sheet is folded to ${free}°: it takes ${pct(footprint(m, n, gamma, free))}% of its former area. Move the knob and watch the width, the length and the height.`) });
  return frames;
}

const knobs: Knob[] = [
  { id: 'gamma', label: bi('Угол параллелограмма', 'Parallelogram angle'), kind: 'choice', default: '70', group: bi('Узор', 'Pattern'), options: [
    { id: '60', label: bi('60°', '60°') }, { id: '70', label: bi('70°', '70°') }, { id: '84', label: bi('84°, как в Википедии', '84°, as on Wikipedia') }, { id: '90', label: bi('90°, сетка карты', '90°, a map grid') },
  ] },
  { id: 'cells', label: bi('Клеток по стороне', 'Cells per side'), kind: 'choice', default: '6', group: bi('Узор', 'Pattern'), options: [{ id: '4', label: bi('4', '4') }, { id: '6', label: bi('6', '6') }] },
  { id: 'fold', label: bi('Сложить на угол', 'Fold to an angle'), kind: 'range', default: 0, min: 0, max: 85, step: 5, unit: bi('°', '°'), group: bi('Свободно', 'Free') },
];

const asks: Ask[] = [{
  id: 'pull',
  prompt: bi('Сложенную панель тянут только за два противоположных угла. Что сделает остальной лист?', 'The folded panel is pulled only at two opposite corners. What will the rest of the sheet do?'),
  options: [
    { id: 'all', text: bi('раскроется весь сразу', 'it will all open at once') },
    { id: 'corners', text: bi('раскроются только клетки у углов', 'only the cells near the corners will open') },
    { id: 'tear', text: bi('лист порвётся по складкам', 'the sheet will tear along the creases') },
  ],
  trigger: (c, p) => c.kind === 'frame' && c.id === 'pull' && Number(p.gamma) < 90,
  resolve: () => 'all',
  why: bi('Грани узора Миуры жёсткие и связаны складками так, что у всего листа одна степень свободы. Повернуть одну складку, не повернув остальные, нельзя, поэтому движение у углов передаётся всему листу.', 'The facets of the Miura pattern are rigid and linked by creases so that the whole sheet has one degree of freedom. One crease cannot turn without the others, so the motion at the corners reaches the whole sheet.'),
}];

const cards: Scene<MState>['cards'] = {
  sheet: { title: bi('Лист с узором Миуры', 'The Miura sheet'), what: bi('Лист разбит складками на одинаковые параллелограммы. При складывании каждый параллелограмм остаётся плоским, а поворачиваются только складки, поэтому узор годится для жёстких панелей.', 'The sheet is divided by creases into equal parallelograms. As it folds, every parallelogram stays flat and only the creases turn, so the pattern suits rigid panels.'), whoLabel: bi('Кто придумал', 'Who devised it'), who: bi('Японский астрофизик Корё Миура; узор носит его имя.', 'The Japanese astrophysicist Koryo Miura; the pattern bears his name.') },
  mtn: { title: bi('Гора', 'Mountain'), what: bi('Складка, которая смотрит ребром вверх. На схеме её рисуют штрихпунктиром.', 'A crease whose edge points up. Diagrams draw it dash-dot.'), whoLabel: bi('Где в узоре', 'Where in the pattern'), who: bi('Вдоль зигзага все звенья одной складки одинаковы, а вдоль прямой линии горы и долины чередуются.', 'Along a zigzag all segments of one crease are the same, while along a straight line mountains and valleys alternate.') },
  val: { title: bi('Долина', 'Valley'), what: bi('Складка, которая смотрит ребром вниз. На схеме её рисуют пунктиром.', 'A crease whose edge points down. Diagrams draw it dashed.'), whoLabel: bi('Где в узоре', 'Where in the pattern'), who: bi('В каждой вершине сходятся три складки одного вида и одна другого, как требует теорема Маэкавы.', 'At every vertex three creases of one kind meet one of the other, as Maekawa’s theorem requires.') },
  corner: { title: bi('Угол, за который тянут', 'The corner being pulled'), what: bi('Чтобы раскрыть панель, достаточно развести два противоположных угла. Остальные складки повернутся сами.', 'To open the panel it is enough to pull two opposite corners apart. The other creases turn by themselves.'), whoLabel: bi('Почему это важно', 'Why it matters'), who: bi('На спутнике меньше движений означает меньше моторов: так пишет статья о складке Миуры в Википедии.', 'On a satellite fewer motions mean fewer motors, as the Wikipedia article on the Miura fold puts it.') },
  width: { title: bi('Ширина', 'Width'), what: bi('Размер сложенного листа поперёк зигзагов в процентах от раскрытого листа.', 'The size of the folded sheet across the zigzags as a percentage of the open sheet.'), whoLabel: bi('Как меняется', 'How it changes'), who: bi('Уменьшается при складывании вместе с длиной.', 'It shrinks as the sheet folds, together with the length.') },
  length: { title: bi('Длина', 'Length'), what: bi('Размер сложенного листа вдоль зигзагов в процентах от раскрытого листа.', 'The size of the folded sheet along the zigzags as a percentage of the open sheet.'), whoLabel: bi('Как меняется', 'How it changes'), who: bi('Когда лист раскрывают, длина растёт вместе с шириной, и это свойство называют отрицательным коэффициентом Пуассона.', 'It grows together with the width as the sheet opens: this is the negative Poisson ratio.') },
  height: { title: bi('Высота', 'Height'), what: bi('Насколько гребни поднимаются над впадинами, в процентах от стороны клетки. В полностью сложенном виде высота равна стороне клетки, умноженной на синус угла параллелограмма.', 'How far the ridges rise above the troughs, as a percentage of a cell side. Fully folded, the height equals a cell side times the sine of the parallelogram angle.'), whoLabel: bi('Откуда формула', 'Where the formula comes from'), who: bi('Шенк и Гест, PNAS, 2013.', 'Schenk and Guest, PNAS, 2013.') },
  area: { title: bi('Занятая площадь', 'Area taken'), what: bi('Площадь прямоугольника, в который помещается сложенный лист, в процентах от площади раскрытого листа.', 'The area of the rectangle the folded sheet fits in, as a percentage of the open sheet.'), whoLabel: bi('Зачем считать', 'Why count it'), who: bi('Под обтекателем ракеты место ограничено, и инженеру важно, сколько его займёт панель.', 'Space under a rocket fairing is limited, and the engineer needs to know how much of it the panel takes.') },
  bad: { title: bi('Неверная складка', 'The wrong crease'), what: bi('Короткую складку согнули не в ту сторону. В обеих её вершинах теперь две горы и две долины.', 'A short crease was folded the wrong way. Each of its two vertices now has two mountains and two valleys.'), whoLabel: bi('Какое правило нарушено', 'Which rule is broken'), who: bi('Теорема Маэкавы из модуля 12: в плоско складываемой вершине число гор и долин различается на два.', 'Maekawa’s theorem from module 12: at a flat-foldable vertex the numbers of mountains and valleys differ by two.') },
};

function camFor(narrow: boolean): Cam {
  return narrow ? { yaw: 32, pitch: 38, scale: 36, cx: 180, cy: 215 } : { yaw: 32, pitch: 38, scale: 52, cx: 290, cy: 245 };
}

/** The sheet as faces and crease lines, centred on the origin. */
export function miuraDraw(key: string, m: number, n: number, gamma: number, theta: number, cam: Cam, opts: { flipped?: string; creases?: boolean; card?: string } = {}): Obj {
  const g = miura(m, n, gamma, theta);
  const box = miuraBox(g);
  const c0: V3 = [box.w / 2, box.l / 2, box.h / 2];
  const v = g.verts.map((col) => col.map((p) => sub(p, c0)));
  const byEnd = new Map<string, Seg3>();
  if (opts.creases !== false) {
    for (const c of miuraCreases(m, n, gamma)) {
      const bad = c.id === opts.flipped;
      const as = bad ? (c.as === 'M' ? 'V' : 'M') : c.as;
      const sg: Seg3 = { id: c.id, a: v[c.i0][c.j0], b: v[c.i1][c.j1], cls: bad ? 'eng-bad' : as === 'M' ? 'eng-mtn' : 'eng-val' };
      byEnd.set(`${c.i0},${c.j0},${c.i1},${c.j1}`, sg);
    }
  }
  const edge = (i0: number, j0: number, i1: number, j1: number) => byEnd.get(`${i0},${j0},${i1},${j1}`);
  const fs: Face3[] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const edges = [edge(i, j, i + 1, j), edge(i + 1, j, i + 1, j + 1), edge(i, j + 1, i + 1, j + 1), edge(i, j, i, j + 1)].filter((e): e is Seg3 => !!e);
    fs.push({ id: `f${i}-${j}`, pts: [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]], edges });
  }
  return geo(key, faces2(fs, cam), [], { card: opts.card ?? 'sheet' });
}

export const miuraScene: Scene<MState> = {
  id: 'origami.x.eng-miura',
  title: bi('Миура-панель: одно движение на весь лист', 'The Miura panel: one motion for the whole sheet'),
  summary: bi('Лист с узором Миуры складывается и раскрывается одним движением, а при угле 90° превращается в карту, которую складывают в два приёма.', 'A sheet with the Miura pattern folds and opens in one motion, and at 90° it turns into a map that takes two motions.'),
  knobs,
  breaks: [{ id: 'flip', label: bi('Одна складка согнута не в ту сторону', 'One crease folded the wrong way') }],
  breakTitle: bi('Сломать', 'Break it'),
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 560 } : { w: 760, h: 460 }),
  run: runMiura,
  jump: (c, frames) => (c.kind === 'param' && c.id === 'fold' && Number(c.value) > 0 ? frames.length - 1 : undefined),
  objects(f, v) {
    const m = Number(v.p.cells), n = Number(v.p.cells), gamma = Number(v.p.gamma);
    const cam = camFor(v.narrow);
    const st = f.state;
    const flipped = st.locked ? flippedId(m, n) : undefined;
    const g = miura(m, n, gamma, st.theta);
    const box = miuraBox(g);
    // The outline of the open sheet on the floor, so the learner sees how much room the folded one saves.
    const g0 = miura(m, n, gamma, 0);
    const b0 = miuraBox(g0);
    const z0 = -box.h / 2;
    const corners: V3[] = [[0, 0, 0], [b0.w, g0.V, 0], [b0.w, b0.l, 0], [0, b0.l - g0.V, 0]].map((q) => [q[0] - b0.w / 2, q[1] - b0.l / 2, z0] as V3);
    const out: Obj[] = [
      { key: 'floor', kind: 'eng-geo', card: 'area', props: (() => { const d = corners.map((q, i) => { const pr = project(q, cam); return `${i ? 'L' : 'M'}${pr.x.toFixed(1)} ${pr.y.toFixed(1)}`; }).join('') + 'Z'; const bb = bboxOfPaths([d]); return { paths: [{ id: 'floor-o', d, cls: 'eng-outline' }], box: { x: bb.x - 2, y: bb.y - 2, w: bb.w + 4, h: bb.h + 4 } }; })() },
      miuraDraw('sheet', m, n, gamma, st.theta, cam, { flipped }),
    ];
    // Crease labels on the sheet itself: one mountain and one valley, at the first zigzag.
    const cs = miuraCreases(m, n, gamma);
    const c0: V3 = [box.w / 2, box.l / 2, box.h / 2];
    const at = (i: number, j: number) => project(sub(g.verts[i][j], c0), cam);
    // Crease labels: a chip in the margin with a leader to the nearest crease of its kind.
    const mids = cs.map((c) => { const p0 = at(c.i0, c.j0), p1 = at(c.i1, c.j1); return { c, x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }; });
    (['M', 'V'] as Assign[]).forEach((as, k) => {
      const chip = v.narrow ? { x: 12 + k * 120, y: 12 } : { x: 16, y: 24 + k * 44 };
      const anchor: [number, number] = [chip.x + 34, chip.y + 24];
      const best = mids.filter((q) => q.c.as === as && q.c.id !== flipped).sort((q1, q2) => Math.hypot(q1.x - anchor[0], q1.y - anchor[1]) - Math.hypot(q2.x - anchor[0], q2.y - anchor[1]))[0];
      out.push({ key: `lead-${as}`, kind: 'line', props: { pa: v.narrow ? anchor : [chip.x + 68, chip.y + 12], pb: [best.x, best.y] }, state: 'muted' });
      out.push({ key: `lab-${as}`, kind: 'chip', x: chip.x, y: chip.y, w: 68, h: 24, label: as === 'M' ? t(bi('гора', 'mountain')) : t(bi('долина', 'valley')), card: as === 'M' ? 'mtn' : 'val', props: { fam: as === 'M' ? 'neutral' : 'cp' } });
    });
    if (st.pull) {
      const a = at(0, 0), b = at(m, n);
      out.push({ key: 'grip-a', kind: 'chip', x: Math.max(2, a.x - 60), y: Math.min((v.narrow ? 380 : 430) - 26, a.y + 6), w: 56, h: 24, label: '←', card: 'corner', props: { fam: 'flow' } });
      out.push({ key: 'grip-b', kind: 'chip', x: Math.min((v.narrow ? 360 : 540) - 58, b.x + 4), y: Math.max(2, b.y - 30), w: 56, h: 24, label: '→', card: 'corner', props: { fam: 'flow' } });
    }
    if (flipped) {
      const c = cs.find((x) => x.id === flipped)!;
      const a = at(c.i0, c.j0), b = at(c.i1, c.j1);
      out.push({ key: 'bad', kind: 'chip', x: Math.max(4, (a.x + b.x) / 2 - 80), y: Math.max(4, Math.min(a.y, b.y) - 44), w: 160, h: 26, label: t(bi('2 горы и 2 долины', '2 mountains, 2 valleys')), card: 'bad', state: 'err', props: { fam: 'neutral' } });
    }
    const x0 = v.narrow ? 16 : 560, y0 = v.narrow ? 400 : 60, dx = v.narrow ? 112 : 0, dy = v.narrow ? 0 : 76;
    const area = Math.round(((box.w * box.l) / (miuraBox(miura(m, n, gamma, 0)).w * miuraBox(miura(m, n, gamma, 0)).l)) * 100);
    const open = miuraBox(miura(m, n, gamma, 0));
    const items: [string, string, number, string][] = [
      ['width', t(bi('ширина', 'width')), Math.round((box.w / open.w) * 100), ' %'],
      ['length', t(bi('длина', 'length')), Math.round((box.l / open.l) * 100), ' %'],
      ['height', t(bi('высота', 'height')), Math.round(box.h * 100), ' %'],
    ];
    items.forEach(([key, label, nval, suf], i) => out.push({ key: `c-${key}`, kind: 'counter', x: x0 + dx * i, y: y0 + dy * i, w: 104, h: 40, label, card: key, props: { n: nval, suffix: suf } }));
    out.push({ key: 'c-area', kind: 'counter', x: v.narrow ? 16 : 560, y: v.narrow ? 470 : 60 + 76 * 3, w: 180, h: 40, label: t(bi('доля прежней площади', 'share of the former area')), card: 'area', props: { n: area, suffix: ' %' } });
    return out;
  },
  done: bi('Просмотр завершён. Переключите угол параллелограмма на 90° и сравните: сетка карты складывается только в одном направлении.', 'Walkthrough complete. Switch the parallelogram angle to 90° and compare: a map grid folds in one direction only.'),
};

export const miuraExplainer = engRegister(miuraScene, ['origami.miura-ori', 'origami.deployable-structure']);
