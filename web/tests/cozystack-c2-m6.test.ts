// Module 6 of «Оператор платформы Cozystack» (backups as a service): the
// module shape, the lesson order and the facts the lessons rest on, quoted
// from stand-c2-2026-12-24/03, workshop-2026-12-23/14,
// stand-luks-2026-12-24/04 and 09 and workshop-labs-2026-12-24/01.

import { expect, it } from 'vitest';
import { M6_CONCEPTS, M6_LESSONS, M6_MODULE, M6_QUIZ } from '../src/blocks/cozystack/c2/m6';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M6_LABS = ['c2.backup-policy', 'c2.restore-deleted'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 6', M6_LESSONS, M6_CONCEPTS, M6_QUIZ, {
  'cozystack-platform-operator.lab-backup-policy': 'c2.backup-policy',
  'cozystack-platform-operator.lab-restore-deleted': 'c2.restore-deleted',
}, 'cozystack-platform-operator.m6-final', PENDING_C2_M6_LABS);

it('lists the module 6 lessons in order', () => {
  expect(M6_MODULE.lessons).toEqual(['backup-class', 'backup-plans', 'lab-backup-policy', 'restore-deleted', 'restore-other-tenant', 'lab-restore-deleted', 'm6-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M6_MODULE.title.ru).toBe('Модуль 6. Резервные копии как услуга');
  expect(M6_LESSONS.map((l) => l.minutes)).toEqual([25, 20, 35, 25, 20, 40, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M6_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

it('quotes the recorded refusals verbatim', () => {
  const all = JSON.stringify(M6_LESSONS) + JSON.stringify(M6_QUIZ);
  expect(all).toContain('target namespace \\"tenant-c2rec-orders\\" is not within tenant \\"tenant-c2rec-acme\\"; a cross-tenant restore is not allowed');
  expect(all).toContain('BackupClass \\"default\\" not found; the platform may still be bootstrapping');
  expect(all).toContain('backupClassName is immutable');
  expect(all).toContain('end of range (25) above maximum (23): 25');
  expect(all).toContain('orders-nightly-29967875   2026-12-24T00:35:00Z');
});

it('keeps the UTC answers consistent: 02:00 and 01:00 at UTC+3', () => {
  const fill = M6_QUIZ.find((q) => q.id === 'cozy.q.c2-plan-utc');
  expect(fill && 'answers' in fill && fill.answers).toEqual(['0 23 * * *']);
  const bug = M6_QUIZ.find((q) => q.id === 'cozy.q.c2-m6f-bug');
  expect(bug && 'why' in bug && JSON.stringify(bug.why)).toContain('0 22 * * *');
});
