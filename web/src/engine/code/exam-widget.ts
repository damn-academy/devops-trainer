// The widget `code.exam`: several code editors for one exam (Exam.inTab).
// An exam page mounts one in-tab widget, while a module exam of a
// programming course has several code tasks, some of them alternatives of
// one pool. This widget holds an editor per exam task, shows only the tasks
// the attempt drew (ctx.examTasks) and reports the facts of all its editors
// together, each editor as its own machine, so a task of kind `real` judges
// its editor with `on: <editor id>` and `code.passed has '<task id>'`:
//
//   inTab: { widget: 'code.exam', props: { editors: {
//     'fix': { id: 'fix', lang: 'python', starter: '…', task: { id: 'fix', … } },
//   } } }
//   tasks: [{ id: 'fix', kind: 'real', weight: 35, critical: true, real: {
//     prompt, goals: [{ id: 'pass', on: 'fix', label, check: { when: "code.passed has 'fix'" } }] } }]
//
// The keys of `editors` are exam task ids. In an exam the editors hide their
// goals and the check reports only which tests failed (widget.ts, ctx.exam).

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Facts, Mounted, WidgetCtx } from '../../core/types';
import { mountCode, type CodeWidgetProps } from './widget';

export interface CodeExamProps {
  /** Exam task id → the editor of that task. */
  editors: Record<string, CodeWidgetProps>;
}

const T = {
  task: bi('Редактор задания «{title}»', 'Editor of the task “{title}”'),
  how: bi('Решите задание в его редакторе и нажмите «Проверить»: результат проверки попадёт в карточку задания ниже.', 'Solve each task in its editor and press Check: the result goes into the task’s card below.'),
};

/** The editors an attempt shows: the drawn task ids, in the order of `editors`; all of them when nothing was drawn. */
export function drawnEditors(props: CodeExamProps, drawn?: string[]): [string, CodeWidgetProps][] {
  const all = Object.entries(props.editors);
  return drawn?.length ? all.filter(([id]) => drawn.includes(id)) : all;
}

export function mountCodeExam(el: HTMLElement, props: CodeExamProps, ctx: WidgetCtx): Mounted {
  const merged: Record<string, Facts> = {};
  const children: Mounted[] = [];
  el.append(h('p.code-exam-how.muted.small', {}, t(T.how)));
  for (const [taskId, editor] of drawnEditors(props, ctx.examTasks)) {
    const box = h('section.code-exam-task', { 'data-task': taskId, 'aria-label': t(T.task).replace('{title}', editor.title ? t(editor.title) : taskId) });
    el.append(box);
    children.push(
      mountCode(box, { ...editor, machine: editor.machine ?? editor.id }, {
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
