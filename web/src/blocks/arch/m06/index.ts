// Module 6 «Логика и булева алгебра» (plan §6, module 6). The circuits of the
// circuit editor are in logic-specs.ts, which the editor collects by file
// name. The models that compute with the logic engine load it on first use,
// so the course chunk does not carry the engine.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { scene } from '../m02/kit';
import { M06_CONCEPTS } from './concepts';
import { M06_EXAMS } from './exam';
import { lazyEngineScene } from './formula';
import { M06_LESSONS } from './lessons';
import { keysScene, KEYS_META } from './models/keys';
import { kmapScene } from './models/kmap';
import { raceScene, RACE_META } from './models/race';
import { scalesScene, SCALES_META } from './models/scales';
import { M06_QUIZ } from './quiz';

export const M06_MODULE: CourseModule = {
  title: bi('Модуль 6. Логика и булева алгебра', 'Module 6. Logic and Boolean algebra'),
  lessons: M06_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m06',
};

export const M06_EXPLAINERS: ExplainerReg[] = [
  lazyEngineScene({ ...KEYS_META, concepts: ['arch.truth-table', 'arch.not-and-or'] }, keysScene),
  lazyEngineScene({ ...SCALES_META, concepts: ['arch.boolean-algebra', 'arch.de-morgan'] }, scalesScene),
  scene(kmapScene, ['arch.karnaugh-map', 'arch.sum-of-products']),
  lazyEngineScene({ ...RACE_META, concepts: ['arch.glitch', 'arch.propagation-delay', 'arch.critical-path'] }, raceScene),
];

export { M06_CONCEPTS, M06_EXAMS, M06_LESSONS, M06_QUIZ };
