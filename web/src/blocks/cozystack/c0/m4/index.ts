// Module 4 «Как заказать базу данных из каталога» of the course «Основы Cozystack»:
// the order path, the labs c0.postgres-console and c0.postgres-kubectl,
// reading an application's state and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { ORDER_QUIZ, orderPath } from './l1-order-path';
import { labPostgresConsole, labPostgresKubectl } from './labs';
import { STATUS_QUIZ, appStatus } from './l4-app-status';
import { M4_FINAL_QUIZ, m4Final } from './final';

export { M4_CONCEPTS } from './concepts';
export { M4_EXPLAINERS } from './explainers';

export const M4_LESSONS: Lesson[] = [orderPath, labPostgresConsole, labPostgresKubectl, appStatus, m4Final];
export const M4_QUIZ: QuizItem[] = [...ORDER_QUIZ, ...STATUS_QUIZ, ...M4_FINAL_QUIZ];
export const M4_MODULE: CourseModule = { title: bi('Модуль 4. Как заказать базу данных из каталога', 'Module 4. Ordering a database from the catalog'), lessons: M4_LESSONS.map((l) => l.id) };
