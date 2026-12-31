// Module 15 «Ортогональность и наименьшие квадраты» (plan §5, module 15):
// four theory lessons, the problems book, the lab «Наименьшие квадраты», the
// final lesson, the exam and three living models. The plan gives the module
// no proof workshop.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane } from '../shared';
import { M15_EXAM, M15_EXAMS } from './exam';
import { gsModel } from './gram-schmidt';
import { L151, L152 } from './lessons-1';
import { L153, L154 } from './lessons-2';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS } from './practice';
import { M15_PROOFS } from './proofs';
import { shadowModel } from './shadow';
import { springsModel } from './springs';
import { M15_TASKS } from './tasks';

export const M15_LESSONS: Lesson[] = [L151, L152, L153, L154, PROBLEMS, LAB_LESSON, FINAL_LESSON];

export const M15_MODULE: CourseModule = {
  title: bi('Модуль 15. Ортогональность и наименьшие квадраты', 'Module 15. Orthogonality and least squares'),
  lessons: M15_LESSONS.map((l) => l.id),
  exam: M15_EXAM.id,
};

export const M15_EXPLAINERS: ExplainerReg[] = [
  plane(shadowModel, ['csmath.orthogonality', 'csmath.projection']),
  plane(springsModel, ['csmath.least-squares', 'csmath.normal-equations']),
  plane(gsModel, ['csmath.gram-schmidt', 'csmath.orthonormal-basis', 'csmath.qr']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M15_QUIZ: QuizItem[] = [];

export { M15_EXAMS, M15_PROOFS, M15_TASKS };
