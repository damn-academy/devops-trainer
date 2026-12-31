// Types of the shared code runner `code` (foundations/DECISIONS.ru.md): the
// language-neutral values that cross between languages, run and call
// results, tests described as data, check reports, the step trace and the
// worker protocol. Everything here is plain data, so it posts to a Web
// Worker, stores in IndexedDB and runs the same in the Node twin.

import type { Bi } from '../../core/i18n';

/** A language the runner knows. Adapters of other languages add their ids (codelab: 'scheme', 'prolog', …). */
export type LangId = 'python' | 'javascript' | 'typescript' | (string & {});

// ── Values ─────────────────────────────────────────────────────────────────

/**
 * A value in a language-neutral form ("приведение значения языка к общему
 * виду", codelab §9.1). Integers are decimal strings, so Python's big
 * integers and JavaScript's BigInt survive the trip.
 */
export type Val =
  | { t: 'none' }
  | { t: 'bool'; v: boolean }
  | { t: 'int'; v: string }
  | { t: 'float'; v: number | 'nan' | 'inf' | '-inf' }
  | { t: 'str'; v: string }
  | { t: 'bytes'; v: string }
  | { t: 'list'; v: Val[] }
  | { t: 'tuple'; v: Val[] }
  | { t: 'set'; v: Val[] }
  | { t: 'dict'; v: [Val, Val][] }
  /** Anything else: an instance, a function. `repr` is what the language prints. */
  | { t: 'obj'; type: string; repr: string; fields?: [string, Val][] };

/**
 * What a task author writes for an argument or an expected value: plain
 * JSON, plus tagged forms for what JSON lacks. Arrays are lists.
 */
export type Plain =
  | null
  | boolean
  | number
  | string
  | Plain[]
  | { [k: string]: Plain }
  | { $tuple: Plain[] }
  | { $set: Plain[] }
  | { $int: string }
  | { $float: 'nan' | 'inf' | '-inf' }
  | { $dict: [Plain, Plain][] }
  | { $val: Val };

/** Source code of a reference, a generator, a mutant or a checker; a bare string is in the task's language. */
export type Code = string | { lang: LangId; src: string };

// ── Errors ─────────────────────────────────────────────────────────────────

/** An error of a learner's program, in the shape the explainer reads. */
export interface ErrInfo {
  /** The language's own type name (`NameError`, `ReferenceError`) or one of ours: `TimeLimit`, `MemoryLimit`, `Stopped`, `StepLimit`, `OutputLimit`. */
  type: string;
  message: string;
  /** 1-based line in the learner's file, when known. */
  line?: number;
  col?: number;
  /** The traceback trimmed to the learner's own frames. */
  trace?: string;
  /** The name that was not found (NameError, ReferenceError), for the explainer's text. */
  name?: string;
}

// ── Runs and calls ─────────────────────────────────────────────────────────

export interface Limits {
  /** Wall time of one run or one call, ms. Default 5000 (csintro §10.1). */
  timeMs?: number;
  /** Heap of the interpreter, MB (Python: the WebAssembly memory). Default 256. */
  memoryMb?: number;
  /** Output kept per run, characters. Default 200 000. */
  outputChars?: number;
}

export interface RunRequest {
  lang: LangId;
  src: string;
  /** Lines given to input() in order; absent means interactive when the host can, otherwise EOF. */
  stdin?: string[];
  /** Files put into the program's file system before the run (Python: Emscripten FS under /home/pyodide). */
  files?: Record<string, string>;
  limits?: Limits;
  /** Course layers to apply (extensions.ts). */
  layers?: string[];
}

export interface RunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: ErrInfo;
  ms: number;
  /** Loop iterations and calls counted by the instrumentation, when the adapter counts them. */
  ticks?: number;
  /** Files of the file system after the run (only those the request named, plus new ones under the working directory). */
  files?: Record<string, string>;
  /** What layers added (a canvas command list, a disk counter…). */
  extra?: Record<string, unknown>;
}

export interface CallResult {
  ok: boolean;
  value?: Val;
  stdout: string;
  error?: ErrInfo;
  ticks?: number;
  ms: number;
}

// ── Tests as data ──────────────────────────────────────────────────────────

/** How a result is compared with the expected one. */
export type Compare =
  | 'equal'
  /** Order of a list's elements does not matter (a multiset). */
  | 'unordered'
  /** Floats within tolerance; nested lists of floats too. */
  | { close: { rel?: number; abs?: number } }
  /** An author's function decides: (args, got, expected) → bool or a message string when wrong. */
  | { checker: Code };

export interface ValueCase {
  args: Plain[];
  expect: Plain;
  /** A hidden case shows only that it failed, not its data. */
  hidden?: boolean;
}

/** values: the learner's function on fixed inputs, results compared with fixed values. */
export interface ValuesTest {
  kind: 'values';
  id: string;
  fn: string;
  cases: ValueCase[];
  compare?: Compare;
}

export interface IoCase {
  stdin: string[];
  expect: string;
  /** Files placed before the run. */
  files?: Record<string, string>;
  hidden?: boolean;
}

/** io: the whole program with given input lines, its output compared with the expected text. */
export interface IoTest {
  kind: 'io';
  id: string;
  cases: IoCase[];
  /** exact; ws: runs of spaces and trailing blank lines ignored (default); numbers: numbers within tolerance. */
  mode?: 'exact' | 'ws' | 'numbers';
  tol?: number;
}

/**
 * property: the learner's function and the reference on inputs from a
 * seeded generator. The generator defines `gen(rng, i)` returning the list
 * of arguments; in Python `rng` is `random.Random(seed)`, in JavaScript an
 * object with `int(a, b)`, `float()`, `choice(xs)`, `shuffle(xs)` and
 * `random()`. A mismatch is shrunk to a minimal failing input.
 */
export interface PropertyTest {
  kind: 'property';
  id: string;
  fn: string;
  /** Defines a function with the same name as `fn` (or `refFn`). */
  ref: Code;
  refFn?: string;
  gen: Code;
  count?: number;
  compare?: Compare;
  /** Shrink a failing input to a minimal one (default true). */
  shrink?: boolean;
  /** Inputs to try before the random ones (edge cases the author names). */
  edge?: Plain[][];
}

/**
 * counterexample: the learner writes a function `fn` that returns an input
 * (the list of arguments) on which a planted wrong implementation differs
 * from the reference. With `maxSize` the input must also be small.
 */
export interface CounterexampleTest {
  kind: 'counterexample';
  id: string;
  /** The learner's function returning the argument list. */
  fn: string;
  /** The function under study: its name in `buggy` and `ref`. */
  target: string;
  buggy: Code;
  ref: Code;
  /** Size of the input: elements of lists, characters of strings, digits of numbers, summed. */
  maxSize?: number;
  /** An author's predicate `valid(*args)` that the input must satisfy. */
  valid?: Code;
  compare?: Compare;
}

/** One rule on the learner's syntax tree. */
export type StructRule =
  | 'recursion'
  | 'loop'
  | 'nested-loop'
  | 'comprehension'
  | 'dict'
  | { call: string }
  | { import: string }
  | { defines: string }
  /** A node type of the language's own tree (Python `ast` class names, ESTree types for JavaScript). */
  | { node: string };

export interface StructCheck {
  rule: StructRule;
  /** Required (default) or forbidden. */
  must?: boolean;
  /** Only inside this function. */
  fn?: string;
  /** Why the rule exists, shown when it fails. */
  say?: Bi;
}

/** structure: conditions on the syntax tree, checked before anything runs. */
export interface StructureTest {
  kind: 'structure';
  id: string;
  rules: StructCheck[];
}

/** A complexity class for growth tests, in the order of growth. */
export type Growth = '1' | 'log n' | 'n' | 'n log n' | 'n^2' | 'n^3' | '2^n';

/**
 * growth: the learner's function on inputs of doubling size; the counted
 * operations (loop iterations and calls) give the exponent, which must not
 * exceed the declared class. The generator defines `gen(rng, n)`.
 */
export interface GrowthTest {
  kind: 'growth';
  id: string;
  fn: string;
  gen: Code;
  sizes: number[];
  max: Growth;
  /** What is counted: ticks (default), executed lines (slow, n up to about 10⁴), or a layer's counter. */
  count?: 'ticks' | 'lines' | (string & {});
}

/**
 * mutation: the learner's own test function `fn(f)` (it raises or asserts)
 * must pass on the reference and fail on each mutant. Mutants are written
 * by the author or generated from the reference by operator mutations.
 */
export interface MutationTest {
  kind: 'mutation';
  id: string;
  /** The learner's test function: called with the implementation under test. */
  fn: string;
  /** The implementation's function name in `ref` and the mutants. */
  target: string;
  ref: Code;
  mutants?: Code[];
  /** Also generate up to this many operator mutants of `ref`. */
  auto?: number;
  /** A generator used to drop generated mutants that behave like the reference. */
  gen?: Code;
  /** Share of mutants that must be caught (default 1). */
  need?: number;
}

export type TestSpec = ValuesTest | IoTest | PropertyTest | CounterexampleTest | StructureTest | GrowthTest | MutationTest | LayerTest;

/** A test of a course layer (algolab budget, cryptobench vectors…), run by the layer's check runner. */
export interface LayerTest {
  kind: `layer:${string}`;
  id: string;
  [k: string]: unknown;
}

export type TestKind = TestSpec['kind'];

/** A task: the learner's code is judged by all its tests. */
export interface CodeTask {
  id: string;
  lang: LangId;
  tests: TestSpec[];
  limits?: Limits;
  /** Limit of the whole check, ms (default 30 000). */
  totalMs?: number;
  layers?: string[];
}

// ── Reports ────────────────────────────────────────────────────────────────

export interface CaseReport {
  pass: boolean;
  /** Hidden cases carry no data. */
  hidden?: boolean;
  args?: string;
  got?: string;
  expect?: string;
  stdin?: string;
  error?: ErrInfo;
  /** A message of an author's checker. */
  note?: string;
  /** A message in both page languages, from a course layer's check (it runs in the worker, which does not know the page language). */
  say?: Bi;
}

export interface TestReport {
  id: string;
  kind: TestKind;
  pass: boolean;
  /** Cases run and passed. */
  total: number;
  passed: number;
  cases: CaseReport[];
  /** property: the shrunk input that fails, its result and the reference's. */
  minimal?: CaseReport;
  /** structure: each rule. */
  rules?: { rule: string; must: boolean; holds: boolean; line?: number; say?: Bi }[];
  /** growth: counted operations per size and the estimated exponent. */
  growth?: { sizes: number[]; ops: number[]; exponent: number; limit: number; max: Growth };
  /** mutation: how many mutants the learner's tests caught. */
  mutants?: { total: number; killed: number; refPass: boolean; survivors: string[] };
  /** counterexample: the input the learner gave, its size and whether the implementations differ. */
  counter?: { input: string; size: number; differs: boolean; valid: boolean; maxSize?: number };
  error?: ErrInfo;
  ms: number;
  /** Whatever a layer adds. */
  extra?: Record<string, unknown>;
  /** A layer's name for its test kind in both languages, shown instead of the bare kind. */
  title?: Bi;
}

export interface CheckReport {
  task: string;
  lang: LangId;
  pass: boolean;
  tests: TestReport[];
  seed: string;
  ms: number;
  /** The whole check ran out of time. */
  timedOut?: boolean;
}

// ── Trace ──────────────────────────────────────────────────────────────────

/** A value in a trace frame: a primitive shown inline or a reference to a heap object. */
export type TraceVal = { p: string; type: string } | { ref: string };

export interface HeapObj {
  type: string;
  kind: 'list' | 'tuple' | 'set' | 'dict' | 'object' | 'function' | 'class' | 'other';
  items?: TraceVal[];
  entries?: [TraceVal, TraceVal][];
  fields?: [string, TraceVal][];
  /** Elements left out (lists longer than 30) or depth cut (deeper than 6). */
  more?: number;
  repr?: string;
}

export interface TraceFrame {
  id: number;
  func: string;
  line: number;
  vars: [string, TraceVal][];
}

export interface TraceStep {
  event: 'line' | 'call' | 'return' | 'exception';
  line: number;
  func: string;
  stdout: string;
  /** Bottom (global) first. */
  frames: TraceFrame[];
  heap: Record<string, HeapObj>;
  /** The returned value on `return`. */
  ret?: TraceVal;
  exception?: string;
}

export interface Trace {
  lang: LangId;
  steps: TraceStep[];
  /** The step limit cut the program short. */
  truncated: boolean;
  error?: ErrInfo;
  stdout: string;
}

// ── Worker protocol ────────────────────────────────────────────────────────

export type WorkerRequest =
  | { op: 'init'; control?: SharedArrayBuffer; stdin?: SharedArrayBuffer; interrupt?: SharedArrayBuffer; base?: string }
  | { op: 'load'; lang: LangId }
  | { op: 'run'; req: RunRequest }
  | { op: 'check'; task: CodeTask; src: string; seed: string; exam?: boolean }
  | { op: 'trace'; lang: LangId; src: string; stdin?: string[]; maxSteps?: number; layers?: string[] }
  | { op: 'ast'; lang: LangId; src: string; rules: StructCheck[] };

export type WorkerEvent =
  | { id: number; kind: 'done'; result: unknown }
  | { id: number; kind: 'fail'; error: string }
  | { id: number; kind: 'out'; stream: 'stdout' | 'stderr'; text: string }
  | { id: number; kind: 'progress'; phase: string; ratio?: number }
  | { id: number; kind: 'input'; prompt: string }
  | { id: number; kind: 'running'; running: boolean };
