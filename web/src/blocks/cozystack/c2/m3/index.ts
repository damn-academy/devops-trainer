// Module 3 «Квоты» of the course «Оператор платформы Cozystack»: quota, pool
// and ratios with the model «Квота в три уровня», where refusals happen,
// shrinking a quota, the lab c2.quota-tickets and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { POOL_QUIZ, quotaPool } from './l1-quota-pool';
import { REFUSALS_QUIZ, refusals } from './l2-refusals';
import { SHRINK_QUIZ, shrink } from './l3-shrink';
import { labQuotaTickets } from './lab-quota-tickets';
import { M3_FINAL_QUIZ, m3Final } from './final';

export { M3_CONCEPTS } from './concepts';
export { M3_EXPLAINERS } from './explainers';

export const M3_LESSONS: Lesson[] = [quotaPool, refusals, shrink, labQuotaTickets, m3Final];
export const M3_QUIZ: QuizItem[] = [...POOL_QUIZ, ...REFUSALS_QUIZ, ...SHRINK_QUIZ, ...M3_FINAL_QUIZ];
export const M3_MODULE: CourseModule = {
  title: bi('Модуль 3. Квоты', 'Module 3. Quotas'),
  lessons: M3_LESSONS.map((l) => l.id),
};
