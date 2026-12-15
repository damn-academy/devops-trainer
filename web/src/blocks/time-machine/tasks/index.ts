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
 * Where a slider released by the pointer lands: on a stop within radius
 * positions, else where it was released. Keyboard steps are not snapped, so
 * every version stays selectable.
 */
export function snapIndex(index: number, stopIndices: number[], radius = 1): number {
  let best = index;
  let dist = radius + 1;
  for (const s of stopIndices) {
    const d = Math.abs(s - index);
    if (d <= radius && d < dist) { best = s; dist = d; }
  }
  return best;
}
