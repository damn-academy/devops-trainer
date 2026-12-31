// Module 3 «Множества, отношения и функции» of the course csmath (plan §5,
// module 3): six theory lessons, the problems book, the proof workshop, the
// closing lesson, the module exam and five living models.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { LESSON_PLAN } from '../concepts';
import { scene, type CsTask, type ProofCase } from '../shared';
import { arrowsScene } from './arrows';
import { diagonalScene } from './diagonal';
import { M03_EXAM, M03_EXAMS } from './exam';
import { hotelScene } from './hotel';
import { L31, L32, L33a } from './lessons-1';
import { L33b, L34, L35 } from './lessons-2';
import { FINAL, PROBLEMS, PROOFS_LESSON } from './practice';
import { M03_PROOFS as PROOFS } from './proofs';
import { relationScene } from './relation';
import { vennScene } from './venn';

export const M03_LESSONS: Lesson[] = [L31, L32, L33a, L33b, L34, L35, PROBLEMS, PROOFS_LESSON, FINAL];

export const M03_MODULE: CourseModule = {
  title: bi('Модуль 3. Множества, отношения и функции', 'Module 3. Sets, relations and functions'),
  lessons: LESSON_PLAN[3].map((s) => `csmath.${s}`),
  exam: M03_EXAM.id,
};

export const M03_QUIZ: QuizItem[] = [];
export { M03_EXAMS };
export const M03_EXPLAINERS: ExplainerReg[] = [
  scene(vennScene, ['csmath.set-operations']),
  scene(relationScene, ['csmath.relation', 'csmath.equivalence-relation', 'csmath.partial-order']),
  scene(arrowsScene, ['csmath.injection', 'csmath.surjection', 'csmath.bijection', 'csmath.inverse-function']),
  scene(hotelScene, ['csmath.countable', 'csmath.cardinality']),
  scene(diagonalScene, ['csmath.diagonal-argument']),
];
export const M03_TASKS: CsTask[] = [];
export const M03_PROOFS: ProofCase[] = PROOFS;
