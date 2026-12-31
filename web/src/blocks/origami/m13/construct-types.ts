// Construction tasks of module 13 (widget `fold.construct`, FOLD-ENGINE.md §8.3).
//
// The learner builds a point or a line on a virtual sheet with the seven
// Huzita–Justin operations O1–O7, picking only points and lines that already
// exist: the corners, the edges, the marks a task gives, the creases already
// made and every intersection of two of them. Each operation adds a crease;
// nothing on the sheet moves, as when one folds and unfolds. The goal counts
// when it is present within 1e-9, whatever sequence led there, and the
// number of folds is compared with the reference count. The props shape is
// filed as request R-P9-2; until the engine exports it from
// engine/fold/types.ts, the type lives here.
//
// Names used in references:
//   points  'bl' 'br' 'tl' 'tr' (corners), given point names,
//           'x(a,b)' the intersection of lines a and b (edges included);
//   lines   'bottom' 'top' 'left' 'right' (edges), given line names,
//           'f1', 'f2', … the crease made by reference step 1, 2, …, or the
//           step's own `name`.
// `pick` chooses among several solutions: the solutions whose line crosses
// the inside of the sheet, ordered by the line's direction in [0°, 180°)
// counter-clockwise from +x, then by distance from the sheet centre.

import type { Bi } from '../../../core/i18n';
import type { ConceptId } from '../../../core/types';

export type Pt = [number, number];
export type Op = 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6' | 'O7';

/** One reference fold: the operation, its arguments by name and the solution index. */
export interface ConstructStep {
  op: Op;
  /** O1(p,q) O2(p,q) O3(l1,l2) O4(p,l) O5(p,l,q) O6(p1,l1,p2,l2) O7(p,l1,l2): the argument order of FOLD-ENGINE.md §4.2. */
  args: string[];
  pick?: number;
  /** A name for the crease, so later steps read better than 'f3'. */
  name?: string;
}

export type ConstructGoal =
  | { kind: 'point'; at: Pt; label: Bi }
  | { kind: 'line'; through: [Pt, Pt]; label: Bi }
  /** Several points, all required (dividing an edge into n parts). */
  | { kind: 'points'; at: Pt[]; label: Bi };

export interface ConstructTaskDef {
  id: string;
  title: Bi;
  prompt: Bi;
  hints?: Bi[];
  explain: Bi;
  concepts: ConceptId[];
  level: 1 | 2 | 3 | 4 | 5;
  /** The sheet: the unit square by default, or a rectangle width × 1 (`rect`). */
  sheet?: { kind: 'square' } | { kind: 'rect'; width: number };
  /** Marks on the sheet at the start: points and lines (a line by two of its points). */
  given?: { points?: Record<string, Pt>; lines?: Record<string, [Pt, Pt]> };
  /** Operations the learner may use; all seven when absent. */
  ops?: Op[];
  goal: ConstructGoal;
  reference: ConstructStep[];
}
