// Module 1 «Тенант команды» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M1_LESSONS: Lesson[] = [];
export const M1_QUIZ: QuizItem[] = [];
export const M1_CONCEPTS: Concept[] = [];
export const M1_EXPLAINERS: ExplainerReg[] = [];
export const M1_MODULE: CourseModule = {
  title: bi('Модуль 1. Тенант команды', 'Module 1. Your team’s tenant'),
  lessons: M1_LESSONS.map((l) => l.id),
};
