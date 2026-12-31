// Module 16 «Собственные векторы, SVD и главные компоненты» (plan §5, module
// 16), the lessons built in this wave: «Собственные векторы и собственные
// значения», «Симметричные матрицы и спектральная теорема», «Положительная
// определённость и квадратичные формы», «SVD» and «Число обусловленности и
// численная устойчивость», with five living models. Lessons 16.2, 16.3 and
// 16.6, the problems book, the proof workshop, the lab and the exam need
// modules 9, 10 and 12 and come in a later wave, so the module lists only
// the built lessons in planned order and has no exam yet; the course test
// allows this for module 16 only.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane } from '../shared';
import { bowlModel } from './bowl';
import { compressModel } from './compress';
import { eigenModel } from './eigen-grid';
import { ellipseModel } from './ellipse';
import { L161, L164A, L164B } from './lessons-1';
import { L165, L167 } from './lessons-2';
import { nearModel } from './near-parallel';
import { M16_PROOFS } from './proofs';

export const M16_LESSONS: Lesson[] = [L161, L164A, L164B, L165, L167];

export const M16_MODULE: CourseModule = {
  title: bi('Модуль 16. Собственные векторы, SVD и главные компоненты', 'Module 16. Eigenvectors, SVD and principal components'),
  lessons: M16_LESSONS.map((l) => l.id),
};

export const M16_EXPLAINERS: ExplainerReg[] = [
  plane(eigenModel, ['csmath.eigenvector', 'csmath.eigenvalue', 'csmath.symmetric-matrix', 'csmath.spectral-theorem']),
  plane(bowlModel, ['csmath.quadratic-form', 'csmath.positive-definite']),
  plane(ellipseModel, ['csmath.svd']),
  plane(compressModel, ['csmath.svd', 'csmath.low-rank-approx']),
  plane(nearModel, ['csmath.condition-number', 'csmath.numerical-stability']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M16_QUIZ: QuizItem[] = [];

export { M16_PROOFS };
