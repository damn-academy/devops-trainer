// Module 3 «Модули: Сонобе и кусудама» of the course `origami` (plan:
// ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7, module 3). One
// course module: five theory lessons with practice inline in the fold
// widgets, the practice lesson on real paper, the final lesson with the
// module quiz and the link to the exam. The course index (package P0) takes
// the lessons, quiz, exam, module and concepts from here.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { unitIdea, UNIT_IDEA_QUIZ } from './l1-unit-idea';
import { sonobe, SONOBE_QUIZ } from './l2-sonobe';
import { polyhedraFirst, POLYHEDRA_QUIZ } from './l3-polyhedra';
import { colouring, COLOURING_QUIZ } from './l4-colouring';
import { kusudama, KUSUDAMA_QUIZ } from './l5-kusudama';
import { labModular } from './lab-modular';
import { final, FINAL_QUIZ } from './final';
import { M03_EXAM } from './exam';

export { M03_CONCEPTS } from './concepts';

/** Theory lessons, in the order of the course plan. */
export const M03_THEORY: Lesson[] = [unitIdea, sonobe, polyhedraFirst, colouring, kusudama];
/** Practice lessons at the end of the module. */
export const M03_PRACTICE: Lesson[] = [labModular];

export const M03_LESSONS: Lesson[] = [...M03_THEORY, ...M03_PRACTICE, final];
export const M03_QUIZ: QuizItem[] = [...UNIT_IDEA_QUIZ, ...SONOBE_QUIZ, ...POLYHEDRA_QUIZ, ...COLOURING_QUIZ, ...KUSUDAMA_QUIZ, ...FINAL_QUIZ];
export const M03_EXAMS: Exam[] = [M03_EXAM];

export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Модули: Сонобе и кусудама', 'Module 3. Units: Sonobe and the kusudama'),
  lessons: M03_LESSONS.map((l) => l.id),
  exam: M03_EXAM.id,
};
