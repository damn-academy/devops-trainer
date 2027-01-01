// The level checks of the course (plan §3): «Средний» confirms part 1 and
// opens the course at module 3 or 5, «Опытный» confirms parts 1–2 and opens
// it at module 10 or 12. Each level has two variants (a retake after 72 hours
// takes the other one), 7–8 tasks, at least half of them virtual folding
// tasks and two key folding tasks; 80% and every key task pass the check, and
// the concepts of failed tasks open their lessons (engine/quiz/placement.ts).
//
// The tasks are kept in the course's own form: the platform's PlacementTask
// has no widget kind yet (request R-P14-3), so `toPlacement` maps the quiz
// tasks now and the fold tasks once the kind exists.

import type { PlacementTask, QuizItem } from '../../../core/types';
import { PART1 } from './part1';
import { PART2 } from './part2';
import { isFoldTask, type FoldTask, type OrigamiExamDef, type OrigamiPlacementTask } from './types';

function quizOf(exam: OrigamiExamDef, id: string): QuizItem {
  const t = exam.tasks.find((x) => x.id === id);
  if (!t || isFoldTask(t) || t.kind !== 'quiz') throw new Error(`${exam.id}: no quiz task ${id}`);
  return t.item;
}

function foldOf(exam: OrigamiExamDef, id: string): FoldTask {
  const t = exam.tasks.find((x) => x.id === id);
  if (!t || !isFoldTask(t)) throw new Error(`${exam.id}: no fold task ${id}`);
  return t;
}

const fold = (exam: OrigamiExamDef, id: string, level: 'intermediate' | 'experienced', variant: number, key: boolean, as: string): OrigamiPlacementTask => {
  const t = foldOf(exam, id);
  return { id: as, level, variant, key, concepts: t.concepts, kind: 'fold', title: t.title, prompt: t.prompt, goal: t.goal, fold: t.fold };
};
const quiz = (exam: OrigamiExamDef, id: string, level: 'intermediate' | 'experienced', variant: number, as: string): OrigamiPlacementTask => {
  const item = quizOf(exam, id);
  return { id: as, level, variant, key: false, concepts: item.concepts ?? [], kind: 'quiz', item };
};

export const ORIGAMI_PLACEMENT_DATA: OrigamiPlacementTask[] = [
  // «Средний»: part 1, variant 1.
  fold(PART1, 'p1-read-penguin', 'intermediate', 1, true, 'pl-i1-read'),
  fold(PART1, 'p1-fold-tree', 'intermediate', 1, true, 'pl-i1-fold'),
  fold(PART1, 'p1-fold-house', 'intermediate', 1, false, 'pl-i1-fold2'),
  fold(PART1, 'p1-read-boat', 'intermediate', 1, false, 'pl-i1-read2'),
  fold(PART1, 'p1-base-kite', 'intermediate', 1, false, 'pl-i1-base'),
  fold(PART1, 'p1-notation', 'intermediate', 1, false, 'pl-i1-notation'),
  quiz(PART1, 'p1-sonobe-octa', 'intermediate', 1, 'pl-i1-units'),
  // «Средний»: part 1, variant 2.
  fold(PART1, 'p1-read-house', 'intermediate', 2, true, 'pl-i2-read'),
  fold(PART1, 'p1-fold-boat', 'intermediate', 2, true, 'pl-i2-fold'),
  fold(PART1, 'p1-fold-tree', 'intermediate', 2, false, 'pl-i2-fold2'),
  fold(PART1, 'p1-read-penguin', 'intermediate', 2, false, 'pl-i2-read2'),
  quiz(PART1, 'p1-base-twins', 'intermediate', 2, 'pl-i2-base'),
  fold(PART1, 'p1-notation', 'intermediate', 2, false, 'pl-i2-notation'),
  quiz(PART1, 'p1-sonobe-icosa', 'intermediate', 2, 'pl-i2-units'),
  // «Опытный»: parts 1–2, variant 1.
  fold(PART2, 'p2-tech-rabbit', 'experienced', 1, true, 'pl-e1-tech'),
  fold(PART2, 'p2-read-tray', 'experienced', 1, true, 'pl-e1-read'),
  fold(PART2, 'p2-tech-sink', 'experienced', 1, false, 'pl-e1-tech2'),
  fold(PART1, 'p1-read-penguin', 'experienced', 1, false, 'pl-e1-read2'),
  quiz(PART2, 'p2-box-30', 'experienced', 1, 'pl-e1-box'),
  quiz(PART2, 'p2-euler-icosa', 'experienced', 1, 'pl-e1-euler'),
  quiz(PART2, 'p2-wet', 'experienced', 1, 'pl-e1-wet'),
  quiz(PART1, 'p1-base-twins', 'experienced', 1, 'pl-e1-base'),
  // «Опытный»: parts 1–2, variant 2.
  fold(PART2, 'p2-tech-reverse', 'experienced', 2, true, 'pl-e2-tech'),
  fold(PART2, 'p2-read-snapper', 'experienced', 2, true, 'pl-e2-read'),
  fold(PART2, 'p2-tech-rabbit', 'experienced', 2, false, 'pl-e2-tech2'),
  fold(PART1, 'p1-read-house', 'experienced', 2, false, 'pl-e2-read2'),
  quiz(PART2, 'p2-box-7', 'experienced', 2, 'pl-e2-box'),
  quiz(PART2, 'p2-euler-octa', 'experienced', 2, 'pl-e2-euler'),
  quiz(PART2, 'p2-flexagon', 'experienced', 2, 'pl-e2-flexagon'),
  fold(PART1, 'p1-base-kite', 'experienced', 2, false, 'pl-e2-base'),
];

/**
 * The platform's placement tasks. Until a widget kind of placement task exists (R-P14-3),
 * only the quiz tasks can be mapped, and a check of quiz tasks alone would not confirm the
 * craft; so the block keeps `placement: []` until then, and this function is what switches it on.
 */
export function toPlacement(tasks: readonly OrigamiPlacementTask[], widgetKind = false): PlacementTask[] {
  if (!widgetKind) return [];
  return tasks.map((t) => {
    const { id, level, key, concepts, variant } = t;
    if (t.kind === 'quiz') return { id, level, key, concepts, variant, kind: 'quiz', item: t.item };
    // The widget kind of R-P14-3, in the shape requested there.
    return { id, level, key, concepts, variant, kind: 'widget', widget: 'origami.exam-board', props: { items: [{ id, title: t.title, prompt: t.prompt, fold: t.fold }] }, prompt: t.prompt } as unknown as PlacementTask;
  });
}
