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

// goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt: memory grows and shrinks live between the boot size
// and maxGuest; above maxGuest and below 1Gi the VM gets RestartRequired with these messages. The path «only for
// migratable VMs» was not reproduced live, so the course does not teach it.
it('teaches memory changes as the live 1.8.0 stand showed them', () => {
  const maxGuest = 'memory hotplug not supported, Guest memory is greater than the configured maxGuest memory';
  const below1Gi = 'memory hotplug not supported, Memory hotplug is only available for VMs with at least 1Gi of guest memory';
  const item = M8_QUIZ.find((q) => q.id === 'cozy.q.c1-m8f-golden')!;
  for (const lang of ['ru', 'en'] as const) {
    expect(item.prompt[lang]).toContain(maxGuest);
    expect(item.prompt[lang]).toContain('guest=4Gi maxGuest=4Gi');
  }
  const lesson = JSON.stringify(M8_LESSONS.find((l) => l.id === 'cozystack-app-teams.vm-changes'));
  for (const s of [maxGuest, 'maxGuest', 'migrationTargetPodUnschedulable', 'virtio_mem', 'guestCurrent', 'kubevirt-workload-update']) expect(lesson, s).toContain(s);
  const all = JSON.stringify([M8_LESSONS, M8_QUIZ, M8_CONCEPTS]);
  expect(all).not.toContain('Memory-hotplug is only available for migratable VMs');
  expect(all).not.toContain('memory updated in template spec');
  const restart = M8_QUIZ.find((q) => q.id === 'cozy.q.c1-m8-restart') as { options: { id: string; correct?: boolean; why: { ru: string } }[] };
  expect(restart.options.find((o) => o.id === 'shrink')!.correct).toBeFalsy();
  expect(restart.options.find((o) => o.id === 'nano')).toMatchObject({ correct: true });
  expect(JSON.stringify(restart)).toContain(below1Gi);
});
