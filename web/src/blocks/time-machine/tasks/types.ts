// The Kubernetes Time Machine task model: one practical goal ("keep three
// copies of a service running") solved at every stop where the way to solve
// it changed. A stop's version, object and command come from the verified
// facts of data/tasks-stops.ts; a task adds the situation, the manifests,
// the commands, the checks and the error the method gave before its stop.
// How to write one: AUTHORING.md next to this file.

import type { Bi } from '../../../core/i18n';
import type { TaskId } from '../data/tasks-stops';

/** A label selector: every pair must match. */
export type Labels = Record<string, string>;

/**
 * A declarative check over the facts of the running cluster. The facts are
 * read through the version's own API (objects) or CLI (commands), so one
 * check works on every era that has the objects it names.
 */
export type GoalCheck =
  /** An object of this kind exists; name, namespace and labels narrow it down. */
  | { type: 'exists'; kind: string; name?: string; namespace?: string; labels?: Labels }
  /** Pods with these labels are Running: exactly count, or at least count with atLeast. */
  | { type: 'running'; labels: Labels; count: number; atLeast?: boolean; namespace?: string }
  /** Running pods with these labels sit on at least this many distinct nodes. */
  | { type: 'spread'; labels: Labels; nodes: number; namespace?: string }
  /** A field of one object equals the value; path is dotted, numbers index arrays (spec.template.spec.containers.0.image). */
  | { type: 'field'; kind: string; name: string; namespace?: string; path: string; equals: string | number | boolean }
  /** The command's output (stdout and stderr) matches the regular expression (its source). */
  | { type: 'output'; cmd: string; matches: string }
  /** The command ends with this exit code. */
  | { type: 'exit'; cmd: string; code: number };

export interface Goal {
  id: string;
  text: Bi;
  check: GoalCheck;
}

export interface TaskFile {
  /** File name in ~ of the sandbox. */
  name: string;
  /** The text, in the format of the stop's era: v1beta1 JSON before v0.19, YAML after. */
  body: string;
}

export interface TaskCommand {
  cmd: string;
  note?: Bi;
}

/** The same command run on an earlier version, where it fails for real. */
export interface FailsBefore {
  /** A version from the previous stop up to, not including, this stop's version. */
  version: string;
  cmd: string;
  /** Files for that run; the stop's own files by default. */
  files?: TaskFile[];
  /** The source of a regular expression the real error output matches (recorded from a build, see AUTHORING.md). */
  expect: string;
  explain: Bi;
}

export interface TaskStop {
  /** A version of this task's stops in data/tasks-stops.ts. */
  version: string;
  title: Bi;
  explain: Bi;
  files: TaskFile[];
  commands: TaskCommand[];
  goals: Goal[];
  failsBefore?: FailsBefore;
  /** What became easier at this stop compared with the previous one. */
  easier: Bi;
  docs: { label: Bi; url: string }[];
}

export interface Task {
  id: TaskId;
  title: Bi;
  /** The situation the learner is in, one short paragraph. */
  situation: Bi;
  /** Feature ids of data/features.ts the task shows. */
  features: string[];
  /** Project ids of data/landscape.ts that solved the task before Kubernetes did. */
  projects?: string[];
  /** Ordered by version. */
  stops: TaskStop[];
}
