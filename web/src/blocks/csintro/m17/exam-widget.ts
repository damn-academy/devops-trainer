// The widget `csintro.exam-sys`: the in-tab widget of the exams of modules
// 17 and 18, whose tasks are solved on the toy computer (machine), in Python
// (code) and on a real Linux machine in the browser (linux.lab). Like the
// widget of modules 14–16 (m14/exam-widget.ts), it holds one block per
// editor, shows only the blocks of the tasks the attempt drew
// (ctx.examTasks) and merges the facts of all blocks for the exam page.
// A machine or code block is keyed by its exam task id, which is also the
// machine id in the facts. A Linux lab reports facts by machine name, so its
// block is keyed by that name and lists the exam tasks it serves; those
// tasks judge it with `on: <machine name>`.
//
// The engines load only when the exam opens.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Exam, Facts, Mounted, WidgetCtx } from '../../../core/types';
import type { CodeWidgetProps } from '../../../engine/code/widget';
import type { MachineWidgetProps } from '../../../engine/machine/widget';
import { lazyWidget } from '../../../engine/v86/lazy';
import type { RealLabProps } from '../../linux/reallab/spec';
import { editorProps, type CsTask } from '../shared';

export type SysEditor =
  | { widget: 'machine'; props: MachineWidgetProps }
  | { widget: 'code'; props: CodeWidgetProps }
  | { widget: 'linux.lab'; props: RealLabProps; title: Bi; tasks: string[] };

export interface SysExamProps {
  editors: Record<string, SysEditor>;
}

type Mount = (el: HTMLElement, props: unknown, ctx: WidgetCtx) => Mounted;

const T = {
  task: bi('Блок «{title}»', 'The block “{title}”'),
  how: bi('Решите каждое задание в его блоке: программу машины и код проверяет кнопка «Проверить», а задания на Linux проверяются по состоянию машины. Результат попадает в карточку задания ниже.', 'Solve each task in its block: the machine program and the code are checked with the Check button, and the Linux tasks are checked by the state of the machine. The result goes into the task’s card below.'),
};

const titleOf = (e: SysEditor): Bi | undefined => (e.widget === 'linux.lab' ? e.title : e.props.title);

export function mountSysExam(el: HTMLElement, props: SysExamProps, ctx: WidgetCtx, mounts: Record<SysEditor['widget'], () => Promise<Mount>>): Mounted {
  const merged: Record<string, Facts> = {};
  const children: Mounted[] = [];
  let disposed = false;
  el.append(h('p.code-exam-how.muted.small', {}, t(T.how)));
  const drawnIds = ctx.examTasks?.length ? new Set(ctx.examTasks) : null;
  const drawn = Object.entries(props.editors).filter(([key, e]) => !drawnIds || (e.widget === 'linux.lab' ? e.tasks.some((x) => drawnIds.has(x)) : drawnIds.has(key)));
  for (const [key, editor] of drawn) {
    const title = titleOf(editor);
    const box = h('section.code-exam-task', { 'data-task': key, 'aria-label': t(T.task).replace('{title}', title ? t(title) : key) });
    el.append(box);
    const p = editor.widget === 'machine' ? { ...editor.props, machine: key } : editor.widget === 'code' ? { ...editor.props, machine: editor.props.machine ?? key } : { ...editor.props, mode: 'exam' };
    const sub: WidgetCtx = {
      ...ctx,
      reportFacts: (facts) => {
        Object.assign(merged, facts);
        ctx.reportFacts?.({ ...merged });
      },
    };
    mounts[editor.widget]().then((mount) => {
      if (!disposed) children.push(mount(box, p, sub));
    }, (e: Error) => box.append(h('p.err', {}, e.message)));
  }
  return {
    dispose: () => {
      disposed = true;
      children.splice(0).forEach((m) => m.dispose());
    },
    describe: () => children.map((m) => m.describe?.() ?? '').filter(Boolean).join('\n\n'),
  };
}

export const sysExamWidget = lazyWidget('csintro.exam-sys', async () => {
  const mounts: Record<SysEditor['widget'], () => Promise<Mount>> = {
    machine: async () => (await import('../../../engine/machine/widget')).mountMachine as Mount,
    code: async () => (await import('../../../engine/code/widget')).mountCode as Mount,
    'linux.lab': async () => (await import('../../linux/reallab/widget')).mountRealLab as Mount,
  };
  return (el, props, ctx) => mountSysExam(el, props as SysExamProps, ctx, mounts);
});

/** The in-tab widget of an exam with blocks of the machine, Python and Linux. */
export function sysTab(editors: Record<string, SysEditor>, extraHow: Bi[] = []): NonNullable<Exam['inTab']> {
  return {
    widget: 'csintro.exam-sys',
    props: { editors } satisfies SysExamProps,
    how: [
      bi('Каждое практическое задание решается в своём блоке над списком заданий: программа — на игрушечном компьютере, функция — в редакторе Python, команды — в терминале Linux.', 'Each practical task is solved in its own block above the list of tasks: a program on the toy computer, a function in the Python editor, commands in the Linux terminal.'),
      bi('Запускайте сколько угодно раз. Когда программа или функция готова, нажмите «Проверить» в её блоке; результат появится в карточке задания.', 'Run as many times as you like. When a program or a function is ready, press Check in its block; the result appears in the task’s card.'),
      ...extraHow,
    ],
  };
}

export const codeEditor = (task: CsTask): SysEditor => ({ widget: 'code', props: editorProps(task, false) });
