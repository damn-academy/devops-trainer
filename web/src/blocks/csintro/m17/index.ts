// Module 17 of csintro «Как устроен компьютер» (plan, module 17): the
// program in memory with the history from ENIAC to EDSAC, the processor's
// cycle on the toy computer of engine/machine, the way from Python to the
// machine through `dis`, the memory hierarchy as a warehouse with shelves,
// the final quiz and the module exam. The exams of modules 17 and 18 use
// the widget csintro.exam-sys of this folder.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { LOADP_DOC } from './docs';
import { EXAM_M17, EXAM_QUIZ } from './exam';
import { sysExamWidget } from './exam-widget';
import { FINAL, FINAL_QUIZ, M17_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-stored-program';
import { L2, L2_QUIZ } from './l2-fetch-execute';
import { L3, L3_QUIZ } from './l3-python-to-machine';
import { L4, L4_QUIZ } from './l4-memory-hierarchy';
import { shelfScene } from './models/shelf';
import { machineTour } from './models/tour';
import { COUNT_HITS, DIS_PLAY, ORDER_TIME } from './tasks';

export const M17_LESSONS: Lesson[] = [L1, L2, L3, L4, FINAL];

export const M17_MODULE: CourseModule = {
  title: bi('Модуль 17. Как устроен компьютер', 'Module 17. How a computer works'),
  lessons: M17_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m17',
};

export const M17_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M17_EXAMS: Exam[] = [EXAM_M17];

export const M17_TASKS: CsTask[] = [DIS_PLAY, COUNT_HITS, ORDER_TIME];

export const M17_WIDGETS: WidgetReg[] = [machineTour, sysExamWidget];

export const M17_EXPLAINERS: ExplainerReg[] = [scene(shelfScene, ['csintro.cache', 'csintro.memory-hierarchy'])];

export const M17_DOCS: DocPage[] = [LOADP_DOC];

export { M17_PLACEMENT };
