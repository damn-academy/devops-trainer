// The provider interface (design/13-lab-contract.md): what every environment
// that runs a lab's machines does — the browser's emulators, dtlab, a
// company's Kubernetes or its own Linux servers. Widgets take a LabSpec and a
// provider and never ask which one it is; facts come back in dt.facts/v1.

import type { LabSpec } from '../../core/lab-spec';
import type { Facts, SimEvent } from '../../core/types';
import type { ConsoleHandle } from '../v86/console';

export type ProviderId = 'browser' | 'dtlab' | 'kubernetes' | 'byo';

/** One machine of a running lab. */
export interface LabMachine {
  readonly name: string;
  /** 'disk' once an installed system booted from its own disk: no service channel then. */
  readonly bootFrom: 'image' | 'disk';
  /** A root command, outside the learner's terminal. */
  exec(cmd: string): Promise<{ out: string; exit: number }>;
  /** Facts of the machine (dt.facts/v1), with these lab scopes besides those the predicates asked for. */
  facts(scopes?: string[]): Promise<Facts>;
  /** Collect what these check predicates and paths read. */
  watchPredicates(predicates: (string | undefined)[]): void;
  watchPaths(paths: string[]): void;
  /** Events: `cmd.done` when a command in the learner's terminal ends. */
  on(fn: (ev: SimEvent) => void): () => void;
  /** Console text as it comes (the tab's machines: a disk-booted system shows only its console). */
  onOutput?(fn: (text: string) => void): () => void;
  /** The learner's terminal in this element (a provider without one says where to type instead). */
  mountTerminal(el: HTMLElement, o: { rows?: number; inputReady?: () => boolean }): Promise<ConsoleHandle>;
  /**
   * An exam's read-only collector run on the machine (trainer-check-host.sh,
   * trainer-check.sh): the printed block, judged by the exam page as if pasted.
   */
  collect?(req: CollectRequest): Promise<string>;
}

export interface CollectRequest {
  script: string;
  nonce: string;
  machine: string;
  track: string;
  args: string[];
}

/** Progress of a start, for the widget's status line. */
export interface StartProgress {
  phase: 'create' | 'boot' | 'setup' | 'ready';
  machine?: string;
  detail?: string;
}

export interface LabSession {
  readonly provider: ProviderId;
  machine(name: string): LabMachine;
  /** Machines' addresses as the learner sees them, for the ready line. */
  addresses(): Record<string, string>;
  /** Back to the state after setup, where the provider can; else a reason. */
  reset(): Promise<void | string>;
  /** Keep the learner's work for a later visit, where the provider can. */
  persist(): Promise<void>;
  /** Remove the machines (servers) or stop them (the tab). */
  destroy(): Promise<void>;
  /** Release the page's hold (terminals, workers) without removing server machines. */
  dispose(): void;
}

export interface LabProvider {
  readonly id: ProviderId;
  /** Whether this provider can run the spec here and now; a reason when it cannot. */
  supports(spec: LabSpec): Promise<true | string>;
  /**
   * Creates the machines, or finds those made earlier for the same key, runs
   * the setup of new machines, and returns the session. `fresh` asks for
   * new machines (an exam attempt).
   */
  start(spec: LabSpec, o: { key: string; fresh?: boolean; progress?: (p: StartProgress) => void }): Promise<LabSession>;
}
