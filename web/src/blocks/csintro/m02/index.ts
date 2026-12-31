// Module 2 «Биты и числа» of csintro (plan: foundations/intro/COURSE-PLAN.ru.md,
// module 2): the bit and the byte, positional and binary notation with
// Leibniz, hexadecimal, addition and overflow with Ariane 5, two's
// complement, bitwise operations, the weather station lab, the final quiz
// and the module exam. Collected by blocks/csintro/index.ts by the names of
// these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M02, EXAM_TASKS } from './exam';
import { M02_LESSON_LIST } from './lessons';
import { columnScene } from './models/column';
import { lampsScene } from './models/lamps';
import { odometerScene } from './models/odometer';
import { ringScene } from './models/ring';
import { M02_EXAM_QUIZ, M02_PLACEMENT, M02_QUIZ_ITEMS } from './quiz';
import { LESSON_TASKS } from './tasks';

export const M02_LESSONS: Lesson[] = M02_LESSON_LIST;

export const M02_MODULE: CourseModule = {
  title: bi('Модуль 2. Биты и числа', 'Module 2. Bits and numbers'),
  lessons: M02_LESSONS.map((l) => l.id),
  exam: EXAM_M02.id,
};

export const M02_QUIZ: QuizItem[] = [...M02_QUIZ_ITEMS, ...M02_EXAM_QUIZ];
export const M02_EXAMS: Exam[] = [EXAM_M02];
export const M02_TASKS: CsTask[] = [...LESSON_TASKS, ...EXAM_TASKS];
export const M02_EXPLAINERS: ExplainerReg[] = [
  scene(lampsScene, ['csintro.bit', 'csintro.byte']),
  scene(odometerScene, ['csintro.positional-notation', 'csintro.binary', 'csintro.hexadecimal']),
  scene(columnScene, ['csintro.binary-addition', 'csintro.carry', 'csintro.overflow']),
  scene(ringScene, ['csintro.twos-complement']),
];
export { M02_PLACEMENT };
