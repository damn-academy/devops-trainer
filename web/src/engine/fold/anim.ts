// Animation plans of the fold player (FOLD-ENGINE.md §7). A frame is the
// paper at one moment of a step: one or two flat states, each with a function
// that lifts a face's folded point into 3D. Rigid folds rotate the moving
// faces about the crease; turning over and rotating move the whole model;
// composite operations cross-fade between the states before and after, until
// the bar-and-hinge solver registers its own animator with setSolverAnimator.

import { applyOp } from './ops/apply';
import { faceAtPaper, paperPoly } from './state';
import { bbox, interiorPoint } from './geom';
import type { AnimPlan, FlatState, OpPlan, Timeline, TimelineStep, Vec2 } from './types';
import type { Vec3 } from './view3d/math';

/** Height of one layer above the one below it, in sheet units. */
export const LAYER = 0.002;
/**
 * The tallest a flat stack is drawn, in sheet units: a model of hundreds of layers at the full
 * step would stand half a sheet tall, its top flaps floating above the rest, so a deeper stack
 * is drawn with a smaller step. The step stays far above the depth buffer's resolution, and the
 * renderer's polygon offset keeps neighbouring layers apart.
 */
export const MAX_STACK = 0.03;

/** The layer step for frames that show these states: LAYER, or less so the deepest stack stays MAX_STACK tall. */
export function layerStep(...states: FlatState[]): number {
  let top = 0;
  for (const s of states) for (const z of s.z) if (z > top) top = z;
  return top * LAYER > MAX_STACK ? MAX_STACK / top : LAYER;
}

export interface FrameLayer {
  state: FlatState;
  /** 3D position of a folded point q of face f. */
  point(f: number, q: Vec2): Vec3;
  alpha: number;
  /**
   * A finer surface than the faces, when a shaped pose curves them (a `puff` swells its faces
   * into many small triangles): the renderer draws these triangles in place of the face
   * corners, and samples the face edges along the surface.
   */
  mesh?: LayerMesh;
}

export interface LayerMesh {
  /** Paper position of every mesh vertex. */
  paper: Vec2[];
  /** Three vertex indices per triangle. */
  tris: ArrayLike<number>;
  /** The face of the state each triangle belongs to. */
  faceOf: ArrayLike<number>;
  /** 3D position of vertex i as part of face f (a vertex shared by stacked faces may stand apart while the pose forms). */
  vertex(f: number, i: number): Vec3;
  /** Into how many pieces the drawn edges are cut, so they follow the surface. */
  edgeSplit: number;
}

export interface Frame {
  layers: FrameLayer[];
  /** Index (into layers) of the layer whose edges of step `step` are highlighted. */
  highlightLayer: number;
  /** The step whose creases glow, or -1. */
  step: number;
}

/** A solver animator: returns the frame of a composite step at progress p, or null to cross-fade. */
export type SolverAnimator = (before: FlatState, after: FlatState, plan: OpPlan, p: number, stepIndex: number) => Frame | null;

let solverAnimator: SolverAnimator | null = null;

/** The solver package registers its keyframe animator here. */
export function setSolverAnimator(fn: SolverAnimator | null): void {
  solverAnimator = fn;
}

const flat = (s: FlatState): FrameLayer['point'] => {
  const k = layerStep(s);
  return (f, q) => [q[0], q[1], s.z[f] * k];
};

/** The paper at rest in state s. */
export function restFrame(s: FlatState, step = -1): Frame {
  return { layers: [{ state: s, point: flat(s), alpha: 1 }], highlightLayer: 0, step };
}

const ease = (p: number): number => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

/** The rank of each face of `after` in `before` (the face its paper came from). */
function parentRanks(before: FlatState, after: FlatState): number[] {
  return after.FV.map((_, f) => {
    const g = faceAtPaper(before, interiorPoint(paperPoly(after, f)));
    return g >= 0 ? before.z[g] : after.z[f];
  });
}

/**
 * The faces that turn about the axis in a fold-and-unfold step: the faces of
 * `after` on the side of `from` that touch the new crease, and every face
 * joined to them across an edge that does not lie on the axis.
 */
export function precreaseMoving(after: FlatState, axis: [Vec2, Vec2], from: Vec2, step: number): number[] {
  const d = norm(sub(axis[1], axis[0]));
  const sideOf = (q: Vec2) => d[0] * (q[1] - axis[0][1]) - d[1] * (q[0] - axis[0][0]);
  const sg = Math.sign(sideOf(from)) || 1;
  const onAxis = (e: number) => {
    const [a, b] = after.EV[e];
    return Math.abs(sideOf(after.Vf[a])) < 1e-7 && Math.abs(sideOf(after.Vf[b])) < 1e-7;
  };
  const faceSide = (f: number) => {
    const P = after.FV[f].map((v) => after.Vf[v]);
    const c: Vec2 = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
    return Math.sign(sideOf(c));
  };
  const newCrease = new Set<number>();
  after.EV.forEach(([a, b], e) => {
    if (after.EA[e] === 'B' || !onAxis(e)) return;
    const pa = after.V[a];
    const pb = after.V[b];
    const made = after.creases.some((c) => c.step === step && onSeg(pa, c.a, c.b) && onSeg(pb, c.a, c.b));
    if (made) newCrease.add(e);
  });
  const seen = new Set<number>();
  const queue: number[] = [];
  newCrease.forEach((e) =>
    after.EF[e].forEach((f) => {
      if (faceSide(f) === sg && !seen.has(f)) {
        seen.add(f);
        queue.push(f);
      }
    }),
  );
  const faceEdges: number[][] = after.FV.map(() => []);
  after.EF.forEach((F, e) => F.forEach((f) => faceEdges[f].push(e)));
  while (queue.length) {
    const f = queue.pop()!;
    for (const e of faceEdges[f]) {
      if (onAxis(e)) continue;
      for (const g of after.EF[e])
        if (!seen.has(g) && faceSide(g) === sg) {
          seen.add(g);
          queue.push(g);
        }
    }
  }
  return [...seen];
}

const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
const norm = (a: Vec2): Vec2 => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
function onSeg(p: Vec2, a: Vec2, b: Vec2): boolean {
  const ab = sub(b, a);
  const ap = sub(p, a);
  const l2 = ab[0] * ab[0] + ab[1] * ab[1];
  if (l2 < 1e-18) return Math.hypot(ap[0], ap[1]) < 1e-6;
  const cr = (ab[0] * ap[1] - ab[1] * ap[0]) / Math.sqrt(l2);
  const t = (ab[0] * ap[0] + ab[1] * ap[1]) / l2;
  return Math.abs(cr) < 1e-6 && t > -1e-6 && t < 1 + 1e-6;
}

/** The frame of one operation (before → after, its plan) at progress p ∈ [0, 1]. */
export function opFrame(before: FlatState, after: FlatState, plan: OpPlan, p: number, stepIndex: number): Frame {
  const a = plan.anim;
  if (p >= 1 && !(a.kind === 'rigid' && a.back)) return restFrame(after, stepIndex);
  if (p <= 0) return restFrame(before, stepIndex);
  switch (a.kind) {
    case 'rigid':
      return rigidFrame(before, after, a, plan, p, stepIndex);
    case 'turn':
      return turnFrame(before, a, ease(p), stepIndex);
    case 'rotate':
      return rotateFrame(before, a, ease(p), stepIndex);
    case 'none':
      return restFrame(after, stepIndex);
    case 'slide':
      return slideFrame(after, a, p, stepIndex);
    case 'solver': {
      const f = solverAnimator?.(before, after, plan, p, stepIndex);
      if (f) return f;
      return crossfade(before, after, p, stepIndex);
    }
    default:
      return crossfade(before, after, p, stepIndex);
  }
}

/** A sheet carried to its place (weave): it turns and travels from where it lay, lifted over the paper and lowered into its layer. */
function slideFrame(after: FlatState, a: AnimPlan, p: number, step: number): Frame {
  const mv = new Set(a.moving ?? []);
  const from = a.from ?? [0, 0];
  const to = a.to ?? from;
  const e = ease(p);
  const r = ((a.deg ?? 0) * Math.PI) / 180;
  // The point q of the result lay at R⁻¹(q − to) + from before the step; at progress e it is turned by e·r and carried e of the way.
  const c0 = Math.cos(-r);
  const s0 = Math.sin(-r);
  const ce = Math.cos(r * e);
  const se = Math.sin(r * e);
  const lift = 0.12 * Math.sin(Math.PI * p);
  const k = layerStep(after);
  const point: FrameLayer['point'] = (f, q) => {
    if (!mv.has(f)) return [q[0], q[1], after.z[f] * k];
    const dx = q[0] - to[0];
    const dy = q[1] - to[1];
    const lx = c0 * dx - s0 * dy;
    const ly = s0 * dx + c0 * dy;
    const cx = from[0] + (to[0] - from[0]) * e;
    const cy = from[1] + (to[1] - from[1]) * e;
    return [cx + ce * lx - se * ly, cy + se * lx + ce * ly, after.z[f] * k + lift];
  };
  return { layers: [{ state: after, point, alpha: 1 }], highlightLayer: 0, step };
}

function crossfade(before: FlatState, after: FlatState, p: number, step: number): Frame {
  const e = ease(p);
  return {
    layers: [
      { state: before, point: flat(before), alpha: 1 - e },
      { state: after, point: flat(after), alpha: e },
    ],
    highlightLayer: 1,
    step,
  };
}

function rigidFrame(before: FlatState, after: FlatState, a: AnimPlan, plan: OpPlan, p: number, step: number): Frame {
  const axis = a.axis;
  if (!axis) return crossfade(before, after, p, step);
  const d = norm(sub(axis[1], axis[0]));
  const n: Vec2 = [-d[1], d[0]];
  const o = axis[0];
  let moving = a.moving ?? [];
  if (a.back && !moving.length) {
    const arrow = plan.marks.find((m) => m.symbol === 'arrow-fold-unfold' || m.symbol === 'arrow-valley' || m.symbol === 'arrow-mountain');
    if (arrow?.a) moving = precreaseMoving(after, axis, arrow.a, step);
  }
  if (!moving.length) return crossfade(before, after, p, step);
  const mv = new Set(moving);
  // Which side of the axis the moving faces lie on in `after`.
  let acc = 0;
  for (const f of moving) for (const v of after.FV[f]) acc += n[0] * (after.Vf[v][0] - o[0]) + n[1] * (after.Vf[v][1] - o[1]);
  const sigma = Math.sign(acc) || 1;
  const dir = a.dir ?? 1;
  const e = ease(p);
  // Rotation away from the rest pose of `after`: a full half-turn at p = 0 for a fold, there and back for a precrease.
  const theta = a.back ? Math.PI * 0.97 * Math.sin(Math.PI * p) : Math.PI * (1 - e);
  const zb = a.back ? after.z : parentRanks(before, after);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const s = dir * sigma;
  const k = layerStep(before, after);
  const point: FrameLayer['point'] = (f, q) => {
    const zr = (zb[f] + (after.z[f] - zb[f]) * e) * k;
    if (!mv.has(f)) return [q[0], q[1], after.z[f] * k];
    const dist = n[0] * (q[0] - o[0]) + n[1] * (q[1] - o[1]);
    const fx = q[0] - n[0] * dist;
    const fy = q[1] - n[1] * dist;
    return [fx + n[0] * dist * cos, fy + n[1] * dist * cos, s * dist * sin + zr];
  };
  return { layers: [{ state: after, point, alpha: 1 }], highlightLayer: 0, step };
}

function turnFrame(s: FlatState, a: AnimPlan, e: number, step: number): Frame {
  const [lo, hi] = bbox(s.Vf);
  const vertical = (a.turnAxis ?? 'vertical') === 'vertical';
  const c = vertical ? (lo[0] + hi[0]) / 2 : (lo[1] + hi[1]) / 2;
  const t = Math.PI * e;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const k = layerStep(s);
  const point: FrameLayer['point'] = (f, q) => {
    const z = s.z[f] * k;
    if (vertical) {
      const x = q[0] - c;
      return [c + x * cos - z * sin, q[1], x * sin + z * cos];
    }
    const y = q[1] - c;
    return [q[0], c + y * cos - z * sin, y * sin + z * cos];
  };
  return { layers: [{ state: s, point, alpha: 1 }], highlightLayer: 0, step };
}

function rotateFrame(s: FlatState, a: AnimPlan, e: number, step: number): Frame {
  const [lo, hi] = bbox(s.Vf);
  const cx = (lo[0] + hi[0]) / 2;
  const cy = (lo[1] + hi[1]) / 2;
  const t = (((a.deg ?? 0) * Math.PI) / 180) * e;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const k = layerStep(s);
  const point: FrameLayer['point'] = (f, q) => {
    const x = q[0] - cx;
    const y = q[1] - cy;
    return [cx + x * cos - y * sin, cy + x * sin + y * cos, s.z[f] * k];
  };
  return { layers: [{ state: s, point, alpha: 1 }], highlightLayer: 0, step };
}

/** One animated part of a step: an operation that changes the paper or the view. */
export interface Segment {
  before: FlatState;
  after: FlatState;
  plan: OpPlan;
}

const segCache = new WeakMap<TimelineStep, Segment[]>();

/**
 * The animated parts of a step. A step with one moving operation animates
 * it directly; a step of several operations is folded again op by op, so
 * every operation gets its own motion.
 */
export function segments(step: TimelineStep): Segment[] {
  const hit = segCache.get(step);
  if (hit) return hit;
  const moving = step.plans.filter((pl) => pl.anim.kind !== 'none');
  let out: Segment[];
  if (moving.length <= 1) {
    out = [{ before: step.before, after: step.after, plan: moving[0] ?? step.plans[0] ?? { marks: [], anim: { kind: 'none' }, words: { ru: '', en: '' } } }];
  } else {
    out = [];
    try {
      let s = step.before;
      for (const op of step.def.do) {
        const r = applyOp(s, op, step.index);
        if (r.plan.anim.kind !== 'none') out.push({ before: s, after: r.state, plan: r.plan });
        s = r.state;
      }
      // The last segment ends in the timeline's own state, so the step joins the next one exactly.
      if (out.length) out[out.length - 1].after = step.after;
    } catch {
      out = [{ before: step.before, after: step.after, plan: { ...moving[0], anim: { kind: 'crossfade' } } }];
    }
  }
  segCache.set(step, out);
  return out;
}

/** The frame of a step at progress p ∈ [0, 1]. */
export function stepFrame(step: TimelineStep, p: number): Frame {
  const segs = segments(step);
  if (p >= 1) return restFrame(step.after, step.index);
  if (p <= 0) return restFrame(step.before, step.index);
  const k = Math.min(segs.length - 1, Math.floor(p * segs.length));
  const local = p * segs.length - k;
  const seg = segs[k];
  return opFrame(seg.before, seg.after, seg.plan, local, step.index);
}

/** The frame at timeline position t ∈ [0, N]: the integer part is the step, the fraction its progress. */
export function frameAt(tl: Timeline, t: number): Frame {
  const n = tl.steps.length;
  if (!n) return restFrame(tl.final);
  if (t <= 0) return restFrame(tl.start);
  if (t >= n) return restFrame(tl.final, n - 1);
  const i = Math.floor(t);
  // At rest after a step, the creases that step made keep glowing.
  if (t - i < 1e-9 && i > 0) return restFrame(tl.steps[i - 1].after, i - 1);
  return stepFrame(tl.steps[i], t - i);
}

/** Seconds one step plays at speed ×1: longer for composite folds and for steps of several operations. */
export function stepDuration(step: TimelineStep): number {
  const segs = segments(step);
  let s = 0;
  for (const g of segs) s += g.plan.anim.kind === 'rigid' || g.plan.anim.kind === 'slide' ? 1.4 : g.plan.anim.kind === 'none' ? 0.3 : 1.8;
  return Math.max(0.6, s);
}
