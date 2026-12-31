// Shared shapes of the exam board, kept apart from the DOM code so that exam
// data and tests import them without the widget.

import type { Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { FoldItem } from './types';

export const BOARD_WIDGET = 'origami.exam-board';

/** One fold task as the board shows it. */
export interface BoardItem {
  id: string;
  title: Bi;
  prompt: Bi;
  fold: FoldItem;
}

export interface BoardProps {
  items: BoardItem[];
}

/** The result of one task, as the engine widget reported it (R-P14-2). */
export interface FoldResult {
  solved: boolean;
  score: number;
  folds?: number;
}

/** What the board reports for the machine `paper`. */
export type BoardFacts = Facts & { fold: Record<string, FoldResult> };

/** The event every graded fold widget records (R-P14-2). */
export interface FoldResultEvent {
  kind: 'x.fold.result';
  id: string;
  score: number;
  solved: boolean;
  folds?: number;
}
