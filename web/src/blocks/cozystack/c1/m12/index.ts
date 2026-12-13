// Module 12 «Наблюдаемость и поиск неисправностей» of the course «Cozystack для команд приложений»
// (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md).

import { bi } from '../../../../core/i18n';
import type { Concept, CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';

export const M12_LESSONS: Lesson[] = [];
export const M12_QUIZ: QuizItem[] = [];
export const M12_CONCEPTS: Concept[] = [];
export const M12_EXPLAINERS: ExplainerReg[] = [];
export const M12_MODULE: CourseModule = {
  title: bi('Модуль 12. Наблюдаемость и поиск неисправностей', 'Module 12. Observability and troubleshooting'),
  lessons: M12_LESSONS.map((l) => l.id),
};
