// Checking one algebraic step of a proof: an equation L = R that must follow
// from the rule the step cites. Functions the problem defines (S(n) = 1 + 2 +
// … + n, F(n) the Fibonacci numbers) are treated in three ways:
//
// - with no rule cited they are opaque: S(x) is a random number for every
//   distinct x, so only an identity that holds for any function passes;
// - a cited definition (S(n) = S(n − 1) + n) makes S follow its recursion
//   down to the smallest argument in the step, which stays opaque, so the step
//   may unfold S but learns nothing about the opaque start;
// - cited equations (the induction hypothesis S(k) = k(k + 1)/2) fix the
//   value of S at their argument.
//
// This is what makes "the inductive step must use the hypothesis" mechanical:
// without the hypothesis S(k) stays a random number and the chain cannot
// reach the closed form.

import { close, equivalent, evalExpr, parseExpr, rng, varsOf, type Env, type Expr } from './algebra';

export interface FnDef {
  name: string;
  /** The real function, for definitions of P(n) and base cases. */
  real(n: number): number;
  /** The recursive definition: S(n) = body, in terms of S at smaller arguments. */
  def?: { param: string; body: string };
  /** How many starting values the recursion needs (1 for S(n) = S(n − 1) + n, 2 for Fibonacci). */
  seeds?: number;
}

export interface Rewrite {
  /** S(k) = k(k + 1)/2: the call on the left and the value on the right. */
  lhs: Expr;
  rhs: Expr;
}

export type Domain = Record<string, 'real' | { int: number }>;

export function splitEquation(src: string): [string, string] | null {
  const parts = src.split(/=(?!=)/);
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) return null;
  return [parts[0].trim(), parts[1].trim()];
}

/** Parses an equation «L = R» with the problem's functions; null when it is not one. */
export function parseEquation(src: string, fns: FnDef[]): { lhs: Expr; rhs: Expr } | null {
  const sp = splitEquation(src);
  if (!sp) return null;
  try {
    const names = fns.map((f) => f.name);
    return { lhs: parseExpr(sp[0], names), rhs: parseExpr(sp[1], names) };
  } catch {
    return null;
  }
}

/** Collects the argument values of calls to problem functions in an expression. */
function callArgs(e: Expr, env: Env, fnNames: Set<string>, out: Map<string, number[]>) {
  const walk = (x: Expr) => {
    if (x.k === 'neg') walk(x.a);
    else if (x.k === 'bin') { walk(x.a); walk(x.b); }
    else if (x.k === 'call') {
      x.args.forEach(walk);
      if (fnNames.has(x.name)) {
        try {
          const v = evalExpr(x.args[0], { vars: env.vars });
          out.set(x.name, [...(out.get(x.name) ?? []), v]);
        } catch { /* arguments with nested calls are left opaque */ }
      }
    }
  };
  walk(e);
}

/**
 * Whether L = R holds for every value of the variables in the domain (random
 * points), with the problem functions handled as described above.
 */
export function stepHolds(lhs: Expr, rhs: Expr, opts: { fns: FnDef[]; domain: Domain; useDefs?: string[]; rewrites?: Rewrite[]; seed?: number }): boolean {
  const fnNames = new Set(opts.fns.map((f) => f.name));
  const useDefs = new Set(opts.useDefs ?? []);
  const rewrites = opts.rewrites ?? [];
  const r = rng(opts.seed ?? 11);
  let counted = 0;
  for (let trial = 0; trial < 24; trial++) {
    const vars: Record<string, number> = {};
    for (const [k, d] of Object.entries(opts.domain)) vars[k] = d === 'real' ? r() * 10 - 5 : d.int + 2 + Math.floor(r() * 30);
    const base: Env = { vars };
    // The smallest argument of each function in the step: below it a defined function stays opaque.
    const args = new Map<string, number[]>();
    callArgs(lhs, base, fnNames, args);
    callArgs(rhs, base, fnNames, args);
    for (const rw of rewrites) callArgs(rw.lhs, base, fnNames, args);
    const memo = new Map<string, number>();
    const opaque = (name: string, x: number) => {
      const key = `${name}:${x.toFixed(6)}`;
      if (!memo.has(key)) memo.set(key, 1000 + r() * 1e6);
      return memo.get(key)!;
    };
    const fns: Record<string, (a: number[]) => number> = {};
    for (const f of opts.fns) {
      const min = Math.min(...(args.get(f.name) ?? [0]));
      const seeds = f.seeds ?? 1;
      const body = f.def && useDefs.has(f.name) ? parseExpr(f.def.body, [...fnNames]) : null;
      const call = (a: number[], depth = 0): number => {
        const x = a[0];
        for (const rw of rewrites) {
          if (rw.lhs.k !== 'call' || rw.lhs.name !== f.name) continue;
          const at = evalExpr(rw.lhs.args[0], { vars });
          if (close(at, x)) return evalExpr(rw.rhs, { vars, fns });
        }
        if (body && x > min + seeds - 1 + 1e-9 && depth < 200) return evalExpr(body, { vars: { ...vars, [f.def!.param]: x }, fns: { ...fns, [f.name]: (b) => call(b, depth + 1) } });
        return opaque(f.name, x);
      };
      fns[f.name] = (a) => call(a);
    }
    let a: number, b: number;
    try {
      a = evalExpr(lhs, { vars, fns });
      b = evalExpr(rhs, { vars, fns });
    } catch {
      return false;
    }
    if (!Number.isFinite(a) && !Number.isFinite(b)) continue;
    if (Number.isFinite(a) !== Number.isFinite(b)) return false;
    counted++;
    if (!close(a, b, 1e-9)) return false;
  }
  return counted >= 12;
}

/** Whether two expressions in one variable agree with the real functions for integers from `from` on. */
export function sameOnIntegers(a: Expr, b: Expr, v: string, from: number, fns: FnDef[], count = 12): boolean {
  const real = Object.fromEntries(fns.map((f) => [f.name, (x: number[]) => f.real(x[0])]));
  for (let n = from; n < from + count; n++) {
    let x: number, y: number;
    try {
      x = evalExpr(a, { vars: { [v]: n }, fns: real });
      y = evalExpr(b, { vars: { [v]: n }, fns: real });
    } catch {
      return false;
    }
    if (!close(x, y)) return false;
  }
  return true;
}

/** The value of an expression with the real functions. */
export function realValue(e: Expr, vars: Record<string, number>, fns: FnDef[]): number {
  return evalExpr(e, { vars, fns: Object.fromEntries(fns.map((f) => [f.name, (x: number[]) => f.real(x[0])])) });
}

export { equivalent, varsOf };
