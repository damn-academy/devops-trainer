// Module 10 «Машины клиентов» of the course «Оператор платформы Cozystack»:
// moving a customer's machine without stopping it, freeing a node for
// maintenance, the lab c2.drain-vms, machine preferences and Windows, and the
// module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { MIGRATION_QUIZ, vmMigration } from './l1-vm-migration';
import { MAINTENANCE_QUIZ, nodeMaintenance } from './l2-node-maintenance';
import { labDrainVms } from './lab-drain-vms';
import { PREFERENCES_QUIZ, vmPreferences } from './l4-vm-preferences';
import { M10_FINAL_QUIZ, m10Final } from './final';

export { M10_CONCEPTS } from './concepts';

export const M10_LESSONS: Lesson[] = [vmMigration, nodeMaintenance, labDrainVms, vmPreferences, m10Final];
export const M10_QUIZ: QuizItem[] = [...MIGRATION_QUIZ, ...MAINTENANCE_QUIZ, ...PREFERENCES_QUIZ, ...M10_FINAL_QUIZ];
export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Машины клиентов', 'Module 10. Customers’ virtual machines'),
  lessons: M10_LESSONS.map((l) => l.id),
};
