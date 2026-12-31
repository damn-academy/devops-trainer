// Two living models of module 13, drawn with the scene kit of the deep course.
//
// origami.haga-live — Haga's first theorem on a square sheet. A point P slides
// along the top edge; the bottom right corner C is folded onto P. The fold
// line is the perpendicular bisector of C and P, the flap is the part of the
// sheet on C's side reflected over it, and the folded bottom edge runs from
// P to the left edge, where it marks Q. The knob sets x, the distance from P
// to the top right corner; the readout compares the measured distance from
// the top left corner to Q with Haga's 2x/(1 + x).
//
// origami.lill-live — Lill's method and Beloch's fold for a cubic with
// a3 = 1. The path of the coefficients goes right, then turns left by 90° at
// every corner; a root r is the right-angled path O → R1 → R2 → T whose first
// leg makes the angle θ with −tan θ = r. The fold through R1 and R2 is
// Beloch's fold: it lays O on the line L1 (x = 2) and T on the line L2, so
// paper finds the root with one operation O6.

import { bi, t, type Bi } from '../../../core/i18n';
import type { ExplainerReg } from '../../../core/types';
import { el, line, mountScene, path, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import '../../deep/explainers/explainers.css';
import './explainers.css';

const nf2 = (v: number): Bi => ({ ru: v.toFixed(3).replace('.', ',').replace('-', '−'), en: v.toFixed(3).replace('-', '−') });
/** Fills {name} placeholders per language: a Bi value goes in its own language. */
function fmt(b: Bi, vars: Record<string, Bi | string>): Bi {
  const fill = (str: string, l: 'ru' | 'en') => str.replace(/\{(\w+)\}/g, (m, k) => { const v = vars[k]; return v === undefined ? m : typeof v === 'string' ? v : v[l]; });
  return { ru: fill(b.ru, 'ru'), en: fill(b.en, 'en') };
}

// ── Haga ──────────────────────────────────────────────────────────────────

type P2 = [number, number];
interface HagaGeo { P: P2; C: P2; fold: [P2, P2]; flap: P2[]; Q: P2; qFromTop: number; formula: number }

/** The geometry of Haga's fold for the distance x from P to the top right corner (unit square). */
export function hagaGeometry(x: number): HagaGeo {
  const P: P2 = [1 - x, 1];
  const C: P2 = [1, 0];
  const n: P2 = [P[0] - C[0], P[1] - C[1]];
  const m: P2 = [(P[0] + C[0]) / 2, (P[1] + C[1]) / 2];
  const side = (q: P2) => (q[0] - m[0]) * n[0] + (q[1] - m[1]) * n[1]; // < 0 on C's side
  const nn = n[0] * n[0] + n[1] * n[1];
  const refl = (q: P2): P2 => { const d = (2 * side(q)) / nn; return [q[0] - d * n[0], q[1] - d * n[1]]; };
  // Clip the square to C's side of the fold (Sutherland–Hodgman with one half-plane).
  const sq: P2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const part: P2[] = [];
  for (let i = 0; i < 4; i++) {
    const a = sq[i], b = sq[(i + 1) % 4];
    const sa = side(a), sb = side(b);
    if (sa <= 0) part.push(a);
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const t0 = sa / (sa - sb); part.push([a[0] + t0 * (b[0] - a[0]), a[1] + t0 * (b[1] - a[1])]); }
  }
  const flap = part.map(refl);
  // Where the fold line crosses the sheet.
  const cross: P2[] = [];
  for (let i = 0; i < 4; i++) {
    const a = sq[i], b = sq[(i + 1) % 4];
    const sa = side(a), sb = side(b);
    if (Math.abs(sa) < 1e-12) cross.push(a);
    else if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const t0 = sa / (sa - sb); cross.push([a[0] + t0 * (b[0] - a[0]), a[1] + t0 * (b[1] - a[1])]); }
  }
  // The folded bottom edge: the line through P and the image of the bottom left corner's direction.
  const B0 = refl([0, 0]);
  const dx = B0[0] - P[0], dy = B0[1] - P[1];
  const tq = -P[0] / dx;
  const Q: P2 = [0, P[1] + tq * dy];
  return { P, C, fold: [cross[0] ?? m, cross[1] ?? m], flap, Q, qFromTop: 1 - Q[1], formula: (2 * x) / (1 + x) };
}

interface HS { stage: number; x: number }

const hagaCards: Scene<HS>['cards'] = {
  sheet: { title: bi('Квадратный лист', 'The square sheet'), what: bi('Лист со стороной 1. Левый верхний угол — начало отсчёта для точки Q на левом крае.', 'A sheet with side 1. The top left corner is where the distance to the point Q on the left edge is measured from.'), who: bi('Вы берёте его из пачки бумаги для оригами.', 'You take it from a pack of origami paper.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  P: { title: bi('Точка P на верхнем крае', 'Point P on the top edge'), what: bi('Точка, на которую кладут правый нижний угол. Её расстояние x до правого верхнего угла задаёт ползунок «Где лежит точка P».', 'The point the bottom right corner is laid on. Its distance x to the top right corner is set by the «Where P lies» slider.'), who: bi('Положение точки задаёте вы; в приёме деления на трети её ставят в середину верхнего края.', 'You set the point’s position; the trick for thirds puts it at the middle of the top edge.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  C: { title: bi('Правый нижний угол C', 'The bottom right corner C'), what: bi('Угол, который переносят складкой в точку P.', 'The corner the fold carries to P.'), who: bi('Это угол самого листа.', 'It is a corner of the sheet itself.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  fold: { title: bi('Линия сгиба', 'The fold line'), what: bi('Серединный перпендикуляр к отрезку CP: каждая его точка одинаково удалена от C и от P, поэтому сгиб по нему кладёт C на P. Это операция О2.', 'The perpendicular bisector of CP: each of its points is equally far from C and from P, so folding along it lays C on P. This is operation O2.'), who: bi('Её даёт операция О2 «точку на точку».', 'Operation O2, «a point onto a point», gives it.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  flap: { title: bi('Сложенный клапан', 'The folded flap'), what: bi('Часть листа со стороны угла C, перевёрнутая через линию сгиба. Её нижний край после сгиба идёт от P вниз налево.', 'The part of the sheet on C’s side, turned over the fold line. Its bottom edge now runs from P down to the left.'), who: bi('Её отражает складка.', 'The fold reflects it.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  Q: { title: bi('Точка Q на левом крае', 'Point Q on the left edge'), what: bi('Здесь сложенный нижний край пересекает левый край. Её расстояние от левого верхнего угла по теореме Хаги равно 2x/(1 + x).', 'Here the folded bottom edge crosses the left edge. Its distance from the top left corner is 2x/(1 + x) by Haga’s theorem.'), who: bi('Её отмечают щипком на сгибе, а в построении — пересечением складок.', 'You mark it with a pinch on paper, and in a construction as a crossing of folds.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
};

function hagaRun(p: Params): Frame<HS>[] {
  const x = Number(p.x);
  const g = hagaGeometry(x);
  const xs = nf2(x), q = nf2(g.qFromTop), f = nf2(g.formula);
  return [
    { id: 'start', focus: 'P', state: { stage: 0, x }, caption: fmt(bi('На верхнем крае отмечена точка P на расстоянии {x} от правого верхнего угла. Правый нижний угол C сейчас будет перенесён в эту точку.', 'Point P is marked on the top edge, {x} away from the top right corner. The bottom right corner C is about to be carried to it.'), { x: xs }) },
    { id: 'fold', focus: 'fold', state: { stage: 1, x }, caption: bi('Линия сгиба — серединный перпендикуляр к отрезку CP. Сгиб по ней кладёт угол C на P, потому что каждая точка линии одинаково удалена от C и от P.', 'The fold line is the perpendicular bisector of CP. Folding along it lays corner C on P, because each point of the line is equally far from C and from P.') },
    { id: 'flap', focus: 'flap', state: { stage: 2, x }, caption: bi('Клапан со стороны угла перевернулся через линию сгиба. Угол C теперь лежит в точке P, а нижний край листа идёт от P вниз налево к левому краю.', 'The flap on the corner’s side has turned over the fold line. Corner C now lies at P, and the bottom edge of the sheet runs from P down to the left edge.') },
    { id: 'Q', focus: 'Q', state: { stage: 3, x }, caption: fmt(bi('Сложенный нижний край пересекает левый край в точке Q на расстоянии {q} от левого верхнего угла. Формула Хаги 2x/(1 + x) даёт {f}, и числа совпадают при любом положении P.', 'The folded bottom edge crosses the left edge at Q, {q} below the top left corner. Haga’s formula 2x/(1 + x) gives {f}, and the numbers agree wherever P is.'), { q, f }) },
  ];
}

export const hagaScene: Scene<HS> = {
  id: 'origami.haga-live',
  title: bi('Теорема Хаги и место, куда приходит сложенный край', 'Haga’s theorem and where the folded edge lands'),
  summary: bi(
    'Квадрат со стороной 1. Правый нижний угол C кладут на точку P верхнего края; оранжевая штриховая линия — сгиб, бледно-оранжевый многоугольник — перевёрнутый клапан, а синяя линия — сложенный нижний край, который отмечает точку Q на левом крае. Ползунок двигает P, и подпись сравнивает измеренное положение Q с формулой Хаги.',
    'A square with side 1. The bottom right corner C is laid on a point P of the top edge; the orange dashed line is the fold, the pale orange polygon is the turned-over flap, and the blue line is the folded bottom edge, which marks the point Q on the left edge. The slider moves P, and the caption compares the measured position of Q with Haga’s formula.',
  ),
  legend: [
    { cls: 'og-sw-fold', text: bi('штриховая линия: сгиб', 'dashed line: the fold') },
    { cls: 'og-sw-flap', text: bi('бледная заливка: перевёрнутый клапан', 'pale fill: the turned-over flap') },
    { cls: 'og-sw-edge', text: bi('синяя линия: сложенный нижний край', 'blue line: the folded bottom edge') },
  ],
  knobs: [
    { id: 'x', label: bi('Где лежит точка P: расстояние до правого верхнего угла', 'Where P lies: the distance to the top right corner'), kind: 'range', default: 0.5, min: 1 / 12, max: 1, step: 1 / 60, format: (v) => v.toFixed(3) },
  ],
  asks: [
    {
      id: 'haga-third',
      prompt: bi('Точку P поставили на треть стороны от правого верхнего угла, x = 1/3. По формуле 2x/(1 + x) на каком расстоянии от левого верхнего угла окажется Q?', 'P is put a third of the side from the top right corner, x = 1/3. By the formula 2x/(1 + x), how far below the top left corner will Q be?'),
      options: [{ id: 'half', text: bi('на расстоянии 1/2', 'at 1/2') }, { id: 'third', text: bi('на расстоянии 1/3', 'at 1/3') }, { id: 'twothirds', text: bi('на расстоянии 2/3', 'at 2/3') }],
      trigger: (c) => c.kind === 'param' && c.id === 'x' && Math.abs(Number(c.value) - 1 / 3) < 0.02,
      resolve: (frames) => { const q = hagaGeometry(frames[0].state.x).qFromTop; return Math.abs(q - 0.5) < 0.02 ? 'half' : q < 0.42 ? 'third' : 'twothirds'; },
      why: bi('2 · (1/3) / (1 + 1/3) = (2/3) / (4/3) = 1/2: точка на трети стороны отмечает середину левого края.', '2 · (1/3) / (1 + 1/3) = (2/3) / (4/3) = 1/2: a point a third along the side marks the middle of the left edge.'),
    },
  ],
  cards: hagaCards,
  size: (n) => (n ? { w: 380, h: 400 } : { w: 760, h: 420 }),
  run: (p) => hagaRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const side = n ? 300 : 340;
    const ox = n ? 40 : 60, oy = n ? 40 : 40;
    const X = (q: P2): Pt => [ox + q[0] * side, oy + (1 - q[1]) * side];
    const poly = (pts: P2[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${X(q)[0].toFixed(1)} ${X(q)[1].toFixed(1)}`).join(' ') + ' Z';
    const geo = hagaGeometry(f.state.x);
    const st = f.state.stage;
    g.append(el('sheet', hagaScene, '', path(poly([[0, 0], [1, 0], [1, 1], [0, 1]]), 'og-paper'), text(ox + side / 2, oy + side + 22, t(bi('сторона 1', 'side 1')), 'dx-small dx-muted', 0, 'middle')));
    if (st >= 1) g.append(el('fold', hagaScene, '', line(X(geo.fold[0]), X(geo.fold[1]), 'og-fold')));
    if (st >= 2) {
      g.append(el('flap', hagaScene, '', path(poly(geo.flap), 'og-flap')));
      g.append(el('Q', hagaScene, '', line(X(geo.P), X(geo.Q), 'og-edge')));
    }
    if (st < 2) g.append(el('C', hagaScene, '', s0(X(geo.C), 'og-dot'), text(X(geo.C)[0] + 8, X(geo.C)[1] + 16, 'C', 'dx-big')));
    g.append(el('P', hagaScene, '', s0(X(geo.P), 'og-dot og-dot-p'), text(X(geo.P)[0], X(geo.P)[1] - 10, st >= 2 ? 'P = C′' : 'P', 'dx-big', 0, 'middle')));
    // The distance x along the top edge.
    g.append(line([X(geo.P)[0], oy - 18], [ox + side, oy - 18], 'og-dim'));
    g.append(text((X(geo.P)[0] + ox + side) / 2, oy - 24, `x = ${t(nf2(f.state.x))}`, 'dx-small', 0, 'middle'));
    if (st >= 3) {
      g.append(el('Q', hagaScene, '', s0(X(geo.Q), 'og-dot og-dot-q'), text(X(geo.Q)[0] - 10, X(geo.Q)[1] + 4, 'Q', 'dx-big', 0, 'end')));
      g.append(line([ox - 22, oy], [ox - 22, X(geo.Q)[1]], 'og-dim'));
      const label = fmt(bi('2x/(1 + x) = {f}', '2x/(1 + x) = {f}'), { f: nf2(geo.formula) });
      if (n) g.append(text(ox + 6, oy + side + 40, t(label), 'dx-small', 0, 'start'));
      else g.append(text(ox + side + 30, oy + side / 2, t(label), 'dx-big', 0, 'start'));
    }
  },
  delta(_a, _b, c, p0, p1) {
    if (c.kind !== 'param') return null;
    const a = hagaGeometry(Number(p0.x)), b = hagaGeometry(Number(p1.x));
    return fmt(bi('Точка P сдвинулась, x стало {x}. Точка Q переместилась с {q0} на {q1} от левого верхнего угла, и формула 2x/(1 + x) по-прежнему даёт то же число.', 'P has moved, x is now {x}. Q has moved from {q0} to {q1} below the top left corner, and the formula 2x/(1 + x) still gives the same number.'), { x: nf2(Number(p1.x)), q0: nf2(a.qFromTop), q1: nf2(b.qFromTop) });
  },
  done: bi('Поставьте P в середину верхнего края, x = 0,5: точка Q придёт на 2/3 стороны от верхнего угла. Это и есть способ делить сторону на трети, который вы складывали руками в модуле 5.', 'Put P in the middle of the top edge, x = 0.5: Q lands 2/3 of the side below the top corner. This is the way of dividing a side into thirds you folded by hand in module 5.'),
};

function s0(at: Pt, cls: string): SVGElement {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', String(at[0]));
  c.setAttribute('cy', String(at[1]));
  c.setAttribute('r', '6');
  c.setAttribute('class', cls);
  return c;
}

// ── Lill and Beloch ───────────────────────────────────────────────────────

export const LILL_PRESETS: Record<string, [number, number, number]> = {
  cbrt2: [0, 0, -2],
  trisect: [0, -3, 1],
  heptagon: [1, -2, -1],
  plastic: [0, -1, -1],
};

/** Real roots of x³ + a2·x² + a1·x + a0, ascending. */
export function cubicRoots(a2: number, a1: number, a0: number): number[] {
  const p = a1 - (a2 * a2) / 3;
  const q = (2 * a2 * a2 * a2) / 27 - (a2 * a1) / 3 + a0;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  let r: number[];
  if (disc > 1e-12) { const s = Math.sqrt(disc); r = [Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s) - a2 / 3]; }
  else if (Math.abs(p) < 1e-12) r = [-a2 / 3];
  else { const m = 2 * Math.sqrt(-p / 3); const phi = Math.acos(Math.max(-1, Math.min(1, (3 * q) / (p * m)))) / 3; r = [0, 1, 2].map((k) => m * Math.cos(phi - (2 * Math.PI * k) / 3) - a2 / 3); }
  const out: number[] = [];
  for (const x of r.sort((a, b) => a - b)) if (!out.some((y) => Math.abs(y - x) < 1e-7)) out.push(x);
  return out;
}

export interface LillGeo { path: P2[]; T: P2; r: number; R1: P2; R2: P2; Ostar: P2; Tstar: P2; L1x: number; L2y: number }

/** Lill's path and the right-angled path for root r (a3 = 1, O at the origin). */
export function lillGeometry(a2: number, a1: number, a0: number, r: number): LillGeo {
  const path: P2[] = [[0, 0], [1, 0], [1, a2], [1 - a1, a2], [1 - a1, a2 - a0]];
  const T = path[4];
  const R1: P2 = [1, -r];
  const R2: P2 = [1 + r * (a2 + r), a2];
  return { path, T, r, R1, R2, Ostar: [2 * R1[0], 2 * R1[1]], Tstar: [2 * R2[0] - T[0], 2 * R2[1] - T[1]], L1x: 2, L2y: 2 * a2 - T[1] };
}

interface LS { stage: number; a: [number, number, number]; r: number; roots: number[] }

const coeffs = (p: Params): [number, number, number] => (p.eq === 'own' ? [Number(p.a2), Number(p.a1), Number(p.a0)] : LILL_PRESETS[String(p.eq)] ?? LILL_PRESETS.cbrt2);
const eqText = (a: [number, number, number]) => {
  const term = (c: number, s: string) => (c === 0 ? '' : `${c < 0 ? ' − ' : ' + '}${Math.abs(c) === 1 && s ? '' : Math.abs(c)}${s}`);
  return `x³${term(a[0], 'x²')}${term(a[1], 'x')}${term(a[2], '')} = 0`;
};

const lillCards: Scene<LS>['cards'] = {
  path: { title: bi('Путь Лилля', 'Lill’s path'), what: bi('Ломаная из коэффициентов: 1 вправо, затем a2, a1 и a0, каждый раз с поворотом налево на 90°. Отрицательный коэффициент откладывают назад.', 'A path of the coefficients: 1 to the right, then a2, a1 and a0, turning left by 90° each time. A negative coefficient is laid off backwards.'), who: bi('Её чертят по коэффициентам уравнения, как предложил Эдуард Лилль в 1867 году.', 'You draw it from the coefficients of the equation, as Eduard Lill proposed in 1867.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  O: { title: bi('Начало O', 'The start O'), what: bi('Точка, из которой выходит путь Лилля и путь корня.', 'The point where Lill’s path and the root’s path start.'), who: bi('Её выбирают где угодно.', 'You choose it anywhere.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  T: { title: bi('Конец T', 'The end T'), what: bi('Точка, где кончается путь Лилля. Путь корня обязан прийти сюда.', 'The point where Lill’s path ends. The root’s path must arrive here.'), who: bi('Её даёт последний коэффициент a0.', 'The last coefficient a0 gives it.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  root: { title: bi('Путь корня', 'The root’s path'), what: bi('Ломаная O → R1 → R2 → T с прямыми углами в R1 и R2. Если она приходит в T, то число −tg θ, где θ — угол её первого звена, — корень уравнения.', 'The path O → R1 → R2 → T with right angles at R1 and R2. If it arrives at T, the number −tan θ, where θ is the angle of its first leg, is a root of the equation.'), who: bi('Её находят подбором угла, а бумага находит её складкой Белох.', 'You find it by trying angles, and paper finds it with Beloch’s fold.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  fold: { title: bi('Складка Белох', 'Beloch’s fold'), what: bi('Линия через R1 и R2. Сгиб по ней кладёт O на линию L1 и T на линию L2 одновременно, это операция О6.', 'The line through R1 and R2. Folding along it lays O on line L1 and T on line L2 at once; this is operation O6.'), who: bi('Её нашла Маргерита Пьяццолла Белох в 1936 году.', 'Margherita Piazzolla Beloch found it in 1936.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  L: { title: bi('Линии L1 и L2', 'Lines L1 and L2'), what: bi('L1 параллельна второму звену пути и отстоит от O вдвое дальше, L2 параллельна третьему звену и отстоит от T вдвое дальше. Образы O и T при складке Белох лежат на них.', 'L1 is parallel to the second segment of the path and twice as far from O; L2 is parallel to the third segment and twice as far from T. The images of O and T under Beloch’s fold lie on them.'), who: bi('Их чертят по пути Лилля перед складкой.', 'You draw them from Lill’s path before folding.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
};

function lillRun(p: Params): Frame<LS>[] {
  const a = coeffs(p);
  const roots = cubicRoots(a[0], a[1], a[2]);
  const k = Math.min(roots.length - 1, Math.max(0, Number(p.root) - 1));
  const r = roots[roots.length - 1 - k];
  const st = (stage: number): LS => ({ stage, a, r, roots });
  const eq = eqText(a);
  const many = roots.length > 1;
  return [
    { id: 'path', focus: 'path', state: st(0), caption: fmt(bi('Путь Лилля для уравнения {eq}: из O идём на 1 вправо, затем на a2, a1 и a0, каждый раз поворачивая налево на 90°, и приходим в T.', 'Lill’s path for {eq}: from O we go 1 to the right, then a2, a1 and a0, turning left by 90° each time, and arrive at T.'), { eq }) },
    { id: 'root', focus: 'root', state: st(1), caption: fmt(bi('Путь корня выходит из O, поворачивает под прямым углом на линиях второго и третьего звена и приходит в T. Тангенс угла первого звена со знаком минус равен {r}, и это корень уравнения.{more}', 'The root’s path leaves O, turns at right angles on the lines of the second and third segments and arrives at T. Minus the tangent of its first leg’s angle is {r}, and that is a root of the equation.{more}'), { r: nf2(r), more: many ? bi(' У этого уравнения несколько вещественных корней, и ползунок «Какой корень показать» показывает путь каждого.', ' This equation has several real roots, and the «Which root to show» slider shows the path of each.') : '' }) },
    { id: 'fold', focus: 'fold', state: st(2), caption: bi('Складка через R1 и R2 перпендикулярна первому и третьему звену пути корня, поэтому она отражает O в точку на линии L1, а T — в точку на линии L2. Это одна складка О6: бумага находит корень, не перебирая углов.', 'The fold through R1 and R2 is perpendicular to the first and the third leg of the root’s path, so it reflects O to a point on line L1 and T to a point on line L2. This is one O6 fold: paper finds the root without trying angles.') },
  ];
}

export const lillScene: Scene<LS> = {
  id: 'origami.lill-live',
  title: bi('Метод Лилля и складка Белох', 'Lill’s method and Beloch’s fold'),
  summary: bi(
    'Серая ломаная — путь Лилля из коэффициентов уравнения от O до T. Синяя ломаная с прямыми углами — путь корня: если он приходит в T, минус тангенс угла его первого звена — корень. Оранжевая штриховая линия — складка Белох через точки поворота R1 и R2; пунктирные линии L1 и L2 показывают, куда она кладёт O и T.',
    'The grey path is Lill’s path of the coefficients from O to T. The blue right-angled path is the root’s path: if it arrives at T, minus the tangent of its first leg’s angle is a root. The orange dashed line is Beloch’s fold through the turning points R1 and R2; the dotted lines L1 and L2 show where it lays O and T.',
  ),
  legend: [
    { cls: 'og-sw-path', text: bi('серая ломаная: путь Лилля', 'grey path: Lill’s path') },
    { cls: 'og-sw-edge', text: bi('синяя ломаная: путь корня', 'blue path: the root’s path') },
    { cls: 'og-sw-fold', text: bi('штриховая линия: складка Белох', 'dashed line: Beloch’s fold') },
  ],
  knobs: [
    { id: 'eq', label: bi('Уравнение', 'Equation'), kind: 'choice', default: 'cbrt2', options: [
      { id: 'cbrt2', label: bi('x³ − 2 = 0, удвоение куба', 'x³ − 2 = 0, doubling the cube') },
      { id: 'trisect', label: bi('x³ − 3x + 1 = 0, трисекция угла в 120°', 'x³ − 3x + 1 = 0, trisecting 120°') },
      { id: 'heptagon', label: bi('x³ + x² − 2x − 1 = 0, семиугольник', 'x³ + x² − 2x − 1 = 0, the heptagon') },
      { id: 'plastic', label: bi('x³ − x − 1 = 0, пластическое число', 'x³ − x − 1 = 0, the plastic number') },
      { id: 'own', label: bi('своё уравнение', 'your own equation') },
    ] },
    { id: 'a2', label: bi('Коэффициент при x²', 'Coefficient of x²'), kind: 'range', default: 0, min: -3, max: 3, step: 1, when: (p) => p.eq === 'own', group: bi('Своё уравнение x³ + a2·x² + a1·x + a0 = 0', 'Your own equation x³ + a2·x² + a1·x + a0 = 0') },
    { id: 'a1', label: bi('Коэффициент при x', 'Coefficient of x'), kind: 'range', default: -3, min: -3, max: 3, step: 1, when: (p) => p.eq === 'own', group: bi('Своё уравнение x³ + a2·x² + a1·x + a0 = 0', 'Your own equation x³ + a2·x² + a1·x + a0 = 0') },
    { id: 'a0', label: bi('Свободный член', 'Constant term'), kind: 'range', default: 1, min: -3, max: 3, step: 1, when: (p) => p.eq === 'own', group: bi('Своё уравнение x³ + a2·x² + a1·x + a0 = 0', 'Your own equation x³ + a2·x² + a1·x + a0 = 0') },
    { id: 'root', label: bi('Какой корень показать, считая от наибольшего', 'Which root to show, counting from the largest'), kind: 'range', default: 1, min: 1, max: 3, step: 1, when: (p) => { const a = coeffs(p); return cubicRoots(a[0], a[1], a[2]).length > 1; } },
  ],
  cards: lillCards,
  size: (n) => (n ? { w: 380, h: 420 } : { w: 760, h: 440 }),
  run: (p) => lillRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const { a, r, stage } = f.state;
    const geo = lillGeometry(a[0], a[1], a[2], r);
    const pts: P2[] = [...geo.path, geo.R1, geo.R2, geo.Ostar, geo.Tstar];
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const minx = Math.min(...xs, geo.L1x) - 0.3, maxx = Math.max(...xs, geo.L1x) + 0.3, miny = Math.min(...ys, geo.L2y) - 0.3, maxy = Math.max(...ys, geo.L2y) + 0.3;
    const W = n ? 360 : 520, H = n ? 360 : 400, ox = n ? 10 : 20, oy = 14;
    const k = Math.min(W / (maxx - minx), H / (maxy - miny));
    const X = (q: P2): Pt => [ox + (q[0] - minx) * k, oy + (maxy - q[1]) * k];
    const poly = (ps: P2[]) => ps.map((q, i) => `${i ? 'L' : 'M'}${X(q)[0].toFixed(1)} ${X(q)[1].toFixed(1)}`).join(' ');
    // L1 and L2.
    g.append(el('L', lillScene, '', line(X([geo.L1x, miny]), X([geo.L1x, maxy]), 'og-guide'), text(X([geo.L1x, maxy])[0] + 4, X([geo.L1x, maxy])[1] + 12, 'L1', 'dx-small')));
    g.append(el('L', lillScene, '', line(X([minx, geo.L2y]), X([maxx, geo.L2y]), 'og-guide'), text(X([maxx, geo.L2y])[0] - 4, X([maxx, geo.L2y])[1] - 4, 'L2', 'dx-small', 0, 'end')));
    g.append(el('path', lillScene, '', path(poly(geo.path), 'og-path')));
    g.append(el('O', lillScene, '', s0(X([0, 0]), 'og-dot'), text(X([0, 0])[0] - 8, X([0, 0])[1] + 4, 'O', 'dx-big', 0, 'end')));
    g.append(el('T', lillScene, '', s0(X(geo.T), 'og-dot og-dot-q'), text(X(geo.T)[0] + 8, X(geo.T)[1] + 4, 'T', 'dx-big')));
    if (stage >= 1) {
      g.append(el('root', lillScene, '', path(poly([[0, 0], geo.R1, geo.R2, geo.T]), 'og-edge'),
        text(X(geo.R1)[0] + 6, X(geo.R1)[1] - 6, 'R1', 'dx-small'), text(X(geo.R2)[0] + 6, X(geo.R2)[1] - 6, 'R2', 'dx-small')));
      g.append(text(ox, oy + H + 18, `${eqText(a)}   x = ${t(nf2(r))}`, 'dx-small dx-mono'));
    }
    if (stage >= 2) {
      const d: P2 = [geo.R2[0] - geo.R1[0], geo.R2[1] - geo.R1[1]];
      const len = Math.hypot(d[0], d[1]) || 1;
      const e: P2 = [(d[0] / len) * 10, (d[1] / len) * 10];
      g.append(el('fold', lillScene, '', line(X([geo.R1[0] - e[0], geo.R1[1] - e[1]]), X([geo.R2[0] + e[0], geo.R2[1] + e[1]]), 'og-fold')));
      g.append(el('L', lillScene, '', s0(X(geo.Ostar), 'og-dot og-dot-p'), text(X(geo.Ostar)[0] + 8, X(geo.Ostar)[1] + 4, 'O′', 'dx-small')));
      g.append(el('L', lillScene, '', s0(X(geo.Tstar), 'og-dot og-dot-p'), text(X(geo.Tstar)[0] + 8, X(geo.Tstar)[1] + 4, 'T′', 'dx-small')));
    }
  },
  delta(_a, next, c) {
    if (c.kind !== 'param') return null;
    const s1 = next[0].state;
    const count = s1.roots.length === 1 ? bi('один вещественный корень', 'one real root') : s1.roots.length === 2 ? bi('два вещественных корня', 'two real roots') : bi('три вещественных корня', 'three real roots');
    return fmt(bi('Теперь на схеме уравнение {eq}. У него {n}, и схема показывает корень {r}.', 'Now the diagram shows the equation {eq}. It has {n}, and the diagram shows the root {r}.'), { eq: eqText(s1.a), n: count, r: nf2(s1.r) });
  },
  done: bi('Выберите уравнение x³ − 3x + 1 = 0 и переключите корни: у одной пары точек и линий три складки Белох, по одной на каждый корень. Ту же картину вы увидите в задаче урока, где движок предлагает три решения операции О6.', 'Choose x³ − 3x + 1 = 0 and switch between the roots: one pair of points and lines has three Beloch folds, one per root. You will see the same in the lesson task, where the engine offers three solutions of operation O6.'),
};

const reg = <S,>(scene: Scene<S>, concepts: string[]): ExplainerReg => ({ id: scene.id, title: scene.title, block: 'origami', summary: scene.summary, concepts, mount: (el2, ctx) => mountScene(scene, el2, ctx) });

export const M13_EXPLAINERS: ExplainerReg[] = [
  reg(hagaScene, ['origami.haga-theorems']),
  reg(lillScene, ['origami.lill-method', 'origami.beloch-fold']),
];
