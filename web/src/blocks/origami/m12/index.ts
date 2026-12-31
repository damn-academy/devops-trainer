// Module 12 «Почему складывается: плоская складываемость» of the origami
// course (plan: ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7).
// Six theory lessons with the crease-pattern tasks inline (widget fold.cp),
// the practice lesson with twenty tasks and three models folded from their
// patterns, the final lesson with the module quiz, and the exam.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { M12_CONCEPTS } from './concepts';
import { cpReading, CP_READING_QUIZ } from './l1-cp-reading';
import { maekawa, MAEKAWA_QUIZ } from './l2-maekawa';
import { kawasaki, KAWASAKI_QUIZ } from './l3-kawasaki';
import { bigLittleBig, BLB_QUIZ } from './l4-blb';
import { twoColour, TWO_COLOUR_QUIZ } from './l5-two-colour';
import { global, GLOBAL_QUIZ } from './l6-global';
import { m12Practice } from './l7-practice';
import { m12Final, M12_EXAM, M12_FINAL_QUIZ } from './final';
import { M12_CP_TASKS } from './tasks';
import { foldExamWidget } from './exam-widget';

export const M12_LESSONS: Lesson[] = [cpReading, maekawa, kawasaki, bigLittleBig, twoColour, global, m12Practice, m12Final];
export const M12_QUIZ: QuizItem[] = [...CP_READING_QUIZ, ...MAEKAWA_QUIZ, ...KAWASAKI_QUIZ, ...BLB_QUIZ, ...TWO_COLOUR_QUIZ, ...GLOBAL_QUIZ, ...M12_FINAL_QUIZ];
export const M12_EXAMS: Exam[] = [M12_EXAM];
/** The in-tab widget of the exams of modules 12 and 13. */
export const M12_WIDGETS: WidgetReg[] = [foldExamWidget];
export { M12_CONCEPTS, M12_CP_TASKS };

export const M12_MODULE: CourseModule = {
  title: bi('Модуль 12. Почему складывается: плоская складываемость', 'Module 12. Why it folds: flat foldability'),
  lessons: M12_LESSONS.map((l) => l.id),
  exam: M12_EXAM.id,
};
