// The language-adapter interface of the `code` runner. Every language plugs
// in through one adapter: Python (Pyodide) and JavaScript/TypeScript ship
// with the core; codelab adds WASM interpreters of other languages (Scheme,
// Prolog, Forth…) by implementing the same interface and registering it in
// adapters/index.ts. The orchestrator (checks.ts) builds every check type
// from these primitives, so a new language gets all seven check types once
// it can define a namespace and call a function in it. A language for which
// that is unnatural may implement `evalTest` and judge tests itself.

import type { CallResult, ErrInfo, LangId, Limits, RunRequest, RunResult, StructCheck, TestReport, TestSpec, Trace, Val } from './types';

/** Why the environment asks running code to stop. */
export const STOP = { none: 0, user: 1, time: 2, memory: 3, output: 4 } as const;

/**
 * What the environment (the browser worker or the Node twin) gives adapters.
 * `poll()` is cheap and may be called from instrumented loops.
 */
export interface Env {
  /** 0 to go on, otherwise a STOP reason. */
  poll(): number;
  /** Start the clock of one run or call; null stops it. */
  setDeadline(ms: number | null): void;
  /** Interactive input, when the host can give it (the browser with SharedArrayBuffer): the typed line without its newline, or null for EOF. */
  ask?(prompt: string): string | null;
  /** Live output of the current request. */
  out(stream: 'stdout' | 'stderr', text: string): void;
  /** Loads Pyodide (the browser from /pyodide/<version>/, Node from node_modules). */
  loadPyodide?(): Promise<unknown>;
  /** Pyodide's interrupt buffer, written by the host every 50–100 ms while a request runs. */
  interrupt?: Uint8Array;
  /** Run `fn` with the network APIs the lockdown removed (privileged loads only: Pyodide packages). */
  withNetwork<T>(fn: () => Promise<T>): Promise<T>;
  /** Phase of a long load, for the host's indicator. */
  progress?(phase: string, ratio?: number): void;
  /** True in the Node twin. */
  node?: boolean;
}

export interface RunCtx {
  limits: Required<Limits>;
  /** Lines for input(); 'interactive' asks the host. */
  stdin?: string[] | 'interactive';
  /** What the run counts: loop iterations and calls (ticks) or executed lines. */
  count?: 'ticks' | 'lines';
  layers?: string[];
  /** Stream the output to the host (runs); checks keep it to themselves. */
  live?: boolean;
  /** What the layers add: Python modules (name → source) and JavaScript globals. */
  inject?: { python?: Record<string, string>; js?: Record<string, unknown> };
}

/** A function of another namespace passed as an argument (the mutation check passes the implementation under test). */
export interface FnRef {
  fnRef: { handle: number; name: string };
}

export type Arg = Val | FnRef;

export type DefineResult = { ok: true; handle: number; names: string[]; stdout: string } | { ok: false; error: ErrInfo; stdout: string };

export interface RuleResult {
  holds: boolean;
  line?: number;
}

export interface AdapterCaps {
  trace: boolean;
  structure: boolean;
  ticks: boolean;
  lines: boolean;
  files: boolean;
  mutants: boolean;
}

export interface LangAdapter {
  readonly id: LangId;
  readonly caps: AdapterCaps;
  /** Loads the runtime (lazily, once). */
  load(env: Env): Promise<void>;
  /** Runs a whole program. */
  run(req: RunRequest, ctx: RunCtx): Promise<RunResult>;
  /** Runs code in a fresh namespace and keeps the namespace for calls. */
  define(src: string, ctx: RunCtx): Promise<DefineResult>;
  /** Calls a function of a kept namespace with language-neutral arguments. */
  call(handle: number, fn: string, args: Arg[], ctx: RunCtx): Promise<CallResult>;
  /** Calls a generator `fn(rng, i)` with the language's own seeded generator. */
  generate(handle: number, fn: string, seed: number, i: number, ctx: RunCtx): Promise<CallResult>;
  release(handle: number): void;
  structure?(src: string, rules: StructCheck[]): Promise<{ ok: true; results: RuleResult[] } | { ok: false; error: ErrInfo }>;
  trace?(src: string, opts: { stdin?: string[]; maxSteps: number; ctx: RunCtx }): Promise<Trace>;
  /**
   * Runs code in a kept namespace and returns the repr of a final expression,
   * as a notebook cell does (the pylab notebook slot). Python only for now.
   */
  exec?(handle: number, src: string, ctx: RunCtx): Promise<RunResult & { value?: string }>;
  /** Operator mutants of a reference, deterministic for a seed. */
  mutants?(src: string, count: number, seed: number): Promise<string[]>;
  /** A language that judges tests itself (codelab: Prolog substitutions, Forth stacks). */
  evalTest?(spec: TestSpec, src: string, seed: string): Promise<TestReport | null>;
  /** Forget all namespaces and state between programs. */
  reset(): Promise<void>;
  /** Memory of the interpreter in bytes (the WebAssembly heap of Pyodide), for the load indicator and measurements. */
  memory?(): number;
}

export type AdapterFactory = (env: Env) => LangAdapter;

const factories = new Map<LangId, AdapterFactory>();

/** Register a language. Adapters of the core register in adapters/index.ts; codelab appends its own there. */
export function registerAdapter(id: LangId, make: AdapterFactory): void {
  factories.set(id, make);
}

export function adapterFactory(id: LangId): AdapterFactory | undefined {
  return factories.get(id);
}

export function knownLangs(): LangId[] {
  return [...factories.keys()];
}

/** Defaults: 5 s a run or a call, 256 MB of heap, 200 000 characters of output (csintro §10.1). */
export function limitsOf(l?: Limits): Required<Limits> {
  return { timeMs: l?.timeMs ?? 5000, memoryMb: l?.memoryMb ?? 256, outputChars: l?.outputChars ?? 200_000 };
}
