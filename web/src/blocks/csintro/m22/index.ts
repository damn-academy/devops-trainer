// Module 22 of csintro «Данные и безопасность» (plan, module 22): databases
// and SQL on the library of Bregenz-on-Lethe, cryptographic hashes and
// salted passwords, ciphers, key exchange and public keys, the final quiz
// and the module exam. Collected by blocks/csintro/index.ts by the names of
// these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { SECRETS_DOC } from './docs';
import { EXAM_M22, EXAM_QUIZ } from './exam';
import { m22ExamWidget } from './exam-widget';
import { FINAL, FINAL_QUIZ, M22_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-databases';
import { L2, L2_QUIZ } from './l2-crypto-hash';
import { L3, L3_QUIZ } from './l3-public-key';
import { avalancheScene } from './models/avalanche';
import { paintScene } from './models/paint';
import { sqlWidget } from './sql-widget';
import { M22_TASK_LIST } from './tasks';

export const M22_LESSONS: Lesson[] = [L1, L2, L3, FINAL];

export const M22_MODULE: CourseModule = {
  title: bi('Модуль 22. Данные и безопасность', 'Module 22. Data and security'),
  lessons: M22_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m22',
};

export const M22_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M22_EXAMS: Exam[] = [EXAM_M22];

export const M22_TASKS: CsTask[] = M22_TASK_LIST;

export const M22_WIDGETS: WidgetReg[] = [sqlWidget, m22ExamWidget];

export const M22_EXPLAINERS: ExplainerReg[] = [
  scene(avalancheScene, ['csintro.cryptographic-hash']),
  scene(paintScene, ['csintro.public-key']),
];

export const M22_DOCS: DocPage[] = [SECRETS_DOC];

export { M22_PLACEMENT };
