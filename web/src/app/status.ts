// Small helpers the route map shares with the content pages. Kept apart from
// common.ts and lesson.ts so the home page does not pull in their engines.

import { registry } from '../core/registry';
import { store } from '../core/store';
import { LEVELS, type BlockId, type ConceptId, type Exam, type Lesson, type Level } from '../core/types';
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
  if (creditedByModuleCheck(l.id)) return 'credited';
  return p ? 'open' : 'new';
}

/**
 * A lesson whose module check was passed in exam mode counts as done, as
 * lessons below a passed level check do: a learner who already knows a module
 * proves it once instead of doing every lesson. This holds for every module of
 * a language course and for any module whose check is made of questions only
 * (the first modules of the proofreader profession, which an experienced
 * proofreader tests out of).
 */
export function creditedByModuleCheck(id: string): boolean {
  const lesson = registry.lessons.get(id);
  const block = lesson ? registry.blocks.get(lesson.block) : undefined;
  if (!block) return false;
  const mod = block.modules?.find((m) => m.exam && m.lessons.includes(id));
  if (!mod?.exam) return false;
  const exam = registry.exams.get(mod.exam);
  if (!block.cefr && !(exam && isQuizCheck(exam))) return false;
  return (store.state.exams[mod.exam] ?? []).some((r) => r.mode === 'exam' && r.passed);
}

export function lessonComplete(l: Pick<Lesson, 'id'>): boolean {
  const st = lessonStatus(l);
  return st === 'done' || st === 'credited';
}

export { setDescription, setTitle } from './page-head';

/** The part of the block whose placement check covers a lesson (Block.placementParts), if the block has parts. */
export function placementPartOf(block: BlockId, lesson: string | undefined): string | undefined {
  const parts = registry.blocks.get(block)?.placementParts;
  return lesson ? parts?.find((p) => p.lessons.includes(lesson))?.id : undefined;
}

/**
 * The level checks that speak for a lesson: all checks of the block, or in a
 * block with parts the checks of the lesson's part (and any whole-block check).
 */
function recordsFor(block: BlockId, part: string | undefined): PlacementRecord[] {
  return (store.state.placement[block] ?? []).filter((r) => !r.part || r.part === part);
}

/** The passed level check that credits a block (or one part of it): the highest level passed, the latest attempt at it. */
export function placementCredit(block: BlockId, part?: string): PlacementRecord | undefined {
  let best: PlacementRecord | undefined;
  for (const r of recordsFor(block, part)) {
    if (r.passed && (!best || LEVELS.indexOf(r.claimed) >= LEVELS.indexOf(best.claimed))) best = r;
  }
  return best;
}

/**
 * What the level checks of the block mean for a lesson, whatever level is
 * chosen now (01 §4.1): a passed check credits every lesson of the block
 * except those on its holes; lessons on the holes of any check, passed or
 * not, stay open and are recommended. A failed check credits nothing. In a
 * block with parts only the checks of the lesson's part count.
 */
export function placementDisposition(l: Pick<Lesson, 'block' | 'introduces'> & { id?: string }): 'credited' | 'recommended' | undefined {
  const part = placementPartOf(l.block, l.id);
  const records = recordsFor(l.block, part);
  if (!records.length) return undefined;
  const credit = placementCredit(l.block, part);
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

/**
 * A module check of a course without machines (a language level): only
 * questions, no documentation, no system to check. It gets its own honesty
 * note and result page, without the terminal-exam wording.
 */
export function isQuizCheck(exam: Exam): boolean {
  return !exam.real && !exam.inTab && !exam.allowedDocs.length && exam.tasks.every((x) => x.kind === 'quiz' || x.kind === 'write');
}
