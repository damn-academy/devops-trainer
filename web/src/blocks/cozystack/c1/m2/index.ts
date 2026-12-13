// Module 2 «Заказ и изменение приложений» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M2_LESSONS: Lesson[] = [];
export const M2_QUIZ: QuizItem[] = [];
export const M2_CONCEPTS: Concept[] = [];
export const M2_EXPLAINERS: ExplainerReg[] = [];
export const M2_MODULE: CourseModule = {
  title: bi('Модуль 2. Заказ и изменение приложений', 'Module 2. Ordering and changing applications'),
  lessons: M2_LESSONS.map((l) => l.id),
};
