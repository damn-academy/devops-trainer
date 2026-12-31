// fold.design in exams: the exam page mounts the widget once in its tab
// (Exam.inTab) with all design goals of the exam in `goals`; the widget
// reports facts under the machine id `design`, and each exam task of kind
// 'real' reads facts.design[taskId].

import type { Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import type { DesignFact, DesignTask } from './types';

/** The machine id under which fold.design reports its facts. */
export const DESIGN_MACHINE = 'design';

/** Reads one task's fact from the reported facts. */
export function designFact(f: Facts, taskId: string): DesignFact | undefined {
  const scope = (f as unknown as { design?: Record<string, DesignFact> }).design;
  return scope?.[taskId];
}

/** Builds the facts the widget reports: one machine `design` with scope `design`. */
export function designFacts(results: Record<string, DesignFact>): Record<string, Facts> {
  const f: Facts = {
    schema: 'dt.facts/v1',
    env: { kind: 'sim', machine: DESIGN_MACHINE, kernel: 'fold.design', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: DESIGN_MACHINE,
    vars: {},
    procs: [],
    files: {},
    term: {},
    design: results,
  };
  return { [DESIGN_MACHINE]: f };
}

/**
 * An exam task judged by fold.design: `task` is the goal the widget shows,
 * `label` the goal's line in the exam protocol.
 */
export function designExamTask(task: DesignTask, o: { weight: number; label: Bi; critical?: boolean; pool?: string; beyond?: boolean }): ExamTask {
  return {
    id: task.id,
    weight: o.weight,
    ...(o.critical ? { critical: true } : {}),
    ...(o.pool ? { pool: o.pool } : {}),
    ...(o.beyond ? { beyond: true } : {}),
    kind: 'real',
    real: {
      prompt: task.prompt,
      goals: [{ id: task.id, label: o.label, on: DESIGN_MACHINE, check: { when: (f: Facts) => designFact(f, task.id)?.pass === true } }],
    },
  };
}

/** The Exam.inTab block for an exam whose design goals are `tasks`. */
export function designInTab(tasks: DesignTask[], how: Bi[]): NonNullable<Exam['inTab']> {
  return { widget: 'fold.design', props: { mode: 'tasks', goals: tasks }, how };
}
