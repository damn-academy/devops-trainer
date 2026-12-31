// Module 5 of «Оператор платформы Cozystack» (the platform catalog): the
// module shape, the lesson order and the facts the lessons rest on, quoted
// from stand-c2-2026-12-24/07, 08 and 10.

import { expect, it } from 'vitest';
import { M5_CONCEPTS, M5_LESSONS, M5_MODULE, M5_QUIZ } from '../src/blocks/cozystack/c2/m5';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M5_LABS: readonly string[] = [];

checkCourseModule(C2_SHAPE, 'C2 module 5', M5_LESSONS, M5_CONCEPTS, M5_QUIZ, {
  'cozystack-platform-operator.lab-catalog': 'c2.catalog',
}, 'cozystack-platform-operator.m5-final', PENDING_C2_M5_LABS);

it('lists the module 5 lessons in order', () => {
  expect(M5_MODULE.lessons).toEqual(['catalog', 'instance-types', 'default-images', 'deletion-protection', 'lab-catalog', 'm5-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M5_MODULE.title.ru).toBe('Модуль 5. Каталог платформы');
  expect(M5_LESSONS.map((l) => l.minutes)).toEqual([20, 25, 20, 15, 40, 15]);
});

it('uses the story customer Nordline, not ACME, in its own prose', () => {
  for (const l of M5_LESSONS) for (const s of l.sections) if (s.kind === 'text' || s.kind === 'callout') {
    const prose = s.body.ru.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    expect(prose, `${l.id} § ${s.id}`).not.toMatch(/ACME/i);
  }
});

it('quotes the recorded refusals verbatim', () => {
  const all = JSON.stringify(M5_LESSONS);
  expect(all).toContain('Specified instanceType does not exist in the cluster: u1.huge');
  expect(all).toContain('golden image \\"vm-default-images-ubuntu-24.04\\" not found in cozy-public');
  expect(all).toContain('Deletion blocked: object carries platform.cozystack.io/no-delete=true.');
  expect(all).toContain('error: the server doesn\'t have a resource type \\"nats\\"');
});

// stand-c2-2026-12-30/02: helm-controller v1.5.0 adopts a Package made by hand without metadata, so the bug item
// is the line that keeps the platform release from rendering the Package at all: the package in disabledPackages.
it('adopts the Package with both release annotations in the lesson and builds the bug item on disabledPackages', () => {
  const lesson = JSON.stringify(M5_LESSONS.find((l) => l.id.endsWith('.default-images')));
  expect(lesson).toContain('meta.helm.sh/release-namespace: cozy-system');
  const bug = M5_QUIZ.find((q) => q.id === 'cozy.q.c2-m5f-bug');
  expect(bug && 'code' in bug && bug.code).toContain('disabledPackages:\n          - cozystack.nats-application');
  expect(bug && 'code' in bug && bug.code).not.toContain('release-namespace');
});
