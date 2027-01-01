// Module 6 «Модулярная арифметика» (plan §5, module 6): six theory lessons,
// the problems book, the proof workshop, the lab «Быстрое возведение в
// степень и китайская теорема», the final lesson, the exam and six living
// models. blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../shared';
import { bitsScene } from './bits';
import { bucketScene } from './buckets';
import { clockScene } from './clock';
import { M06_EXAM, M06_EXAMS } from './exam';
import { CLOCK, INVERSE } from './l1-clock';
import { FAST_POWER, FERMAT_EULER } from './l2-fermat';
import { CRT, HASHING } from './l3-crt';
import { necklaceScene } from './necklace';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M06_PROOFS } from './proofs';
import { tableScene } from './table';
import { M06_TASKS } from './tasks';
import { torusScene } from './torus';

export const M06_LESSONS: Lesson[] = [CLOCK, INVERSE, FERMAT_EULER, FAST_POWER, CRT, HASHING, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M06_MODULE: CourseModule = {
  title: bi('Модуль 6. Модулярная арифметика', 'Module 6. Modular arithmetic'),
  lessons: M06_LESSONS.map((l) => l.id),
  exam: M06_EXAM.id,
};

export const M06_EXPLAINERS: ExplainerReg[] = [
  scene(clockScene, ['csmath.congruence', 'csmath.modular-arithmetic']),
  scene(tableScene, ['csmath.modular-inverse', 'csmath.field-zp']),
  scene(necklaceScene, ['csmath.fermat-little']),
  scene(bitsScene, ['csmath.fast-exponentiation']),
  scene(torusScene, ['csmath.crt']),
  scene(bucketScene, ['csmath.hash-modular']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M06_QUIZ: QuizItem[] = [];

export { M06_EXAMS, M06_PROOFS, M06_TASKS };
