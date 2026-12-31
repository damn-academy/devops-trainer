// Module 8 «Данные: строки, списки, словари и ссылки» of csintro (plan:
// foundations/intro/COURSE-PLAN.ru.md, module 8): strings, indices and
// slices, lists and objects, references and aliasing, tuples and
// dictionaries, nested data and files, the stock lab, the final quiz and the
// exam. Collected by blocks/csintro/index.ts by the names of these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene, type CsTask } from '../shared';
import { M08_DOCS } from './docs';
import { EXAM_CODE, M08_EXAM } from './exam';
import { M08_CORE_LESSONS, M08_FINAL, M08_LAB } from './lessons';
import { boxesScene } from './models/boxes';
import { rulerScene } from './models/ruler';
import { M08_PLACEMENT, M08_QUIZ_ITEMS } from './quiz';
import { M08_TASK_LIST } from './tasks';

export const M08_LESSONS: Lesson[] = [...M08_CORE_LESSONS, M08_LAB, M08_FINAL];

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Данные: строки, списки, словари и ссылки', 'Module 8. Data: strings, lists, dictionaries and references'),
  lessons: M08_LESSONS.map((l) => l.id),
  exam: M08_EXAM.id,
};

export const M08_QUIZ: QuizItem[] = M08_QUIZ_ITEMS;
export const M08_EXAMS: Exam[] = [M08_EXAM];
export const M08_TASKS: CsTask[] = [...M08_TASK_LIST, ...EXAM_CODE];
export const M08_EXPLAINERS: ExplainerReg[] = [
  scene(rulerScene, ['csintro.index', 'csintro.slice']),
  scene(boxesScene, ['csintro.reference', 'csintro.aliasing', 'csintro.heap-object']),
];

export { M08_DOCS, M08_PLACEMENT };
