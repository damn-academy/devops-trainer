// Module 8 «Память из обратной связи: триггеры, такт, автоматы» (plan §6,
// module 8). The circuits of the circuit editor are in logic-specs.ts, which
// the editor collects by file name. The models compute with the logic engine
// and load it on first use (engine.ts), so the course chunk does not carry
// the simulators.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { M08_CONCEPTS } from './concepts';
import { engineScene } from './engine';
import { M08_EXAMS } from './exam';
import { M08_LESSONS } from './lessons';
import { EDGE_META, OVERCLOCK_META, PALM_META, RS_META, SRAM_META } from './meta';
import { M08_QUIZ } from './quiz';

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Память из обратной связи: триггеры, такт, автоматы', 'Module 8. Memory from feedback: flip-flops, the clock, state machines'),
  lessons: M08_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m08',
};

export const M08_EXPLAINERS: ExplainerReg[] = [
  engineScene({ ...RS_META, concepts: ['arch.sr-latch', 'arch.feedback', 'arch.metastability'] }, async () => (await import('./models/rs')).rsScene),
  engineScene({ ...EDGE_META, concepts: ['arch.d-flip-flop', 'arch.setup-hold'] }, async () => (await import('./models/edge')).edgeScene),
  engineScene({ ...PALM_META, concepts: ['arch.fsm', 'arch.state-diagram'] }, async () => (await import('./models/palm')).palmScene),
  engineScene({ ...SRAM_META, concepts: ['arch.sram-cell'] }, async () => (await import('./models/sram')).sramScene),
  engineScene({ ...OVERCLOCK_META, concepts: ['arch.max-frequency', 'arch.clock-skew'] }, async () => (await import('./models/overclock')).overclockScene),
];

export { M08_CONCEPTS, M08_EXAMS, M08_LESSONS, M08_QUIZ };
