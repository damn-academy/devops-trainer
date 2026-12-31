// Module 17 «Оригами в инженерии» of the course `origami` (plan:
// ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7). Eight lessons
// with living models of explainers/eng-*, the final lesson with the module
// quiz and the module exam. blocks/origami/index.ts collects these exports by
// name.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { ENG_EXPLAINERS } from '../explainers/eng-index';
import { deployablesLesson, DEPLOY_QUIZ } from './l1-deployables';
import { miuraSpaceLesson, MIURA_QUIZ } from './l2-miura-space';
import { telescopesLesson, TELESCOPE_QUIZ } from './l3-telescopes';
import { stentsLesson, STENT_QUIZ } from './l4-stents';
import { airbagsLesson, AIRBAG_QUIZ } from './l5-airbags';
import { dnaLesson, DNA_QUIZ } from './l6-dna';
import { robotsLesson, ROBOT_QUIZ } from './l7-robots';
import { metamaterialsLesson, META_QUIZ } from './l8-metamaterials';
import { finalLesson, FINAL_QUIZ } from './final';
import { M17_EXAM } from './exam';

export { M17_CONCEPTS } from './concepts';
export { M17_SOURCES } from './sources';

export const M17_LESSONS: Lesson[] = [deployablesLesson, miuraSpaceLesson, telescopesLesson, stentsLesson, airbagsLesson, dnaLesson, robotsLesson, metamaterialsLesson, finalLesson];
export const M17_QUIZ: QuizItem[] = [...DEPLOY_QUIZ, ...MIURA_QUIZ, ...TELESCOPE_QUIZ, ...STENT_QUIZ, ...AIRBAG_QUIZ, ...DNA_QUIZ, ...ROBOT_QUIZ, ...META_QUIZ, ...FINAL_QUIZ];
export const M17_EXAMS: Exam[] = [M17_EXAM];
export const M17_EXPLAINERS: ExplainerReg[] = ENG_EXPLAINERS;

export const M17_MODULE: CourseModule = {
  title: bi('Модуль 17. Оригами в инженерии', 'Module 17. Origami in engineering'),
  lessons: M17_LESSONS.map((l) => l.id),
  exam: M17_EXAM.id,
};
