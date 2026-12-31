// Sections and exam tasks of the engines tm and lambda for modules 14–16: a
// machine or a reducer in a lesson, a goal of a lab judged by the facts of
// the widget, and an exam task solved in the mixed exam widget
// (exam-widget.ts) and judged by `tm.passed` or `lambda.passed`.

import { bi, type Bi } from '../../../core/i18n';
import type { ExamTask, Section } from '../../../core/types';
import type { LambdaWidgetProps } from '../../../engine/lambda/widget';
import type { TmWidgetProps } from '../../../engine/tm/widget';
import type { LambdaTaskSet } from '../m16/defs';
import type { TmTaskSet } from './machines';

type Step = Section['step'];

/** A Turing machine or automaton in a lesson. */
export function tm(id: string, props: Omit<TmWidgetProps, 'id'> & { id?: string }, step: Step = 'look'): Section {
  return { id, kind: 'widget', step, widget: 'tm', props: { id: props.id ?? id, ...props } satisfies TmWidgetProps };
}

/** A machine the learner writes, checked by the task of the set; `goal` makes it a numbered goal of a lab. */
export function tmTask(id: string, set: TmTaskSet, o: { title: Bi; prompt: Bi; inputs: string[]; goal?: Bi; step?: Step; labels?: Record<string, Bi> }): Section {
  const props: TmWidgetProps = {
    id,
    mode: set.task.mode,
    title: o.title,
    prompt: o.prompt,
    source: set.starter,
    inputs: o.inputs,
    task: set.task,
    machineId: set.task.id,
    ...(o.labels ? { labels: o.labels } : {}),
    ...(o.goal ? { goals: [{ id: set.task.id, label: o.goal, check: { when: `tm.passed has '${set.task.id}'` } }] } : {}),
  };
  return { id, kind: 'widget', step: o.step ?? 'practice', widget: 'tm', props };
}

/** The reducer in a lesson. */
export function lam(id: string, props: Omit<LambdaWidgetProps, 'id'> & { id?: string }, step: Step = 'look'): Section {
  return { id, kind: 'widget', step, widget: 'lambda', props: { id: props.id ?? id, ...props } satisfies LambdaWidgetProps };
}

/** Definitions the learner writes in the reducer, checked by the task of the set. */
export function lamTask(id: string, set: LambdaTaskSet, o: { title: Bi; prompt: Bi; term: string; goal?: Bi; step?: Step }): Section {
  return { id, kind: 'widget', step: o.step ?? 'practice', widget: 'lambda', props: lamProps(id, set, o) };
}

export function lamProps(id: string, set: LambdaTaskSet, o: { title: Bi; prompt: Bi; term: string; goal?: Bi }): LambdaWidgetProps {
  return {
    id,
    title: o.title,
    prompt: o.prompt,
    term: o.term,
    strategy: 'normal',
    defs: set.starter,
    editDefs: true,
    task: set.task,
    machine: set.task.id,
    ...(o.goal ? { goals: [{ id: set.task.id, label: o.goal, check: { when: `lambda.passed has '${set.task.id}'` } }] } : {}),
  };
}

export function tmProps(set: TmTaskSet, o: { title: Bi; prompt: Bi; inputs: string[] }): TmWidgetProps {
  return { id: set.task.id, mode: set.task.mode, title: o.title, prompt: o.prompt, source: set.starter, inputs: o.inputs, task: set.task, machineId: set.task.id };
}

/** An exam task solved in an engine widget of the mixed exam widget; the task id is the machine id. */
export function engineExamTask(engine: 'tm' | 'lambda', id: string, title: Bi, o: { weight: number; critical?: boolean; beyond?: boolean; pool?: string; prompt: Bi; concepts?: string[] }): ExamTask {
  return {
    id,
    weight: o.weight,
    ...(o.critical ? { critical: true } : {}),
    ...(o.beyond ? { beyond: true } : {}),
    ...(o.pool ? { pool: o.pool } : {}),
    kind: 'real',
    real: {
      prompt: o.prompt,
      ...(o.concepts ? { concepts: o.concepts } : {}),
      goals: [{ id: 'pass', on: id, label: bi(`Решение в блоке «${title.ru}» проходит проверку`, `The solution in the block “${title.en}” passes the check`), check: { when: `${engine}.passed has '${id}'` } }],
    },
  };
}
