// Rules on the form of an answer that already equals the reference:
// expanded, factored, without negative powers, without unevaluated
// calculus, only allowed functions, exact numbers. All rules but one read
// the tree; "factored" asks Algebrite whether each factor is irreducible
// over the rationals. Algebrite is never asked whether two expressions are
// equal (equiv.ts explains why) and loads only when a task has this rule.

import { symbols, toText, type Node } from './expr';
import { notice } from './licences';
import type { FormRules } from './spec';

const hasVar = (n: Node) => symbols(n).size > 0;
const isSum = (n: Node): boolean => (n.t === 'bin' && (n.op === '+' || n.op === '-')) || (n.t === 'neg' && isSum(n.a));

/** Factors of a product, flattened (signs and numeric factors included). */
export function factorsOf(n: Node): Node[] {
  if (n.t === 'bin' && n.op === '*') return [...factorsOf(n.a), ...factorsOf(n.b)];
  if (n.t === 'neg') return [{ t: 'num', v: -1, text: '-1' }, ...factorsOf(n.a)];
  return [n];
}

function expanded(n: Node): boolean {
  switch (n.t) {
    case 'num': case 'sym': return true;
    case 'neg': return !(isSum(n.a) && hasVar(n.a)) && expanded(n.a);
    case 'fact': return expanded(n.a);
    case 'call': return n.args.every(expanded);
    case 'rel': return expanded(n.a) && expanded(n.b);
    case 'bin':
      if (n.op === '+' || n.op === '-') return expanded(n.a) && expanded(n.b);
      if (n.op === '*') {
        const fs = factorsOf(n);
        const sums = fs.filter((f) => isSum(f) && hasVar(f));
        return sums.length === 0 && fs.every(expanded);
      }
      if (n.op === '/') return !(isSum(n.a) && hasVar(n.a) && !hasVar(n.b)) && expanded(n.a) && expanded(n.b);
      // A power of a sum with a natural exponent is not expanded.
      if (n.b.t === 'num' && Number.isInteger(n.b.v) && n.b.v > 1 && isSum(n.a) && hasVar(n.a)) return false;
      return expanded(n.a) && expanded(n.b);
  }
}

function negativePowers(n: Node): boolean {
  switch (n.t) {
    case 'num': case 'sym': return false;
    case 'neg': case 'fact': return negativePowers(n.a);
    case 'call': return n.args.some(negativePowers);
    case 'rel': return negativePowers(n.a) || negativePowers(n.b);
    case 'bin':
      if (n.op === '^' && hasVar(n.a) && ((n.b.t === 'num' && n.b.v < 0) || n.b.t === 'neg')) return true;
      return negativePowers(n.a) || negativePowers(n.b);
  }
}

function decimals(n: Node): boolean {
  switch (n.t) {
    case 'num': return /[.e]/.test(n.text);
    case 'sym': return false;
    case 'neg': case 'fact': return decimals(n.a);
    case 'call': return n.args.some(decimals);
    case 'bin': case 'rel': return decimals(n.a) || decimals(n.b);
  }
}

function usesCalculus(n: Node): boolean {
  switch (n.t) {
    case 'num': case 'sym': return false;
    case 'neg': case 'fact': return usesCalculus(n.a);
    case 'call': return n.fn === 'diff' || n.fn === 'integral' || n.args.some(usesCalculus);
    case 'bin': case 'rel': return usesCalculus(n.a) || usesCalculus(n.b);
  }
}

function functionsUsed(n: Node, out = new Set<string>()): Set<string> {
  if (n.t === 'call') { out.add(n.fn); n.args.forEach((x) => functionsUsed(x, out)); }
  if (n.t === 'neg' || n.t === 'fact') functionsUsed(n.a, out);
  if (n.t === 'bin' || n.t === 'rel') { functionsUsed(n.a, out); functionsUsed(n.b, out); }
  return out;
}

interface AlgebriteApi {
  run(s: string): string;
  clearAlgebraEnvironment?(): void;
}
let algebrite: Promise<AlgebriteApi> | null = null;
/** Load Algebrite (about 87 kB gzip) on first use. */
export function loadAlgebrite(): Promise<AlgebriteApi> {
  algebrite ??= import('algebrite').then((m) => (notice('algebrite'), (m as { default?: AlgebriteApi }).default ?? (m as unknown as AlgebriteApi)));
  return algebrite;
}

/** Is a polynomial factor irreducible over the rationals, by Algebrite's factor()? */
async function irreducible(f: Node, A: AlgebriteApi, variable: string): Promise<boolean> {
  const out = A.run(`factor(${toText(f, 'algebrite')}, ${variable})`);
  // Algebrite prints a product as a*b and a power as a^n; a single factor has neither at the top level.
  let depth = 0;
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && c === '*') {
      // A numeric content (2*(x+1)) is not a factorization into two polynomials.
      const left = out.slice(0, i);
      if (!/^-?[0-9/]+$/.test(left)) return false;
    } else if (depth === 0 && c === '^' && /^\d+$/.test(out.slice(i + 1))) return false;
  }
  return true;
}

async function factored(n: Node): Promise<boolean> {
  const fs = factorsOf(n).flatMap((f) => (f.t === 'bin' && f.op === '^' && f.b.t === 'num' && Number.isInteger(f.b.v) && f.b.v > 0 ? [f.a] : [f]));
  const vars = [...symbols(n)];
  if (!vars.length) return true;
  const A = await loadAlgebrite();
  A.clearAlgebraEnvironment?.();
  for (const f of fs) {
    if (!hasVar(f)) continue;
    for (const v of vars) if (!(await irreducible(f, A, v))) return false;
  }
  return true;
}

/** The first rule the answer breaks, or null. */
export async function breaksForm(n: Node, rules: FormRules): Promise<keyof FormRules | null> {
  if (rules.noCalculus && usesCalculus(n)) return 'noCalculus';
  if (rules.functions) {
    const allowed = new Set(rules.functions);
    for (const f of functionsUsed(n)) if (!allowed.has(f)) return 'functions';
  }
  if (rules.exactNumbers && decimals(n)) return 'exactNumbers';
  if (rules.noNegativePowers && negativePowers(n)) return 'noNegativePowers';
  if (rules.expanded && !expanded(n)) return 'expanded';
  if (rules.factored && !(await factored(n))) return 'factored';
  return null;
}

/** Synchronous rules only (everything except `factored`). */
export function needsAlgebrite(rules: FormRules | undefined): boolean {
  return !!rules?.factored;
}
