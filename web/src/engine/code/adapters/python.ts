// Python through Pyodide (CPython compiled to WebAssembly, MPL-2.0). The
// adapter loads Pyodide once per worker, loads the harness (harness.py) as
// the module `_dt_harness` and talks to it with JSON strings, so no Python
// proxies leak into the orchestrator. Limits work through Pyodide's
// interrupt buffer: the host writes SIGINT every 50–100 ms, the harness's
// handler calls `poll` below, and `poll` answers from the deadline, the
// heap size and the output size.

import type { AdapterCaps, Arg, DefineResult, Env, LangAdapter, RunCtx, RuleResult } from '../adapter';
import { STOP } from '../adapter';
import type { CallResult, ErrInfo, RunRequest, RunResult, StructCheck, Trace } from '../types';
import harnessSrc from './harness.py?raw';

/** The part of the Pyodide API the adapter uses. */
interface Pyodide {
  version: string;
  runPython(code: string, opts?: { globals?: unknown }): unknown;
  pyimport(name: string): Record<string, (...a: unknown[]) => unknown>;
  globals: { set(k: string, v: unknown): void; get(k: string): unknown };
  setInterruptBuffer(b: Uint8Array): void;
  setStdout(o: { write(buf: Uint8Array): number } | { batched(s: string): void }): void;
  setStderr(o: { write(buf: Uint8Array): number } | { batched(s: string): void }): void;
  setStdin(o: { stdin(): string | null | undefined; isatty?: boolean }): void;
  loadPackage?(names: string[]): Promise<unknown>;
  _module: { HEAPU8: Uint8Array };
}

const CAPS: AdapterCaps = { trace: true, structure: true, ticks: true, lines: true, files: true, mutants: true };

export function pythonAdapter(env: Env): LangAdapter {
  let py: Pyodide | null = null;
  let H: Record<string, (...a: unknown[]) => unknown> = {};
  let loading: Promise<void> | null = null;
  let memLimit = 256 * 2 ** 20;
  let outLimit = 200_000;
  let out = '';
  let err = '';
  let outOver = false;
  let live = false;
  let stdinLines: string[] | 'interactive' | undefined;
  let reload = false;
  const decoder = { out: new TextDecoder(), err: new TextDecoder() };

  const heap = () => (py ? py._module.HEAPU8.length : 0);
  const poll = (): number => {
    if (outOver) return STOP.output;
    if (heap() > memLimit) return STOP.memory;
    return env.poll();
  };

  const write = (stream: 'stdout' | 'stderr') => (buf: Uint8Array) => {
    const text = (stream === 'stdout' ? decoder.out : decoder.err).decode(buf, { stream: true });
    if (stream === 'stdout') out += text;
    else err += text;
    if (out.length + err.length > outLimit) outOver = true;
    else if (live) env.out(stream, text);
    return buf.length;
  };

  const load = async () => {
    if (py && !reload) return;
    if (!loading || reload) {
      reload = false;
      loading = (async () => {
        if (!env.loadPyodide) throw new Error('This environment cannot load Pyodide');
        env.progress?.('python', 0);
        py = (await env.loadPyodide()) as Pyodide;
        py.setStdout({ write: write('stdout') });
        py.setStderr({ write: write('stderr') });
        py.setStdin({
          stdin: () => {
            if (stdinLines === 'interactive') {
              const line = env.ask?.('');
              return line === null || line === undefined ? null : line + '\n';
            }
            if (!stdinLines || !stdinLines.length) return null;
            return stdinLines.shift()! + '\n';
          },
        });
        py.globals.set('__dt_src', harnessSrc);
        py.runPython("import sys, types\n_m = types.ModuleType('_dt_harness')\nexec(compile(__dt_src, '_dt_harness.py', 'exec'), _m.__dict__)\nsys.modules['_dt_harness'] = _m\ndel _m, __dt_src");
        H = py.pyimport('_dt_harness');
        H.install(poll);
        // Only now: a SIGINT that arrived before the handler was installed would interrupt the harness.
        if (env.interrupt) py.setInterruptBuffer(env.interrupt);
        env.progress?.('python', 1);
      })();
    }
    await loading;
  };

  const begin = (ctx: RunCtx) => {
    for (const [name, src] of Object.entries(ctx.inject?.python ?? {})) H.add_module(name, src);
    memLimit = ctx.limits.memoryMb * 2 ** 20;
    outLimit = ctx.limits.outputChars;
    out = '';
    err = '';
    outOver = false;
    live = !!ctx.live;
    stdinLines = ctx.stdin === 'interactive' ? 'interactive' : ctx.stdin ? [...ctx.stdin] : undefined;
    env.setDeadline(ctx.limits.timeMs);
  };
  const end = (e?: ErrInfo) => {
    env.setDeadline(null);
    // The WebAssembly memory never shrinks: after the memory limit the interpreter is loaded again.
    if (e?.type === 'MemoryLimit') reload = true;
  };
  const parse = <T>(s: unknown): T => JSON.parse(String(s)) as T;

  const adapter: LangAdapter = {
    id: 'python',
    caps: CAPS,
    load: () => load(),
    async run(req: RunRequest, ctx: RunCtx): Promise<RunResult> {
      await load();
      const t0 = performance.now();
      H.put_files(JSON.stringify(req.files ?? {}));
      begin(ctx);
      const r = parse<{ ok: boolean; error?: ErrInfo; ticks: number }>(H.run(req.src, ctx.count ?? ''));
      end(r.error);
      const files = parse<Record<string, string>>(H.get_files());
      return { ok: r.ok, stdout: out, stderr: err, error: r.error, ms: performance.now() - t0, ticks: r.ticks, files };
    },
    async define(src: string, ctx: RunCtx): Promise<DefineResult> {
      await load();
      begin(ctx);
      const r = parse<{ ok: boolean; handle?: number; names?: string[]; error?: ErrInfo }>(H.define(src, ctx.count ?? ''));
      end(r.error);
      return r.ok ? { ok: true, handle: r.handle!, names: r.names ?? [], stdout: out } : { ok: false, error: r.error!, stdout: out };
    },
    async call(handle: number, fn: string, args: Arg[], ctx: RunCtx): Promise<CallResult> {
      await load();
      const t0 = performance.now();
      const refs: Record<number, [number, string]> = {};
      const vals = args.map((a, i) => {
        if ('fnRef' in a) {
          refs[i] = [a.fnRef.handle, a.fnRef.name];
          return { t: 'none' };
        }
        return a;
      });
      begin(ctx);
      const r = parse<{ ok: boolean; value?: CallResult['value']; error?: ErrInfo; ticks?: number }>(H.call(handle, fn, JSON.stringify(vals), JSON.stringify(refs), ctx.count ?? ''));
      end(r.error);
      return { ok: r.ok, value: r.value, error: r.error, stdout: out, ticks: r.ticks, ms: performance.now() - t0 };
    },
    async generate(handle: number, fn: string, seed: number, i: number, ctx: RunCtx): Promise<CallResult> {
      await load();
      const t0 = performance.now();
      begin(ctx);
      const r = parse<{ ok: boolean; value?: CallResult['value']; error?: ErrInfo }>(H.gen_call(handle, fn, seed, i));
      end(r.error);
      return { ok: r.ok, value: r.value, error: r.error, stdout: out, ms: performance.now() - t0 };
    },
    release(handle: number) {
      if (py) H.release(handle);
    },
    async exec(handle: number, src: string, ctx: RunCtx) {
      await load();
      const t0 = performance.now();
      begin(ctx);
      const r = parse<{ ok: boolean; value?: string; error?: ErrInfo }>(H.exec_in(handle, src));
      end(r.error);
      return { ok: r.ok, stdout: out, stderr: err, error: r.error, ms: performance.now() - t0, ...(r.value !== undefined ? { value: r.value } : {}) };
    },
    async structure(src: string, rules: StructCheck[]) {
      await load();
      const r = parse<{ ok: boolean; results?: RuleResult[]; error?: ErrInfo }>(H.structure(src, JSON.stringify(rules.map((x) => ({ rule: x.rule, fn: x.fn })))));
      return r.ok ? { ok: true as const, results: r.results!.map((x) => ({ holds: x.holds, ...(x.line ? { line: x.line } : {}) })) } : { ok: false as const, error: r.error! };
    },
    async trace(src: string, opts: { stdin?: string[]; maxSteps: number; ctx: RunCtx }): Promise<Trace> {
      await load();
      begin({ ...opts.ctx, stdin: opts.stdin ?? opts.ctx.stdin });
      const proxy = (s: string) => {
        if (live) env.out('stdout', s);
      };
      const r = parse<Omit<Trace, 'lang'>>(H.trace(src, opts.maxSteps, proxy));
      end(r.error);
      return { lang: 'python', ...r };
    },
    async mutants(src: string, count: number, seed: number) {
      await load();
      return parse<string[]>(H.mutants(src, count, seed));
    },
    memory: () => heap(),
    async reset() {
      if (py) py.runPython('import gc; _dt_harness = __import__("_dt_harness"); _dt_harness._modules.clear(); gc.collect()');
    },
  };
  return adapter;
}

