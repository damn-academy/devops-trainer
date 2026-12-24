// Module 2 «Дерево тенантов, подключение и отключение» of the course
// «Оператор платформы Cozystack»: trees for a company and a provider, the
// tenant's services, scheduling classes, the lab c2.tenant-tree, offboarding,
// the lab c2.offboard, the learner's own tree and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { TREES_QUIZ, trees } from './l1-trees';
import { SERVICES_QUIZ, tenantServices } from './l2-tenant-services';
import { SCHED_QUIZ, schedulingClasses } from './l3-scheduling';
import { labTenantTree } from './lab-tenant-tree';
import { OFFBOARD_QUIZ, offboarding } from './l5-offboarding';
import { labOffboard } from './lab-offboard';
import { YOUR_TREE_QUIZ, yourTree } from './l7-your-tree';
import { M2_FINAL_QUIZ, m2Final } from './final';

export { M2_CONCEPTS } from './concepts';

/** The module reuses the living model «Дерево тенантов» of C0 and registers none of its own. */
export const M2_EXPLAINERS: ExplainerReg[] = [];

export const M2_LESSONS: Lesson[] = [trees, tenantServices, schedulingClasses, labTenantTree, offboarding, labOffboard, yourTree, m2Final];
export const M2_QUIZ: QuizItem[] = [...TREES_QUIZ, ...SERVICES_QUIZ, ...SCHED_QUIZ, ...OFFBOARD_QUIZ, ...YOUR_TREE_QUIZ, ...M2_FINAL_QUIZ];
export const M2_MODULE: CourseModule = {
  title: bi('Модуль 2. Дерево тенантов, подключение и отключение', 'Module 2. The tenant tree, onboarding and offboarding'),
  lessons: M2_LESSONS.map((l) => l.id),
};
