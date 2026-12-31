// Module 16 «Один разрез, жёсткое оригами и киригами» of the course `origami`
// (plan: ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7). Theory
// lessons with the living models of fold.design inline, two practice lessons
// on real paper, the final lesson with the module quiz and the module exam.

import { spreadCorrect } from '../m14/kit';
import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { foldAndCutLesson, FOLD_CUT_QUIZ } from './l1-fold-and-cut';
import { rigidLesson, RIGID_QUIZ } from './l2-rigid';
import { yoshimuraLesson, YOSHIMURA_QUIZ } from './l3-yoshimura';
import { kirigamiLesson, KIRIGAMI_QUIZ } from './l4-kirigami';
import { labOneCut, labPopup } from './labs';
import { finalLesson, FINAL_QUIZ } from './final';
import { M16_EXAM } from './exam';

export { M16_CONCEPTS } from './concepts';
export { M16_SOURCES } from './sources';

export const M16_THEORY: Lesson[] = [foldAndCutLesson, rigidLesson, yoshimuraLesson, kirigamiLesson];
export const M16_PRACTICE: Lesson[] = [labOneCut, labPopup];

export const M16_LESSONS: Lesson[] = [...M16_THEORY, ...M16_PRACTICE, finalLesson];
export const M16_QUIZ: QuizItem[] = spreadCorrect([...FOLD_CUT_QUIZ, ...RIGID_QUIZ, ...YOSHIMURA_QUIZ, ...KIRIGAMI_QUIZ, ...FINAL_QUIZ]);
export const M16_EXAMS: Exam[] = [M16_EXAM];

export const M16_MODULE: CourseModule = {
  title: bi('Модуль 16. Один разрез, жёсткое оригами и киригами', 'Module 16. One cut, rigid origami and kirigami'),
  lessons: M16_LESSONS.map((l) => l.id),
  exam: M16_EXAM.id,
};
