// Module 4 «Новогодняя мастерская» of the course `origami` (plan:
// ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7, module 4). One
// course module: four theory lessons with practice inline in the fold
// widgets, the practice lesson with the New Year catalogue on real paper, the
// final lesson with the module quiz and the link to the exam. The course index
// (package P0) takes the lessons, quiz, exam, module and concepts from here.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { polygons, POLYGONS_QUIZ } from './l1-polygons';
import { stars, STARS_QUIZ } from './l2-stars';
import { decorations, DECORATIONS_QUIZ } from './l3-decorations';
import { snowflakes, SNOWFLAKES_QUIZ } from './l4-snowflakes';
import { labNewYear } from './lab-new-year';
import { final, FINAL_QUIZ } from './final';
import { M04_EXAM } from './exam';

export { M04_CONCEPTS } from './concepts';

/** Theory lessons, in the order of the course plan. */
export const M04_THEORY: Lesson[] = [polygons, stars, decorations, snowflakes];
/** Practice lessons at the end of the module. */
export const M04_PRACTICE: Lesson[] = [labNewYear];

export const M04_LESSONS: Lesson[] = [...M04_THEORY, ...M04_PRACTICE, final];
export const M04_QUIZ: QuizItem[] = [...POLYGONS_QUIZ, ...STARS_QUIZ, ...DECORATIONS_QUIZ, ...SNOWFLAKES_QUIZ, ...FINAL_QUIZ];
export const M04_EXAMS: Exam[] = [M04_EXAM];

export const M04_MODULE: CourseModule = {
  title: bi('Модуль 4. Новогодняя мастерская', 'Module 4. New Year workshop'),
  lessons: M04_LESSONS.map((l) => l.id),
  exam: M04_EXAM.id,
};
