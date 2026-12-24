// Module 4 «Доступ: Keycloak, группы и учётные записи» of the course «Оператор
// платформы Cozystack»: the realm cozy and the tenant groups, levels and
// inheritance with the model «Права по дереву», checking access, the lab
// c2.onboard-team, kubeconfigs for people and programs, the audit log and the
// module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { REALM_QUIZ, realmGroups } from './l1-realm-groups';
import { LEVELS_QUIZ, levelsInheritance } from './l2-levels-inheritance';
import { CHECK_QUIZ, checkingAccess } from './l3-checking-access';
import { labOnboardTeam } from './lab-onboard-team';
import { KUBECONFIG_QUIZ, kubeconfigs } from './l5-kubeconfigs';
import { AUDIT_QUIZ, audit } from './l6-audit';
import { M4_FINAL_QUIZ, m4Final } from './final';

export { M4_CONCEPTS } from './concepts';
export { M4_EXPLAINERS } from './explainers';

export const M4_LESSONS: Lesson[] = [realmGroups, levelsInheritance, checkingAccess, labOnboardTeam, kubeconfigs, audit, m4Final];
export const M4_QUIZ: QuizItem[] = [...REALM_QUIZ, ...LEVELS_QUIZ, ...CHECK_QUIZ, ...KUBECONFIG_QUIZ, ...AUDIT_QUIZ, ...M4_FINAL_QUIZ];
export const M4_MODULE: CourseModule = {
  title: bi('Модуль 4. Доступ: Keycloak, группы и учётные записи', 'Module 4. Access: Keycloak, groups and accounts'),
  lessons: M4_LESSONS.map((l) => l.id),
};
