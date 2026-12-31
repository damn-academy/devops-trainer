// Reduction: finding redexes, contracting one, and reducing to the normal
// form in normal or applicative order.
//
// - Normal order contracts the leftmost outermost redex, also under λ; if a
//   term has a normal form, normal order reaches it.
// - Applicative order evaluates arguments before substituting them: it first
//   reduces the term to weak normal form call by value (leftmost innermost
//   redex, not under λ), and then continues inside the bodies of λ. This is
//   the order under which Y loops and Z works.
//
// A definition (TRUE, PLUS, 3) stays folded while its body is in normal
// form and nothing applies it; when it stands in the place of a function,
// or its body has no normal form (Y, Z, OMEGA), a step "unfolds" it. Beta
// steps and unfoldings are counted separately; limits apply to beta steps
// and to the size of the term.

import { LIBRARY as LIB_NAMES, lookup, type Defs } from './library';
import { A, alphaEq, churchValue, L, occurrences, size, subst, type Renaming, type Term } from './term';

export type Strategy = 'normal' | 'applicative';
export type Dir = 'f' | 'a' | 'b';
export type Path = Dir[];

export interface Env {
  defs: Defs;
  /** Library names the task allows (all when undefined). */
  allowed?: readonly string[];
}

export interface Redex {
  path: Path;
  kind: 'beta' | 'delta';
}

export const STEP_LIMIT = 10_000;
export const SIZE_LIMIT = 50_000;

export function at(t: Term, path: Path): Term {
  let cur = t;
  for (const d of path) {
    if (d === 'f' && cur.t === 'app') cur = cur.fn;
    else if (d === 'a' && cur.t === 'app') cur = cur.arg;
    else if (d === 'b' && cur.t === 'lam') cur = cur.body;
    else throw new Error(`lambda: bad path ${path.join('')}`);
  }
  return cur;
}

export function replaceAt(t: Term, path: Path, by: Term, i = 0): Term {
  if (i === path.length) return by;
  const d = path[i];
  if (t.t === 'app') return d === 'f' ? A(replaceAt(t.fn, path, by, i + 1), t.arg) : A(t.fn, replaceAt(t.arg, path, by, i + 1));
  if (t.t === 'lam') return L(t.param, replaceAt(t.body, path, by, i + 1));
  throw new Error('lambda: bad path');
}

/** Expands every definition; throws when expansion does not end (a definition that names itself). */
export function expandAll(t: Term, env: Env, budget = { n: SIZE_LIMIT }): Term {
  const go = (x: Term, stack: string[]): Term => {
    if (--budget.n < 0) throw new Error('expansion too large');
    switch (x.t) {
      case 'var':
        return x;
      case 'def': {
        if (stack.includes(x.name)) throw new Error(`definition ${x.name} refers to itself`);
        const body = lookup(x.name, env.defs, env.allowed);
        return body ? go(body, [...stack, x.name]) : x;
      }
      case 'lam':
        return L(x.param, go(x.body, stack));
      case 'app':
        return A(go(x.fn, stack), go(x.arg, stack));
    }
  };
  return go(t, []);
}

const foldCache = new WeakMap<Defs, Map<string, boolean>>();

/** A definition stays folded when its expanded body is a normal form. */
function foldable(name: string, env: Env): boolean {
  const body = lookup(name, env.defs, env.allowed);
  if (!body) return true;
  let m = foldCache.get(env.defs);
  if (!m) foldCache.set(env.defs, (m = new Map()));
  const key = `${name}/${env.allowed?.join(',') ?? '*'}`;
  let v = m.get(key);
  if (v === undefined) {
    try {
      v = !hasRedex(expandAll(body, env));
    } catch {
      v = false;
    }
    m.set(key, v);
  }
  return v;
}

function hasRedex(t: Term): boolean {
  switch (t.t) {
    case 'var':
    case 'def':
      return false;
    case 'lam':
      return hasRedex(t.body);
    case 'app':
      return t.fn.t === 'lam' || hasRedex(t.fn) || hasRedex(t.arg);
  }
}

const known = (name: string, env: Env) => lookup(name, env.defs, env.allowed) !== null;

// The searches share one mutable path and copy it only when they find a redex.
function normalOrder(t: Term, path: Path, env: Env): Redex | null {
  switch (t.t) {
    case 'var':
      return null;
    case 'def':
      return known(t.name, env) && !foldable(t.name, env) ? { path: [...path], kind: 'delta' } : null;
    case 'lam': {
      path.push('b');
      const r = normalOrder(t.body, path, env);
      path.pop();
      return r;
    }
    case 'app': {
      if (t.fn.t === 'lam') return { path: [...path], kind: 'beta' };
      if (t.fn.t === 'def' && known(t.fn.name, env)) return { path: [...path, 'f'], kind: 'delta' };
      path.push('f');
      let r = normalOrder(t.fn, path, env);
      path.pop();
      if (r) return r;
      path.push('a');
      r = normalOrder(t.arg, path, env);
      path.pop();
      return r;
    }
  }
}

function byValue(t: Term, path: Path, env: Env): Redex | null {
  switch (t.t) {
    case 'var':
    case 'lam':
      return null;
    case 'def':
      return known(t.name, env) && !foldable(t.name, env) ? { path: [...path], kind: 'delta' } : null;
    case 'app': {
      path.push('f');
      let r = byValue(t.fn, path, env);
      path.pop();
      if (r) return r;
      path.push('a');
      r = byValue(t.arg, path, env);
      path.pop();
      if (r) return r;
      if (t.fn.t === 'lam') return { path: [...path], kind: 'beta' };
      if (t.fn.t === 'def' && known(t.fn.name, env)) return { path: [...path, 'f'], kind: 'delta' };
      return null;
    }
  }
}

function applicative(t: Term, path: Path, env: Env): Redex | null {
  const r = byValue(t, path, env);
  if (r) return r;
  if (t.t === 'lam') {
    path.push('b');
    const x = applicative(t.body, path, env);
    path.pop();
    return x;
  }
  if (t.t === 'app') {
    path.push('f');
    let x = applicative(t.fn, path, env);
    path.pop();
    if (x) return x;
    path.push('a');
    x = applicative(t.arg, path, env);
    path.pop();
    return x;
  }
  return null;
}

export function findRedex(t: Term, strategy: Strategy, env: Env): Redex | null {
  return strategy === 'normal' ? normalOrder(t, [], env) : applicative(t, [], env);
}

/** Every beta redex and every definition that can be unfolded, for clicking. */
export function allRedexes(t: Term, env: Env, path: Path = [], out: Redex[] = []): Redex[] {
  switch (t.t) {
    case 'def':
      if (known(t.name, env)) out.push({ path, kind: 'delta' });
      break;
    case 'lam':
      allRedexes(t.body, env, [...path, 'b'], out);
      break;
    case 'app':
      if (t.fn.t === 'lam') out.push({ path, kind: 'beta' });
      allRedexes(t.fn, env, [...path, 'f'], out);
      allRedexes(t.arg, env, [...path, 'a'], out);
      break;
  }
  return out;
}

export interface Contraction {
  term: Term;
  kind: 'beta' | 'delta';
  path: Path;
  /** Beta: the parameter, the argument, how many copies were made. */
  param?: string;
  arg?: Term;
  copies?: number;
  renamed: Renaming[];
  /** Delta: the unfolded definition. */
  def?: string;
}

export function contract(t: Term, r: Redex, env: Env): Contraction {
  const node = at(t, r.path);
  if (r.kind === 'delta') {
    if (node.t !== 'def') throw new Error('lambda: not a definition');
    const body = lookup(node.name, env.defs, env.allowed);
    if (!body) throw new Error(`lambda: unknown definition ${node.name}`);
    return { term: replaceAt(t, r.path, body), kind: 'delta', path: r.path, renamed: [], def: node.name };
  }
  if (node.t !== 'app' || node.fn.t !== 'lam') throw new Error('lambda: not a redex');
  const renamed: Renaming[] = [];
  const out = subst(node.fn.body, node.fn.param, node.arg, renamed);
  return { term: replaceAt(t, r.path, out), kind: 'beta', path: r.path, param: node.fn.param, arg: node.arg, copies: occurrences(node.fn.body, node.fn.param), renamed };
}

export type Stop = 'normal' | 'limit' | 'size' | 'loop';

export interface Reduction {
  term: Term;
  steps: number;
  unfoldings: number;
  stop: Stop;
}

/** Reduces until the normal form, a step limit, a size limit, or a term that reduces to itself. */
export function normalize(t: Term, env: Env, strategy: Strategy = 'normal', limit = STEP_LIMIT, maxSize = SIZE_LIMIT): Reduction {
  let cur = t;
  let steps = 0;
  let unfoldings = 0;
  let curSize = size(t);
  for (;;) {
    const r = findRedex(cur, strategy, env);
    if (!r) return { term: cur, steps, unfoldings, stop: 'normal' };
    if (r.kind === 'beta' && steps >= limit) return { term: cur, steps, unfoldings, stop: 'limit' };
    if (unfoldings > limit * 4) return { term: cur, steps, unfoldings, stop: 'limit' };
    const c = contract(cur, r, env);
    const n = size(c.term);
    if (c.kind === 'beta') {
      steps++;
      if (n === curSize && alphaEq(c.term, cur)) return { term: cur, steps, unfoldings, stop: 'loop' };
    } else unfoldings++;
    cur = c.term;
    curSize = n;
    if (n > maxSize) return { term: cur, steps, unfoldings, stop: 'size' };
  }
}

/** Names of the library (and the task's own definitions) whose normal form equals t, and the numeral it is. */
export function recognize(t: Term, env: Env): string[] {
  let full: Term;
  try {
    full = expandAll(t, env);
  } catch {
    return [];
  }
  if (hasRedex(full)) return [];
  const names: string[] = [];
  const n = churchValue(full);
  if (n !== null) names.push(String(n));
  const pool = { ...Object.fromEntries((env.allowed ?? Object.keys(LIB_NAMES)).map((k) => [k, true])), ...Object.fromEntries(Object.keys(env.defs).map((k) => [k, true])) };
  for (const name of Object.keys(pool)) {
    try {
      const body = expandAll({ t: 'def', name }, env);
      if (!hasRedex(body) && alphaEq(body, full)) names.push(name);
    } catch {
      /* a definition without a normal form is never a result */
    }
  }
  return names;
}

