// Small helpers the route map shares with the content pages. Kept apart from
// common.ts and lesson.ts so the home page does not pull in their engines.

import { t, UI } from '../core/i18n';
import { registry } from '../core/registry';
import { store } from '../core/store';
import { LEVELS, type BlockId, type ConceptId, type Lesson, type Level } from '../core/types';
import type { PlacementRecord } from '../core/progress';

export function chosenLevel(block: BlockId): Level | undefined {
  return store.state.levels[block];
}

export type LessonStatus = 'done' | 'credited' | 'open' | 'new';

/**
 * Progress belongs to the lesson, not to the level: the level only changes
 * how a lesson is shown. 'done' is finished by hand, 'credited' is covered by
 * a passed level check; both count as completed everywhere.
 */
export function lessonStatus(l: Pick<Lesson, 'id'>): LessonStatus {
  const p = store.state.lessons[l.id];
  if (p?.status === 'done') return 'done';
  const lesson = registry.lessons.get(l.id);
  if (lesson && placementDisposition(lesson) === 'credited') return 'credited';
  return p ? 'open' : 'new';
}

export function lessonComplete(l: Pick<Lesson, 'id'>): boolean {
  const st = lessonStatus(l);
  return st === 'done' || st === 'credited';
}

export function setTitle(...parts: string[]): void {
  document.title = [...parts.filter(Boolean), t(UI.course)].join(' · ');
}

/** Keep <meta name="description"> in sync with the open page for crawlers that render JS. */
export function setDescription(text: string): void {
  let el = document.querySelector<HTMLMetaElement>('head meta[name="description"]');
  if (!el) {
    el = document.createElement('meta');
    el.name = 'description';
    document.head.append(el);
  }
  el.content = text;
}

/** The passed level check that credits a block: the highest level passed, the latest attempt at it. */
export function placementCredit(block: BlockId): PlacementRecord | undefined {
  let best: PlacementRecord | undefined;
  for (const r of store.state.placement[block] ?? []) {
    if (r.passed && (!best || LEVELS.indexOf(r.claimed) >= LEVELS.indexOf(best.claimed))) best = r;
  }
  return best;
}

/**
 * What the level checks of the block mean for a lesson, whatever level is
 * chosen now (01 §4.1): a passed check credits every lesson of the block
 * except those on its holes; lessons on the holes of any check, passed or
 * not, stay open and are recommended. A failed check credits nothing.
 */
export function placementDisposition(l: Pick<Lesson, 'block' | 'introduces'>): 'credited' | 'recommended' | undefined {
  const records = store.state.placement[l.block];
  if (!records?.length) return undefined;
  const credit = placementCredit(l.block);
  const holes = new Set<ConceptId>(records.flatMap(r => r.gaps));
  const onHole = l.introduces.some(c => holes.has(c));
  if (credit && !l.introduces.some(c => credit.gaps.includes(c))) return 'credited';
  return onHole ? 'recommended' : undefined;
}

/** Estimated hours left, weighted by authored lesson durations. */
export function remainingShare(block: BlockId): number {
  const lessons = [...registry.lessons.values()].filter(l => l.block === block);
  const total = lessons.reduce((sum, l) => sum + (l.minutes ?? 1), 0);
  return total ? lessons.filter(l => !lessonComplete(l)).reduce((sum, l) => sum + (l.minutes ?? 1), 0) / total : 1;
}
