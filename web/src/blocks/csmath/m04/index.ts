// Module 4 «Индукция, рекурсия и инварианты» (plan §5, module 4): five
// theory lessons, the proof workshop, the problems book, the lab
// «Двоичный поиск под охраной инварианта», the final lesson, the exam and
// five living models. blocks/csmath/index.ts collects these exports by their
// suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../shared';
import { dominoesScene } from './dominoes';
import { M04_EXAM, M04_EXAMS } from './exam';
import { fifteenScene } from './fifteen';
import { INDUCTION, STRONG } from './l1-induction';
import { AUTOMATA, CORRECTNESS, STRUCTURAL } from './l2-structures';
import { loopTraceScene } from './loop-trace';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M04_PROOFS } from './proofs';
import { robotScene } from './robot';
import { M04_TASKS } from './tasks';
import { trominoScene } from './tromino';

export const M04_LESSONS: Lesson[] = [INDUCTION, STRONG, STRUCTURAL, AUTOMATA, CORRECTNESS, PROOFS_LESSON, PROBLEMS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M04_MODULE: CourseModule = {
  title: bi('Модуль 4. Индукция, рекурсия и инварианты', 'Module 4. Induction, recursion and invariants'),
  lessons: M04_LESSONS.map((l) => l.id),
  exam: M04_EXAM.id,
};

export const M04_EXPLAINERS: ExplainerReg[] = [
  scene(dominoesScene, ['csmath.induction']),
  scene(trominoScene, ['csmath.induction']),
  scene(robotScene, ['csmath.state-machine', 'csmath.invariant']),
  scene(fifteenScene, ['csmath.invariant']),
  scene(loopTraceScene, ['csmath.loop-invariant', 'csmath.termination-variant']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M04_QUIZ: QuizItem[] = [];

export { M04_EXAMS, M04_PROOFS, M04_TASKS };
