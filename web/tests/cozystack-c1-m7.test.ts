// Module 7 of «Cozystack для команд приложений» (backups and restore): the
// module shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M7_CONCEPTS, M7_EXPLAINERS, M7_LESSONS, M7_MODULE, M7_QUIZ } from '../src/blocks/cozystack/c1/m7';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.backup-orders', 'c1.restore-orders'] as const;

checkModule('C1 module 7', M7_LESSONS, M7_CONCEPTS, M7_QUIZ, { 'cozystack-app-teams.lab-backup-orders': 'c1.backup-orders', 'cozystack-app-teams.lab-restore-orders': 'c1.restore-orders' }, 'cozystack-app-teams.m7-final', PENDING_C1_LABS);

it('lists the module 7 lessons in order', () => {
  expect(M7_MODULE.lessons).toEqual(['cozystack-app-teams.backup-what-where', 'cozystack-app-teams.lab-backup-orders', 'cozystack-app-teams.restore-how', 'cozystack-app-teams.lab-restore-orders', 'cozystack-app-teams.backup-check', 'cozystack-app-teams.m7-final']);
  expect(M7_MODULE.title.ru).toBe('Модуль 7. Резервные копии и восстановление');
  expect(M7_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~150 min with practice)', () => {
  expect(M7_LESSONS.map((l) => l.minutes)).toEqual([15, 35, 10, 35, 20, 15]);
});

it('quotes the strategies of cozy-default and the stalled BackupJob from golden 11', () => {
  const all = JSON.stringify(M7_LESSONS);
  expect(all).toContain('VMInstance -> Velero/cozy-default-velero-vminstance');
  expect(all).toContain('CredentialsProjectionPending');
  expect(all).toContain('bucket-cozy-backups-system-credentials');
});
