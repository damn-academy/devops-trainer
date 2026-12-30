// The level check of C2 (review round 29.12.2026, r02 МЕТ-12/1), built as the
// C1 check is (c1/placement.ts): a learner who already runs a platform proves
// what they know once instead of doing every lesson. A passed check credits
// every lesson except those that introduce a concept of a failed question
// (app/status.ts, placementDisposition), so the check takes questions from
// every module: one per module for Intermediate, two per module for
// Experienced. The questions come from the module final tests (ids
// `cozy.q.c2-m<N>f-…`) and get ids of their own, so placement answers are not
// mixed with lesson answers. They are picked by id prefix, not by a fixed
// list, so a renamed final-test item does not break the block.

import type { PlacementTask, QuizItem } from '../../../core/types';

const ASKABLE = new Set(['mcq', 'multi', 'order', 'match']);

/** The first `n` single-screen questions with concepts from the final test of module `m`. */
export function c2FinalItems(quiz: QuizItem[], m: number, n: number): QuizItem[] {
  return quiz.filter((q) => q.id.startsWith(`cozy.q.c2-m${m}f-`) && ASKABLE.has(q.kind) && (q.concepts?.length ?? 0) > 0).slice(0, n);
}

/** Modules whose first question is a key task: the package chain, quotas, access and backups. */
const KEY_MODULES = new Set([1, 3, 4, 6]);

export function c2Placement(byModule: QuizItem[][]): PlacementTask[] {
  const tasks: PlacementTask[] = [];
  byModule.forEach((quiz, i) => {
    const m = i + 1;
    c2FinalItems(quiz, m, 2).forEach((item, k) => {
      const copy = { ...item, id: `cozy.place.c2.${item.id.replace(/^cozy\.q\./, '')}` } as QuizItem;
      const concepts = item.concepts ?? [];
      if (k === 0) tasks.push({ id: `cozy.place.c2.i.m${m}`, level: 'intermediate', key: KEY_MODULES.has(m), concepts, kind: 'quiz', item: copy });
      tasks.push({ id: `cozy.place.c2.e.m${m}.${k + 1}`, level: 'experienced', key: k === 0 && KEY_MODULES.has(m), concepts, kind: 'quiz', item: { ...copy, id: `${copy.id}.e` } as QuizItem });
    });
  });
  return tasks;
}
