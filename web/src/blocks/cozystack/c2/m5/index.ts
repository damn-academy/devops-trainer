// Module 5 «Каталог платформы» of the course «Оператор платформы Cozystack»:
// what customers see in the catalog and how an application leaves it, machine
// instance types and application presets, default disk images, deletion
// protection, the lab c2.catalog and the module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { CATALOG_QUIZ, catalog } from './l1-catalog';
import { TYPES_QUIZ, instanceTypes } from './l2-instance-types';
import { IMAGES_QUIZ, defaultImages } from './l3-default-images';
import { GUARD_QUIZ, deletionProtection } from './l4-deletion-protection';
import { labCatalog } from './lab-catalog';
import { M5_FINAL_QUIZ, m5Final } from './final';

export { M5_CONCEPTS } from './concepts';

export const M5_LESSONS: Lesson[] = [catalog, instanceTypes, defaultImages, deletionProtection, labCatalog, m5Final];
export const M5_QUIZ: QuizItem[] = [...CATALOG_QUIZ, ...TYPES_QUIZ, ...IMAGES_QUIZ, ...GUARD_QUIZ, ...M5_FINAL_QUIZ];
export const M5_MODULE: CourseModule = {
  title: bi('Модуль 5. Каталог платформы', 'Module 5. The platform catalog'),
  lessons: M5_LESSONS.map((l) => l.id),
};
