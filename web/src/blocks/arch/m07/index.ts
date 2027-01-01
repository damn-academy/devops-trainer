// Module 7 «Числа и арифметика в железе» (plan §6, module 7). The circuits of
// the circuit editor are in logic-specs.ts, which the editor collects by file
// name. The carry wave model computes with the logic engine and loads it on
// first use (lazyEngineScene of module 6), so the course chunk does not carry
// the engine; the other models compute from arith.ts.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { scene } from '../m02/kit';
import { lazyEngineScene } from '../m06/formula';
import { M07_CONCEPTS } from './concepts';
import { M07_EXAMS } from './exam';
import { M07_LESSONS } from './lessons';
import { carryScene, CARRY_META } from './models/carry';
import { ieeeScene } from './models/ieee';
import { multiplierScene } from './models/multiplier';
import { odometerScene } from './models/odometer';
import { wheelScene } from './models/wheel';
import { M07_QUIZ } from './quiz';

export const M07_MODULE: CourseModule = {
  title: bi('Модуль 7. Числа и арифметика в железе', 'Module 7. Numbers and arithmetic in hardware'),
  lessons: M07_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m07',
};

export const M07_EXPLAINERS: ExplainerReg[] = [
  scene(odometerScene, ['arch.positional-binary', 'arch.hex', 'arch.word-width']),
  scene(wheelScene, ['arch.twos-complement', 'arch.unsigned-overflow', 'arch.flags']),
  lazyEngineScene({ ...CARRY_META, concepts: ['arch.ripple-carry', 'arch.carry-lookahead'] }, carryScene),
  scene(multiplierScene, ['arch.multiplier', 'arch.shifter']),
  scene(ieeeScene, ['arch.ieee754']),
];

export { M07_CONCEPTS, M07_EXAMS, M07_LESSONS, M07_QUIZ };
