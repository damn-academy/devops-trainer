// Module 4 «Другие базы данных» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M4_LESSONS: Lesson[] = [];
export const M4_QUIZ: QuizItem[] = [];
export const M4_CONCEPTS: Concept[] = [];
export const M4_EXPLAINERS: ExplainerReg[] = [];
export const M4_MODULE: CourseModule = {
  title: bi('Модуль 4. Другие базы данных', 'Module 4. Other databases'),
  lessons: M4_LESSONS.map((l) => l.id),
};
