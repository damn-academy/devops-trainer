// The widget `csintro.exam-p5`: the in-tab widget of the part 5 exam, whose
// practical tasks use three engines of modules 17–22: the toy computer
// (machine), Python editors (code) and the SQL editor on the library
// database of module 22. Like the exam widgets of modules 17 and 22, it
// holds one block per exam task, shows only the blocks of the tasks the
// attempt drew (ctx.examTasks) and merges the facts of all blocks, so a
// task is judged by `machine.passed has '<id>'`, `code.passed has '<id>'`
// or `sql.passed has '<id>'` on its own block. The engines load only when
// the exam opens.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Exam, Facts, Mounted, WidgetCtx } from '../../../core/types';
import type { CodeWidgetProps } from '../../../engine/code/widget';
import type { MachineWidgetProps } from '../../../engine/machine/widget';
import { lazyWidget } from '../../../engine/v86/lazy';
import { editorProps, type CsTask } from '../shared';
import type { SqlTask } from '../m22/sql-core';
import type { SqlWidgetProps } from '../m22/sql-widget';

export type P5Editor = { widget: 'machine'; props: MachineWidgetProps } | { widget: 'code'; props: CodeWidgetProps } | { widget: 'sql'; props: SqlWidgetProps };
export interface P5ExamProps { editors: Record<string, P5Editor> }
type Mount = (el: HTMLElement, props: unknown, ctx: WidgetCtx) => Mounted;

const T = {
  task: bi('Задание «{title}»', 'The task “{title}”'),
  how: bi('Решите каждое задание в его блоке и нажмите «Проверить»: результат проверки попадёт в карточку задания ниже.', 'Solve each task in its block and press “Check”: the result goes into the task’s card below.'),
};

const titleOf = (e: P5Editor): Bi | undefined => (e.widget === 'sql' ? e.props.task.title : e.props.title);

export function mountP5Exam(el: HTMLElement, props: P5ExamProps, ctx: WidgetCtx, mounts: Record<P5Editor['widget'], Mount>): Mounted {
  const merged: Record<string, Facts> = {};
  const children: Mounted[] = [];
  el.append(h('p.code-exam-how.muted.small', {}, t(T.how)));
  const all = Object.entries(props.editors);
  const drawn = ctx.examTasks?.length ? all.filter(([id]) => ctx.examTasks!.includes(id)) : all;
  for (const [taskId, editor] of drawn) {
    const title = titleOf(editor);
    const box = h('section.code-exam-task', { 'data-task': taskId, 'aria-label': t(T.task).replace('{title}', title ? t(title) : taskId) });
    el.append(box);
    const p = editor.widget === 'code' ? { ...editor.props, machine: editor.props.machine ?? taskId } : { ...editor.props, machine: taskId };
    children.push(mounts[editor.widget](box, p, {
      ...ctx,
      reportFacts: (facts) => {
        Object.assign(merged, facts);
        ctx.reportFacts?.({ ...merged });
      },
    }));
  }
  return {
    dispose: () => children.splice(0).forEach((m) => m.dispose()),
    describe: () => children.map((m) => m.describe?.() ?? '').filter(Boolean).join('\n\n'),
  };
}

export const p5ExamWidget = lazyWidget('csintro.exam-p5', async () => {
  const [machine, code, sql] = await Promise.all([import('../../../engine/machine/widget'), import('../../../engine/code/widget'), import('../m22/sql-widget')]);
  const mounts: Record<P5Editor['widget'], Mount> = { machine: machine.mountMachine as Mount, code: code.mountCode as Mount, sql: sql.mountSql as Mount };
  return (el, props, ctx) => mountP5Exam(el, props as P5ExamProps, ctx, mounts);
});

export const codeBlock = (task: CsTask): P5Editor => ({ widget: 'code', props: editorProps(task, false) });
export const sqlBlock = (task: SqlTask): P5Editor => ({ widget: 'sql', props: { task } });

/** The in-tab widget of the part 5 exam. */
export function p5Tab(editors: Record<string, P5Editor>): NonNullable<Exam['inTab']> {
  return {
    widget: 'csintro.exam-p5',
    props: { editors } satisfies P5ExamProps,
    how: [
      bi('Каждое практическое задание решается в своём блоке над списком заданий: программа — на игрушечном компьютере, функция — в редакторе Python, запрос — в редакторе запросов к базе данных библиотеки.', 'Each practical task is solved in its own block above the list of tasks: a program on the toy computer, a function in the Python editor, a query in the query editor of the library database.'),
      bi('Запускайте сколько угодно раз, а когда решение готово, нажмите «Проверить»: результат проверки появится в карточке задания.', 'Run as many times as you like, and when the solution is ready, press “Check”: the result appears in the task’s card.'),
    ],
  };
}
