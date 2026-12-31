// The solver's animator for the player (anim.ts): register it with
//   const m = await import('./solver/player'); setSolverAnimator(m.frameAnimator);
// A composite step is cross-faded by the player until its keyframes are ready:
// the first call for a step starts the solve in the worker and returns null.

import type { Frame, SolverAnimator } from '../anim';
import type { FlatState, OpPlan, Vec2 } from '../types';
import { foldedToPaper } from '../state';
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
        const byFace: number[][] = after.FV.map(() => []);
        for (let t = 0; t < a.faceOf.length; t++) byFace[a.faceOf[t]].push(t);
        entry.byFace = byFace;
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

/** The player's solver animator: a frame of `after`'s faces placed by the solver's keyframes. */
export const frameAnimator: SolverAnimator = (before, after, plan, p, stepIndex): Frame | null => {
  const e = entryFor(before, after, plan);
  if (!e.anim || !e.byFace) return null;
  const anim = e.anim;
  const byFace = e.byFace;
  const pos = Float32Array.from(anim.at(p));
  return {
    layers: [
      {
        state: after,
        alpha: 1,
        point(f, q) {
          const paper = foldedToPaper(after, f, q);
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
        },
      },
    ],
    highlightLayer: 0,
    step: stepIndex,
  };
};
