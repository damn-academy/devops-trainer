// Module 5 «Делимость, простые числа и алгоритм Евклида» (plan §5, module 5):
// five theory lessons, the problems book, the proof workshop, the lab
// «Алгоритм Евклида и коэффициенты Безу», the final lesson, the exam and five
// living models. blocks/csmath/index.ts collects these exports by their
// suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane, scene } from '../shared';
import { M05_EXAM, M05_EXAMS } from './exam';
import { jugsScene } from './jugs';
import { EUCLID, REMAINDERS } from './l1-euclid';
import { BEZOUT, DISTRIBUTION, FACTORIZATION } from './l2-primes';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { primeCountModel } from './prime-count';
import { M05_PROOFS } from './proofs';
import { ribbonScene } from './ribbon';
import { sieveScene } from './sieve';
import { squaresScene } from './squares';
import { M05_TASKS } from './tasks';

export const M05_LESSONS: Lesson[] = [REMAINDERS, EUCLID, BEZOUT, FACTORIZATION, DISTRIBUTION, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M05_MODULE: CourseModule = {
  title: bi('Модуль 5. Делимость, простые числа и алгоритм Евклида', 'Module 5. Divisibility, primes and the Euclidean algorithm'),
  lessons: M05_LESSONS.map((l) => l.id),
  exam: M05_EXAM.id,
};

export const M05_EXPLAINERS: ExplainerReg[] = [
  scene(ribbonScene, ['csmath.division-theorem']),
  scene(squaresScene, ['csmath.gcd', 'csmath.euclid-algorithm']),
  scene(jugsScene, ['csmath.bezout']),
  scene(sieveScene, ['csmath.sieve']),
  plane(primeCountModel, ['csmath.prime-distribution']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M05_QUIZ: QuizItem[] = [];

export { M05_EXAMS, M05_PROOFS, M05_TASKS };
