// Module 7 «Криптография на числах» (plan §5, module 7): six theory lessons,
// the problems book, the proof workshop, the lab «Учебный RSA и четыре
// атаки», the final lesson, the exam, five living models and the WebCrypto
// demo. M07_PLACEMENT is the level check of part 2 (modules 5–7).
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { plane, scene } from '../shared';
import { ecAddModel } from './ec-add';
import { M07_EXAM, M07_EXAMS } from './exam';
import { CIPHERS, KEY_EXCHANGE } from './l1-ciphers';
import { BREAKING_RSA, RSA_LESSON } from './l2-rsa';
import { ELLIPTIC, LATTICES } from './l3-curves';
import { latticeModel } from './lattice';
import { paintScene } from './paint';
import { M07_PLACEMENT } from './placement';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M07_PROOFS } from './proofs';
import { benchScene } from './rsa-bench';
import { M07_TASKS } from './tasks';
import { webcryptoWidget } from './webcrypto';
import { xorScene } from './xor';

export const M07_LESSONS: Lesson[] = [CIPHERS, KEY_EXCHANGE, RSA_LESSON, BREAKING_RSA, ELLIPTIC, LATTICES, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M07_MODULE: CourseModule = {
  title: bi('Модуль 7. Криптография на числах', 'Module 7. Cryptography on numbers'),
  lessons: M07_LESSONS.map((l) => l.id),
  exam: M07_EXAM.id,
};

export const M07_EXPLAINERS: ExplainerReg[] = [
  scene(xorScene, ['csmath.xor', 'csmath.one-time-pad']),
  scene(paintScene, ['csmath.diffie-hellman', 'csmath.discrete-log']),
  scene(benchScene, ['csmath.rsa', 'csmath.textbook-rsa-attacks']),
  plane(ecAddModel, ['csmath.elliptic-curve']),
  plane(latticeModel, ['csmath.lattice', 'csmath.lwe']),
];

export const M07_WIDGETS: WidgetReg[] = [webcryptoWidget];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M07_QUIZ: QuizItem[] = [];

export { M07_EXAMS, M07_PLACEMENT, M07_PROOFS, M07_TASKS };
