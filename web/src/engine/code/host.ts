// The page side of the runner: one worker per tab, shared by every editor
// on the page; requests queue and run one at a time. While a request runs
// the host writes SIGINT into Pyodide's interrupt buffer every 50 ms, so
// the harness can look at the Stop flag and the clock; a request that
// outlives its deadline by more than the grace time (a built-in that runs
// long by itself, a worker without shared memory) terminates the worker,
// and the next request starts a fresh one from the browser's cache.

import { CTL, INPUT_BYTES, writeLine } from './control';
import type { CheckReport, CodeTask, ErrInfo, LangId, RunRequest, RunResult, StructCheck, Trace, WorkerEvent, WorkerRequest } from './types';

export interface RequestHooks {
  onOut?(stream: 'stdout' | 'stderr', text: string): void;
  /** The program called input(): the page shows a field and answers with answerInput(). */
  onInput?(prompt: string): void;
  onProgress?(phase: string, ratio?: number): void;
}

interface Pending {
  id: number;
  req: WorkerRequest;
  hooks: RequestHooks;
  resolve(v: unknown): void;
  reject(e: Error): void;
  graceMs: number;
  timer?: ReturnType<typeof setTimeout>;
}

const GRACE = 3000;

export class CodeRunner {
  private worker: Worker | null = null;
  private control: Int32Array | null = null;
  private stdin: Uint8Array | null = null;
  private interrupt: Uint8Array | null = null;
  private queue: Pending[] = [];
  private active: Pending | null = null;
  private poker: ReturnType<typeof setInterval> | null = null;
  private nextId = 1;
  private waitingInput = false;
  /** Shared memory is available: Stop without restarting and interactive input(). */
  readonly isolated = typeof SharedArrayBuffer !== 'undefined' && (globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated === true;
  /** Measured once per worker, for the report of load times. */
  loadedAt: Partial<Record<LangId, number>> = {};

  constructor(private makeWorker: () => Worker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'code-runner' })) {}

  private ensure(): Worker {
    if (this.worker) return this.worker;
    const w = this.makeWorker();
    this.worker = w;
    w.onmessage = (e: MessageEvent<WorkerEvent>) => this.onEvent(e.data);
    w.onerror = (e) => {
      e.preventDefault?.();
      this.crash({ type: 'MemoryLimit', message: e.message || 'the worker stopped' });
    };
    let init: WorkerRequest = { op: 'init', base: import.meta.env?.BASE_URL ?? '/' };
    if (this.isolated) {
      const c = new SharedArrayBuffer(16);
      const s = new SharedArrayBuffer(INPUT_BYTES);
      const i = new SharedArrayBuffer(4);
      this.control = new Int32Array(c);
      this.stdin = new Uint8Array(s);
      this.interrupt = new Uint8Array(i);
      init = { ...init, control: c, stdin: s, interrupt: i };
    }
    w.postMessage({ id: 0, req: init });
    return w;
  }

  private onEvent(ev: WorkerEvent) {
    const p = this.active;
    if (!p || ev.id !== p.id) return;
    if (ev.kind === 'out') p.hooks.onOut?.(ev.stream, ev.text);
    else if (ev.kind === 'progress') p.hooks.onProgress?.(ev.phase, ev.ratio);
    else if (ev.kind === 'input') {
      this.waitingInput = true;
      if (p.hooks.onInput) p.hooks.onInput(ev.prompt);
      else this.answerInput(null);
    } else if (ev.kind === 'done' || ev.kind === 'fail') {
      this.finish();
      if (ev.kind === 'done') p.resolve(ev.result);
      else p.reject(new Error(ev.error));
      this.pump();
    }
  }

  private finish() {
    if (this.active?.timer) clearTimeout(this.active.timer);
    if (this.poker) clearInterval(this.poker);
    this.poker = null;
    this.active = null;
    this.waitingInput = false;
  }

  /** The worker died or was terminated: the active request ends with `error`, the next one starts a new worker. */
  private crash(error: ErrInfo) {
    const p = this.active;
    this.worker?.terminate();
    this.worker = null;
    this.loadedAt = {};
    this.loading.clear();
    this.finish();
    if (p) p.resolve(this.failedResult(p.req, error));
    this.pump();
  }

  private failedResult(req: WorkerRequest, error: ErrInfo): unknown {
    if (req.op === 'run') return { ok: false, stdout: '', stderr: '', error, ms: 0 } satisfies RunResult;
    if (req.op === 'trace') return { lang: req.lang, steps: [], truncated: false, error, stdout: '' } satisfies Trace;
    if (req.op === 'check') return { task: req.task.id, lang: req.task.lang, pass: false, tests: [], seed: req.seed, ms: 0, timedOut: true, error } as CheckReport;
    throw new Error(error.type);
  }

  private pump() {
    if (this.active || !this.queue.length) return;
    const p = this.queue.shift()!;
    this.active = p;
    const w = this.ensure();
    if (this.control) Atomics.store(this.control, CTL.stop, 0);
    if (this.interrupt) {
      const buf = this.interrupt;
      this.poker = setInterval(() => {
        if (!this.waitingInput) buf[0] = 2;
      }, 50);
    }
    const arm = () => {
      if (p.timer) clearTimeout(p.timer);
      p.timer = setTimeout(() => {
        // Waiting for the learner's input is not the program's time.
        if (this.waitingInput) return arm();
        this.crash({ type: 'TimeLimit', message: '' });
      }, p.graceMs);
    };
    arm();
    w.postMessage({ id: p.id, req: p.req });
  }

  private send<T>(req: WorkerRequest, hooks: RequestHooks, graceMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ id: this.nextId++, req, hooks, resolve: resolve as (v: unknown) => void, reject, graceMs });
      this.pump();
    });
  }

  /** Loads a language ahead of time (the indicator over the editor). */
  private loading = new Map<LangId, Promise<{ ms: number; memory: number }>>();

  /** Loads a language ahead of time (the indicator over the editor); every editor of the page shares one load. */
  load(lang: LangId, hooks: RequestHooks = {}): Promise<{ ms: number; memory: number }> {
    let p = this.loading.get(lang);
    if (!p) {
      const t0 = performance.now();
      p = this.send<{ memory: number }>({ op: 'load', lang }, hooks, 120_000).then(
        (r) => {
          const ms = performance.now() - t0;
          this.loadedAt[lang] = ms;
          return { ms, memory: r.memory };
        },
        (e: Error) => {
          this.loading.delete(lang);
          throw e;
        },
      );
      this.loading.set(lang, p);
    }
    return p;
  }

  run(req: RunRequest, hooks: RequestHooks = {}): Promise<RunResult> {
    return this.send({ op: 'run', req }, hooks, (req.limits?.timeMs ?? 5000) + GRACE + 60_000 * Number(this.loadedAt[req.lang] === undefined));
  }

  check(task: CodeTask, src: string, seed: string, exam = false, hooks: RequestHooks = {}): Promise<CheckReport> {
    return this.send({ op: 'check', task, src, seed, exam }, hooks, (task.totalMs ?? 30_000) + GRACE + 60_000 * Number(this.loadedAt[task.lang] === undefined));
  }

  trace(lang: LangId, src: string, opts: { stdin?: string[]; maxSteps?: number; layers?: string[] } = {}, hooks: RequestHooks = {}): Promise<Trace> {
    return this.send({ op: 'trace', lang, src, ...opts }, hooks, 20_000 + 60_000 * Number(this.loadedAt[lang] === undefined));
  }

  structure(lang: LangId, src: string, rules: StructCheck[]): Promise<{ holds: boolean; line?: number }[]> {
    return this.send({ op: 'ast', lang, src, rules }, {}, 20_000);
  }

  /** The line the learner typed for input(), or null for the end of input. */
  answerInput(line: string | null) {
    this.waitingInput = false;
    if (this.control && this.stdin) writeLine(this.control, this.stdin, line);
  }

  /** Stop: the flag first; if the program does not stop within 1.5 s, the worker is terminated. */
  stop() {
    const p = this.active;
    if (!p) return;
    if (this.control) {
      Atomics.store(this.control, CTL.stop, 1);
      if (this.waitingInput) this.answerInput(null);
      setTimeout(() => {
        if (this.active === p) this.crash({ type: 'Stopped', message: '' });
      }, 1500);
    } else this.crash({ type: 'Stopped', message: '' });
  }

  get busy(): boolean {
    return !!this.active;
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    for (const p of this.queue) p.reject(new Error('disposed'));
    this.queue = [];
    this.finish();
  }
}

let shared: CodeRunner | null = null;

/** The tab's runner: one interpreter per tab, reused between tasks (csintro §10.1). */
export function tabRunner(): CodeRunner {
  shared ??= new CodeRunner();
  return shared;
}
