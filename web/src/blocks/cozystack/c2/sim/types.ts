// The simulator labs of course C2 (C2-DESIGN «Где курс идёт: вкладка и
// симулятор»): modules 7 and 8 run without the in-tab platform, because
// Grafana, VictoriaMetrics and a six-node cluster do not run in a browser tab.
// A simulator lab is a workshop of the project's lab shell (engine/workshop):
// the shell owns the parts, the goals that tick from facts, the hints and the
// «what is still missing» line; the lab brings a stage with its own model
// (an alert list, a capacity model) instead of kube.wasm. The goals are
// checked against the state of that model, as the platform labs check
// theirs against the platform, and the stage keeps its state in the browser,
// so a reload continues the lab.

import type { Bi } from '../../../../core/i18n';
import type { GoalFacts, Stage, WorkshopPart } from '../../../../engine/workshop/types';

/** A simulator lab of the course, keyed `c2.<slug>` like the platform labs. */
export interface SimLab<F extends GoalFacts = GoalFacts> {
  id: string;
  title: Bi;
  /** One paragraph on the card in the lesson and on the lab's landing. */
  intro: Bi;
  /** What the learner should know about the model before starting (saved state, sources); the card shows no paragraph when it is missing or empty. */
  note?: Bi;
  parts: WorkshopPart<F>[];
  /** A new stage for each start; `onComplete` is called once every goal of every part is reached. */
  stage(onComplete: () => void): Stage<F>;
}

/** Every goal id of a lab, in order. */
export const goalIds = <F extends GoalFacts>(lab: SimLab<F>): string[] => lab.parts.flatMap((p) => p.goals.map((g) => g.id));
