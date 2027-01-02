// Module 10 «Язык машины: система команд RISC-V» (plan §6, module 10). The
// living models run their programs on the rvlab engine, which loads on first
// use (rv.ts); the program tasks, the hand-encoding task and the compiler
// output load with their widgets (widgets.ts), so the course chunk carries
// only the texts and the registrations.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg } from '../../../core/types';
import { M10_CONCEPTS } from './concepts';
import { M10_EXAMS } from './exam';
import { M10_LESSONS } from './lessons';
import { decodeScene, DECODE_META } from './models/decode';
import { stackScene, STACK_META } from './models/stack';
import { storedScene, STORED_META } from './models/stored';
import { M10_QUIZ } from './quiz';
import { lazyRvScene } from './rv';
import { M10_WIDGETS } from './widgets';

export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Язык машины: система команд RISC-V', 'Module 10. The language of the machine: the RISC-V instruction set'),
  lessons: M10_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m10',
};

export const M10_EXPLAINERS: ExplainerReg[] = [
  lazyRvScene({ ...STORED_META, concepts: ['arch.stored-program', 'arch.pc', 'arch.von-neumann-bottleneck'] }, storedScene),
  lazyRvScene({ ...DECODE_META, concepts: ['arch.instruction-format', 'arch.immediate', 'arch.machine-code'] }, decodeScene),
  lazyRvScene({ ...STACK_META, concepts: ['arch.stack', 'arch.calling-convention'] }, stackScene),
];

export { M10_CONCEPTS, M10_EXAMS, M10_LESSONS, M10_QUIZ, M10_WIDGETS };
