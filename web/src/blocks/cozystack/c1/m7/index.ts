// Module 7 «Резервные копии и восстановление» of the course «Cozystack для
// команд приложений»: what to back up and where, the lab c1.backup-orders, how
// to restore, the lab c1.restore-orders, backing up and restoring a
// virtual machine, checking that backups work, and the
// module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { BACKUP_WHAT_QUIZ, backupWhatWhere } from './l1-backup-what-where';
import { RESTORE_HOW_QUIZ, restoreHow } from './l2-restore-how';
import { labBackupOrders, labRestoreOrders } from './labs';
import { VM_BACKUP_QUIZ, vmBackup } from './l3-vm-backup';
import { BACKUP_CHECK_QUIZ, backupCheck } from './l4-backup-check';
import { M7_FINAL_QUIZ, m7Final } from './final';

export { M7_CONCEPTS } from './concepts';

export const M7_LESSONS: Lesson[] = [backupWhatWhere, labBackupOrders, restoreHow, labRestoreOrders, vmBackup, backupCheck, m7Final];
export const M7_QUIZ: QuizItem[] = [...BACKUP_WHAT_QUIZ, ...RESTORE_HOW_QUIZ, ...VM_BACKUP_QUIZ, ...BACKUP_CHECK_QUIZ, ...M7_FINAL_QUIZ];
export const M7_EXPLAINERS: ExplainerReg[] = [];
export const M7_MODULE: CourseModule = {
  title: bi('Модуль 7. Резервные копии и восстановление', 'Module 7. Backups and restore'),
  lessons: M7_LESSONS.map((l) => l.id),
};
