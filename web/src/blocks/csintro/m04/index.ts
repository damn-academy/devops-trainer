// Module 4 of csintro «Логика: от Буля к Шеннону» (plan, module 4): Boolean
// values and truth tables, Boole's algebra and De Morgan's laws, relays and
// logic gates after Shannon, the adder, the light lab, the final quiz and
// the module exam. Collected by blocks/csintro/index.ts by the names of
// these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M04, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M04_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-boolean';
import { L2, L2_QUIZ } from './l2-algebra';
import { L3, L3_QUIZ } from './l3-gates';
import { L4, L4_QUIZ } from './l4-adder';
import { LAB } from './lab';
import { gatesWidget } from './models/gates';
import { relayScene } from './models/relay';
import { simplifierScene } from './models/simplifier';
import { switchesScene } from './models/switches';
import { M04_TASK_LIST } from './tasks';

export const M04_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M04_MODULE: CourseModule = {
  title: bi('Модуль 4. Логика: от Буля к Шеннону', 'Module 4. Logic: from Boole to Shannon'),
  lessons: M04_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m04',
};

export const M04_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M04_EXAMS: Exam[] = [EXAM_M04];

export const M04_TASKS: CsTask[] = M04_TASK_LIST;

export const M04_EXPLAINERS: ExplainerReg[] = [
  scene(switchesScene, ['csintro.and-or-not', 'csintro.truth-table']),
  scene(simplifierScene, ['csintro.boolean-algebra-laws', 'csintro.de-morgan']),
  scene(relayScene, ['csintro.relay-switching']),
];

export const M04_WIDGETS: WidgetReg[] = [gatesWidget];

export { M04_PLACEMENT };
