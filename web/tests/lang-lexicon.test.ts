import { describe, expect, it } from 'vitest';
import type { StoreEvent } from '../src/core/types';
import { buildLexCards, cardKey, dueLexCards, gapExample, LEX_ADD, LEX_GRADE, lexRating } from '../src/engine/lang/lexicon';
import { Rating, State } from '../src/engine/quiz/fsrs';
import { WORDS } from '../src/blocks/en-b1/data';

const at = (iso: string) => iso;
let n = 0;
const ev = (t: string, e: Record<string, unknown>): StoreEvent => ({ id: `e${++n}`, t: at(t), ...e }) as unknown as StoreEvent;

describe('lexical SRS', () => {
  const add = ev('2026-12-01T10:00:00Z', { kind: LEX_ADD, item: 'book#arrange', source: 'en-b1.porto' });

  it('creates three directions per item and opens only recognition first', () => {
    const cards = buildLexCards([add]);
    expect([...cards.keys()].sort()).toEqual(['book#arrange:listening', 'book#arrange:production', 'book#arrange:recognition']);
    const due = dueLexCards(cards, new Date('2026-12-01T10:01:00Z'));
    expect(due.map((c) => c.dir)).toEqual(['recognition']);
  });

  it('unlocks production after a right recognition and schedules recognition later', () => {
    const cards = buildLexCards([add, ev('2026-12-01T10:02:00Z', { kind: LEX_GRADE, item: 'book#arrange', dir: 'recognition', rating: Rating.Good, correct: true, ms: 4000 })]);
    const rec = cards.get(cardKey('book#arrange', 'recognition'))!;
    expect(rec.reviews).toBe(1);
    expect(rec.card.state).not.toBe(State.New);
    const due = dueLexCards(cards, new Date('2026-12-01T10:03:00Z'));
    expect(due.map((c) => c.dir)).toEqual(['production']);
    // listening stays locked until production is right once
    expect(cards.get(cardKey('book#arrange', 'listening'))!.card.due.getTime()).toBeGreaterThan(Date.parse('2100-01-01'));
  });

  it('brings a wrong answer back sooner than a right one', () => {
    const base = [add, ev('2026-12-01T10:02:00Z', { kind: LEX_GRADE, item: 'book#arrange', dir: 'recognition', rating: Rating.Good, correct: true, ms: 4000 })];
    const wrong = buildLexCards([...base, ev('2026-12-01T10:03:00Z', { kind: LEX_GRADE, item: 'book#arrange', dir: 'production', rating: Rating.Again, correct: false, ms: 9000 })]);
    const right = buildLexCards([...base, ev('2026-12-01T10:03:00Z', { kind: LEX_GRADE, item: 'book#arrange', dir: 'production', rating: Rating.Good, correct: true, ms: 9000 })]);
    const k = cardKey('book#arrange', 'production');
    expect(wrong.get(k)!.card.due.getTime()).toBeLessThan(right.get(k)!.card.due.getTime());
    expect(wrong.get(k)!.lapses).toBe(1);
  });

  it('shows one direction per item and caps the session', () => {
    const events = WORDS.map((w, i) => ev(`2026-12-01T10:${String(i).padStart(2, '0')}:00Z`, { kind: LEX_ADD, item: w.id, source: 'x' }));
    const due = dueLexCards(buildLexCards(events), new Date('2026-12-02T00:00:00Z'), 6);
    expect(due).toHaveLength(6);
    expect(new Set(due.map((c) => c.item)).size).toBe(6);
  });

  it('rates typed answers: a typo is Hard, a wrong answer Again, a quick right answer Good', () => {
    expect(lexRating('production', 'wrong', 1000)).toBe(Rating.Again);
    expect(lexRating('production', 'typo', 1000)).toBe(Rating.Hard);
    expect(lexRating('production', 'ok', 8000)).toBe(Rating.Good);
    expect(lexRating('production', 'ok', 60000)).toBe(Rating.Hard);
  });

  it('gaps the example with any accepted form', () => {
    expect(gapExample(WORDS[0])).toBe('We had _____ a small flat near the river.');
    expect(gapExample(WORDS.find((w) => w.word === 'look forward to')!)).toBe('We were really _____ it.');
  });

  it('gives every module word an example that contains it and a clip', () => {
    expect(WORDS).toHaveLength(10);
    for (const w of WORDS) {
      expect(gapExample(w), w.id).toContain('_____');
      expect(w.audio, w.id).toBeTruthy();
    }
  });
});
