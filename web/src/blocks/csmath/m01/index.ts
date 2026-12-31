// Module 1 «Логика высказываний и предикатов» (plan §5, module 1).

import { bi } from '../../../core/i18n';
import type { CourseModule } from '../../../core/types';
import { scene } from '../shared';
import { M01_EXAMS } from './exam';
import { gatesScene } from './gates';
import { M01_LESSONS } from './lessons';
import { M01_PLACEMENT } from './placement';
import { M01_PROOFS } from './proofs';
import { switchesScene } from './switches';
import { M01_TASKS } from './tasks';
import { wasonScene } from './wason';
import { worldScene } from './world';

export const M01_MODULE: CourseModule = {
  title: bi('Модуль 1. Логика высказываний и предикатов', 'Module 1. Propositional and predicate logic'),
  lessons: M01_LESSONS.map((l) => l.id),
  exam: 'csmath.exam.m01',
};

export { M01_EXAMS, M01_LESSONS, M01_PLACEMENT, M01_PROOFS, M01_TASKS };
export const M01_EXPLAINERS = [
  scene(switchesScene, ['csmath.connective', 'csmath.truth-table']),
  scene(wasonScene, ['csmath.implication']),
  scene(worldScene, ['csmath.quantifier', 'csmath.negation-rules']),
  scene(gatesScene, ['csmath.boolean-circuit', 'csmath.sat']),
];
