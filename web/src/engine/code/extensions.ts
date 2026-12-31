// Extension points for course layers built on the runner (DECISIONS.ru.md:
// "курсы строят свои слои поверх него"). The core builds none of these
// layers; it gives each a place to plug in and runs a registered layer the
// same way in the browser worker and in the Node twin.
//
// A layer runs inside the worker. It can
//   - rewrite the learner's source before it runs (`transform`): algolab's
//     step counter instruments loops and built-ins this way;
//   - add modules the learner imports (`python`) or globals the learner's
//     JavaScript sees (`js`): algolab's BlockDisk and IdealCache, the
//     notebook's `lab.plot`, cryptobench's `dt` byte library;
//   - collect data after a run into RunResult.extra (`collect`): counters,
//     the passes of the learner's compiler for complab's viewers;
//   - measure a call for growth tests (`measure`, used by a growth test whose
//     `count` names the layer);
//   - judge tests of its own kinds (`checks`, kind `layer:<id>`):
//     cryptobench's taint-tracking runner, algolab's budget and memory groups.
// Panels in the page (pass viewers, the notebook) register on the main
// thread through panels.ts.

import type { Arg, LangAdapter, RunCtx } from './adapter';
import type { CallResult, Code, LangId, LayerTest, RunResult, TestReport, Val } from './types';

/** Slots the course plans reserve (the ids layers register under). */
export const SLOTS = {
  /** algolab: step counter with the cost model, budgets, growth by steps (algorithms plan §8.1). */
  counter: 'algolab.counter',
  /** algolab: BlockDisk(N, B, M) and IdealCache(M, B) simulators. */
  memsim: 'algolab.memsim',
  /** complab: viewers of the learner's compiler passes (tokens, AST, IR, CFG…). */
  passes: 'complab.passes',
  /** cryptobench: the constant-time `trace` task, a taint-tracking interpreter of a JavaScript subset. */
  taint: 'cryptobench.taint',
  /** pylab: the notebook of cells over one Python namespace. */
  notebook: 'pylab.notebook',
} as const;

/** What a layer's check runner can use: the adapter of the task's language and helpers of the orchestrator. */
export interface LayerApi {
  lang: LangId;
  adapter: LangAdapter;
  src: string;
  seed: string;
  exam: boolean;
  ctx: RunCtx;
  /** Defines code (the learner's or the author's) and returns the namespace handle, or throws with the error. */
  define(code: Code): Promise<number>;
  call(handle: number, fn: string, args: Arg[]): Promise<CallResult>;
  /** Values of the author's generator `gen(rng, i)` for this check's seed. */
  generate(gen: Code, testId: string, count: number): Promise<Val[][]>;
  /** Prints a value as the task's language does. */
  repr(v: Val): string;
}

export interface CodeLayer {
  id: string;
  /** Languages it supports; all when absent. */
  langs?: LangId[];
  transform?(src: string, lang: LangId): string;
  /** Python modules: name → source. */
  python?: Record<string, string>;
  /** Globals for JavaScript and TypeScript code: name → value (created per run). */
  js?(): Record<string, unknown>;
  /** Called after a run; whatever it returns goes to RunResult.extra[layer id]. */
  collect?(adapter: LangAdapter, result: RunResult): Promise<unknown> | unknown;
  /** Operations of one call for growth tests with `count: <layer id>`. */
  measure?(api: LayerApi, handle: number, fn: string, args: Val[]): Promise<number>;
  /** Check runners by test kind (`layer:<id>` or `layer:<id>.<name>`). */
  checks?: Record<string, (test: LayerTest, api: LayerApi) => Promise<TestReport>>;
}

const layers = new Map<string, CodeLayer>();

/** Register a layer in the worker. Layers of the courses append their import to layers/index.ts. */
export function registerLayer(layer: CodeLayer): void {
  layers.set(layer.id, layer);
}

export function layerOf(id: string): CodeLayer | undefined {
  return layers.get(id);
}

export function layersFor(ids: string[] | undefined, lang: LangId): CodeLayer[] {
  return (ids ?? []).map((id) => layers.get(id)).filter((l): l is CodeLayer => !!l && (!l.langs || l.langs.includes(lang)));
}

/** The layer that judges a test kind: `layer:algolab.counter.budget` → algolab.counter. */
export function checkRunner(kind: string): ((test: LayerTest, api: LayerApi) => Promise<TestReport>) | undefined {
  const name = kind.slice('layer:'.length);
  for (const l of layers.values()) {
    const fn = l.checks?.[kind] ?? (name.startsWith(l.id) ? l.checks?.[name] : undefined);
    if (fn) return fn;
  }
  return undefined;
}

/** Applies the layers' source transforms in order. */
export function transformSource(src: string, lang: LangId, ls: CodeLayer[]): string {
  return ls.reduce((s, l) => (l.transform ? l.transform(s, lang) : s), src);
}
