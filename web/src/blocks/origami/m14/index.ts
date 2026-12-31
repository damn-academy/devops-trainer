// Module 14 «Проектирование по дереву: круги и реки» of the origami course
// (plan: ~/projects/damn-academy/arts/origami/COURSE-PLAN.ru.md §7, module
// 14). Theory lessons with living models of fold.design inline, two practice
// lessons on real paper, the final lesson with the module quiz, and the
// module exam in fold.design. The layout follows Kubernetes Deep Dive
// (~/projects/damn-academy/deep/STRUCTURE.md).

import { spreadCorrect } from './kit';
import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { TREE_QUIZ, treeLesson } from './l1-tree';
import { CIRCLES_QUIZ, circlesLesson } from './l2-circles';
import { RIVERS_QUIZ, riversLesson } from './l3-rivers';
import { ACTIVE_QUIZ, activePathsLesson } from './l4-active-paths';
import { TREEMAKER_QUIZ, treemakerLesson } from './l5-treemaker';
import { BASE_MODEL_QUIZ, baseToModelLesson } from './l6-base-to-model';
import { labLizard } from './lab-lizard';
import { labStar8 } from './lab-star8';
import { final, FINAL_QUIZ } from './final';
import { M14_EXAM } from './exam';

export { M14_CONCEPTS } from './concepts';
export { M14_SOURCES } from './sources';

/** Theory lessons, in the order of the course plan. */
export const M14_THEORY: Lesson[] = [treeLesson, circlesLesson, riversLesson, activePathsLesson, treemakerLesson, baseToModelLesson];
/** Practice lessons: design and fold on real paper. */
export const M14_PRACTICE: Lesson[] = [labLizard, labStar8];

export const M14_LESSONS: Lesson[] = [...M14_THEORY, ...M14_PRACTICE, final];
export const M14_QUIZ: QuizItem[] = spreadCorrect([...TREE_QUIZ, ...CIRCLES_QUIZ, ...RIVERS_QUIZ, ...ACTIVE_QUIZ, ...TREEMAKER_QUIZ, ...BASE_MODEL_QUIZ, ...FINAL_QUIZ]);
export const M14_EXAMS: Exam[] = [M14_EXAM];

export const M14_MODULE: CourseModule = {
  title: bi('Модуль 14. Проектирование по дереву: круги и реки', 'Module 14. Tree method design: circles and rivers'),
  lessons: M14_LESSONS.map((l) => l.id),
  exam: M14_EXAM.id,
};
