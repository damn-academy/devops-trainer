// The solver's animator for the player (anim.ts): register it with
//   const m = await import('./solver/player'); setSolverAnimator(m.frameAnimator);
// A composite step is cross-faded by the player until its keyframes are ready:
// the first call for a step starts the solve in the worker and returns null.

import { restFrame, type Frame, type LayerMesh, type SolverAnimator } from '../anim';
import type { ShapedPose } from '../ops/shape';
import type { FlatState, OpPlan, Vec2 } from '../types';
import { faceAffines, foldedToPaper } from '../state';
import { applyA } from '../geom';
import { animateAsync } from './client';
import type { SolverAnimation } from './index';

interface Entry {
  anim?: SolverAnimation;
  failed?: boolean;
  /** Mesh triangles of each face of `after`. */
  byFace?: number[][];
}

const cache = new WeakMap<FlatState, WeakMap<FlatState, Entry>>();

function entryFor(before: FlatState, after: FlatState, plan: OpPlan): Entry {
  let m = cache.get(after);
  if (!m) {
    m = new WeakMap();
    cache.set(after, m);
  }
  let e = m.get(before);
  if (!e) {
    const entry: Entry = {};
    e = entry;
    m.set(before, entry);
    animateAsync(before, after, plan.anim, 16)
      .then((a) => {
        entry.anim = a;
        entry.byFace = facesOfMesh(after.FV.length, a.faceOf);
      })
      .catch(() => {
        entry.failed = true;
      });
  }
  return e;
}

/** Barycentric weights of p in triangle abc (paper coordinates). */
function bary(p: Vec2, a: Vec2, b: Vec2, c: Vec2): [number, number, number] {
  const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(d) < 1e-15) return [1, 0, 0];
  const u = ((b[0] - p[0]) * (c[1] - p[1]) - (c[0] - p[0]) * (b[1] - p[1])) / d;
  const v = ((c[0] - p[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (c[1] - p[1])) / d;
  return [u, v, 1 - u - v];
}

/** A point of face f of `state` (folded coordinates q) placed by a solved mesh. */
function meshPoint(state: FlatState, mesh: { paper: Vec2[]; tris: Uint32Array }, byFace: number[][], pos: ArrayLike<number>, f: number, q: Vec2): [number, number, number] {
  const anim = mesh;
  const paper = foldedToPaper(state, f, q);
  const tris = byFace[f] ?? [];
  let best: [number, number, number] = [1, 0, 0];
  let bt = tris[0] ?? 0;
  let worst = -Infinity;
  for (const t of tris) {
    const w = bary(paper, anim.paper[anim.tris[3 * t]], anim.paper[anim.tris[3 * t + 1]], anim.paper[anim.tris[3 * t + 2]]);
    const m = Math.min(w[0], w[1], w[2]);
    if (m > worst) {
      worst = m;
      best = w;
      bt = t;
    }
    if (m >= -1e-9) break;
  }
  const ia = 3 * anim.tris[3 * bt], ib = 3 * anim.tris[3 * bt + 1], ic = 3 * anim.tris[3 * bt + 2];
  return [
    best[0] * pos[ia] + best[1] * pos[ib] + best[2] * pos[ic],
    best[0] * pos[ia + 1] + best[1] * pos[ib + 1] + best[2] * pos[ic + 1],
    best[0] * pos[ia + 2] + best[1] * pos[ib + 2] + best[2] * pos[ic + 2],
  ];
}

function facesOfMesh(faces: number, faceOf: ArrayLike<number>): number[][] {
  const byFace: number[][] = Array.from({ length: faces }, () => []);
  for (let t = 0; t < faceOf.length; t++) byFace[faceOf[t]].push(t);
  return byFace;
}

/** The player's solver animator: a frame of `after`'s faces placed by the solver's keyframes. */
export const frameAnimator: SolverAnimator = (before, after, plan, p, stepIndex): Frame | null => {
  const e = entryFor(before, after, plan);
  if (!e.anim || !e.byFace) return null;
  const anim = e.anim;
  const byFace = e.byFace;
  const pos = Float32Array.from(anim.at(p));
  return {
    layers: [{ state: after, alpha: 1, point: (f, q) => meshPoint(after, anim, byFace, pos, f, q) }],
    highlightLayer: 0,
    step: stepIndex,
  };
};

/**
 * The frame of a model's shaped ending (final.shaping): the faces of the shaped state placed
 * by the solved pose. `p` in [0, 1] moves every point from the flat last state to that pose.
 */
export function shapedFrame(pose: ShapedPose, p = 1, step = -1): Frame {
  const state = pose.state;
  const byFace = facesOfMesh(state.FV.length, pose.faceOf);
  const flat = restFrame(state).layers[0];
  const k = p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
  const A = faceAffines(state);
  const P = pose.positions;
  // The pose's own triangles carry its curvature: a swollen face is cut finer than its corners.
  const mesh: LayerMesh | undefined = pose.curved
      ? {
          paper: pose.paper,
          tris: pose.tris,
          faceOf: pose.faceOf,
          edgeSplit: 8,
          vertex(f, i) {
            const to: [number, number, number] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
            if (k >= 1) return to;
            const from = flat.point(f, applyA(A[f], pose.paper[i]));
            return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
          },
        }
      : undefined;
  return {
    layers: [
      {
        state,
        alpha: 1,
        mesh,
        point(f, q) {
          const to = meshPoint(state, pose, byFace, pose.positions, f, q);
          if (k >= 1) return to;
          const from = flat.point(f, q);
          return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
        },
      },
    ],
    highlightLayer: 0,
    step,
  };
}
