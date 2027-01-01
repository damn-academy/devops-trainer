// Module 9 of csintro «Цена алгоритма» (plan, module 9): counting steps with
// the measuring panel, the growth rate and big O with the race of functions,
// the logarithm and binary search on a shelf, benchmarks and their traps,
// the stock reconciliation lab, the final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { BISECT_DOC } from './docs';
import { EXAM_M09, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M09_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ, MEASURE_WHY, STEPS_WHY } from './l1-step-count';
import { L2, L2_QUIZ } from './l2-big-o';
import { L3, L3_QUIZ } from './l3-binary-search';
import { L4, L4_QUIZ } from './l4-benchmark';
import { LAB } from './lab';
import './models/measure';
import { runnersScene } from './models/runners';
import { shelfScene } from './models/shelf';
import { M09_TASK_LIST } from './tasks';

export const M09_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M09_MODULE: CourseModule = {
  title: bi('Модуль 9. Цена алгоритма', 'Module 9. The cost of an algorithm'),
  lessons: M09_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m09',
};

export const M09_QUIZ: QuizItem[] = [...L1_QUIZ, STEPS_WHY, MEASURE_WHY, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M09_EXAMS: Exam[] = [EXAM_M09];

export const M09_TASKS: CsTask[] = M09_TASK_LIST;

export const M09_EXPLAINERS: ExplainerReg[] = [
  scene(runnersScene, ['csintro.growth-rate', 'csintro.constant-factor', 'csintro.exponential-growth']),
  scene(shelfScene, ['csintro.binary-search', 'csintro.logarithm']),
];

export const M09_DOCS: DocPage[] = [BISECT_DOC];

export { M09_PLACEMENT };
