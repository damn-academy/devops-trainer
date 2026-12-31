// Module 13 of the origami course, «Constructions by folding»: seven theory
// lessons, the practice lesson, the final lesson with the module quiz, the
// module exam, the concepts, the two living models and the construction
// tasks. The course index (blocks/origami/index.ts) wires these in.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { foldExamWidget } from '../m12/exam-widget';
import { M13_EXAM } from './exam';
import { FINAL_QUIZ, m13Final } from './final';
import { axioms, AXIOMS_QUIZ } from './l1-axioms';
import { haga, HAGA_QUIZ } from './l2-haga';
import { limits, LIMITS_QUIZ } from './l3-limits';
import { trisection, TRISECTION_QUIZ } from './l4-trisection';
import { cubeRoot, CUBE_QUIZ } from './l5-cube-root';
import { beloch, BELOCH_QUIZ } from './l6-beloch';
import { heptagon, HEPTAGON_QUIZ } from './l7-heptagon';
import { m13Practice } from './practice';

export { M13_CONCEPTS } from './concepts';
export { M13_EXPLAINERS } from './explainers';
export { M13_TASKS } from './tasks';

export const M13_LESSONS: Lesson[] = [axioms, haga, limits, trisection, cubeRoot, beloch, heptagon, m13Practice, m13Final];

/** Every quiz item of the module: the lessons' own (inline in their sections) and the module quiz the final lesson refers to by id. */
export const M13_QUIZ: QuizItem[] = [...AXIOMS_QUIZ, ...HAGA_QUIZ, ...LIMITS_QUIZ, ...TRISECTION_QUIZ, ...CUBE_QUIZ, ...BELOCH_QUIZ, ...HEPTAGON_QUIZ, ...FINAL_QUIZ];

export const M13_EXAMS: Exam[] = [M13_EXAM];
/** The exam's in-tab widget, registered here too so the exam works while module 12 waits for its prerequisites. */
export const M13_WIDGETS: WidgetReg[] = [foldExamWidget];

export const M13_MODULE: CourseModule = {
  title: bi('Модуль 13. Построения складыванием', 'Module 13. Constructions by folding'),
  lessons: M13_LESSONS.map((l) => l.id),
  exam: M13_EXAM.id,
};
