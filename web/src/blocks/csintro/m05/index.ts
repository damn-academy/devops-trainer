// Module 5 of csintro «Программа как последовательность состояний» (plan,
// module 5): values and types, variables and the notional machine,
// branching, loops, off-by-one errors and debugging, two labs, the final
// quiz and the module exam. Collected by blocks/csintro/index.ts by the
// names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { EXAM_M05, EXAM_QUIZ, EXAM_TASKS } from './exam';
import { FINAL, FINAL_QUIZ } from './final';
import { L1, L1_QUIZ, L1_TASKS } from './l1-values';
import { L2, L2_QUIZ, L2_TASKS } from './l2-variables';
import { L3, L3_QUIZ, L3_TASKS } from './l3-branching';
import { L4, L4_QUIZ, L4_TASKS } from './l4-loops';
import { L5, L5_QUIZ, L5_TASKS } from './l5-debugging';
import { LAB_DEPOT, LAB_GUESS, LAB_TASKS } from './labs';
import { turnstileScene } from './turnstile';

export const M05_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB_DEPOT, LAB_GUESS, FINAL];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Программа как последовательность состояний', 'Module 5. A program as a sequence of states'),
  lessons: M05_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m05',
};

export const M05_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ, ...EXAM_QUIZ];

export const M05_EXAMS: Exam[] = [EXAM_M05];

export const M05_TASKS: CsTask[] = [...L1_TASKS, ...L2_TASKS, ...L3_TASKS, ...L4_TASKS, ...L5_TASKS, ...LAB_TASKS, ...EXAM_TASKS];

export const M05_EXPLAINERS: ExplainerReg[] = [scene(turnstileScene, ['csintro.while-loop', 'csintro.off-by-one'])];
