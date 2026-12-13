// Module 10 «Публикация наружу» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M10_LESSONS: Lesson[] = [];
export const M10_QUIZ: QuizItem[] = [];
export const M10_CONCEPTS: Concept[] = [];
export const M10_EXPLAINERS: ExplainerReg[] = [];
export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Публикация наружу', 'Module 10. Exposing services'),
  lessons: M10_LESSONS.map((l) => l.id),
};
