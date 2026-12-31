// Module 14 of csintro «Машина Тьюринга и автоматы» (plan, module 14): the
// finite automaton, the Turing machine with Turing's first machine, practice
// in programming machines, the universal machine with the cellular automaton
// scene, the Church–Turing thesis, the machine builder lab, the final quiz
// and the module exam. The machines run in the tm engine (engine/tm); the
// exams of modules 14–16 use the mixed exam widget of this folder.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { RECOGNIZABLE_DOC, TWO_TAPES_DOC } from './docs';
import { EXAM_M14, EXAM_QUIZ } from './exam';
import { examWidget } from './exam-widget';
import { FINAL, FINAL_QUIZ, M14_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ, RE_PLAY } from './l1-finite-automaton';
import { L2, L2_QUIZ } from './l2-turing-machine';
import { L3, L3_QUIZ } from './l3-tm-programming';
import { L4, L4_QUIZ, PY_UTM } from './l4-universal-machine';
import { L5, L5_QUIZ } from './l5-church-turing';
import { LAB } from './lab';
import { cellularScene } from './models/cellular';

export const M14_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB, FINAL];

export const M14_MODULE: CourseModule = {
  title: bi('Модуль 14. Машина Тьюринга и автоматы', 'Module 14. The Turing machine and automata'),
  lessons: M14_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m14',
};

export const M14_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M14_EXAMS: Exam[] = [EXAM_M14];

export const M14_TASKS: CsTask[] = [RE_PLAY, PY_UTM];

export const M14_WIDGETS: WidgetReg[] = [examWidget];

export const M14_EXPLAINERS: ExplainerReg[] = [scene(cellularScene, ['csintro.cellular-automaton'])];

export const M14_DOCS: DocPage[] = [TWO_TAPES_DOC, RECOGNIZABLE_DOC];

export { M14_PLACEMENT };
