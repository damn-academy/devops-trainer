// The widget `csintro.exam`: the in-tab widget of the module exams 14–16,
// whose tasks are solved in different engines. An exam page mounts one
// in-tab widget, while these exams mix Turing machines and automata (tm),
// definitions in the reducer (lambda) and Python code (code). Like
// `code.exam` (engine/code/exam-widget.ts), it holds a block per exam task,
// shows only the tasks the attempt drew (ctx.examTasks) and reports the
// facts of all its blocks together, each block as its own machine, so a
// task of kind `real` judges its block with `on: <task id>` and
// `tm.passed`, `lambda.passed` or `code.passed has '<task id>'`.
//
// The three engines load only when the exam opens.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Exam, Facts, Mounted, WidgetCtx } from '../../../core/types';
import type { CodeWidgetProps } from '../../../engine/code/widget';
import type { LambdaWidgetProps } from '../../../engine/lambda/widget';
import type { TmWidgetProps } from '../../../engine/tm/widget';
import { lazyWidget } from '../../../engine/v86/lazy';
import { editorProps, type CsTask } from '../shared';

export type ExamEditor = { widget: 'code'; props: CodeWidgetProps } | { widget: 'tm'; props: TmWidgetProps } | { widget: 'lambda'; props: LambdaWidgetProps };

export interface MixedExamProps {
  /** Exam task id → the block of that task. */
  editors: Record<string, ExamEditor>;
}

type Mount = (el: HTMLElement, props: unknown, ctx: WidgetCtx) => Mounted;

const T = {
  task: bi('Задание «{title}»', 'The task “{title}”'),
  how: bi('Решите каждое задание в его блоке и нажмите «Проверить»: результат проверки попадёт в карточку задания ниже.', 'Solve each task in its block and press Check: the result goes into the task’s card below.'),
};

const titleOf = (e: ExamEditor): Bi | undefined => e.props.title;

export function mountMixedExam(el: HTMLElement, props: MixedExamProps, ctx: WidgetCtx, mounts: Record<ExamEditor['widget'], Mount>): Mounted {
  const merged: Record<string, Facts> = {};
  const children: Mounted[] = [];
  el.append(h('p.code-exam-how.muted.small', {}, t(T.how)));
  const all = Object.entries(props.editors);
  const drawn = ctx.examTasks?.length ? all.filter(([id]) => ctx.examTasks!.includes(id)) : all;
  for (const [taskId, editor] of drawn) {
    const title = titleOf(editor);
    const box = h('section.code-exam-task', { 'data-task': taskId, 'aria-label': t(T.task).replace('{title}', title ? t(title) : taskId) });
    el.append(box);
    const p = editor.widget === 'code' ? { ...editor.props, machine: editor.props.machine ?? taskId } : editor.widget === 'tm' ? { ...editor.props, machineId: taskId } : { ...editor.props, machine: taskId };
    children.push(
      mounts[editor.widget](box, p, {
        ...ctx,
        reportFacts: (facts) => {
          Object.assign(merged, facts);
          ctx.reportFacts?.({ ...merged });
        },
      }),
    );
  }
  return {
    dispose: () => children.splice(0).forEach((m) => m.dispose()),
    describe: () => children.map((m) => m.describe?.() ?? '').filter(Boolean).join('\n\n'),
  };
}

export const examWidget = lazyWidget('csintro.exam', async () => {
  const [code, tmw, lw] = await Promise.all([import('../../../engine/code/widget'), import('../../../engine/tm/widget'), import('../../../engine/lambda/widget')]);
  const mounts: Record<ExamEditor['widget'], Mount> = { code: code.mountCode as Mount, tm: tmw.mountTm, lambda: lw.mountLambda };
  return (el, props, ctx) => mountMixedExam(el, props as MixedExamProps, ctx, mounts);
});

/** The in-tab widget of an exam with blocks of different engines. */
export function mixedTab(editors: Record<string, ExamEditor>, extraHow: Bi[] = []): NonNullable<Exam['inTab']> {
  return {
    widget: 'csintro.exam',
    props: { editors } satisfies MixedExamProps,
    how: [
      bi('Каждое практическое задание решается в своём блоке над списком заданий: машина в редакторе машин, определения в редукторе, код в редакторе Python.', 'Each practical task is solved in its own block above the list of tasks: a machine in the machine editor, definitions in the reducer, code in the Python editor.'),
      bi('Запускайте решение сколько угодно раз, а когда решение готово, нажмите «Проверить»: результат проверки появится в карточке задания.', 'Run your solution as many times as you like, and when the solution is ready, press Check: the result appears in the task’s card.'),
      ...extraHow,
    ],
  };
}

export const codeEditor = (t: CsTask): ExamEditor => ({ widget: 'code', props: editorProps(t, false) });
