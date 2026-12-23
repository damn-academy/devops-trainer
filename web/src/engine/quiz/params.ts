// Parameterised calculation cards (learner report 3 of 14 December 2026): a
// single-choice question whose numbers are drawn anew at each showing, so the
// learner has to calculate and cannot recognise the card by its first words.
// The parameters have ranges, each option's number is a formula over them,
// and draws are retried until the correct answer is round and every option is
// distinct and positive. The random generator is seeded: the same seed always
// gives the same numbers, which the tests and a placement's results page rely on.

import type { Bi } from '../../core/i18n';
import type { McqItem, QText, QuizItem, QuizParam } from '../../core/types';
import { onRouteChange } from '../../core/router';

/** Numbers of one showing: the parameters and every option value, by option id. */
export type Drawn = Record<string, number>;

const MAX_DRAWS = 2000;

/** mulberry32: a small seeded generator, good enough to pick numbers for a question. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable seed for an id (FNV-1a), for places that must show the same numbers every time. */
export function seedOf(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Evaluate a formula of numbers, names, + - * / and brackets. Throws on anything else. */
export function evaluate(formula: string, vars: Record<string, number>): number {
  const tokens = formula.match(/\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/()]|\S/g) ?? [];
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const primary = (): number => {
    const tok = next();
    if (tok === undefined) throw new Error(`formula "${formula}" ends too early`);
    if (tok === '(') {
      const v = sum();
      if (next() !== ')') throw new Error(`formula "${formula}" misses ")"`);
      return v;
    }
    if (tok === '-') return -primary();
    if (/^\d/.test(tok)) return Number(tok);
    if (/^[A-Za-z_]/.test(tok)) {
      if (!(tok in vars)) throw new Error(`formula "${formula}" uses unknown name "${tok}"`);
      return vars[tok];
    }
    throw new Error(`formula "${formula}" has an unexpected "${tok}"`);
  };
  const product = (): number => {
    let v = primary();
    while (peek() === '*' || peek() === '/') v = next() === '*' ? v * primary() : v / primary();
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (peek() === '+' || peek() === '-') v = next() === '+' ? v + product() : v - product();
    return v;
  };
  const v = sum();
  if (i < tokens.length) throw new Error(`formula "${formula}" has extra "${tokens[i]}"`);
  return v;
}

/** Integer or one decimal: what a learner can be expected to work out by hand. */
export const isRound = (v: number): boolean => Number.isFinite(v) && Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;

/** A number as text: at most two decimals, a decimal comma in Russian. */
export function formatNumber(v: number, l: 'ru' | 'en'): string {
  const s = String(Math.round(v * 100) / 100);
  return l === 'ru' ? s.replace('.', ',') : s;
}

/**
 * The word for a number: two forms are English (one, many), three are Russian
 * (1 день, 2–4 дня, 5 and more дней; a fraction takes the second form, 0,5 дня).
 */
export function pluralForm(v: number, forms: string[]): string {
  if (forms.length === 2) return v === 1 ? forms[0] : forms[1];
  if (!Number.isInteger(v)) return forms[1];
  const n = Math.abs(v) % 100;
  const d = n % 10;
  if (d === 1 && n !== 11) return forms[0];
  if (d >= 2 && d <= 4 && (n < 12 || n > 14)) return forms[1];
  return forms[2];
}

function pick(p: QuizParam, next: () => number): number {
  const step = p.step ?? 1;
  const count = Math.floor((p.max - p.min) / step + 1e-9) + 1;
  // Rounded so that a step of 0.1 gives 1.3, not 1.3000000000000003.
  return Math.round((p.min + Math.floor(next() * count) * step) * 1e6) / 1e6;
}

/** Draw the numbers of one showing. Throws when no draw within the limit fits the rules. */
export function draw(item: McqItem, seed: number): Drawn {
  const params = item.params ?? {};
  const next = rng(seed);
  const valued = item.options.filter((o) => o.value !== undefined);
  for (let attempt = 0; attempt < MAX_DRAWS; attempt++) {
    const vars: Drawn = {};
    for (const [name, p] of Object.entries(params)) vars[name] = pick(p, next);
    const out: Drawn = { ...vars };
    for (const o of valued) out[o.id] = evaluate(o.value!, vars);
    const right = valued.find((o) => o.correct);
    if (right && !isRound(out[right.id])) continue;
    const shown = valued.map((o) => formatNumber(out[o.id], 'en'));
    if (valued.some((o) => !(out[o.id] > 0)) || shown.includes('0')) continue;
    if (new Set(shown).size !== shown.length) continue;
    return out;
  }
  throw new Error(`quiz item "${item.id}": no draw of its parameters gives a round answer and distinct positive options`);
}

/** Put the drawn numbers into a text: `{name}` and `{name|form|form…}`. */
export function fillText(s: string, drawn: Drawn, l: 'ru' | 'en'): string {
  return s.replace(/\{([A-Za-z_][\w.-]*)((?:\|[^|{}]+)*)\}/g, (whole, name: string, forms: string) => {
    if (!(name in drawn)) return whole;
    const v = drawn[name];
    const num = formatNumber(v, l);
    if (!forms) return num;
    return `${num} ${pluralForm(Math.round(v * 100) / 100, forms.slice(1).split('|'))}`;
  });
}

const fillBi = (b: Bi, drawn: Drawn): Bi => ({ ru: fillText(b.ru, drawn, 'ru'), en: fillText(b.en, drawn, 'en') });
const fillQ = (q: QText, drawn: Drawn): QText => (typeof q === 'string' ? fillText(q, drawn, 'en') : fillBi(q, drawn));

/**
 * The card as shown with numbers of one draw. Items without parameters come
 * back unchanged. Without a seed the numbers are stable for the item's id
 * (placement and its results page show the same ones).
 */
export function instantiate<T extends QuizItem>(item: T, seed?: number): T {
  const it = item as QuizItem;
  if (it.kind !== 'mcq' || !it.params) return item;
  const drawn = draw(it, seed ?? seedOf(it.id));
  const shown: McqItem = {
    ...it,
    params: undefined,
    prompt: fillBi(it.prompt, drawn),
    ...(it.explain ? { explain: fillBi(it.explain, drawn) } : {}),
    options: it.options.map((o) => ({ ...o, text: fillQ(o.text, drawn), ...(o.why ? { why: fillBi(o.why, drawn) } : {}) })),
  };
  return shown as unknown as T;
}

// A lesson draws its numbers once per visit: a retry or a re-render keeps them,
// leaving the page and coming back draws new ones.
const visitSeeds = new Map<string, number>();
if (typeof window !== 'undefined') onRouteChange(() => visitSeeds.clear());

/** The seed of a card's showing in a context: new at each showing on review, once per visit in a lesson, stable elsewhere. */
export function seedFor(id: string, context: 'lesson' | 'review' | 'placement' | 'exam'): number | undefined {
  if (context === 'review') return Math.floor(Math.random() * 2 ** 32);
  if (context === 'lesson') {
    let s = visitSeeds.get(id);
    if (s === undefined) visitSeeds.set(id, (s = Math.floor(Math.random() * 2 ** 32)));
    return s;
  }
  return undefined;
}
