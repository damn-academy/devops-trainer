// Module 4 of the course arch «МОП-транзистор и КМОП» (plan §6, module 4):
// the MOS structure and the threshold on the two-dimensional MOSFET solver of
// engine/semi/mosfet.ts, the drain current and the three regions, the CMOS
// inverter, NAND and NOR from transistors in the switch mode of the logic
// engine, power and the end of Dennard scaling, the three-dimensional gate,
// the lab with a gate library, the final quiz and the module exam. Collected
// by blocks/arch/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { planeExplainer } from '../../../engine/plane/model';
import { M04_CONCEPTS } from './concepts';
import { L1, L2, L3, L4, L5, L6 } from './lessons';
import { L1_QUIZ, L2_QUIZ, L3_QUIZ, L4_QUIZ, L5_QUIZ, L6_QUIZ } from './quiz';
import { FINAL, FINAL_QUIZ, LAB, LAB_QUIZ } from './final';
import { EXAM_M04, EXAM_QUIZ } from './exam';
import { drainModel, gateModel } from './models/flow';
import { inverterModel } from './models/inverter';
import { scalingModel } from './models/scaling';
import { gate3dModel } from './models/gate3d';

export const M04_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, LAB, FINAL];

export const M04_MODULE: CourseModule = {
  title: bi('Модуль 4. МОП-транзистор и КМОП', 'Module 4. The MOSFET and CMOS'),
  lessons: M04_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m04',
};

export const M04_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...L6_QUIZ, ...LAB_QUIZ, ...FINAL_QUIZ, ...EXAM_QUIZ];

export const M04_EXAMS: Exam[] = [EXAM_M04];

export const M04_EXPLAINERS: ExplainerReg[] = [gateModel, drainModel, inverterModel, scalingModel, gate3dModel].map((m) => planeExplainer(m as never));

export { M04_CONCEPTS };
