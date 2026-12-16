// Module 2 of «Cozystack для команд приложений» (ordering and changing
// applications): the module shape and the order of its lessons.

import { expect, it } from 'vitest';
import { M2_CONCEPTS, M2_EXPLAINERS, M2_LESSONS, M2_MODULE, M2_QUIZ } from '../src/blocks/cozystack/c1/m2';
import { checkModule } from './cozystack-c1-shape';

/** Labs of this module drafted in c1/labs/*.draft.md; phase 2 registers them and empties this list. */
export const PENDING_C1_LABS = ['c1.change-app', 'c1.upgrade-quota'] as const;

checkModule('C1 module 2', M2_LESSONS, M2_CONCEPTS, M2_QUIZ, { 'cozystack-app-teams.lab-change-app': 'c1.change-app', 'cozystack-app-teams.lab-upgrade-quota': 'c1.upgrade-quota' }, 'cozystack-app-teams.m2-final', PENDING_C1_LABS);

it('lists the module 2 lessons in order', () => {
  expect(M2_MODULE.lessons).toEqual(['cozystack-app-teams.three-doors', 'cozystack-app-teams.presets-resources', 'cozystack-app-teams.lab-change-app', 'cozystack-app-teams.delete-leftovers', 'cozystack-app-teams.lab-upgrade-quota', 'cozystack-app-teams.m2-final']);
  expect(M2_MODULE.title.ru).toBe('Модуль 2. Заказ и изменение приложений');
  expect(M2_EXPLAINERS).toEqual([]);
});
