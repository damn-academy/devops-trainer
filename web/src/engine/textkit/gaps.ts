// The punctuation placement exercise: the marks of the chosen rules are taken
// out of the text, and every place between words becomes a gap. A gap
// remembers which marks stood there and by which rules, so after the check
// every gap can show its rule.

import { ruleMatches } from './rules';
import { tokenize, type Token } from './tokenize';
import type { AnnotatedText, Gap, GapExercise, GapPiece } from './types';

export interface GapOptions {
  /** Remove only marks of these rule codes (prefixes end with a dot); all marks when absent. */
  rules?: string[];
  /** Keep the marks that end sentences (default true): capital letters give them away anyway. */
  keepEnds?: boolean;
}

/** One way to write a gap's marks: spaces dropped, three dots as one character, the en dash as the dash. */
export function normalizeMarks(s: string): string {
  return s.replace(/\.\.\./g, '…').replace(/[\s ]/gu, '').replace(/–/g, '—');
}

export function buildGapExercise(ann: AnnotatedText, opts: GapOptions = {}): GapExercise {
  const keepEnds = opts.keepEnds ?? true;
  const byStart = new Map(ann.punct.map((p) => [p.s, p]));
  const removed = (tok: Token) => {
    const p = byStart.get(tok.start);
    if (!p) return false;
    if (keepEnds && p.rule === 'punct.end') return false;
    return ruleMatches(p.rule, opts.rules);
  };
  const tokens = tokenize(ann.text);
  const pieces: GapPiece[] = [];
  const gaps: Gap[] = [];
  let slotMarks: { mark: string; rule: string; optional: boolean; alt: string[]; pair?: string }[] = [];
  let slotHasSpace = false;
  let text = '';

  const flushText = () => {
    if (text) pieces.push({ t: 'text', text });
    text = '';
  };
  const closeSlot = (force: boolean) => {
    if (slotMarks.length || (force && slotHasSpace)) {
      flushText();
      const expected = normalizeMarks(slotMarks.map((m) => m.mark).join(''));
      // Every combination of the marks' accepted forms: the mark itself, its
      // alternatives and, for an optional mark, nothing.
      let combos = [''];
      for (const m of slotMarks) {
        const forms = [m.mark, ...m.alt, ...(m.optional ? [''] : [])];
        combos = combos.flatMap((c) => forms.map((f) => c + f));
      }
      const accept = [...new Set([expected, ...combos.map(normalizeMarks)])];
      const id = `g${gaps.length + 1}`;
      const paired = slotMarks.find((m) => m.pair);
      gaps.push({
        id, expected, accept, rules: slotMarks.map((m) => m.rule),
        optional: slotMarks.length > 0 && slotMarks.every((m) => m.optional),
        ...(paired && slotMarks.length === 1 ? { pair: paired.pair, variants: [paired.mark, ...paired.alt].map(normalizeMarks) } : {}),
      });
      pieces.push({ t: 'gap', id });
      if (slotHasSpace) text += ' ';
    } else if (slotHasSpace) text += ' ';
    slotMarks = [];
    slotHasSpace = false;
  };

  for (const tok of tokens) {
    if (tok.kind === 'word') {
      closeSlot(true);
      text += tok.text;
    } else if (tok.kind === 'space') {
      if (tok.text.includes('\n')) {
        closeSlot(false);
        flushText();
        pieces.push({ t: 'para' });
      } else slotHasSpace = true;
    } else if (removed(tok)) {
      const p = byStart.get(tok.start)!;
      slotMarks.push({ mark: p.mark, rule: p.rule, optional: !!p.optional, alt: p.alt ?? [], pair: p.pair });
    } else {
      // A kept mark splits the slot: the marks before it and after it are different gaps.
      closeSlot(false);
      text += tok.text;
    }
  }
  closeSlot(false);
  flushText();
  return { textId: ann.id, pieces, gaps };
}
