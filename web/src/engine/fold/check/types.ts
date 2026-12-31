// Task types of the crease-pattern and construction widgets (FOLD-ENGINE.md
// §8.2, §8.3), moved here from module 12 (m12/cp-types.ts) and module 13
// (m13/construct-types.ts) as filed in requests R-P9-1 and R-P9-2. Two names
// differ from the drafts so they do not clash with the engine's own types:
// the crease assignment of a task is `CpAssign` (the engine's `Assign` also
// has B and F), and an operation name of a construction is `AxiomOp`.
//
// Names used in construction references:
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

// ── Crease patterns (fold.cp) ─────────────────────────────────────────────

export type Pt = [number, number];
/** M mountain, V valley, U unassigned (the learner assigns it), B border-like flat line that is drawn but is not a fold. */
export type CpAssign = 'M' | 'V' | 'U';

/** A crease pattern in paper coordinates; the default sheet is the unit square [0,1]×[0,1]. */
export interface CpDef {
  /** The sheet outline, counter-clockwise. Default: the unit square. */
  boundary?: Pt[];
  vertices: Pt[];
  /** Creases as [from, to, assignment] over `vertices`. */
  creases: [number, number, CpAssign][];
}

interface CpTaskBase {
  id: string;
  title: Bi;
  /** The situation and what to do, in full sentences. */
  prompt: Bi;
  /** Graduated hints, shown one by one on request (beginner level shows the first at once). */
  hints?: Bi[];
  /** Shown after the task is solved: why the answer is right, in terms of the theorems. */
  explain: Bi;
  concepts: ConceptId[];
  /** 1 easy … 5 hard; the series in the practice lesson goes up by it. */
  level: 1 | 2 | 3 | 4 | 5;
  cp: CpDef;
}

/**
 * Assign mountain or valley to every crease marked U so that the pattern
 * folds flat. Creases given as M or V are locked. `scope: 'vertex'` checks
 * the interior vertices one by one (Maekawa, Kawasaki, big–little–big and a
 * layer order around each vertex); `scope: 'global'` also asks the layer
 * solver for the whole sheet.
 */
export interface CpAssignTask extends CpTaskBase {
  kind: 'assign';
  scope: 'vertex' | 'global';
  /** A reference solution in crease order (every crease, locked ones included); the test checks that it folds. */
  reference: CpAssign[];
}

/**
 * Click the crease (or vertex) that keeps the pattern from folding flat.
 * `fix` says how the answer repairs it: flipping the crease's assignment,
 * or removing the crease. Any crease of `answer` is accepted.
 */
export interface CpFindTask extends CpTaskBase {
  kind: 'find';
  target: 'crease' | 'vertex';
  fix: 'flip' | 'remove' | 'none';
  /** Crease indices (target crease) or vertex indices (target vertex). */
  answer: number[];
}

/**
 * Complete a vertex: from vertex `vertex` add `missing` creases (snapped to
 * directions every `snapDeg` degrees, or through existing points), then
 * assign every U crease, so that the vertex folds flat. Accepted by the
 * check, so every valid completion counts.
 */
export interface CpCompleteTask extends CpTaskBase {
  kind: 'complete';
  vertex: number;
  missing: number;
  snapDeg: number;
  /** One valid completion: directions of the new creases in degrees and the full assignment after them. */
  reference: { addDeg: number[]; assign: CpAssign[] };
}

/**
 * Read the pattern and choose what it folds into. Each option is a crease
 * pattern too; the widget shows the folded result of every option (the
 * engine's `collapse`), so the learner compares shapes, not drawings.
 */
export interface CpReadTask extends CpTaskBase {
  kind: 'read';
  options: { id: string; label: Bi; model?: string; cp?: CpDef; correct?: boolean; why?: Bi }[];
}

export type CpTaskDef = CpAssignTask | CpFindTask | CpCompleteTask | CpReadTask;

// ── Constructions (fold.construct) ────────────────────────────────────────

export type AxiomOp = 'O1' | 'O2' | 'O3' | 'O4' | 'O5' | 'O6' | 'O7';

/** One reference fold: the operation, its arguments by name and the solution index. */
export interface ConstructStep {
  op: AxiomOp;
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
  ops?: AxiomOp[];
  goal: ConstructGoal;
  reference: ConstructStep[];
}
