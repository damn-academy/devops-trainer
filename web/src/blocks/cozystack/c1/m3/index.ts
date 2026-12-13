// Module 3 «Postgres и учётные данные» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M3_LESSONS: Lesson[] = [];
export const M3_QUIZ: QuizItem[] = [];
export const M3_CONCEPTS: Concept[] = [];
export const M3_EXPLAINERS: ExplainerReg[] = [];
export const M3_MODULE: CourseModule = {
  title: bi('Модуль 3. Postgres и учётные данные', 'Module 3. Postgres and credentials'),
  lessons: M3_LESSONS.map((l) => l.id),
};
