// The final project and the final exam of csintro (plan §7): the opening
// lesson of the project, the four project lessons (project-layer.ts checks
// their goals) and, as the module exam, the final exam `csintro.exam.final`
// of exams/final.ts. Collected by blocks/csintro/index.ts by the names of
// these exports.

import { bi } from '../../../core/i18n';
import type { CourseModule, Lesson } from '../../../core/types';
import type { CsTask } from '../shared';
import { M24_LESSON_LIST } from './lessons';
import { ARCHIVE, ROUTER, SEARCH, TURING } from './tasks';

export const M24_LESSONS: Lesson[] = M24_LESSON_LIST;

export const M24_MODULE: CourseModule = {
  title: bi('Итоговый проект и итоговый экзамен', 'Final project and final exam'),
  lessons: M24_LESSONS.map((l) => l.id),
  exam: 'csintro.exam.final',
  chooseOne: true,
};

/** The project editors with hidden tests; the look editors need the map file and the library module, and tests/csintro-m24-project.test.ts runs them. */
export const M24_TASKS: CsTask[] = [ROUTER, ARCHIVE, TURING, SEARCH];
