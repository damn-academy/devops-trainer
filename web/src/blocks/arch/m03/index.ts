// Module 3 of the course arch «Кремний, дырки и p-n-переход» (plan §6,
// module 3): the silicon crystal with its bonds, electrons and holes, doping,
// the p-n junction on a drift-diffusion solver, the diode and the LED in a
// circuit, the lab with the diode characteristic, the final quiz and the
// module exam. Collected by blocks/arch/index.ts by the names of these
// exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { planeExplainer } from '../../../engine/plane/model';
import { M03_CONCEPTS } from './concepts';
import { BANDS_LABEL, L1, L1_QUIZ } from './l1-crystal';
import { DOPING_MATCH, L2, L2_QUIZ } from './l2-doping';
import { CONTACT_ORDER, JUNCTION_LABEL, L3, L3_QUIZ } from './l3-junction';
import { L4, L4_QUIZ } from './l4-diode';
import { LAB, LAB_QUIZ } from './lab';
import { FINAL, FINAL_QUIZ } from './final';
import { EXAM_M03, EXAM_QUIZ } from './exam';
import { brushModel } from './models/brush';
import { bandsModel, crystalModel } from './models/crystal';
import { junctionModel } from './models/junction';

export const M03_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Кремний, дырки и p-n-переход', 'Module 3. Silicon, holes and the p-n junction'),
  lessons: M03_LESSONS.map((l) => l.id),
  exam: 'arch.exam.m03',
};

export const M03_QUIZ: QuizItem[] = [...L1_QUIZ, BANDS_LABEL, DOPING_MATCH, ...L2_QUIZ, CONTACT_ORDER, ...L3_QUIZ, JUNCTION_LABEL, ...L4_QUIZ, ...LAB_QUIZ, ...FINAL_QUIZ, ...EXAM_QUIZ];

export const M03_EXAMS: Exam[] = [EXAM_M03];

export const M03_EXPLAINERS: ExplainerReg[] = [crystalModel, bandsModel, brushModel, junctionModel].map((m) => planeExplainer(m as never));

export { M03_CONCEPTS };
