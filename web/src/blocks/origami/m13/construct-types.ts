// Construction tasks of module 13 (widget `fold.construct`, FOLD-ENGINE.md §8.3).
//
// The learner builds a point or a line on a virtual sheet with the seven
// Huzita–Justin operations O1–O7, picking only points and lines that already
// exist: the corners, the edges, the marks a task gives, the creases already
// made and every intersection of two of them. Each operation adds a crease;
// nothing on the sheet moves, as when one folds and unfolds. The goal counts
// when it is present within 1e-9, whatever sequence led there, and the
// number of folds is compared with the reference count. The task types
// live in the engine (engine/fold/check/types.ts, request R-P9-2).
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

import type { AxiomOp } from '../../../engine/fold/check/types';

export type { ConstructGoal, ConstructStep, ConstructTaskDef, Pt } from '../../../engine/fold/check/types';
/** An operation name, O1 to O7. */
export type Op = AxiomOp;
