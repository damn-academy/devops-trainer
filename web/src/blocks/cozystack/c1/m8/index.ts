// Module 8 «Виртуальные машины для сервиса» of the course «Cozystack для
// команд приложений»: a machine for the old program, the labs c1.billing-vm
// and c1.billing-external, changes to a machine and its availability, and the
// module test.

import { bi } from '../../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../../core/types';
import { VM_LEGACY_QUIZ, vmLegacy } from './l1-vm-legacy';
import { labBillingExternal, labBillingVm } from './labs';
import { VM_CHANGES_QUIZ, vmChanges } from './l3-vm-changes';
import { M8_FINAL_QUIZ, m8Final } from './final';

export { M8_CONCEPTS } from './concepts';

export const M8_LESSONS: Lesson[] = [vmLegacy, labBillingVm, vmChanges, labBillingExternal, m8Final];
export const M8_QUIZ: QuizItem[] = [...VM_LEGACY_QUIZ, ...VM_CHANGES_QUIZ, ...M8_FINAL_QUIZ];
export const M8_EXPLAINERS: ExplainerReg[] = [];
export const M8_MODULE: CourseModule = {
  title: bi('Модуль 8. Виртуальные машины для сервиса', 'Module 8. Virtual machines for a service'),
  lessons: M8_LESSONS.map((l) => l.id),
};
