// Module 7 «Модели с действием, самолёты и флексагоны» of the course
// `origami` (plan: arts/origami/COURSE-PLAN.ru.md, М7). Five theory lessons
// with their practice inline, two real-paper practice lessons, the final
// lesson with the module quiz, the module exam and three living models. The
// course index (P0) appends these exports one line each.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { action, ACTION_QUIZ } from './l1-action';
import { jumping, JUMPING_QUIZ } from './l2-jumping';
import { talking, TALKING_QUIZ } from './l3-talking';
import { planes, PLANES_QUIZ } from './l4-planes';
import { flexagon, FLEXAGON_QUIZ } from './l5-flexagon';
import { labToys, labFlight } from './lab';
import { final, FINAL_QUIZ } from './final';
import { M07_EXAM } from './exam';
import { windTunnelWidget } from './wind-tunnel';
import { frogSpringWidget } from './frog-spring';
import { flexagonWidget } from './flexagon-widget';

export { M07_CONCEPTS } from './concepts';

export const M07_LESSONS: Lesson[] = [action, jumping, talking, planes, flexagon, labToys, labFlight, final];
export const M07_QUIZ: QuizItem[] = [...ACTION_QUIZ, ...JUMPING_QUIZ, ...TALKING_QUIZ, ...PLANES_QUIZ, ...FLEXAGON_QUIZ, ...FINAL_QUIZ];
export const M07_EXAMS: Exam[] = [M07_EXAM];
export const M07_WIDGETS: WidgetReg[] = [windTunnelWidget, frogSpringWidget, flexagonWidget];

export const M07_MODULE: CourseModule = {
  title: bi('Модуль 7. Модели с действием, самолёты и флексагоны', 'Module 7. Action models, planes and flexagons'),
  lessons: M07_LESSONS.map((l) => l.id),
  exam: M07_EXAM.id,
};
