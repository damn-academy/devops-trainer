// Module 21 of csintro «Искусственный интеллект» (plan, module 21): AI as
// search with the game tree, machine learning with the perceptron, neural
// networks and overfitting, language models built from word pairs, the
// final quiz and the module exam. Collected by blocks/csintro/index.ts by
// the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { CHOICES_DOC } from './docs';
import { EXAM_M21, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M21_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-ai-search';
import { L2, L2_QUIZ } from './l2-machine-learning';
import { L3, L3_QUIZ } from './l3-neural-networks';
import { L4, L4_QUIZ } from './l4-language-models';
import { gametreeScene } from './models/gametree';
import { overfitScene } from './models/overfit';
import { perceptronScene } from './models/perceptron';
import { M21_TASK_LIST } from './tasks';

export const M21_LESSONS: Lesson[] = [L1, L2, L3, L4, FINAL];

export const M21_MODULE: CourseModule = {
  title: bi('Модуль 21. Искусственный интеллект', 'Module 21. Artificial intelligence'),
  lessons: M21_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m21',
};

export const M21_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M21_EXAMS: Exam[] = [EXAM_M21];

export const M21_TASKS: CsTask[] = M21_TASK_LIST;

export const M21_WIDGETS: WidgetReg[] = [];

export const M21_EXPLAINERS: ExplainerReg[] = [
  scene(gametreeScene, ['csintro.game-tree']),
  scene(perceptronScene, ['csintro.perceptron', 'csintro.weight', 'csintro.training-data']),
  scene(overfitScene, ['csintro.overfitting', 'csintro.generalization', 'csintro.neural-network']),
];

export const M21_DOCS: DocPage[] = [CHOICES_DOC];

export { M21_PLACEMENT };
