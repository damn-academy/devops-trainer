// The contract between the workshop shell (shell.ts) and what a workshop runs.
// A workshop is a list of parts and a stage. The shell owns the landing, the
// part list, timing, goals that tick from facts, hints, the prose with
// clickable commands and the recap; the stage owns the right-hand side of the
// workspace (a Kubernetes cluster with terminals, a text editor, a newsroom)
// and provides the facts the goals are checked against.

import type { Bi } from '../../core/i18n';
import type { Token } from './anatomy';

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
  /**
   * For a command the learner builds alone: the full command, shown only on a second request.
   * The hint then names the parts of the command without giving it away.
   */
  answer?: Text;
  /** The label of the button that shows `answer`, when the answer is not a command («Show the whole command» otherwise). */
  answerLabel?: Text;
  /** True once the goal is reached; a reached goal stays reached. */
  check(f: F): boolean;
  /**
   * While the goal is not reached, which part of its condition the facts miss («the CPU quota
   * is 4, the goal wants 8»), shown above the hint; undefined when nothing tells the attempt
   * apart from no attempt yet (review round 23.12.2026, ПРА-9/1).
   */
  why?(f: F): Text | undefined;
}

/** What a widget in a part's text can do: type a command where the learner works. */
export interface WidgetContext {
  type(command: string): void;
  /** The tooltip of a button that types a command. */
  typeLabel: string;
  /** Calls back with the stage's facts after every round of goal checks, until the part is drawn again. */
  subscribe(fn: (facts: unknown) => void): void;
  /** Runs the goal checks now instead of at the next round: an answer field's goal ticks at once. */
  checkNow?(): void;
}

/** An interactive element inside a part's text, e.g. a command anatomy or an annotated file. */
export interface WorkshopWidget {
  widget(ctx: WidgetContext): HTMLElement;
}

/** A paragraph of a part's text or an interactive element between paragraphs. */
export type Block = Text | WorkshopWidget;

export const isWidget = (b: Block): b is WorkshopWidget => typeof (b as WorkshopWidget).widget === 'function';

export interface WorkshopPart<F extends GoalFacts> {
  id: string;
  title: Text;
  /** The minutes of the session this part takes, e.g. "10–25". */
  minutes: string;
  /** Paragraphs and widgets; `code` spans that the stage calls commands become buttons that type them. */
  body: Block[];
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
  /** Puts the keyboard focus back where the learner works (e.g. after closing a panel). */
  focus?(): void;
  /**
   * A queue of parts (WorkshopDef.queue): whether part `index` has arrived.
   * The shell shows the parts that arrived and checks only their goals.
   */
  arrived?(index: number): boolean;
  /** Tells the learner a goal was reached (e.g. a line in the stage's log). */
  announce(goal: string): void;
  /** Calls back with the name of a file the learner printed (e.g. with cat), so the shell can explain it. */
  onFileShown?(cb: (name: string) => void): void;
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
  /** The landing before Start; `learn` lists what the session teaches, and the plan is drawn from the parts. */
  landing: { title: Text; intro: Text; note: Text; start: Text; learn?: Text[]; learnTitle?: Text; planTitle?: Text };
  /** What the landing shows under the error when the start failed: an explanation and a way out (the lab's reset). */
  failed?: (error: unknown) => (Node | null)[];
  /** A short section before the first part (tab 0): what the session teaches and how it goes. */
  intro?: { title: Text; body: Block[] };
  parts: WorkshopPart<F>[];
  /** Commands that are not real programs but simulate something in this lab: a badge and, by first word, what each simulates. */
  labCommands?: { badge: Text; commands: Record<string, Text> };
  /** The parts of a command with what each means: the popover of every command in the text. */
  explain?: (command: string) => Token[] | null;
  /** Files explained line by line, by name: the shell opens the widget when the stage reports the file was printed. */
  files?: Record<string, { title: Text; widget: WorkshopWidget }>;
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
  /**
   * The parts are a queue that arrives one part at a time (tickets of a duty shift): the
   * steps panel lists the parts that have arrived instead of the part numbers, and the
   * stage's `arrived` says which have. The texts name the list and its states.
   */
  queue?: { title: Text; open: Text; closed: Text; waiting: Text; left: Text };
  /** Start at once, without waiting for a click on the landing (the lab widget has its own Start). */
  autostart?: boolean;
  describe: string;
}
