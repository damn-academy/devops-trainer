// Logic helpers of module 1: formulas typed by the learner are read with the
// parser of the proofsteps engine (the notation of «forall x: Calgary»), then
// evaluated here.
//
// - Propositional formulas: truth tables in the course's row order (the first
//   variable changes slowest, 1 before 0), equivalence of two formulas by
//   comparing their tables, and mathcheck specs built on that.
// - First-order formulas over finite worlds: the world model of lesson 1.3
//   and the exam's check of a negated formula with two quantifiers. Two
//   formulas are compared on every world of up to three objects and on random
//   worlds of four to six; when they differ, the learner is shown the world.

import { bi, type Bi } from '../../../core/i18n';
import type { PredicateSpec } from '../../../engine/mathcheck/spec';
import { parseFormula, type Formula } from '../../../engine/proofsteps/logic';

/** Words and signs a learner may type for the connectives, and those MathLive gives (` and `, ` not `). */
export function normalizeLogic(src: string): string {
  return src
    // A programmer's notation: !A && !N, A || B.
    .replace(/&&/g, ' & ')
    .replace(/\|\|/g, ' | ')
    .replace(/!(?!=)/g, ' ~')
    .replace(/\b(and|AND)\b|(?<![а-яё])и(?![а-яё])/g, ' & ')
    .replace(/\b(or|OR)\b|(?<![а-яё])или(?![а-яё])/g, ' | ')
    .replace(/\b(not|NOT)\b|(?<![а-яё])не(?![а-яё])/g, ' ~')
    .replace(/\\land|\\wedge/g, '&')
    .replace(/\\lor|\\vee/g, '|')
    .replace(/\\neg|\\lnot/g, '~')
    .replace(/\\to|\\rightarrow|\\implies/g, '->')
    .replace(/\\leftrightarrow|\\iff/g, '<->')
    .replace(/\\forall/g, '∀')
    .replace(/\\exists/g, '∃');
}

export function readFormula(src: string): Formula | null {
  try {
    return parseFormula(normalizeLogic(src));
  } catch {
    return null;
  }
}

// ── propositional logic ──

export type Assign = Record<string, boolean>;

/** The sentence letters of a formula in alphabetical order. */
export function letters(f: Formula, out = new Set<string>()): string[] {
  const walk = (g: Formula) => {
    switch (g.k) {
      case 'atom': if (!g.args.length) out.add(g.p); break;
      case 'not': walk(g.a); break;
      case 'and': case 'or': case 'imp': case 'iff': walk(g.a); walk(g.b); break;
      case 'all': case 'ex': walk(g.a); break;
      default: break;
    }
  };
  walk(f);
  return [...out].sort();
}

export function evalProp(f: Formula, a: Assign): boolean {
  switch (f.k) {
    case 'atom': return !!a[f.p];
    case 'bot': return false;
    case 'not': return !evalProp(f.a, a);
    case 'and': return evalProp(f.a, a) && evalProp(f.b, a);
    case 'or': return evalProp(f.a, a) || evalProp(f.b, a);
    case 'imp': return !evalProp(f.a, a) || evalProp(f.b, a);
    case 'iff': return evalProp(f.a, a) === evalProp(f.b, a);
    default: throw new Error('not a propositional formula');
  }
}

/** Every assignment of the variables, rows in the course order: 1 before 0, the first variable slowest. */
export function rows(vars: string[]): Assign[] {
  const n = vars.length;
  return Array.from({ length: 2 ** n }, (_, i) => Object.fromEntries(vars.map((v, j) => [v, ((i >> (n - 1 - j)) & 1) === 0])));
}

/** The last column of the truth table as 1 and 0. */
export function column(src: string, vars: string[]): number[] {
  const f = parseFormula(src);
  return rows(vars).map((r) => (evalProp(f, r) ? 1 : 0));
}

const isProp = (f: Formula): boolean => {
  switch (f.k) {
    case 'atom': return f.args.length === 0;
    case 'bot': return true;
    case 'not': return isProp(f.a);
    case 'and': case 'or': case 'imp': case 'iff': return isProp(f.a) && isProp(f.b);
    default: return false;
  }
};

const countConnectives = (f: Formula, k: Formula['k']): number => {
  switch (f.k) {
    case 'not': return (k === 'not' ? 1 : 0) + countConnectives(f.a, k);
    case 'and': case 'or': case 'imp': case 'iff': return (f.k === k ? 1 : 0) + countConnectives(f.a, k) + countConnectives(f.b, k);
    case 'all': case 'ex': return countConnectives(f.a, k);
    default: return 0;
  }
};

const M = {
  read: bi('Формулу не удалось прочитать. Пишите буквы переменных заглавными, «не» как ~ или ¬, «и» как & или ∧, «или» как | или ∨, «если…, то» как -> или →, а скобки ставьте там, где порядок действий не очевиден.', 'The formula cannot be read. Write the variables as capital letters, “not” as ~ or ¬, “and” as & or ∧, “or” as | or ∨, “if … then” as -> or →, and put brackets wherever the order of operations is not obvious.'),
  vars: (v: string[]) => bi(`В формуле должны быть только переменные ${v.join(', ')}.`, `The formula may use only the variables ${v.join(', ')}.`),
  differ: (row: string, yours: boolean) => bi(`Формулы расходятся на строке ${row}: ваша формула там ${yours ? 'истинна' : 'ложна'}, а нужная формула ${yours ? 'ложна' : 'истинна'}.`, `The formulas differ on the row ${row}: your formula is ${yours ? 'true' : 'false'} there and the required one is ${yours ? 'false' : 'true'}.`),
};

const rowText = (r: Assign, vars: string[]) => vars.map((v) => `${v} = ${r[v] ? 1 : 0}`).join(', ');

export interface PropRules {
  /** The answer may not contain these connectives (to ask for a rewritten form). */
  without?: ('and' | 'or' | 'imp' | 'iff' | 'not')[];
  /** Why a forbidden connective is forbidden. */
  withoutWhy?: Bi;
}

/** A propositional formula equivalent to `ref` over `vars`, checked by the truth table. */
export function propSpec(ref: string, vars: string[], extra: { rules?: PropRules; hints?: Bi[]; mistakes?: { id: string; answer: string; why: Bi }[] } = {}): PredicateSpec {
  const target = parseFormula(ref);
  return {
    type: 'predicate',
    parse: 'expr',
    example: ref,
    ...(extra.hints ? { hints: extra.hints } : {}),
    ...(extra.mistakes ? { mistakes: extra.mistakes } : {}),
    test: (input) => {
      if (input.kind !== 'expr') return false;
      const f = readFormula(input.text);
      if (!f || !isProp(f)) return { pass: false, why: M.read };
      const extraVars = letters(f).filter((v) => !vars.includes(v));
      if (extraVars.length) return { pass: false, why: M.vars(vars) };
      for (const k of extra.rules?.without ?? []) if (countConnectives(f, k) > 0) return { pass: false, why: extra.rules?.withoutWhy ?? M.read };
      // A known mistake gets its own explanation (the engine does not compare predicates with mistakes).
      for (const m of extra.mistakes ?? []) {
        const mf = readFormula(m.answer);
        if (mf && rows(vars).every((r) => evalProp(mf, r) === evalProp(f, r)) && rows(vars).some((r) => evalProp(mf, r) !== evalProp(target, r))) return { pass: false, why: m.why };
      }
      for (const r of rows(vars)) {
        const y = evalProp(f, r);
        if (y !== evalProp(target, r)) return { pass: false, why: M.differ(rowText(r, vars), y) };
      }
      return true;
    },
  };
}

// ── first-order logic over finite worlds ──

export interface World {
  size: number;
  /** Unary predicates: the objects where each holds. */
  unary: Record<string, Set<number>>;
  /** Binary relations: pairs "i,j" where each holds. */
  binary: Record<string, Set<string>>;
}

export function evalFO(f: Formula, w: World, env: Record<string, number> = {}): boolean {
  switch (f.k) {
    case 'atom': {
      const v = f.args.map((t) => env[t]);
      if (v.some((x) => x === undefined)) throw new Error(`free term in ${f.p}`);
      if (v.length === 1) return w.unary[f.p]?.has(v[0]) ?? false;
      if (v.length === 2) return w.binary[f.p]?.has(`${v[0]},${v[1]}`) ?? false;
      throw new Error('unsupported arity');
    }
    case 'eq': return env[f.a] === env[f.b];
    case 'bot': return false;
    case 'not': return !evalFO(f.a, w, env);
    case 'and': return evalFO(f.a, w, env) && evalFO(f.b, w, env);
    case 'or': return evalFO(f.a, w, env) || evalFO(f.b, w, env);
    case 'imp': return !evalFO(f.a, w, env) || evalFO(f.b, w, env);
    case 'iff': return evalFO(f.a, w, env) === evalFO(f.b, w, env);
    case 'all': for (let i = 0; i < w.size; i++) if (!evalFO(f.a, w, { ...env, [f.v]: i })) return false; return true;
    case 'ex': for (let i = 0; i < w.size; i++) if (evalFO(f.a, w, { ...env, [f.v]: i })) return true; return false;
  }
}

/** The predicates of a formula with their arities. */
export function signature(f: Formula, out = new Map<string, number>()): Map<string, number> {
  switch (f.k) {
    case 'atom': out.set(f.p, f.args.length); break;
    case 'not': case 'all': case 'ex': signature(f.a, out); break;
    case 'and': case 'or': case 'imp': case 'iff': signature(f.a, out); signature(f.b, out); break;
    default: break;
  }
  return out;
}

/** The free variables of a formula. */
export function free(f: Formula, bound = new Set<string>(), out = new Set<string>()): Set<string> {
  switch (f.k) {
    case 'atom': for (const t of f.args) if (/^[s-z]/.test(t) && !bound.has(t)) out.add(t); break;
    case 'eq': for (const t of [f.a, f.b]) if (/^[s-z]/.test(t) && !bound.has(t)) out.add(t); break;
    case 'not': free(f.a, bound, out); break;
    case 'and': case 'or': case 'imp': case 'iff': free(f.a, bound, out); free(f.b, bound, out); break;
    case 'all': case 'ex': free(f.a, new Set([...bound, f.v]), out); break;
    default: break;
  }
  return out;
}

/** A small deterministic generator for the random worlds. */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** Every world of the signature with `size` objects (only for tiny signatures), then random larger ones. */
export function* worlds(sig: Map<string, number>, maxExhaustive = 3, random = 300): Generator<World> {
  const preds = [...sig.entries()];
  for (let n = 1; n <= maxExhaustive; n++) {
    const bits = preds.reduce((s, [, ar]) => s + n ** ar, 0);
    if (bits > 16) continue;
    for (let mask = 0; mask < 2 ** bits; mask++) {
      let b = 0;
      const w: World = { size: n, unary: {}, binary: {} };
      for (const [p, ar] of preds) {
        if (ar === 1) { w.unary[p] = new Set(); for (let i = 0; i < n; i++) if ((mask >> b++) & 1) w.unary[p].add(i); }
        else { w.binary[p] = new Set(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((mask >> b++) & 1) w.binary[p].add(`${i},${j}`); }
      }
      yield w;
    }
  }
  const rnd = lcg(20261231);
  for (let k = 0; k < random; k++) {
    const n = 2 + Math.floor(rnd() * 5);
    const w: World = { size: n, unary: {}, binary: {} };
    for (const [p, ar] of preds) {
      if (ar === 1) { w.unary[p] = new Set(); for (let i = 0; i < n; i++) if (rnd() < 0.5) w.unary[p].add(i); }
      else { w.binary[p] = new Set(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rnd() < 0.5) w.binary[p].add(`${i},${j}`); }
    }
    yield w;
  }
}

/** A world where two sentences differ, or null when none was found. */
export function differingWorld(a: Formula, b: Formula): World | null {
  const sig = signature(a);
  for (const [p, ar] of signature(b)) sig.set(p, ar);
  for (const w of worlds(sig)) if (evalFO(a, w) !== evalFO(b, w)) return w;
  return null;
}

const OBJ = 'abcdef';
/** A world as the learner reads it: «objects a, b; P holds for a; R holds for (a, b)». */
export function worldText(w: World): Bi {
  const objs = Array.from({ length: w.size }, (_, i) => OBJ[i]).join(', ');
  const parts = (lang: 'ru' | 'en') => [
    ...Object.entries(w.unary).map(([p, s]) => (s.size ? `${p}: ${[...s].map((i) => OBJ[i]).join(', ')}` : `${p}: ${lang === 'ru' ? 'ни для одного' : 'none'}`)),
    ...Object.entries(w.binary).map(([p, s]) => (s.size ? `${p}: ${[...s].map((x) => `(${x.split(',').map((i) => OBJ[Number(i)]).join(', ')})`).join(' ')}` : `${p}: ${lang === 'ru' ? 'ни одной пары' : 'no pairs'}`)),
  ].join('; ');
  return bi(`предметы ${objs}; ${parts('ru')}`, `objects ${objs}; ${parts('en')}`);
}

/** No negation stands before a quantifier or a compound formula: it has been pushed down to the atoms. */
export function negationInside(f: Formula): boolean {
  switch (f.k) {
    case 'not': return f.a.k === 'atom' || f.a.k === 'eq';
    case 'and': case 'or': case 'imp': case 'iff': return negationInside(f.a) && negationInside(f.b);
    case 'all': case 'ex': return negationInside(f.a);
    default: return true;
  }
}

const FM = {
  read: bi('Формулу не удалось прочитать. Кванторы пишутся как ∀x и ∃y (или Ax и Ey), переменные обозначаются строчными буквами от s до z, а предикаты записываются заглавными буквами перед своими переменными: Px, Rxy.', 'The formula cannot be read. Quantifiers are written ∀x and ∃y (or Ax and Ey), variables are the lowercase letters s to z, and predicates are capital letters before their variables: Px, Rxy.'),
  free: bi('В формуле осталась переменная, которую не связывает ни один квантор, и формула перестала быть высказыванием.', 'A variable in the formula is not bound by any quantifier, so the formula is no longer a proposition.'),
  preds: (p: string[]) => bi(`Пользуйтесь только предикатами ${p.join(', ')} из условия.`, `Use only the predicates ${p.join(', ')} from the task.`),
  inside: bi('Ваша формула равносильна нужной формуле, но отрицание ещё стоит перед квантором или скобкой. Пронесите его внутрь до самих предикатов.', 'Your formula is equivalent to the required one, but a negation still stands before a quantifier or a bracket. Carry it inside, down to the predicates themselves.'),
  differ: (w: Bi, yours: boolean) => bi(`Вот мир, в котором ваша формула расходится с нужной формулой: ${w.ru}. В этом мире ваша формула ${yours ? 'истинна' : 'ложна'}, а нужная формула ${yours ? 'ложна' : 'истинна'}.`, `Here is a world where your formula and the required one differ: ${w.en}. In it your formula is ${yours ? 'true' : 'false'} and the required one is ${yours ? 'false' : 'true'}.`),
};

/** A first-order sentence equivalent to `ref`, optionally with the negation carried down to the atoms. */
export function foSpec(ref: string, extra: { inside?: boolean; hints?: Bi[] } = {}): PredicateSpec {
  const target = parseFormula(ref);
  const sig = signature(target);
  return {
    type: 'predicate',
    parse: 'expr',
    example: ref,
    ...(extra.hints ? { hints: extra.hints } : {}),
    test: (input) => {
      if (input.kind !== 'expr') return false;
      const f = readFormula(input.text);
      if (!f) return { pass: false, why: FM.read };
      if (free(f).size) return { pass: false, why: FM.free };
      const own = signature(f);
      for (const [p, ar] of own) if (sig.get(p) !== ar) return { pass: false, why: FM.preds([...sig.keys()]) };
      const w = differingWorld(f, target);
      if (w) return { pass: false, why: FM.differ(worldText(w), evalFO(f, w)) };
      if (extra.inside && !negationInside(f)) return { pass: false, why: FM.inside };
      return true;
    },
  };
}
