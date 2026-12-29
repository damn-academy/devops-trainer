// The lexical SRS: spaced review of words, not of concepts. A lexical item
// (a word or a phrase in one sense) is reviewed in three directions:
// recognition (see the word, pick its meaning), production (read the
// meaning and the gapped example, type the word) and listening (hear the
// word, type it). Each direction is its own FSRS card, scheduled by the same
// ts-fsrs scheduler, retention and rating rules as the concept review
// (engine/quiz/fsrs.ts). As there, nothing is stored apart from the event
// log: `x.lex.add` puts an item into the learner's dictionary and
// `x.lex.grade` moves one card; the cards are a replay of the log.

import { createEmptyCard, type Card, type Grade } from 'ts-fsrs';
import type { StoreEvent } from '../../core/types';
import { ratingFor, Rating, scheduler, State, type ReviewOutcome } from '../quiz/fsrs';

export const LEX_ADD = 'x.lex.add';
export const LEX_GRADE = 'x.lex.grade';

export type Direction = 'recognition' | 'production' | 'listening';
export const DIRECTIONS: readonly Direction[] = ['recognition', 'production', 'listening'];

/** A lexical item as a course authors it. */
export interface LexItem {
  /** `<lemma>#<sense>`, stable: progress is keyed by it. */
  id: string;
  /** The headword as shown: "look forward to". */
  word: string;
  /** Part of speech and pattern: "verb", "phrasal verb + -ing". */
  pos: string;
  /** A learner's-dictionary definition in graded English. */
  meaning: string;
  /** An example with the word in it; the production card gaps it. */
  example: string;
  /** Forms accepted when the learner types the word (booked for book). */
  forms?: string[];
  /** A clip of the course's audio manifest: the word, then the example. */
  audio?: string;
  ipa?: string;
  /** A short Russian translation, shown in the Russian interface only after the answer and in the dictionary. */
  ru?: string;
}

export interface LexAddEvent { kind: typeof LEX_ADD; item: string; source: string }
export interface LexGradeEvent { kind: typeof LEX_GRADE; item: string; dir: Direction; rating: Grade; correct: boolean; ms: number }

export interface LexCard {
  item: string;
  dir: Direction;
  card: Card;
  reviews: number;
  lapses: number;
}

const DAY = 24 * 3600 * 1000;
/** A direction becomes due only after the one before it was answered right once: recognise first, then produce, then hear. */
const UNLOCK: Record<Direction, Direction | null> = { recognition: null, production: 'recognition', listening: 'production' };

export const cardKey = (item: string, dir: Direction) => `${item}:${dir}`;

/** Replay the log into lexical cards. */
export function buildLexCards(events: readonly StoreEvent[], f = scheduler()): Map<string, LexCard> {
  const cards = new Map<string, LexCard>();
  const rightOnce = new Set<string>();
  for (const e of events) {
    const at = new Date(e.t);
    if (e.kind === LEX_ADD) {
      const item = (e as unknown as LexAddEvent).item;
      for (const dir of DIRECTIONS) {
        const k = cardKey(item, dir);
        if (!cards.has(k)) cards.set(k, { item, dir, card: createEmptyCard(at), reviews: 0, lapses: 0 });
      }
    } else if (e.kind === LEX_GRADE) {
      const g = e as unknown as LexGradeEvent;
      const k = cardKey(g.item, g.dir);
      const c = cards.get(k) ?? { item: g.item, dir: g.dir, card: createEmptyCard(at), reviews: 0, lapses: 0 };
      c.card = f.next(c.card, at, g.rating).card;
      c.reviews++;
      if (!g.correct) c.lapses++;
      else rightOnce.add(k);
      cards.set(k, c);
    }
  }
  // A locked direction waits: its due date is pushed far away until the previous direction was right once.
  for (const c of cards.values()) {
    const prev = UNLOCK[c.dir];
    if (prev && !rightOnce.has(cardKey(c.item, prev)) && c.reviews === 0) c.card = { ...c.card, due: new Date(8.64e15) };
  }
  return cards;
}

/** The directions of each item answered today (local day of `now`): a reload must not open another direction of the same word the same day. */
export function gradedToday(events: readonly StoreEvent[], now: Date): Map<string, Set<Direction>> {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const out = new Map<string, Set<Direction>>();
  for (const e of events) {
    if (e.kind !== LEX_GRADE || Date.parse(e.t) < start) continue;
    const g = e as unknown as LexGradeEvent;
    (out.get(g.item) ?? out.set(g.item, new Set()).get(g.item)!).add(g.dir);
  }
  return out;
}

/**
 * Cards due now, new ones after the reviews that are overdue, at most `max`; one direction of an item per session.
 * With `today` (gradedToday) a word answered today comes back only in the direction it was answered in (a card
 * missed today is due again): the session is the day, not the page, so a reload does not quiz the same words again
 * from the other side (review rounds of modules 6 and 7, 24.12.2026).
 */
export function dueLexCards(cards: Map<string, LexCard>, now: Date, max = 20, today?: Map<string, Set<Direction>>): LexCard[] {
  const due = [...cards.values()].filter((c) => c.card.due.getTime() <= now.getTime() && (!today?.has(c.item) || today.get(c.item)!.has(c.dir)));
  due.sort((a, b) => Number(a.card.state === State.New) - Number(b.card.state === State.New) || a.card.due.getTime() - b.card.due.getTime() || a.item.localeCompare(b.item) || DIRECTIONS.indexOf(a.dir) - DIRECTIONS.indexOf(b.dir));
  const seen = new Set<string>();
  const out: LexCard[] = [];
  for (const c of due) {
    if (seen.has(c.item)) continue;
    seen.add(c.item);
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * The cards of one set of words (a lesson's word block) due now, at most `max`. The words are chosen before
 * the limit: when the limit came first, ten cards due from earlier modules filled it, the lesson's own new
 * words were cut away, and the block reported nothing to review (review round of module 10, 29.12.2026).
 */
export function dueLexCardsOf(cards: Map<string, LexCard>, items: ReadonlySet<string>, now: Date, max = 20, today?: Map<string, Set<Direction>>): LexCard[] {
  return dueLexCards(new Map([...cards].filter(([, c]) => items.has(c.item))), now, max, today);
}

/**
 * Two words that name each other in their ids ("interrupt#cut-in" and "cut-in#interrupt") mean the same:
 * the meaning of one is never a wrong option on the card of the other (persona Kamila, round of module 10).
 */
export function synonyms(a: string, b: string): boolean {
  const [ha, ta] = a.split('#'), [hb, tb] = b.split('#');
  return (ta !== undefined && ta === hb) || (tb !== undefined && tb === ha);
}

/** Seconds a card of each direction normally takes (the time norm of ratingFor). */
export const LEX_SECONDS: Record<Direction, number> = { recognition: 12, production: 25, listening: 25 };

/**
 * The rating of a lexical answer. A typo in a typed answer is right but Hard
 * (the word is known, its spelling is not yet), so it comes back sooner.
 */
export function lexRating(dir: Direction, result: 'ok' | 'typo' | 'wrong', ms: number): Grade {
  if (result === 'wrong') return Rating.Again;
  const o: ReviewOutcome = { correct: true, confidence: 2, ms, normMs: LEX_SECONDS[dir] * 1000, hinted: result === 'typo' };
  return ratingFor(o);
}

/** Days until the card is due again, for the line under an answered card. */
export function daysUntil(card: Card, now: Date): number {
  return Math.max(0, Math.round((card.due.getTime() - now.getTime()) / DAY));
}

/** The example with the word replaced by a gap, matching any accepted form. */
/** The form of the word that the example sentence uses (came up with), the answer of its gap; null when the example has none. */
export function gapForm(item: LexItem): string | null {
  const forms = [...(item.forms ?? []), item.word].sort((a, b) => b.length - a.length);
  for (const f of forms) {
    const m = new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').exec(item.example);
    if (m) return m[0];
  }
  return null;
}

export function gapExample(item: LexItem): string {
  const forms = [...(item.forms ?? []), item.word].sort((a, b) => b.length - a.length);
  for (const f of forms) {
    const re = new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(item.example)) return item.example.replace(re, '_____');
  }
  return item.example;
}
