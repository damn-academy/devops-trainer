// Module 11 of csintro «Структуры данных» (plan, module 11): abstract data
// types with the memory street, stacks and queues with the pile and the
// belt, hash tables with the hash cabinet, search trees, heaps (plus), the
// warehouse lab, the final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { DICT_DOC } from './docs';
import { EXAM_M11, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M11_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-adt';
import { L2, L2_QUIZ } from './l2-stack-queue';
import { L3, L3_QUIZ } from './l3-hash-table';
import { L4, L4_QUIZ } from './l4-bst';
import { L5, L5_QUIZ } from './l5-heap';
import { LAB } from './lab';
import { bstScene } from './models/bst';
import { hashcabWidget } from './models/hashcab';
import { heapScene } from './models/heap';
import { stackbeltWidget } from './models/stackbelt';
import { streetScene } from './models/street';
import { M11_TASK_LIST } from './tasks';

export const M11_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB, FINAL];

export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. Структуры данных', 'Module 11. Data structures'),
  lessons: M11_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m11',
};

export const M11_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M11_EXAMS: Exam[] = [EXAM_M11];

export const M11_TASKS: CsTask[] = M11_TASK_LIST;

export const M11_WIDGETS: WidgetReg[] = [stackbeltWidget, hashcabWidget];

export const M11_EXPLAINERS: ExplainerReg[] = [
  scene(streetScene, ['csintro.array', 'csintro.linked-list']),
  scene(bstScene, ['csintro.binary-search-tree']),
  scene(heapScene, ['csintro.heap', 'csintro.priority-queue']),
];

export const M11_DOCS: DocPage[] = [DICT_DOC];

export { M11_PLACEMENT };
