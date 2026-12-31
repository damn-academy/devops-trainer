// Module 6 «Коробки и вещи, которыми пользуются» of the course `origami`
// (plan: arts/origami/COURSE-PLAN.ru.md, М6). Theory lessons with their
// practice inline, the real-paper practice lesson, the final lesson with the
// module quiz, and the module exam. The course index (P0) appends these
// exports one line each.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { masu, MASU_QUIZ } from './l1-masu';
import { boxSize, BOX_SIZE_QUIZ } from './l2-box-size';
import { tato, TATO_QUIZ } from './l3-tato';
import { dividers, DIVIDERS_QUIZ } from './l4-dividers';
import { lab } from './lab';
import { final, FINAL_QUIZ } from './final';
import { M06_EXAM } from './exam';
import { lidGapWidget } from './lid-gap';

export { M06_CONCEPTS } from './concepts';

export const M06_LESSONS: Lesson[] = [masu, boxSize, tato, dividers, lab, final];
export const M06_QUIZ: QuizItem[] = [...MASU_QUIZ, ...BOX_SIZE_QUIZ, ...TATO_QUIZ, ...DIVIDERS_QUIZ, ...FINAL_QUIZ];
export const M06_EXAMS: Exam[] = [M06_EXAM];
export const M06_WIDGETS: WidgetReg[] = [lidGapWidget];

export const M06_MODULE: CourseModule = {
  title: bi('Модуль 6. Коробки и вещи, которыми пользуются', 'Module 6. Boxes and things you use'),
  lessons: M06_LESSONS.map((l) => l.id),
  exam: M06_EXAM.id,
};
