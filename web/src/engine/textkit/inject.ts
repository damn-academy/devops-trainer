// The seeded error injector. It takes an annotated clean text and a seed and
// plants errors from the prepared candidates: spelling and grammar forms,
// removal of marks by rule code, insertion of wrong commas, typography
// faults. The answer key is a by-product: every planted change knows the
// original text, so nobody types keys by hand. The same text, seed and
// options always give the same variant; another seed gives another one.

import { hash32, mulberry32 } from '../flowlab/rng';
import { ruleMatches } from './rules';
import type { AnnotatedText, FaultGroup, InjectOptions, KeyItem, Severity, Variant } from './types';

interface Fault {
  group: FaultGroup;
  rule: string;
  /** Clean-text range replaced by `repl`. */
  s: number;
  e: number;
  /** Alternative wrong texts; the injector picks one. */
  repl: string[];
  /** Other texts the norm accepts in place of the original (an alternative mark). */
  alt?: string[];
}

export const DEFAULT_MIX: Record<FaultGroup, number> = { orth: 3, 'punct-remove': 3, 'punct-insert': 1, gram: 2, typo: 1, proc: 0 };

const SEVERITY: Record<FaultGroup, Severity> = { orth: 'critical', gram: 'critical', 'punct-remove': 'normal', 'punct-insert': 'normal', typo: 'minor', proc: 'normal' };

/** Marks the injector may remove; sentence ends, quotes and brackets stay. */
const REMOVABLE = new Set([',', ':', ';', '—']);
/** Rules whose marks are never removed: dialogue dashes and the like change the layout of the text. */
const LIST_SWAP: Record<string, Record<string, string>> = {
  'punct.list': { ';': '.', '.': ';' },
  'punct.list-number': { ')': '.', '.': ')' },
};
const KEEP_RULES = new Set(['punct.end', 'punct.speech-dash', 'punct.speech-quotes', 'punct.parenthesis']);

/** Typography faults that can be planted anywhere the clean text has the right character. */
export function typographyFaults(text: string): Fault[] {
  const out: Fault[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '«' || c === '»') out.push({ group: 'typo', rule: 'typo.quotes', s: i, e: i + 1, repl: ['"'] });
    else if (c === '—') out.push({ group: 'typo', rule: 'typo.dash', s: i, e: i + 1, repl: ['-'] });
    else if (c === '…') out.push({ group: 'typo', rule: 'typo.ellipsis', s: i, e: i + 1, repl: ['...'] });
    else if (c === '’') out.push({ group: 'typo', rule: 'typo.apostrophe', s: i, e: i + 1, repl: ["'"] });
    else if (c === ' ') out.push({ group: 'typo', rule: 'typo.nbsp', s: i, e: i + 1, repl: [' '] });
  }
  return out;
}

/**
 * Typesetting faults that proofreading marks fix, found in the clean text
 * without a dictionary. Only long lowercase words are touched, so a fault never
 * turns into another real word: two neighbouring letters swapped, a letter
 * left out, a word split by a space, two words run together, a doubled word,
 * a sentence opening with a lowercase letter, two paragraphs run together, a
 * paragraph broken after a sentence and two neighbouring digits of a number
 * swapped.
 */
export function processFaults(text: string): Fault[] {
  const out: Fault[] = [];
  const words = [...text.matchAll(/[а-яё]+/giu)].map((m) => ({ s: m.index!, w: m[0] }));
  const lower = (w: string) => w === w.toLowerCase();
  for (const [k, { s, w }] of words.entries()) {
    const e = s + w.length;
    // A word glued to a hyphen, an apostrophe or a digit is not a plain word.
    if (/[-‑’'0-9]/.test(text[s - 1] ?? '') || /[-‑’'0-9]/.test(text[e] ?? '')) continue;
    if (lower(w) && w.length >= 7) {
      const swaps: string[] = [];
      const drops: string[] = [];
      for (let i = 2; i <= w.length - 4; i++) if (w[i] !== w[i + 1]) swaps.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
      for (let i = 2; i <= w.length - 3; i++) if (w[i] !== w[i - 1] && w[i] !== w[i + 1] && !'ъь'.includes(w[i])) drops.push(w.slice(0, i) + w.slice(i + 1));
      if (swaps.length) out.push({ group: 'proc', rule: 'proof.transpose', s, e, repl: swaps });
      if (drops.length) out.push({ group: 'proc', rule: 'proof.letter', s, e, repl: drops });
    }
    if (lower(w) && w.length >= 8) {
      const splits: string[] = [];
      for (let i = 3; i <= w.length - 3; i++) splits.push(w.slice(0, i) + ' ' + w.slice(i));
      out.push({ group: 'proc', rule: 'proof.split', s, e, repl: splits });
    }
    const next = words[k + 1];
    if (next && next.s === e + 1 && text[e] === ' ' && w.length >= 4 && next.w.length >= 4 && lower(w) && lower(next.w)) out.push({ group: 'proc', rule: 'proof.join', s, e: next.s + next.w.length, repl: [w + next.w] });
    if (lower(w) && w.length >= 4 && text[s - 1] === ' ' && text[e] === ' ') out.push({ group: 'proc', rule: 'proof.double', s, e, repl: [`${w} ${w}`] });
    const before = text.slice(Math.max(0, s - 2), s);
    const opens = s === 0 || before === '\n\n' || /[.!?] $/.test(before);
    if (opens && w.length >= 3 && w[0] !== w[0].toLowerCase() && lower(w.slice(1))) out.push({ group: 'proc', rule: 'proof.case', s, e, repl: [w[0].toLowerCase() + w.slice(1)] });
  }
  // A number of three or more digits with two different neighbouring digits swapped: the sense of the phrase does not betray it.
  for (const m of text.matchAll(/(?<![\d.,])\d{3,}(?![\d.,]\d)/g)) {
    const n = m[0];
    const swaps: string[] = [];
    for (let i = 0; i < n.length - 1; i++) if (n[i] !== n[i + 1] && !(i === 0 && n[1] === '0')) swaps.push(n.slice(0, i) + n[i + 1] + n[i] + n.slice(i + 2));
    if (swaps.length) out.push({ group: 'proc', rule: 'proof.digits', s: m.index!, e: m.index! + n.length, repl: swaps });
  }
  for (const m of text.matchAll(/\n\n/g)) out.push({ group: 'proc', rule: 'proof.para', s: m.index!, e: m.index! + 2, repl: [' '] });
  // A sentence inside a paragraph, followed by another one: the space between them may become a wrong paragraph break.
  for (const m of text.matchAll(/(?<=[а-яё»)][.!?]) (?=[А-ЯЁ«])/gu)) out.push({ group: 'proc', rule: 'proof.runon', s: m.index!, e: m.index! + 1, repl: ['\n\n'] });
  return out;
}

/** Every fault the annotation allows, before the seed chooses. */
export function faultPool(ann: AnnotatedText): Fault[] {
  const pool: Fault[] = [];
  for (const c of ann.candidates) pool.push({ group: c.rule.startsWith('gram.') ? 'gram' : 'orth', rule: c.rule, s: c.s, e: c.e, repl: c.wrong, ...(c.accept ? { alt: c.accept } : {}) });
  for (const p of ann.punct) {
    // In a list the typical fault is the mark of the other pattern: a full stop for a semicolon, «1.» for «1)».
    const swap = LIST_SWAP[p.rule]?.[p.mark];
    if (swap && !p.optional) {
      pool.push({ group: 'punct-remove', rule: p.rule, s: p.s, e: p.e, repl: [swap] });
      continue;
    }
    if (p.optional || KEEP_RULES.has(p.rule) || !REMOVABLE.has(p.mark)) continue;
    // A dash goes together with the space before it, so the text keeps one space.
    const s = p.mark === '—' && /[\s ]/u.test(ann.text[p.s - 1] ?? '') ? p.s - 1 : p.s;
    pool.push({ group: 'punct-remove', rule: p.rule, s, e: p.e, repl: [''], alt: (p.alt ?? []).map((m) => (s < p.s ? ` ${m}` : m)) });
  }
  for (const site of ann.inserts) pool.push({ group: 'punct-insert', rule: site.rule, s: site.at, e: site.at, repl: [site.mark] });
  pool.push(...typographyFaults(ann.text));
  pool.push(...processFaults(ann.text));
  return pool;
}

const near = (a: { s: number; e: number }, b: { s: number; e: number }, gap: number) => a.s < b.e + gap && b.s < a.e + gap;

export function inject(ann: AnnotatedText, opts: InjectOptions): Variant {
  const rand = mulberry32((opts.seed ^ hash32(ann.id)) >>> 0);
  const mix = opts.mix ?? DEFAULT_MIX;
  const pool = faultPool(ann)
    .filter((f) => (mix[f.group] ?? 0) > 0 && ruleMatches(f.rule, opts.rules))
    // A fault the learner cannot see is planted only where invisible characters can be shown.
    .filter((f) => opts.invisible || f.rule !== 'typo.nbsp')
    .filter((f) => !ann.fragile.some((fr) => near(fr, f, 0)));
  const want = opts.count ?? Math.max(1, Math.round((ann.text.length / 1000) * (opts.density ?? 6)));

  const chosen: (Fault & { pick: string })[] = [];
  const left = new Map<FaultGroup, Fault[]>();
  for (const f of pool) left.set(f.group, [...(left.get(f.group) ?? []), f]);
  // With `spread`, every rule of the filter gets one fault first, so a lesson on several rules exercises each of them.
  if (opts.spread && opts.rules && opts.rules.length > 1) {
    const order = [...opts.rules];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const r of order) {
      if (chosen.length >= want) break;
      const fits = [...left.values()].flat().filter((f) => ruleMatches(f.rule, [r]) && !chosen.some((c) => near(c, f, 3)));
      if (!fits.length) continue;
      const f = fits[Math.floor(rand() * fits.length)];
      const list = left.get(f.group)!;
      list.splice(list.indexOf(f), 1);
      if (!list.length) left.delete(f.group);
      chosen.push({ ...f, pick: f.repl[Math.floor(rand() * f.repl.length)] });
    }
  }
  while (chosen.length < want && left.size) {
    const groups = [...left.keys()].sort();
    const total = groups.reduce((s, g) => s + (mix[g] ?? 0), 0);
    let x = rand() * total;
    let g = groups[groups.length - 1];
    for (const k of groups) {
      x -= mix[k] ?? 0;
      if (x < 0) { g = k; break; }
    }
    const list = left.get(g)!;
    const f = list.splice(Math.floor(rand() * list.length), 1)[0];
    if (!list.length) left.delete(g);
    // Two faults never touch: each must be found and judged on its own.
    if (chosen.some((c) => near(c, f, 3))) continue;
    chosen.push({ ...f, pick: f.repl[Math.floor(rand() * f.repl.length)] });
  }
  chosen.sort((a, b) => a.s - b.s || a.e - b.e);

  // Build the shown text and a map from clean offsets to shown offsets.
  let text = '';
  let at = 0;
  const shifts: { from: number; delta: number }[] = [];
  let delta = 0;
  const key: KeyItem[] = [];
  chosen.forEach((c, i) => {
    text += ann.text.slice(at, c.s);
    const start = text.length;
    text += c.pick;
    key.push({
      id: `e${i + 1}`,
      kind: 'error',
      span: [start, start + c.pick.length],
      rule: c.rule,
      shown: c.pick,
      accept: [ann.text.slice(c.s, c.e), ...(c.alt ?? [])],
      severity: SEVERITY[c.group],
    });
    at = c.e;
    delta += c.pick.length - (c.e - c.s);
    shifts.push({ from: c.e, delta });
  });
  text += ann.text.slice(at);
  const map = (o: number) => o + (shifts.filter((x) => x.from <= o).at(-1)?.delta ?? 0);
  const touched = (s: number, e: number) => chosen.some((c) => near(c, { s, e }, 1));

  // Optional marks stay in the text, and the key accepts them either way.
  let n = 0;
  for (const p of ann.punct) {
    if (!p.optional || touched(p.s, p.e)) continue;
    key.push({ id: `o${++n}`, kind: 'optional', span: [map(p.s), map(p.e)], rule: p.rule, shown: p.mark, accept: [p.mark, ''], severity: 'minor' });
  }

  // Old spellings kept from the source: today's norm is accepted as well.
  for (const fr of ann.fragile) {
    if (!fr.accept?.length || touched(fr.s, fr.e)) continue;
    const word = ann.text.slice(fr.s, fr.e);
    key.push({ id: `o${++n}`, kind: 'optional', span: [map(fr.s), map(fr.e)], rule: 'orth.variant', shown: word, accept: [word, ...fr.accept], severity: 'minor' });
  }

  // Traps: correct words of the same rule classes that were left alone.
  const traps = ann.candidates.filter((c) => !touched(c.s, c.e) && ruleMatches(c.rule, opts.rules) && c.rule.startsWith('orth.'));
  const wantTraps = Math.min(opts.traps ?? 3, traps.length);
  for (let i = 0; i < wantTraps; i++) {
    const c = traps.splice(Math.floor(rand() * traps.length), 1)[0];
    const word = ann.text.slice(c.s, c.e);
    key.push({ id: `t${i + 1}`, kind: 'trap', span: [map(c.s), map(c.e)], rule: c.rule, shown: word, accept: [word], severity: 'normal' });
  }
  key.sort((a, b) => a.span[0] - b.span[0] || a.id.localeCompare(b.id));
  return { textId: ann.id, seed: opts.seed, text, key };
}

/** Apply the first accepted text of every planted error: gives the clean text back. */
export function restore(v: Variant): string {
  let out = v.text;
  for (const k of [...v.key].filter((x) => x.kind === 'error').sort((a, b) => b.span[0] - a.span[0])) {
    out = out.slice(0, k.span[0]) + k.accept[0] + out.slice(k.span[1]);
  }
  return out;
}

/** A learner's seed for an exercise: stable for the learner and the exercise, different between exercises. */
export function exerciseSeed(learner: string, exercise: string, attempt = 0): number {
  return hash32(`${learner}|${exercise}|${attempt}`);
}
