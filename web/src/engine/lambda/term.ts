// Terms of the untyped lambda calculus: the parser, the printer, free
// variables, capture-avoiding substitution with visible renaming, and
// de Bruijn indices for comparing terms up to renaming of bound variables.
//
// Syntax: `\x. body` or `λx.body`, several parameters `\x y. body`,
// application by juxtaposition (left-associative), parentheses. Lowercase
// names are variables; names in capitals (TRUE, PLUS, Y) and numbers are
// definitions from the library, which stay folded until a reduction needs
// their body.

import { bi, type Bi } from '../../core/i18n';

export type Term =
  | { t: 'var'; name: string }
  | { t: 'lam'; param: string; body: Term }
  | { t: 'app'; fn: Term; arg: Term }
  | { t: 'def'; name: string };

export const V = (name: string): Term => ({ t: 'var', name });
export const L = (param: string, body: Term): Term => ({ t: 'lam', param, body });
export const A = (fn: Term, arg: Term): Term => ({ t: 'app', fn, arg });
export const D = (name: string): Term => ({ t: 'def', name });

export class LambdaSyntaxError extends Error {
  constructor(
    public pos: number,
    public msg: Bi,
  ) {
    super(msg.en);
  }
}

type Tok = { k: 'lam' | 'dot' | 'lp' | 'rp' | 'var' | 'def' | 'eq' | 'end'; v: string; pos: number };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '\\' || c === 'λ') out.push({ k: 'lam', v: c, pos: i++ });
    else if (c === '.') out.push({ k: 'dot', v: c, pos: i++ });
    else if (c === '(') out.push({ k: 'lp', v: c, pos: i++ });
    else if (c === ')') out.push({ k: 'rp', v: c, pos: i++ });
    else if (c === '=') out.push({ k: 'eq', v: c, pos: i++ });
    else {
      const m = /^([a-z][a-z0-9_']*|[A-Z][A-Z0-9_]*|\d+)/.exec(src.slice(i));
      if (!m) throw new LambdaSyntaxError(i, bi(`Неожиданный знак «${c}» в позиции ${i + 1}.`, `Unexpected character “${c}” at position ${i + 1}.`));
      out.push({ k: /^[a-z]/.test(m[1]) ? 'var' : 'def', v: m[1], pos: i });
      i += m[1].length;
    }
  }
  out.push({ k: 'end', v: '', pos: src.length });
  return out;
}

export function parse(src: string): Term {
  const toks = lex(src);
  let p = 0;
  const peek = () => toks[p];
  const fail = (ru: string, en: string): never => {
    throw new LambdaSyntaxError(peek().pos, bi(ru, en));
  };
  const atomStart = () => ['lp', 'var', 'def', 'lam'].includes(peek().k);
  function term(): Term {
    if (peek().k === 'lam') {
      p++;
      const params: string[] = [];
      while (peek().k === 'var') params.push(toks[p++].v);
      if (!params.length) fail(`После λ нужно имя переменной (позиция ${peek().pos + 1}).`, `λ must be followed by a variable name (position ${peek().pos + 1}).`);
      if (peek().k !== 'dot') fail(`После параметров λ нужна точка (позиция ${peek().pos + 1}).`, `The parameters of λ must be followed by a dot (position ${peek().pos + 1}).`);
      p++;
      if (!atomStart()) fail(`После точки нужно тело функции (позиция ${peek().pos + 1}).`, `The dot must be followed by the body of the function (position ${peek().pos + 1}).`);
      const body = term();
      return params.reduceRight((b, x) => L(x, b), body);
    }
    let left = atom();
    while (atomStart()) {
      if (peek().k === 'lam') return A(left, term());
      left = A(left, atom());
    }
    return left;
  }
  function atom(): Term {
    const tk = peek();
    if (tk.k === 'var') {
      p++;
      return V(tk.v);
    }
    if (tk.k === 'def') {
      p++;
      return D(tk.v);
    }
    if (tk.k === 'lp') {
      p++;
      if (peek().k === 'rp') fail(`Пустые скобки в позиции ${tk.pos + 1}.`, `Empty parentheses at position ${tk.pos + 1}.`);
      const t = term();
      if (peek().k !== 'rp') fail(`Не хватает закрывающей скобки к скобке в позиции ${tk.pos + 1}.`, `The parenthesis at position ${tk.pos + 1} is never closed.`);
      p++;
      return t;
    }
    if (tk.k === 'end') return fail('Терм оборвался: не хватает выражения в конце.', 'The term ends too early: an expression is missing at the end.');
    return fail(`Неожиданный знак «${tk.v}» в позиции ${tk.pos + 1}.`, `Unexpected “${tk.v}” at position ${tk.pos + 1}.`);
  }
  if (peek().k === 'end') fail('Терм пуст.', 'The term is empty.');
  const t = term();
  if (peek().k !== 'end') fail(`Лишнее «${peek().v}» в позиции ${peek().pos + 1}: возможно, не хватает открывающей скобки.`, `Extra “${peek().v}” at position ${peek().pos + 1}: an opening parenthesis may be missing.`);
  return t;
}

/** Parses definition lines `NAME = term`; empty lines and lines starting with # are skipped. */
export function parseDefs(src: string): { defs: Record<string, Term>; errors: { line: number; msg: Bi }[] } {
  const defs: Record<string, Term> = {};
  const errors: { line: number; msg: Bi }[] = [];
  src.split('\n').forEach((raw, i) => {
    const s = raw.replace(/#.*$/, '').trim();
    if (!s) return;
    const m = /^([A-Z][A-Z0-9_]*)\s*=(.*)$/.exec(s);
    if (!m) {
      errors.push({ line: i + 1, msg: bi('Определение пишется так: «ИМЯ = терм», имя заглавными буквами.', 'A definition is written “NAME = term”, with the name in capitals.') });
      return;
    }
    try {
      defs[m[1]] = parse(m[2]);
    } catch (e) {
      errors.push({ line: i + 1, msg: e instanceof LambdaSyntaxError ? e.msg : bi('Ошибка в терме.', 'An error in the term.') });
    }
  });
  return { defs, errors };
}

function needsParensAsFn(t: Term): boolean {
  return t.t === 'lam';
}
function needsParensAsArg(t: Term): boolean {
  return t.t === 'lam' || t.t === 'app';
}

/** Prints with λ and the fewest parentheses: λx.λy.x y (λz.z). */
export function show(t: Term, lam = 'λ'): string {
  switch (t.t) {
    case 'var':
    case 'def':
      return t.name;
    case 'lam':
      return `${lam}${t.param}.${show(t.body, lam)}`;
    case 'app': {
      const f = needsParensAsFn(t.fn) ? `(${show(t.fn, lam)})` : show(t.fn, lam);
      const a = needsParensAsArg(t.arg) ? `(${show(t.arg, lam)})` : show(t.arg, lam);
      return `${f} ${a}`;
    }
  }
}

export { needsParensAsArg, needsParensAsFn };

export function freeVars(t: Term, out = new Set<string>(), bound: string[] = []): Set<string> {
  switch (t.t) {
    case 'var':
      if (!bound.includes(t.name)) out.add(t.name);
      break;
    case 'lam':
      freeVars(t.body, out, [...bound, t.param]);
      break;
    case 'app':
      freeVars(t.fn, out, bound);
      freeVars(t.arg, out, bound);
      break;
  }
  return out;
}

function allNames(t: Term, out = new Set<string>()): Set<string> {
  if (t.t === 'var') out.add(t.name);
  else if (t.t === 'lam') {
    out.add(t.param);
    allNames(t.body, out);
  } else if (t.t === 'app') {
    allNames(t.fn, out);
    allNames(t.arg, out);
  }
  return out;
}

export function fresh(base: string, avoid: Set<string>): string {
  const root = base.replace(/\d+$|'+$/, '');
  for (let i = 1; ; i++) {
    const n = `${root}${i}`;
    if (!avoid.has(n)) return n;
  }
}

export interface Renaming {
  from: string;
  to: string;
}

/**
 * Replaces the free occurrences of x in `body` by `arg`. When a λ inside
 * `body` would capture a free variable of `arg`, its parameter is renamed
 * first, and the renaming is recorded.
 */
export function subst(body: Term, x: string, arg: Term, renamed: Renaming[] = []): Term {
  const fvArg = freeVars(arg);
  const go = (t: Term): Term => {
    switch (t.t) {
      case 'var':
        return t.name === x ? arg : t;
      case 'def':
        return t;
      case 'app':
        return A(go(t.fn), go(t.arg));
      case 'lam': {
        if (t.param === x) return t;
        if (fvArg.has(t.param) && freeVars(t.body).has(x)) {
          const avoid = new Set([...fvArg, ...allNames(t.body), x]);
          const nn = fresh(t.param, avoid);
          renamed.push({ from: t.param, to: nn });
          const body2 = subst(t.body, t.param, V(nn));
          return L(nn, go(body2));
        }
        return L(t.param, go(t.body));
      }
    }
  };
  return go(body);
}

/** Counts the occurrences of x that substitution will replace. */
export function occurrences(body: Term, x: string): number {
  switch (body.t) {
    case 'var':
      return body.name === x ? 1 : 0;
    case 'def':
      return 0;
    case 'app':
      return occurrences(body.fn, x) + occurrences(body.arg, x);
    case 'lam':
      return body.param === x ? 0 : occurrences(body.body, x);
  }
}

export function size(t: Term): number {
  switch (t.t) {
    case 'var':
    case 'def':
      return 1;
    case 'lam':
      return 1 + size(t.body);
    case 'app':
      return 1 + size(t.fn) + size(t.arg);
  }
}

// ── de Bruijn indices ──────────────────────────────────────────────────────

export type DB = { t: 'v'; i: number } | { t: 'f'; name: string } | { t: 'l'; body: DB } | { t: 'a'; fn: DB; arg: DB };

/** Converts to de Bruijn form; definitions must be expanded first (they are kept as free names otherwise). */
export function toDB(t: Term, ctx: string[] = []): DB {
  switch (t.t) {
    case 'var': {
      const i = ctx.lastIndexOf(t.name);
      return i < 0 ? { t: 'f', name: t.name } : { t: 'v', i: ctx.length - 1 - i };
    }
    case 'def':
      return { t: 'f', name: t.name };
    case 'lam':
      return { t: 'l', body: toDB(t.body, [...ctx, t.param]) };
    case 'app':
      return { t: 'a', fn: toDB(t.fn, ctx), arg: toDB(t.arg, ctx) };
  }
}

export function dbKey(d: DB): string {
  switch (d.t) {
    case 'v':
      return String(d.i);
    case 'f':
      return `$${d.name}`;
    case 'l':
      return `λ${dbKey(d.body)}`;
    case 'a':
      return `(${dbKey(d.fn)} ${dbKey(d.arg)})`;
  }
}

/** Equal up to renaming of bound variables (alpha-equivalence). */
export function alphaEq(a: Term, b: Term): boolean {
  return dbKey(toDB(a)) === dbKey(toDB(b));
}

/** The Church numeral n as a term, or null when t is not one. */
export function churchValue(t: Term): number | null {
  if (t.t !== 'lam' || t.body.t !== 'lam') return null;
  const f = t.param;
  const x = t.body.param;
  if (f === x) return null;
  let cur = t.body.body;
  let n = 0;
  while (cur.t === 'app' && cur.fn.t === 'var' && cur.fn.name === f) {
    n++;
    cur = cur.arg;
  }
  return cur.t === 'var' && cur.name === x ? n : null;
}

export function church(n: number): Term {
  let body: Term = V('x');
  for (let i = 0; i < n; i++) body = A(V('f'), body);
  return L('f', L('x', body));
}
