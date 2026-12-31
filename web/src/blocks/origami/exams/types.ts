// The exams of the origami course as data (plan §10, §3): the six part exams,
// the final exam and the level checks. A task is either an ordinary exam task
// of the platform (a quiz item) or a fold task: a virtual folding, a «predict
// the next step», a crease pattern, a construction, a colouring of a modular
// assembly or a circle packing, judged by the fold engine's own widgets by the
// state of the paper (FOLD-ENGINE.md §8). Every fold task carries the
// reference solution its test checks, so no task ships that cannot be solved.
//
// How the fold tasks reach the exam page is the adapter's business
// (exams/adapter.ts): today through `Exam.inTab` and the exam board
// (exams/board.ts), later through a widget kind of exam task (request
// R-P14-3 in arts/origami/build/requests.md).

import type { Bi } from '../../../core/i18n';
import type { ConceptId, Exam, ExamTask, Level, QuizItem } from '../../../core/types';
import type { CpTaskDef } from '../../../engine/fold/check/types';
import type { ConstructTaskDef } from '../../../engine/fold/check/types';

export type Pt = [number, number];

/** A model state: the paper after the first `step` steps of the model (0 is the flat sheet). */
export interface StateRef {
  model: string;
  step: number;
}

/** The tree of a model to be designed: leaves are the flaps, edge lengths in sheet units at scale 1 (R-P14-4). */
export interface TreeDef {
  nodes: string[];
  edges: [string, string, number][];
}

/** What the learner works on, and which engine widget shows it. */
export type FoldItem =
  /** Fold the paper from `start` into the state `goal`; any sequence that reaches it counts (§8.1). */
  | { widget: 'fold.task'; start: 'square' | StateRef; goal: StateRef; reference: string }
  /** Predict the result of `count` steps in a row, starting with the step after state `step`; all must be right. */
  | { widget: 'fold.predict'; model: string; step: number; count: 1 | 3 }
  /** A crease-pattern task in the form of module 12 (R-P9-1). */
  | { widget: 'fold.cp'; task: CpTaskDef }
  /** A construction in the form of module 13 (R-P9-2); full score within `maxFolds` folds. */
  | { widget: 'fold.construct'; task: ConstructTaskDef; maxFolds?: number }
  /** Colour a modular assembly with `colours` colours so that the units round every face differ (R-P4-3). */
  | { widget: 'fold.assembly'; model: string; colours: number; rule: 'faces-distinct'; reference: string }
  /** Place the leaves of `tree` on the square sheet at scale at least `minScale` (R-P14-4). */
  | { widget: 'fold.design'; tree: TreeDef; minScale: number; reference: { scale: number; at: Record<string, Pt> } }
  /** An engine widget mounted with its own props in exam mode (the exams of modules 3 and 4); it reports `x.fold.result` with the task id. */
  | { widget: 'fold.widget'; mount: 'fold.task' | 'fold.predict' | 'fold.assembly' | 'fold.pick'; props: Record<string, unknown> };

/** A fold task of an exam. Weight, criticality, pool and «beyond the course» mean what they mean in `ExamTask`. */
export interface FoldTask {
  id: string;
  weight: number;
  critical?: boolean;
  beyond?: boolean;
  pool?: string;
  /** A short name of the task, shown on its card and on the board. */
  title: Bi;
  /** The situation and what to do, in full sentences. */
  prompt: Bi;
  /** What holds when the task is done, as the goal line of the card. */
  goal: Bi;
  concepts: ConceptId[];
  fold: FoldItem;
}

export type OrigamiExamTask = FoldTask | ExamTask;

export const isFoldTask = (t: OrigamiExamTask): t is FoldTask => 'fold' in t;

/** An exam of the course before the adapter: the platform's Exam with fold tasks allowed among the tasks. */
export interface OrigamiExamDef extends Omit<Exam, 'tasks' | 'inTab' | 'real'> {
  tasks: OrigamiExamTask[];
}

/** A task of a level check (plan §3): a fold task or a quiz item, with the level it confirms and its variant. */
export type OrigamiPlacementTask = {
  id: string;
  level: Level;
  key: boolean;
  concepts: ConceptId[];
  variant?: number;
} & ({ kind: 'quiz'; item: QuizItem } | { kind: 'fold'; title: Bi; prompt: Bi; goal: Bi; fold: FoldItem });
