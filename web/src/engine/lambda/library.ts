// The library of named terms: Church booleans and numerals, arithmetic,
// pairs and the fixed-point combinators Y (Curry) and Z (its variant for
// applicative order). Numbers written as digits are Church numerals.
// The definitions are the standard ones of the literature (Church 1936;
// Barendregt, The Lambda Calculus, 1984; Pierce, Types and Programming
// Languages, 2002, ch. 5), written here anew.

import { church, parse, type Term } from './term';

export const LIBRARY_SRC: Record<string, string> = {
  I: 'λx.x',
  K: 'λx.λy.x',
  TRUE: 'λt.λf.t',
  FALSE: 'λt.λf.f',
  IF: 'λb.λt.λf.b t f',
  AND: 'λp.λq.p q p',
  OR: 'λp.λq.p p q',
  NOT: 'λp.λt.λf.p f t',
  SUCC: 'λn.λf.λx.f (n f x)',
  PLUS: 'λm.λn.λf.λx.m f (n f x)',
  MULT: 'λm.λn.λf.m (n f)',
  POW: 'λb.λe.e b',
  PRED: 'λn.λf.λx.n (λg.λh.h (g f)) (λu.x) (λu.u)',
  SUB: 'λm.λn.n PRED m',
  ISZERO: 'λn.n (λx.FALSE) TRUE',
  PAIR: 'λx.λy.λf.f x y',
  FST: 'λp.p TRUE',
  SND: 'λp.p FALSE',
  Y: 'λf.(λx.f (x x)) (λx.f (x x))',
  Z: 'λf.(λx.f (λv.x x v)) (λx.f (λv.x x v))',
  OMEGA: '(λx.x x) (λx.x x)',
};

export const LIBRARY: Record<string, Term> = Object.fromEntries(Object.entries(LIBRARY_SRC).map(([k, v]) => [k, parse(v)]));

export type Defs = Record<string, Term>;

/** The body of a definition: user definitions first, then the library, then numerals. */
export function lookup(name: string, defs: Defs, allowed?: readonly string[]): Term | null {
  if (name in defs) return defs[name];
  if (/^\d+$/.test(name)) return +name <= 1000 ? church(+name) : null;
  if (allowed && !allowed.includes(name)) return null;
  return LIBRARY[name] ?? null;
}
