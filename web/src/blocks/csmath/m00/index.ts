// Module 0 «Числа, функции и графики заново» (plan §5, module 0): ten theory
// lessons, the problems book, the lab «Когда заполнится хранилище», the
// final lesson, the exam, six living models and the level check of part 0.
// blocks/csmath/index.ts collects these exports by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { plane, scene } from '../shared';
import { doublingModel } from './doubling';
import { M00_EXAM, M00_EXAMS } from './exam';
import { floatsModel } from './floats';
import { NUMBERS } from './l1-numbers';
import { POWERS } from './l2-powers';
import { FUNCTION_MACHINE, LINES_PARABOLAS } from './l3-functions';
import { E_LN, EXP_LOG } from './l4-exp-log';
import { SUMS_PRODUCTS } from './l5-sums';
import { PYTHON_CALCULATOR } from './l6-python';
import { COMPUTER_NUMBERS } from './l7-floats';
import { UNIT_CIRCLE } from './l8-circle';
import { machineScene } from './machine';
import { M00_PLACEMENT } from './placement';
import { FINAL_LESSON, LAB_LESSON, M00_PROOFS, PROBLEMS_LESSON } from './practice';
import { slideRuleScene } from './slide-rule';
import { M00_TASKS } from './tasks';
import { unitCircleModel } from './unit-circle';
import { zoomLineModel } from './zoom-line';

export const M00_LESSONS: Lesson[] = [NUMBERS, POWERS, FUNCTION_MACHINE, LINES_PARABOLAS, EXP_LOG, E_LN, SUMS_PRODUCTS, PYTHON_CALCULATOR, COMPUTER_NUMBERS, UNIT_CIRCLE, PROBLEMS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M00_MODULE: CourseModule = {
  title: bi('Модуль 0. Числа, функции и графики заново', 'Module 0. Numbers, functions and graphs from scratch'),
  lessons: M00_LESSONS.map((l) => l.id),
  exam: M00_EXAM.id,
};

export const M00_EXPLAINERS: ExplainerReg[] = [
  plane(zoomLineModel, ['csmath.number-sets']),
  scene(machineScene, ['csmath.function', 'csmath.graph-of-function', 'csmath.domain']),
  plane(doublingModel, ['csmath.exponent-growth', 'csmath.logarithm']),
  scene(slideRuleScene, ['csmath.logarithm']),
  plane(unitCircleModel, ['csmath.angle-radian', 'csmath.sine-cosine']),
  plane(floatsModel, ['csmath.floating-point', 'csmath.binary']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M00_QUIZ: QuizItem[] = [];

export { M00_EXAMS, M00_PLACEMENT, M00_PROOFS, M00_TASKS };
