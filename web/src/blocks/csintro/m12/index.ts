// Module 12 of csintro «Графы и поиск» (plan, module 12): graphs and Euler's
// bridges, breadth-first and depth-first search, Dijkstra's algorithm and A*
// on the graph search model with the learner's own function replayed, the
// tram lab, the final quiz and the module exam.
// Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, DocPage, Exam, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import type { CsTask } from '../shared';
import { HEAPQ_DOC } from './docs';
import { EXAM_M12, EXAM_QUIZ } from './exam';
import { FINAL, FINAL_QUIZ, M12_PLACEMENT, PLACEMENT_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-graphs';
import { L2, L2_QUIZ } from './l2-bfs';
import { L3, L3_QUIZ } from './l3-dfs';
import { L4, L4_QUIZ } from './l4-dijkstra';
import { L5, L5_QUIZ } from './l5-a-star';
import { LAB } from './lab';
import { bridgesWidget } from './models/bridges';
import { graphSearchWidget } from './models/graphsearch';
import { M12_TASK_LIST } from './tasks';

export const M12_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, LAB, FINAL];

export const M12_MODULE: CourseModule = {
  title: bi('Модуль 12. Графы и поиск', 'Module 12. Graphs and search'),
  lessons: M12_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.m12',
};

export const M12_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ, ...PLACEMENT_QUIZ, ...EXAM_QUIZ];

export const M12_EXAMS: Exam[] = [EXAM_M12];

export const M12_TASKS: CsTask[] = M12_TASK_LIST;

export const M12_WIDGETS: WidgetReg[] = [graphSearchWidget, bridgesWidget];

export const M12_EXPLAINERS: ExplainerReg[] = [];

export const M12_DOCS: DocPage[] = [HEAPQ_DOC];

export { M12_PLACEMENT };
