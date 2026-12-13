// Module 5 «Кэш и очереди» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M5_LESSONS: Lesson[] = [];
export const M5_QUIZ: QuizItem[] = [];
export const M5_CONCEPTS: Concept[] = [];
export const M5_EXPLAINERS: ExplainerReg[] = [];
export const M5_MODULE: CourseModule = {
  title: bi('Модуль 5. Кэш и очереди', 'Module 5. Cache and queues'),
  lessons: M5_LESSONS.map((l) => l.id),
};
