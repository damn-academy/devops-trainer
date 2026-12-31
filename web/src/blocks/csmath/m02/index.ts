// Module 2 «Что такое доказательство» (plan §5, module 2).

import { bi } from '../../../core/i18n';
import type { CourseModule } from '../../../core/types';
import { plane, scene } from '../shared';
import { descentScene } from './descent';
import { M02_EXAMS } from './exam';
import { hunterModel } from './hunter';
import { M02_LESSONS } from './lessons';
import { mirrorScene } from './mirror';
import { M02_PROOFS } from './proofs';

export const M02_MODULE: CourseModule = {
  title: bi('Модуль 2. Что такое доказательство', 'Module 2. What a proof is'),
  lessons: M02_LESSONS.map((l) => l.id),
  exam: 'csmath.exam.m02',
};

export { M02_EXAMS, M02_LESSONS, M02_PROOFS };
export const M02_EXPLAINERS = [
  scene(mirrorScene, ['csmath.contrapositive']),
  scene(descentScene, ['csmath.contradiction-proof']),
  plane(hunterModel, ['csmath.counterexample']),
];
