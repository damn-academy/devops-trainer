// Runs the solver in a worker when the page has workers, and in the page
// (dynamic import) when it does not (Node tests, old browsers). Every call is
// async; the solver code is loaded only on the first call.

import type { AnimPlan, FlatState } from '../types';
import type { CpDef, Pose, PoseOptions, SolverAnimation } from './index';
import type { AnyShaping, ShapedPose } from '../ops/shape';

let worker: Worker | null = null;
let next = 1;
const waiting = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (worker) return worker;
  if (typeof Worker === 'undefined') return null;
  try {
    worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  worker.onmessage = (ev: MessageEvent<{ id: number; ok: boolean; value?: unknown; error?: string }>) => {
    const w = waiting.get(ev.data.id);
    if (!w) return;
    waiting.delete(ev.data.id);
    if (ev.data.ok) w.ok(ev.data.value);
    else w.fail(new Error(ev.data.error));
  };
  worker.onerror = () => {
    for (const w of waiting.values()) w.fail(new Error('the solver worker stopped'));
    waiting.clear();
    worker = null;
  };
  return worker;
}

function call<T>(op: 'pose' | 'animate' | 'shape', args: unknown[]): Promise<T> {
  const w = getWorker();
  if (!w) return Promise.reject(new Error('no worker'));
  const id = next++;
  return new Promise<T>((ok, fail) => {
    waiting.set(id, { ok: ok as (v: unknown) => void, fail });
    w.postMessage({ id, op, args });
  });
}

/** A whole crease pattern folded to a share of its angles (fold.sim, shaping 'sim'). */
export async function poseAsync(src: FlatState | CpDef, opt?: PoseOptions): Promise<Pose> {
  try {
    return await call<Pose>('pose', [src, opt]);
  } catch {
    const m = await import('./index');
    return m.solvePose(src, opt);
  }
}

/** The 3D pose after shaping (§5.3). */
export async function shapeAsync(s: FlatState, shaping: AnyShaping[]): Promise<ShapedPose> {
  try {
    return await call<ShapedPose>('shape', [s, shaping]);
  } catch {
    const m = await import('../ops/shape');
    return m.shapePose(s, shaping);
  }
}

/** Keyframes of one step for the player (anim.ts). */
export async function animateAsync(before: FlatState, after: FlatState, plan: AnimPlan, n = 16): Promise<SolverAnimation> {
  try {
    const v = await call<Omit<SolverAnimation, 'at'>>('animate', [before, after, plan, n]);
    const buf = new Float32Array(v.frames[0].length);
    return {
      ...v,
      at(t: number) {
        const x = Math.max(0, Math.min(1, t)) * (v.frames.length - 1);
        const i = Math.min(v.frames.length - 2, Math.floor(x));
        const u = x - i;
        const A = v.frames[i], B = v.frames[i + 1];
        for (let j = 0; j < buf.length; j++) buf[j] = A[j] + (B[j] - A[j]) * u;
        return buf;
      },
    };
  } catch {
    const m = await import('./index');
    return m.keyframes(before, after, plan, n);
  }
}
