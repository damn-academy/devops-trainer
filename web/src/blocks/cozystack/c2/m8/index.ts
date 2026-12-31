// Module 8 «Ёмкость» of the course «Оператор платформы Cozystack»: what the
// nodes are taken by, machine types and the real load, the simulator lab
// c2.capacity and the module test (C2-DESIGN «Модуль 8»).

import { bi } from '../../../../core/i18n';
import type { CourseModule, Lesson, QuizItem } from '../../../../core/types';
import { NODE_LOAD_QUIZ, nodeLoad } from './l1-node-load';
import { INSTANCE_LOAD_QUIZ, instanceLoad } from './l2-instance-load';
import { labCapacity } from './lab-capacity';
import { M8_FINAL_QUIZ, m8Final } from './final';

export { M8_CONCEPTS } from './concepts';

export const M8_LESSONS: Lesson[] = [nodeLoad, instanceLoad, labCapacity, m8Final];
export const M8_QUIZ: QuizItem[] = [...NODE_LOAD_QUIZ, ...INSTANCE_LOAD_QUIZ, ...M8_FINAL_QUIZ];
export const M8_MODULE: CourseModule = {
  title: bi('Модуль 8. Ёмкость', 'Module 8. Capacity'),
  lessons: M8_LESSONS.map((l) => l.id),
};
