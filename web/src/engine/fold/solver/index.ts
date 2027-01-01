// The solver's public API. Load it lazily (`await import('.../solver')`) or
// through the worker client (./client.ts): the kernel and the player do not
// import it statically.
//
// - solvePose: a whole crease pattern folded from the flat sheet to a given
//   percentage of its fold angles (fold.sim, final.shaping kind 'sim').
// - keyframes / solverAnimator: the motion of one step between two flat
//   states, for composite operations the rigid animation cannot show.

import type { AnimPlan, Assign, FlatState, Vec2 } from '../types';
import { foldVertices, linesToCP, solveLayers } from '../flatfolder';
import { Sim, type SimParams } from './core';
import { faceAffines, faceAtPaper } from '../state';
import { anglesIn, angleOf, edgeCreases, foldedPose, GAP, simInput, stateMesh, type CPLike, type Mesh } from './mesh';

export { Sim, DEFAULTS } from './core';
export type { SimInput, SimParams, SimEdge } from './core';
export { stateMesh, triangulate, foldedPose, anglesIn, angleOf, edgeCreases, simInput, GAP } from './mesh';
export type { Mesh, CPLike } from './mesh';

/** A crease pattern as plain data (the form of fold.cp tasks). */
export interface CpDef {
  /** The sheet outline, counter-clockwise. Default: the unit square. */
  boundary?: Vec2[];
  vertices: Vec2[];
  /** Creases as [from, to, assignment] over `vertices`. */
  creases: [number, number, Assign][];
}

export interface Pose {
  /** 3 numbers per mesh vertex; the first `vertexCount` are the crease pattern's vertices. */
  positions: Float32Array;
  tris: Uint32Array;
  /** Crease-pattern face of every triangle. */
  faceOf: Uint32Array;
  vertexCount: number;
  /** Paper position of every mesh vertex. */
  paper: Vec2[];
  /** Largest relative stretch of a bar (0.01 = 1 %). */
  strain: number;
  /** Largest gap between a fold angle and its target, radians. */
  angleError: number;
  /** Solver steps taken. */
  steps: number;
}

export interface PoseOptions {
  /** Which creases fold: every M/V crease (default) or the creases with these tags. */
  creases?: 'all' | string[];
  /** Share of the target angles, 0..1 (default 1; flat folds are held at 0.98 so layers stay apart). */
  percent?: number;
  /** Fold precreases ('F' with `pre`) too; default: only when the state has no folded crease. */
  usePre?: boolean;
  /** Override the assignment of tagged creases. */
  assign?: { tag: string; mv: 'M' | 'V' }[];
  /** Ramp stages from 0 to `percent` (default 8). */
  stages?: number;
  /** Solver steps per stage at most (default 1500). */
  stepsPerStage?: number;
  params?: Partial<SimParams>;
}

const isState = (x: FlatState | CpDef): x is FlatState => Array.isArray((x as FlatState).FV);

/** The crease pattern of a CpDef as faces and edges. */
export function cpGraph(cp: CpDef): CPLike {
  const boundary = cp.boundary ?? [[0, 0], [1, 0], [1, 1], [0, 1]];
  const lines: [Vec2, Vec2][] = [];
  const as: Assign[] = [];
  boundary.forEach((p, i) => {
    lines.push([p, boundary[(i + 1) % boundary.length]]);
    as.push('B');
  });
  for (const [a, b, x] of cp.creases) {
    lines.push([cp.vertices[a], cp.vertices[b]]);
    as.push(x);
  }
  const g = linesToCP(lines);
  const EA = g.EL.map((L) => {
    // A boundary line wins over a crease lying on it.
    if (L.some((l) => as[l] === 'B')) return 'B' as Assign;
    return as[L[L.length - 1]] ?? 'F';
  });
  return { V: g.V, EV: g.EV, EA, FV: g.FV, EF: g.EF };
}

/** Target fold angle per edge of a crease pattern under pose options (assignments, `pre` of precreases, tags, overrides). */
export function poseTargets(src: FlatState | CPLike, opt: PoseOptions): (e: number) => number {
  const scale = opt.percent ?? 1;
  const creases = isState(src as FlatState) && (src as FlatState).creases ? edgeCreases(src as FlatState) : null;
  const tags = opt.creases && opt.creases !== 'all' ? new Set(opt.creases) : null;
  const over = new Map((opt.assign ?? []).map((a) => [a.tag, a.mv]));
  // Precreases fold with their recorded assignment only on a sheet that is
  // merely precreased; in a folded state they stay flat as the kernel left them.
  const usePre = opt.usePre ?? !src.EA.some((a) => a === 'M' || a === 'V');
  return (e) => {
    const c = creases?.[e] ?? null;
    const named = c ? [...(c.tags ?? []), ...(c.tag ? [c.tag] : [])] : [];
    if (tags && !named.some((t) => tags.has(t))) return 0;
    let a: Assign | undefined = src.EA[e];
    const set = [...named].reverse().find((t) => over.has(t));
    if (set) a = over.get(set);
    else if (usePre && (a === 'F' || a === 'U') && c?.pre) a = c.pre;
    return angleOf(a, Math.min(scale, 0.98));
  };
}

/** Whether a crease pattern folds flat with a valid layer order (the Flat-Folder port). */
export function layerCheck(g: CPLike): { ok: true; pairs: number } | { ok: false; reason: string } {
  const { Vf, Ff } = foldVertices(g.V, g.FV, g.EV, g.EA);
  const r = solveLayers(g.EV, g.EA, g.EF, g.FV, Vf, Ff);
  return r.ok ? { ok: true, pairs: r.pairs.length } : { ok: false, reason: r.reason };
}

/** Folds a crease pattern from the flat sheet to `percent` of its fold angles. */
export function solvePose(src: FlatState | CpDef, opt: PoseOptions = {}): Pose {
  const g: CPLike = isState(src) ? src : cpGraph(src);
  const target = poseTargets(isState(src) ? src : g, opt);
  const mesh = stateMesh(g, () => 0);
  const goal = mesh.edge.map((e) => target(e));
  const sim = new Sim(simInput(mesh), opt.params);
  const stages = opt.stages ?? 8;
  const per = opt.stepsPerStage ?? 1500;
  for (let k = 1; k <= stages; k++) {
    const t = k / stages;
    goal.forEach((a, i) => sim.setTarget(i, a * t));
    sim.run(per, 1e-5, Math.min(per, 500));
  }
  sim.run(per * 2, 5e-6, Math.min(per, 500));
  return poseOf(sim, mesh, g.V.length);
}

function poseOf(sim: Sim, mesh: Mesh, vertexCount: number): Pose {
  return {
    positions: Float32Array.from(sim.pos),
    tris: mesh.tris,
    faceOf: mesh.faceOf,
    vertexCount,
    paper: mesh.paper,
    strain: sim.strain(),
    angleError: sim.angleError(),
    steps: sim.steps,
  };
}

export interface SolverAnimation {
  /** Mesh of the state after the step (vertex i < vertexCount is after.V[i]). */
  tris: Uint32Array;
  faceOf: Uint32Array;
  vertexCount: number;
  paper: Vec2[];
  /** Positions at t = k / (frames.length − 1); the last frame is the exact flat-folded state after the step. */
  frames: Float32Array[];
  /** Positions at progress t ∈ [0, 1], linearly between keyframes. */
  at(t: number): Float32Array;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

/**
 * Keyframes of one step: the solver starts from the flat-folded state before
 * the step (laid on the crease pattern after it) and drives every fold angle
 * from its value before to its value after; a fold-and-unfold goes to the
 * precrease's angle and back. The largest face that keeps its place is held
 * fixed; in a step that names its moving faces, every face that keeps its
 * place is.
 */
export function keyframes(before: FlatState, after: FlatState, plan: AnimPlan, n = 16): SolverAnimation {
  n = Math.max(2, Math.min(32, n));
  const mesh = stateMesh(after);
  const start = foldedPose(before, mesh);
  const end = foldedPose(after, mesh);
  const a0 = anglesIn(before, mesh);
  const a1 = Float64Array.from(mesh.edge, (e) => angleOf(after.EA[e]));
  // fold-and-unfold: the new crease goes to its precrease angle at mid-step.
  const mid = new Float64Array(mesh.hinges.length);
  if (plan.back) {
    const cr = edgeCreases(after);
    // The step's own creases are the newest ones.
    const newest = after.creases.reduce((m, c) => Math.max(m, c.step), -1);
    mesh.edge.forEach((e, i) => {
      const c = cr[e];
      if (c && c.step === newest && c.pre) mid[i] = angleOf(c.pre, 0.9);
    });
  }
  // Hold the faces that are at the same place before and after (see above).
  const fixed: number[] = [];
  let bestArea = 0;
  let bestFace = -1;
  const faces = new Map<number, number[]>();
  for (let t = 0; t < mesh.faceOf.length; t++) {
    const f = mesh.faceOf[t];
    const list = faces.get(f) ?? [];
    for (let k = 0; k < 3; k++) list.push(mesh.tris[3 * t + k]);
    faces.set(f, list);
  }
  // A face keeps its place when the paper maps to the same folded place before and after (the
  // poses alone cannot tell: their vertices on folded edges are pushed apart by the layer gaps).
  const affBefore = faceAffines(before);
  const affAfter = faceAffines(after);
  for (const [f, vs] of faces) {
    if (plan.moving?.includes(f)) continue;
    const F = after.FV[f];
    const c: Vec2 = [F.reduce((m, v) => m + after.V[v][0], 0) / F.length, F.reduce((m, v) => m + after.V[v][1], 0) / F.length];
    const fb = faceAtPaper(before, c);
    const still = fb >= 0 ? affBefore[fb].every((x, i) => Math.abs(x - affAfter[f][i]) < 1e-6) : vs.every((v) => Math.hypot(start[3 * v] - end[3 * v], start[3 * v + 1] - end[3 * v + 1]) < 1e-6);
    if (!still) continue;
    // A step that names its moving faces (a squash, a petal fold) is made with the rest of the
    // model held down: every face outside the moving part that keeps its place stays fixed.
    if (plan.moving) for (const v of vs) fixed.push(v);
    let area = 0;
    for (let i = 0; i < F.length; i++) {
      const p = after.V[F[i]], q = after.V[F[(i + 1) % F.length]];
      area += p[0] * q[1] - p[1] * q[0];
    }
    if (Math.abs(area) > bestArea) {
      bestArea = Math.abs(area);
      bestFace = f;
    }
  }
  if (bestFace >= 0) fixed.push(...faces.get(bestFace)!);
  const held = [...new Set(fixed)];
  const sim = new Sim(simInput(mesh, start, a0, held));
  const frames: Float32Array[] = [Float32Array.from(start)];
  for (let k = 1; k < n; k++) {
    const t = k / n;
    mesh.hinges.forEach((_, i) => {
      let a: number;
      if (plan.back && mid[i]) a = t < 0.5 ? mid[i] * ease(t * 2) : mid[i] * (1 - ease(t * 2 - 1));
      else a = a0[i] + (a1[i] - a0[i]) * ease(t);
      // Flat folds are kept a little open in the motion, so layers do not meet.
      sim.setTarget(i, Math.max(-Math.PI * 0.985, Math.min(Math.PI * 0.985, a)));
    });
    sim.run(400, 5e-3, 30);
    frames.push(Float32Array.from(sim.pos));
  }
  frames.push(Float32Array.from(end));
  return animationOf(mesh, after.V.length, frames);
}

function animationOf(mesh: Mesh, vertexCount: number, frames: Float32Array[]): SolverAnimation {
  const buf = new Float32Array(frames[0].length);
  return {
    tris: mesh.tris,
    faceOf: mesh.faceOf,
    vertexCount,
    paper: mesh.paper,
    frames,
    at(t: number) {
      const x = Math.max(0, Math.min(1, t)) * (frames.length - 1);
      const i = Math.min(frames.length - 2, Math.floor(x));
      const u = x - i;
      const A = frames[i], B = frames[i + 1];
      for (let j = 0; j < buf.length; j++) buf[j] = A[j] + (B[j] - A[j]) * u;
      return buf;
    },
  };
}

/** The animator the player registers with anim.ts (`setSolverAnimator(solverAnimator)`). */
export function solverAnimator(before: FlatState, after: FlatState, plan: AnimPlan): SolverAnimation {
  return keyframes(before, after, plan, 16);
}

export { GAP as LAYER_GAP };
