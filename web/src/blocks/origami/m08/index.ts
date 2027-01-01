// Module 8 «Модульные многогранники»: lessons, quiz bank, exam, concepts,
// sources and the live model `origami.m08.solids`. The package's models (the
// `modular` category except the kusudamas of module 3) and units are listed in
// models.ts. The course index blocks/origami/index.ts appends each of these
// lists with one line.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { lazyWidget } from '../../../engine/v86/lazy';
import { EXAM_M08 } from './exam';
import { FINAL, FINAL_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-platonic';
import { L2, L2_QUIZ } from './l2-euler';
import { L3, L3_QUIZ } from './l3-business-card';
import { L4, L4_QUIZ } from './l4-three-colouring';
import { L5, L5_QUIZ } from './l5-stellation';
import { M08_LABS } from './labs';

export { M08_CONCEPTS } from './concepts';
export { M08_SOURCES } from './sources';

export const M08_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, ...M08_LABS, FINAL];
export const M08_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ];
export const M08_EXAMS: Exam[] = [EXAM_M08];

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Модульные многогранники', 'Module 8. Modular polyhedra'),
  lessons: M08_LESSONS.map((l) => l.id),
  exam: EXAM_M08.id,
};

export const M08_WIDGETS: WidgetReg[] = [lazyWidget('origami.m08.solids', async () => (await import('./solids/widget')).mountSolids)];
