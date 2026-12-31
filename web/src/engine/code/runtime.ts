// The runner's core, independent of where it runs: it keeps one adapter per
// language, loads it on first use and serves run, check, trace and
// structure requests. The browser worker (worker.ts) and the Node twin
// (node.ts) wrap this same object, so a check gives the same report in CI
// as in the learner's tab.

import './adapters/index';
import './layers/index';
import { adapterFactory, limitsOf, type Env, type LangAdapter, type RunCtx } from './adapter';
import { runCheck } from './checks';
import { layersFor, transformSource } from './extensions';
import type { CheckReport, CodeTask, LangId, RunRequest, RunResult, StructCheck, Trace } from './types';

export interface Runtime {
  adapter(lang: LangId): Promise<LangAdapter>;
  run(req: RunRequest, opts?: { interactive?: boolean }): Promise<RunResult>;
  check(task: CodeTask, src: string, seed: string, exam?: boolean): Promise<CheckReport>;
  trace(lang: LangId, src: string, opts?: { stdin?: string[]; maxSteps?: number; layers?: string[]; interactive?: boolean }): Promise<Trace>;
  structure(lang: LangId, src: string, rules: StructCheck[]): Promise<{ holds: boolean; line?: number }[]>;
}

export function createRuntime(env: Env): Runtime {
  const adapters = new Map<LangId, LangAdapter>();
  const adapter = async (lang: LangId): Promise<LangAdapter> => {
    let a = adapters.get(lang);
    if (!a) {
      const make = adapterFactory(lang);
      if (!make) throw new Error(`Unknown language: ${lang}`);
      a = make(env);
      adapters.set(lang, a);
    }
    await a.load(env);
    return a;
  };
  const ctxFor = (lang: LangId, layerIds: string[] | undefined, extra: Partial<RunCtx>): RunCtx => {
    const ls = layersFor(layerIds, lang);
    return {
      limits: limitsOf(extra.limits),
      layers: layerIds,
      inject: { python: Object.assign({}, ...ls.map((l) => l.python ?? {})), js: Object.assign({}, ...ls.map((l) => l.js?.() ?? {})) },
      ...extra,
    };
  };

  return {
    adapter,
    async run(req, opts) {
      const a = await adapter(req.lang);
      const ls = layersFor(req.layers, req.lang);
      const src = transformSource(req.src, req.lang, ls);
      const ctx = ctxFor(req.lang, req.layers, { limits: limitsOf(req.limits), live: true, stdin: req.stdin ?? (opts?.interactive ? 'interactive' : undefined) });
      const r = await a.run({ ...req, src }, ctx);
      for (const l of ls) {
        if (!l.collect) continue;
        r.extra = { ...(r.extra ?? {}), [l.id]: await l.collect(a, r) };
      }
      return r;
    },
    check: (task, src, seed, exam) => runCheck(task, src, seed, { adapterFor: adapter, exam }),
    async trace(lang, src, opts) {
      const a = await adapter(lang);
      if (!a.trace) throw new Error(`${lang} has no step tracer`);
      const ls = layersFor(opts?.layers, lang);
      const ctx = ctxFor(lang, opts?.layers, { live: true, stdin: opts?.stdin ?? (opts?.interactive ? 'interactive' : undefined) });
      return a.trace(transformSource(src, lang, ls), { stdin: opts?.stdin, maxSteps: opts?.maxSteps ?? 2000, ctx });
    },
    async structure(lang, src, rules) {
      const a = await adapter(lang);
      if (!a.structure) throw new Error(`${lang} has no structure checks`);
      const r = await a.structure(src, rules);
      if (!r.ok) throw Object.assign(new Error(r.error.message), { info: r.error });
      return r.results;
    },
  };
}
