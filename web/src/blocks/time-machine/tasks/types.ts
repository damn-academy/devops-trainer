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
/** Labels a pod must carry; a list means any one of the sets (kubectl of different years labelled differently). */
export type LabelMatch = Labels | Labels[];

/**
 * A declarative check over the facts of the running cluster. The facts are
 * read through the version's own API (objects) or CLI (commands), so one
 * check works on every era that has the objects it names.
 */
export type GoalCheck =
  /** An object of this kind exists; name, a name pattern (regular expression source), namespace and labels narrow it down. */
  | { type: 'exists'; kind: string; name?: string; namePattern?: string; namespace?: string; labels?: LabelMatch }
  /**
   * Pods with these labels are in the phase (Running by default): exactly
   * count, or at least count with atLeast. where narrows the pods to those
   * whose field equals the value (the image of the first container).
   */
  | { type: 'running'; labels: LabelMatch; count: number; atLeast?: boolean; namespace?: string; phase?: string; where?: { path: string; equals: string | number | boolean } }
  /**
   * Running pods with these labels sit on at least this many distinct nodes;
   * with maxPerNode no node holds more than that many, with count exactly
   * that many pods run.
   */
  | { type: 'spread'; labels: LabelMatch; nodes: number; namespace?: string; maxPerNode?: number; count?: number }
  /**
   * A field of one object equals the value; path is dotted, numbers index
   * arrays (spec.template.spec.containers.0.image), and * matches any element
   * (spec.volumes.*.persistentVolumeClaim.claimName).
   */
  | { type: 'field'; kind: string; name: string; namespace?: string; path: string; equals: string | number | boolean }
  /** The array at path in one object has at least this many elements (the addresses of an Endpoints object). */
  | { type: 'length'; kind: string; name: string; namespace?: string; path: string; atLeast: number }
  /** The command's output (stdout and stderr) matches the regular expression (its source). */
  | { type: 'output'; cmd: string; matches: string }
  /** The command ends with this exit code. */
  | { type: 'exit'; cmd: string; code: number }
  /**
   * A pod with these labels that the check saw earlier is gone (deleted, or
   * marked for deletion), and count pods with these labels run again: the
   * controller replaced the lost copy. Once met, it stays met.
   */
  | { type: 'recovers'; labels: LabelMatch; count: number; namespace?: string };

export interface Goal {
  id: string;
  text: Bi;
  check: GoalCheck;
  /**
   * The id of a goal of the same stop that must have been met first, in this
   * or an earlier round. A goal with after stays met once met, so a rollback
   * can be checked as "the old image again, after the new one was out".
   */
  after?: string;
}

export interface TaskFile {
  /** File name in ~ of the sandbox. */
  name: string;
  /** The text, in the format of the stop's era: v1beta1 JSON before v0.19, YAML after. */
  body: string;
}

export interface TaskCommand {
  /**
   * The command line. {pod:key=value,...} stands for the name of a running
   * pod with these labels: the page puts the name in when the chip is
   * clicked, so a chip can delete "one of the copies" in any era.
   */
  cmd: string;
  note?: Bi;
  /** The id of the goal this command brings about; the browser test runs the chips in goal order. */
  goal?: string;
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
  /** The API server flag this stop's feature needs and the sandbox does not set: its goals cannot tick there. */
  needsFlag?: string;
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
