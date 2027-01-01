// Module 5 of the course arch «Как делают чипы: от песка до EUV» (plan §6,
// module 5): sand, the wafer and the cleanroom; photolithography on the
// model «Фабрика в разрезе»; the Rayleigh limit on the model «Литограф»;
// the EUV source and High-NA; yield and die cost on the model «Пластина»;
// the lab that takes a transistor through the fab; the final quiz and the
// module exam. Collected by blocks/arch/index.ts by the names of these
// exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../m02/kit';
import { M05_CONCEPTS } from './concepts';
import { L1, L1_QUIZ } from './l1-wafer';
import { L2, L2_QUIZ } from './l2-litho';
import { L3, L3_QUIZ } from './l3-rayleigh';
import { L4, L4_QUIZ } from './l4-euv';
import { L5, L5_QUIZ } from './l5-yield';
import { LAB, LAB_QUIZ } from './lab';
import { FINAL, FINAL_QUIZ } from './final';
import { EXAM_M05, EXAM_QUIZ } from './exam';
import { FAB_LAB, FAB_LESSON } from './models/fab';
import { lithoScene } from './models/litho';
import { euvScene } from './models/euv';
import { WAFER_MODEL } from './models/wafer';
import { taskExplainer } from './models/util';

export const M05_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB, FINAL];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Как делают чипы: от песка до EUV', 'Module 5. How chips are made: from sand to EUV'),
  lessons: M05_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m05',
};

export const M05_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...LAB_QUIZ, ...FINAL_QUIZ, ...EXAM_QUIZ];

export const M05_EXAMS: Exam[] = [EXAM_M05];

export const M05_EXPLAINERS: ExplainerReg[] = [
  taskExplainer(FAB_LESSON),
  taskExplainer(FAB_LAB),
  scene(lithoScene, ['arch.rayleigh', 'arch.immersion-litho', 'arch.multipatterning']),
  scene(euvScene, ['arch.euv']),
  taskExplainer(WAFER_MODEL),
];

export { M05_CONCEPTS };
