// Module 13 «Векторы и пространства» (plan §5, module 13): five theory
// lessons, the problems book, the lab «Векторы без библиотек», the final
// lesson, the exam, six living models and the interim level check of part 5.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane } from '../shared';
import { arrowModel } from './arrow';
import { M13_EXAM, M13_EXAMS } from './exam';
import { L131, L132, L133 } from './lessons-1';
import { L134, L135 } from './lessons-2';
import { paint3Model, paintModel } from './paint';
import { M13_PLACEMENT } from './placement';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS } from './practice';
import { M13_PROOFS } from './proofs';
import { shadowModel } from './shadow';
import { signalsModel } from './signals';
import { M13_TASKS } from './tasks';
import { unitBallsModel } from './unit-balls';

export const M13_LESSONS: Lesson[] = [L131, L132, L133, L134, L135, PROBLEMS, LAB_LESSON, FINAL_LESSON];

export const M13_MODULE: CourseModule = {
  title: bi('Модуль 13. Векторы и пространства', 'Module 13. Vectors and spaces'),
  lessons: M13_LESSONS.map((l) => l.id),
  exam: M13_EXAM.id,
};

export const M13_EXPLAINERS: ExplainerReg[] = [
  plane(arrowModel, ['csmath.vector', 'csmath.vector-ops', 'csmath.linear-combination']),
  plane(paintModel, ['csmath.linear-combination', 'csmath.span', 'csmath.linear-independence']),
  plane(paint3Model, ['csmath.linear-independence', 'csmath.span']),
  plane(shadowModel, ['csmath.dot-product', 'csmath.norm', 'csmath.angle-cosine']),
  plane(unitBallsModel, ['csmath.lp-norms']),
  plane(signalsModel, ['csmath.vector-space', 'csmath.subspace']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M13_QUIZ: QuizItem[] = [];

export { M13_EXAMS, M13_PLACEMENT, M13_PROOFS, M13_TASKS };
