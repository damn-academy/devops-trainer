// Saved attempts of the proofreading trainers. A trainer keeps its state in
// this browser after every change (which text, which variant, the learner's
// marks, whether the work was checked), so a reload or a phone that unloads
// the tab does not lose the work. A checked attempt is scored again when the
// trainer mounts: when the course authors have accepted a dispute and grown
// the key, the same marks now score higher, the disputes of the attempt whose
// places are right now are marked accepted, and the trainer says so.
//
// Lesson trainers key the state by lesson and section. In a module check the
// state is not saved: the exam page keeps its own draft, and a check attempt
// must not come back after it was submitted.

import { hash32 } from '../flowlab/rng';
import type { WidgetCtx } from '../../core/types';
import { acceptedBy, listDisputes, markAccepted, type Dispute } from '../refcompare/disputes';

const PREFIX = 'dt.proof.attempt.v1:';

export interface SavedAttempt<M> {
  /** The text the learner worked on. */
  textId: string;
  /** The variant number ("Другой вариант" adds one). */
  attempt: number;
  /** Hash of what the learner saw: marks are restored only onto the same text. */
  hash: number;
  marks: M;
  checked: boolean;
  /** The score shown at the last check. */
  score?: number;
}

/** Where a trainer keeps its attempt; none in a module check. */
export function attemptKey(ctx: Pick<WidgetCtx, 'exam' | 'lessonId' | 'sectionId' | 'seed'>, widget: string): string | null {
  if (ctx.exam || ctx.seed !== undefined || !ctx.lessonId) return null;
  return `${PREFIX}${widget}:${ctx.lessonId}:${ctx.sectionId ?? ''}`;
}

export const textHash = (s: string): number => hash32(s);

export function loadAttempt<M>(key: string | null): SavedAttempt<M> | undefined {
  if (!key) return undefined;
  try {
    const raw = localStorage.getItem(key);
    const x = raw ? JSON.parse(raw) : undefined;
    return x && typeof x.textId === 'string' && typeof x.hash === 'number' ? (x as SavedAttempt<M>) : undefined;
  } catch {
    return undefined;
  }
}

export function saveAttempt<M>(key: string | null, s: SavedAttempt<M>): void {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* Storage is optional: a private window keeps nothing. */
  }
}

/** The saved marks if they were made on this very text, else nothing. */
export function restoredMarks<M>(saved: SavedAttempt<M> | undefined, textId: string, attempt: number, shown: string): M | undefined {
  return saved && saved.textId === textId && saved.attempt === attempt && saved.hash === textHash(shown) ? saved.marks : undefined;
}

export interface Rescore {
  before: number;
  after: number;
  /** Disputes of the attempt that the grown key now accepts. */
  accepted: Dispute[];
}

/**
 * Compare a re-score of a restored attempt with the score the learner saw and
 * find the disputes it settles. Pure apart from reading the dispute log; the
 * caller marks them with `settle`.
 */
export function rescore(before: number | undefined, after: number, exercise: string, seed: number | undefined, failing: ReadonlySet<string>, disputes: readonly Dispute[] = listDisputes()): Rescore | null {
  if (before === undefined) return null;
  const accepted = acceptedBy(disputes, exercise, seed, failing);
  return accepted.length || after !== before ? { before, after, accepted } : null;
}

export function settle(r: Rescore): void {
  markAccepted(r.accepted.map((d) => d.id), r.before, r.after);
}
