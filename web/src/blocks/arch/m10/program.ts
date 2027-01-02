// The mount functions behind the widgets of module 10 (widgets.ts loads this
// file on first use, together with the rvlab view and the task data): a
// program task by its key in PROGRAMS, the exam's program tasks, the
// hand-encoding task and the compiler-output task.

import type { Mounted, WidgetCtx } from '../../../core/types';
import { mountRvlabExam, mountRvlabTask } from '../../../engine/rvlab/ui/task';
import '../../../engine/rvlab/ui/view.css';
import { PROGRAMS } from './programs';

export interface ProgramProps {
  /** The key of the task in PROGRAMS. */
  task: string;
  /** The id the learner's text is saved under and the facts are reported by (default `arch.m10.<task>`). */
  id?: string;
}

export function mountProgram(el: HTMLElement, props: ProgramProps, ctx: WidgetCtx): Mounted {
  const p = PROGRAMS[props.task];
  if (!p) throw new Error(`arch.m10.program: no task ${props.task}`);
  return mountRvlabTask(el, { ...p, id: props.id ?? `arch.m10.${props.task}` }, ctx);
}

export interface ProgramExamProps {
  /** Exam task id → the key of the program in PROGRAMS. */
  programs: Record<string, string>;
}

/** The id the exam reports a program task under: an exam goal's `on`. */
export const examId = (key: string) => `arch.m10.x.${key}`;

export function mountProgramExam(el: HTMLElement, props: ProgramExamProps, ctx: WidgetCtx): Mounted {
  const tasks = Object.fromEntries(Object.entries(props.programs).map(([taskId, key]) => [taskId, { ...PROGRAMS[key], id: examId(key) }]));
  return mountRvlabExam(el, { programs: tasks }, ctx);
}
