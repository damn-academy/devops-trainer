// The widget `csmath.exam`: the proof and code editors of one csmath exam
// (Exam.inTab). A module exam of the course has answers of three kinds:
// numbers and formulas are quiz items of kind `math` and need no widget,
// while proofs (engine/proofsteps) and programs (engine/code) are solved in
// editors that report facts. An exam page mounts one in-tab widget, so this
// one holds an editor per proof or code task, shows only the tasks the
// attempt drew (ctx.examTasks) and reports the facts of all its editors
// together, each as its own machine named by the task id:
//
//   tasks: [{ id: 'csmath.exam.m02.contra-a', kind: 'real', real: { goals: [{ id: 'pass',
//     on: 'csmath.exam.m02.contra-a', check: { when: "proofsteps.passed has 'sqrt3'" } }] } }]
//
// In an exam both editors keep their feedback to a verdict (ctx.exam).

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Facts, Mounted, WidgetCtx } from '../../core/types';
import type { CodeWidgetProps } from '../../engine/code/widget';
import type { ProofstepsProps } from '../../engine/proofsteps/widget';

export type ExamEditor = { kind: 'proof'; props: ProofstepsProps } | { kind: 'code'; props: CodeWidgetProps };

export interface CsmathExamProps {
  /** Exam task id → the editor of that task. */
  editors: Record<string, ExamEditor>;
}

const T = {
  how: bi('Доказательства и программы решаются в редакторах ниже. Нажмите «Проверить», когда решение готово: результат попадёт в карточку задания.', 'Proofs and programs are solved in the editors below. Press Check when a solution is ready: the result goes into the task’s card.'),
  task: bi('Редактор задания «{title}»', 'Editor of the task “{title}”'),
};

export function drawnEditors(props: CsmathExamProps, drawn?: string[]): [string, ExamEditor][] {
  const all = Object.entries(props.editors);
  return drawn?.length ? all.filter(([id]) => drawn.includes(id)) : all;
}

export function mountCsmathExam(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = raw as CsmathExamProps;
  const merged: Record<string, Facts> = {};
  const children: Mounted[] = [];
  let disposed = false;
  const shown = drawnEditors(props, ctx.examTasks);
  if (!shown.length) return { dispose: () => {} };
  el.append(h('p.muted.small', {}, t(T.how)));
  const childCtx: WidgetCtx = {
    ...ctx,
    exam: ctx.exam ?? true,
    complete: () => {},
    reportFacts: (facts) => {
      Object.assign(merged, facts);
      ctx.reportFacts?.({ ...merged });
    },
  };
  for (const [taskId, ed] of shown) {
    const title = ed.props.title ? t(ed.props.title) : taskId;
    const box = h('section.csm-exam-task', { 'data-task': taskId, 'aria-label': t(T.task).replace('{title}', title) });
    el.append(box);
    if (ed.kind === 'proof') {
      void import('../../engine/proofsteps/widget').then(({ mountProofsteps }) => {
        if (!disposed) children.push(mountProofsteps(box, { ...ed.props, id: taskId, machine: taskId }, childCtx));
      });
    } else {
      void import('../../engine/code/widget').then(({ mountCode }) => {
        if (!disposed) children.push(mountCode(box, { ...ed.props, machine: taskId }, childCtx));
      });
    }
  }
  return {
    dispose: () => {
      disposed = true;
      children.splice(0).forEach((m) => m.dispose());
    },
    describe: () => children.map((m) => m.describe?.() ?? '').filter(Boolean).join('\n\n'),
  };
}
