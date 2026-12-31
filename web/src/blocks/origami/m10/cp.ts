// Crease-pattern tasks of module 10 for the widget `fold.cp` (FOLD-ENGINE.md
// §8.2, props of request R-P9-1). The shapes below repeat P9's `CpTaskDef`
// (blocks/origami/m12/cp-types.ts in package P9) field for field, for the two
// kinds this module uses; when the engine exports the type from
// engine/fold/types.ts, these local copies give way to it unchanged.
//
// Every coordinate is computed. A square twist of chirality s (+1 or −1) with
// centre c and half-diagonal h has its four corners at c + h·(cos 90k, sin 90k),
// k = 0…3 (right, top, left, bottom); the sides of the centre square are
// valleys; from corner k leave two pleat lines, a valley in direction 90k and a
// mountain in direction 90k − 90s. A twist and its mirror image (s = −1) sit
// side by side in a tessellation, because the pleat pair leaving one must be
// the pleat pair arriving at the other. A pleat line ends at the first twist
// corner on its way or at the border of the sheet. The single twist is the
// pattern of origami.model.square-twist (8×8 grid, centre 0.5, h = 1/8), the
// 2×2 layout that of origami.model.square-twist-2x2 (centres 1/4 and 3/4).
// P8 checked every pattern here with an independent single-vertex test
// (Maekawa, Kawasaki, big–little–big at every interior vertex, no crossings).

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId } from '../../../core/types';

export type Pt = [number, number];
export type Assign = 'M' | 'V' | 'U';

export interface CpDef {
  boundary?: Pt[];
  vertices: Pt[];
  creases: [number, number, Assign][];
}

interface CpTaskBase {
  id: string;
  title: Bi;
  prompt: Bi;
  hints?: Bi[];
  explain: Bi;
  concepts: ConceptId[];
  level: 1 | 2 | 3 | 4 | 5;
  cp: CpDef;
}

export interface CpAssignTask extends CpTaskBase {
  kind: 'assign';
  scope: 'vertex' | 'global';
  reference: Assign[];
}

export interface CpCompleteTask extends CpTaskBase {
  kind: 'complete';
  vertex: number;
  missing: number;
  snapDeg: number;
  reference: { addDeg: number[]; assign: Assign[] };
}

export type M10CpTask = CpAssignTask | CpCompleteTask;

// ── geometry ─────────────────────────────────────────────────────────────

const EPS = 1e-9;
const round = (x: number): number => Math.round(x * 1e9) / 1e9;
const rad = (d: number): number => (d * Math.PI) / 180;
const mod360 = (d: number): number => ((d % 360) + 360) % 360;

/** Where the ray from `c` in direction `deg` leaves the unit square. */
function rayToSquare(c: Pt, deg: number): Pt {
  let dx = Math.cos(rad(deg));
  let dy = Math.sin(rad(deg));
  if (Math.abs(dx) < 1e-12) dx = 0;
  if (Math.abs(dy) < 1e-12) dy = 0;
  let t = Infinity;
  if (dx > 0) t = Math.min(t, (1 - c[0]) / dx);
  if (dx < 0) t = Math.min(t, -c[0] / dx);
  if (dy > 0) t = Math.min(t, (1 - c[1]) / dy);
  if (dy < 0) t = Math.min(t, -c[1] / dy);
  return [round(c[0] + t * dx), round(c[1] + t * dy)];
}

/** A square twist: centre, half-diagonal of the centre square, chirality. */
export interface Twist {
  c: Pt;
  h: number;
  s: 1 | -1;
}

interface Corner {
  at: Pt;
  /** The two pleat lines: valley first, then mountain. */
  pleats: [number, Assign][];
}

export function corners(t: Twist): Corner[] {
  return [0, 1, 2, 3].map((k) => {
    const a = 90 * k;
    return {
      at: [round(t.c[0] + t.h * Math.cos(rad(a))), round(t.c[1] + t.h * Math.sin(rad(a)))] as Pt,
      pleats: [
        [mod360(a), 'V'],
        [mod360(a - 90 * t.s), 'M'],
      ] as [number, Assign][],
    };
  });
}

/** A corner whose pleats the learner adds: twist index and corner k (0 right, 1 top, 2 left, 3 bottom). */
export interface Hole {
  twist: number;
  k: number;
}

export interface TwistPattern {
  cp: CpDef;
  /** Index of the hole's vertex in `cp.vertices`, when a hole was asked for. */
  hole?: number;
  /** The pleats missing at the hole: directions in degrees and their assignment. */
  missing?: [number, Assign][];
}

/** The crease pattern of a set of square twists joined by their pleats, with an optional hole. */
export function twistPattern(twists: Twist[], hole?: Hole): TwistPattern {
  const vertices: Pt[] = [];
  const index = new Map<string, number>();
  const vid = (p: Pt): number => {
    const key = `${round(p[0])},${round(p[1])}`;
    let i = index.get(key);
    if (i === undefined) {
      i = vertices.length;
      index.set(key, i);
      vertices.push([round(p[0]), round(p[1])]);
    }
    return i;
  };
  const cs = twists.map(corners);
  const all: Pt[] = cs.flatMap((c) => c.map((x) => x.at));
  cs.forEach((c) => c.forEach((x) => vid(x.at)));
  const creases = new Map<string, [number, number, Assign]>();
  const add = (a: Pt, b: Pt, mv: Assign) => {
    const ia = vid(a);
    const ib = vid(b);
    const key = ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`;
    const had = creases.get(key);
    if (had && had[2] !== mv) throw new Error(`twistPattern: crease ${key} is both ${had[2]} and ${mv}`);
    if (!had) creases.set(key, [ia, ib, mv]);
  };
  cs.forEach((c) => c.forEach((x, k) => add(x.at, c[(k + 1) % 4]!.at, 'V')));
  const holeAt = hole ? cs[hole.twist]?.[hole.k]?.at : undefined;
  if (hole && !holeAt) throw new Error('twistPattern: the hole names no corner');
  cs.forEach((c, ti) =>
    c.forEach((x, k) => {
      if (hole && hole.twist === ti && hole.k === k) return;
      for (const [d, mv] of x.pleats) {
        const dx = Math.cos(rad(d));
        const dy = Math.sin(rad(d));
        let best: Pt | undefined;
        let bt = Infinity;
        for (const q of all) {
          if (q === x.at) continue;
          const vx = q[0] - x.at[0];
          const vy = q[1] - x.at[1];
          const along = vx * dx + vy * dy;
          if (along > EPS && Math.abs(vx * dy - vy * dx) < EPS && along < bt) {
            bt = along;
            best = q;
          }
        }
        // A pleat that would run into the hole belongs to the hole's corner too: the learner adds it.
        if (best && holeAt && best[0] === holeAt[0] && best[1] === holeAt[1]) continue;
        add(x.at, best ?? rayToSquare(x.at, d), mv);
      }
    }),
  );
  const cp: CpDef = { vertices, creases: [...creases.values()] };
  if (!hole || !holeAt) return { cp };
  return { cp, hole: vid(holeAt), missing: cs[hole.twist]![hole.k]!.pleats };
}

/** The same pattern with every assignment replaced by U (the learner assigns them). */
export const unassigned = (cp: CpDef): CpDef => ({ ...cp, creases: cp.creases.map(([a, b]) => [a, b, 'U'] as [number, number, Assign]) });

// ── the layouts of the module ──────────────────────────────────────────────

/** origami.model.square-twist: one twist in the middle of an 8×8 grid. */
export const SINGLE: Twist[] = [{ c: [0.5, 0.5], h: 1 / 8, s: 1 }];
/** origami.model.square-twist-2x2 on an 8×8 grid: A bottom left, B bottom right, C top left, D top right. */
export const FOUR: Twist[] = [
  { c: [0.25, 0.25], h: 1 / 8, s: 1 },
  { c: [0.75, 0.25], h: 1 / 8, s: -1 },
  { c: [0.25, 0.75], h: 1 / 8, s: -1 },
  { c: [0.75, 0.75], h: 1 / 8, s: 1 },
];
/** The first two twists of FOUR: a twist and its mirror image side by side. */
export const PAIR: Twist[] = FOUR.slice(0, 2);

const CONCEPTS: ConceptId[] = ['origami.square-twist', 'origami.twist-fold', 'origami.tessellation'];

function completeTask(o: { id: string; title: Bi; prompt: Bi; hints: Bi[]; explain: Bi; level: CpTaskBase['level']; twists: Twist[]; hole: Hole }): CpCompleteTask {
  const p = twistPattern(o.twists, o.hole);
  if (p.hole === undefined || !p.missing) throw new Error(`${o.id}: no hole`);
  return {
    id: o.id,
    kind: 'complete',
    title: o.title,
    prompt: o.prompt,
    hints: o.hints,
    explain: o.explain,
    concepts: CONCEPTS,
    level: o.level,
    cp: p.cp,
    vertex: p.hole,
    missing: 2,
    snapDeg: 45,
    reference: { addDeg: p.missing.map(([d]) => d), assign: [...p.cp.creases.map((c) => c[2]), ...p.missing.map(([, mv]) => mv)] },
  };
}

const HINT_PLEATS = bi(
  'От каждого угла центрального квадрата отходят ровно две складки-ступеньки, и обе идут по линиям сетки, а не по диагоналям.',
  'Exactly two pleat lines leave every corner of the centre square, and both run along grid lines, not along diagonals.',
);
const HINT_PAIR = bi(
  'Посмотрите на соседний угол того же поворота: его ступенька и ваша должны лечь параллельно на расстоянии одной клетки и вместе образовать одну ступеньку.',
  'Look at the neighbouring corner of the same twist: its pleat line and yours must run parallel one cell apart and together make one pleat.',
);
const HINT_MV = bi(
  'Из двух ступенек одного угла одна — долина, другая — гора. Горой становится та, что ближе к соседней стороне квадрата, то есть ограничивает самый узкий угол между складками.',
  'Of the two pleat lines at one corner, one is a valley and the other a mountain. The mountain is the one that bounds the narrowest angle between creases, next to a side of the square.',
);

/** Lesson origami.tessellation: three corners to complete, from one twist to a grid of four. */
export const TESS_SERIES: CpCompleteTask[] = [
  completeTask({
    id: 'origami.cp.m10-single',
    title: bi('Последний угол одного поворота', 'The last corner of one twist'),
    prompt: bi(
      'Перед вами узор квадратного поворота на сетке 8×8. У трёх углов центрального квадрата ступеньки уже есть, а у правого угла их нет. Проведите от правого угла две недостающие складки и назначьте каждой гору или долину так, чтобы угол складывался, как три остальных.',
      'Here is the pattern of a square twist on an 8×8 grid. Three corners of the centre square already have their pleat lines, the right corner has none. Draw the two missing creases from the right corner and make each a mountain or a valley so that the corner folds like the other three.',
    ),
    hints: [HINT_PLEATS, HINT_PAIR, HINT_MV],
    explain: bi(
      'От правого угла одна ступенька идёт вправо долиной, другая вниз горой. Вместе со ступенькой верхнего угла правая складка образует пару: долина и гора на расстоянии одной клетки, то есть одну ступеньку. Так же устроены и три других стороны поворота, поэтому узор повторяет себя при повороте на четверть оборота.',
      'From the right corner one pleat line runs right as a valley, the other runs down as a mountain. Together with the pleat line of the top corner, the rightward crease makes a pair: a valley and a mountain one cell apart, which is one pleat. The other three sides of the twist are built the same way, so the pattern repeats itself under a quarter turn.',
    ),
    level: 2,
    twists: SINGLE,
    hole: { twist: 0, k: 0 },
  }),
  completeTask({
    id: 'origami.cp.m10-mirror',
    title: bi('Второй поворот рядом с первым', 'A second twist beside the first'),
    prompt: bi(
      'Слева на листе готовый квадратный поворот, справа второй поворот, связанный с первым двумя ступеньками. У правого угла второго поворота складок нет. Проведите от него две складки и назначьте им гору или долину. Учтите, что соседний поворот закручен в другую сторону.',
      'On the left of the sheet is a finished square twist, on the right a second twist joined to the first by two pleats. The right corner of the second twist has no creases. Draw two creases from it and make them mountains or valleys. Keep in mind that the neighbouring twist turns the other way.',
    ),
    hints: [HINT_PLEATS, HINT_PAIR, HINT_MV],
    explain: bi(
      'Второй поворот — зеркальное отражение первого, поэтому от его правого угла ступеньки идут вправо и вверх, а не вправо и вниз, как у первого поворота. Долиной остаётся складка, которая продолжает направление на угол, а горой — та, что отходит вбок. Иначе ступеньки, которые выходят из первого поворота, не совпали бы со ступеньками, которые входят во второй.',
      'The second twist is the mirror image of the first, so the pleat lines from its right corner run right and up, not right and down as on the first twist. The valley is the crease that continues in the direction of the corner, the mountain the one that turns aside. Otherwise the pleats leaving the first twist would not meet the pleats entering the second.',
    ),
    level: 3,
    twists: PAIR,
    hole: { twist: 1, k: 0 },
  }),
  completeTask({
    id: 'origami.cp.m10-fourth',
    title: bi('Четвёртый поворот сетки', 'The fourth twist of the grid'),
    prompt: bi(
      'На листе четыре квадратных поворота, соединённых ступеньками в сетку 2×2. У верхнего угла правого верхнего поворота складок нет. Проведите две складки и назначьте им гору или долину так, чтобы этот поворот закручивался так же, как его сосед по диагонали.',
      'The sheet carries four square twists joined by pleats into a 2×2 grid. The top corner of the upper right twist has no creases. Draw two creases and assign them so that this twist turns the same way as its diagonal neighbour.',
    ),
    hints: [HINT_PLEATS, HINT_PAIR, HINT_MV],
    explain: bi(
      'Повороты сетки чередуются, как клетки шахматной доски: соседи по стороне закручены в разные стороны, а соседи по диагонали в одну. Правый верхний поворот закручен так же, как левый нижний, поэтому от его верхнего угла долина идёт вверх, а гора вправо.',
      'The twists of the grid alternate like the squares of a chessboard: neighbours across a side turn opposite ways, diagonal neighbours turn the same way. The upper right twist turns like the lower left one, so from its top corner the valley runs up and the mountain runs right.',
    ),
    level: 3,
    twists: FOUR,
    hole: { twist: 3, k: 1 },
  }),
];

/** Exam origami.exam.m10, the critical task, two variants. */
export const EXAM_COMPLETE: CpCompleteTask[] = [
  completeTask({
    id: 'origami.cp.m10-exam-b',
    title: bi('Продолжить сетку поворотов', 'Continue the grid of twists'),
    prompt: bi(
      'На листе сетка из четырёх квадратных поворотов, но у нижнего угла правого нижнего поворота нет складок. Проведите две недостающие складки и назначьте им гору или долину так, чтобы мозаика продолжалась без нарушений.',
      'The sheet carries a grid of four square twists, but the bottom corner of the lower right twist has no creases. Draw the two missing creases and assign them so that the tessellation continues without a break.',
    ),
    hints: [],
    explain: bi(
      'Правый нижний поворот закручен в другую сторону, чем левый нижний, поэтому от его нижнего угла долина идёт вниз, а гора вправо.',
      'The lower right twist turns the opposite way to the lower left one, so from its bottom corner the valley runs down and the mountain runs right.',
    ),
    level: 4,
    twists: FOUR,
    hole: { twist: 1, k: 3 },
  }),
  completeTask({
    id: 'origami.cp.m10-exam-c',
    title: bi('Продолжить сетку поворотов', 'Continue the grid of twists'),
    prompt: bi(
      'На листе сетка из четырёх квадратных поворотов, но у верхнего угла левого верхнего поворота нет складок. Проведите две недостающие складки и назначьте им гору или долину так, чтобы мозаика продолжалась без нарушений.',
      'The sheet carries a grid of four square twists, but the top corner of the upper left twist has no creases. Draw the two missing creases and assign them so that the tessellation continues without a break.',
    ),
    hints: [],
    explain: bi(
      'Левый верхний поворот закручен в другую сторону, чем левый нижний, поэтому от его верхнего угла долина идёт вверх, а гора влево.',
      'The upper left twist turns the opposite way to the lower left one, so from its top corner the valley runs up and the mountain runs left.',
    ),
    level: 4,
    twists: FOUR,
    hole: { twist: 2, k: 1 },
  }),
];

const singleCp = twistPattern(SINGLE).cp;

/** Exam origami.exam.m10: assign mountains and valleys of one square twist. */
export const EXAM_ASSIGN: CpAssignTask = {
  id: 'origami.cp.m10-exam-assign',
  kind: 'assign',
  title: bi('Горы и долины квадратного поворота', 'Mountains and valleys of a square twist'),
  prompt: bi(
    'На листе начерчены все двенадцать складок квадратного поворота, но ни одной не назначено, гора она или долина. Назначьте каждой складке гору или долину так, чтобы поворот сложился плоско. Засчитывается любое назначение, при котором лист складывается.',
    'The sheet carries all twelve creases of a square twist, but none of them is marked as a mountain or a valley. Make every crease a mountain or a valley so that the twist folds flat. Any assignment that folds is accepted.',
  ),
  explain: bi(
    'Все четыре стороны центрального квадрата складываются одинаково, а у каждого угла из двух ступенек одна совпадает со сторонами квадрата, а другая противоположна им. Противоположной оказывается та складка, которая вместе со стороной квадрата ограничивает самый узкий угол у вершины. Почему это правило работает, объясняет модуль о плоской складываемости.',
    'All four sides of the centre square fold the same way, and at every corner one of the two pleat lines matches the sides of the square while the other is opposite to them. The opposite one is the crease that, together with a side of the square, bounds the narrowest angle at the vertex. Why this rule works is explained in the module on flat foldability.',
  ),
  concepts: ['origami.square-twist', 'origami.twist-fold'],
  level: 3,
  cp: unassigned(singleCp),
  scope: 'global',
  reference: singleCp.creases.map((c) => c[2]),
};
