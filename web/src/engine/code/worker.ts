// The runner's Web Worker. It removes every way out to the network before
// any learner code runs (fetch, XMLHttpRequest, WebSocket, importScripts,
// nested workers, storage), keeps the originals in this closure for the
// privileged loads only (Pyodide's own files and packages), and serves the
// host's requests through the runtime (runtime.ts).
//
// Shared memory from the host (control.ts) carries the Stop flag, the
// interactive input() line and Pyodide's interrupt buffer.

import type { Env } from './adapter';
import { STOP } from './adapter';
import { CTL, readLine } from './control';
import { createRuntime } from './runtime';
import type { WorkerEvent, WorkerRequest } from './types';
import { PYODIDE_VERSION } from './version';

const scope = self as unknown as Record<string, unknown> & { postMessage(m: WorkerEvent): void; onmessage: ((e: MessageEvent<{ id: number; req: WorkerRequest }>) => void) | null };

// ── lockdown ──
const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'Worker', 'SharedWorker', 'RTCPeerConnection', 'BroadcastChannel', 'indexedDB', 'caches', 'fetchLater'];
const saved = new Map<string, unknown>();
const lock = () => {
  for (const k of NETWORK) {
    if (!(k in scope)) continue;
    saved.set(k, scope[k]);
    try {
      Object.defineProperty(scope, k, { value: undefined, configurable: true, writable: true });
    } catch {
      /* a property the worker scope does not let us change */
    }
  }
};
const unlock = () => {
  for (const [k, v] of saved) Object.defineProperty(scope, k, { value: v, configurable: true, writable: true });
};
let privileged = 0;
const withNetwork = async <T>(fn: () => Promise<T>): Promise<T> => {
  if (privileged++ === 0) unlock();
  try {
    return await fn();
  } finally {
    if (--privileged === 0) lock();
  }
};
lock();

// ── shared memory ──
let control: Int32Array | null = null;
let stdinBuf: Uint8Array | null = null;
let interrupt: Uint8Array | undefined;
let base = '/';
let deadline: number | null = null;
let current = 0;

// Output is posted in batches: a print loop must not flood the page with messages.
let pending: { stream: 'stdout' | 'stderr'; text: string } | null = null;
let lastFlush = 0;
const flush = () => {
  if (pending) scope.postMessage({ id: current, kind: 'out', stream: pending.stream, text: pending.text });
  pending = null;
  lastFlush = Date.now();
};

const env: Env = {
  poll() {
    if (control && Atomics.load(control, CTL.stop) === 1) return STOP.user;
    if (deadline !== null && Date.now() > deadline) return STOP.time;
    return STOP.none;
  },
  setDeadline(ms) {
    deadline = ms === null ? null : Date.now() + ms;
  },
  ask(prompt) {
    if (!control || !stdinBuf) return null;
    flush();
    scope.postMessage({ id: current, kind: 'input', prompt });
    const t0 = Date.now();
    const line = readLine(control, stdinBuf);
    // Time spent waiting for the learner is not the program's time.
    if (deadline !== null) deadline += Date.now() - t0;
    return line;
  },
  out(stream, text) {
    if (pending && pending.stream !== stream) flush();
    pending = pending ? { stream, text: pending.text + text } : { stream, text };
    if (pending.text.length > 4096 || Date.now() - lastFlush > 40) flush();
  },
  async loadPyodide() {
    const url = `${base}pyodide/${PYODIDE_VERSION}/`;
    return withNetwork(async () => {
      const mod = (await import(/* @vite-ignore */ `${url}pyodide.mjs`)) as { loadPyodide(o: { indexURL: string }): Promise<unknown> };
      return mod.loadPyodide({ indexURL: url });
    });
  },
  get interrupt() {
    return interrupt;
  },
  withNetwork,
  progress(phase, ratio) {
    scope.postMessage({ id: current, kind: 'progress', phase, ...(ratio !== undefined ? { ratio } : {}) });
  },
};

const runtime = createRuntime(env);

async function serve(req: WorkerRequest): Promise<unknown> {
  switch (req.op) {
    case 'init':
      if (req.control) control = new Int32Array(req.control);
      if (req.stdin) stdinBuf = new Uint8Array(req.stdin);
      if (req.interrupt) interrupt = new Uint8Array(req.interrupt);
      if (req.base) base = req.base;
      return { isolated: !!control, version: PYODIDE_VERSION };
    case 'load': {
      const a = await runtime.adapter(req.lang);
      return { memory: a.memory?.() ?? 0 };
    }
    case 'run':
      return runtime.run(req.req, { interactive: !!control });
    case 'check':
      return runtime.check(req.task, req.src, req.seed, req.exam);
    case 'trace':
      return runtime.trace(req.lang, req.src, { stdin: req.stdin, maxSteps: req.maxSteps, layers: req.layers, interactive: !!control });
    case 'ast':
      return runtime.structure(req.lang, req.src, req.rules);
  }
}

scope.onmessage = (e) => {
  const { id, req } = e.data;
  current = id;
  if (control) Atomics.store(control, CTL.stop, 0);
  serve(req).then(
    (result) => {
      flush();
      scope.postMessage({ id, kind: 'done', result });
    },
    (err: Error) => {
      flush();
      scope.postMessage({ id, kind: 'fail', error: err?.message ?? String(err) });
    },
  );
};
