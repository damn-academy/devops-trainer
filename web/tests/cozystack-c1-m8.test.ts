// Module 8 of «Cozystack для команд приложений» (virtual machines for a
// service): the module shape, the order of its lessons and the facts the
// lessons rest on.

import { expect, it } from 'vitest';
import { M8_CONCEPTS, M8_EXPLAINERS, M8_LESSONS, M8_MODULE, M8_QUIZ } from '../src/blocks/cozystack/c1/m8';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.billing-vm', 'c1.billing-external'] as const;

checkModule('C1 module 8', M8_LESSONS, M8_CONCEPTS, M8_QUIZ, { 'cozystack-app-teams.lab-billing-vm': 'c1.billing-vm', 'cozystack-app-teams.lab-billing-external': 'c1.billing-external' }, 'cozystack-app-teams.m8-final', PENDING_C1_LABS);

it('lists the module 8 lessons in order', () => {
  expect(M8_MODULE.lessons).toEqual(['cozystack-app-teams.vm-legacy', 'cozystack-app-teams.lab-billing-vm', 'cozystack-app-teams.vm-changes', 'cozystack-app-teams.lab-billing-external', 'cozystack-app-teams.m8-final']);
  expect(M8_MODULE.title.ru).toBe('Модуль 8. Виртуальные машины для сервиса');
  expect(M8_EXPLAINERS).toEqual([]);
});

it('keeps the minutes of the design (~150 min)', () => {
  expect(M8_LESSONS.map((l) => l.minutes)).toEqual([25, 40, 20, 30, 15]);
});

it('uses the instance types and the image collection of 1.8.0', () => {
  const all = JSON.stringify(M8_LESSONS);
  expect(all).toContain('ubuntu-24.04');
  expect(all).toContain('u1.medium');
  expect(all).toMatch(/vm-instance-(billing|demo)/);
});
