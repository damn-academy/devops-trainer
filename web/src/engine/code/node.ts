// The Node twin of the runner: the same runtime (runtime.ts) in-process, with
// Pyodide loaded from node_modules and the time limit of Python enforced by
// a small worker thread that writes SIGINT into the interrupt buffer every
// 50 ms, as the browser host does. Tests and CI use it, so a task's
// reference, alternative and wrong solutions are judged exactly as in the
// learner's tab.

import { Worker } from 'node:worker_threads';
import type { Env } from './adapter';
import { STOP } from './adapter';
import { createRuntime, type Runtime } from './runtime';

export interface NodeRunner extends Runtime {
  /** Live output of runs, for debugging. */
  output: string;
  close(): Promise<void>;
}

export function createNodeRunner(): NodeRunner {
  const sab = new SharedArrayBuffer(4);
  const interrupt = new Uint8Array(sab);
  let deadline: number | null = null;
  let poker: Worker | null = null;
  const startPoker = () => {
    if (poker) return;
    poker = new Worker(
      `const { workerData } = require('node:worker_threads');
       const b = new Uint8Array(workerData);
       const s = new Int32Array(new SharedArrayBuffer(4));
       for (;;) { Atomics.wait(s, 0, 0, 50); b[0] = 2; }`,
      { eval: true, workerData: sab },
    );
    poker.unref();
  };
  const runner = {} as NodeRunner;
  const env: Env = {
    node: true,
    poll: () => (deadline !== null && Date.now() > deadline ? STOP.time : STOP.none),
    setDeadline: (ms) => {
      deadline = ms === null ? null : Date.now() + ms;
    },
    out: (_s, text) => {
      runner.output += text;
    },
    async loadPyodide() {
      const { loadPyodide } = await import('pyodide');
      const py = await loadPyodide();
      startPoker();
      return py;
    },
    interrupt,
    withNetwork: (fn) => fn(),
  };
  Object.assign(runner, createRuntime(env), {
    output: '',
    async close() {
      await poker?.terminate();
      poker = null;
    },
  });
  return runner;
}
