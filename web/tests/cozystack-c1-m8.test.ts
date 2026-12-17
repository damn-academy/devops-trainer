// Module 8 of «Cozystack для команд приложений» (virtual machines for a
// service): the module shape, the order of its lessons and the facts the
// lessons rest on.

import { expect, it } from 'vitest';
import { M8_CONCEPTS, M8_EXPLAINERS, M8_LESSONS, M8_MODULE, M8_QUIZ } from '../src/blocks/cozystack/c1/m8';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = [] as const;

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

it('gives the RestartRequired item of the module test its cause in the prompt, as the lesson teaches it', () => {
  // KubeVirt v1.9.0 pkg/virt-controller/watch/vm/vm.go: memory grows on the fly only for a
  // migratable VMI; otherwise the VM gets RestartRequired with this message.
  const message = 'memory updated in template spec. Memory-hotplug is only available for migratable VMs';
  const item = M8_QUIZ.find((q) => q.id === 'cozy.q.c1-m8f-golden')!;
  for (const lang of ['ru', 'en'] as const) {
    expect(item.prompt[lang]).toContain('LiveMigratable');
    expect(item.prompt[lang]).toContain(message);
  }
  const lesson = JSON.stringify(M8_LESSONS.find((l) => l.id === 'cozystack-app-teams.vm-changes'));
  expect(lesson).toContain('LiveMigratable');
  expect(lesson).toContain(message);
});
