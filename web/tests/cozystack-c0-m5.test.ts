// The shape of module 5 of «Основы Cozystack» (virtual machines and
// Kubernetes as a service): every lesson is bilingual with sources, the lab
// lesson shows its lab, the final lesson carries the module quiz, and every
// concept is introduced by a lesson of the module.

import { expect, it } from 'vitest';
import { M5_CONCEPTS, M5_LESSONS, M5_MODULE, M5_QUIZ } from '../src/blocks/cozystack/c0/m5';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 5', M5_LESSONS, M5_CONCEPTS, M5_QUIZ, { 'cozystack-fundamentals.lab-vm': 'c0.vm' }, 'cozystack-fundamentals.m5-final');

it('lists the module 5 lessons in order', () => {
  expect(M5_MODULE.lessons).toEqual(['cozystack-fundamentals.vm-disk-instance', 'cozystack-fundamentals.lab-vm', 'cozystack-fundamentals.tenant-kubernetes', 'cozystack-fundamentals.m5-final']);
  expect(M5_MODULE.title.ru).toBe('Модуль 5. Виртуальные машины и Kubernetes как услуга');
});
