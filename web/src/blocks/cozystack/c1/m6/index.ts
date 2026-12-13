// Module 6 «Бакеты» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M6_LESSONS: Lesson[] = [];
export const M6_QUIZ: QuizItem[] = [];
export const M6_CONCEPTS: Concept[] = [];
export const M6_EXPLAINERS: ExplainerReg[] = [];
export const M6_MODULE: CourseModule = {
  title: bi('Модуль 6. Бакеты', 'Module 6. Buckets'),
  lessons: M6_LESSONS.map((l) => l.id),
};
