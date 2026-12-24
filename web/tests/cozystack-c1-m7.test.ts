// Module 7 of «Cozystack для команд приложений» (backups and restore): the
// module shape, the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M7_CONCEPTS, M7_EXPLAINERS, M7_LESSONS, M7_MODULE, M7_QUIZ } from '../src/blocks/cozystack/c1/m7';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = [] as const;

checkModule('C1 module 7', M7_LESSONS, M7_CONCEPTS, M7_QUIZ, { 'cozystack-app-teams.lab-backup-orders': 'c1.backup-orders', 'cozystack-app-teams.lab-restore-orders': 'c1.restore-orders' }, 'cozystack-app-teams.m7-final', PENDING_C1_LABS);

it('lists the module 7 lessons in order', () => {
  expect(M7_MODULE.lessons).toEqual(['cozystack-app-teams.backup-what-where', 'cozystack-app-teams.lab-backup-orders', 'cozystack-app-teams.restore-how', 'cozystack-app-teams.lab-restore-orders', 'cozystack-app-teams.vm-backup', 'cozystack-app-teams.backup-check', 'cozystack-app-teams.m7-final']);
  expect(M7_MODULE.title.ru).toBe('Модуль 7. Резервные копии и восстановление');
  expect(M7_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~165 min with practice)', () => {
  expect(M7_LESSONS.map((l) => l.minutes)).toEqual([25, 35, 15, 35, 20, 20, 15]);
});

it('quotes the strategies of cozy-default and the stalled BackupJob from golden 11', () => {
  const all = JSON.stringify(M7_LESSONS);
  expect(all).toContain('VMInstance -> Velero/cozy-default-velero-vminstance');
  expect(all).toContain('CredentialsProjectionPending');
  expect(all).toContain('bucket-cozy-backups-system-credentials');
});

it('teaches backing up and restoring a machine as Cozystack 1.8.0 does it', () => {
  const lesson = JSON.stringify([M7_LESSONS.find((l) => l.id === 'cozystack-app-teams.vm-backup'), M7_QUIZ.filter((q) => q.id.startsWith('cozy.q.c1-m7-vm-'))]);
  // strategy-velero-vminstance-default.yaml: volume snapshots moved into the bucket, kept 720h.
  expect(lesson).toContain('snapshotMoveData: true');
  expect(lesson).toContain('ttl: 720h0m0s');
  // velerostrategy_controller.go: the in-place restore keeps the old volumes as <name>-orig-<hash>,
  // a copy goes to options.targetNamespace, and a new name in the same namespace is refused.
  expect(lesson).toContain('-orig-');
  expect(lesson).toContain('targetNamespace');
  expect(lesson).toContain('restoring to the same namespace with a different application name is not supported');
  // factory/backupjob.go: a Plan names its BackupJob <plan>-<minutes since the epoch>.
  expect(lesson).toContain('billing-nightly-29957940');
});

// goldens/1.8.0/live-2026-12-17/claim3-velero-copy-ip-mac.txt: a copy restored into a child tenant got a new IP and
// MAC with keepOriginalIpAndMac left at its default and with false; the in-place restore was not run live, so the
// field is described only by its purpose in the controller's code.
it('teaches that a copy gets new addresses whatever keepOriginalIpAndMac says', () => {
  const lesson = M7_LESSONS.find((l) => l.id === 'cozystack-app-teams.vm-backup')!;
  const all = JSON.stringify([lesson, M7_QUIZ.filter((q) => q.id.startsWith('cozy.q.c1-m7-vm-'))]);
  expect(all).not.toContain('keepOriginalIpAndMac: false`');
  expect(all).not.toMatch(/keepOriginalIpAndMac: false\\n/);
  expect(all).not.toContain('с прежними адресами IP и MAC');
  expect(all).not.toContain('with its old IP and MAC addresses');
  const copy = lesson.sections.find((s) => s.kind === 'text' && (s as { id?: string }).id === 'copy') as unknown as { ru: string; en: string } | undefined;
  const copyText = JSON.stringify(copy);
  expect(copyText).toContain('новые адреса IP и MAC');
  expect(copyText).toContain('new IP and MAC addresses');
  expect(copyText).toContain('Cozystack 1.8.0');
});
