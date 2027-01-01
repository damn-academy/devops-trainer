// Module 20 of csintro «Языки и трансляция» (plan, module 20): syntax and
// semantics in four languages, the tokenizer and the recursive parser with
// the model «Разборщик», the interpreter and the compiler for the toy
// computer of module 17 together with CPython's bytecode, programming
// paradigms, the calculator lab, the final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { AST_DOC } from './docs';
import { EXAM_M20, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M20_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-syntax-semantics';
import { L2, L2_QUIZ } from './l2-parsing';
import { L3, L3_QUIZ } from './l3-compile-interpret';
import { L4, L4_QUIZ } from './l4-paradigms';
import { LAB } from './lab';
import { parserScene } from './models/parser';
import { M20_TASK_LIST } from './tasks';

export const M20_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];

export const M20_MODULE: CourseModule = {
  title: bi('Модуль 20. Языки и трансляция', 'Module 20. Languages and translation'),
  lessons: M20_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m20',
};

export const M20_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M20_EXAMS: Exam[] = [EXAM_M20];

export const M20_TASKS: CsTask[] = M20_TASK_LIST;

export const M20_WIDGETS: WidgetReg[] = [];

export const M20_EXPLAINERS: ExplainerReg[] = [scene(parserScene, ['csintro.tokenizer', 'csintro.grammar', 'csintro.parse-tree'])];

export const M20_DOCS: DocPage[] = [AST_DOC];

export { M20_PLACEMENT };
