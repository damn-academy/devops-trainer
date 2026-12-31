// Module 16 of csintro «Лямбда-исчисление» (plan, module 16): functions
// without names, beta reduction in the reducer, Church numerals and
// Booleans, recursion through the fixed-point combinator, the lab on Church
// arithmetic (with the layer csintro.noself, layer.ts), the final quiz and
// the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, Lesson, QuizItem } from '../../../core/types';
import type { CsTask } from '../shared';
import { REDUCE_DOC } from './docs';
import { EXAM_M16, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M16_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-lambda-intro';
import { L2, L2_QUIZ } from './l2-beta-reduction';
import { L3, L3_QUIZ } from './l3-church-encoding';
import { L4, L4_QUIZ } from './l4-fixed-point';
import { LAB } from './lab';
import { M16_TASK_LIST } from './tasks';

export const M16_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M16_MODULE: CourseModule = {
  title: bi('Модуль 16. Лямбда-исчисление', 'Module 16. The lambda calculus'),
  lessons: M16_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m16',
};

export const M16_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M16_EXAMS: Exam[] = [EXAM_M16];

export const M16_TASKS: CsTask[] = M16_TASK_LIST;

export const M16_DOCS: DocPage[] = [REDUCE_DOC];

export { M16_PLACEMENT };
