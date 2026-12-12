// The contract between the workshop shell (shell.ts) and what a workshop runs.
// A workshop is a list of parts and a stage. The shell owns the landing, the
// part list, timing, goals that tick from facts, hints, the prose with
// clickable commands and the recap; the stage owns the right-hand side of the
// workspace (a Kubernetes cluster with terminals, a text editor, a newsroom)
// and provides the facts the goals are checked against.

import type { Bi } from '../../core/i18n';

/** A learner-visible text: a { ru, en } pair, picked by the site's language. */
export type Text = Bi;

/** What every goal check gets: when each reached goal was reached. */
export interface GoalFacts {
  /** When each reached goal was reached (stage clock, ms). */
  done: Map<string, number>;
  /** The stage clock now (ms). */
  now: number;
}

export interface WorkshopGoal<F extends GoalFacts> {
  id: string;
  text: Text;
  /** Shown when the learner clicks the goal; `code` spans that are commands can be clicked. */
  hint: Text;
  /** True once the goal is reached; a reached goal stays reached. */
  check(f: F): boolean;
}

export interface WorkshopPart<F extends GoalFacts> {
  id: string;
  title: Text;
  /** The minutes of the session this part takes, e.g. "10–25". */
  minutes: string;
  /** Paragraphs; `code` spans that the stage calls commands become buttons that type them. */
  body: Text[];
  /** No goals: the part shows the recap instead. */
  goals: WorkshopGoal<F>[];
}

/** The right-hand side of the workspace and the source of facts. */
export interface Stage<F extends GoalFacts> {
  /** Downloads and starts what the stage runs; `status` shows progress on the landing. */
  boot(status: (text: string) => void): Promise<void>;
  /** Builds the right-hand side of the workspace. */
  mount(): HTMLElement;
  /** Called once the workspace is in the document: focus, sizing, first data. */
  attached(): Promise<void>;
  /** The facts for one round of goal checks. */
  facts(done: Map<string, number>): Promise<F>;
  /** The stage clock (ms): goal times and the recap use it. */
  clock(): number;
  /** Whether a `code` span in the text is a command the learner can click to type. */
  isCommand(code: string): boolean;
  /** Types a command where the learner works (without running it) and focuses there. */
  type(command: string, run?: boolean): void;
  /** Tells the learner a goal was reached (e.g. a line in the stage's log). */
  announce(goal: string): void;
  /** Stops everything the stage started; safe to call during or after boot. */
  dispose(): void;
}

/** What the last part shows besides the number of goals reached. */
export interface Recap {
  /** Measured results, e.g. "From power-off to a new primary" → "14 s". */
  rows: [Text, string][];
  /** What the session showed: a short title and an explanation. */
  lessons: [Text, Text][];
}

export interface WorkshopDef<F extends GoalFacts> {
  /** The landing before Start. */
  landing: { title: Text; intro: Text; note: Text; start: Text };
  parts: WorkshopPart<F>[];
  /** A new stage for each start. */
  stage(): Stage<F>;
  /** The tooltip of a clickable command, e.g. "Type it into the terminal". */
  typeLabel: Text;
  /** The line above the goals, e.g. how they tick. */
  goalsNote: Text;
  recap?(done: Map<string, number>): Recap;
  /** sessionStorage key of the open part. */
  partKey: string;
  /** A global name for tests and the presenter's console: { done, facts, parts, type }. */
  debugGlobal?: string;
  /** Start at once, without waiting for a click on the landing (the lab widget has its own Start). */
  autostart?: boolean;
  describe: string;
}
