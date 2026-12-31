// JavaScript and TypeScript. The learner's code is parsed by acorn,
// instrumented (js-instrument.ts) and run with `new Function` inside the
// runner's worker, whose network APIs were removed before any learner code
// ran (worker.ts). TypeScript goes through sucrase (MIT), which only strips
// types and keeps line numbers; type errors are not reported.
//
// A worker cannot interrupt its own synchronous code, so the instrumented
// ticks poll the limits every 1024 loop iterations and calls; a built-in
// that runs long by itself ('x'.repeat(1e9)) is stopped by the host, which
// terminates the worker after the deadline and starts a fresh one.

import type { AdapterCaps, Arg, DefineResult, Env, LangAdapter, RunCtx } from '../adapter';
import { STOP } from '../adapter';
import { makeRng } from '../rng';
import type { CallResult, ErrInfo, HeapObj, LangId, RunRequest, RunResult, StructCheck, Trace, TraceFrame, TraceStep, TraceVal, Val } from '../types';
import { fromJS, reprJS, toJS, Tuple } from '../values';
import { hasTopLevelAwait, instrumentTicks, instrumentTrace, jsMutants, jsRule, JsSyntaxError, parseJs, topNames } from './js-instrument';

const CAPS: AdapterCaps = { trace: true, structure: true, ticks: true, lines: false, files: false, mutants: true };

class Limit extends Error {
  constructor(public kind: string) {
    super(kind);
    this.name = 'Limit';
  }
}

const REASON: Record<number, string> = { [STOP.user]: 'Stopped', [STOP.time]: 'TimeLimit', [STOP.memory]: 'MemoryLimit', [STOP.output]: 'OutputLimit' };

/** Line offset of `new Function` bodies in stack traces, measured once. */
let fnOffset: number | null = null;
function measureOffset(): number {
  if (fnOffset !== null) return fnOffset;
  try {
    new Function('__probe', 'throw new Error("probe")')(0);
  } catch (e) {
    const m = lineOf(e as Error, 0);
    fnOffset = m ? m - 1 : 2;
  }
  return fnOffset ?? 2;
}

function lineOf(e: Error, offset: number): number | undefined {
  const stack = String(e?.stack ?? '');
  for (const l of stack.split('\n')) {
    if (!/anonymous|eval|Function/.test(l)) continue;
    const m = /:(\d+):(\d+)\)?\s*$/.exec(l);
    if (m) return Number(m[1]) - offset;
  }
  return undefined;
}

/** Console formatting close to Node's. */
function fmt(args: unknown[]): string {
  return args.map((a) => (typeof a === 'string' ? a : reprJS(fromJS(a), false))).join(' ');
}

interface Module {
  names: Map<string, unknown>;
}

export function jsAdapter(env: Env, lang: LangId = 'javascript'): LangAdapter {
  let out = '';
  let err = '';
  let outLimit = 200_000;
  let live = false;
  let stdin: string[] | 'interactive' | undefined;
  let ticks = 0;
  let sucrase: null | ((src: string) => string) = null;
  const modules = new Map<number, Module>();
  let next = 1;

  const write = (stream: 'stdout' | 'stderr', text: string) => {
    if (stream === 'stdout') out += text;
    else err += text;
    if (out.length + err.length > outLimit) throw new Limit('OutputLimit');
    if (live) env.out(stream, text);
  };
  const consoleObj = {
    log: (...a: unknown[]) => write('stdout', fmt(a) + '\n'),
    info: (...a: unknown[]) => write('stdout', fmt(a) + '\n'),
    debug: (...a: unknown[]) => write('stdout', fmt(a) + '\n'),
    error: (...a: unknown[]) => write('stderr', fmt(a) + '\n'),
    warn: (...a: unknown[]) => write('stderr', fmt(a) + '\n'),
    table: (x: unknown) => write('stdout', fmt([x]) + '\n'),
  };
  const readLine = (prompt?: unknown): string | null => {
    if (prompt !== undefined && prompt !== null && prompt !== '') write('stdout', String(prompt));
    if (stdin === 'interactive') return env.ask?.(String(prompt ?? '')) ?? null;
    if (!stdin || !stdin.length) return null;
    return stdin.shift()!;
  };

  const poll = () => {
    const r = env.poll();
    if (r) throw new Limit(REASON[r] ?? 'Stopped');
  };
  // The tracer's state lives here so the hooks can reach it.
  let tracer: TraceRecorder | null = null;
  const dt = {
    t() {
      ticks++;
      if ((ticks & 1023) === 0) poll();
    },
    G: (g: Getter) => tracer?.global(g),
    s: (line: number, g: Getter) => tracer?.step(line, g),
    e: (name: string, line: number, g: Getter) => tracer?.enter(name, line, g),
    x: () => tracer?.exit(),
    ex: (e: unknown) => tracer?.exception(e),
    r: (v: unknown, line: number) => (tracer ? tracer.ret(v, line) : v),
    tuple: (...items: unknown[]) => new Tuple(items),
  };

  const toJsSource = async (src: string): Promise<string> => {
    if (lang !== 'typescript') return src;
    if (!sucrase) {
      const mod = await import('sucrase');
      sucrase = (s: string) => mod.transform(s, { transforms: ['typescript'], disableESTransforms: true }).code;
    }
    return sucrase(src);
  };

  // Globals the layers inject (RunCtx.inject.js) become extra parameters of the compiled function.
  let injected: [string, unknown][] = [];
  const invoke = (fn: (...a: unknown[]) => unknown) => fn(dt, consoleObj, readLine, readLine, readLine, ...injected.map(([, v]) => v));
  const compile = async (src: string, mode: 'ticks' | 'trace', exportNames: boolean): Promise<{ fn: (...a: unknown[]) => unknown } | { error: ErrInfo }> => {
    try {
      const parsed = parseJs(await toJsSource(src));
      let code = mode === 'ticks' ? instrumentTicks(parsed) : instrumentTrace(parsed);
      if (exportNames) code += `\n;return [${topNames(parsed.ast).map((n) => `[${JSON.stringify(n)},()=>${n}]`).join(',')}];`;
      // Top-level await needs an async function; plain code keeps synchronous semantics.
      const Ctor = hasTopLevelAwait(parsed.ast) ? (Object.getPrototypeOf(async function () {}).constructor as FunctionConstructor) : Function;
      const fn = new Ctor('__dt', 'console', 'input', 'prompt', 'readline', ...injected.map(([k]) => k), '"use strict";' + code) as (...a: unknown[]) => unknown;
      return { fn };
    } catch (e) {
      if (e instanceof JsSyntaxError) return { error: e.info };
      if (e instanceof SyntaxError) return { error: { type: 'SyntaxError', message: e.message } };
      throw e;
    }
  };

  const errInfo = (e: unknown): ErrInfo => {
    if (e instanceof Limit) return { type: e.kind, message: '' };
    if (e instanceof Error) {
      const info: ErrInfo = { type: e.name || 'Error', message: e.message };
      const line = lineOf(e, measureOffset());
      if (line && line > 0) info.line = line;
      if (e instanceof RangeError && /call stack/i.test(e.message)) info.type = 'RangeError';
      const nm = /^(\S+) is not defined$/.exec(e.message) ?? /^Cannot access '(.+)' before initialization$/.exec(e.message) ?? /^can't access lexical declaration '(.+)' before initialization$/.exec(e.message);
      if (e.name === 'ReferenceError' && nm) info.name = nm[1];
      info.trace = `${info.type}: ${e.message}${info.line ? ` (line ${info.line})` : ''}`;
      return info;
    }
    return { type: 'Thrown', message: reprJS(fromJS(e)), trace: `Uncaught ${reprJS(fromJS(e))}` };
  };

  const begin = (ctx: RunCtx) => {
    out = '';
    err = '';
    outLimit = ctx.limits.outputChars;
    live = !!ctx.live;
    stdin = ctx.stdin === 'interactive' ? 'interactive' : ctx.stdin ? [...ctx.stdin] : undefined;
    ticks = 0;
    env.setDeadline(ctx.limits.timeMs);
  };
  const end = () => env.setDeadline(null);

  /** Awaits a promise the code returned, with the deadline left. */
  const settle = async (v: unknown, ctx: RunCtx): Promise<unknown> => {
    if (!(v instanceof Promise)) return v;
    return Promise.race([v, new Promise((_, rej) => setTimeout(() => rej(new Limit('TimeLimit')), ctx.limits.timeMs))]);
  };

  const adapter: LangAdapter = {
    id: lang,
    caps: CAPS,
    async load() {
      measureOffset();
      if (lang === 'typescript') await toJsSource('');
    },
    async run(req: RunRequest, ctx: RunCtx): Promise<RunResult> {
      const t0 = performance.now();
      injected = Object.entries(ctx.inject?.js ?? {});
      const c = await compile(req.src, 'ticks', false);
      if ('error' in c) return { ok: false, stdout: '', stderr: '', error: c.error, ms: 0 };
      begin(ctx);
      try {
        await settle(invoke(c.fn), ctx);
        return { ok: true, stdout: out, stderr: err, ms: performance.now() - t0, ticks };
      } catch (e) {
        return { ok: false, stdout: out, stderr: err, error: errInfo(e), ms: performance.now() - t0, ticks };
      } finally {
        end();
      }
    },
    async define(src: string, ctx: RunCtx): Promise<DefineResult> {
      injected = Object.entries(ctx.inject?.js ?? {});
      const c = await compile(src, 'ticks', true);
      if ('error' in c) return { ok: false, error: c.error, stdout: '' };
      begin(ctx);
      try {
        const pairs = (await settle(invoke(c.fn), ctx)) as [string, () => unknown][];
        const names = new Map<string, unknown>();
        for (const [k, g] of pairs) {
          try {
            names.set(k, g());
          } catch {
            /* still in its temporal dead zone: the program stopped before it */
          }
        }
        const handle = next++;
        modules.set(handle, { names });
        return { ok: true, handle, names: [...names].filter(([, v]) => typeof v === 'function').map(([k]) => k), stdout: out };
      } catch (e) {
        return { ok: false, error: errInfo(e), stdout: out };
      } finally {
        end();
      }
    },
    async call(handle: number, fn: string, args: Arg[], ctx: RunCtx): Promise<CallResult> {
      const t0 = performance.now();
      const m = modules.get(handle);
      const f = m?.names.get(fn);
      if (typeof f !== 'function') return { ok: false, error: { type: 'MissingFunction', message: fn, name: fn }, stdout: '', ms: 0 };
      const jsArgs = args.map((a) => ('fnRef' in a ? modules.get(a.fnRef.handle)?.names.get(a.fnRef.name) : toJS(a as Val)));
      begin(ctx);
      try {
        const v = await settle((f as (...a: unknown[]) => unknown)(...jsArgs), ctx);
        return { ok: true, value: fromJS(v), stdout: out, ticks, ms: performance.now() - t0 };
      } catch (e) {
        return { ok: false, error: errInfo(e), stdout: out, ticks, ms: performance.now() - t0 };
      } finally {
        end();
      }
    },
    async generate(handle: number, fn: string, seed: number, i: number, ctx: RunCtx): Promise<CallResult> {
      const t0 = performance.now();
      const m = modules.get(handle);
      const f = m?.names.get(fn);
      if (typeof f !== 'function') return { ok: false, error: { type: 'MissingFunction', message: fn, name: fn }, stdout: '', ms: 0 };
      const key = `__rng_${seed}`;
      let rng = m!.names.get(key) as ReturnType<typeof makeRng> | undefined;
      if (!rng) {
        rng = makeRng(seed);
        m!.names.set(key, rng);
      }
      begin(ctx);
      try {
        const v = (f as (...a: unknown[]) => unknown)(rng, i);
        const val = fromJS(Array.isArray(v) ? v : [v]);
        return { ok: true, value: val, stdout: out, ms: performance.now() - t0 };
      } catch (e) {
        return { ok: false, error: errInfo(e), stdout: out, ms: performance.now() - t0 };
      } finally {
        end();
      }
    },
    release(handle: number) {
      modules.delete(handle);
    },
    async structure(src: string, rules: StructCheck[]) {
      try {
        const { ast } = parseJs(await toJsSource(src));
        return { ok: true as const, results: rules.map((r) => jsRule(ast, r.rule, r.fn)) };
      } catch (e) {
        if (e instanceof JsSyntaxError) return { ok: false as const, error: e.info };
        throw e;
      }
    },
    async trace(src: string, opts: { stdin?: string[]; maxSteps: number; ctx: RunCtx }): Promise<Trace> {
      injected = Object.entries(opts.ctx.inject?.js ?? {});
      const c = await compile(src, 'trace', false);
      if ('error' in c) return { lang, steps: [], truncated: false, error: c.error, stdout: '' };
      begin({ ...opts.ctx, stdin: opts.stdin ?? opts.ctx.stdin });
      tracer = new TraceRecorder(opts.maxSteps, () => out, poll);
      let error: ErrInfo | undefined;
      try {
        await settle(invoke(c.fn), opts.ctx);
      } catch (e) {
        if (!(e instanceof Limit && e.kind === 'StepLimit')) error = errInfo(e);
      } finally {
        end();
      }
      const t = tracer;
      tracer = null;
      return { lang, steps: t.steps, truncated: t.truncated, ...(error ? { error } : {}), stdout: out };
    },
    async mutants(src: string, count: number, seed: number) {
      return jsMutants(await toJsSource(src), count, seed);
    },
    async reset() {
      modules.clear();
    },
  };
  return adapter;
}

// ── the tracer's recorder ──────────────────────────────────────────────────

type Getter = () => [string, () => unknown][];

interface LiveFrame {
  id: number;
  func: string;
  line: number;
  getter: Getter;
}

const MAX_ITEMS = 30;
const MAX_DEPTH = 6;

class TraceRecorder {
  steps: TraceStep[] = [];
  truncated = false;
  private globalGetter: Getter = () => [];
  private stack: LiveFrame[] = [];
  private nextFrame = 2;
  private ids = new WeakMap<object, string>();
  private nextId = 1;
  private retVal: { v: unknown } | null = null;

  constructor(
    private max: number,
    private stdout: () => string,
    private poll: () => void,
  ) {}

  global(g: Getter) {
    this.globalGetter = g;
  }

  step(line: number, g: Getter) {
    this.poll();
    if (this.stack.length) {
      const top = this.stack[this.stack.length - 1];
      top.line = line;
      top.getter = g;
    } else {
      this.globalGetter = g;
      this.globalLine = line;
    }
    this.record('line', line);
  }

  private globalLine = 1;

  enter(func: string, line: number, g: Getter) {
    this.stack.push({ id: this.nextFrame++, func, line, getter: g });
    this.record('call', line);
  }

  ret(v: unknown, line: number) {
    this.retVal = { v };
    const top = this.stack[this.stack.length - 1];
    if (top) top.line = line;
    return v;
  }

  exit() {
    const top = this.stack[this.stack.length - 1];
    if (top) {
      const heap: Record<string, HeapObj> = {};
      const ret = this.val(this.retVal ? this.retVal.v : undefined, heap, 0);
      this.record('return', top.line, { ret, heap });
    }
    this.retVal = null;
    this.stack.pop();
  }

  exception(e: unknown) {
    const top = this.stack[this.stack.length - 1];
    const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    if (top && !(e instanceof Limit)) this.record('exception', top.line, { exception: msg });
  }

  private record(event: TraceStep['event'], line: number, extra?: { ret?: TraceVal; heap?: Record<string, HeapObj>; exception?: string }) {
    if (this.steps.length >= this.max) {
      this.truncated = true;
      throw new Limit('StepLimit');
    }
    const heap: Record<string, HeapObj> = extra?.heap ?? {};
    const frames: TraceFrame[] = [{ id: 1, func: 'global', line: this.stack.length ? this.globalLine : line, vars: this.vars(this.globalGetter, heap) }];
    for (const f of this.stack) frames.push({ id: f.id, func: f.func, line: f.line, vars: this.vars(f.getter, heap) });
    const top = this.stack[this.stack.length - 1];
    const step: TraceStep = { event, line, func: top ? top.func : 'global', stdout: this.stdout(), frames, heap };
    if (extra?.ret) step.ret = extra.ret;
    if (extra?.exception) step.exception = extra.exception;
    this.steps.push(step);
  }

  private vars(g: Getter, heap: Record<string, HeapObj>): [string, TraceVal][] {
    const out: [string, TraceVal][] = [];
    for (const [name, read] of g()) {
      let v: unknown;
      try {
        v = read();
      } catch {
        continue; // declared but not initialised yet (temporal dead zone)
      }
      out.push([name, this.val(v, heap, 0)]);
    }
    return out;
  }

  private val(v: unknown, heap: Record<string, HeapObj>, depth: number): TraceVal {
    if (v === null || v === undefined || (typeof v !== "object" && typeof v !== "function")) {
      const type = v === null ? 'null' : typeof v;
      const p = typeof v === 'string' ? JSON.stringify(v.length > 200 ? v.slice(0, 199) + '…' : v) : typeof v === 'bigint' ? `${v}n` : String(v);
      return { p, type };
    }
    const o = v as object;
    let id = this.ids.get(o);
    if (!id) {
      id = String(this.nextId++);
      this.ids.set(o, id);
    }
    if (!(id in heap)) {
      heap[id] = { type: 'object', kind: 'other' };
      heap[id] = this.obj(o, heap, depth + 1);
    }
    return { ref: id };
  }

  private obj(o: object, heap: Record<string, HeapObj>, depth: number): HeapObj {
    const type = typeof o === 'function' ? 'function' : Array.isArray(o) ? 'Array' : (o.constructor?.name ?? 'Object');
    if (depth > MAX_DEPTH) return { type, kind: 'other', repr: '…', more: 1 };
    if (typeof o === 'function') {
      const src = Function.prototype.toString.call(o);
      if (/^class\b/.test(src)) return { type: 'class', kind: 'class', repr: (o as { name: string }).name };
      return { type: 'function', kind: 'function', repr: `${(o as { name: string }).name || 'anonymous'}(${(src.match(/^[^(]*\(([^)]*)\)/)?.[1] ?? '').replace(/\s+/g, ' ')})` };
    }
    if (Array.isArray(o)) {
      const items = o.slice(0, MAX_ITEMS).map((x) => this.val(x, heap, depth));
      return { type, kind: 'list', items, ...(o.length > MAX_ITEMS ? { more: o.length - MAX_ITEMS } : {}) };
    }
    if (o instanceof Set) {
      const xs = [...o];
      return { type: 'Set', kind: 'set', items: xs.slice(0, MAX_ITEMS).map((x) => this.val(x, heap, depth)), ...(xs.length > MAX_ITEMS ? { more: xs.length - MAX_ITEMS } : {}) };
    }
    if (o instanceof Map) {
      const xs = [...o];
      return { type: 'Map', kind: 'dict', entries: xs.slice(0, MAX_ITEMS).map(([k, x]) => [this.val(k, heap, depth), this.val(x, heap, depth)]), ...(xs.length > MAX_ITEMS ? { more: xs.length - MAX_ITEMS } : {}) };
    }
    const entries = Object.entries(o);
    const plain = Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null;
    return {
      type,
      kind: plain ? 'dict' : 'object',
      ...(plain ? { entries: entries.slice(0, MAX_ITEMS).map(([k, x]) => [{ p: JSON.stringify(k), type: 'string' }, this.val(x, heap, depth)] as [TraceVal, TraceVal]) } : { fields: entries.slice(0, MAX_ITEMS).map(([k, x]) => [k, this.val(x, heap, depth)] as [string, TraceVal]) }),
      ...(entries.length > MAX_ITEMS ? { more: entries.length - MAX_ITEMS } : {}),
    };
  }
}
