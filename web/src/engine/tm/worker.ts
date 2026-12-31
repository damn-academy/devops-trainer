// Runs a one-tape machine to its halt in a Web Worker, so a run of tens of
// millions of steps (BB(5)) does not block the page. The page posts
// { spec, limit, input } and receives progress messages and the result.

import type { TMSpec } from './core';
import { runFast } from './fast';

export interface TmJob {
  spec: TMSpec;
  limit: number;
  input?: string;
}

export type TmWorkerMsg =
  | { kind: 'progress'; steps: number }
  | { kind: 'done'; steps: number; outcome: string; state: string; head: number; tape: [number, string][]; bounds: [number, number]; marks: number; ms: number };

self.onmessage = (ev: MessageEvent<TmJob>) => {
  const { spec, limit, input } = ev.data;
  const t0 = performance.now();
  const r = runFast(spec, limit, {
    input,
    every: 1 << 21,
    progress: (steps) => {
      (self as unknown as Worker).postMessage({ kind: 'progress', steps } satisfies TmWorkerMsg);
    },
  });
  (self as unknown as Worker).postMessage({ kind: 'done', steps: r.steps, outcome: r.outcome, state: r.state, head: r.head, tape: [...r.tape], bounds: r.bounds, marks: r.marks, ms: performance.now() - t0 } satisfies TmWorkerMsg);
};
