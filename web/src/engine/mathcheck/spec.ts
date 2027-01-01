// What a task expects: the answer types of the mathcheck engine as data.
// A task (a lesson widget, a quiz item of kind `math` or an exam task)
// carries one MathSpec; check.ts decides whether an answer satisfies it.

import type { Bi } from '../../core/i18n';

/** The domain of one variable. Points outside it are dropped before comparing. */
export interface VarDomain {
  /** Range to draw from (default −5…5). */
  min?: number;
  max?: number;
  /** Integer values only (n ∈ ℤ); with `min: 0` or `1` this is ℕ. */
  int?: boolean;
  /** Values to skip: the special points of the reference. */
  exclude?: number[];
  /**
   * Special points: part of the 32 points are drawn close to them (and to
   * 0 and ±1 when there are none), where wrong answers often show.
   */
  near?: number[];
}

export type Domain = Record<string, VarDomain>;

/** A known wrong answer with its explanation (ПРА-9). Compared with the learner's answer the same way as the reference. */
export interface Mistake {
  id: string;
  answer: string;
  why: Bi;
}

/** Requirements on the form of an expression answer. */
export interface FormRules {
  /** No product or power of sums is left: x^2 + 2x + 1, not (x + 1)^2. */
  expanded?: boolean;
  /** A product of factors irreducible over the rationals (checked with Algebrite). */
  factored?: boolean;
  /** No negative powers: 1/x^2, not x^(-2). */
  noNegativePowers?: boolean;
  /** No unevaluated derivative or integral. */
  noCalculus?: boolean;
  /** Only these functions may appear. */
  functions?: string[];
  /** No decimal fractions: exact numbers only. */
  exactNumbers?: boolean;
}

export interface Tolerance {
  abs?: number;
  rel?: number;
  /** Significant digits: the answer rounded to this many digits must equal the reference rounded the same way. */
  sig?: number;
}

export type MathSpec =
  | NumberSpec
  | ExprSpec
  | EquationSpec
  | SetSpec
  | TupleSpec
  | MatrixSpec
  | IntervalSpec
  | SystemSpec
  | SequenceSpec
  | AntiderivativeSpec
  | KernelBasisSpec
  | EigenvectorSpec
  | TopoOrderSpec
  | CounterexampleSpec
  | PredicateSpec;

interface Common {
  /** Known wrong answers with explanations. */
  mistakes?: Mistake[];
  /** Hints shown one by one after wrong attempts; never the solution. */
  hints?: Bi[];
}

/** A number: an exact fraction, a decimal within tolerance, a percent or infinity. */
export interface NumberSpec extends Common {
  type: 'number';
  /** The reference as an expression without variables: "3/4", "sqrt(2)/2", "inf". */
  value: string;
  tol?: Tolerance;
  /** Accept "25%" for 0.25 (and 25 for 25% when `percent` is the unit of the answer: `unit: 'percent'`). */
  percent?: boolean;
  unit?: 'percent';
  /** Only an exact value counts: a decimal that only approximates the reference fails (0.333 for 1/3). */
  exact?: boolean;
  /** The answer is written in binary digits (the reference too): a programmer's 0b prefix is accepted. */
  binary?: boolean;
}

/** An expression in declared variables, equal to the reference on the domain. */
export interface ExprSpec extends Common {
  type: 'expr';
  value: string;
  vars: Domain;
  form?: FormRules;
}

/** An equation or inequality as an answer: the same relation on the domain (y = 2x + 1 ≡ 2x − y + 1 = 0 for '='). */
export interface EquationSpec extends Common {
  type: 'equation';
  value: string;
  vars: Domain;
}

/** A finite set of numbers or expressions: order and repeats do not matter. */
export interface SetSpec extends Common {
  type: 'set';
  value: string[];
  vars?: Domain;
  tol?: Tolerance;
}

/** An ordered tuple or a vector. */
export interface TupleSpec extends Common {
  type: 'tuple' | 'vector';
  value: string[];
  vars?: Domain;
  tol?: Tolerance;
}

export interface MatrixSpec extends Common {
  type: 'matrix';
  value: string[][];
  vars?: Domain;
  tol?: Tolerance;
}

/** An interval or a union of intervals: "(-inf, 2] ∪ (3, 5)". */
export interface IntervalSpec extends Common {
  type: 'interval';
  value: string;
}

/** A system of linear equations: the learner's system must have the same set of solutions. */
export interface SystemSpec extends Common {
  type: 'system';
  /** Equations of the reference system. */
  value: string[];
  vars: string[];
}

/** The first terms of a sequence. */
export interface SequenceSpec extends Common {
  type: 'sequence';
  value: string[];
  tol?: Tolerance;
}

/** An antiderivative: checked by differentiating the answer; a constant C may be added. */
export interface AntiderivativeSpec extends Common {
  type: 'antiderivative';
  integrand: string;
  variable: string;
  vars: Domain;
  /** The constant of integration must be written (+ C). */
  requireConstant?: boolean;
}

/** A basis of the kernel (null space) of a matrix with rational entries. */
export interface KernelBasisSpec extends Common {
  type: 'kernel-basis';
  matrix: string[][];
}

/** An eigenvector of a matrix, up to a nonzero factor; with `eigenvalue`, for that eigenvalue. */
export interface EigenvectorSpec extends Common {
  type: 'eigenvector';
  matrix: string[][];
  eigenvalue?: string;
}

/** A topological order of a directed graph: every node once, every edge forward. */
export interface TopoOrderSpec extends Common {
  type: 'topo-order';
  nodes: string[];
  edges: [string, string][];
}

/**
 * A counterexample to a claim: values of the variables that satisfy the
 * conditions and make the claim false. The claim is an expression with a
 * relation or with isprime: "isprime(n^2 + n + 41)".
 */
export interface CounterexampleSpec extends Common {
  type: 'counterexample';
  claim: string;
  vars: string[];
  /** Conditions the values must satisfy: "n >= 0". */
  where?: string[];
  /** Variables must be integers. */
  int?: boolean;
}

/** A value of the learner's answer as the predicate sees it. */
export type PredicateInput = { kind: 'number'; value: number } | { kind: 'expr'; text: string } | { kind: 'list'; values: number[] } | { kind: 'matrix'; rows: number[][] } | { kind: 'state'; state: unknown };

/**
 * A check written as a function: the task decides. A living model can pass
 * its state instead of a typed answer (`check.ts`, checkState).
 */
export interface PredicateSpec extends Common {
  type: 'predicate';
  /** How the typed answer is read before the test sees it. */
  parse: 'number' | 'expr' | 'list' | 'matrix' | 'state';
  test: (input: PredicateInput) => boolean | { pass: boolean; why?: Bi };
  /** A text of a correct answer for the reference view (not used to check). */
  example?: string;
}

export type MathType = MathSpec['type'];

/** The result of one check. */
export interface MathResult {
  pass: boolean;
  /** The answer could not be read; `why` says what is wrong with the notation. */
  syntax?: boolean;
  /** The answer equals the reference but breaks a form rule. */
  form?: keyof FormRules;
  /** The id of a known mistake the answer matched. */
  mistake?: string;
  /** What to tell the learner (absent when the answer is right). */
  why?: Bi;
  /** For expressions: a point where the values differ. */
  point?: { at: Record<string, number>; yours: number; right: number };
  /** The task itself is broken (a reference outside its own domain): never the learner's fault. */
  taskError?: string;
  /** The check took this many milliseconds. */
  ms?: number;
}

/** Keyboard layouts of the phone keyboard, in the order of their tabs. */
export type KeyboardLayout = 'numbers' | 'variables' | 'functions' | 'matrix' | 'sets';
