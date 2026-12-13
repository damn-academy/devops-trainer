// Module 11 «GitOps в тенанте» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M11_LESSONS: Lesson[] = [];
export const M11_QUIZ: QuizItem[] = [];
export const M11_CONCEPTS: Concept[] = [];
export const M11_EXPLAINERS: ExplainerReg[] = [];
export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. GitOps в тенанте', 'Module 11. GitOps in the tenant'),
  lessons: M11_LESSONS.map((l) => l.id),
};
