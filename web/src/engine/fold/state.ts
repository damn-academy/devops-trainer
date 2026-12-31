// The flat-folded state (contract §2 state.ts): a FOLD subset with the layer
// order as the viewer sees it, tracked points and tags. Every operation ends
// in `rebuild`: the crease pattern is rebuilt from the creases in paper
// coordinates, the faces are folded by their creases (Flat-Folder's folding
// of a crease pattern), the frame is aligned so the part that did not move
// stays where it was, and the layer order is solved by the Flat-Folder port
// with a preference for each pair taken from the previous state.

import { type CPGraph, foldVertices, kawasaki, linesToCP, solveLayers } from './flatfolder';
import {
  type Affine,
  affineFrom,
  applyA,
  area,
  cross,
  detA,
  dist,
  interiorPoint,
  invertA,
  isometry,
  pointInOrOn,
  pointInPolygon,
  sub,
} from './geom';
import { sheetOf } from './sheet';
import { type Assign, type Crease, FoldError, type FlatState, type PaperDef, type Vec2 } from './types';

export function initialState(paper: PaperDef): FlatState {
  const sheet = sheetOf(paper);
  const ccw = area(sheet) < 0 ? [...sheet].reverse() : sheet;
  const creases: Crease[] = ccw.map((a, i) => ({ a, b: ccw[(i + 1) % ccw.length], as: 'B', step: -1 }));
  const FV = [ccw.map((_, i) => i)];
  return {
    sheet: ccw,
    creases,
    V: ccw.map((p) => [p[0], p[1]]),
    EV: ccw.map((_, i) => [i, (i + 1) % ccw.length]),
    EA: ccw.map(() => 'B'),
    FV,
    EF: ccw.map(() => [0]),
    Vf: ccw.map((p) => [p[0], p[1]]),
    up: [true],
    orders: [],
    z: [0],
    tags: {},
    colourUp: paper.start === 'colour-up',
    step: 0,
    history: [],
  };
}

// ── Face geometry ─────────────────────────────────────────────────────────

const affCache = new WeakMap<FlatState, Affine[]>();

/** Three vertices of a face that span the largest triangle (faces may have straight angles). */
function spanning(poly: Vec2[]): [number, number, number] {
  let i1 = 1;
  let best = -1;
  for (let i = 1; i < poly.length; i++) {
    const d = dist(poly[0], poly[i]);
    if (d > best) {
      best = d;
      i1 = i;
    }
  }
  let i2 = 1;
  best = -1;
  for (let i = 1; i < poly.length; i++) {
    const a = Math.abs(cross(sub(poly[i1], poly[0]), sub(poly[i], poly[0])));
    if (a > best) {
      best = a;
      i2 = i;
    }
  }
  return [0, i1, i2];
}

/** For every face: the affine map from paper to folded (view-frame) coordinates. */
export function faceAffines(s: FlatState): Affine[] {
  let a = affCache.get(s);
  if (!a) {
    a = s.FV.map((F) => {
      const P = F.map((v) => s.V[v]);
      const [i, j, k] = spanning(P);
      return affineFrom([P[i], P[j], P[k]], [s.Vf[F[i]], s.Vf[F[j]], s.Vf[F[k]]]);
    });
    affCache.set(s, a);
  }
  return a;
}

export const paperPoly = (s: FlatState, f: number): Vec2[] => s.FV[f].map((v) => s.V[v]);
export const foldedPoly = (s: FlatState, f: number): Vec2[] => s.FV[f].map((v) => s.Vf[v]);

/** The face that contains a paper point (on an edge: the first face found). */
export function faceAtPaper(s: FlatState, p: Vec2): number {
  for (let f = 0; f < s.FV.length; f++) if (pointInPolygon(p, paperPoly(s, f))) return f;
  for (let f = 0; f < s.FV.length; f++) if (pointInOrOn(p, paperPoly(s, f), 1e-7)) return f;
  return -1;
}

/** Where a paper point is in the folded state. */
export function paperToFolded(s: FlatState, p: Vec2): Vec2 {
  const f = faceAtPaper(s, p);
  if (f < 0) throw new FoldError(`the point (${p[0].toFixed(3)}, ${p[1].toFixed(3)}) is not on the sheet`);
  return applyA(faceAffines(s)[f], p);
}

/** The paper point of face f at a folded point. */
export function foldedToPaper(s: FlatState, f: number, q: Vec2): Vec2 {
  return applyA(invertA(faceAffines(s)[f]), q);
}

/** Faces whose folded polygon contains q, top first. */
export function facesAt(s: FlatState, q: Vec2, strict = true): number[] {
  const out: number[] = [];
  for (let f = 0; f < s.FV.length; f++) {
    const poly = foldedPoly(s, f);
    if (strict ? pointInPolygon(q, poly) : pointInOrOn(q, poly, 1e-7)) out.push(f);
  }
  return out.sort((a, b) => s.z[b] - s.z[a]);
}

/** Is f above g (only meaningful for overlapping faces)? */
export function aboveMap(s: FlatState): Map<number, boolean> {
  const m = new Map<number, boolean>();
  const N = s.FV.length;
  for (const [f, g] of s.orders) {
    m.set(f * N + g, true);
    m.set(g * N + f, false);
  }
  return m;
}

// ── Rebuild ───────────────────────────────────────────────────────────────

export interface RebuildOptions {
  /** A paper point of a face that does not move: its face keeps its folded position. */
  anchor: Vec2;
  /** +1 when new face f should lie above new face g as the viewer sees it, -1 below, 0 no preference. */
  prefer?: (f: number, g: number, ctx: RebuildContext) => number;
  /** Map the frame after alignment (turn over, rotate): applied to every folded point. */
  frame?: Affine;
  /** The step index for error messages. */
  step?: number;
  /** Paper regions cut away by this step (added to the state's removed regions). */
  removed?: Vec2[][];
}

export interface RebuildContext {
  prev: FlatState;
  /** For each new face: the face of `prev` it comes from. */
  parent: number[];
  /** For each new face: a paper point inside it. */
  inner: Vec2[];
  prevAbove: Map<number, boolean>;
  /** For each new face: does it show the sheet's starting side to the viewer? */
  up: boolean[];
  /** For each new face: does it lie somewhere else in the folded frame than its part of the parent face did? */
  moved: boolean[];
  /** The new crease pattern's edge between two faces, or -1. */
  edgeBetween(f: number, g: number): number;
  /** The new crease pattern's edges and the source crease (newest) of each. */
  EF: number[][];
  source: Crease[];
}

/** Folded creases are the ones that make the paper turn over. */
export const isFolded = (a: Assign): boolean => a === 'M' || a === 'V' || a === 'U';

export function rebuild(prev: FlatState, creases: Crease[], opt: RebuildOptions): FlatState {
  const removed = [...(prev.removed ?? []), ...(opt.removed ?? [])];
  // Precreases that end inside a face only mark the paper: they do not split faces (a face with a slit is not a polygon).
  const loose: Crease[] = [];
  let G = linesToCP(creases.map((c) => [c.a, c.b]));
  for (let round = 0; round < 8; round++) {
    const deg = new Array<number>(G.V.length).fill(0);
    for (const [a, b] of G.EV) {
      deg[a]++;
      deg[b]++;
    }
    const drop = new Set<number>();
    G.EV.forEach(([a, b], e) => {
      if (deg[a] > 1 && deg[b] > 1) return;
      if (G.EL[e].every((i) => creases[i].as === 'F')) G.EL[e].forEach((i) => drop.add(i));
    });
    if (!drop.size) break;
    creases.forEach((c, i) => {
      if (drop.has(i)) loose.push(c);
    });
    creases = creases.filter((_, i) => !drop.has(i));
    G = linesToCP(creases.map((c) => [c.a, c.b]));
  }
  if (removed.length) G = prune(G, removed, opt.anchor);
  const newest = G.EL.map((ls) => ls.reduce((m, i) => (i > m ? i : m), -1));
  // The newest source line on an edge wins, except that the sheet's boundary always stays a boundary.
  const EA: Assign[] = G.EL.map((ls, e) => (ls.some((i) => creases[i].as === 'B') ? 'B' : creases[newest[e]].as));
  // A non-boundary edge on the outside of the sheet cannot happen; an edge with one face that is not B is a crease ending in the void.
  G.EF.forEach((F, e) => {
    if (F.length < 2 && EA[e] !== 'B') EA[e] = 'B';
  });
  const { Vf: VfFF, Ff } = foldVertices(G.V, G.FV, G.EV, EA);
  checkRigid(G.V, VfFF, G.FV, G.EV, EA, opt.step);
  // A flat crease keeps both faces on the same side up; a folded one turns one of them over.
  G.EF.forEach((F, e) => {
    if (F.length < 2 || EA[e] === 'B') return;
    const same = Ff[F[0]] === Ff[F[1]];
    if ((EA[e] === 'F') !== same) {
      const [a, b] = G.EV[e];
      throw new FoldError(`the creases do not fold flat at the paper point (${fmtP(G.V[a])}): the crease to (${fmtP(G.V[b])}) ${EA[e] === 'F' ? 'would have to fold' : 'would stay flat'}`, opt.step);
    }
  });

  // Which face of the previous state every new face lies in.
  const inner = G.FV.map((F) => interiorPoint(F.map((v) => G.V[v])));
  const parent = inner.map((p) => faceAtPaper(prev, p));

  // Align: the anchor's face keeps the position it had.
  let af = -1;
  for (let f = 0; f < G.FV.length; f++)
    if (pointInPolygon(opt.anchor, G.FV[f].map((v) => G.V[v]))) {
      af = f;
      break;
    }
  if (af < 0) for (let f = 0; f < G.FV.length; f++) if (pointInOrOn(opt.anchor, G.FV[f].map((v) => G.V[v]))) af = f;
  if (af < 0) af = 0;
  const F = G.FV[af];
  const P = F.map((v) => G.V[v]);
  const [i, j, k] = spanning(P);
  const oldPos = (p: Vec2) => applyA(faceAffines(prev)[parent[af]], p);
  const q0 = oldPos(P[i]);
  const q1 = oldPos(P[j]);
  const q2 = oldPos(P[k]);
  const ffo = Math.sign(cross(sub(VfFF[F[j]], VfFF[F[i]]), sub(VfFF[F[k]], VfFF[F[i]])));
  const oldo = Math.sign(cross(sub(q1, q0), sub(q2, q0)));
  let T = isometry(VfFF[F[i]], VfFF[F[j]], q0, q1, ffo !== oldo);
  if (opt.frame) T = [...composeFrame(opt.frame, T)] as Affine;
  const sign = detA(T) > 0 ? 1 : -1;
  const Vf = VfFF.map((p) => applyA(T, p));
  const up = Ff.map((fl) => !fl === sign > 0);

  const prevAbove = aboveMap(prev);
  const between = new Map<number, number>();
  const NF = G.FV.length;
  G.EF.forEach((F, e) => {
    if (F.length === 2) {
      between.set(F[0] * NF + F[1], e);
      between.set(F[1] * NF + F[0], e);
    }
  });
  const prevAff = faceAffines(prev);
  const ctx: RebuildContext = {
    prev,
    parent,
    inner,
    prevAbove,
    up,
    moved: G.FV.map((F, f) => {
      const A = prevAff[parent[f]];
      return F.some((v) => dist(Vf[v], applyA(A, G.V[v])) > 1e-6);
    }),
    edgeBetween: (f, g) => between.get(f * NF + g) ?? -1,
    EF: G.EF,
    source: newest.map((i) => creases[i]),
  };
  const pref = opt.prefer;
  // Nothing folded: no two faces overlap, so there is no layer order to solve.
  const res = EA.every((a) => a === 'B' || a === 'F') ? { ok: true as const, pairs: [] as [number, number][], fAbove: [] as boolean[] } : solveLayers(G.EV, EA, G.EF, G.FV, Vf, Ff, pref ? (f, g) => pref(f, g, ctx) * sign : undefined);
  if (!res.ok) {
    const where = res.faces.length ? ` near (${fmtP(applyA(T, VfFF[G.FV[res.faces[0]][0]]))})` : '';
    throw new FoldError(`${res.reason}${where}: the paper would have to pass through itself`, opt.step);
  }
  const orders: [number, number, 1][] = [];
  const N = G.FV.length;
  const aboveV = new Map<number, boolean>();
  res.pairs.forEach(([f, g], idx) => {
    const fUp = res.fAbove[idx] === sign > 0;
    orders.push(fUp ? [f, g, 1] : [g, f, 1]);
    aboveV.set(f * N + g, fUp);
    aboveV.set(g * N + f, !fUp);
  });

  // Unassigned folded creases get their assignment from the solved order.
  const EAout = EA.map((a, e) => {
    if (a !== 'U') return a;
    const [f1, f2] = G.EF[e];
    const lo = Math.min(f1, f2);
    const hi = Math.max(f1, f2);
    const loAboveFF = (aboveV.get(lo * N + hi) ?? false) === sign > 0;
    // Flat-Folder: value 2 (lo higher along +z) with lo unflipped means M.
    return (loAboveFF === !Ff[lo] ? 'M' : 'V') as Assign;
  });

  const out: Crease[] = G.EV.map(([a, b], e) => {
    const src = creases[newest[e]];
    const c: Crease = { a: G.V[a], b: G.V[b], as: EAout[e], step: EAout[e] === 'B' ? -1 : src.step };
    if (EAout[e] === 'F') {
      const pre = G.EL[e].map((l) => creases[l].pre).filter(Boolean).pop();
      if (pre) c.pre = pre;
    }
    const tag = G.EL[e].map((l) => creases[l].tag).filter(Boolean).pop();
    if (tag) c.tag = tag;
    return c;
  });

  return {
    sheet: prev.sheet,
    creases: loose.length ? [...out, ...loose] : out,
    V: G.V,
    EV: G.EV,
    EA: EAout,
    FV: G.FV,
    EF: G.EF,
    Vf,
    up,
    orders,
    z: stackRanks(N, orders),
    tags: prev.tags,
    colourUp: prev.colourUp,
    step: prev.step,
    history: prev.history,
    ...(removed.length ? { removed } : {}),
  };
}

/**
 * Drops the faces that lie in cut-away regions, and every piece that is no
 * longer joined to the anchor's piece (it fell off when the paper was cut).
 * Pieces that fall off are added to `removed`, so later rebuilds drop them too.
 */
function prune(G: CPGraph, removed: Vec2[][], anchor: Vec2): CPGraph {
  const inner = G.FV.map((F) => interiorPoint(F.map((v) => G.V[v])));
  const keep = inner.map((p) => !removed.some((poly) => pointInPolygon(p, poly)));
  let start = G.FV.findIndex((F, f) => keep[f] && pointInOrOn(anchor, F.map((v) => G.V[v])));
  if (start < 0) start = keep.indexOf(true);
  if (start < 0) throw new FoldError('the cut removes all of the paper');
  const reach = new Array<boolean>(G.FV.length).fill(false);
  const faceEdges: number[][] = G.FV.map(() => []);
  G.EF.forEach((F, e) => F.forEach((f) => faceEdges[f].push(e)));
  const stack = [start];
  reach[start] = true;
  while (stack.length) {
    const f = stack.pop()!;
    for (const e of faceEdges[f])
      for (const g of G.EF[e])
        if (!reach[g] && keep[g]) {
          reach[g] = true;
          stack.push(g);
        }
  }
  G.FV.forEach((F, f) => {
    if (keep[f] && !reach[f]) removed.push(F.map((v) => G.V[v]));
  });
  const fMap = new Map<number, number>();
  const FV: number[][] = [];
  G.FV.forEach((F, f) => {
    if (reach[f]) {
      fMap.set(f, FV.length);
      FV.push(F);
    }
  });
  const eKeep = G.EF.map((F) => F.some((f) => fMap.has(f)));
  const vMap = new Map<number, number>();
  const V: Vec2[] = [];
  const useV = (v: number) => {
    if (!vMap.has(v)) {
      vMap.set(v, V.length);
      V.push(G.V[v]);
    }
    return vMap.get(v)!;
  };
  const EV: [number, number][] = [];
  const EL: number[][] = [];
  const EF: number[][] = [];
  G.EV.forEach(([a, b], e) => {
    if (!eKeep[e]) return;
    EV.push([useV(a), useV(b)]);
    EL.push(G.EL[e]);
    EF.push(G.EF[e].filter((f) => fMap.has(f)).map((f) => fMap.get(f)!));
  });
  return { V, EV, EL, FV: FV.map((F) => F.map(useV)), EF };
}

function composeFrame(frame: Affine, T: Affine): Affine {
  return [
    frame[0] * T[0] + frame[2] * T[1],
    frame[1] * T[0] + frame[3] * T[1],
    frame[0] * T[2] + frame[2] * T[3],
    frame[1] * T[2] + frame[3] * T[3],
    frame[0] * T[4] + frame[2] * T[5] + frame[4],
    frame[1] * T[4] + frame[3] * T[5] + frame[5],
  ];
}

const fmtP = (p: Vec2) => `${p[0].toFixed(3)}, ${p[1].toFixed(3)}`;

/** Every face must keep its shape when folded; otherwise the creases do not fold flat somewhere. */
function checkRigid(V: Vec2[], Vf: Vec2[], FV: number[][], EV: [number, number][], EA: Assign[], step?: number): void {
  for (const F of FV) {
    const p0 = V[F[0]];
    const q0 = Vf[F[0]];
    for (let a = 1; a < F.length; a++) {
      for (const b of [0, a - 1]) {
        const dp = dist(V[F[a]], V[F[b]]);
        const dq = dist(Vf[F[a]], Vf[F[b]]);
        if (Math.abs(dp - dq) > 1e-6 || Math.abs(dist(V[F[a]], p0) - dist(Vf[F[a]], q0)) > 1e-6) {
          const VK = kawasaki(V, EV, EA);
          let worst = -1;
          VK.forEach((k, v) => {
            if (k > 1e-6 && (worst < 0 || k > VK[worst])) worst = v;
          });
          const where = worst >= 0 ? ` at the paper point (${fmtP(V[worst])})` : '';
          throw new FoldError(`the creases do not fold flat${where}: the paper would tear or stretch`, step);
        }
      }
    }
  }
}

/** Stacking ranks from pairwise orders (a topological sort; cycles are broken at the lowest face). */
export function stackRanks(n: number, orders: [number, number, 1][]): number[] {
  const below: number[][] = Array.from({ length: n }, () => []);
  const indeg = new Array<number>(n).fill(0);
  for (const [f, g] of orders) {
    // f above g: g must come before f.
    below[g].push(f);
    indeg[f]++;
  }
  const z = new Array<number>(n).fill(-1);
  const queue: number[] = [];
  for (let f = 0; f < n; f++) if (!indeg[f]) queue.push(f);
  let r = 0;
  const done = new Array<boolean>(n).fill(false);
  while (r < n) {
    if (!queue.length) {
      // A cycle: release the unplaced face with the fewest remaining faces below.
      let pick = -1;
      for (let f = 0; f < n; f++) if (!done[f] && (pick < 0 || indeg[f] < indeg[pick])) pick = f;
      queue.push(pick);
      indeg[pick] = 0;
    }
    const f = queue.shift()!;
    if (done[f]) continue;
    done[f] = true;
    z[f] = r++;
    for (const g of below[f]) if (--indeg[g] === 0 && !done[g]) queue.push(g);
  }
  return z;
}

/** A copy of the state with other tags (states are immutable). */
export const withTags = (s: FlatState, tags: FlatState['tags']): FlatState => ({ ...s, tags });

/** A copy with every folded point mapped by an isometry (turn over, rotate). */
export function mapFrame(s: FlatState, m: Affine): FlatState {
  const flip = detA(m) < 0;
  const N = s.FV.length;
  const n: FlatState = {
    ...s,
    Vf: s.Vf.map((p) => applyA(m, p)),
    up: flip ? s.up.map((u) => !u) : s.up,
    orders: flip ? s.orders.map(([f, g]) => [g, f, 1] as [number, number, 1]) : s.orders,
  };
  n.z = flip ? stackRanks(N, n.orders) : s.z;
  return n;
}

/** A triangle mesh of the faces (fan triangulation; faces of a crease pattern on a convex sheet are convex). */
export interface FaceMesh {
  /** Three vertex indices (into state.V / state.Vf) per triangle. */
  tris: Uint32Array;
  /** The face of every triangle. */
  faceOf: Uint32Array;
}

const meshCache = new WeakMap<FlatState, FaceMesh>();

export function faceMesh(s: FlatState): FaceMesh {
  const hit = meshCache.get(s);
  if (hit) return hit;
  const tris: number[] = [];
  const faceOf: number[] = [];
  s.FV.forEach((F, f) => {
    // Skip vertices with a straight angle so the fan has no zero-area triangles.
    const P = F.filter((v, i) => {
      const a = s.V[F[(i + F.length - 1) % F.length]];
      const b = s.V[v];
      const c = s.V[F[(i + 1) % F.length]];
      return Math.abs(cross(sub(b, a), sub(c, b))) > 1e-12;
    });
    for (let i = 1; i + 1 < P.length; i++) {
      tris.push(P[0], P[i], P[i + 1]);
      faceOf.push(f);
    }
  });
  const m = { tris: Uint32Array.from(tris), faceOf: Uint32Array.from(faceOf) };
  meshCache.set(s, m);
  return m;
}
