// Shared builders for the crease-pattern models of package P8 (categories
// `tessellations` and `geometric`, modules 10–11). A tessellation is folded
// the way tessellators fold it: first a grid of precreases, then the short
// creases of the twists, then the collapse along a list of segments, each
// with its mountain or valley assignment. The segment lists come from P8's
// reference folder (see arts/origami/build/log-p8.md): every pattern was
// checked there for Maekawa, Kawasaki, big-little-big and a valid layer
// order before it was written here, and the expected silhouettes in the
// model files are the folded shapes that folder computed.
//
// Points are given in paper coordinates and turned into references by a
// RefBook: a corner or an edge fraction on the border, the intersection of
// two precreased lines inside, and P.now only where no precrease passes
// (the zig-zag marks of the Miura fold). Sheet conventions follow the
// requests of P2 and P8 in arts/origami/build/requests.md: the square is
// [0,1]², a rectangle of ratio r is [0,1]×[0,r], a regular polygon is
// inscribed in the circle of diameter 1 centred at (0.5, 0.5) with vertices
// v0, v1, … counter-clockwise and edge eK running from vK to vK+1.
// This file is the one place to adapt if the engine's argument shapes
// differ from the contract (R-P8-1, R-P8-2, R-P8-3).

import { bi, type Bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, score } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

export type Step = ModelDef['steps'][number];
export type Mv = 'M' | 'V';
/** A crease segment in paper coordinates: x1, y1, x2, y2, assignment. */
export type Seg = readonly [number, number, number, number, Mv];
type PointRef = ReturnType<typeof P.center>;
type LineRef = ReturnType<typeof L.edge>;
type Xy = readonly [number, number];

// Float patterns are stored to twelve decimals; points closer than EPS are the same point.
const EPS = 1e-9;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;

/** A sheet outline with the names the engine gives its corners and edges. */
export interface SheetFrame {
  shape: 'square' | 'rect' | 'hexagon' | 'pentagon' | 'circle';
  corners: { name: string; at: Xy }[];
  /** Edge from corners[k] to corners[k+1]; `name` is the engine's edge name. */
  edges: { name: string; from: Xy; to: Xy }[];
}

export function squareFrame(): SheetFrame {
  const c: { name: string; at: Xy }[] = [
    { name: 'bl', at: [0, 0] },
    { name: 'br', at: [1, 0] },
    { name: 'tr', at: [1, 1] },
    { name: 'tl', at: [0, 1] },
  ];
  // Edge fractions run with the coordinate: bottom and top from x = 0, left and right from y = 0.
  return {
    shape: 'square',
    corners: c,
    edges: [
      { name: 'bottom', from: [0, 0], to: [1, 0] },
      { name: 'right', from: [1, 0], to: [1, 1] },
      { name: 'top', from: [0, 1], to: [1, 1] },
      { name: 'left', from: [0, 0], to: [0, 1] },
    ],
  };
}

export function rectFrame(r: number): SheetFrame {
  return {
    shape: 'rect',
    corners: [
      { name: 'bl', at: [0, 0] },
      { name: 'br', at: [1, 0] },
      { name: 'tr', at: [1, r] },
      { name: 'tl', at: [0, r] },
    ],
    edges: [
      { name: 'bottom', from: [0, 0], to: [1, 0] },
      { name: 'right', from: [1, 0], to: [1, r] },
      { name: 'top', from: [0, r], to: [1, r] },
      { name: 'left', from: [0, 0], to: [0, r] },
    ],
  };
}

/** A regular n-gon inscribed in the unit-diameter circle; vertex 0 at angle a0 degrees. */
export function polygonFrame(n: number, a0: number, shape: SheetFrame['shape']): SheetFrame {
  const at = (k: number): Xy => {
    const a = ((a0 + (360 * k) / n) * Math.PI) / 180;
    return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)];
  };
  const corners = Array.from({ length: n }, (_, k) => ({ name: `v${k}`, at: at(k) }));
  const edges = corners.map((c, k) => ({ name: `e${k}`, from: c.at, to: corners[(k + 1) % n].at }));
  return { shape, corners, edges };
}

/** Line a·x + b·y = c with (a, b) of unit length. */
interface Eq {
  a: number;
  b: number;
  c: number;
}
const eqThrough = (p: Xy, q: Xy): Eq => {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const l = Math.hypot(dx, dy);
  const a = -dy / l;
  const b = dx / l;
  return { a, b, c: a * p[0] + b * p[1] };
};
const onEq = (e: Eq, p: Xy) => Math.abs(e.a * p[0] + e.b * p[1] - e.c) < EPS;

/** Small integer fraction num/den ≈ f, den ≤ 48. */
function fraction(f: number): [number, number] | null {
  for (let den = 1; den <= 48; den++) {
    const num = Math.round(f * den);
    if (Math.abs(num / den - f) < 1e-7) return [num, den];
  }
  return null;
}

/**
 * Turns paper points into references and remembers which lines are already
 * creased, so that inner points become intersections of named creases.
 */
export class RefBook {
  private lines: { tag: string; eq: Eq }[] = [];
  constructor(readonly frame: SheetFrame) {}

  /** Record a precreased line under its tag. */
  add(tag: string, p: Xy, q: Xy): void {
    this.lines.push({ tag, eq: eqThrough(p, q) });
  }

  /** The reference of a paper point: corner, edge fraction, crease intersection or the point itself. */
  ref(x: number, y: number): PointRef {
    const p: Xy = [x, y];
    for (const c of this.frame.corners) if (near(c.at[0], x) && near(c.at[1], y)) return P.corner(c.name as never);
    for (const e of this.frame.edges) {
      const len = Math.hypot(e.to[0] - e.from[0], e.to[1] - e.from[1]);
      const t = ((x - e.from[0]) * (e.to[0] - e.from[0]) + (y - e.from[1]) * (e.to[1] - e.from[1])) / (len * len);
      const fx = e.from[0] + t * (e.to[0] - e.from[0]);
      const fy = e.from[1] + t * (e.to[1] - e.from[1]);
      if (t > -EPS && t < 1 + EPS && near(fx, x) && near(fy, y)) {
        const f = fraction(t);
        if (f) return P.frac(e.name as never, f[0], f[1]);
        // An irrational point of the border: where a recorded crease meets this edge.
        const l = this.lines.find((ln) => onEq(ln.eq, p));
        if (l) return P.intersect(L.edge(e.name as never), L.crease(l.tag));
      }
    }
    const through = this.lines.filter((l) => onEq(l.eq, p));
    for (let i = 0; i < through.length; i++)
      for (let j = i + 1; j < through.length; j++) {
        const a = through[i].eq;
        const b = through[j].eq;
        if (Math.abs(a.a * b.b - a.b * b.a) > 1e-6) return P.intersect(L.crease(through[i].tag), L.crease(through[j].tag));
      }
    return P.now(x, y);
  }

  /** True when a recorded crease line already contains the whole segment. */
  covers(s: Seg): boolean {
    return this.lines.some((l) => onEq(l.eq, [s[0], s[1]]) && onEq(l.eq, [s[2], s[3]]));
  }

  line(p: Xy, q: Xy): LineRef {
    return L.through(this.ref(p[0], p[1]), this.ref(q[0], q[1]));
  }

  /** True when the line through p and q crosses the inside of the sheet. */
  crosses(p: Xy, q: Xy): boolean {
    try {
      const [a, b] = this.clip(p, q);
      return Number.isFinite(a[0]) && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6 && this.inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    } catch {
      return false;
    }
  }

  /** Record a line built by an axiom (its tag and two of its points) without folding anything. */
  note(tag: string, p: Xy, q: Xy): void {
    this.add(tag, p, q);
  }

  private inside(p: Xy): boolean {
    let ins = false;
    const c = this.frame.corners.map((k) => k.at);
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      if (c[i][1] > p[1] !== c[j][1] > p[1] && p[0] < ((c[j][0] - c[i][0]) * (p[1] - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) ins = !ins;
    }
    return ins;
  }

  /** Where a line through p and q leaves the sheet, both ends. */
  clip(p: Xy, q: Xy): [Xy, Xy] {
    const d: Xy = [q[0] - p[0], q[1] - p[1]];
    const ts: number[] = [];
    for (const e of this.frame.edges) {
      const ex = e.to[0] - e.from[0];
      const ey = e.to[1] - e.from[1];
      const den = d[0] * ey - d[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((e.from[0] - p[0]) * ey - (e.from[1] - p[1]) * ex) / den;
      const u = ((e.from[0] - p[0]) * d[1] - (e.from[1] - p[1]) * d[0]) / den;
      if (u > -EPS && u < 1 + EPS) ts.push(t);
    }
    const lo = Math.min(...ts);
    const hi = Math.max(...ts);
    return [
      [p[0] + lo * d[0], p[1] + lo * d[1]],
      [p[0] + hi * d[0], p[1] + hi * d[1]],
    ];
  }
}

/** A point just off the middle of segment pq on its left, used as the moving side of a precrease. */
function sideOf(book: RefBook, p: Xy, q: Xy): PointRef {
  const mx = (p[0] + q[0]) / 2;
  const my = (p[1] + q[1]) / 2;
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const nx = -(q[1] - p[1]) / l;
  const ny = (q[0] - p[0]) / l;
  void book;
  return P.now(mx + nx * 0.01, my + ny * 0.01);
}

/** A full precrease from border to border through p and q, recorded under tag. */
export function precreaseLine(book: RefBook, tag: string, p: Xy, q: Xy, as: 'valley' | 'mountain' = 'valley') {
  const [a, b] = book.clip(p, q);
  const op = foldUnfold({ line: book.line(a, b), moving: sideOf(book, a, b), as, name: tag } as never);
  book.add(tag, a, b);
  return op;
}

/** A precrease only between two points (R-P8-1). */
export function precreaseSegment(book: RefBook, tag: string, s: Seg) {
  const p: Xy = [s[0], s[1]];
  const q: Xy = [s[2], s[3]];
  const op = foldUnfold({ line: book.line(p, q), moving: sideOf(book, p, q), as: s[4] === 'M' ? 'mountain' : 'valley', from: book.ref(p[0], p[1]), to: book.ref(q[0], q[1]), name: tag } as never);
  book.add(tag, p, q);
  return op;
}

/** The collapse along exactly these segments (R-P8-2). */
export function collapseSegs(book: RefBook, segs: readonly Seg[], order?: number) {
  return collapse({ creases: segs.map((s) => ({ from: book.ref(s[0], s[1]), to: book.ref(s[2], s[3]), mv: s[4] })), ...(order === undefined ? {} : { order }) } as never);
}

/** A scored curve (R-P8-3): a polyline in paper coordinates. */
export function scoreCurve(book: RefBook, tag: string, pts: readonly Xy[], mv: Mv) {
  return score({ curve: { kind: 'polyline', points: pts.map((p) => book.ref(p[0], p[1])) }, as: mv === 'M' ? 'mountain' : 'valley', name: tag } as never);
}

/**
 * A straight crease made between two points and recorded as a scored mark
 * (R-P8-3), which does not split faces. Used where segment precreases would
 * leave a face that is not convex (the rays of a single vertex, the radii of
 * an odd polygon); the engine folds these lines later in a collapse or a pose.
 */
export function markSegment(book: RefBook, tag: string, s: Seg) {
  const p: Xy = [s[0], s[1]];
  const q: Xy = [s[2], s[3]];
  const op = scoreCurve(book, tag, [p, q], s[4]);
  book.add(tag, p, q);
  return op;
}

/** A scored circle or arc (R-P8-3). Angles in degrees. */
export function scoreArc(book: RefBook, tag: string, center: Xy, radius: number, from: number, to: number, mv: Mv) {
  return score({ curve: { kind: 'arc', center: book.ref(center[0], center[1]), radius, from, to }, as: mv === 'M' ? 'mountain' : 'valley', name: tag } as never);
}

// ── Grids ───────────────────────────────────────────────────────────────

/**
 * Precrease steps of an n×n square grid (n = 4, 8, 12 or 16), in the order a
 * folder makes them: halves, then edges to the creases, and so on. Thirds
 * (n = 12) start from the Haga thirds of module 5. Vertical creases are
 * tagged v1…v(n−1), horizontal h1…h(n−1).
 */
export function squareGridSteps(book: RefBook, n: number, which: 'both' | 'vertical' | 'horizontal' = 'both'): Step[] {
  const levels: number[][] = [];
  const seen = new Set<number>();
  const pushLevel = (ks: number[]) => {
    const fresh = ks.filter((k) => k > 0 && k < n && !seen.has(k));
    fresh.forEach((k) => seen.add(k));
    if (fresh.length) levels.push(fresh);
  };
  if (n % 3 === 0) pushLevel([n / 3, (2 * n) / 3]);
  for (let d = n % 3 === 0 ? 3 : 2; d <= n; d *= 2)
    pushLevel(Array.from({ length: d - 1 }, (_, i) => ((i + 1) * n) / d).filter(Number.isInteger));
  const steps: Step[] = [];
  levels.forEach((ks, li) => {
    const ops = [];
    for (const k of ks) {
      if (which !== 'horizontal') ops.push(precreaseLine(book, `v${k}`, [k / n, 0], [k / n, 1]));
      if (which !== 'vertical') ops.push(precreaseLine(book, `h${k}`, [0, k / n], [1, k / n]));
    }
    steps.push({ do: ops, say: gridSay(n, ks.length, li, which), check: gridCheck(n, levels.slice(0, li + 1).flat().length + 1, which) } as Step);
  });
  return steps;
}

function gridSay(n: number, count: number, level: number, which: 'both' | 'vertical' | 'horizontal'): Bi {
  const dir = which === 'both' ? bi('по вертикали и по горизонтали', 'both vertically and horizontally') : which === 'vertical' ? bi('по вертикали', 'vertically') : bi('по горизонтали', 'horizontally');
  if (level === 0 && n % 3 === 0)
    return bi(
      `Разделите лист на три равные полосы ${dir.ru}: найдите трети способом Хаги из модуля 5, отметьте их щипками на краю и сложите край к отметке, затем разверните.`,
      `Divide the sheet into three equal strips ${dir.en}: find the thirds by Haga's method from module 5, pinch them on the edge, fold the edge to each mark and unfold.`,
    );
  if (level === 0)
    return bi(
      `Согните лист долиной пополам ${dir.ru} и разогните. Эти линии сгиба служат осями сетки, и от них вы будете отсчитывать все остальные.`,
      `Fold the sheet in half ${dir.en} with a valley fold and unfold. These creases are the axes of the grid; every other crease is counted from them.`,
    );
  return bi(
    `Разделите каждую полосу пополам: подведите край или готовую линию сгиба к соседней линии, прогладьте новый сгиб долиной и разогните. Так на листе прибавится ещё ${count} ${count === 1 ? 'сгиб' : count < 5 ? 'сгиба' : 'сгибов'} ${dir.ru}.`,
    `Halve every strip: bring an edge or an existing crease to the next crease, flatten the new crease as a valley and unfold. This adds ${count} more crease${count === 1 ? '' : 's'} ${dir.en}.`,
  );
}

function gridCheck(n: number, strips: number, which: 'both' | 'vertical' | 'horizontal'): Bi {
  const cells = which === 'both' ? bi(`Лист разделён на ${strips} × ${strips} одинаковых клеток`, `The sheet is divided into ${strips} × ${strips} equal cells`) : bi(`Лист разделён на ${strips} одинаковых полос`, `The sheet is divided into ${strips} equal strips`);
  void n;
  return bi(`${cells}, и на стороне, которая сейчас обращена к вам, все сгибы выглядят долинами.`, `${cells}, and all the creases are valleys on the side now facing you.`);
}

/**
 * The triangular grid of a hexagon whose side is divided into `div` parts
 * (div = 6 or 12). Three families of parallel creases: `a` parallel to the
 * edge e0–e3 direction (horizontal), `b` at 60°, `c` at 120°; index 0 runs
 * through the centre. The lattice step is s = 0.5 / div.
 */
export function hexLattice(div: number) {
  const s = 0.5 / div;
  const h = (s * Math.sqrt(3)) / 2;
  const xy = (i: number, j: number): Xy => [0.5 + i * s + (j * s) / 2, 0.5 + j * h];
  return { s, xy };
}

export function hexGridSteps(book: RefBook, div: number): Step[] {
  const { xy } = hexLattice(div);
  const family = (f: 'a' | 'b' | 'c', k: number): [Xy, Xy] =>
    f === 'a' ? [xy(-k / 2 - 1, k), xy(-k / 2 + 1, k)] : f === 'b' ? [xy(k, 0), xy(k, 1)] : [xy(k, 0), xy(k - 1, 1)];
  const make = (ks: number[]) => ks.flatMap((k) => (['a', 'b', 'c'] as const).map((f) => precreaseLine(book, `${f}${k}`, ...family(f, k))));
  const steps: Step[] = [];
  steps.push({
    do: make([0]),
    say: bi(
      'Сложите шестиугольник пополам через каждую пару противоположных вершин и разверните. Три линии сгиба пересекутся в центре под углом 60°.',
      'Fold the hexagon in half through each pair of opposite corners and unfold. The three creases cross at the centre at 60°.',
    ),
    check: bi('На листе три диагонали, и они делят его на шесть одинаковых правильных треугольников.', 'The sheet has three diagonals that divide it into six equal equilateral triangles.'),
  } as Step);
  const half = div / 2;
  steps.push({
    do: make([-half, half]),
    say: bi(
      'Согните каждую вершину шестиугольника к центру и разогните. Новые линии сгиба идут параллельно сторонам и проходят посередине между центром и стороной.',
      'Bring each corner of the hexagon to the centre and unfold. The new creases run parallel to the edges, halfway between the centre and the edge.',
    ),
    check: bi('Теперь каждую диагональ пересекают линии сгиба в середине каждой из её половин.', 'Each diagonal is now crossed by creases at the middle of each of its halves.'),
  } as Step);
  const rest = Array.from({ length: 2 * div - 1 }, (_, i) => i - div + 1).filter((k) => k !== 0 && Math.abs(k) !== half);
  steps.push({
    do: make(rest),
    say:
      div % 3 === 0
        ? bi(
            `Разделите каждую полосу между параллельными линиями сгиба на ${div / 2 === 3 ? 'три равные части' : 'шесть равных частей'} в трёх направлениях: отметьте трети на сторонах, согните и разогните.`,
            `Divide every strip between parallel creases into ${div / 2 === 3 ? 'three' : 'six'} equal parts in all three directions: mark the thirds on the edges, fold and unfold.`,
          )
        : bi('Разделите каждую полосу пополам в трёх направлениях.', 'Halve every strip in all three directions.'),
    check: bi(
      `Шестиугольник покрыт сеткой из одинаковых правильных треугольников, по ${div} вдоль каждой стороны.`,
      `The hexagon is covered by a grid of equal equilateral triangles, ${div} along each edge.`,
    ),
  } as Step);
  return steps;
}

/** The step that creases the short edges of twist polygons (segments between grid points). */
export function segmentsStep(book: RefBook, prefix: string, segs: readonly Seg[], say: Bi, check: Bi): Step {
  // Scored marks: they do not split faces, so a grid of 144 faces takes them
  // without re-solving layers, and the collapse folds them like any crease.
  return { do: segs.map((s, i) => markSegment(book, `${prefix}${i}`, s)), say, check } as Step;
}

/** The segments of a pattern that no precreased line covers yet (the short edges of twist polygons). */
export function uncovered(book: RefBook, segs: readonly Seg[]): Seg[] {
  return segs.filter((s) => !book.covers(s));
}

/**
 * Paper colour tokens used by P8's models. Tessellations read best on thin
 * paper with a contrasting back, so that the twisted squares show the other
 * colour; the tokens are kept here so a change of the palette is one edit.
 */
export const PAPER = {
  crimson: 'paper.crimson',
  white: 'paper.white',
} as const;

/** Sort a crease list so the diagram and the text alternative read it in a stable order. */
export function bySize(segs: readonly Seg[]): Seg[] {
  return [...segs].sort((a, b) => a[1] + a[3] - (b[1] + b[3]) || a[0] + a[2] - (b[0] + b[2]));
}

/** Scale grid-unit segments to paper coordinates: [i1, j1, i2, j2, mv] / n. */
export const grid = (n: number, raw: readonly (readonly [number, number, number, number, Mv])[]): Seg[] => raw.map(([a, b, c, d, m]) => [a / n, b / n, c / n, d / n, m] as const);

/** Hex-lattice segments [i1, j1, i2, j2, mv] to paper coordinates. */
export const hexGrid = (div: number, raw: readonly (readonly [number, number, number, number, Mv])[]): Seg[] => {
  const { xy } = hexLattice(div);
  return raw.map(([a, b, c, d, m]) => [...xy(a, b), ...xy(c, d), m] as const);
};

/**
 * Precreases of the waterbomb tessellation on a sheet of width 1 and height
 * H (1 or 0.5): horizontal creases every eighth of the width, then the two
 * families of 45° diagonals through the corners of the quarter cells.
 */
export function waterbombPrecrease(H: number) {
  return (book: RefBook): Step[] => {
    const hs = Array.from({ length: Math.round(8 * H) - 1 }, (_, i) => i + 1);
    const horizontals = hs.map((k) => precreaseLine(book, `h${k}`, [0, k / 8], [1, k / 8], 'mountain'));
    const diags = [];
    for (let k = -Math.round(4 * H) + 1; k <= 3; k++) diags.push(precreaseLine(book, `d${k}`, [k / 4, 0], [k / 4 + 1, 1]));
    for (let k = 1; k <= 3 + Math.round(4 * H); k++) diags.push(precreaseLine(book, `e${k}`, [k / 4, 0], [k / 4 - 1, 1]));
    return [
      {
        do: horizontals,
        say: bi(
          'Наметьте горизонтальные сгибы, которые разделят лист на полосы шириной в одну восьмую ширины листа: сначала согните лист пополам, потом согните края к средней линии, потом каждую полосу ещё раз пополам. Все эти сгибы намечайте горой, потому что при сборке они останутся горами.',
          'Divide the sheet with horizontal creases into strips one eighth of the sheet width high: first in half, then the edges to the middle crease, then every strip in half again. Make the creases mountains: they all stay mountains in the collapse.',
        ),
        check: bi('Горизонтальные линии сгиба делят лист на одинаковые узкие полосы.', 'The sheet is divided by horizontal creases into equal narrow strips.'),
      } as Step,
      {
        do: diags,
        say: bi(
          'Наметьте диагональные сгибы под углом 45° в обе стороны так, чтобы они пересекали каждую вторую горизонтальную линию сгиба в точках, отстоящих друг от друга на четверть ширины листа. Каждая диагональ идёт от края до края.',
          'Fold and unfold diagonals at 45° both ways so that they cross every second horizontal crease at points a quarter of the sheet width apart. Each diagonal runs from edge to edge.',
        ),
        check: bi('Диагонали образуют косую сетку из квадратов, и в каждом квадрате посередине проходит горизонтальная линия сгиба.', 'The diagonals form a slanted grid of squares, and a horizontal crease runs through the middle of each square.'),
      } as Step,
    ];
  };
}
