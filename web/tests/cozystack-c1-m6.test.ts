// Module 6 of «Cozystack для команд приложений» (buckets): the module shape,
// the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M6_CONCEPTS, M6_EXPLAINERS, M6_LESSONS, M6_MODULE, M6_QUIZ } from '../src/blocks/cozystack/c1/m6';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = [] as const;

checkModule('C1 module 6', M6_LESSONS, M6_CONCEPTS, M6_QUIZ, { 'cozystack-app-teams.lab-bucket': 'c1.bucket-exports' }, 'cozystack-app-teams.m6-final', PENDING_C1_LABS);

it('lists the module 6 lessons in order', () => {
  expect(M6_MODULE.lessons).toEqual(['cozystack-app-teams.object-storage', 'cozystack-app-teams.bucket-not-created', 'cozystack-app-teams.lab-bucket', 'cozystack-app-teams.m6-final']);
  expect(M6_MODULE.title.ru).toBe('Модуль 6. Бакеты');
  expect(M6_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~120 min)', () => {
  expect(M6_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 35, 15]);
});

it('names the objects as the 1.8.0 charts and golden 06-bucket.txt do', () => {
  const all = JSON.stringify(M6_LESSONS);
  for (const name of ['bucket-exports-uploader-credentials', 'bucketName', 'BucketClaimNotReady', 'FailedCreateBucket', 'seaweedfs: true', 'locking: true']) expect(all, name).toContain(name);
  expect(all).toContain('bucketclasses.objectstorage.k8s.io \\"tenant-root\\" not found');
});

it('states only what the 1.8.0 bucket charts guarantee about the keys secret (review-03 m4-m6)', () => {
  const all = JSON.stringify(M6_LESSONS);
  // The keys secret is rendered by bucket-<name>-system only if the driver's secret exists at install time.
  for (const fact of ['bucket-<имя>-system', 'bucket-<name>-system', 'reconcile.fluxcd.io/forceAt']) expect(all, fact).toContain(fact);
  // No promise that ordering again always yields the keys.
  expect(all).not.toMatch(/секрет ключей создаётся только при установке бакета/);
});

it('does not claim that the bucket class is fixed at install (review round 23.12.2026, ФАК-1/15)', async () => {
  const all = JSON.stringify(M6_LESSONS);
  expect(all).not.toMatch(/записано в заявке при установке|записывает в заявку BucketClaim при установке|по-прежнему ждёт класса `tenant-root`/);
  expect(all).toContain('перепишет класс в заявке');
  // The lab's goal accepts a bucket moved to the new class without a new order.
  const { bucketExports } = await import('../src/blocks/cozystack/c1/labs/bucket-exports');
  const goal = bucketExports.parts.flatMap((p) => p.goals).find((g) => g.id === 'reordered')!;
  expect(goal.check.toString()).not.toMatch(/delete/);
});

it('names super-admin of the parent, not its admin, as who turns on the store (ФАК-1/17)', () => {
  const all = JSON.stringify(M6_LESSONS);
  expect(all).not.toMatch(/администратор родительского тенанта|администратор родителя/);
  expect(all).toContain('super-admin');
});

it('gives every module 6 concept at least two quiz items in the lesson banks (r02b, МЕТ-14/1)', () => {
  for (const c of M6_CONCEPTS) {
    const n = M6_QUIZ.filter((q) => q.concepts?.includes(c.id)).length;
    expect(n, c.id).toBeGreaterThanOrEqual(2);
  }
});
