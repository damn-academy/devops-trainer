// Module 6 «Резервные копии как услуга» of the course «Оператор платформы
// Cozystack»: the backup class and what it does not cover, customers' plans,
// the lab c2.backup-policy, restoring a deleted application, restoring into
// another tenant, the lab c2.restore-deleted and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { CLASS_QUIZ, backupClass } from './l1-backup-class';
import { PLANS_QUIZ, backupPlans } from './l2-backup-plans';
import { labBackupPolicy } from './lab-backup-policy';
import { RESTORE_QUIZ, restoreDeleted } from './l4-restore-deleted';
import { OTHER_TENANT_QUIZ, restoreOtherTenant } from './l5-restore-other-tenant';
import { labRestoreDeleted } from './lab-restore-deleted';
import { M6_FINAL_QUIZ, m6Final } from './final';

export { M6_CONCEPTS } from './concepts';

export const M6_LESSONS: Lesson[] = [backupClass, backupPlans, labBackupPolicy, restoreDeleted, restoreOtherTenant, labRestoreDeleted, m6Final];
export const M6_QUIZ: QuizItem[] = [...CLASS_QUIZ, ...PLANS_QUIZ, ...RESTORE_QUIZ, ...OTHER_TENANT_QUIZ, ...M6_FINAL_QUIZ];
export const M6_MODULE: CourseModule = {
  title: bi('Модуль 6. Резервные копии как услуга', 'Module 6. Backups as a service'),
  lessons: M6_LESSONS.map((l) => l.id),
};
