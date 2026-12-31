// Module 23 of csintro «Линия идей: история вычислений целиком» (plan,
// module 23): the map of ideas on one line of time with the question of
// the first computer and the myths of the course, the current directions
// as continuations of the ideas of the course, the final quiz and the
// module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene } from '../shared';
import { WASM3_DOC } from './docs';
import { EXAM_M23, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M23_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-idea-map';
import { L2, L2_QUIZ } from './l2-now-and-next';
import { ideaMapScene } from './models/ideamap';

export const M23_LESSONS: Lesson[] = [L1, L2, FINAL];

export const M23_MODULE: CourseModule = {
  title: bi('Модуль 23. Линия идей: история вычислений целиком', 'Module 23. The line of ideas: the history of computing as a whole'),
  lessons: M23_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m23',
};

export const M23_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M23_EXAMS: Exam[] = [EXAM_M23];

export const M23_WIDGETS: WidgetReg[] = [];

export const M23_EXPLAINERS: ExplainerReg[] = [scene(ideaMapScene, ['csintro.stored-program', 'csintro.turing-machine'])];

export const M23_DOCS: DocPage[] = [WASM3_DOC];

export { M23_PLACEMENT };
