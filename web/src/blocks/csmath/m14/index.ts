// Module 14 «Матрицы как преобразования» (plan §5, module 14): six theory
// lessons, the problems book, the proof workshop, the lab «Метод Гаусса», the
// final lesson, the exam and four living models.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane } from '../shared';
import { areaModel } from './area';
import { bigPictureModel } from './big-picture';
import { eliminationModel } from './elimination';
import { M14_EXAM, M14_EXAMS } from './exam';
import { gridModel } from './grid';
import { L141, L142, L143 } from './lessons-1';
import { L144, L145, L146 } from './lessons-2';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS, PROOFS } from './practice';
import { M14_PROOFS } from './proofs';
import { M14_TASKS } from './tasks';

export const M14_LESSONS: Lesson[] = [L141, L142, L143, L144, L145, L146, PROBLEMS, PROOFS, LAB_LESSON, FINAL_LESSON];

export const M14_MODULE: CourseModule = {
  title: bi('Модуль 14. Матрицы как преобразования', 'Module 14. Matrices as maps'),
  lessons: M14_LESSONS.map((l) => l.id),
  exam: M14_EXAM.id,
};

export const M14_EXPLAINERS: ExplainerReg[] = [
  plane(gridModel, ['csmath.matrix', 'csmath.linear-map', 'csmath.matrix-vector', 'csmath.matrix-multiplication']),
  plane(eliminationModel, ['csmath.linear-system', 'csmath.gaussian-elimination']),
  plane(bigPictureModel, ['csmath.four-subspaces', 'csmath.null-space', 'csmath.column-space']),
  plane(areaModel, ['csmath.determinant']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M14_QUIZ: QuizItem[] = [];

export { M14_EXAMS, M14_PROOFS, M14_TASKS };
