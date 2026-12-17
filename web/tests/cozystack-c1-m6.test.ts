// Module 6 of «Cozystack для команд приложений» (buckets): the module shape,
// the order of its lessons and the facts the lessons rest on.

import { expect, it } from 'vitest';
import { M6_CONCEPTS, M6_EXPLAINERS, M6_LESSONS, M6_MODULE, M6_QUIZ } from '../src/blocks/cozystack/c1/m6';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.bucket-exports'] as const;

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
