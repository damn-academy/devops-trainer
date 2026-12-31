// Module 11 «Криволинейные складки» of the origami course (package P8, plan
// §7). Three theory lessons (the hypar; the curved crease with rulings and
// developable surfaces; concentric circles with the work of Huffman and of
// the Demaines), one practice lesson on real paper (hypar, concentric circles,
// curved lens, shell), the final lesson with the module quiz and the exam
// origami.exam.m11. The module's own living model is the widget
// origami.m11.rulings of lesson origami.curved.
//
// Minutes: 30 + 30 + 25 + 135 (the practice models) + 10 = 230, plus the
// 30-minute exam; the plan gives the module 5 hours, and the four optional
// models of the practice lesson (110 minutes) fill the rest for those who fold
// them.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import { hypar, HYPAR_QUIZ } from './l1-hypar';
import { curved, CURVED_QUIZ } from './l2-curved';
import { circles, CIRCLES_QUIZ } from './l3-circles';
import { labCurved } from './lab-curved';
import { final, FINAL_QUIZ } from './final';
import { M11_EXAM } from './exam';
import { rulingsWidget } from './widgets/rulings';

export { M11_CONCEPTS } from './concepts';
export { M11_EXAM_FOLD_TASKS } from './exam';

export const M11_LESSONS: Lesson[] = [hypar, curved, circles, labCurved, final];
export const M11_QUIZ: QuizItem[] = [...HYPAR_QUIZ, ...CURVED_QUIZ, ...CIRCLES_QUIZ, ...FINAL_QUIZ];
export const M11_EXAMS: Exam[] = [M11_EXAM];
export const M11_WIDGETS: WidgetReg[] = [rulingsWidget];

export const M11_MODULE: CourseModule = {
  title: bi('Модуль 11. Криволинейные складки', 'Module 11. Curved creases'),
  lessons: M11_LESSONS.map((l) => l.id),
  exam: M11_EXAM.id,
};
