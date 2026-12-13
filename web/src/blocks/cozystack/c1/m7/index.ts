// Module 7 «Резервные копии и восстановление» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M7_LESSONS: Lesson[] = [];
export const M7_QUIZ: QuizItem[] = [];
export const M7_CONCEPTS: Concept[] = [];
export const M7_EXPLAINERS: ExplainerReg[] = [];
export const M7_MODULE: CourseModule = {
  title: bi('Модуль 7. Резервные копии и восстановление', 'Module 7. Backups and restore'),
  lessons: M7_LESSONS.map((l) => l.id),
};
