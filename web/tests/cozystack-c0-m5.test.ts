// The shape of module 5 of «Основы Cozystack» (virtual machines and
// Kubernetes as a service): every lesson is bilingual with sources, the lab
// lesson shows its lab, the final lesson carries the module quiz, and every
// concept is introduced by a lesson of the module.

import { expect, it } from 'vitest';
import { M5_CONCEPTS, M5_LESSONS, M5_MODULE, M5_QUIZ } from '../src/blocks/cozystack/c0/m5';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 5', M5_LESSONS, M5_CONCEPTS, M5_QUIZ, { 'cozystack-fundamentals.lab-vm': 'c0.vm' }, 'cozystack-fundamentals.m5-final');

it('lists the module 5 lessons in order', () => {
  expect(M5_MODULE.lessons).toEqual(['cozystack-fundamentals.vm-disk', 'cozystack-fundamentals.vm-instance', 'cozystack-fundamentals.lab-vm', 'cozystack-fundamentals.tenant-kubernetes', 'cozystack-fundamentals.m5-final']);
  expect(M5_MODULE.title.ru).toBe('Модуль 5. Виртуальные машины и Kubernetes как услуга');
});

it('puts a VMDisk without a class in replicated and sizes the launcher pod by the allocation ratio', () => {
  const q = M5_QUIZ.find((x) => x.id === 'cozy.q.m5-disk-default-class');
  expect(q?.kind).toBe('mcq');
  if (q?.kind === 'mcq') expect(JSON.stringify(q.options.find((o) => o.correct)?.text)).toContain('replicated');
  const body = JSON.stringify(M5_LESSONS.find((l) => l.id === 'cozystack-fundamentals.vm-instance')!.sections);
  expect(body).toContain('100m');
  expect(body).toContain('cpuAllocationRatio');
});
