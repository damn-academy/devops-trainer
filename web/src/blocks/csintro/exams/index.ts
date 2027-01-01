// The part exams, the final exam (final.ts) and the placement checks of
// csintro. blocks/csintro/index.ts
// collects the exports of this file by their suffixes, as it does for the
// modules: _EXAMS, _QUIZ, _DOCS and _WIDGETS; PART_EXAM_AFTER puts each part
// exam on the course page after the module that closes the part, and
// PART_TASKS lists the code tasks of the exams and the placement checks for
// the course test. The placement checks by parts are assembled in
// placement.ts, which blocks/csintro/index.ts calls directly.

import type { DocPage, Exam, QuizItem, WidgetReg } from '../../../core/types';
import type { CsTask } from '../shared';
import { EXAM_PART1, PART1_QUIZ, PART1_TASKS } from './part1';
import { EXAM_PART2, PART2_QUIZ, PART2_TASKS } from './part2';
import { PART4_QUIZ as P4_QUIZ, EXAM_PART4 } from './part4';
import { PARTIAL_DOC } from './part4-docs';
import { EXAM_PART3, PART3_QUIZ } from './part3';
import { GRAPHLIB_DOC } from './part3-docs';
import { PART3_TASKS } from './part3-tasks';
import { EXAM_PART5, PART5_QUIZ } from './part5';
import { IPADDRESS_DOC } from './part5-docs';
import { PART5_TASKS } from './part5-tasks';
import { p5ExamWidget } from './part5-widget';
import { EXAM_FINAL, FINAL_EXAM_QUIZ } from './final';
import { FINAL_DOCS } from './final-docs';
import { FINAL_CODE_TASKS } from './final-tasks';
import { PLACEMENT_QUIZ, PLACEMENT_TASKS } from './placement';

export const PART_EXAMS: Exam[] = [EXAM_PART1, EXAM_PART2, EXAM_PART3, EXAM_PART4, EXAM_PART5, EXAM_FINAL];
export const PART_QUIZ: QuizItem[] = [...PART1_QUIZ, ...PART2_QUIZ, ...PART3_QUIZ, ...P4_QUIZ, ...PART5_QUIZ, ...FINAL_EXAM_QUIZ, ...PLACEMENT_QUIZ];
export const PART_DOCS: DocPage[] = [PARTIAL_DOC, GRAPHLIB_DOC, IPADDRESS_DOC, ...FINAL_DOCS];
export const PART_TASKS: CsTask[] = [...PART1_TASKS, ...PART2_TASKS, ...PART3_TASKS, ...PART5_TASKS, ...FINAL_CODE_TASKS, ...PLACEMENT_TASKS];
export const PART_WIDGETS: WidgetReg[] = [p5ExamWidget];

/** Module number → the part exam shown after its module exam. */
export const PART_EXAM_AFTER: Record<number, string> = { 4: EXAM_PART1.id, 8: EXAM_PART2.id, 13: EXAM_PART3.id, 16: EXAM_PART4.id, 22: EXAM_PART5.id };
