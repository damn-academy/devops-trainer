// Applies operations to a flat state (contract §5). Every fold ends in
// state.rebuild: new crease segments are added in paper coordinates, the
// crease pattern folds itself, and the layer order is solved with a
// preference per pair. The simple folds follow Arkin, Bender, Demaine et al.,
// "When can you fold a map?" (2004): the moving part is the top layer under
// the moving point and every layer hinged to it, reflected across the line
// and placed above (valley) or below (mountain) the stationary stack.

import { bi, type Bi } from '../../../core/i18n';
import {
  type Affine,
  add,
  area,
  applyA,
  bbox,
  clipConvex,
  clipLineToConvex,
  dist,
  EPS,
  interiorPoint,
  intersectConvex,
  type Line,
  lineThrough,
  mid,
  mul,
  near,
  segDistance,
  perp,
  pointInOrOn,
  pointInPolygon,
  reflect,
  side,
  sub,
  unit,
} from '../geom';
import { reverseSide } from '../collide';
import { clipToSilhouette, flapFaces, innerPaper, paperPoint, resolveLine, resolvePoint, withLineSnap } from '../resolve';
import { faceAtPaper, facesAt, faceAffines, foldedPoly, foldedToPaper, interiorPaperOf, isFolded, mapFrame, paperPoly, paperToFolded, pieceAt, rebuild, type RebuildContext, type RebuildOptions } from '../state';
import { type Assign, type CollapseStack, type CreaseSpec, type Crease, FoldError, type FlatState, type LayerSel, type LineRef, type Mark, type PointRef, type Op, type OpPlan, type Tag, type Vec2 } from '../types';

export interface Applied {
  state: FlatState;
  plan: OpPlan;
}

const N = (s: FlatState) => s.FV.length;

// ── Moving sets ───────────────────────────────────────────────────────────

/** Faces with a part strictly on the moving side (sign) of the line. */
const hasPart = (s: FlatState, f: number, l: Line, sg: number) => foldedPoly(s, f).some((q) => side(l, q) * sg > 1e-9);

/**
 * The faces that move: the seeds and every face hinged to them on the moving
 * side (adjacent through an edge that has a part on the moving side).
 */
export function closure(s: FlatState, l: Line, sg: number, seeds: number[]): Set<number> {
  const out = new Set<number>();
  const stack = seeds.filter((f) => hasPart(s, f, l, sg));
  for (const f of stack) out.add(f);
  const faceEdges: number[][] = s.FV.map(() => []);
  s.EF.forEach((F, e) => F.forEach((f) => faceEdges[f].push(e)));
  while (stack.length) {
    const f = stack.pop()!;
    for (const e of faceEdges[f]) {
      const F = s.EF[e];
      if (F.length < 2) continue;
      const g = F[0] === f ? F[1] : F[0];
      if (out.has(g)) continue;
      const [a, b] = s.EV[e];
      if (side(l, s.Vf[a]) * sg > 1e-9 || side(l, s.Vf[b]) * sg > 1e-9) {
        out.add(g);
        stack.push(g);
      }
    }
  }
  return out;
}

/** The seed faces of a layer selection at the moving point (`pp`: its paper point, when it names one). */
function seedsFor(s: FlatState, q: Vec2, layers: LayerSel | undefined, l: Line, sg: number, pp?: Vec2): number[] {
  if (layers === 'all') {
    const all: number[] = [];
    for (let f = 0; f < N(s); f++) if (hasPart(s, f, l, sg)) all.push(f);
    return all;
  }
  if (layers && typeof layers === 'object' && 'flap' in layers) return flapFaces(s, layers.flap).filter((f) => hasPart(s, f, l, sg));
  if (layers === 'flap') return flapSeeds(s, q, l, sg, pp);
  if (layers === 'stack') {
    const stack = facesAt(s, q, false).filter((f) => hasPart(s, f, l, sg));
    if (!stack.length) throw new FoldError(`there is no paper under the moving point (${q[0].toFixed(3)}, ${q[1].toFixed(3)})`);
    return stack;
  }
  let at = facesAt(s, q).filter((f) => hasPart(s, f, l, sg));
  if (!at.length) at = facesAt(s, q, false).filter((f) => hasPart(s, f, l, sg));
  if (!at.length) throw new FoldError(`there is no paper under the moving point (${q[0].toFixed(3)}, ${q[1].toFixed(3)})`);
  if (layers && typeof layers === 'object' && 'behind' in layers) return [at[at.length - 1]];
  if (layers && typeof layers === 'object' && 'top' in layers) {
    // A corner or a point on a crease lies on its own face's boundary, where the topmost face at
    // the folded point may be another layer that only touches it there. When that face is not the
    // point's own face, the stack is read just inside the own face (P11, R-P11-1). A point inside
    // its face keeps the top n layers at that place.
    const own = pp ? facesAt(s, q, false).find((f) => hasPart(s, f, l, sg) && pointInOrOn(pp, paperPoly(s, f), 1e-7)) : undefined;
    if (own === undefined || own === at[0] || distToPoly(pp!, paperPoly(s, own)) > 1e-7) return at.slice(0, layers.top);
    // The stack is read just inside the own face, next to the point.
    const poly = paperPoly(s, own);
    const c = poly.reduce((m, p) => [m[0] + p[0] / poly.length, m[1] + p[1] / poly.length] as Vec2, [0, 0] as Vec2);
    const inner: Vec2 = [pp![0] + (c[0] - pp![0]) * 1e-3, pp![1] + (c[1] - pp![1]) * 1e-3];
    const qi = applyA(faceAffines(s)[own], inner);
    const near = facesAt(s, qi).filter((f) => hasPart(s, f, l, sg));
    const list = near.includes(own) ? near : [...near, own].sort((a, b) => s.z[b] - s.z[a]);
    return list.slice(0, layers.top);
  }
  if (layers && typeof layers === 'object' && 'bottom' in layers) return at.slice(-layers.bottom);
  if (pp) {
    // A paper point names its own layer: the topmost face that holds it (a corner lies on its face's boundary).
    const own = facesAt(s, q, false).filter((f) => hasPart(s, f, l, sg) && pointInOrOn(pp, paperPoly(s, f), 1e-7));
    if (own.length) return [own[0]];
  }
  return [at[0]];
}

/**
 * The seeds of a single flap: every face that holds the moving paper point (a flap tip lies
 * on all the layers of its flap), or the top layer at the moving point.
 */
function flapSeeds(s: FlatState, q: Vec2, l: Line, sg: number, pp?: Vec2): number[] {
  const at = facesAt(s, q, false).filter((f) => hasPart(s, f, l, sg));
  if (!at.length) throw new FoldError(`there is no paper under the moving point (${q[0].toFixed(3)}, ${q[1].toFixed(3)})`);
  if (pp) {
    const own = at.filter((f) => pointInOrOn(pp, paperPoly(s, f), 1e-7));
    if (own.length) return own;
  }
  return [at[0]];
}

// ── Crease placement ──────────────────────────────────────────────────────

/** The fold line's segments over the moving faces, in paper coordinates, with the face each lies on. */
function creaseSegments(s: FlatState, l: Line, moving: Set<number>): { f: number; a: Vec2; b: Vec2; fa: Vec2; fb: Vec2 }[] {
  const out: { f: number; a: Vec2; b: Vec2; fa: Vec2; fb: Vec2 }[] = [];
  const aff = faceAffines(s);
  for (const f of moving) {
    const poly = foldedPoly(s, f);
    const seg = clipLineToConvex(l, poly);
    if (!seg || dist(seg[0], seg[1]) < 1e-9) continue;
    const crosses = poly.some((q) => side(l, q) > 1e-9) && poly.some((q) => side(l, q) < -1e-9);
    if (!crosses) {
      // The line runs along an edge of the face: a crease only if the face across it stays.
      const e = edgeAlong(s, f, seg);
      if (e < 0) continue;
      const F = s.EF[e];
      if (F.length < 2) continue;
      const g = F[0] === f ? F[1] : F[0];
      if (moving.has(g)) continue;
    }
    const inv = invertAff(aff[f]);
    out.push({ f, a: applyA(inv, seg[0]), b: applyA(inv, seg[1]), fa: seg[0], fb: seg[1] });
  }
  return out;
}

function edgeAlong(s: FlatState, f: number, seg: [Vec2, Vec2]): number {
  const F = s.FV[f];
  for (let i = 0; i < F.length; i++) {
    const a = F[i];
    const b = F[(i + 1) % F.length];
    const ln = lineThrough(s.Vf[a], s.Vf[b]);
    if (Math.abs(side(ln, seg[0])) < 1e-7 && Math.abs(side(ln, seg[1])) < 1e-7) {
      const e = s.EV.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
      if (e >= 0) return e;
    }
  }
  return -1;
}

function invertAff(m: Affine): Affine {
  const d = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / d;
  const b = -m[1] / d;
  const c = -m[2] / d;
  const dd = m[0] / d;
  return [a, b, c, dd, -(a * m[4] + c * m[5]), -(b * m[4] + dd * m[5])];
}

/** A paper point of the part that stays: inside a face, on the stationary side of the line. */
function anchorFor(s: FlatState, l: Line, sg: number, moving: Set<number>): Vec2 {
  let best: Vec2 | null = null;
  let bestA = 0;
  // With several sheets the anchor lies on the sheet being folded: a folded sheet that is not
  // the anchor's could otherwise come to rest on either half, both covering the same area.
  const pieces = s.pieces ? new Set([...moving].map((f) => pieceAt(s, interiorPaperOf(s, f)))) : null;
  for (let f = 0; f < N(s); f++) {
    if (pieces?.size && !pieces.has(pieceAt(s, interiorPaperOf(s, f)))) continue;
    const poly = foldedPoly(s, f);
    const keep = moving.has(f) ? clipConvex(poly, l, sg > 0 ? -1 : 1) : poly;
    if (keep.length < 3) continue;
    const a = Math.abs(area(keep));
    if (a > bestA + 1e-12) {
      bestA = a;
      best = foldedToPaper(s, f, interiorPoint(keep));
    }
  }
  if (!best) throw new FoldError('nothing stays in place: the fold line does not cross the paper');
  return best;
}

/** The assignment that makes face f fold toward the viewer (valley) or away (mountain). */
/** Every layer at a point (strictly inside faces, else touching), that reaches the moving side. */
function allAt(s: FlatState, q: Vec2, l: Line, sg: number): number[] {
  let at = facesAt(s, q).filter((f) => hasPart(s, f, l, sg));
  if (!at.length) at = facesAt(s, q, false).filter((f) => hasPart(s, f, l, sg));
  return at;
}

const assignFor = (s: FlatState, f: number, kind: 'valley' | 'mountain'): 'M' | 'V' => (s.up[f] === (kind === 'valley') ? 'V' : 'M');

/** Did the new face move (its parent moved and it lay on the moving side)? */
function movedFaces(ctx: RebuildContext, l: Line, sg: number, moving: Set<number>): boolean[] {
  return ctx.parent.map((p, f) => moving.has(p) && side(l, paperToFolded(ctx.prev, ctx.inner[f])) * sg > 0);
}

function oldOrder(ctx: RebuildContext, pf: number, pg: number): number {
  if (pf === pg) return 0;
  const v = ctx.prevAbove.get(pf * N(ctx.prev) + pg);
  return v === undefined ? 0 : v ? 1 : -1;
}

// ── Marks ─────────────────────────────────────────────────────────────────

function extent(segs: { fa: Vec2; fb: Vec2 }[], l: Line): [Vec2, Vec2] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const sg of segs)
    for (const q of [sg.fa, sg.fb]) {
      const t = (q[0] - l.p[0]) * l.d[0] + (q[1] - l.p[1]) * l.d[1];
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
  if (!(hi > lo)) return null;
  return [add(l.p, mul(l.d, lo)), add(l.p, mul(l.d, hi))];
}

function arrowMarks(from: Vec2, l: Line, symbol: Mark['symbol'], label: Bi): Mark {
  const to = reflect(l, from);
  return { symbol, a: from, b: to, bend: side(l, from) > 0 ? -1 : 1, label };
}

const LABELS = {
  valleyLine: bi('Линия долины: здесь бумага сгибается к вам, а складка остаётся впадиной.', 'Valley line: the paper folds toward you here, and the crease forms a trough.'),
  mountainLine: bi('Линия горы: здесь бумага сгибается от вас, а складка остаётся гребнем.', 'Mountain line: the paper folds away from you here, and the crease forms a ridge.'),
  arrowValley: bi('Стрелка складки долиной: эта часть ложится поверх, к вам.', 'Valley fold arrow: this part folds over, toward you.'),
  arrowMountain: bi('Стрелка складки горой: эта часть уходит назад, за бумагу.', 'Mountain fold arrow: this part folds behind, away from you.'),
  foldUnfold: bi('Сложите и разверните: на бумаге останется линия складки.', 'Fold and unfold: the paper keeps a crease line.'),
  turnOver: bi('Переверните модель на другую сторону.', 'Turn the model over.'),
  rotate: bi('Поверните модель в плоскости стола на указанный угол.', 'Rotate the model on the table by the angle shown.'),
  push: bi('Надавите здесь: слои уходят внутрь.', 'Push here: the layers go inside.'),
  open: bi('Раскройте слои в направлении стрелки.', 'Open the layers in the direction of the arrow.'),
  landmark: bi('Опорная точка: сюда совмещается складка.', 'Landmark: the fold lines up with this point.'),
};

// ── Generic fold by a line ────────────────────────────────────────────────

interface LineFold {
  line: Line;
  sg: number;
  moving: Set<number>;
  segs: ReturnType<typeof creaseSegments>;
  anchor: Vec2;
  q: Vec2;
}

function prepareLineFold(s: FlatState, lineRef: LineRef, movingRef: PointRef, layers: LayerSel | undefined, allAtPoint = false): LineFold {
  const line = resolveLine(s, lineRef);
  const q = resolvePoint(s, movingRef);
  const d = side(line, q);
  if (Math.abs(d) < 1e-9) throw new FoldError('the moving point lies on the fold line, so it is not clear which side moves');
  const sg = Math.sign(d);
  const seeds = allAtPoint ? allAt(s, q, line, sg) : seedsFor(s, q, layers, line, sg, paperPoint(s, movingRef));
  if (!seeds.length) throw new FoldError('no layer under the moving point reaches the fold line side that moves');
  // A single flap takes only what is hinged to it; layers of other flaps between its layers move out of its way (simpleFold).
  let moving = layers === 'flap' ? closure(s, line, sg, seeds) : sandwiched(s, line, sg, closure(s, line, sg, seeds), seeds);
  if (layers === 'page') moving = withCover(s, line, sg, moving);
  const segs = creaseSegments(s, line, moving);
  if (!segs.length) throw new FoldError('the fold line does not cross the layers that move');
  const anchor = anchorFor(s, line, sg, moving);
  return { line, sg, moving, segs, anchor, q };
}

/**
 * A book fold turns a whole page: every layer that lies over a moving layer on the
 * moving side would block it, so it turns too, with everything hinged to it.
 */
function withCover(s: FlatState, line: Line, sg: number, moving: Set<number>): Set<number> {
  const part = (f: number) => clipConvex(foldedPoly(s, f), line, sg as 1 | -1);
  for (let round = 0; round < 16; round++) {
    const mv = [...moving].map((f) => ({ f, P: part(f) })).filter((x) => x.P.length >= 3);
    const add: number[] = [];
    for (let f = 0; f < s.FV.length; f++) {
      if (moving.has(f)) continue;
      const P = part(f);
      if (P.length < 3 || Math.abs(area(P)) < 1e-9) continue;
      if (mv.some((m) => s.z[f] > s.z[m.f] && Math.abs(area(intersectConvex(P, m.P))) > 1e-9)) add.push(f);
    }
    if (!add.length) return moving;
    const seeds = [...moving, ...add];
    moving = sandwiched(s, line, sg, closure(s, line, sg, seeds), seeds);
  }
  return moving;
}

/**
 * A layer that the fold line crosses and that lies between two moving layers on
 * the moving side cannot stay: the layers above and below it close on it like a
 * book. It folds with them (with everything hinged to it), as a hand folds a flap
 * with the layers tucked inside it.
 */
function sandwiched(s: FlatState, line: Line, sg: number, moving: Set<number>, seeds: number[]): Set<number> {
  const part = (f: number) => clipConvex(foldedPoly(s, f), line, sg as 1 | -1);
  for (let round = 0; round < 8; round++) {
    const mv = [...moving].map((f) => ({ f, P: part(f) })).filter((x) => x.P.length >= 3);
    const add: number[] = [];
    for (let f = 0; f < s.FV.length; f++) {
      if (moving.has(f)) continue;
      const P = part(f);
      if (P.length < 3 || Math.abs(area(P)) < 1e-9) continue;
      const Q = clipConvex(foldedPoly(s, f), line, -sg as 1 | -1);
      if (Q.length < 3 || Math.abs(area(Q)) < 1e-9) continue; // the line does not cross f
      let above = false;
      let below = false;
      for (const m of mv) {
        const I = intersectConvex(P, m.P);
        if (I.length < 3 || Math.abs(area(I)) < 1e-9) continue;
        if (s.z[m.f] > s.z[f]) above = true;
        else below = true;
      }
      if (above && below) add.push(f);
    }
    if (!add.length) return moving;
    moving = closure(s, line, sg, [...seeds, ...moving, ...add]);
  }
  return moving;
}

function tagNewCrease(s: FlatState, name: string | undefined, segs: { a: Vec2; b: Vec2 }[], line: [Vec2, Vec2] | null): Record<string, Tag> {
  if (!name) return s.tags;
  return { ...s.tags, [name]: { kind: 'crease', segs: segs.map((x) => [x.a, x.b] as [Vec2, Vec2]), line: line ?? [segs[0].a, segs[0].b] } };
}

function finish(s: FlatState, next: FlatState, stepIdx: number, anchor: Vec2, tags: Record<string, Tag>): FlatState {
  return { ...next, tags, step: s.step, history: [...s.history, { step: stepIdx, anchor }] };
}

function simpleFold(s: FlatState, op: Extract<Op, { op: 'valley' | 'mountain' | 'foldUnfold' }>, stepIdx: number): Applied {
  const kind: 'valley' | 'mountain' = op.op === 'foldUnfold' ? (op.as ?? 'valley') : op.op;
  const lf = prepareLineFold(s, op.line, op.moving, op.layers);
  const pre = op.op === 'foldUnfold';
  if ((op.from || op.to) && !pre) throw new FoldError('from/to: only a fold-and-unfold can crease part of a line; a flat fold goes across the whole flap');
  if (op.from || op.to) {
    // Crease only between the two points (a precrease of a segment, as in twists).
    const t = (q: Vec2) => (q[0] - lf.line.p[0]) * lf.line.d[0] + (q[1] - lf.line.p[1]) * lf.line.d[1];
    const ta = op.from ? t(resolvePoint(s, op.from)) : -Infinity;
    const tb = op.to ? t(resolvePoint(s, op.to)) : Infinity;
    const lo = Math.min(ta, tb);
    const hi = Math.max(ta, tb);
    const aff = faceAffines(s);
    lf.segs = lf.segs.flatMap((x) => {
      const u = t(x.fa);
      const v = t(x.fb);
      const a = Math.max(Math.min(u, v), lo);
      const b = Math.min(Math.max(u, v), hi);
      if (b - a < 1e-9) return [];
      const fa = add(lf.line.p, mul(lf.line.d, a));
      const fb = add(lf.line.p, mul(lf.line.d, b));
      const inv = invertAff(aff[x.f]);
      return [{ f: x.f, a: applyA(inv, fa), b: applyA(inv, fb), fa, fb }];
    });
    if (!lf.segs.length) throw new FoldError('from/to: the segment does not cross the paper that moves');
  }
  if (pre) {
    // A precrease along a crease that is already folded changes nothing there (and must not flatten it).
    lf.segs = lf.segs.filter((x) => {
      const e = edgeAlong(s, x.f, [x.fa, x.fb]);
      return e < 0 || !isFolded(s.EA[e]);
    });
    if (!lf.segs.length) throw new FoldError('the precrease lies on creases that are already folded');
  }
  const under = op.under ? new Set(flapFaces(s, op.under)) : null;
  if (under && !under.size) throw new FoldError(`under: no flap is tagged '${op.under}'`);
  const underTop = under ? Math.max(...[...under].map((f) => s.z[f])) : 0;
  const wish = stackWishes(s, op.stacks, stepIdx);
  const added: Crease[] = lf.segs.map((x) => {
    // Turning a flap over a crease that is already folded (a page turned like a book) opens that crease.
    const along = pre ? -1 : edgeAlong(s, x.f, [x.fa, x.fb]);
    if (along >= 0 && isFolded(s.EA[along])) return { a: x.a, b: x.b, as: 'F' as Assign, step: stepIdx, tag: op.name };
    const as = assignFor(s, x.f, kind);
    return pre ? { a: x.a, b: x.b, as: 'F' as Assign, pre: as, step: stepIdx, tag: op.name } : { a: x.a, b: x.b, as, step: stepIdx, tag: op.name };
  });
  const dir = kind === 'valley' ? 1 : -1;
  let movedIdx: boolean[] = [];
  const opts: RebuildOptions = {
    anchor: lf.anchor,
    step: stepIdx,
    prefer: (f, g, ctx) => {
      if (!movedIdx.length) movedIdx = pre ? ctx.parent.map(() => false) : movedFaces(ctx, lf.line, lf.sg, lf.moving);
      const mf = movedIdx[f];
      const mg = movedIdx[g];
      const pf = ctx.parent[f];
      const pg = ctx.parent[g];
      const wished = wish.get(pf * N(s) + pg);
      if (wished !== undefined) return wished;
      if (mf && mg) return -oldOrder(ctx, pf, pg);
      if (mf !== mg) {
        if (under) {
          // Tucked: directly beneath the flap, above everything the flap lies on.
          const other = mf ? pg : pf;
          const otherAbove = under.has(other) || ctx.prev.z[other] > underTop;
          return mf ? (otherAbove ? -1 : 1) : otherAbove ? 1 : -1;
        }
        return mf ? dir : -dir;
      }
      return oldOrder(ctx, pf, pg);
    },
  };
  // A flap whose layers hold other flaps between them cannot turn rigidly: the other flaps move aside (solver animation).
  let swung = op.layers === 'flap' && blockedFlap(s, lf.line, lf.sg, lf.moving, dir);
  const next = op.layers === 'flap' ? flapRebuild(s, added, lf.moving, opts, () => (swung = true)) : rebuild(s, [...s.creases, ...added], opts);
  // A strip threaded through a loop of another sheet closes a ring of layers: split the crossings.
  const seamed = wish.size && s.pieces ? seamCrossings(next, lf.anchor, stepIdx) : next;
  const ext = extent(lf.segs, lf.line);
  const tags = tagNewCrease(s, op.name, lf.segs, ext);
  const from = movingFrom(s, lf);
  const marks: Mark[] = [];
  if (ext) marks.push({ symbol: kind === 'valley' ? 'valley-line' : 'mountain-line', a: ext[0], b: ext[1], label: kind === 'valley' ? LABELS.valleyLine : LABELS.mountainLine });
  marks.push(arrowMarks(from, lf.line, pre ? 'arrow-fold-unfold' : kind === 'valley' ? 'arrow-valley' : 'arrow-mountain', pre ? LABELS.foldUnfold : kind === 'valley' ? LABELS.arrowValley : LABELS.arrowMountain));
  const moved = movedAfter(s, seamed, lf);
  // A fold of the top layers that ends between other layers (a mountain tuck of the top layer
  // behind itself, R-NYF-5) cannot turn rigidly: it would pass through the layers it ends above.
  const tucked = !pre && moved.length > 0 && ['inside', 'mixed'].includes(reverseSide(seamed, moved));
  return {
    state: finish(s, seamed, stepIdx, lf.anchor, tags),
    plan: {
      marks,
      // A tuck slides the moving part beneath a flap that lies on top of it: a rigid
      // turn would pass through that flap, so the solver animates it (hands lift the flap).
      anim: { kind: under || wish.size || swung || tucked ? 'solver' : 'rigid', axis: ext ?? [lf.line.p, add(lf.line.p, lf.line.d)], moving: moved, dir, angle: pre ? 0 : 180, back: pre },
      words: pre ? bi('Сложите и разверните', 'Fold and unfold') : kind === 'valley' ? bi('Сложите долиной', 'Valley fold') : bi('Сложите горой', 'Mountain fold'),
    },
  };
}

/**
 * Does another layer lie between two layers of the moving part, or over it on the side it
 * turns to (above for a valley fold, `dir` 1; beneath for a mountain fold), where they overlap
 * on the moving side? Then the flap cannot turn rigidly: the other layers move aside.
 */
function blockedFlap(s: FlatState, line: Line, sg: number, moving: Set<number>, dir: number): boolean {
  const part = (f: number) => clipConvex(foldedPoly(s, f), line, sg as 1 | -1);
  const mv = [...moving].map((f) => ({ f, P: part(f) })).filter((x) => x.P.length >= 3);
  for (let f = 0; f < N(s); f++) {
    if (moving.has(f)) continue;
    const P = foldedPoly(s, f);
    let above = false;
    let below = false;
    for (const m of mv) {
      const I = intersectConvex(P, m.P);
      if (I.length < 3 || Math.abs(area(I)) < 1e-9) continue;
      if (s.z[m.f] > s.z[f]) above = true;
      else below = true;
    }
    if ((above && below) || (dir > 0 ? below : above)) return true;
  }
  return false;
}

/**
 * Folds a single flap of a collapsed base (layers: 'flap'). In a base whose flaps all lie on
 * one axis, the collapse may stack one flap's layers around the other flaps, so the flap
 * alone cannot turn while the rest keeps its layers. A folder swings the other flaps out of
 * the way first: every crease keeps its line and stays folded, but the creases outside the
 * flap may change direction (the other flaps turn round about their hinges), and the layer
 * order is solved again, as close to the old one as the fold allows.
 */
function flapRebuild(s: FlatState, added: Crease[], moving: Set<number>, opts: RebuildOptions, onSwing: () => void): FlatState {
  try {
    return rebuild(s, [...s.creases, ...added], opts);
  } catch (e) {
    if (!(e instanceof FoldError)) throw e;
    onSwing();
    const free = s.creases.map((c, e2) => {
      const F = e2 < s.EF.length ? s.EF[e2] : [];
      return F.length === 2 && isFolded(c.as) && !(moving.has(F[0]) && moving.has(F[1])) ? { ...c, as: 'U' as Assign } : c;
    });
    try {
      return rebuild(s, [...free, ...added], opts);
    } catch {
      throw e;
    }
  }
}

/** The point the arrow starts from: the moving point, or the farthest point of the moving part. */
function movingFrom(s: FlatState, lf: LineFold): Vec2 {
  let best = lf.q;
  let bd = Math.abs(side(lf.line, lf.q));
  for (const f of lf.moving)
    for (const q of foldedPoly(s, f)) {
      const d = side(lf.line, q) * lf.sg;
      if (d > bd + 1e-9) {
        bd = d;
        best = q;
      }
    }
  // Prefer the given point when it is a real landmark (a corner): arrows read from it.
  return Math.abs(side(lf.line, lf.q)) > 0.25 * bd ? lf.q : best;
}

/** The faces of the new state that moved (for rigid animation). */
function movedAfter(prev: FlatState, next: FlatState, lf: LineFold): number[] {
  const out: number[] = [];
  for (let f = 0; f < next.FV.length; f++) {
    const ip = innerPaper(next, f);
    const before = paperToFolded(prev, ip);
    const after = applyA(faceAffines(next)[f], ip);
    if (side(lf.line, before) * lf.sg > 0 && !near(before, after, 1e-6)) out.push(f);
  }
  return out;
}

// ── Composite folds by a line ─────────────────────────────────────────────

type Pref = (f: number, g: number, ctx: RebuildContext) => number;

/** Fold with unassigned creases along a line through every layer of the flap at the moving point. */
function reverseFold(s: FlatState, op: Extract<Op, { op: 'insideReverse' | 'outsideReverse' | 'sink' }>, stepIdx: number): Applied {
  const layers: LayerSel | undefined = 'flap' in op && op.flap ? { flap: op.flap } : undefined;
  // A paper point names one flap (its own layer and what is hinged to it); a folded-frame point takes every layer there.
  const own = !layers && paperPoint(s, op.moving) !== undefined;
  const lf = prepareLineFold(s, op.line, op.moving, layers, !layers && !own);
  if (layers) restrictToFlap(s, lf, flapFaces(s, (op as { flap?: string }).flap!));
  else if (own && op.op !== 'sink') withFlapPartner(s, lf);
  const inside = op.op === 'insideReverse' || (op.op === 'sink' && op.mode === 'open') || (op.op === 'sink' && op.mode === 'closed');
  const added: Crease[] = lf.segs.map((x) => ({ a: x.a, b: x.b, as: 'U' as Assign, step: stepIdx, tag: 'name' in op ? op.name : undefined }));
  // Existing folded creases inside the moving part turn over with it: their assignment is solved again.
  // In a reverse fold this includes the moving part of the flap's spine, which turns inside out.
  added.push(...insideCreases(s, lf, stepIdx, 'U', undefined, op.op !== 'sink'));
  // Inner side of each moving face: the faces above the middle of the flap turn their moved part down.
  const ranks = [...lf.moving].sort((a, b) => s.z[a] - s.z[b]);
  const midRank = (ranks.length - 1) / 2;
  const upper = new Set(ranks.filter((_, i) => i > midRank));
  // The flap is a stack: upper layers U1..Uk above lower layers L1..Lm. An inside reverse turns
  // the moved parts in between: U1..Uk, m(Uk)..m(U1), m(Lm)..m(L1), L1..Lm (each half reverses its
  // order as it turns over, the front half stays above the back half). An outside reverse wraps
  // them round: m(Uk)..m(U1), U1..Uk, L1..Lm, m(L1)..m(Lm). Faces outside the flap keep their order.
  let movedIdx: boolean[] = [];
  const prefer: Pref = (f, g, ctx) => {
    if (!movedIdx.length) movedIdx = movedFaces(ctx, lf.line, lf.sg, lf.moving);
    const pf = ctx.parent[f];
    const pg = ctx.parent[g];
    const mf = movedIdx[f];
    const mg = movedIdx[g];
    if (!lf.moving.has(pf) || !lf.moving.has(pg) || (!mf && !mg)) return oldOrder(ctx, pf, pg);
    const uf = upper.has(pf);
    const ug = upper.has(pg);
    if (mf && mg) {
      if (uf !== ug) return uf ? 1 : -1;
      return -oldOrder(ctx, pf, pg);
    }
    // One moved piece m and one stationary face t.
    const [m, um, ut] = mf ? [f, uf, ug] : [g, ug, uf];
    const above = inside ? (!um && !ut ? true : um && ut ? false : um) : um;
    const v = above ? 1 : -1;
    return m === f ? v : -v;
  };
  const next = rebuild(s, [...s.creases, ...added], { anchor: lf.anchor, step: stepIdx, prefer });
  const ext = extent(lf.segs, lf.line);
  const tags = tagNewCrease(s, 'name' in op ? op.name : undefined, lf.segs, ext);
  const from = movingFrom(s, lf);
  const symbol = op.op === 'insideReverse' ? 'inside-reverse' : op.op === 'outsideReverse' ? 'outside-reverse' : op.mode === 'open' ? 'sink-open' : 'sink-closed';
  const marks: Mark[] = [];
  if (ext) marks.push({ symbol: 'mountain-line', a: ext[0], b: ext[1], label: LABELS.mountainLine });
  if (ext) marks.push({ symbol: 'valley-line', a: ext[0], b: ext[1], label: bi('Складка проходит через все слои клапана.', 'The crease goes through every layer of the flap.') });
  marks.push({ ...arrowMarks(from, lf.line, op.op === 'outsideReverse' ? 'arrow-mountain' : 'arrow-push', LABELS.push), symbol });
  const words =
    op.op === 'insideReverse'
      ? bi('Выверните внутрь', 'Inside-reverse fold')
      : op.op === 'outsideReverse'
        ? bi('Выверните наружу', 'Outside-reverse fold')
        : op.mode === 'open'
          ? bi('Утопите (открытое утапливание)', 'Open sink')
          : bi('Утопите (закрытое утапливание)', 'Closed sink');
  const state = finish(s, next, stepIdx, lf.anchor, tags);
  const moved = movedAfter(s, next, lf);
  if (op.op !== 'sink' && moved.length) {
    // An inside reverse puts the moved pieces between the layers of the flap, an outside reverse
    // wraps them around it. A line that allows neither gives a plain fold of the flap, which the
    // diagram must not call a reverse fold.
    const want = op.op === 'insideReverse' ? 'inside' : 'outside';
    const got = reverseSide(state, moved);
    if (got !== want) {
      const where = got === 'mixed' ? 'lie partly inside and partly outside the other layers' : got === 'folded' ? 'all lie on one side of the other layers, as in a plain fold of the flap' : `lie ${got} the other layers`;
      throw new FoldError(`this is not an ${want === 'inside' ? 'inside' : 'outside'} reverse fold: with this line the moved pieces ${where}`, stepIdx);
    }
  }
  return {
    state,
    plan: { marks, anim: { kind: op.op === 'sink' && op.mode === 'closed' ? 'crossfade' : 'solver', axis: ext ?? undefined, moving: moved, dir: 1 }, words },
  };
}

/**
 * A reverse fold goes through every layer of the flap. A paper point names its own
 * layer, and the closure on the moving side finds the layers hinged to it there; the
 * other half of a flap doubled over (a triangle folded in half, a strip folded
 * lengthwise) is joined to it only at the far spine, so it is missing. When the
 * moving set holds a single layer at the point, the layers there that share a folded
 * edge with it join the fold (R-NYF-6: the colour change at a two-layer tip).
 */
function withFlapPartner(s: FlatState, lf: LineFold): void {
  const at = allAt(s, lf.q, lf.line, lf.sg);
  const mine = at.filter((f) => lf.moving.has(f));
  if (mine.length !== 1 || at.length < 2) return;
  const partners = at.filter(
    (g) => !lf.moving.has(g) && s.EF.some((F, e) => F.length === 2 && isFolded(s.EA[e]) && ((F[0] === g && lf.moving.has(F[1])) || (F[1] === g && lf.moving.has(F[0])))),
  );
  if (!partners.length) return;
  const seeds = [...lf.moving, ...partners];
  const moving = sandwiched(s, lf.line, lf.sg, closure(s, lf.line, lf.sg, seeds), seeds);
  const segs = creaseSegments(s, lf.line, moving);
  if (!segs.length) return;
  lf.moving = moving;
  lf.segs = segs;
  lf.anchor = anchorFor(s, lf.line, lf.sg, moving);
}

/**
 * A fold of one tagged flap: the crease crosses only that flap. The moving set
 * keeps the flap's faces and the faces joined to them without passing through
 * a face outside the flap's outline (the body that joins two legs).
 */
function restrictToFlap(s: FlatState, lf: LineFold, flap: number[]): void {
  const inFlap = new Set(flap);
  const outline = flap.map((f) => foldedPoly(s, f));
  const within = (f: number) => {
    const c = interiorPoint(foldedPoly(s, f));
    return outline.some((poly) => pointInOrOn(c, poly, 1e-7));
  };
  const keep = new Set<number>();
  const stack = [...lf.moving].filter((f) => inFlap.has(f));
  for (const f of stack) keep.add(f);
  while (stack.length) {
    const f = stack.pop()!;
    s.EF.forEach((F) => {
      if (F.length < 2 || !F.includes(f)) return;
      const g = F[0] === f ? F[1] : F[0];
      if (keep.has(g) || !lf.moving.has(g) || !within(g)) return;
      keep.add(g);
      stack.push(g);
    });
  }
  if (!keep.size) throw new FoldError('the fold line does not cross the tagged flap');
  lf.moving = keep;
  lf.segs = creaseSegments(s, lf.line, keep);
  if (!lf.segs.length) throw new FoldError('the fold line does not cross the tagged flap');
}

/** Folded creases between two moving faces that lie on the moving side: they are solved again. */
function insideCreases(s: FlatState, lf: LineFold, stepIdx: number, as: Assign = 'U', filter?: (f: number, g: number) => boolean, clip = false): Crease[] {
  const out: Crease[] = [];
  s.EV.forEach(([a, b], e) => {
    const F = s.EF[e];
    if (F.length < 2 || !isFolded(s.EA[e])) return;
    if (!lf.moving.has(F[0]) || !lf.moving.has(F[1])) return;
    const sa = side(lf.line, s.Vf[a]) * lf.sg;
    const sb = side(lf.line, s.Vf[b]) * lf.sg;
    if (clip && ((sa > 1e-9 && sb < -1e-9) || (sb > 1e-9 && sa < -1e-9))) {
      // A folded edge that crosses the line (the spine of a reversed flap): its part on the
      // moving side turns over with the flap, so its direction is solved again.
      if (filter && !filter(F[0], F[1])) return;
      const t = sa / (sa - sb);
      const x: Vec2 = [s.V[a][0] + (s.V[b][0] - s.V[a][0]) * t, s.V[a][1] + (s.V[b][1] - s.V[a][1]) * t];
      out.push({ a: sa > 0 ? s.V[a] : s.V[b], b: x, as, step: stepIdx });
      return;
    }
    if (sa < -1e-9 || sb < -1e-9 || (sa < 1e-9 && sb < 1e-9)) return;
    if (filter && !filter(F[0], F[1])) return;
    // Only the part on the moving side.
    let pa = s.V[a];
    let pb = s.V[b];
    if (sa < 1e-9 || sb < 1e-9) {
      /* the edge touches the line at one end: whole edge is on the moving side */
    }
    out.push({ a: pa, b: pb, as, step: stepIdx });
    pa = pb;
  });
  return out;
}

function squashFold(s: FlatState, op: Extract<Op, { op: 'squash' }>, stepIdx: number): Applied {
  // The flap: the top layer under the point and every layer hinged to it beyond the squash line.
  const lf = prepareLineFold(s, op.line, op.moving, op.layers);
  const fromBack = !!op.layers && typeof op.layers === 'object' && ('bottom' in op.layers || 'behind' in op.layers);
  const added: Crease[] = lf.segs.map((x) => ({ a: x.a, b: x.b, as: 'U' as Assign, step: stepIdx, tag: op.name }));
  // The flap opens: the folded edges that join its upper half to its lower half lie flat afterwards.
  const ranks = [...lf.moving].sort((a, b) => s.z[a] - s.z[b]);
  const midRank = (ranks.length - 1) / 2;
  const upper = new Set(ranks.filter((_, i) => i > midRank));
  added.push(...insideCreases(s, lf, stepIdx, 'F', (f, g) => upper.has(f) !== upper.has(g)));
  // The hinge: edges that join the flap to the rest of the model; a squash may turn it over.
  const hinge: Crease[] = [];
  const hingeUpper: boolean[] = [];
  s.EV.forEach(([a, b], e) => {
    const F = s.EF[e];
    if (F.length < 2 || s.EA[e] === 'B') return;
    if (lf.moving.has(F[0]) === lf.moving.has(F[1])) return;
    hinge.push({ a: s.V[a], b: s.V[b], as: 'U', step: stepIdx });
    hingeUpper.push(upper.has(lf.moving.has(F[0]) ? F[0] : F[1]));
  });
  // Layers that overlapped before keep their order. Where the opened flap now lies on layers it did not
  // cover before, it lands on top of them, as the hand presses it down; the faces that changed place are the flap.
  const keep: Pref = (f, g, ctx) => {
    const o = oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
    if (o) return o;
    const mf = ctx.moved[f];
    const mg = ctx.moved[g];
    if (mf === mg) return 0;
    // A flap taken from the back is pressed flat behind the model.
    return mf === !fromBack ? 1 : -1;
  };
  const byMotion = squashByMotion(s, lf, stepIdx, fromBack, upper, op.name);
  const flatHinge = hinge.map((c) => ({ ...c, as: 'F' as Assign }));
  // A flap whose layers hang on different layers of the model: the lower layers swing over their
  // hinge, which opens flat, while the upper layers' hinge stays folded (or the other way round).
  const lowerFlat = hinge.map((c, i) => (hingeUpper[i] ? c : { ...c, as: 'F' as Assign }));
  const upperFlat = hinge.map((c, i) => (hingeUpper[i] ? { ...c, as: 'F' as Assign } : c));
  const next = byMotion ?? firstThatFolds(s, [added, [...added, ...hinge], [...added, ...flatHinge], [...added, ...lowerFlat], [...added, ...upperFlat]], lf.anchor, stepIdx, keep, [lf.line]).next;
  const ext = extent(lf.segs, lf.line);
  const from = movingFrom(s, lf);
  const marks: Mark[] = [];
  if (ext) marks.push({ symbol: 'valley-line', a: ext[0], b: ext[1], label: LABELS.valleyLine });
  marks.push({ symbol: 'squash', a: from, b: ext ? mid(ext[0], ext[1]) : reflect(lf.line, from), label: bi('Расплющите: раскройте клапан и прижмите его симметрично.', 'Squash: open the flap and press it flat, symmetrically.') });
  return {
    state: finish(s, next, stepIdx, lf.anchor, tagNewCrease(s, op.name, lf.segs, ext)),
    plan: { marks, anim: { kind: 'solver', moving: movedAfter(s, next, lf), dir: 1 }, words: bi('Расплющите', 'Squash fold') },
  };
}

/**
 * The squash as a hand makes it. The flap (its outer layers O, on the side the hand lifts it
 * from, and its inner layers I under the pocket) is lifted about its hinge line H, the line where
 * it is joined to the rest of the model, and pressed flat again with the pocket open. The outer
 * layers are joined round the inner ones (their hinge encloses the inner layers' hinge), so the
 * outer layers are the ones that go over H:
 *
 *   I on the hinge side of the squash line stays where it is;
 *   I on the spine side turns over the squash line (onto I's hinge side);
 *   O on the hinge side turns over H, so O's hinge opens (or folds again if it was open);
 *   O on the spine side turns over the squash line and then over H.
 *
 * The spine (the folded edges joining the outer layers to the inner ones) opens flat. The layer
 * order follows the motion: everything that moves was lifted off the model and lands on top of
 * what it covers (behind, for a squash from the back), except under a face of the model that lay
 * over the flap, which the flap opens beneath. A part that turned over once lies in reversed
 * order, a part that turned twice keeps its order, and on the far side of H the outer layers'
 * spine part, which ends outside, lies over their hinge part. Returns null when the flap is not
 * hinged along one line or the solved order cannot keep the order of the motion (another flap
 * folded over this one is in the way); the squash then falls back to trying crease sets.
 */
function squashByMotion(s: FlatState, lf: LineFold, stepIdx: number, fromBack: boolean, upper: Set<number>, name?: string): FlatState | null {
  // The layers that face the hand swing over the hinge: the upper half of the flap, or its lower half
  // for a squash from the back. When the paper around the flap does not let them (another flap lies
  // folded over this one), the other half swings instead.
  const front = new Set([...lf.moving].filter((f) => upper.has(f) !== fromBack));
  const back = new Set([...lf.moving].filter((f) => !front.has(f)));
  return squashAttempt(s, lf, stepIdx, fromBack, upper, front, name) ?? squashAttempt(s, lf, stepIdx, fromBack, upper, back, name);
}

function squashAttempt(s: FlatState, lf: LineFold, stepIdx: number, fromBack: boolean, upper: Set<number>, outer: Set<number>, name?: string): FlatState | null {
  const hingeEdges: number[] = [];
  s.EV.forEach((_, e) => {
    const F = s.EF[e];
    if (F.length < 2 || s.EA[e] === 'B') return;
    if (lf.moving.has(F[0]) !== lf.moving.has(F[1])) hingeEdges.push(e);
  });
  if (!hingeEdges.length) return null;
  const pts = hingeEdges.flatMap((e) => s.EV[e].map((v) => s.Vf[v]));
  let pa = pts[0];
  let pb = pts[0];
  for (const p of pts) for (const q of pts) if (dist(p, q) > dist(pa, pb)) [pa, pb] = [p, q];
  if (dist(pa, pb) < 1e-6) return null;
  const H = lineThrough(pa, pb);
  if (pts.some((p) => Math.abs(side(H, p)) > 1e-7)) return null;
  const added: Crease[] = lf.segs.map((x) => ({ a: x.a, b: x.b, as: 'U' as Assign, step: stepIdx, tag: name }));
  added.push(...insideCreases(s, lf, stepIdx, 'F', (f, g) => upper.has(f) !== upper.has(g)));
  for (const e of hingeEdges) {
    const F = s.EF[e];
    const fm = lf.moving.has(F[0]) ? F[0] : F[1];
    if (!outer.has(fm)) continue;
    const [a, b] = s.EV[e];
    added.push({ a: s.V[a], b: s.V[b], as: isFolded(s.EA[e]) ? 'F' : 'U', step: stepIdx });
  }
  // The model stays where it is: the anchor lies on a face outside the flap (lf.anchor may lie on
  // the flap's hinge side, which turns over H).
  const af = faceAtPaper(s, lf.anchor);
  let anchor = lf.anchor;
  if (af < 0 || lf.moving.has(af)) {
    const still = s.FV.findIndex((_, f) => !lf.moving.has(f));
    if (still < 0) return null;
    anchor = interiorPoint(paperPoly(s, still));
  }
  const aff = faceAffines(s);
  type Part = 'still' | 'Ih' | 'Is' | 'Oh' | 'Os';
  const turns: Record<Part, number> = { still: 0, Ih: 0, Is: 1, Oh: 1, Os: 2 };
  const partOf = (f: number, ctx: RebuildContext): Part => {
    const p = ctx.parent[f];
    if (!lf.moving.has(p)) return 'still';
    const spine = side(lf.line, applyA(aff[p], ctx.inner[f])) * lf.sg > 0;
    return outer.has(p) ? (spine ? 'Os' : 'Oh') : spine ? 'Is' : 'Ih';
  };
  const over = fromBack ? -1 : 1;
  // A face outside the flap that lay over it (on the hand's side) stays over every lifted part: the
  // flap opens beneath it. Every other face outside the flap ends up under the lifted parts.
  const covers = new Set<number>();
  for (const [f, g] of s.orders) {
    const [hi, lo] = over > 0 ? [f, g] : [g, f];
    if (!lf.moving.has(hi) && lf.moving.has(lo)) covers.add(hi);
  }
  const prefer: Pref = (f, g, ctx) => {
    const pf = partOf(f, ctx);
    const pg = partOf(g, ctx);
    const lifted = (x: Part) => x !== 'still' && x !== 'Ih';
    if (pf === pg) {
      const o = oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
      return turns[pf] % 2 ? -o : o;
    }
    if (lifted(pf) !== lifted(pg)) {
      const still = lifted(pf) ? g : f;
      const up = covers.has(ctx.parent[still]) ? -over : over;
      return lifted(pf) ? up : -up;
    }
    if (!lifted(pf)) return oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
    if ((pf === 'Os' && pg === 'Oh') || (pf === 'Is' && pg === 'Oh')) return over;
    if ((pg === 'Os' && pf === 'Oh') || (pg === 'Is' && pf === 'Oh')) return -over;
    return 0;
  };
  try {
    let seen: RebuildContext | null = null;
    const r = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => ((seen = ctx), prefer(f, g, ctx)) });
    // The motion is real only when the solved order keeps every preference it set.
    const ctx = seen as RebuildContext | null;
    if (ctx && r.orders.some(([f, g]) => prefer(f, g, ctx) < 0)) return null;
    return r;
  } catch {
    return null;
  }
}

// ── Collapse and its macros ───────────────────────────────────────────────

/** A crease spec turned into paper segments on the faces it crosses. */
function specSegments(s: FlatState, spec: CreaseSpec, stepIdx: number, defaultAs: Assign): Crease[] {
  if (!spec.line && !(spec.from && spec.to)) throw new FoldError('a crease of a collapse needs a line, or both from and to');
  const line = resolveLine(s, spec.line ?? { k: 'O1', p: spec.from!, q: spec.to! });
  const assign = spec.assign ?? spec.mv;
  let lo = -Infinity;
  let hi = Infinity;
  const from = spec.from ? resolvePoint(s, spec.from) : line.seg?.[0];
  const to = spec.to ? resolvePoint(s, spec.to) : line.seg?.[1];
  if (from && to && (spec.from || spec.to || line.seg)) {
    const t1 = (from[0] - line.p[0]) * line.d[0] + (from[1] - line.p[1]) * line.d[1];
    const t2 = (to[0] - line.p[0]) * line.d[0] + (to[1] - line.p[1]) * line.d[1];
    lo = Math.min(t1, t2);
    hi = Math.max(t1, t2);
  }
  let faces: number[];
  if (spec.side) {
    const q = resolvePoint(s, spec.side);
    const sg = Math.sign(side(line, q)) || 1;
    faces = [...closure(s, line, sg, seedsFor(s, q, spec.layers ?? 'top', line, sg))];
  } else if (spec.layers === undefined || spec.layers === 'all') {
    faces = s.FV.map((_, f) => f);
  } else {
    // The layers at the middle of the segment, from either side of the line: a crease along a
    // folded edge of the model has paper on one side only.
    const mq = from && to ? mid(from, to) : line.p;
    const at = (sg: number) => {
      try {
        return seedsFor(s, mq, spec.layers, line, sg);
      } catch {
        return [];
      }
    };
    faces = at(1).concat(at(-1));
    if (!faces.length) throw new FoldError(`there is no paper under the middle of the crease (${mq[0].toFixed(3)}, ${mq[1].toFixed(3)})`);
  }
  const aff = faceAffines(s);
  const out: Crease[] = [];
  for (const f of new Set(faces)) {
    const seg = clipLineToConvex(line, foldedPoly(s, f));
    if (!seg) continue;
    let [a, b] = seg;
    const ta = (a[0] - line.p[0]) * line.d[0] + (a[1] - line.p[1]) * line.d[1];
    const tb = (b[0] - line.p[0]) * line.d[0] + (b[1] - line.p[1]) * line.d[1];
    const ca = Math.max(Math.min(ta, tb), lo);
    const cb = Math.min(Math.max(ta, tb), hi);
    if (cb - ca < 1e-9) continue;
    a = add(line.p, mul(line.d, ca));
    b = add(line.p, mul(line.d, cb));
    const inv = invertAff(aff[f]);
    const as: Assign = assign ? (s.up[f] === (assign === 'V') ? 'V' : 'M') : defaultAs;
    out.push({ a: applyA(inv, a), b: applyA(inv, b), as, step: stepIdx });
  }
  return out;
}

function largestFacePoint(s: FlatState): Vec2 {
  let best = 0;
  let ba = -1;
  for (let f = 0; f < N(s); f++) {
    const a = Math.abs(area(paperPoly(s, f)));
    if (a > ba) {
      ba = a;
      best = f;
    }
  }
  return interiorPoint(paperPoly(s, best));
}

function collapseOp(s: FlatState, op: Extract<Op, { op: 'collapse' }>, stepIdx: number): Applied {
  let added: Crease[] = [];
  if (!op.creases && !op.cp && !op.flatten) throw new FoldError('collapse needs creases, a crease pattern (cp) or creases to flatten');
  if (op.creases === 'all-existing') {
    // Every precrease folds; the assignment it was made with is a preference, because a collapse may turn some over.
    added = s.creases.filter((c) => c.as === 'F').map((c) => ({ ...c, as: 'U' as Assign, step: stepIdx }));
  } else if (op.creases) {
    for (const spec of op.creases) added.push(...specSegments(s, spec, stepIdx, 'U').map((c) => inheritPre(s, c)));
  }
  // A designed crease pattern: paper segments with their assignment relative to the starting side.
  for (const c of op.cp?.creases ?? []) added.push({ a: c.a, b: c.b, as: c.assign, step: stepIdx });
  for (const spec of op.flatten ?? []) added.push(...specSegments(s, spec, stepIdx, 'F'));
  const anchor = op.fixed ? (paperPoint(s, op.fixed) ?? anchorAt(s, resolvePoint(s, op.fixed))) : largestFacePoint(s);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => preByCrease(ctx, f, g) || byStack(op.stack, ctx, f, g) || oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  const marks: Mark[] = added
    .filter((c) => c.as !== 'F')
    .map((c) => ({ symbol: c.as === 'M' ? 'mountain-line' : 'valley-line', a: paperToFolded(s, c.a), b: paperToFolded(s, c.b) }) as Mark);
  for (const p of op.pull ?? []) marks.push({ symbol: 'arrow-open', a: resolvePoint(s, p.from), b: resolvePoint(s, p.to), label: LABELS.open });
  const words = op.pull?.length ? bi('Потяните слои в стороны по стрелкам и прижмите', 'Pull the layers apart along the arrows and press flat') : bi('Сложите по намеченным линиям', 'Collapse along the creases');
  return {
    state: finish(s, next, stepIdx, anchor, s.tags),
    plan: { marks, anim: { kind: 'solver' }, words },
  };
}

/** The order the collapse's `stack` asks for between two new faces, from a paper point inside each. */
function byStack(stack: CollapseStack[] | undefined, ctx: RebuildContext, f: number, g: number): number {
  if (!stack) return 0;
  const inAny = (x: number, regions: Vec2[][]) => regions.some((r) => pointInPolygon(ctx.inner[x], r));
  for (const st of stack) {
    if (inAny(f, st.above) && inAny(g, st.below)) return 1;
    if (inAny(f, st.below) && inAny(g, st.above)) return -1;
  }
  return 0;
}

/** A new crease along a precrease keeps the assignment the precrease was made with (as a preference). */
function inheritPre(s: FlatState, c: Crease): Crease {
  if (c.as !== 'U') return c;
  const ln = lineThrough(c.a, c.b);
  const m = mid(c.a, c.b);
  for (const o of s.creases) {
    if (o.as !== 'F' || !o.pre) continue;
    if (Math.abs(side(ln, o.a)) > 1e-7 || Math.abs(side(ln, o.b)) > 1e-7) continue;
    const ol = lineThrough(o.a, o.b);
    const t = (x: Vec2) => (x[0] - o.a[0]) * ol.d[0] + (x[1] - o.a[1]) * ol.d[1];
    const tb = t(o.b);
    if (t(m) > Math.min(0, tb) - 1e-9 && t(m) < Math.max(0, tb) + 1e-9) return { ...c, pre: o.pre };
  }
  return c;
}

/** The order two faces adjacent across a precrease prefer, from the assignment the precrease was made with. */
function preByCrease(ctx: RebuildContext, f: number, g: number): number {
  const e = ctx.edgeBetween(f, g);
  if (e < 0) return 0;
  const pre = ctx.source[e]?.pre;
  if (!pre) return 0;
  // A valley seen from the side f shows the viewer brings g up toward the viewer.
  const gUp = ctx.up[f] === (pre === 'V');
  return gUp ? -1 : 1;
}

function anchorAt(s: FlatState, q: Vec2): Vec2 {
  const fs = facesAt(s, q);
  if (!fs.length) throw new FoldError('the fixed point of the collapse is not on the paper');
  return foldedToPaper(s, fs[fs.length - 1], q);
}

/**
 * Try crease sets in order; the first that folds flat wins. When a set fails
 * at a vertex because the creases there do not fold flat, the precreases at
 * that vertex that lie on one of the operation's lines are added one by one
 * (a petal fold carries its hinge through the layer behind, for example).
 */
function firstThatFolds(s: FlatState, sets: Crease[][], anchor: Vec2, stepIdx: number, prefer: Pref, lines: Line[] = []): { next: FlatState; added: Crease[] } {
  let err: unknown;
  const debug = typeof process !== 'undefined' && process.env?.FOLD_DEBUG;
  for (const base of sets) {
    let added = base;
    for (let round = 0; round < 6; round++) {
      try {
        return { next: rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer }), added };
      } catch (e) {
        if (debug) console.log('crease set failed:', (e as Error).message, added.length);
        err = e;
        const m = /paper point \(([-\d.]+), ([-\d.]+)\)/.exec((e as Error).message);
        if (!m || !lines.length) break;
        const X: Vec2 = [Number(m[1]), Number(m[2])];
        const have = (a: Vec2, b: Vec2) => added.some((c) => (near(c.a, a, 1e-6) && near(c.b, b, 1e-6)) || (near(c.a, b, 1e-6) && near(c.b, a, 1e-6)));
        const extra: Crease[] = [];
        s.EV.forEach(([a, b], ei) => {
          if (s.EA[ei] !== 'F') return;
          const pa = s.V[a];
          const pb = s.V[b];
          if (!near(pa, X, 2e-3) && !near(pb, X, 2e-3)) return;
          const fa = s.Vf[a];
          const fb = s.Vf[b];
          if (!lines.some((l) => Math.abs(side(l, fa)) < 1e-7 && Math.abs(side(l, fb)) < 1e-7)) return;
          if (have(pa, pb)) return;
          extra.push({ a: pa, b: pb, as: 'U', step: stepIdx });
        });
        if (!extra.length) break;
        added = [...added, ...extra];
      }
    }
  }
  throw err instanceof Error ? err : new FoldError('no crease set folds flat', stepIdx);
}

/** Faces reachable from the seeds through edges that have a part inside the region (an intersection of half-planes). */
function closureIn(s: FlatState, seeds: number[], planes: { l: Line; sg: number }[], edgeOk: (e: number) => boolean = () => true): Set<number> {
  const inside = (a: Vec2, b: Vec2): boolean => {
    let t0 = 0;
    let t1 = 1;
    for (const { l, sg } of planes) {
      const sa = side(l, a) * sg;
      const sb = side(l, b) * sg;
      if (sa <= 1e-9 && sb <= 1e-9) return false;
      if (sa < 1e-9 || sb < 1e-9) {
      const t = sa / (sa - sb);
        if (sa < sb) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
    }
    return t1 - t0 > 1e-6;
  };
  const faceIn = (f: number) => {
    let poly = foldedPoly(s, f);
    for (const { l, sg } of planes) poly = clipConvex(poly, l, sg > 0 ? 1 : -1);
    return poly.length >= 3 && Math.abs(area(poly)) > 1e-10;
  };
  const out = new Set(seeds.filter(faceIn));
  const stack = [...out];
  const faceEdges: number[][] = s.FV.map(() => []);
  s.EF.forEach((F, e) => F.forEach((f) => faceEdges[f].push(e)));
  while (stack.length) {
    const f = stack.pop()!;
    for (const e of faceEdges[f]) {
      const F = s.EF[e];
      if (F.length < 2) continue;
      const g = F[0] === f ? F[1] : F[0];
      if (out.has(g) || !edgeOk(e)) continue;
      const [a, b] = s.EV[e];
      if (inside(s.Vf[a], s.Vf[b])) {
        out.add(g);
        stack.push(g);
      }
    }
  }
  return out;
}

/**
 * Paper segments of a line over a set of faces, inside a region of half-planes:
 * the line's pieces across faces it cuts, and the existing edges that lie on it
 * next to a face of the set.
 */
function segsIn(s: FlatState, l: Line, faces: Iterable<number>, planes: { l: Line; sg: number }[]): { a: Vec2; b: Vec2 }[] {
  const aff = faceAffines(s);
  const set = new Set(faces);
  const out: { a: Vec2; b: Vec2 }[] = [];
  const inRegion = (q: Vec2) => planes.every((p) => side(p.l, q) * p.sg > -1e-9);
  for (const f of set) {
    const poly = foldedPoly(s, f);
    const crosses = poly.some((q) => side(l, q) > 1e-9) && poly.some((q) => side(l, q) < -1e-9);
    if (!crosses) continue;
    let clipped = poly;
    for (const p of planes) clipped = clipConvex(clipped, p.l, p.sg > 0 ? 1 : -1);
    if (clipped.length < 3) continue;
    const seg = clipLineToConvex(l, clipped);
    if (!seg || dist(seg[0], seg[1]) < 1e-9) continue;
    const inv = invertAff(aff[f]);
    out.push({ a: applyA(inv, seg[0]), b: applyA(inv, seg[1]) });
  }
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] === 'B') return;
    if (!s.EF[e].some((f) => set.has(f))) return;
    const pa = s.Vf[a];
    const pb = s.Vf[b];
    if (Math.abs(side(l, pa)) > 1e-7 || Math.abs(side(l, pb)) > 1e-7) return;
    if (!inRegion(mid(pa, pb))) return;
    out.push({ a: s.V[a], b: s.V[b] });
  });
  return out;
}

function petalFold(s: FlatState, op: Extract<Op, { op: 'petal' }>, stepIdx: number): Applied {
  const line = resolveLine(s, op.line);
  const q = resolvePoint(s, op.moving);
  const sg = Math.sign(side(line, q));
  if (!sg) throw new FoldError('petal fold: the moving point lies on the hinge line');
  const at = facesAt(s, q).length ? facesAt(s, q) : facesAt(s, q, false);
  const top = at[0];
  if (top === undefined) throw new FoldError('petal fold: no paper under the moving point');
  const sideLines = op.sides.map((l) => resolveLine(s, l));
  const below = { l: line as Line, sg };
  // The top layer below the hinge (it may be several faces joined flat).
  const topOnly = closureIn(s, [top], [below], (e) => s.EA[e] === 'F');
  // Each side: the part of the top layer beyond its side line, and the layers hinged to it there.
  const hingeMid = (() => {
    const seg = clipToSilhouette(s, line);
    return seg ? mid(seg[0], seg[1]) : line.p;
  })();
  const sideRegions = sideLines.map((sl) => ({ l: sl as Line, sg: -Math.sign(side(sl, hingeMid)) || 1 }));
  const sideFaces = sideRegions.map((r) => closureIn(s, [...topOnly], [below, r]));
  const U = (segs: { a: Vec2; b: Vec2 }[]) => segs.map((x) => ({ a: x.a, b: x.b, as: 'U' as Assign, step: stepIdx, tag: op.name }));
  const all = new Set([...topOnly, ...sideFaces.flatMap((x) => [...x])]);
  const hingeTop = segsIn(s, line, topOnly, []);
  const hingeAll = segsIn(s, line, all, []);
  const kites = sideLines.flatMap((sl, i) => segsIn(s, sl, new Set([...topOnly, ...sideFaces[i]]), [below]));
  const moving = closure(s, line, sg, [top]);
  const lf: LineFold = { line, sg, moving, segs: creaseSegments(s, line, topOnly), anchor: anchorFor(s, line, sg, moving), q };
  if (typeof process !== 'undefined' && process.env?.FOLD_DEBUG) console.log('petal', { top, topOnly: [...topOnly], sides: sideFaces.map((x) => [...x]), hingeTop: hingeTop.length, kites: kites.length });
  // The folded edges that join the top layer to the layers behind its sides open flat: the raw edges swing in.
  const spines: Crease[] = [];
  s.EV.forEach(([a, b], e) => {
    const F = s.EF[e];
    if (F.length < 2 || !isFolded(s.EA[e])) return;
    const inTop = topOnly.has(F[0]) || topOnly.has(F[1]);
    const inSide = sideFaces.some((sf) => (sf.has(F[0]) && !topOnly.has(F[0])) || (sf.has(F[1]) && !topOnly.has(F[1])));
    if (!inTop || !inSide) return;
    if (side(line, mid(s.Vf[a], s.Vf[b])) * sg <= 1e-9) return;
    spines.push({ a: s.V[a], b: s.V[b], as: 'F', step: stepIdx });
  });
  const sets = [
    [...U(hingeTop), ...U(kites), ...spines],
    [...U(hingeTop), ...U(kites)],
    [...U(hingeAll), ...U(kites)],
  ];
  // A petal of a kite that is not square (the squashed flaps of the frog base): the
  // folded edges beyond the side lines open, and each layer behind them is creased
  // from the end of the opened piece in the one direction that folds flat there.
  const kitesTop = sideLines.flatMap((sl) => segsIn(s, sl, topOnly, [below]));
  const opened = openedSpines(s, topOnly, sideFaces, below, sideRegions, sideLines, stepIdx);
  if (opened.creases.length) {
    const base = [...U(hingeTop), ...U(kitesTop), ...opened.creases];
    const extra = opened.tips.flatMap((t) => flatFoldRay(s, t.x, t.g, base, stepIdx));
    if (extra.length) sets.push([...base, ...extra]);
  }
  const { next } = firstThatFolds(
    s,
    sets,
    lf.anchor,
    stepIdx,
    (f, g, ctx) => {
      // The lifted flap lies on top of everything; the rest keeps its order.
      const mf = movedLift(ctx, line, sg, topOnly, f);
      const mg = movedLift(ctx, line, sg, topOnly, g);
      if (mf !== mg) return mf ? 1 : -1;
      return oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
    },
    [line, ...sideLines],
  );
  const ext = extent(hingeTop.map((x) => ({ fa: paperToFolded(s, x.a), fb: paperToFolded(s, x.b) })), line);
  const marks: Mark[] = [];
  if (ext) marks.push({ symbol: 'valley-line', a: ext[0], b: ext[1], label: LABELS.valleyLine });
  for (const sl of sideLines) if (sl.seg) marks.push({ symbol: 'mountain-line', a: sl.seg[0], b: sl.seg[1], label: LABELS.mountainLine });
  marks.push({ symbol: 'petal', a: q, b: reflect(line, q), bend: side(line, q) > 0 ? -1 : 1, label: bi('Складка «лепесток»: поднимите верхний слой, бока сложатся внутрь.', 'Petal fold: lift the top layer; its sides fold inward.') });
  return {
    state: finish(s, next, stepIdx, lf.anchor, tagNewCrease(s, op.name, hingeTop, ext)),
    plan: { marks, anim: { kind: 'solver', moving: movedAfter(s, next, lf), dir: 1 }, words: bi('Сложите «лепесток»', 'Petal fold') },
  };
}

/**
 * The pieces of the folded edges between the top layer and a layer behind it that lie
 * beyond a side line (below the hinge): they open flat when the sides swing in. Each
 * piece ends on its side line at a tip, where the layer behind needs a crease.
 */
function openedSpines(
  s: FlatState,
  top: Set<number>,
  sideFaces: Set<number>[],
  below: { l: Line; sg: number },
  regions: { l: Line; sg: number }[],
  sideLines: Line[],
  stepIdx: number,
): { creases: Crease[]; tips: { x: Vec2; g: number }[] } {
  const creases: Crease[] = [];
  const tips: { x: Vec2; g: number }[] = [];
  s.EV.forEach(([a, b], e) => {
    const F = s.EF[e];
    if (F.length < 2 || !isFolded(s.EA[e])) return;
    const t = top.has(F[0]) ? F[0] : top.has(F[1]) ? F[1] : -1;
    if (t < 0) return;
    const g = t === F[0] ? F[1] : F[0];
    if (top.has(g)) return;
    sideFaces.forEach((sf, i) => {
      if (!sf.has(g)) return;
      const fa = s.Vf[a];
      const fb = s.Vf[b];
      // The part of the edge inside the side region below the hinge, as parameters along it.
      let t0 = 0;
      let t1 = 1;
      for (const { l, sg } of [below, regions[i]]) {
        const sa = side(l, fa) * sg;
        const sb = side(l, fb) * sg;
        if (sa <= 1e-9 && sb <= 1e-9) return;
        if (sa < 1e-9 || sb < 1e-9) {
          const u = sa / (sa - sb);
          if (sa < sb) t0 = Math.max(t0, u);
          else t1 = Math.min(t1, u);
        }
      }
      if (t1 - t0 < 1e-6) return;
      const at = (u: number): Vec2 => add(s.V[a], mul(sub(s.V[b], s.V[a]), u));
      creases.push({ a: at(t0), b: at(t1), as: 'F', step: stepIdx });
      for (const u of [t0, t1]) {
        const q = add(fa, mul(sub(fb, fa), u));
        if (Math.abs(side(sideLines[i], q)) < 1e-7 && !tips.some((t) => near(t.x, at(u), 1e-7) && t.g === g)) tips.push({ x: at(u), g });
      }
    });
  });
  return { creases, tips };
}

/**
 * The crease from the paper point `x` into face `g` that makes the vertex fold flat
 * (Kawasaki: the alternating sum of the angles between creases is zero), given the
 * folded edges there and the new creases. None when no direction into `g` does it.
 */
function flatFoldRay(s: FlatState, x: Vec2, g: number, added: Crease[], stepIdx: number): Crease[] {
  const rays: number[] = [];
  const ang = (q: Vec2) => Math.atan2(q[1] - x[1], q[0] - x[0]);
  const addSeg = (p: Vec2, q: Vec2) => {
    if (segDistance(x, p, q) > 1e-7) return;
    if (dist(p, x) > 1e-7) rays.push(ang(p));
    if (dist(q, x) > 1e-7) rays.push(ang(q));
  };
  // Opened pieces cancel the folded edge they lie on.
  const opened = added.filter((c) => c.as === 'F');
  const isOpened = (th: number) =>
    opened.some((c) => {
      const far = dist(c.a, x) > dist(c.b, x) ? c.a : c.b;
      return dist(far, x) > 1e-7 && segDistance(x, c.a, c.b) < 1e-7 && Math.abs(Math.atan2(Math.sin(ang(far) - th), Math.cos(ang(far) - th))) < 1e-6;
    });
  s.EV.forEach(([a, b], e) => {
    if (!isFolded(s.EA[e])) return;
    const before = rays.length;
    addSeg(s.V[a], s.V[b]);
    for (let i = rays.length - 1; i >= before; i--) if (isOpened(rays[i])) rays.splice(i, 1);
  });
  for (const c of added) if (c.as !== 'F') addSeg(c.a, c.b);
  const uniq = rays.map((r) => (r + 2 * Math.PI) % (2 * Math.PI)).sort((p, q) => p - q).filter((r, i, all) => i === 0 || r - all[i - 1] > 1e-7);
  if (uniq.length % 2 === 0) return [];
  const poly = paperPoly(s, g);
  // The gap between creases that holds face g (a flat precrease may split g, so the ray may leave it).
  const gq = interiorPoint(poly);
  const gdir = (Math.atan2(gq[1] - x[1], gq[0] - x[0]) + 2 * Math.PI) % (2 * Math.PI);
  const inGap = (lo: number, hi: number) => (gdir > lo && gdir < hi) || (gdir + 2 * Math.PI > lo && gdir + 2 * Math.PI < hi);
  // Kawasaki with one more ray at th between uniq[j] and uniq[j+1]: solve the linear equation.
  const n = uniq.length;
  for (let j = 0; j < n; j++) {
    const lo = uniq[j];
    const hi = j + 1 < n ? uniq[j + 1] : uniq[0] + 2 * Math.PI;
    const angles = [...uniq.slice(0, j + 1), NaN, ...uniq.slice(j + 1)];
    // sector k runs from angles[k] to angles[k+1]; th is at index j+1.
    let constSum = 0;
    let coef = 0;
    for (let k = 0; k <= n; k++) {
      const sign = k % 2 === 0 ? 1 : -1;
      const from = angles[k];
      const to = k + 1 <= n ? angles[k + 1] : angles[0] + 2 * Math.PI;
      if (k === j) {
        constSum -= sign * from;
        coef += sign;
      } else if (k === j + 1) {
        constSum += sign * (to === to ? to : 0);
        coef -= sign;
      } else constSum += sign * (to - from);
    }
    if (Math.abs(coef) < 1e-12) continue;
    const th = -constSum / coef;
    if (!(th > lo + 1e-6 && th < hi - 1e-6) || !inGap(lo, hi)) continue;
    // The ray from x into g, through flat precreases, to the first folded edge or the outline.
    const d: Vec2 = [Math.cos(th), Math.sin(th)];
    let tBest = Infinity;
    s.EV.forEach(([a, b], e) => {
      if (s.EA[e] !== 'B' && !isFolded(s.EA[e])) return;
      const p = s.V[a];
      const r = sub(s.V[b], p);
      const den = d[0] * r[1] - d[1] * r[0];
      if (Math.abs(den) < 1e-12) return;
      const w = sub(p, x);
      const t = (w[0] * r[1] - w[1] * r[0]) / den;
      const u = (w[0] * d[1] - w[1] * d[0]) / den;
      if (t > 1e-7 && u > -1e-9 && u < 1 + 1e-9) tBest = Math.min(tBest, t);
    });
    if (!Number.isFinite(tBest)) continue;
    return [{ a: x, b: add(x, mul(d, tBest)), as: 'U', step: stepIdx }];
  }
  return [];
}

function movedLift(ctx: RebuildContext, line: Line, sg: number, top: Set<number>, f: number): boolean {
  return top.has(ctx.parent[f]) && side(line, paperToFolded(ctx.prev, ctx.inner[f])) * sg > 0;
}

function rabbitEarOp(s: FlatState, op: Extract<Op, { op: 'rabbitEar' }>, stepIdx: number): Applied {
  const q = resolvePoint(s, op.moving);
  const lines = op.lines.map((l) => resolveLine(s, l));
  for (const l of lines) if (!l.seg) throw new FoldError('rabbit ear: give each crease with its two ends, as L.through(a, b)');
  const at = facesAt(s, q);
  if (!at.length) throw new FoldError('rabbit ear: no paper under the moving point');
  // The layers: by default the top layer under the point and the layers hinged to it inside the triangle.
  const tri = hull(lines.flatMap((l) => l.seg!));
  const inTri = (f: number) => {
    const c = interiorPoint(foldedPoly(s, f));
    return pointInPolygon(c, tri) || foldedPoly(s, f).every((p) => pointInPolygon(p, tri) || distToPoly(p, tri) < 1e-7);
  };
  const layers = op.layers ?? 'top';
  let faces = new Set<number>();
  if (layers === 'all') for (let f = 0; f < N(s); f++) faces.add(f);
  else {
    const start = typeof layers === 'object' && 'top' in layers ? at.slice(0, layers.top) : typeof layers === 'object' && 'bottom' in layers ? at.slice(-layers.bottom) : [at[0]];
    faces = new Set(start);
    // Faces glued to the start faces by folded edges inside the triangle move with them.
    let grew = true;
    while (grew) {
      grew = false;
      s.EF.forEach((F, e) => {
        if (F.length < 2) return;
        const [a, b] = s.EV[e];
        const m = mid(s.Vf[a], s.Vf[b]);
        if (!pointInPolygon(m, tri)) return;
        if (faces.has(F[0]) !== faces.has(F[1]) && isFolded(s.EA[e]) && inTri(faces.has(F[0]) ? F[1] : F[0])) {
          faces.add(F[0]);
          faces.add(F[1]);
          grew = true;
        }
      });
    }
  }
  // Three creases cannot meet flat at one point: the ear also needs the crease from the common
  // point perpendicular to a side of the triangle (the flap's hinge). It goes to the side opposite
  // the third line's corner first; the other sides are tried if that does not fold.
  const segs = lines.map((l) => l.seg!);
  const ends = segs.flat();
  const centre = ends.find((p) => segs.every((sg) => near(sg[0], p, 1e-6) || near(sg[1], p, 1e-6)));
  const fourths: { p: Vec2; d: Vec2; seg: [Vec2, Vec2] }[] = [];
  if (centre) {
    const corner = segs.map((sg) => (near(sg[0], centre, 1e-6) ? sg[1] : sg[0]));
    // The ear is the corner nearest the moving point; its hinge lies on one of the ear's own sides.
    const ear = [0, 1, 2].sort((i, j) => dist(corner[i], q) - dist(corner[j], q))[0];
    const sides: [number, number][] = [[ear, (ear + 1) % 3], [ear, (ear + 2) % 3]];
    sides.sort((x, y) => segDistance(q, corner[x[0]], corner[x[1]]) - segDistance(q, corner[y[0]], corner[y[1]]));
    sides.push([(ear + 1) % 3, (ear + 2) % 3]);
    for (const [i0, j0] of sides) {
      const a0 = corner[i0];
      const b0 = corner[j0];
      const ab = sub(b0, a0);
      const t = ((centre[0] - a0[0]) * ab[0] + (centre[1] - a0[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1]);
      const foot = add(a0, mul(ab, t));
      if (dist(foot, centre) < 1e-9) continue;
      fourths.push({ ...lineThrough(centre, foot), seg: [centre, foot] });
    }
  }
  const aff = faceAffines(s);
  const creasesOn = (ls: { p: Vec2; d: Vec2; seg?: [Vec2, Vec2] }[]): Crease[] => {
  const added: Crease[] = [];
  for (const l of ls) {
    const [p0, p1] = l.seg!;
    for (const f of faces) {
      const seg = clipLineToConvex(l, foldedPoly(s, f));
      if (!seg) continue;
      const t = (x: Vec2) => (x[0] - p0[0]) * l.d[0] + (x[1] - p0[1]) * l.d[1];
      const L0 = 0;
      const L1 = t(p1);
      const a = Math.max(Math.min(t(seg[0]), t(seg[1])), Math.min(L0, L1));
      const b = Math.min(Math.max(t(seg[0]), t(seg[1])), Math.max(L0, L1));
      if (b - a < 1e-9) continue;
      const inv = invertAff(aff[f]);
      added.push({ a: applyA(inv, add(p0, mul(l.d, a))), b: applyA(inv, add(p0, mul(l.d, b))), as: 'U', step: stepIdx });
    }
  }
  return added;
  };
  const anchor = largestFacePoint(s);
  const prefer: Pref = (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
  let next: FlatState | undefined;
  let err: unknown;
  for (const extra of [...fourths.map((x) => [x]), []]) {
    try {
      next = rebuild(s, [...s.creases, ...creasesOn([...lines, ...extra])], { anchor, step: stepIdx, prefer });
      break;
    } catch (e) {
      err = e;
    }
  }
  if (!next) throw err;
  const marks: Mark[] = lines.map((l, i) => ({ symbol: i === 2 ? 'mountain-line' : 'valley-line', a: l.seg![0], b: l.seg![1] }) as Mark);
  marks.push({ symbol: 'rabbit-ear', a: q, b: lines[2].seg![1], label: bi('«Заячье ухо»: три складки сходятся в одной точке, клапан встаёт и ложится набок.', 'Rabbit ear: three creases meet at one point; the flap stands up and lies to one side.') });
  return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks, anim: { kind: 'solver' }, words: bi('Сложите «заячье ухо»', 'Rabbit-ear fold') } };
}

function hull(points: Vec2[]): Vec2[] {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Vec2[] = [];
  for (const p of P) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  const up: Vec2[] = [];
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  lo.pop();
  up.pop();
  return lo.concat(up);
}

function distToPoly(p: Vec2, poly: Vec2[]): number {
  let m = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ab = sub(b, a);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1] || 1)));
    m = Math.min(m, dist(p, add(a, mul(ab, t))));
  }
  return m;
}

function doubleFold(s: FlatState, op: Extract<Op, { op: 'crimp' | 'pleat' }>, stepIdx: number): Applied {
  const lineA = resolveLine(s, op.lineA);
  const lineB = resolveLine(s, op.lineB);
  const q = resolvePoint(s, op.moving);
  const sgA = Math.sign(side(lineA, q));
  if (!sgA) throw new FoldError(`${op.op}: the moving point lies on the first line`);
  const crimpIt = op.op === 'crimp';
  const layers: LayerSel | undefined = op.op === 'crimp' ? (op.flap ? { flap: op.flap } : 'all') : op.layers;
  const seeds = crimpIt && layers === 'all' ? allAt(s, q, lineA, sgA) : seedsFor(s, q, layers, lineA, sgA, paperPoint(s, op.moving));
  const moving = closure(s, lineA, sgA, seeds);
  const segA = creaseSegments(s, lineA, moving);
  const segB = creaseSegments(s, lineB, moving);
  if (!segA.length || !segB.length) throw new FoldError(`${op.op}: both lines must cross the layers that move`);
  const added: Crease[] = [];
  for (const x of segA) added.push({ a: x.a, b: x.b, as: crimpIt ? 'U' : assignFor(s, x.f, 'valley'), step: stepIdx });
  for (const x of segB) added.push({ a: x.a, b: x.b, as: crimpIt ? 'U' : assignFor(s, x.f, 'mountain'), step: stepIdx });
  const anchor = anchorFor(s, lineA, sgA, moving);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  const ea = extent(segA, lineA);
  const eb = extent(segB, lineB);
  const marks: Mark[] = [];
  if (ea) marks.push({ symbol: 'valley-line', a: ea[0], b: ea[1], label: LABELS.valleyLine });
  if (eb) marks.push({ symbol: 'mountain-line', a: eb[0], b: eb[1], label: LABELS.mountainLine });
  if (ea && eb) marks.push({ symbol: crimpIt ? 'crimp' : 'pleat', a: mid(ea[0], ea[1]), b: mid(eb[0], eb[1]), label: crimpIt ? bi('Ступенька через все слои клапана: две обратные складки подряд.', 'A crimp through every layer of the flap: two reverse folds in a row.') : bi('Складка-гармошка: долина и гора рядом.', 'A pleat: a valley and a mountain side by side.') });
  return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks, anim: { kind: 'solver' }, words: crimpIt ? bi('Сложите ступеньку', 'Crimp') : bi('Сложите гармошку', 'Pleat') } };
}

function swivelOp(s: FlatState, op: Extract<Op, { op: 'swivel' }>, stepIdx: number): Applied {
  return collapseLike(s, [
    { line: op.lineFrom, side: op.moving },
    { line: op.lineTo, side: op.moving },
  ], stepIdx, 'swivel', bi('Сложите поворотом', 'Swivel fold'), bi('Поворотная складка: клапан поворачивается вокруг точки.', 'Swivel fold: the flap turns around a point.'));
}

function collapseLike(s: FlatState, specs: CreaseSpec[], stepIdx: number, symbol: Mark['symbol'], words: Bi, label: Bi): Applied {
  const added = specs.flatMap((sp) => specSegments(s, sp, stepIdx, 'U'));
  const anchor = largestFacePoint(s);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  const marks: Mark[] = added.map((c) => ({ symbol: 'valley-line', a: paperToFolded(s, c.a), b: paperToFolded(s, c.b) }) as Mark);
  if (marks.length) marks.push({ symbol, a: marks[0].a, b: marks[0].b, label });
  return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks, anim: { kind: 'solver' }, words } };
}

function unfoldOp(s: FlatState, op: Extract<Op, { op: 'unfold' }>, stepIdx: number): Applied {
  if (op.all) {
    // Open every fold: the sheet lies flat again with all creases as precreases, in its first position.
    const added = s.creases.filter((c) => isFolded(c.as)).map((c) => ({ ...c, as: 'F' as Assign, pre: c.as === 'U' ? undefined : (c.as as 'M' | 'V') }));
    if (!added.length) throw new FoldError('unfold: nothing is folded');
    const first = s.history[0]?.anchor ?? largestFacePoint(s);
    const flat = rebuild(s, [...s.creases, ...added], { anchor: first, step: stepIdx, prefer: () => 0 });
    // Back in the position of step 0: paper coordinates, starting side up.
    const next: FlatState = { ...flat, Vf: flat.V.map((p) => [p[0], p[1]] as Vec2), up: flat.FV.map(() => true), orders: [], z: flat.FV.map((_, i) => i) };
    return { state: finish(s, next, stepIdx, first, s.tags), plan: { marks: [], anim: { kind: 'solver' }, words: bi('Разверните лист полностью', 'Unfold the sheet completely') } };
  }
  const last = op.step ?? s.history[s.history.length - 1]?.step;
  if (last === undefined) throw new FoldError('unfold: there is no fold to undo');
  const h = [...s.history].reverse().find((x) => x.step === last);
  const changed = s.creases.filter((c) => c.step === last && isFolded(c.as));
  if (!changed.length) throw new FoldError(`unfold: step ${last + 1} left no folded crease`);
  const added = changed.map((c) => ({ ...c, as: 'F' as Assign, pre: c.as === 'U' ? undefined : (c.as as 'M' | 'V'), step: last }));
  const anchor = h?.anchor ?? largestFacePoint(s);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => -oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  const marks: Mark[] = [];
  for (const c of changed.slice(0, 1)) {
    const a = paperToFolded(s, c.a);
    const b = paperToFolded(s, c.b);
    const far = paperToFolded(next, c.a);
    marks.push({ symbol: 'arrow-open', a: mid(a, b), b: add(mid(a, b), mul(perp(unit(sub(b, a))), 0.15)), label: LABELS.open });
    void far;
  }
  return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks, anim: { kind: 'solver' }, words: bi('Разверните', 'Unfold') } };
}

function frameOp(s: FlatState, m: Affine, plan: OpPlan): Applied {
  return { state: mapFrame(s, m), plan };
}

function centerOf(s: FlatState): Vec2 {
  const [a, b] = bbox(s.Vf);
  return mid(a, b);
}

function tagOp(s: FlatState, op: Extract<Op, { op: 'tag' }>, stepIdx: number): FlatState {
  const sel = op.sel;
  let t: Tag;
  if ('flapAt' in sel) {
    const q = resolvePoint(s, sel.flapAt);
    let faces: number[];
    const polys: Vec2[][] = [];
    if (sel.hinge) {
      const h = resolveLine(s, sel.hinge);
      const sg = Math.sign(side(h, q)) || 1;
      // A flap tip lies on the outline of its faces, where the strict test finds none: a paper
      // point names the faces that hold it, and a folded point falls back to the faces it touches.
      const pp = paperPoint(s, sel.flapAt);
      const flapOf = (st: FlatState): number[] => {
        let seeds = facesAt(st, q);
        if (pp) seeds = facesAt(st, q, false).filter((f) => pointInOrOn(pp, paperPoly(st, f), 1e-7));
        else if (!seeds.length) seeds = facesAt(st, q, false);
        return [...closure(st, h, sg, seeds)];
      };
      faces = flapOf(s);
      if (sel.split) {
        // Seams along the hinge through every face of the flap that crosses it; nothing moves, so
        // every layer keeps its order.
        const seams: Crease[] = [];
        for (const f of faces) {
          const seg = clipLineToConvex(h, foldedPoly(s, f));
          if (!seg || dist(seg[0], seg[1]) < 1e-7) continue;
          const a = foldedToPaper(s, f, seg[0]);
          const b = foldedToPaper(s, f, seg[1]);
          if (s.FV[f].some((v) => Math.abs(side(h, s.Vf[v])) > 1e-7 && Math.sign(side(h, s.Vf[v])) !== sg)) seams.push({ a, b, as: 'F', step: stepIdx, seam: true });
        }
        if (seams.length) {
          s = rebuild(s, [...s.creases, ...seams], { anchor: largestFacePoint(s), step: stepIdx, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
          faces = flapOf(s);
        }
      }
      for (const f of faces) {
        const kept = clipConvex(foldedPoly(s, f), h, sg > 0 ? 1 : -1);
        if (kept.length >= 3) polys.push(kept.map((x) => foldedToPaper(s, f, x)));
      }
    } else {
      faces = facesAt(s, q);
      const pp = paperPoint(s, sel.flapAt);
      if (pp) {
        // A paper point names one flap: the layers stacked at its place that join its own face without leaving that place.
        const stacked = new Set(facesAt(s, q, false));
        const own = [...stacked].filter((f) => pointInOrOn(pp, paperPoly(s, f), 1e-7));
        const seen = new Set(own);
        const queue = [...own];
        while (queue.length) {
          const f = queue.pop()!;
          s.EF.forEach((F) => {
            if (F.length < 2 || !F.includes(f)) return;
            const g = F[0] === f ? F[1] : F[0];
            if (stacked.has(g) && !seen.has(g)) {
              seen.add(g);
              queue.push(g);
            }
          });
        }
        faces = [...seen];
      }
      for (const f of faces) polys.push(paperPoly(s, f));
    }
    if (!polys.length) throw new FoldError(`tag('${op.name}'): no flap at that point`);
    // The tip: the folded vertex of the flap farthest from the hinge (or from the model's centre).
    const ref: Line | null = sel.hinge ? resolveLine(s, sel.hinge) : null;
    const c = centerOf(s);
    let tip: Vec2 = polys[0][0];
    let best = -Infinity;
    for (const f of faces)
      for (const v of s.FV[f]) {
        const p = s.Vf[v];
        const d = ref ? Math.abs(side(ref, p)) : dist(p, c);
        if (d > best + 1e-9) {
          best = d;
          tip = s.V[v];
        }
      }
    t = { kind: 'flap', polys, tip };
  } else if ('crease' in sel) {
    const l = resolveLine(s, sel.crease);
    const segs: [Vec2, Vec2][] = [];
    s.EV.forEach(([a, b], e) => {
      if (s.EA[e] === 'B') return;
      if (Math.abs(side(l, s.Vf[a])) < 1e-7 && Math.abs(side(l, s.Vf[b])) < 1e-7) segs.push([s.V[a], s.V[b]]);
    });
    if (!segs.length) throw new FoldError(`tag('${op.name}'): no crease lies on that line`);
    t = { kind: 'crease', segs, line: l.seg ?? clipToSilhouette(s, l) ?? [l.p, add(l.p, l.d)] };
  } else if ('vertex' in sel) {
    const pp = paperPoint(s, sel.vertex);
    if (pp) t = { kind: 'vertex', p: pp };
    else {
      const q = resolvePoint(s, sel.vertex);
      const fs = facesAt(s, q, false);
      if (!fs.length) throw new FoldError(`tag('${op.name}'): the vertex is not on the paper`);
      t = { kind: 'vertex', p: foldedToPaper(s, fs[0], q) };
    }
  } else {
    // A region drawn in the current folded frame: every face under it (top layer).
    const polys: Vec2[][] = [];
    for (let f = 0; f < N(s); f++) {
      const c = interiorPoint(foldedPoly(s, f));
      if (pointInPolygon(c, sel.region)) polys.push(paperPoly(s, f));
    }
    t = { kind: 'region', polys };
  }
  return { ...s, tags: { ...s.tags, [op.name]: t } };
}

/** A straight cut through every layer along a line; the paper on the side of `keep` stays, the rest falls away. */
function cutOp(s: FlatState, op: Extract<Op, { op: 'cut' }>, stepIdx: number): Applied {
  if (op.from || op.to) return slitOp(s, op, stepIdx);
  if (!op.keep) throw new FoldError('cut: a cut across the model needs the point to keep');
  const line = resolveLine(s, op.line);
  const q = resolvePoint(s, op.keep);
  const sg = Math.sign(side(line, q));
  if (!sg) throw new FoldError('cut: the point to keep lies on the cut line');
  const aff = faceAffines(s);
  const removed: Vec2[][] = [];
  const added: Crease[] = [];
  for (let f = 0; f < N(s); f++) {
    const poly = foldedPoly(s, f);
    const gone = clipConvex(poly, line, sg > 0 ? -1 : 1);
    if (gone.length < 3 || Math.abs(area(gone)) < 1e-12) continue;
    const inv = invertAff(aff[f]);
    removed.push(gone.map((x) => applyA(inv, x)));
    const seg = clipLineToConvex(line, poly);
    if (seg && dist(seg[0], seg[1]) > 1e-9) added.push({ a: applyA(inv, seg[0]), b: applyA(inv, seg[1]), as: 'F', step: stepIdx });
  }
  if (!removed.length) throw new FoldError('cut: the line does not cut any paper away');
  const anchor = foldedToPaper(s, facesAt(s, q, false)[0] ?? 0, q);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, removed, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  const seg = clipToSilhouette(s, line);
  const marks: Mark[] = seg ? [{ symbol: 'cut', a: seg[0], b: seg[1], label: bi('Разрежьте все слои по этой линии.', 'Cut through every layer along this line.') }] : [];
  return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks, anim: { kind: 'crossfade' }, words: bi('Разрежьте', 'Cut') } };
}

/** Width of the paper a slit takes away (a knife's kerf), as a fraction of the sheet. */
const KERF = 1e-3;

/**
 * A slit between two points through every layer it crosses. The engine's faces
 * share their vertices, so a slit is a thin strip of paper cut away (KERF wide):
 * the paper on its two sides then folds apart. In each face the strip is bounded
 * by two flat creases along the slit across the whole face and closed by short
 * flat creases at the slit's ends, so every face stays convex.
 */
function slitOp(s: FlatState, op: Extract<Op, { op: 'cut' }>, stepIdx: number): Applied {
  if (!op.from || !op.to) throw new FoldError('cut: a slit needs both from and to');
  const A = resolvePoint(s, op.from);
  const B = resolvePoint(s, op.to);
  if (dist(A, B) < 1e-9) throw new FoldError('cut: the two ends of the slit are the same point');
  const line = lineThrough(A, B);
  const n = perp(line.d);
  const h = KERF / 2;
  const t = (x: Vec2) => (x[0] - line.p[0]) * line.d[0] + (x[1] - line.p[1]) * line.d[1];
  const lo = Math.min(t(A), t(B));
  const hi = Math.max(t(A), t(B));
  const at = (u: number, o = 0): Vec2 => add(add(line.p, mul(line.d, u)), mul(n, o));
  const aff = faceAffines(s);
  const added: Crease[] = [];
  const removed: Vec2[][] = [];
  for (let f = 0; f < N(s); f++) {
    const poly = foldedPoly(s, f);
    const chord = clipLineToConvex(line, poly);
    if (!chord) continue;
    const c0 = Math.min(t(chord[0]), t(chord[1]));
    const c1 = Math.max(t(chord[0]), t(chord[1]));
    const s0 = Math.max(c0, lo);
    const s1 = Math.min(c1, hi);
    if (s1 - s0 < 1e-9) continue;
    const inv = invertAff(aff[f]);
    const crease = (a: Vec2, b: Vec2) => {
      // The sides of the slit's thin cut-out strip only split faces: no one creased them, so they are not drawn.
      if (dist(a, b) > 1e-9) added.push({ a: applyA(inv, a), b: applyA(inv, b), as: 'F', step: stepIdx, seam: true });
    };
    for (const o of [h, -h]) {
      const side = clipLineToConvex(lineThrough(at(0, o), at(1, o)), poly);
      if (side) crease(side[0], side[1]);
    }
    for (const u of [s0, s1]) if (u - c0 > 1e-9 && c1 - u > 1e-9) crease(at(u, h), at(u, -h));
    const strip = clipConvex(clipConvex(clipConvex(clipConvex(poly, lineThrough(at(0, h), at(1, h)), -1), lineThrough(at(0, -h), at(1, -h)), 1), lineThrough(at(s0, 0), at(s0, 1)), -1), lineThrough(at(s1, 0), at(s1, 1)), 1);
    if (strip.length >= 3 && Math.abs(area(strip)) > 1e-12) removed.push(strip.map((x) => applyA(inv, x)));
  }
  if (!removed.length) throw new FoldError('cut: the slit does not cross the paper');
  const anchor = largestFacePoint(s);
  const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, removed, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
  return {
    state: finish(s, next, stepIdx, anchor, s.tags),
    plan: { marks: [{ symbol: 'cut', a: A, b: B, label: bi('Надрежьте все слои между этими точками.', 'Slit every layer between these two points.') }], anim: { kind: 'crossfade' }, words: bi('Надрежьте', 'Slit') },
  };
}

/** Scores a curve on the flat sheet: up to 64 straight pieces recorded as precreases; the sheet stays flat. */
function scoreOp(s: FlatState, op: Extract<Op, { op: 'score' }>, stepIdx: number): Applied {
  if (s.creases.some((c) => isFolded(c.as))) throw new FoldError('score: curves are scored on the flat sheet, before any fold');
  const pt = (p: PointRef): Vec2 => paperPoint(s, p) ?? resolvePoint(s, p);
  let pts: Vec2[];
  const c = op.curve;
  if (c.kind === 'polyline') pts = c.points.map(pt);
  else {
    const o = pt(c.center);
    const a0 = c.kind === 'circle' ? 0 : c.from;
    const a1 = c.kind === 'circle' ? 360 : c.to;
    const n = Math.max(4, Math.min(64, Math.ceil(Math.abs(a1 - a0) / 6)));
    pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      return [o[0] + c.radius * Math.cos(a), o[1] + c.radius * Math.sin(a)] as Vec2;
    });
  }
  const sheet = s.sheet;
  const inside = (q: Vec2) => pointInOrOn(q, sheet, 1e-9);
  const pre: 'M' | 'V' = s.up[0] === (op.as === 'valley') ? 'V' : 'M';
  const added: Crease[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    let a = pts[i];
    let b = pts[i + 1];
    if (!inside(a) && !inside(b)) continue;
    const seg = clipLineToConvex(lineThrough(a, b), sheet);
    if (!seg) continue;
    const l = lineThrough(a, b);
    const t = (q: Vec2) => (q[0] - l.p[0]) * l.d[0] + (q[1] - l.p[1]) * l.d[1];
    const lo = Math.max(Math.min(t(a), t(b)), Math.min(t(seg[0]), t(seg[1])));
    const hi = Math.min(Math.max(t(a), t(b)), Math.max(t(seg[0]), t(seg[1])));
    if (hi - lo < 1e-9) continue;
    a = add(l.p, mul(l.d, lo));
    b = add(l.p, mul(l.d, hi));
    added.push({ a, b, as: 'F', pre, step: stepIdx, tag: op.name });
  }
  if (!added.length) throw new FoldError('score: the curve does not cross the sheet');
  const anchor = largestFacePoint(s);
  // Scored curves only mark the paper: the state keeps its faces (a closed ring would make a face with a hole).
  const next: FlatState = { ...s, scored: [...(s.scored ?? []), ...added] };
  const tags = op.name ? { ...s.tags, [op.name]: { kind: 'crease' as const, segs: added.map((x) => [x.a, x.b] as [Vec2, Vec2]), line: [added[0].a, added[added.length - 1].b] as [Vec2, Vec2] } } : s.tags;
  const marks: Mark[] = added.map((x) => ({ symbol: op.as === 'valley' ? 'valley-line' : 'mountain-line', a: paperToFolded(s, x.a), b: paperToFolded(s, x.b) }));
  return { state: finish(s, next, stepIdx, anchor, tags), plan: { marks, anim: { kind: 'none' }, words: bi('Продавите кривую линию', 'Score the curve') } };
}

/**
 * A squash, sink or reverse fold along a line that was precreased: the hand folds
 * the flap as if the precrease were not there (it only makes the fold easier), so
 * the operation runs on the state without the flat creases that lie on its line.
 * The precreases come back afterwards wherever the operation left them flat.
 * When that fails, the operation runs on the state as it is.
 */
function overPrecreases(s: FlatState, lineRef: LineRef, stepIdx: number, run: (t: FlatState) => Applied): Applied {
  let line: Line;
  try {
    line = resolveLine(s, lineRef);
  } catch {
    return run(s);
  }
  const drop = new Set<number>();
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] === 'F' && Math.abs(side(line, s.Vf[a])) < 1e-7 && Math.abs(side(line, s.Vf[b])) < 1e-7) drop.add(e);
  });
  if (!drop.size) return run(s);
  const old = (f: number, g: number, ctx: RebuildContext) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]);
  try {
    const bare = rebuild(s, s.creases.filter((_, i) => !drop.has(i)), { anchor: largestFacePoint(s), step: stepIdx, prefer: old });
    const r = run(bare);
    const back = rebuild(r.state, [...s.creases.filter((_, i) => drop.has(i)), ...r.state.creases], { anchor: largestFacePoint(r.state), step: stepIdx, prefer: old });
    const mv = r.plan.anim.moving ? new Set(r.plan.anim.moving) : null;
    const moving = mv ? back.FV.map((_, f) => f).filter((f) => mv.has(faceAtPaper(r.state, interiorPoint(paperPoly(back, f))))) : undefined;
    return { state: back, plan: mv ? { ...r.plan, anim: { ...r.plan.anim, moving } } : r.plan };
  } catch (e) {
    if (!(e instanceof FoldError)) throw e;
    return run(s);
  }
}

/** Applies one operation. */
export function applyOp(s: FlatState, op: Op, stepIdx: number): Applied {
  try {
    return applyOpExact(s, op, stepIdx);
  } catch (e) {
    // A line given by rounded coordinates can miss a flap tip by a few millionths and leave a
    // crease that cannot fold flat; the operation is tried once more with its lines snapped
    // onto the vertices they nearly pass through (P1, item 18).
    if (!(e instanceof FoldError)) throw e;
    try {
      return withLineSnap(() => applyOpExact(s, op, stepIdx));
    } catch {
      throw e;
    }
  }
}

function applyOpExact(s: FlatState, op: Op, stepIdx: number): Applied {
  switch (op.op) {
    case 'valley':
    case 'mountain':
    case 'foldUnfold':
      return simpleFold(s, op, stepIdx);
    case 'unfold':
      return unfoldOp(s, op, stepIdx);
    case 'turnOver': {
      const [a, b] = bbox(s.Vf);
      const vertical = (op.axis ?? 'vertical') === 'vertical';
      const m: Affine = vertical ? [-1, 0, 0, 1, a[0] + b[0], 0] : [1, 0, 0, -1, 0, a[1] + b[1]];
      const c = centerOf(s);
      return frameOp(s, m, {
        marks: [{ symbol: 'turn-over', a: [c[0] - 0.15, a[1] - 0.06], b: [c[0] + 0.15, a[1] - 0.06], label: LABELS.turnOver }],
        anim: { kind: 'turn', turnAxis: vertical ? 'vertical' : 'horizontal', deg: 180 },
        words: bi('Переверните', 'Turn over'),
      });
    }
    case 'rotate': {
      const c = centerOf(s);
      const r = (op.deg * Math.PI) / 180;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      const m: Affine = [cos, sin, -sin, cos, c[0] - cos * c[0] + sin * c[1], c[1] - sin * c[0] - cos * c[1]];
      return frameOp(s, m, {
        marks: [{ symbol: 'rotate', a: c, value: op.deg, label: LABELS.rotate }],
        anim: { kind: 'rotate', deg: op.deg },
        words: bi(`Поверните на ${Math.abs(op.deg)}°`, `Rotate by ${Math.abs(op.deg)}°`),
      });
    }
    case 'tag':
      return { state: tagOp(s, op, stepIdx), plan: { marks: [], anim: { kind: 'none' }, words: bi('', '') } };
    case 'insideReverse':
    case 'outsideReverse':
    case 'sink':
      return overPrecreases(s, op.line, stepIdx, (t) => reverseFold(t, op, stepIdx));
    case 'squash':
      return overPrecreases(s, op.line, stepIdx, (t) => squashFold(t, op, stepIdx));
    case 'petal':
      return petalFold(s, op, stepIdx);
    case 'rabbitEar':
      return rabbitEarOp(s, op, stepIdx);
    case 'crimp':
    case 'pleat':
      return doubleFold(s, op, stepIdx);
    case 'swivel':
      return swivelOp(s, op, stepIdx);
    case 'collapse':
      return collapseOp(s, op, stepIdx);
    case 'openOut':
    case 'spreadSquash': {
      const faces = new Set(flapFaces(s, op.region));
      const added = s.creases
        .filter((c) => isFolded(c.as))
        .filter((c) => {
          const m = mid(c.a, c.b);
          return [...faces].some((f) => pointInPolygon(m, paperPoly(s, f)) || distToPoly(m, paperPoly(s, f)) < 1e-7);
        })
        .map((c) => ({ ...c, as: 'F' as Assign, pre: c.as === 'U' ? undefined : (c.as as 'M' | 'V'), step: stepIdx }));
      const anchor = largestFacePoint(s);
      const next = rebuild(s, [...s.creases, ...added], { anchor, step: stepIdx, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) });
      return { state: finish(s, next, stepIdx, anchor, s.tags), plan: { marks: [], anim: { kind: 'solver' }, words: op.op === 'openOut' ? bi('Раскройте', 'Open out') : bi('Раскройте и расплющите', 'Spread and squash') } };
    }
    case 'cut':
      return cutOp(s, op, stepIdx);
    case 'score':
      return scoreOp(s, op, stepIdx);
    case 'repeat':
      return { state: s, plan: { marks: [{ symbol: op.behind ? 'repeat-behind' : 'repeat', value: op.times ?? 1, label: op.note }], anim: { kind: 'none' }, words: op.note ?? bi('Повторите', 'Repeat') } };
    case 'weave':
      return weaveOp(s, op, stepIdx);
  }
}

const segT = (a: Vec2, b: Vec2, q: Vec2): number => {
  const d: Vec2 = [b[0] - a[0], b[1] - a[1]];
  return ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]);
};
const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Moves one sheet of a multi-sheet model and threads it through the others (WeaveArgs). */
/** Pairwise layer orders from stacks of paper points (top to bottom), by faces of the state before the step. */
function stackWishes(s: FlatState, stacks: PointRef[][] | undefined, stepIdx: number): Map<number, number> {
  const wish = new Map<number, number>();
  for (const stack of stacks ?? []) {
    const faces = stack.map((ref) => {
      const q = paperPoint(s, ref);
      const f = q ? faceAtPaper(s, q) : -1;
      if (f < 0) throw new FoldError('stacks: every layer of a stack must be a paper point of the model', stepIdx);
      return f;
    });
    for (let i = 0; i < faces.length; i++)
      for (let j = i + 1; j < faces.length; j++) {
        wish.set(faces[i] * N(s) + faces[j], 1);
        wish.set(faces[j] * N(s) + faces[i], -1);
      }
  }
  return wish;
}

function weaveOp(s: FlatState, op: Extract<Op, { op: 'weave' }>, stepIdx: number): Applied {
  if (!s.pieces) throw new FoldError('weave: the model has one sheet; weaving needs paper.sheets', stepIdx);
  const pp = paperPoint(s, op.piece);
  if (!pp) throw new FoldError('weave: name the sheet to move by a paper point of it (P.sheet(k, x, y))', stepIdx);
  const k = pieceAt(s, pp);
  const from = paperToFolded(s, pp);
  const to = op.to ? resolvePoint(s, op.to) : from;
  const r = ((op.rotate ?? 0) * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const T: Affine = [cos, sin, -sin, cos, to[0] - (cos * from[0] - sin * from[1]), to[1] - (sin * from[0] + cos * from[1])];
  const inPiece = (f: number) => pieceAt(s, innerPaper(s, f)) === k;
  let anchorFace = -1;
  for (let f = 0; f < N(s); f++) if (!inPiece(f) && (anchorFace < 0 || Math.abs(area(paperPoly(s, f))) > Math.abs(area(paperPoly(s, anchorFace))))) anchorFace = f;
  if (anchorFace < 0) throw new FoldError('weave: there is no other sheet to weave through', stepIdx);
  const anchor = innerPaper(s, anchorFace);
  // Pairwise wishes from the stacks, by faces of the state before the step.
  const wish = stackWishes(s, op.stacks, stepIdx);
  const prefer = (f: number, g: number, ctx: RebuildContext): number => {
    const pf = ctx.parent[f];
    const pg = ctx.parent[g];
    const w = wish.get(pf * N(s) + pg);
    if (w !== undefined) return w;
    const mf = inPiece(pf);
    const mg = inPiece(pg);
    if (mf !== mg) return (mf ? 1 : -1) * (op.under ? -1 : 1);
    return oldOrder(ctx, pf, pg);
  };
  const placed = rebuild(s, s.creases, { anchor, step: stepIdx, prefer, move: { at: pp, T } });
  const next = seamCrossings(placed, anchor, stepIdx);
  const moving = next.FV.map((_, f) => f).filter((f) => pieceAt(next, innerPaper(next, f)) === k);
  return {
    state: finish(s, next, stepIdx, anchor, s.tags),
    plan: {
      marks: dist(from, to) > 1e-6 ? [{ symbol: 'arrow-push', a: from, b: to }] : [],
      anim: { kind: 'slide', moving, from, to, deg: op.rotate ?? 0 },
      words: bi('Проденьте', 'Weave'),
    },
  };
}

/**
 * Woven sheets hold each other in a ring (each one over the next and under the one before), which
 * no single stacking of whole faces can draw. Flat seams along the borders of every crossing of
 * two sheets split the faces so that each crossing has faces of its own.
 */
function seamCrossings(placed: FlatState, anchor: Vec2, stepIdx: number): FlatState {
  const seams: Crease[] = [];
  const cross = (f: number, g: number) => {
    const P = foldedPoly(placed, f);
    const Q = foldedPoly(placed, g);
    for (let i = 0; i < Q.length; i++) {
      const seg = clipLineToConvex(lineThrough(Q[i], Q[(i + 1) % Q.length]), P);
      if (!seg) continue;
      const lo = Math.max(0, Math.min(segT(Q[i], Q[(i + 1) % Q.length], seg[0]), segT(Q[i], Q[(i + 1) % Q.length], seg[1])));
      const hi = Math.min(1, Math.max(segT(Q[i], Q[(i + 1) % Q.length], seg[0]), segT(Q[i], Q[(i + 1) % Q.length], seg[1])));
      if (hi - lo < 1e-9) continue;
      const a = lerp(Q[i], Q[(i + 1) % Q.length], lo);
      const b = lerp(Q[i], Q[(i + 1) % Q.length], hi);
      if (!pointInPolygon(mid(a, b), P) || distToPoly(mid(a, b), P) < 1e-7) continue;
      seams.push({ a: foldedToPaper(placed, f, a), b: foldedToPaper(placed, f, b), as: 'F', step: stepIdx, seam: true });
    }
  };
  for (const [f, g] of placed.orders) {
    const kf = pieceAt(placed, innerPaper(placed, f));
    const kg = pieceAt(placed, innerPaper(placed, g));
    if (kf === kg) continue;
    cross(f, g);
    cross(g, f);
  }
  return seams.length ? rebuild(placed, [...placed.creases, ...seams], { anchor, step: stepIdx, prefer: (f, g, ctx) => oldOrder(ctx, ctx.parent[f], ctx.parent[g]) }) : placed;
}

export { EPS };
