// The level check of C1 (review round 23.12.2026, r02b МЕТ-12/1): a learner
// who already runs services on Kubernetes proves what they know once instead
// of doing all 69 lessons. A passed check credits every lesson except those
// that introduce a concept of a failed question (app/status.ts,
// placementDisposition), so the check takes questions from every module: one
// per module for Intermediate, two per module for Experienced. The questions
// come from the module final tests (ids `cozy.q.c1-m<N>f-…`) and get ids of
// their own, so placement answers are not mixed with lesson answers. They are
// picked by id prefix, not by a fixed list, so a renamed final-test item does
// not break the block.

import type { PlacementTask, QuizItem } from '../../../core/types';

const ASKABLE = new Set(['mcq', 'multi', 'order', 'match']);

/** The first `n` single-screen questions with concepts from the final test of module `m`. */
export function finalItems(quiz: QuizItem[], m: number, n: number): QuizItem[] {
  return quiz.filter((q) => q.id.startsWith(`cozy.q.c1-m${m}f-`) && ASKABLE.has(q.kind) && (q.concepts?.length ?? 0) > 0).slice(0, n);
}

/** Modules whose first question is a key task: tenant boundaries, passwords and backups. */
const KEY_MODULES = new Set([1, 3, 7]);

export function c1Placement(byModule: QuizItem[][]): PlacementTask[] {
  const tasks: PlacementTask[] = [];
  byModule.forEach((quiz, i) => {
    const m = i + 1;
    const items = finalItems(quiz, m, 2);
    items.forEach((item, k) => {
      const copy = { ...item, id: `cozy.place.c1.${item.id.replace(/^cozy\.q\./, '')}` } as QuizItem;
      const concepts = item.concepts ?? [];
      if (k === 0) tasks.push({ id: `cozy.place.c1.i.m${m}`, level: 'intermediate', key: KEY_MODULES.has(m), concepts, kind: 'quiz', item: copy });
      tasks.push({ id: `cozy.place.c1.e.m${m}.${k + 1}`, level: 'experienced', key: k === 0 && KEY_MODULES.has(m), concepts, kind: 'quiz', item: { ...copy, id: `${copy.id}.e` } as QuizItem });
    });
  });
  return tasks;
}
