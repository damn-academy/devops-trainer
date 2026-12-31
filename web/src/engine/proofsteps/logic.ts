// Formulas of propositional and first-order logic in the notation of the
// textbook "forall x: Calgary" by P. D. Magnus, Tim Button, Robert Trueman,
// Aaron Thomas-Bolduc and Richard Zach (CC BY 4.0,
// https://forallx.openlogicproject.org/): sentence letters and predicates are
// uppercase letters, names are the lowercase letters a to r, variables are
// s to z (both with optional digits), ⊥ is the absurdity constant. Input may
// use ASCII: ~ for ¬, & for ∧, v or | for ∨, -> for →, <-> for ↔, # for ⊥,
// Ax and Ex (or @x, $x) for ∀x and ∃x.

export type Term = string;
export type Formula =
  | { k: 'atom'; p: string; args: Term[] }
  | { k: 'eq'; a: Term; b: Term }
  | { k: 'bot' }
  | { k: 'not'; a: Formula }
  | { k: 'and' | 'or' | 'imp' | 'iff'; a: Formula; b: Formula }
  | { k: 'all' | 'ex'; v: string; a: Formula };

export class LogicSyntaxError extends Error {
  constructor(msg: string, public pos: number) {
    super(msg);
  }
}

export const isVar = (t: string) => /^[s-z]\d*$/.test(t);
export const isName = (t: string) => /^[a-r]\d*$/.test(t);

function normalize(src: string): string {
  return src
    .replace(/<->|<=>|≡/g, '↔')
    .replace(/->|=>|⊃/g, '→')
    .replace(/&|\^|·/g, '∧')
    .replace(/\|/g, '∨')
    .replace(/~|!|-(?!>)/g, '¬')
    .replace(/_\|_|#/g, '⊥')
    .replace(/@/g, '∀')
    .replace(/\$/g, '∃');
}

export function parseFormula(src: string): Formula {
  const s = normalize(src);
  let i = 0;
  const ws = () => { while (s[i] === ' ' || s[i] === '\t') i++; };
  const peek = () => { ws(); return s[i] ?? ''; };
  const term = (): Term | null => {
    ws();
    const m = /^[a-z]\d*/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    return m[0];
  };
  function iff(): Formula {
    const a = imp();
    if (peek() === '↔') { i++; return { k: 'iff', a, b: iff() }; }
    return a;
  }
  function imp(): Formula {
    const a = or();
    if (peek() === '→') { i++; return { k: 'imp', a, b: imp() }; }
    return a;
  }
  function or(): Formula {
    let a = and();
    // 'v' is disjunction only between formulas: a name or variable never follows a complete formula.
    while (peek() === '∨' || (peek() === 'v' && !/[a-z0-9]/.test(s[i + 1] ?? ''))) { i++; a = { k: 'or', a, b: and() }; }
    return a;
  }
  function and(): Formula {
    let a = unary();
    while (peek() === '∧') { i++; a = { k: 'and', a, b: unary() }; }
    return a;
  }
  function unary(): Formula {
    const c = peek();
    if (c === '¬') { i++; return { k: 'not', a: unary() }; }
    if (c === '∀' || c === '∃' || ((c === 'A' || c === 'E') && /^[AE][s-z]\d*\s*[(¬∀∃A-Z⊥]/.test(s.slice(i)) && isQuantPrefix(s.slice(i)))) {
      i++;
      const v = term();
      if (!v || !isVar(v)) throw new LogicSyntaxError('a quantifier needs a variable (s…z)', i);
      return { k: c === '∀' || c === 'A' ? 'all' : 'ex', v, a: unary() };
    }
    if (c === '⊥') { i++; return { k: 'bot' }; }
    if (c === '(' || c === '[') {
      i++;
      const f = iff();
      const close = peek();
      if (close !== ')' && close !== ']') throw new LogicSyntaxError('expected «)»', i);
      i++;
      return f;
    }
    if (/[A-Z]/.test(c)) {
      i++;
      let p = c;
      const sub = /^\d+/.exec(s.slice(i));
      if (sub) { p += sub[0]; i += sub[0].length; }
      const args: Term[] = [];
      if (s[i] === '(') {
        i++;
        for (;;) {
          const t = term();
          if (!t) throw new LogicSyntaxError('expected a name or a variable', i);
          args.push(t);
          if (peek() === ',') { i++; continue; }
          if (peek() === ')') { i++; break; }
          throw new LogicSyntaxError('expected «)»', i);
        }
      } else {
        for (;;) {
          const save = i;
          const m = /^[a-z]\d*/.exec(s.slice(i));
          // 'v' right after a predicate is a term only if a formula does not start after it.
          if (!m || (m[0] === 'v' && /^v\s*[¬∀∃A-Z(⊥]/.test(s.slice(i)))) { i = save; break; }
          i += m[0].length;
          args.push(m[0]);
        }
      }
      return { k: 'atom', p, args };
    }
    if (/[a-z]/.test(c)) {
      const a = term()!;
      if (peek() === '=') { i++; const b = term(); if (!b) throw new LogicSyntaxError('expected a name after «=»', i); return { k: 'eq', a, b }; }
      if (peek() === '≠') { i++; const b = term(); if (!b) throw new LogicSyntaxError('expected a name after «≠»', i); return { k: 'not', a: { k: 'eq', a, b } }; }
      throw new LogicSyntaxError('a name must be followed by «=»', i);
    }
    throw new LogicSyntaxError(c ? `unexpected «${c}»` : 'unexpected end', i);
  }
  const f = iff();
  if (peek()) throw new LogicSyntaxError(`unexpected «${peek()}»`, i);
  return f;
}

/** "Ax" starts a quantifier only when the letter after A or E is a variable, not when A is a predicate with arguments. */
function isQuantPrefix(rest: string): boolean {
  // "Axy" would be the predicate A with arguments x, y; "Ax Fx" and "Ax(Fx)" are quantifiers.
  return /^[AE][s-z]\d*(\s|\(|¬|∀|∃|⊥|[A-Z])/.test(rest) && !/^[AE][s-z]\d*[a-z]/.test(rest);
}

const PREC: Record<Formula['k'], number> = { iff: 1, imp: 2, or: 3, and: 4, not: 5, all: 5, ex: 5, atom: 6, eq: 6, bot: 6 };

export function show(f: Formula): string {
  const wrap = (x: Formula, p: number) => (PREC[x.k] < p ? `(${show(x)})` : show(x));
  switch (f.k) {
    case 'atom': return f.p + f.args.join('');
    case 'eq': return `${f.a} = ${f.b}`;
    case 'bot': return '⊥';
    case 'not': return f.a.k === 'eq' ? `¬(${show(f.a)})` : `¬${wrap(f.a, 5)}`;
    case 'and': return `${wrap(f.a, 5)} ∧ ${wrap(f.b, 5)}`;
    case 'or': return `${wrap(f.a, 5)} ∨ ${wrap(f.b, 5)}`;
    case 'imp': return `${wrap(f.a, 3)} → ${wrap(f.b, 3)}`;
    case 'iff': return `${wrap(f.a, 3)} ↔ ${wrap(f.b, 3)}`;
    case 'all': return `∀${f.v} ${wrap(f.a, 5)}`;
    case 'ex': return `∃${f.v} ${wrap(f.a, 5)}`;
  }
}

export function eq(a: Formula, b: Formula): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'atom': { const y = b as typeof a; return a.p === y.p && a.args.length === y.args.length && a.args.every((t, i) => t === y.args[i]); }
    case 'eq': { const y = b as typeof a; return a.a === y.a && a.b === y.b; }
    case 'bot': return true;
    case 'not': return eq(a.a, (b as typeof a).a);
    case 'and': case 'or': case 'imp': case 'iff': { const y = b as typeof a; return eq(a.a, y.a) && eq(a.b, y.b); }
    case 'all': case 'ex': { const y = b as typeof a; return a.v === y.v && eq(a.a, y.a); }
  }
}

/** Every name (a…r) that occurs in a formula. */
export function names(f: Formula, out = new Set<string>()): Set<string> {
  switch (f.k) {
    case 'atom': f.args.filter(isName).forEach((t) => out.add(t)); break;
    case 'eq': [f.a, f.b].filter(isName).forEach((t) => out.add(t)); break;
    case 'bot': break;
    case 'not': names(f.a, out); break;
    case 'and': case 'or': case 'imp': case 'iff': names(f.a, out); names(f.b, out); break;
    case 'all': case 'ex': names(f.a, out); break;
  }
  return out;
}

/** Replaces every free occurrence of the variable v by the term c. */
export function instance(f: Formula, v: string, c: Term): Formula {
  const t = (x: Term) => (x === v ? c : x);
  switch (f.k) {
    case 'atom': return { ...f, args: f.args.map(t) };
    case 'eq': return { k: 'eq', a: t(f.a), b: t(f.b) };
    case 'bot': return f;
    case 'not': return { k: 'not', a: instance(f.a, v, c) };
    case 'and': case 'or': case 'imp': case 'iff': return { k: f.k, a: instance(f.a, v, c), b: instance(f.b, v, c) };
    case 'all': case 'ex': return f.v === v ? f : { k: f.k, v: f.v, a: instance(f.a, v, c) };
  }
}

/** Whether the variable v occurs free. */
export function freeIn(f: Formula, v: string): boolean {
  switch (f.k) {
    case 'atom': return f.args.includes(v);
    case 'eq': return f.a === v || f.b === v;
    case 'bot': return false;
    case 'not': return freeIn(f.a, v);
    case 'and': case 'or': case 'imp': case 'iff': return freeIn(f.a, v) || freeIn(f.b, v);
    case 'all': case 'ex': return f.v !== v && freeIn(f.a, v);
  }
}

/** A sentence has no free variables. */
export function isSentence(f: Formula, bound: Set<string> = new Set()): boolean {
  switch (f.k) {
    case 'atom': return f.args.every((t) => !isVar(t) || bound.has(t));
    case 'eq': return [f.a, f.b].every((t) => !isVar(t) || bound.has(t));
    case 'bot': return true;
    case 'not': return isSentence(f.a, bound);
    case 'and': case 'or': case 'imp': case 'iff': return isSentence(f.a, bound) && isSentence(f.b, bound);
    case 'all': case 'ex': return isSentence(f.a, new Set(bound).add(f.v));
  }
}

/**
 * Whether `b` is `a` with some (zero or more) occurrences of the term `from`
 * replaced by `to`, outside the scope of a quantifier that binds `to`.
 */
export function replacesSome(a: Formula, b: Formula, from: Term, to: Term, bound: Set<string> = new Set()): boolean {
  const term = (x: Term, y: Term) => x === y || (x === from && y === to && !bound.has(to));
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'atom': { const y = b as typeof a; return a.p === y.p && a.args.length === y.args.length && a.args.every((t, i) => term(t, y.args[i])); }
    case 'eq': { const y = b as typeof a; return term(a.a, y.a) && term(a.b, y.b); }
    case 'bot': return true;
    case 'not': return replacesSome(a.a, (b as typeof a).a, from, to, bound);
    case 'and': case 'or': case 'imp': case 'iff': { const y = b as typeof a; return replacesSome(a.a, y.a, from, to, bound) && replacesSome(a.b, y.b, from, to, bound); }
    case 'all': case 'ex': {
      const y = b as typeof a;
      if (a.v !== y.v) return false;
      // Inside the scope of a quantifier on `from`, occurrences are bound and must stay.
      if (a.v === from) return eq(a.a, y.a);
      return replacesSome(a.a, y.a, from, to, new Set(bound).add(a.v));
    }
  }
}
