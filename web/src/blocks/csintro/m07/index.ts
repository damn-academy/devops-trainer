// Module 7 «Рекурсия» of csintro (plan: foundations/intro/COURSE-PLAN.ru.md,
// module 7): recursion and the base case, recursion depth, tree recursion
// with memoization and the towers of Hanoi, structural recursion with
// fractals drawn by the turtle, the catalogue lab, the final quiz and the
// exam. Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { M07_DOCS } from './docs';
import { M07_EXAM } from './exam';
import { M07_CORE_LESSONS, M07_FINAL, M07_LAB } from './lessons';
import { calltreeScene } from './models/calltree';
import { depthScene } from './models/depth';
import { hanoiScene } from './models/hanoi';
import { matryoshkaScene } from './models/matryoshka';
import './panel';
import { EXAM_PREDICT_A, EXAM_PREDICT_B, M07_PLACEMENT, M07_QUIZ_ITEMS } from './quiz';
import { M07_TASK_LIST } from './tasks';

export const M07_LESSONS: Lesson[] = [...M07_CORE_LESSONS, M07_LAB, M07_FINAL];

export const M07_MODULE: CourseModule = {
  title: bi('Модуль 7. Рекурсия', 'Module 7. Recursion'),
  lessons: M07_LESSONS.map((l) => l.id),
  exam: M07_EXAM.id,
};

export const M07_QUIZ: QuizItem[] = [...M07_QUIZ_ITEMS, EXAM_PREDICT_A, EXAM_PREDICT_B];
export const M07_EXAMS: Exam[] = [M07_EXAM];
export const M07_TASKS: CsTask[] = M07_TASK_LIST;
export const M07_EXPLAINERS: ExplainerReg[] = [
  scene(matryoshkaScene, ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case']),
  scene(depthScene, ['csintro.recursion-depth']),
  scene(calltreeScene, ['csintro.tree-recursion', 'csintro.memoization']),
  scene(hanoiScene, ['csintro.tree-recursion']),
];

export { M07_DOCS, M07_PLACEMENT };
