// Module 10 of csintro «Сортировка» (plan, module 10): simple sorts with the
// hand sort and the first race, merge sort with the merge tree, quicksort
// with the pivot model, the limits of sorting with the decision tree, the
// sorting centre lab, the final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { LIST_SORT_DOC } from './docs';
import { EXAM_M10, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M10_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-simple-sorts';
import { L2, L2_QUIZ } from './l2-merge-sort';
import { L3, L3_QUIZ } from './l3-quicksort';
import { L4, L4_QUIZ } from './l4-sort-limits';
import { LAB, LAB_QUIZ } from './lab';
import { decisionScene } from './models/decision';
import { handsortWidget } from './models/handsort';
import { mergeScene } from './models/mergetree';
import { pivotScene } from './models/pivot';
import { raceWidget } from './models/race';
import { M10_TASK_LIST } from './tasks';

export const M10_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Сортировка', 'Module 10. Sorting'),
  lessons: M10_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m10',
};

export const M10_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...LAB_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M10_EXAMS: Exam[] = [EXAM_M10];

export const M10_TASKS: CsTask[] = M10_TASK_LIST;

export const M10_WIDGETS: WidgetReg[] = [raceWidget, handsortWidget];

export const M10_EXPLAINERS: ExplainerReg[] = [
  scene(mergeScene, ['csintro.merge-sort', 'csintro.divide-and-conquer']),
  scene(pivotScene, ['csintro.quicksort', 'csintro.pivot']),
  scene(decisionScene, ['csintro.comparison-lower-bound']),
];

export const M10_DOCS: DocPage[] = [LIST_SORT_DOC];

export { M10_PLACEMENT };
