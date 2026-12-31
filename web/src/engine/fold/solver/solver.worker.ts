// The solver in a worker, so long solves do not stop the page (see client.ts).
// Messages: { id, op: 'pose', src, opt } → Pose; { id, op: 'animate', before, after, plan, n } → SolverAnimation without `at`.

import { keyframes, solvePose } from './index';

interface Req {
  id: number;
  op: 'pose' | 'animate' | 'shape';
  args: unknown[];
}

self.onmessage = async (ev: MessageEvent<Req>) => {
  const { id, op, args } = ev.data;
  try {
    if (op === 'pose') {
      const p = solvePose(args[0] as Parameters<typeof solvePose>[0], args[1] as Parameters<typeof solvePose>[1]);
      (self as unknown as Worker).postMessage({ id, ok: true, value: p }, [p.positions.buffer]);
    } else if (op === 'animate') {
      const a = keyframes(...(args as Parameters<typeof keyframes>));
      const value = { tris: a.tris, faceOf: a.faceOf, vertexCount: a.vertexCount, paper: a.paper, frames: a.frames };
      (self as unknown as Worker).postMessage({ id, ok: true, value }, a.frames.map((f) => f.buffer));
    } else {
      const { shapePose } = await import('../ops/shape');
      const p = shapePose(...(args as Parameters<typeof shapePose>));
      (self as unknown as Worker).postMessage({ id, ok: true, value: p }, [p.positions.buffer]);
    }
  } catch (e) {
    (self as unknown as Worker).postMessage({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
