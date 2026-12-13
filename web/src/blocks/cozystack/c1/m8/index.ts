// Module 8 «Виртуальные машины для сервиса» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M8_LESSONS: Lesson[] = [];
export const M8_QUIZ: QuizItem[] = [];
export const M8_CONCEPTS: Concept[] = [];
export const M8_EXPLAINERS: ExplainerReg[] = [];
export const M8_MODULE: CourseModule = {
  title: bi('Модуль 8. Виртуальные машины для сервиса', 'Module 8. Virtual machines for a service'),
  lessons: M8_LESSONS.map((l) => l.id),
};
