// Problem generators. A generator picks parameters from a seed under its own
// constraints (integer eigenvalues, a nonsingular matrix, a "nice" answer),
// computes the reference in code and says how hard the variant is. Every
// generator also carries a Python function that recomputes the answer with
// SymPy, independently of the TypeScript code; the test
// tests/mathcheck-sympy.shared.ts runs it in Pyodide through the shared code
// runner on 1000 seeds of every generator.

import type { MathSpec } from './spec';
import { picker, type Pick } from './rng';

export interface GeneratedProblem {
  /** Values of the {placeholders} of the prompt; may contain $LaTeX$. */
  vars: Record<string, string>;
  spec: MathSpec;
  /** What the Python check receives: the parameters and the reference in SymPy syntax. */
  sympy: { params: Record<string, number | number[] | number[][]>; ref: string | string[] | string[][] };
  /**
   * Difficulty of the variant (ЗАД-10): the number of solution steps must be
   * the same for every seed, and the magnitude of the numbers must stay in a
   * narrow band (the test checks max/min ≤ `MAGNITUDE_SPREAD`).
   */
  difficulty: { steps: number; magnitude: number };
}

export interface MathGenerator {
  id: string;
  generate(p: Pick): GeneratedProblem;
  /**
   * Python source defining `verify(params, ref) -> bool`. SymPy is imported as
   * `sp`; `ref` is a string, a list of strings or a list of lists, as in
   * `GeneratedProblem.sympy.ref`.
   */
  python: string;
  /** The allowed ratio of the largest to the smallest magnitude across variants (default 10). */
  spread?: number;
}

export const MAGNITUDE_SPREAD = 10;

/** The variant of a generator for a seed. */
export function generate(g: MathGenerator, seed: string | number): GeneratedProblem {
  return g.generate(picker(`${g.id}:${seed}`));
}

/** Fill {name} placeholders of a text with generated values. */
export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}

// ── small helpers for writing generators ──

/** A signed term for building plain text: coef·body with the sign written correctly. */
export function term(coef: number, body: string, first = false): string {
  if (coef === 0) return '';
  const mag = Math.abs(coef);
  const c = body && mag === 1 ? '' : String(mag);
  const s = `${c}${c && body ? '*' : ''}${body}`;
  if (first) return coef < 0 ? `-${s}` : s;
  return coef < 0 ? ` - ${s}` : ` + ${s}`;
}

/** The same in LaTeX: 3x, -x, + 2. */
export function texTerm(coef: number, body: string, first = false): string {
  if (coef === 0) return '';
  const mag = Math.abs(coef);
  const c = body && mag === 1 ? '' : String(mag);
  const s = `${c}${body}`;
  if (first) return coef < 0 ? `-${s}` : s;
  return coef < 0 ? ` - ${s}` : ` + ${s}`;
}
