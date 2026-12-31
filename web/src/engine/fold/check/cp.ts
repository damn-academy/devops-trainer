// Crease-pattern checks (FOLD-ENGINE.md §8.2): Maekawa, Kawasaki,
// big–little–big, flat-foldability of one vertex, of every vertex, and of
// the whole sheet. Every function is pure and synchronous, so lessons, the
// fold.cp widget and the tests call the same code.
//
// A vertex is named by its index in `CpDef.vertices`. Crossing creases are
// split by the planar graph, and the crossings become vertices too: they are
// checked by `localFlat`, which reports them by position.
//
// One vertex folds flat when its creases can be crimped away pair by pair:
// a sector no larger than its two neighbours, bounded by a mountain and a
// valley, can always be folded first (Hull, «Project Origami», ch. 9), and a
// vertex whose last two creases are collinear and equal folds. When the
// pattern still has unassigned creases (U), the check asks whether some
// assignment of them works.

import type { Bi } from '../../../core/i18n';
import { linesToCP } from '../flatfolder';
import { interiorPoint, pointInOrOn } from '../geom';
import { initialState, rebuild } from '../state';
import type { Assign, Crease, FlatState, PaperDef, Vec2 } from '../types';
import type { CpAssign, CpDef, Pt } from './types';

const SQUARE: Pt[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const ANGLE_EPS = 1e-6;
/** Patterns with more creases are not given to the global solver (§8.2). */
export const GLOBAL_LIMIT = 400;
/** Vertices with more unassigned creases are not enumerated. */
const ENUM_LIMIT = 16;

export type Theorem = 'maekawa' | 'kawasaki' | 'big-little-big' | 'layers' | 'parity';

export interface CpGraph {
  V: Vec2[];
  EV: [number, number][];
  /** B for the sheet's border, else the crease's assignment. */
  EA: Assign[];
  FV: number[][];
  EF: number[][];
  /** For every edge: the index of its crease in `CpDef.creases`, -1 for the border. */
  EC: number[];
  /** For every vertex of the CpDef: its vertex in the graph (-1 when it is not on any line). */
  VI: number[];
  /** For every graph vertex: does it lie on the sheet's border? */
  onBorder: boolean[];
}

const graphCache = new WeakMap<CpDef, CpGraph>();

/** The planar graph of a crease pattern: border and creases split at every crossing. */
export function cpGraph(def: CpDef): CpGraph {
  const hit = graphCache.get(def);
  if (hit) return hit;
  const border = def.boundary ?? SQUARE;
  const lines: [Vec2, Vec2][] = border.map((p, i) => [p, border[(i + 1) % border.length]] as [Vec2, Vec2]);
  const nb = lines.length;
  for (const [a, b] of def.creases) lines.push([def.vertices[a], def.vertices[b]]);
  const G = linesToCP(lines);
  const EC = G.EL.map((ls) => (ls.some((l) => l < nb) ? -1 : Math.max(...ls) - nb));
  const EA: Assign[] = EC.map((c) => (c < 0 ? 'B' : def.creases[c][2]));
  const onBorder = G.V.map(() => false);
  G.EV.forEach(([a, b], e) => {
    if (EA[e] === 'B') onBorder[a] = onBorder[b] = true;
  });
  const VI = def.vertices.map((p) => G.V.findIndex((q) => Math.abs(q[0] - p[0]) < 1e-9 && Math.abs(q[1] - p[1]) < 1e-9));
  const out: CpGraph = { V: G.V, EV: G.EV, EA, FV: G.FV, EF: G.EF, EC, VI, onBorder };
  graphCache.set(def, out);
  return out;
}

/** The creases around a graph vertex, counter-clockwise from +x: their angle, assignment and edge. */
export function aroundVertex(g: CpGraph, v: number): { angle: number; as: Assign; edge: number }[] {
  const out: { angle: number; as: Assign; edge: number }[] = [];
  g.EV.forEach(([a, b], e) => {
    if (g.EA[e] === 'B' || (a !== v && b !== v)) return;
    const o = a === v ? b : a;
    let ang = Math.atan2(g.V[o][1] - g.V[v][1], g.V[o][0] - g.V[v][0]);
    if (ang < 0) ang += 2 * Math.PI;
    out.push({ angle: ang, as: g.EA[e], edge: e });
  });
  return out.sort((x, y) => x.angle - y.angle);
}

/** Sector angles: sector i lies between crease i and crease i+1 (counter-clockwise). */
export function sectorAngles(angles: number[]): number[] {
  return angles.map((a, i) => (i + 1 < angles.length ? angles[i + 1] - a : 2 * Math.PI - a + angles[0]));
}

const vertexOf = (def: CpDef, v: number): number => {
  const gv = cpGraph(def).VI[v];
  if (gv === undefined || gv < 0) throw new Error(`vertex ${v} of the crease pattern lies on no line`);
  return gv;
};

export interface MaekawaResult {
  ok: boolean;
  m: number;
  v: number;
  /** Unassigned creases; with some left, `ok` says whether an assignment could still satisfy the theorem. */
  u: number;
}

/** Maekawa's theorem at an interior vertex: |M − V| = 2. Border vertices always pass. */
export function maekawa(def: CpDef, v: number): MaekawaResult {
  const g = cpGraph(def);
  return maekawaAt(g, vertexOf(def, v));
}

export function maekawaAt(g: CpGraph, gv: number): MaekawaResult {
  const cs = aroundVertex(g, gv);
  const m = cs.filter((c) => c.as === 'M').length;
  const v = cs.filter((c) => c.as === 'V').length;
  const u = cs.filter((c) => c.as === 'U').length;
  if (g.onBorder[gv]) return { ok: true, m, v, u };
  if (u === 0) return { ok: Math.abs(m - v) === 2, m, v, u };
  // Some split of the U creases must give |M − V| = 2.
  const n = m + v + u;
  const ok = n % 2 === 0 && [(n + 2) / 2, (n - 2) / 2].some((M) => M >= m && n - M >= v);
  return { ok, m, v, u };
}

export interface KawasakiResult {
  ok: boolean;
  /** |sum of odd sectors − sum of even sectors| in radians (Infinity for an odd number of creases). */
  deviation: number;
  sectors: number[];
}

/** Kawasaki's theorem at an interior vertex: the alternating sectors each sum to 180°. */
export function kawasaki(def: CpDef, v: number): KawasakiResult {
  return kawasakiAt(cpGraph(def), vertexOf(def, v));
}

export function kawasakiAt(g: CpGraph, gv: number): KawasakiResult {
  const cs = aroundVertex(g, gv);
  const sectors = cs.length ? sectorAngles(cs.map((c) => c.angle)) : [];
  if (g.onBorder[gv] || cs.length === 0) return { ok: true, deviation: 0, sectors };
  if (cs.length % 2) return { ok: false, deviation: Infinity, sectors };
  let alt = 0;
  sectors.forEach((s, i) => (alt += i % 2 ? -s : s));
  return { ok: Math.abs(alt) < ANGLE_EPS, deviation: Math.abs(alt), sectors };
}

export interface BlbResult {
  ok: boolean;
  /** Sectors (index i lies between crease i and crease i+1) that are strictly smaller than both neighbours and bounded by creases of the same kind. */
  bad: number[];
}

/** Big–little–big: a sector strictly smaller than both neighbours is bounded by one mountain and one valley. */
export function bigLittleBig(def: CpDef, v: number): BlbResult {
  return blbAt(cpGraph(def), vertexOf(def, v));
}

export function blbAt(g: CpGraph, gv: number): BlbResult {
  const cs = aroundVertex(g, gv);
  if (g.onBorder[gv] || cs.length < 3) return { ok: true, bad: [] };
  const s = sectorAngles(cs.map((c) => c.angle));
  const n = s.length;
  const bad: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = s[(i + n - 1) % n];
    const next = s[(i + 1) % n];
    if (s[i] < prev - ANGLE_EPS && s[i] < next - ANGLE_EPS) {
      const a = cs[i].as;
      const b = cs[(i + 1) % n].as;
      if (a !== 'U' && a === b) bad.push(i);
    }
  }
  return { ok: bad.length === 0, bad };
}

/** Does a single vertex with these sectors and (fully assigned) creases fold flat? Crease i bounds sectors i−1 and i. */
export function crimpsAway(sectors: number[], as: ('M' | 'V')[]): boolean {
  let s = [...sectors];
  let a = [...as];
  for (;;) {
    const n = s.length;
    if (n === 0) return true;
    if (n % 2) return false;
    // Crimps keep the alternating sum, not the total: the last two sectors must be equal.
    if (n === 2) return Math.abs(s[0] - s[1]) < ANGLE_EPS && a[0] === a[1];
    let done = false;
    for (let i = 0; i < n; i++) {
      const prev = s[(i + n - 1) % n];
      const next = s[(i + 1) % n];
      // Sector i is bounded by crease i and crease i+1.
      if (s[i] <= prev + ANGLE_EPS && s[i] <= next + ANGLE_EPS && a[i] !== a[(i + 1) % n]) {
        const merged = prev - s[i] + next;
        const i0 = (i + n - 1) % n;
        const i2 = (i + 1) % n;
        // New lists: drop creases i and i+1, merge sectors i-1, i, i+1 into one.
        const ns: number[] = [];
        const na: ('M' | 'V')[] = [];
        for (let k = 0; k < n; k++) {
          if (k === i || k === i2) continue;
          na.push(a[k]);
        }
        for (let k = 0; k < n; k++) {
          if (k === i || k === i2) continue;
          ns.push(k === i0 ? merged : s[k]);
        }
        // Crease k (k ≠ i, i+1) keeps sector k; sector i0 now ends at crease i+2.
        s = ns;
        a = na;
        done = true;
        break;
      }
    }
    if (!done) return false;
  }
}

export interface VertexReport {
  /** Graph vertex and its position. */
  vertex: number;
  at: Vec2;
  /** The CpDef vertex index, when the vertex is one of the pattern's own (not a crossing). */
  index?: number;
  ok: boolean;
  /** The first theorem it breaks. */
  theorem?: Theorem;
  message?: Bi;
  /** One assignment that folds, in the order of `aroundVertex` (when U creases were filled in). */
  assignment?: ('M' | 'V')[];
}

const deg = (r: number) => Math.round((r * 1800) / Math.PI) / 10;

function report(g: CpGraph, gv: number, index?: number): VertexReport {
  const at = g.V[gv];
  const base = { vertex: gv, at, index };
  if (g.onBorder[gv]) return { ...base, ok: true };
  const cs = aroundVertex(g, gv);
  if (cs.length === 0) return { ...base, ok: true };
  const where = index !== undefined ? bi2(`вершине ${index}`, `vertex ${index}`) : bi2(`точке (${at[0].toFixed(2)}, ${at[1].toFixed(2)})`, `the point (${at[0].toFixed(2)}, ${at[1].toFixed(2)})`);
  if (cs.length % 2) {
    return {
      ...base,
      ok: false,
      theorem: 'parity',
      message: bi2(
        `В ${where.ru} сходится нечётное число линий сгиба (${cs.length}), а в вершине, которая складывается плоско, их всегда чётное число.`,
        `An odd number of creases (${cs.length}) meets at ${where.en}, and a flat vertex always gathers an even number.`,
      ),
    };
  }
  const k = kawasakiAt(g, gv);
  if (!k.ok) {
    let odd = 0;
    let even = 0;
    k.sectors.forEach((s, i) => (i % 2 ? (odd += s) : (even += s)));
    return {
      ...base,
      ok: false,
      theorem: 'kawasaki',
      message: bi2(
        `В ${where.ru} нарушена теорема Кавасаки: углы, взятые через один, дают в сумме ${deg(even)}° и ${deg(odd)}°, а каждая из сумм должна быть равна 180°.`,
        `Kawasaki's theorem fails at ${where.en}: the alternate angles add up to ${deg(even)}° and ${deg(odd)}°, and each sum must be 180°.`,
      ),
    };
  }
  const m = maekawaAt(g, gv);
  if (!m.ok) {
    return {
      ...base,
      ok: false,
      theorem: 'maekawa',
      message: bi2(
        `В ${where.ru} нарушена теорема Маэкавы: сгибов горой здесь ${m.m}, сгибов долиной ${m.v}, а эти числа должны отличаться ровно на два.`,
        `Maekawa's theorem fails at ${where.en}: there are ${m.m} mountains and ${m.v} valleys, and their numbers must differ by exactly two.`,
      ),
    };
  }
  const b = blbAt(g, gv);
  if (!b.ok) {
    return {
      ...base,
      ok: false,
      theorem: 'big-little-big',
      message: bi2(
        `В ${where.ru} нарушено правило «большой — малый — большой»: самый узкий угол между двумя более широкими ограничен сгибами одного направления, оба горой или оба долиной, и слои упрутся друг в друга.`,
        `The big–little–big rule fails at ${where.en}: the narrow angle between two wider ones is bounded by two creases of the same kind, so the layers would collide.`,
      ),
    };
  }
  const sectors = k.sectors;
  const fixed = cs.map((c) => c.as);
  const free = fixed.map((a, i) => (a === 'U' ? i : -1)).filter((i) => i >= 0);
  if (free.length > ENUM_LIMIT) return { ...base, ok: true };
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const as = fixed.map((a) => (a === 'U' ? 'M' : a)) as ('M' | 'V')[];
    free.forEach((i, j) => (as[i] = mask & (1 << j) ? 'V' : 'M'));
    if (crimpsAway(sectors, as)) return { ...base, ok: true, assignment: free.length ? as : undefined };
  }
  return {
    ...base,
    ok: false,
    theorem: 'layers',
    message: bi2(
      `В ${where.ru} сгибы нельзя сложить плоско: теоремы Маэкавы и Кавасаки выполнены, но при любом порядке слоёв бумага проходит сквозь саму себя.`,
      `The creases at ${where.en} cannot be laid flat: Maekawa's and Kawasaki's theorems hold, but in every layer order the paper passes through itself.`,
    ),
  };
}

const bi2 = (ru: string, en: string): Bi => ({ ru, en });

/** Does one vertex of the pattern fold flat (with some assignment of its U creases)? */
export function vertexFlat(def: CpDef, v: number): VertexReport {
  return report(cpGraph(def), vertexOf(def, v), v);
}

export interface LocalResult {
  ok: boolean;
  /** Every interior vertex that does not fold flat, crossings included. */
  failures: VertexReport[];
}

/** Every interior vertex folds flat on its own. */
export function localFlat(def: CpDef): LocalResult {
  const g = cpGraph(def);
  const index = new Map<number, number>();
  g.VI.forEach((gv, i) => gv >= 0 && !index.has(gv) && index.set(gv, i));
  const failures: VertexReport[] = [];
  g.V.forEach((_, gv) => {
    const r = report(g, gv, index.get(gv));
    if (!r.ok) failures.push(r);
  });
  return { ok: failures.length === 0, failures };
}

export type GlobalResult =
  | { ok: true; state: FlatState; ms: number }
  | { ok: false; theorem: Theorem; message: Bi; reason: string; vertex?: VertexReport; ms: number }
  /** Too large for the time budget: never reported as wrong (§8.2). */
  | { ok: null; message: Bi; reason: string; ms: number };

const paperOf = (border: Pt[]): PaperDef => ({ shape: 'custom', polygon: border, sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' });

/** The folded state of a crease pattern: its creases fold at once from the flat sheet (U creases get the solver's choice). */
export function cpToState(def: CpDef): FlatState {
  const border = def.boundary ?? SQUARE;
  const start = initialState(paperOf(border));
  const g = cpGraph(def);
  const creases: Crease[] = [
    ...start.creases,
    ...def.creases.map(([a, b, as]) => ({ a: def.vertices[a], b: def.vertices[b], as: as as Assign, step: 0 })),
  ];
  const anchor = interiorPoint(g.FV[0].map((v) => g.V[v]));
  return { ...rebuild(start, creases, { anchor, step: 0 }), step: 1 };
}

/** The whole pattern folds flat: every vertex locally, then a layer order for the whole sheet (Flat-Folder). */
export function globalFlat(def: CpDef): GlobalResult {
  const t0 = now();
  if (def.creases.length > GLOBAL_LIMIT) {
    return {
      ok: null,
      reason: `more than ${GLOBAL_LIMIT} creases`,
      message: bi2('Проверка не уложилась в отведённое время, потому что в узоре слишком много линий сгиба.', 'Could not check within the time limit: the pattern has too many creases.'),
      ms: now() - t0,
    };
  }
  const loc = localFlat(def);
  if (!loc.ok) {
    const v = loc.failures[0];
    return { ok: false, theorem: v.theorem ?? 'layers', message: v.message ?? bi2('', ''), reason: v.message?.en ?? 'a vertex does not fold flat', vertex: v, ms: now() - t0 };
  }
  try {
    const state = cpToState(def);
    return { ok: true, state, ms: now() - t0 };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      theorem: 'layers',
      reason,
      message: bi2(
        'Каждая вершина по отдельности складывается плоско, но весь лист плоско не складывается: при любом порядке слоёв какая-то часть бумаги проходит сквозь другую.',
        'Every vertex folds on its own, but the whole sheet does not fold flat: in every layer order some part of the paper passes through another.',
      ),
      ms: now() - t0,
    };
  }
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** The crease pattern of a folded state (folded creases only; flat precreases are left out), for §9.4. */
export function cpFromState(s: FlatState): CpDef {
  const vertices: Pt[] = s.V.map((p) => [p[0], p[1]]);
  const creases: [number, number, CpAssign][] = [];
  s.EV.forEach(([a, b], e) => {
    const as = s.EA[e];
    if (as === 'M' || as === 'V' || as === 'U') creases.push([a, b, as]);
  });
  return { boundary: s.sheet.map((p) => [p[0], p[1]] as Pt), vertices, creases };
}

/** The crease pattern of every separate sheet of a multi-sheet state, each with its own outline. */
export function cpsFromState(s: FlatState): CpDef[] {
  if (!s.pieces?.length) return [cpFromState(s)];
  const all = cpFromState(s);
  return s.pieces.map((pc) => {
    const inside = (v: number) => pointInOrOn(s.V[v], pc.outline);
    return { boundary: pc.outline.map((p) => [p[0], p[1]] as Pt), vertices: all.vertices, creases: all.creases.filter(([a, b]) => inside(a) && inside(b)) };
  });
}
