// The widget `csintro.m22.exam`: the in-tab widget of the module 22 exam,
// whose tasks are solved in two engines, Python editors and the SQL widget
// on the library database. Like `csintro.exam` of modules 14–16, it holds a
// block per exam task, shows only the tasks the attempt drew
// (ctx.examTasks) and reports the facts of all its blocks together, so a
// code task is judged by `code.passed has '<id>'` and an SQL task by
// `sql.passed has '<id>'`, each on its own block. The engines load only when
// the exam opens.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Exam, Facts, Mounted, WidgetCtx } from '../../../core/types';
import type { CodeWidgetProps } from '../../../engine/code/widget';
import { lazyWidget } from '../../../engine/v86/lazy';
import { editorProps, type CsTask } from '../shared';
import type { SqlTask } from './sql-core';
import type { SqlWidgetProps } from './sql-widget';

export type M22Editor = { widget: 'code'; props: CodeWidgetProps } | { widget: 'sql'; props: SqlWidgetProps };
export interface M22ExamProps { editors: Record<string, M22Editor> }
type Mount = (el: HTMLElement, props: unknown, ctx: WidgetCtx) => Mounted;

const T = {
  task: bi('Задание «{title}»', 'The task “{title}”'),
  how: bi('Решите каждое задание в его блоке и нажмите «Проверить»: результат проверки попадёт в карточку задания ниже.', 'Solve each task in its block and press “Check”: the result of the check goes to the task’s card below.'),
};

const titleOf = (e: M22Editor): Bi | undefined => (e.widget === 'code' ? e.props.title : e.props.task.title);

export function mountM22Exam(el: HTMLElement, props: M22ExamProps, ctx: WidgetCtx, mounts: Record<M22Editor['widget'], Mount>): Mounted {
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

export const m22ExamWidget = lazyWidget('csintro.m22.exam', async () => {
  const [code, sql] = await Promise.all([import('../../../engine/code/widget'), import('./sql-widget')]);
  const mounts: Record<M22Editor['widget'], Mount> = { code: code.mountCode as Mount, sql: sql.mountSql as Mount };
  return (el, props, ctx) => mountM22Exam(el, props as M22ExamProps, ctx, mounts);
});

export const codeEditor = (task: CsTask): M22Editor => ({ widget: 'code', props: editorProps(task, false) });
export const sqlEditor = (task: SqlTask): M22Editor => ({ widget: 'sql', props: { task } });

/** The in-tab widget of the module 22 exam. */
export function m22Tab(editors: Record<string, M22Editor>): NonNullable<Exam['inTab']> {
  return {
    widget: 'csintro.m22.exam',
    props: { editors } satisfies M22ExamProps,
    how: [
      bi('Каждое практическое задание решается в своём блоке над списком заданий: запрос к базе данных в редакторе запросов, код в редакторе кода.', 'Each practical task is solved in its own block above the list of tasks: a database query in the query editor, code in the code editor.'),
      bi('Запускайте сколько угодно раз, а когда решение готово, нажмите «Проверить»: результат проверки появится в карточке задания.', 'Run as many times as you like, and when the solution is ready, press “Check”: the result appears in the task’s card.'),
    ],
  };
}
