// Module 15 of csintro «Пределы вычислимого» (plan, module 15): decision
// problems, the halting problem with the scene «Спор с предсказателем», the
// diagonal with its table, reduction and Rice's theorem, the busy beaver,
// the lab with the tiny language and the planted analysers (layer.ts), the
// final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M15, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M15_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-decision-problems';
import { L2, L2_QUIZ } from './l2-halting-problem';
import { L3, L3_QUIZ } from './l3-diagonal';
import { L4, L4_QUIZ } from './l4-reductions';
import { L5, L5_QUIZ } from './l5-busy-beaver';
import { LAB } from './lab';
import { diagonalScene } from './models/diagonal';
import { oracleScene } from './models/oracle';
import { waiterScene } from './models/waiter';
import { M15_TASK_LIST } from './tasks';

export const M15_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB, FINAL];

export const M15_MODULE: CourseModule = {
  title: bi('Модуль 15. Пределы вычислимого', 'Module 15. The limits of the computable'),
  lessons: M15_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m15',
};

export const M15_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M15_EXAMS: Exam[] = [EXAM_M15];

export const M15_TASKS: CsTask[] = M15_TASK_LIST;

export const M15_EXPLAINERS: ExplainerReg[] = [
  scene(oracleScene, ['csintro.halting-problem', 'csintro.self-reference']),
  scene(diagonalScene, ['csintro.diagonal-argument']),
  scene(waiterScene, ['csintro.decision-problem', 'csintro.decidable']),
];

export { M15_PLACEMENT };
