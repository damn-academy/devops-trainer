// The tasks of the Kubernetes Time Machine that exist so far, and the
// version arithmetic of a task: which stop a version uses, what changed
// since the previous stop.

import { compareVersions, VERSIONS } from '../data/versions';
import { ACCESS } from './access';
import { ADMISSION } from './admission';
import { CONFIG } from './config';
import { EXPOSE } from './expose';
import { EXTEND } from './extend';
import { JOBS } from './jobs';
import { REPLICAS } from './replicas';
import { ROLLOUT } from './rollout';
import { SCHEDULING } from './scheduling';
import { STATEFUL } from './stateful';
import type { Task, TaskStop } from './types';

export const TASKS: Task[] = [REPLICAS, ROLLOUT, EXPOSE, CONFIG, STATEFUL, JOBS, ACCESS, EXTEND, ADMISSION, SCHEDULING];

export function taskById(id: string): Task | undefined {
  return TASKS.find((t) => t.id === id);
}

/** The stop whose method a version uses. */
export interface StopAt {
  stop: TaskStop;
  index: number;
  /** The version is the stop's own version. */
  exact: boolean;
  /** The version is older than the first stop: the task cannot be solved this way there yet. */
  early: boolean;
}

/** The nearest stop at or before the version; the first stop for older versions. */
export function stopAt(task: Task, version: string): StopAt {
  let index = -1;
  task.stops.forEach((s, i) => { if (compareVersions(s.version, version) <= 0) index = i; });
  if (index < 0) return { stop: task.stops[0], index: 0, exact: false, early: true };
  const stop = task.stops[index];
  return { stop, index, exact: stop.version === version, early: false };
}

export function previousStop(task: Task, stop: TaskStop): TaskStop | undefined {
  const i = task.stops.indexOf(stop);
  return i > 0 ? task.stops[i - 1] : undefined;
}

/** Index of a version on the slider axis (VERSIONS, oldest first). */
export function axisIndex(version: string): number {
  return VERSIONS.findIndex((v) => v.id === version);
}

/**
 * Where the slider lands: the stop nearest to index (the earlier one on a tie).
 * The slider moves only between the task's stops, the versions where the way to
 * solve it changed.
 */
export function nearestStop(index: number, stopIndices: number[]): number {
  let best = stopIndices[0];
  for (const s of stopIndices) if (Math.abs(s - index) < Math.abs(best - index)) best = s;
  return best;
}

/** The stop dir steps away from index (-1 earlier, +1 later), or the first or last stop at the ends. */
export function stepStop(index: number, stopIndices: number[], dir: -1 | 1): number {
  const sorted = [...stopIndices].sort((a, b) => a - b);
  if (dir > 0) return sorted.find((s) => s > index) ?? sorted[sorted.length - 1];
  return [...sorted].reverse().find((s) => s < index) ?? sorted[0];
}
