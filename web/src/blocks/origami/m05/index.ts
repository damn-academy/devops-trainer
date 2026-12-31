// Module 5 «Техника: точность, утапливание, сложные приёмы» of the course
// `origami` (plan: arts/origami/COURSE-PLAN.ru.md, М5). Theory lessons with
// their virtual fold tasks inline, the real-paper practice lesson, the final
// lesson with the module quiz, and the module exam. The course index (P0)
// appends these exports one line each.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { accuracy, ACCURACY_QUIZ } from './l1-accuracy';
import { bases, BASES_QUIZ } from './l2-bases';
import { rabbitEarLesson, RABBIT_QUIZ } from './l3-rabbit-ear';
import { sinks, SINKS_QUIZ } from './l4-sinks';
import { pleatCrimpSwivel, PLEAT_QUIZ } from './l5-pleat-crimp-swivel';
import { hagaThirds, HAGA_QUIZ } from './l6-haga-thirds';
import { collapseLesson, COLLAPSE_QUIZ } from './l7-collapse';
import { lab } from './l8-lab';
import { final, FINAL_QUIZ } from './l9-final';
import { M05_EXAM } from './exam';
import { ACCURACY_WIDGET } from './accuracy';

export { M05_CONCEPTS } from './concepts';

export const M05_LESSONS: Lesson[] = [accuracy, bases, rabbitEarLesson, sinks, pleatCrimpSwivel, hagaThirds, collapseLesson, lab, final];
export const M05_QUIZ: QuizItem[] = [...ACCURACY_QUIZ, ...BASES_QUIZ, ...RABBIT_QUIZ, ...SINKS_QUIZ, ...PLEAT_QUIZ, ...HAGA_QUIZ, ...COLLAPSE_QUIZ, ...FINAL_QUIZ];
export const M05_EXAMS: Exam[] = [M05_EXAM];
export const M05_WIDGETS: WidgetReg[] = [ACCURACY_WIDGET];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Техника: точность, утапливание, сложные приёмы', 'Module 5. Technique: accuracy, sinks and advanced moves'),
  lessons: M05_LESSONS.map((l) => l.id),
  exam: M05_EXAM.id,
};
