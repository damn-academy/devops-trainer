// The shape of module 1 of «Основы Cozystack» (what a platform for building
// clouds is): bilingual lessons with sources, the lab lesson shows its lab,
// the final lesson carries the module quiz, every concept is introduced by a
// lesson of the module, and the first lesson says early what the course gives.

import { expect, it } from 'vitest';
import { M1_CONCEPTS, M1_LESSONS, M1_MODULE, M1_QUIZ } from '../src/blocks/cozystack/c0/m1';
import { checkModule } from './cozystack-c0-shape';

checkModule('module 1', M1_LESSONS, M1_CONCEPTS, M1_QUIZ, { 'cozystack-fundamentals.lab-first-look': 'c0.first-look' }, 'cozystack-fundamentals.m1-final');

it('lists the module 1 lessons in order', () => {
  expect(M1_MODULE.lessons).toEqual(['cozystack-fundamentals.cloud-services', 'cozystack-fundamentals.why-kubernetes', 'cozystack-fundamentals.lab-first-look', 'cozystack-fundamentals.m1-final']);
  expect(M1_MODULE.title.ru).toBe('Модуль 1. Что такое платформа для построения облаков');
});

it('opens the course with its outcomes, the in-tab labs and links to the Linux and Kubernetes blocks', () => {
  const first = M1_LESSONS[0].sections.slice(0, 2).map((s) => (s.kind === 'text' ? s.body.ru + s.body.en : '')).join('\n');
  expect(first).toMatch(/#\/lesson\/linux\./);
  expect(first).toMatch(/#\/lesson\/k8s-1\./);
  expect(first).toMatch(/вкладк/);
});

it('keeps the course vocabulary', () => {
  const all = JSON.stringify(M1_LESSONS) + JSON.stringify(M1_QUIZ);
  expect(all).not.toMatch(/Cozystack Certified/);
  expect(all).not.toMatch(/плоскост[ьи] управления/);
});
