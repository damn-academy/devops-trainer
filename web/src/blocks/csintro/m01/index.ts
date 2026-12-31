// Module 1 «Первая программа и что такое вычисление» (plan §5, module 1).

import { bi } from '../../../core/i18n';
import type { CourseModule } from '../../../core/types';
import { scene } from '../shared';
import { M01_EXAMS } from './exam';
import { M01_LESSONS } from './lessons';
import { machineScene } from './machine';
import { mapScene } from './map';
import { M01_PLACEMENT, M01_QUIZ } from './quiz';
import { M01_TASKS } from './tasks';

export const M01_MODULE: CourseModule = {
  title: bi('Модуль 1. Первая программа и что такое вычисление', 'Module 1. The first program and what computation is'),
  lessons: M01_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m01',
};

export { M01_EXAMS, M01_LESSONS, M01_PLACEMENT, M01_QUIZ, M01_TASKS };
export const M01_EXPLAINERS = [scene(machineScene, ['csintro.computation']), scene(mapScene)];
