// engine/textkit: the tokenizer, the sample annotations, the seeded injector
// (determinism and key correctness), the punctuation gaps and the typography
// reference.

import { describe, expect, it } from 'vitest';
import { buildGapExercise, normalizeMarks } from '../src/engine/textkit/gaps';
import { exerciseSeed, faultPool, inject, restore } from '../src/engine/textkit/inject';
import { ruleByCode, ruleMatches } from '../src/engine/textkit/rules';
import { SAMPLE_TEXTS, TOPIC_TEXTS, textById } from '../src/engine/textkit/samples';
import { tokenize } from '../src/engine/textkit/tokenize';
import { buildTypoExercise, degrade, houseDashes, typografReference } from '../src/engine/textkit/typography';
import type { AnnotatedText } from '../src/engine/textkit/types';
import { normalize } from '../src/engine/refcompare/normalize';
import { precacheable } from '../src/engine/pwa/vite-plugin';

const SEEDS = Array.from({ length: 150 }, (_, i) => exerciseSeed('learner', 'test', i));

describe('tokenizer', () => {
  it('keeps every character and stable offsets', () => {
    for (const a of SAMPLE_TEXTS) {
      const toks = tokenize(a.text);
      expect(toks.map((t) => t.text).join('')).toBe(a.text);
      for (const t of toks) expect(a.text.slice(t.start, t.end)).toBe(t.text);
    }
  });
  it('keeps hyphenated words and apostrophes inside one word, three dots as one mark', () => {
    const words = tokenize('по-своему флёр-д’оранжем, а потом... всё').filter((t) => t.kind !== 'space').map((t) => t.text);
    expect(words).toEqual(['по-своему', 'флёр-д’оранжем', ',', 'а', 'потом', '...', 'всё']);
    expect(tokenize('a — b').map((t) => t.kind)).toEqual(['word', 'space', 'punct', 'space', 'word']);
  });
});

describe('sample annotations', () => {
  it('are marked as samples, public domain, NFC, and every offset points at its text', () => {
    expect(SAMPLE_TEXTS.map((t) => t.id).sort()).toEqual(['chekhov-fat-thin-1', 'chekhov-lady-1', 'tolstoy-anna-1']);
    for (const a of SAMPLE_TEXTS) {
      expect(a.format).toBe('textkit/1');
      expect(a.sample).toBe(true);
      expect(a.source.license).toBe('public-domain');
      expect(a.text).toBe(a.text.normalize('NFC'));
      const wordToks = tokenize(a.text).filter((t) => t.kind === 'word');
      expect(a.words.map((w) => a.text.slice(w.s, w.e))).toEqual(wordToks.map((t) => t.text));
      for (const p of a.punct) {
        expect(ruleByCode(p.rule), p.rule).toBeDefined();
        expect(normalizeMarks(a.text.slice(p.s, p.e))).toBe(normalizeMarks(p.mark));
      }
      for (const c of a.candidates) {
        expect(ruleByCode(c.rule), c.rule).toBeDefined();
        expect(c.wrong.length).toBeGreaterThan(0);
        expect(c.wrong).not.toContain(a.text.slice(c.s, c.e));
      }
      for (const i of a.inserts) expect(/[\p{L}]/u.test(a.text[i.at - 1]) && a.text[i.at] === ' ').toBe(true);
    }
  });
  it('give every mark of the text a rule, so punctuation needs no guessing', () => {
    for (const a of SAMPLE_TEXTS) {
      const marks = tokenize(a.text).filter((t) => t.kind === 'punct');
      expect(a.punct.map((p) => p.s)).toEqual(marks.map((m) => m.start));
    }
  });
});

describe('injector', () => {
  const anna = textById('tolstoy-anna-1')!;

  it('gives the same variant for the same seed and different variants for different seeds', () => {
    for (const a of SAMPLE_TEXTS) {
      expect(inject(a, { seed: 42 })).toEqual(inject(a, { seed: 42 }));
      const texts = new Set(SEEDS.slice(0, 20).map((seed) => inject(a, { seed }).text));
      expect(texts.size).toBeGreaterThan(15);
    }
  });

  it('derives the seed from the learner and the exercise', () => {
    expect(exerciseSeed('a', 'x')).toBe(exerciseSeed('a', 'x'));
    expect(exerciseSeed('a', 'x')).not.toBe(exerciseSeed('b', 'x'));
    expect(exerciseSeed('a', 'x', 0)).not.toBe(exerciseSeed('a', 'x', 1));
  });

  it('builds a key that restores the clean text exactly, for every seed', () => {
    for (const a of SAMPLE_TEXTS) {
      for (const seed of SEEDS) {
        const v = inject(a, { seed });
        expect(restore(v)).toBe(a.text);
        for (const k of v.key) expect(v.text.slice(k.span[0], k.span[1])).toBe(k.shown);
        const errors = v.key.filter((k) => k.kind === 'error');
        expect(errors.length).toBeGreaterThan(0);
        for (const e of errors) expect(e.accept[0]).not.toBe(e.shown);
        // Planted errors never overlap or touch each other.
        const sorted = [...errors].sort((x, y) => x.span[0] - y.span[0]);
        for (let i = 1; i < sorted.length; i++) expect(sorted[i].span[0]).toBeGreaterThan(sorted[i - 1].span[1]);
      }
    }
  });

  it('plants the requested number and only the requested rules and groups', () => {
    const v = inject(anna, { seed: 7, count: 5 });
    expect(v.key.filter((k) => k.kind === 'error')).toHaveLength(5);
    for (const seed of SEEDS.slice(0, 30)) {
      const p = inject(anna, { seed, rules: ['punct.'], count: 4 });
      for (const k of p.key.filter((x) => x.kind === 'error')) expect(ruleMatches(k.rule, ['punct.'])).toBe(true);
      const g = inject(anna, { seed, mix: { gram: 1 }, count: 3 });
      for (const k of g.key.filter((x) => x.kind === 'error')) expect(k.rule.startsWith('gram.')).toBe(true);
    }
  });

  it('never touches fragile spans and marks traps on correct words', () => {
    const lady = textById('chekhov-lady-1')!;
    const fragile = lady.fragile[0];
    expect(lady.text.slice(fragile.s, fragile.e)).toBe('не лишнее');
    for (const seed of SEEDS) {
      const v = inject(lady, { seed });
      expect(v.text).toContain('не лишнее');
      for (const t of v.key.filter((k) => k.kind === 'trap')) expect(t.accept).toEqual([t.shown]);
    }
    const withFragile: AnnotatedText = { ...lady, candidates: [...lady.candidates, { s: fragile.s, e: fragile.e, rule: 'orth.ne-adj', wrong: ['нелишнее'] }] };
    expect(faultPool(withFragile).some((f) => f.s === fragile.s)).toBe(true);
    for (const seed of SEEDS) expect(inject(withFragile, { seed }).text).toContain('не лишнее');
  });

  it('removes a dash together with its space and keeps one space in the text', () => {
    const fat = textById('chekhov-fat-thin-1')!;
    const seed = SEEDS.find((s) => inject(fat, { seed: s, mix: { 'punct-remove': 1 }, rules: ['punct.apposition-dash'], count: 1 }).key.some((k) => k.kind === 'error'))!;
    const v = inject(fat, { seed, mix: { 'punct-remove': 1 }, rules: ['punct.apposition-dash'], count: 1 });
    const e = v.key.find((k) => k.kind === 'error')!;
    expect(e.shown).toBe('');
    expect(e.accept[0]).toBe(' —');
    expect(v.text).toMatch(/подбородком его жена|глазом его сын/);
  });
});

describe('punctuation gaps', () => {
  /** Put the expected marks back into the gaps: the text must read as the clean one. */
  const refill = (a: AnnotatedText, opts = {}) => {
    const ex = buildGapExercise(a, opts);
    return ex.pieces.map((p) => (p.t === 'para' ? '\n\n' : p.t === 'text' ? p.text : ex.gaps.find((g) => g.id === p.id)!.expected)).join('');
  };
  it('remove all marks but sentence ends, and the expected marks rebuild the text', () => {
    for (const a of SAMPLE_TEXTS) {
      const ex = buildGapExercise(a);
      const shown = ex.pieces.map((p) => (p.t === 'text' ? p.text : '')).join('');
      expect(shown).not.toMatch(/[,;:«»—]/);
      const strip = (s: string) => normalize(s).replace(/\s/g, '');
      expect(strip(refill(a))).toBe(strip(a.text));
      for (const g of ex.gaps.filter((x) => x.expected)) for (const r of g.rules) expect(ruleByCode(r)).toBeDefined();
    }
  });
  it('remove only the chosen rules and keep the other marks in place', () => {
    const anna = textById('tolstoy-anna-1')!;
    const ex = buildGapExercise(anna, { rules: ['punct.homogeneous'] });
    const filled = ex.gaps.filter((g) => g.expected);
    expect(filled).toHaveLength(anna.punct.filter((p) => p.rule === 'punct.homogeneous').length);
    expect(filled.every((g) => g.rules.every((r) => r === 'punct.homogeneous'))).toBe(true);
    expect(ex.pieces.map((p) => (p.t === 'text' ? p.text : '')).join('')).toContain(';');
  });
  it('keeps a mark before a removed one apart: «Порфирий!» then the gap with the dash', () => {
    const fat = textById('chekhov-fat-thin-1')!;
    const ex = buildGapExercise(fat);
    const i = ex.pieces.findIndex((p) => p.t === 'text' && p.text.endsWith('Порфирий!'));
    const next = ex.pieces[i + 1];
    expect(next.t).toBe('gap');
    expect(ex.gaps.find((g) => next.t === 'gap' && g.id === next.id)!.expected).toBe('—');
  });
});

describe('typography reference', () => {
  it('turns the typewriter version of every sample back into the clean text, slot by slot', async () => {
    for (const a of SAMPLE_TEXTS) {
      const raw = degrade(a.text);
      expect(raw).not.toMatch(/[«»—…’ ]/u);
      const ex = buildTypoExercise(raw, await typografReference(raw));
      expect(ex.disagreements).toEqual([]);
      const rebuilt = ex.pieces.map((p) => (p.t === 'para' ? '\n\n' : p.t === 'text' ? p.text : ex.expected[p.id])).join('');
      expect(rebuilt).toBe(a.text);
    }
  });
  it('reports a place where typograf changes more than slot characters', () => {
    const ex = buildTypoExercise('т.е. "да"', 'т. е. «да»');
    expect(ex.disagreements.length).toBeGreaterThan(0);
  });
});

describe('service worker', () => {
  it('does not precache the morphology dictionaries', () => {
    expect(precacheable('assets/words-AbC12.dawg')).toBe(false);
    expect(precacheable('assets/paradigms-x1.array')).toBe(false);
    expect(precacheable('assets/gramtab-opencorpora-int-Zz9.json')).toBe(false);
    expect(precacheable('assets/az.min-Q1.js')).toBe(false);
    expect(precacheable('assets/page-Q1.js')).toBe(true);
  });
});

describe('the course’s own sentence sets and the review fixes', () => {
  it('are the course’s own texts, NFC, with a rule for every mark', () => {
    const ids = TOPIC_TEXTS.map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining([
      'own-dash-colon-1', 'own-homogeneous-1', 'own-intro-1', 'own-lists-1', 'own-lists-2', 'own-optional-1',
      'own-orth-capital-1', 'own-orth-hyphen-1', 'own-orth-names-1', 'own-orth-ne-ni-1', 'own-orth-nn-1', 'own-orth-practice-1', 'own-orth-practice-2', 'own-orth-roots-1', 'own-orth-suffixes-1',
      'own-typo-dashes-1', 'own-typo-nbsp-1', 'own-typo-practice-1', 'own-typo-quotes-1',
      // Texts of working genres: product cards, newsletters, interface messages, user guides.
      'own-orth-roots-2', 'own-orth-suffixes-2', 'own-orth-nn-2', 'own-orth-ne-ni-2', 'own-orth-hyphen-2', 'own-orth-capital-2', 'own-orth-names-2',
      'own-homogeneous-2', 'own-detached-1', 'own-intro-2', 'own-complex-1', 'own-speech-1', 'own-dash-colon-2',
      'own-typo-quotes-2', 'own-typo-dashes-2', 'own-typo-nbsp-2',
    ]));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^own-/);
    for (const a of TOPIC_TEXTS) {
      expect(a.source.license).toBe('own');
      expect(a.sample).toBeUndefined();
      expect(a.text).toBe(a.text.normalize('NFC'));
      const marks = tokenize(a.text).filter((t) => t.kind === 'punct');
      expect(a.punct.map((p) => p.s)).toEqual(marks.map((m) => m.start));
      for (const p of a.punct) expect(ruleByCode(p.rule), p.rule).toBeDefined();
    }
  });
  it('keeps the words that are never introductory free of commas in the intro set', () => {
    const a = textById('own-intro-1')!;
    for (const w of ['Вдруг', 'даже', 'тоже', 'буквально']) {
      const i = a.text.indexOf(w);
      expect(i, w).toBeGreaterThanOrEqual(0);
      expect(a.punct.some((p) => Math.abs(p.s - i) <= 1 || p.s === i + w.length), w).toBe(false);
    }
  });
  it('never removes an optional mark as an error', () => {
    const anna = textById('tolstoy-anna-1')!;
    const opt = anna.punct.filter((p) => p.optional);
    expect(opt.map((p) => anna.text.slice(p.s - 10, p.s))).toEqual(expect.arrayContaining(['всему дому', 'а со двора']));
    const removals = faultPool(anna).filter((f) => f.group === 'punct-remove');
    for (const p of opt) expect(removals.some((f) => f.s <= p.s && p.e <= f.e)).toBe(false);
  });
  it('accepts the norm’s alternatives where a removed mark has them', () => {
    const anna = textById('tolstoy-anna-1')!;
    for (const seed of SEEDS) {
      const v = inject(anna, { seed, mix: { 'punct-remove': 1 }, rules: ['punct.asyndetic-comma'], count: 2 });
      const first = v.key.find((k) => k.kind === 'error' && k.accept.includes('—'));
      if (first) {
        expect(first.accept).toEqual([',', '—', ';']);
        return;
      }
    }
    throw new Error('no variant removed the contrast comma');
  });
  it('plants an ordinary space for a non-breaking one only where invisible characters can be shown', () => {
    const a = textById('chekhov-fat-thin-1')!;
    for (const seed of SEEDS.slice(0, 50)) {
      expect(inject(a, { seed, mix: { typo: 1 }, count: 6 }).key.some((k) => k.rule === 'typo.nbsp')).toBe(false);
    }
    expect(SEEDS.slice(0, 50).some((seed) => inject(a, { seed, mix: { typo: 1 }, count: 6, invisible: true }).key.some((k) => k.rule === 'typo.nbsp'))).toBe(true);
  });
  it('puts the non-breaking space before a dash inside a line, never after it', () => {
    expect(houseDashes('Порфирий! —\u00A0воскликнул толстый')).toBe('Порфирий!\u00A0— воскликнул толстый');
    expect(houseDashes('—\u00A0Порфирий!')).toBe('—\u00A0Порфирий!');
    const a = textById('chekhov-fat-thin-1')!;
    expect(a.text).toContain('Порфирий!\u00A0— воскликнул');
    expect(a.text).not.toMatch(/ —\u00A0/);
  });
});
