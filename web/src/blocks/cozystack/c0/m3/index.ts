// Module 3 «Тенанты» of the course «Основы Cozystack»: the tenant and its
// tree, quotas and access levels, the lab c0.tenant and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { TENANTS_QUIZ, tenants } from './l1-tenants';
import { QUOTAS_QUIZ, quotasAccess } from './l2-quotas-access';
import { LAB_TENANT_QUIZ, labTenant } from './lab-tenant';
import { M3_FINAL_QUIZ, m3Final } from './final';

export { M3_CONCEPTS } from './concepts';
export { M3_EXPLAINERS } from './explainers';

export const M3_LESSONS: Lesson[] = [tenants, quotasAccess, labTenant, m3Final];
export const M3_QUIZ: QuizItem[] = [...TENANTS_QUIZ, ...QUOTAS_QUIZ, ...LAB_TENANT_QUIZ, ...M3_FINAL_QUIZ];
export const M3_MODULE: CourseModule = { title: bi('Модуль 3. Тенанты', 'Module 3. Tenants'), lessons: M3_LESSONS.map((l) => l.id) };
