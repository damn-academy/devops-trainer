// Module 9 «Суммы, рекуррентности и асимптотика» (plan §5, module 9): five
// theory lessons, the problems book, the proof workshop, the lab «Сравнения
// сортировки слиянием», the final lesson, the exam and five living models.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../shared';
import { booksScene } from './books';
import { M09_EXAM, M09_EXAMS } from './exam';
import { SUMS } from './l1-sums';
import { BIGO } from './l2-bigo';
import { RECURRENCES } from './l3-recurrences';
import { DAC } from './l4-dac';
import { GENFUN } from './l5-genfun';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M09_PROOFS } from './proofs';
import { raceScene } from './race';
import { rtScene } from './rectree';
import { stairScene } from './staircase';
import { M09_TASKS } from './tasks';
import { tileScene } from './tiles';

export const M09_LESSONS: Lesson[] = [SUMS, BIGO, RECURRENCES, DAC, GENFUN, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M09_MODULE: CourseModule = {
  title: bi('Модуль 9. Суммы, рекуррентности и асимптотика', 'Module 9. Sums, recurrences and asymptotics'),
  lessons: M09_LESSONS.map((l) => l.id),
  exam: M09_EXAM.id,
};

export const M09_EXPLAINERS: ExplainerReg[] = [
  scene(stairScene, ['csmath.closed-form-sum']),
  scene(booksScene, ['csmath.harmonic-number']),
  scene(raceScene, ['csmath.asymptotic-notation']),
  scene(tileScene, ['csmath.recurrence']),
  scene(rtScene, ['csmath.divide-and-conquer-recurrence', 'csmath.master-theorem']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M09_QUIZ: QuizItem[] = [];

export { M09_EXAMS, M09_PROOFS, M09_TASKS };
