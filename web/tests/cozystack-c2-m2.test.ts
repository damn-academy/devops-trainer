// Module 2 of «Оператор платформы Cozystack» (the tenant tree, onboarding and
// offboarding): the module shape. The module reuses C0's living model
// «Дерево тенантов», which tests/cozystack-c0-m3.test.ts covers.

import { expect, it } from 'vitest';
import { M2_CONCEPTS, M2_LESSONS, M2_MODULE, M2_QUIZ } from '../src/blocks/cozystack/c2/m2';
import { checkCourseModule } from './cozystack-c1-shape';
import { C2_SHAPE } from './cozystack-c2-shape';

/** Labs of this module whose lesson exists but whose lab is not yet registered in c2/labs/index.ts (built by the lab task). */
export const PENDING_C2_M2_LABS = ['c2.tenant-tree', 'c2.offboard'] as const;

checkCourseModule(C2_SHAPE, 'C2 module 2', M2_LESSONS, M2_CONCEPTS, M2_QUIZ, {
  'cozystack-platform-operator.lab-tenant-tree': 'c2.tenant-tree',
  'cozystack-platform-operator.lab-offboard': 'c2.offboard',
}, 'cozystack-platform-operator.m2-final', PENDING_C2_M2_LABS);

it('lists the module 2 lessons in order', () => {
  expect(M2_MODULE.lessons).toEqual(['trees', 'tenant-services', 'scheduling-classes', 'lab-tenant-tree', 'offboarding', 'lab-offboard', 'your-tree', 'm2-final'].map((s) => `cozystack-platform-operator.${s}`));
  expect(M2_MODULE.title.ru).toBe('Модуль 2. Дерево тенантов, подключение и отключение');
  expect(M2_LESSONS.map((l) => l.minutes)).toEqual([25, 25, 20, 40, 15, 25, 15, 15]);
});

it('mounts the C0 model «Дерево тенантов» in the lesson on tenant services', () => {
  const l = M2_LESSONS.find((x) => x.id.endsWith('.tenant-services'))!;
  expect(l.sections.some((s) => s.kind === 'explainer' && s.explainer === 'cozy.x.tenant-tree')).toBe(true);
});
