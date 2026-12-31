// Module 8 «Комбинаторика» (plan §5, module 8): seven theory lessons, the
// problems book, the proof workshop, the lab «Перебор и формула», the final
// lesson, the exam and five living models. blocks/csmath/index.ts collects
// these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../shared';
import { M08_EXAM, M08_EXAMS } from './exam';
import { galtonScene } from './galton';
import { COUNTING, PERMS } from './l1-rules';
import { BALLS, BINOMIAL } from './l2-binomial';
import { COMBPROOFS, INCLEX, PIGEON } from './l3-proofs';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M08_PLACEMENT } from './placement';
import { M08_PROOFS } from './proofs';
import { seatScene } from './seating';
import { starsScene } from './stars';
import { M08_TASKS } from './tasks';
import { treeScene } from './tree';
import { vennScene } from './venn';

export const M08_LESSONS: Lesson[] = [COUNTING, PERMS, BINOMIAL, BALLS, PIGEON, INCLEX, COMBPROOFS, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Комбинаторика', 'Module 8. Combinatorics'),
  lessons: M08_LESSONS.map((l) => l.id),
  exam: M08_EXAM.id,
};

export const M08_EXPLAINERS: ExplainerReg[] = [
  scene(treeScene, ['csmath.product-rule', 'csmath.sum-rule']),
  scene(seatScene, ['csmath.permutation', 'csmath.binomial-coefficient']),
  scene(galtonScene, ['csmath.pascal-triangle', 'csmath.binomial-coefficient']),
  scene(starsScene, ['csmath.stars-and-bars']),
  scene(vennScene, ['csmath.inclusion-exclusion']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M08_QUIZ: QuizItem[] = [];

export { M08_EXAMS, M08_PLACEMENT, M08_PROOFS, M08_TASKS };
