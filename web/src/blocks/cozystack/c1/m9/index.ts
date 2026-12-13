// Module 9 «Свой кластер Kubernetes» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M9_LESSONS: Lesson[] = [];
export const M9_QUIZ: QuizItem[] = [];
export const M9_CONCEPTS: Concept[] = [];
export const M9_EXPLAINERS: ExplainerReg[] = [];
export const M9_MODULE: CourseModule = {
  title: bi('Модуль 9. Свой кластер Kubernetes', 'Module 9. Your own Kubernetes cluster'),
  lessons: M9_LESSONS.map((l) => l.id),
};
