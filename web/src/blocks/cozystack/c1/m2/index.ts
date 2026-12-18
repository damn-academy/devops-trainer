// Module 2 «Заказ и изменение приложений» of the course «Cozystack для команд
// приложений» (design: ~/projects/damn-academy/cozystack/C1-DESIGN.ru.md): one
// object behind three doors, presets and instance types, changing a running
// application, deletion, an upgrade stuck on the quota and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { DOORS_QUIZ, threeDoors } from './l1-three-doors';
import { PRESETS_QUIZ, presets } from './l2-presets';
import { LAB_CHANGE_QUIZ, labChangeApp } from './lab-change';
import { DELETE_QUIZ, deleteLeftovers } from './l4-delete';
import { LAB_UPGRADE_QUIZ, labUpgradeQuota } from './lab-upgrade-quota';
import { M2_FINAL_QUIZ, m2Final } from './final';
import type { ExplainerReg } from '../../../../core/types';

export { M2_CONCEPTS } from './concepts';

export const M2_EXPLAINERS: ExplainerReg[] = [];
export const M2_LESSONS: Lesson[] = [threeDoors, presets, labChangeApp, deleteLeftovers, labUpgradeQuota, m2Final];
export const M2_QUIZ: QuizItem[] = [...DOORS_QUIZ, ...PRESETS_QUIZ, ...LAB_CHANGE_QUIZ, ...DELETE_QUIZ, ...LAB_UPGRADE_QUIZ, ...M2_FINAL_QUIZ];
export const M2_MODULE: CourseModule = {
  title: bi('Модуль 2. Заказ и изменение приложений', 'Module 2. Ordering and changing applications'),
  lessons: M2_LESSONS.map((l) => l.id),
};
