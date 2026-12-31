// The exams of the origami course that package P14 owns: the six part exams
// (after modules 4, 9, 11, 13, 16 and 18), the final exam, the level checks
// and the exam board widget. blocks/origami/index.ts registers them
// (request R-P14-5 in arts/origami/build/requests.md).

import type { Exam, WidgetReg } from '../../../core/types';
import { lazyWidget } from '../../../engine/v86/lazy';
import { toExam } from './adapter';
import { BOARD_WIDGET } from './board-types';
import { FINAL } from './final';
import { PART1 } from './part1';
import { PART2 } from './part2';
import { PART3 } from './part3';
import { PART4 } from './part4';
import { PART5 } from './part5';
import { PART6 } from './part6';
import { ORIGAMI_PLACEMENT_DATA, toPlacement } from './placement';
import type { OrigamiExamDef } from './types';

/** The part exams in course order, with the module each one follows. */
export const ORIGAMI_PART_LIST: { after: number; exam: OrigamiExamDef }[] = [
  { after: 4, exam: PART1 },
  { after: 9, exam: PART2 },
  { after: 11, exam: PART3 },
  { after: 13, exam: PART4 },
  { after: 16, exam: PART5 },
  { after: 18, exam: PART6 },
];

export const ORIGAMI_EXAM_DEFS: OrigamiExamDef[] = [...ORIGAMI_PART_LIST.map((p) => p.exam), FINAL];
export const ORIGAMI_P14_EXAMS: Exam[] = ORIGAMI_EXAM_DEFS.map(toExam);
export const ORIGAMI_FINAL_EXAM_ID = FINAL.id;

/**
 * Placement tasks for `Block.placement` (blocks/origami/index.ts reads this name). Empty until the
 * platform has a widget kind of placement task (R-P14-3); the tasks themselves are in placement.ts.
 */
export const ORIGAMI_PLACEMENT = toPlacement(ORIGAMI_PLACEMENT_DATA);
export { ORIGAMI_PLACEMENT_DATA };

export const ORIGAMI_P14_WIDGETS: WidgetReg[] = [lazyWidget(BOARD_WIDGET, async () => (await import('./board')).mountBoard)];
export { ORIGAMI_BLOCK_TEXT } from './course-page';
