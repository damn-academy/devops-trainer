// Module 13 of csintro «Стратегии и трудные задачи» (plan, module 13): brute
// force and greedy change, dynamic programming with the knapsack table, the
// travelling salesman problem on the courier map, P, NP and the reduction of
// a colouring to a formula, the courier lab, the final quiz and the module
// exam. Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import type { CsTask } from '../shared';
import { PERMUTATIONS_DOC } from './docs';
import { EXAM_M13, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M13_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-greedy';
import { L2, L2_QUIZ } from './l2-dp';
import { L3, L3_QUIZ } from './l3-tsp';
import { L4, L4_QUIZ } from './l4-p-np';
import { LAB } from './lab';
import { changeWidget } from './models/change';
import { colouringWidget, reductionWidget } from './models/colouring';
import { courierWidget } from './models/courier';
import { knapsackWidget } from './models/knapsack';
import { M13_TASK_LIST } from './tasks';

export const M13_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M13_MODULE: CourseModule = {
  title: bi('Модуль 13. Стратегии и трудные задачи', 'Module 13. Strategies and hard problems'),
  lessons: M13_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m13',
};

export const M13_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M13_EXAMS: Exam[] = [EXAM_M13];

export const M13_TASKS: CsTask[] = M13_TASK_LIST;

export const M13_WIDGETS: WidgetReg[] = [changeWidget, knapsackWidget, courierWidget, colouringWidget, reductionWidget];

export const M13_EXPLAINERS: ExplainerReg[] = [];

export const M13_DOCS: DocPage[] = [PERMUTATIONS_DOC];

export { M13_PLACEMENT };
