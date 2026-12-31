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
  composeA,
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
import { SHEET_GAP, sheetOf } from './sheet';
import { type Assign, type Crease, FoldError, type FlatState, type PaperDef, type Piece, type Vec2 } from './types';

/** Whether a counter-clockwise polygon is convex (collinear corners allowed). */
function isConvexCcw(P: Vec2[]): boolean {
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], c = P[(i + 2) % P.length];
    if (cross(sub(b, a), sub(c, b)) < -1e-12) return false;
  }
  return true;
}

/**
 * Seams that cut a counter-clockwise simple polygon into convex pieces: at a reflex corner the
 * incoming edge is extended into the polygon until it meets the boundary, the polygon is split
 * there, and both parts are cut again until none has a reflex corner. A zigzag of squares is
 * cut along the rows it is drawn from.
 */
export function convexSeams(P: Vec2[], depth = 0): [Vec2, Vec2][] {
  const n = P.length;
  const reflex = P.findIndex((b, i) => cross(sub(b, P[(i + n - 1) % n]), sub(P[(i + 1) % n], b)) < -1e-12);
  if (reflex < 0 || depth > 2 * n) return [];
  const a = P[(reflex + n - 1) % n], b = P[reflex];
  const d = sub(b, a);
  // The nearest boundary point along the ray b + t·d, t > 0, on an edge not touching b.
  let best = Infinity;
  let hitEdge = -1;
  for (let k = 0; k < n; k++) {
    if (k === reflex || (k + 1) % n === reflex) continue;
    const p = P[k], q = P[(k + 1) % n];
    const e = sub(q, p);
    const den = cross(d, e);
    if (Math.abs(den) < 1e-15) continue;
    const w = sub(p, b);
    const t = cross(w, e) / den;
    const u = cross(w, d) / den;
    if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) {
      best = t;
      hitEdge = k;
    }
  }
  if (hitEdge < 0) return [];
  const hit: Vec2 = [b[0] + d[0] * best, b[1] + d[1] * best];
  // Split into the ring from b to the hit point and the ring from the hit point back to b.
  const atVertex = (q: Vec2) => P.findIndex((r) => dist(r, q) < 1e-9);
  const hv = atVertex(hit);
  const ringA: Vec2[] = [b];
  for (let k = (reflex + 1) % n; ; k = (k + 1) % n) {
    if (k === hv) break;
    ringA.push(P[k]);
    if (k === hitEdge && hv < 0) break;
  }
  ringA.push(hit);
  const ringB: Vec2[] = [hit];
  const startB = hv >= 0 ? (hv + 1) % n : (hitEdge + 1) % n;
  for (let k = startB; k !== reflex; k = (k + 1) % n) ringB.push(P[k]);
  ringB.push(b);
  return [[b, hit], ...convexSeams(ringA, depth + 1), ...convexSeams(ringB, depth + 1)];
}

export function initialState(paper: PaperDef): FlatState {
  if (paper.sheets?.length) return initialSheets(paper);
  const sheet = sheetOf(paper);
  const ccw = area(sheet) < 0 ? [...sheet].reverse() : sheet;
  const flat = flatSheet(paper, ccw);
  if (isConvexCcw(ccw)) return flat;
  // The engine's faces are convex: a non-convex sheet starts cut into convex pieces by flat
  // seams that are not drawn (as weave's), and every fold keeps the pieces convex.
  const seams: Crease[] = convexSeams(ccw).map(([a, b]) => ({ a, b, as: 'F', step: -1, seam: true }));
  return rebuild(flat, [...flat.creases, ...seams], { anchor: interiorPoint(ccw), step: 0 });
}

function flatSheet(paper: PaperDef, ccw: Vec2[]): FlatState {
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

/** Separating-axis test: do two convex polygons overlap with positive area? */
function convexPolysOverlap(A: Vec2[], B: Vec2[]): boolean {
  for (const P of [A, B])
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const q = P[(i + 1) % P.length];
      const n: Vec2 = [q[1] - p[1], p[0] - q[0]];
      const proj = (Q: Vec2[]) => Q.map((v) => n[0] * v[0] + n[1] * v[1]);
      const a = proj(A);
      const b = proj(B);
      if (Math.max(...a) <= Math.min(...b) + 1e-9 || Math.max(...b) <= Math.min(...a) + 1e-9) return false;
    }
  return true;
}

/** The start of a multi-sheet model: every sheet flat where its `at` and `rotate` put it, later sheets above earlier ones where they overlap. */
function initialSheets(paper: PaperDef): FlatState {
  const defs = paper.sheets!;
  const pieces: Piece[] = [];
  const V: Vec2[] = [];
  const Vf: Vec2[] = [];
  const EV: [number, number][] = [];
  const EF: number[][] = [];
  const FV: number[][] = [];
  const creases: Crease[] = [];
  const placed: Vec2[][] = [];
  defs.forEach((d, k) => {
    const local0 = sheetOf({ ...paper, shape: d.shape, ratio: d.ratio, polygon: d.polygon });
    const local = area(local0) < 0 ? [...local0].reverse() : local0;
    const outline = local.map((p): Vec2 => [p[0] + k * SHEET_GAP, p[1]]);
    const t = ((d.rotate ?? 0) * Math.PI) / 180;
    const at = d.at ?? [k * SHEET_GAP, 0];
    const place = (p: Vec2): Vec2 => [at[0] + p[0] * Math.cos(t) - p[1] * Math.sin(t), at[1] + p[0] * Math.sin(t) + p[1] * Math.cos(t)];
    const base = V.length;
    const n = outline.length;
    outline.forEach((p, i) => {
      V.push(p);
      Vf.push(place(local[i]));
      EV.push([base + i, base + ((i + 1) % n)]);
      EF.push([k]);
      creases.push({ a: p, b: outline[(i + 1) % n], as: 'B', step: -1 });
    });
    FV.push(outline.map((_, i) => base + i));
    placed.push(local.map(place));
    pieces.push({ outline, ...(d.front ? { front: d.front } : {}), ...(d.back ? { back: d.back } : {}) });
  });
  const orders: [number, number, 1][] = [];
  for (let f = 0; f < placed.length; f++) for (let g = f + 1; g < placed.length; g++) if (convexPolysOverlap(placed[f], placed[g])) orders.push([g, f, 1]);
  return {
    sheet: pieces[0].outline,
    pieces,
    creases,
    V,
    EV,
    EA: EV.map(() => 'B'),
    FV,
    EF,
    Vf,
    up: FV.map(() => true),
    orders,
    z: stackRanks(FV.length, orders),
    tags: {},
    colourUp: paper.start === 'colour-up',
    step: 0,
    history: [],
  };
}

/** The sheet of a multi-sheet state that holds a paper point (0 for one sheet or a point on none). */
export function pieceAt(s: FlatState, p: Vec2): number {
  if (!s.pieces) return 0;
  const k = s.pieces.findIndex((pc) => pointInOrOn(p, pc.outline));
  return k < 0 ? 0 : k;
}

/** The colour tokens of face f: its sheet's own colours in a multi-sheet model, else the model's. */
export function faceTokens(s: FlatState, f: number, front: string, back: string): [string, string] {
  if (!s.pieces) return [front, back];
  const pc = s.pieces[pieceAt(s, interiorPoint(paperPoly(s, f)))];
  return [pc.front ?? front, pc.back ?? back];
}

/** Edge e is a weave seam (flat, not drawn): the state's creases list its edges in order. */
export const isSeam = (s: FlatState, e: number): boolean => s.creases[e]?.seam === true && s.EA[e] === 'F';

/** A paper point inside face f. */
export const interiorPaperOf = (s: FlatState, f: number): Vec2 => interiorPoint(paperPoly(s, f));

/** Every outline of the paper: the sheets of a multi-sheet state, or the one sheet. */
export const outlines = (s: FlatState): Vec2[][] => s.pieces?.map((p) => p.outline) ?? [s.sheet];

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
  /** Move the sheet that holds the paper point `at` by the map `T` after alignment (weave). */
  move?: { at: Vec2; T: Affine };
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

/** Whether rebuild solves the layer order incrementally (a switch for tests that compare with the full solve). */
export const INCREMENTAL = { on: true };

/**
 * The order of a pair of faces that the fold keeps (+1: f above g, -1: below, 0: not known), for
 * the incremental layer solve. Faces split by a new crease inherit their parent's order.
 * - Two faces that lie where their parts of the parent faces lay keep their parents' order.
 * - Two faces that moved by the same rigid motion keep it too, reversed when the motion turns them
 *   over, but only where the fold's preference says the same (the two halves of a reverse fold
 *   share their motion in the folded frame but turn in opposite directions, and there the
 *   preference differs) and neither face borders a face that moved otherwise.
 */
function knownOrder(ctx: RebuildContext, G: CPGraph, Vf: Vec2[], pref?: (f: number, g: number) => number): (f: number, g: number) => number {
  const prevAff = faceAffines(ctx.prev);
  const motion = G.FV.map((F, f) => {
    if (ctx.parent[f] < 0 || !ctx.moved[f]) return null;
    const P = F.map((v) => G.V[v]);
    const [i, j, k] = spanning(P);
    const M = composeA(affineFrom([P[i], P[j], P[k]], [Vf[F[i]], Vf[F[j]], Vf[F[k]]]), invertA(prevAff[ctx.parent[f]]));
    return { key: M.map((x) => Math.round(x * 1e6)).join(','), flip: detA(M) < 0 };
  });
  // A moved face next to a face that moved differently (or not at all) across an older crease (one
  // that an earlier fold made and this one opens or turns) sits between the groups: the
  // constraints across that crease tie orders of both groups together, so its pairs stay free and
  // those constraints are read. Across the new crease (both faces split from one parent face) the
  // constraints always hold a pair from both groups, which is free.
  const edge = G.FV.map(() => false);
  for (const F of ctx.EF) {
    if (F.length < 2) continue;
    const [f, g] = F;
    if (ctx.parent[f] === ctx.parent[g]) continue;
    if (ctx.moved[f] !== ctx.moved[g] || (motion[f] && motion[g] && motion[f]!.key !== motion[g]!.key)) {
      edge[f] = true;
      edge[g] = true;
    }
  }
  const N = ctx.prev.FV.length;
  return (f, g) => {
    const pf = ctx.parent[f];
    const pg = ctx.parent[g];
    if (pf < 0 || pg < 0 || pf === pg || ctx.moved[f] !== ctx.moved[g]) return 0;
    const v = ctx.prevAbove.get(pf * N + pg);
    if (v === undefined) return 0;
    const old = v ? 1 : -1;
    if (!ctx.moved[f]) return old;
    const mf = motion[f]!;
    const mg = motion[g]!;
    if (mf.key !== mg.key || edge[f] || edge[g] || !pref) return 0;
    const o = mf.flip ? -old : old;
    return pref(f, g) === o ? o : 0;
  };
}

export function rebuild(prev: FlatState, creases: Crease[], opt: RebuildOptions): FlatState {
  const removed = [...(prev.removed ?? []), ...(opt.removed ?? [])];
  creases = snapEnds(creases);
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
  if (removed.length) G = prune(G, removed, opt.anchor, prev.pieces);
  const newest = G.EL.map((ls) => ls.reduce((m, i) => (i > m ? i : m), -1));
  // The newest source line on an edge wins, except that the sheet's boundary always stays a boundary.
  const EA: Assign[] = G.EL.map((ls, e) => (ls.some((i) => creases[i].as === 'B') ? 'B' : creases[newest[e]].as));
  // A non-boundary edge on the outside of the sheet cannot happen; an edge with one face that is not B is a crease ending in the void.
  G.EF.forEach((F, e) => {
    if (F.length < 2 && EA[e] !== 'B') EA[e] = 'B';
  });
  const { Vf: VfFF, Ff, comp } = foldComponents(G, EA);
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
  const T0 = isometry(VfFF[F[i]], VfFF[F[j]], q0, q1, ffo !== oldo);
  // Each separate sheet keeps its own place: the anchor's sheet by the anchor, every other by the
  // alignment that leaves most of its paper where it was.
  const compT = new Map<number, Affine>([[comp[af], T0]]);
  const prevAffA = faceAffines(prev);
  for (let f = 0; f < G.FV.length; f++) if (!compT.has(comp[f])) compT.set(comp[f], restingAlignment(G, VfFF, comp, comp[f], parent, prevAffA));
  if (opt.frame) for (const [c, T] of compT) compT.set(c, [...composeFrame(opt.frame, T)] as Affine);
  if (opt.move) {
    const mf = G.FV.findIndex((Fm) => pointInOrOn(opt.move!.at, Fm.map((v) => G.V[v])));
    if (mf >= 0) compT.set(comp[mf], composeA(opt.move.T, compT.get(comp[mf])!));
  }
  const vComp = new Array<number>(G.V.length).fill(comp[af]);
  G.FV.forEach((Fv, f) => Fv.forEach((v) => (vComp[v] = comp[f])));
  const Vf = VfFF.map((p, v) => applyA(compT.get(vComp[v])!, p));
  // The turn of each face as the viewer sees it: Flat-Folder's flip, mirrored where its sheet's map mirrors.
  const Ffv = Ff.map((fl, f) => fl !== detA(compT.get(comp[f])!) < 0);
  const up = Ffv.map((fl) => !fl);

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
  const prefFG = pref ? (f: number, g: number) => pref(f, g, ctx) : undefined;
  // Nothing folded: no two faces overlap, so there is no layer order to solve.
  const res = EA.every((a) => a === 'B' || a === 'F') && !prev.pieces ? { ok: true as const, pairs: [] as [number, number][], fAbove: [] as boolean[] } : solveLayers(G.EV, EA, G.EF, G.FV, Vf, Ffv, prefFG, INCREMENTAL.on ? knownOrder(ctx, G, Vf, prefFG) : undefined);
  if (!res.ok) {
    const where = res.faces.length ? ` near (${fmtP(Vf[G.FV[res.faces[0]][0]])})` : '';
    throw new FoldError(`${res.reason}${where}: the paper would have to pass through itself`, opt.step);
  }
  const orders: [number, number, 1][] = [];
  const N = G.FV.length;
  const aboveV = new Map<number, boolean>();
  res.pairs.forEach(([f, g], idx) => {
    const fUp = res.fAbove[idx];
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
    const loAbove = aboveV.get(lo * N + hi) ?? false;
    // Flat-Folder: value 2 (lo higher along +z) with lo unflipped means M.
    return (loAbove === !Ffv[lo] ? 'M' : 'V') as Assign;
  });

  const out: Crease[] = G.EV.map(([a, b], e) => {
    const src = creases[newest[e]];
    const c: Crease = { a: G.V[a], b: G.V[b], as: EAout[e], step: EAout[e] === 'B' ? -1 : src.step };
    if (EAout[e] === 'F') {
      const pre = G.EL[e].map((l) => creases[l].pre).filter(Boolean).pop();
      if (pre) c.pre = pre;
    }
    // Every tag of the lines on this edge stays: the newest as `tag`, the rest in `tags`.
    const all = [...new Set(G.EL[e].flatMap((l) => [...(creases[l].tags ?? []), ...(creases[l].tag ? [creases[l].tag!] : [])]))];
    if (all.length) c.tag = all.pop();
    if (all.length) c.tags = all;
    if (EAout[e] === 'F' && G.EL[e].every((l) => creases[l].seam)) c.seam = true;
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
    ...(prev.pieces ? { pieces: prev.pieces } : {}),
    ...(removed.length ? { removed } : {}),
  };
}

/**
 * Drops the faces that lie in cut-away regions, and every piece that is no
 * longer joined to the anchor's piece (it fell off when the paper was cut).
 * Pieces that fall off are added to `removed`, so later rebuilds drop them too.
 */
function prune(G: CPGraph, removed: Vec2[][], anchor: Vec2, pieces?: Piece[]): CPGraph {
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
  // Every other sheet of a multi-sheet model stays too: the piece of it that holds its largest face.
  for (const pc of pieces ?? []) {
    let best = -1;
    let bestA = 0;
    G.FV.forEach((F, f) => {
      if (!keep[f] || !pointInOrOn(inner[f], pc.outline)) return;
      const a = Math.abs(area(F.map((v) => G.V[v])));
      if (a > bestA) {
        bestA = a;
        best = f;
      }
    });
    if (best >= 0 && !reach[best]) {
      reach[best] = true;
      stack.push(best);
    }
  }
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

/** Crease ends closer than this to an earlier end are moved onto it: a fold line computed a hair off a vertex would leave a sliver edge. */
const SNAP = 1e-7;

function snapEnds(creases: Crease[]): Crease[] {
  const seen: Vec2[] = [];
  const snap = (p: Vec2): Vec2 => {
    for (const q of seen) if (Math.abs(q[0] - p[0]) < SNAP && Math.abs(q[1] - p[1]) < SNAP) return q;
    seen.push(p);
    return p;
  };
  let changed = false;
  const out = creases.map((c) => {
    const a = snap(c.a);
    const b = snap(c.b);
    if (a === c.a && b === c.b) return c;
    changed = true;
    return { ...c, a, b };
  });
  return changed ? out.filter((c) => c.a !== c.b) : creases;
}

/** Folds every separate piece of the crease pattern on its own (Flat-Folder folds the piece of face 0 only). */
function foldComponents(G: CPGraph, EA: Assign[]): { Vf: Vec2[]; Ff: boolean[]; comp: number[] } {
  const comp = new Array<number>(G.FV.length).fill(-1);
  const faceEdges: number[][] = G.FV.map(() => []);
  G.EF.forEach((F, e) =>
    F.forEach((f) => {
      // An edge without a face is a sliver the planar graph could not close (two vertices a hair apart).
      if (!faceEdges[f]) throw new FoldError(`the crease pattern has a sliver at the paper point (${fmtP(G.V[G.EV[e][0]])}) that no face closes`);
      faceEdges[f].push(e);
    }),
  );
  let nc = 0;
  for (let f0 = 0; f0 < G.FV.length; f0++) {
    if (comp[f0] >= 0) continue;
    const stack = [f0];
    comp[f0] = nc;
    while (stack.length) {
      const f = stack.pop()!;
      for (const e of faceEdges[f]) for (const g of G.EF[e]) if (comp[g] < 0) {
        comp[g] = nc;
        stack.push(g);
      }
    }
    nc++;
  }
  if (nc === 1) return { ...foldVertices(G.V, G.FV, G.EV, EA), comp };
  const Vf: Vec2[] = G.V.map((p) => [p[0], p[1]]);
  const Ff = new Array<boolean>(G.FV.length).fill(false);
  for (let c = 0; c < nc; c++) {
    const faces = G.FV.map((_, f) => f).filter((f) => comp[f] === c);
    const vMap = new Map<number, number>();
    const Vc: Vec2[] = [];
    for (const f of faces) for (const v of G.FV[f]) if (!vMap.has(v)) {
      vMap.set(v, Vc.length);
      Vc.push(G.V[v]);
    }
    const EVc: [number, number][] = [];
    const EAc: Assign[] = [];
    G.EV.forEach(([a, b], e) => {
      if (vMap.has(a) && vMap.has(b) && G.EF[e].some((f) => comp[f] === c)) {
        EVc.push([vMap.get(a)!, vMap.get(b)!]);
        EAc.push(EA[e]);
      }
    });
    const r = foldVertices(Vc, faces.map((f) => G.FV[f].map((v) => vMap.get(v)!)), EVc, EAc);
    for (const [v, i] of vMap) Vf[v] = r.Vf[i];
    faces.forEach((f, i) => (Ff[f] = r.Ff[i]));
  }
  return { Vf, Ff, comp };
}

/**
 * The map that puts a separate sheet back where it lay: of the alignments that keep one of its
 * faces in place, the one that keeps the most paper where it was (the part a fold moves is the
 * smaller one, and a sheet no fold touched keeps every face).
 */
function restingAlignment(G: CPGraph, VfFF: Vec2[], comp: number[], c: number, parent: number[], prevAff: Affine[]): Affine {
  const faces = G.FV.map((_, f) => f).filter((f) => comp[f] === c);
  const tried = new Set<string>();
  let best: Affine | null = null;
  let bestScore = -1;
  for (const f of faces) {
    const P = G.FV[f].map((v) => G.V[v]);
    const [i, j, k] = spanning(P);
    const A = prevAff[parent[f]];
    if (!A) continue;
    const q0 = applyA(A, P[i]);
    const q1 = applyA(A, P[j]);
    const q2 = applyA(A, P[k]);
    const Fv = G.FV[f];
    const ffo = Math.sign(cross(sub(VfFF[Fv[j]], VfFF[Fv[i]]), sub(VfFF[Fv[k]], VfFF[Fv[i]])));
    const oldo = Math.sign(cross(sub(q1, q0), sub(q2, q0)));
    const T = isometry(VfFF[Fv[i]], VfFF[Fv[j]], q0, q1, ffo !== oldo);
    const key = T.map((x) => x.toFixed(5)).join(',');
    if (tried.has(key)) continue;
    tried.add(key);
    let score = 0;
    for (const g of faces) {
      const B = prevAff[parent[g]];
      if (B && G.FV[g].every((v) => dist(applyA(T, VfFF[v]), applyA(B, G.V[v])) < 1e-6)) score += Math.abs(area(G.FV[g].map((v) => G.V[v])));
    }
    if (score > bestScore + 1e-12) {
      bestScore = score;
      best = T;
    }
  }
  return best ?? [1, 0, 0, 1, 0, 0];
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

/** Whether a crease carries a tag, as its newest one or as an older one of the same edge. */
export const creaseHas = (c: Crease, tag: string): boolean => c.tag === tag || !!c.tags?.includes(tag);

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
