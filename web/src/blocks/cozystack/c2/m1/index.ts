// Module 1 «Как собрана платформа» of the course «Оператор платформы
// Cozystack» (design: ~/projects/damn-academy/cozystack/C2-DESIGN.ru.md):
// packages, sources and variants, how a package becomes HelmReleases, an
// application's path from the ApplicationDefinition to the pods, a package
// that is not ready, the labs c2.trace-app and c2.stuck-package and the test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { PACKAGES_QUIZ, packages } from './l1-packages';
import { HR_QUIZ, packageHelmRelease } from './l2-package-helmrelease';
import { APPDEF_QUIZ, appdefToPods } from './l3-appdef-to-pods';
import { labTraceApp } from './lab-trace-app';
import { NOT_READY_QUIZ, notReady } from './l5-not-ready';
import { labStuckPackage } from './lab-stuck-package';
import { M1_FINAL_QUIZ, m1Final } from './final';

export { M1_CONCEPTS } from './concepts';
export { M1_EXPLAINERS } from './explainers';

export const M1_LESSONS: Lesson[] = [packages, packageHelmRelease, appdefToPods, labTraceApp, notReady, labStuckPackage, m1Final];
export const M1_QUIZ: QuizItem[] = [...PACKAGES_QUIZ, ...HR_QUIZ, ...APPDEF_QUIZ, ...NOT_READY_QUIZ, ...M1_FINAL_QUIZ];
export const M1_MODULE: CourseModule = {
  title: bi('Модуль 1. Как собрана платформа', 'Module 1. How the platform is built'),
  lessons: M1_LESSONS.map((l) => l.id),
};
