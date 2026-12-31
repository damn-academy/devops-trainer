// The in-tab widget of the module exams of modules 12 and 13 (Exam.inTab,
// request R-P9-4). It mounts the engine's fold.cp and fold.construct widgets
// in exam mode, one task after another, and turns every result they record
// (`x.fold.result`) into facts of the machine `fold`:
//   facts.fold[<task id>] = { solved, folds }
// The exam's tasks of kind 'real' read them with `on: 'fold'` (foldFact).
// When the exam page drew variants (ctx.examTasks, mapped by `taskOf`), only
// those tasks are shown.

import { h } from '../../../core/dom';
import type { Facts, Mounted, NewEvent, WidgetCtx, WidgetReg } from '../../../core/types';
import type { ConstructTaskDef, CpTaskDef } from '../../../engine/fold/check/types';
import { widget as constructWidget } from '../../../engine/fold/widgets/construct';
import { widget as cpWidget } from '../../../engine/fold/widgets/cp';

export const FOLD_EXAM_WIDGET = 'origami.fold-exam';

export interface FoldExamProps {
  cp?: CpTaskDef[];
  construct?: ConstructTaskDef[];
  /** Exam task id → the id of the fold task it shows, when they differ (variants drawn by the exam page). */
  taskOf?: Record<string, string>;
}

/** The state of one exam task as the widget reports it. */
export interface FoldFact {
  solved: boolean;
  folds?: number;
}

/** The fold facts of a task, whether `check` sees the machine `fold` or all machines. */
export function foldFact(f: Facts, taskId: string): FoldFact | undefined {
  const own = (f as unknown as { fold?: Record<string, FoldFact> }).fold;
  const all = (f as unknown as { machines?: Record<string, { fold?: Record<string, FoldFact> }> }).machines?.fold?.fold;
  return (own ?? all)?.[taskId];
}

function mount(el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted {
  const p = (props ?? {}) as FoldExamProps;
  const drawn = ctx.examTasks?.length ? new Set(ctx.examTasks.map((id) => p.taskOf?.[id] ?? id)) : null;
  const pick = <T extends { id: string }>(xs: T[] | undefined): T[] => (xs ?? []).filter((x) => !drawn || drawn.has(x.id));
  const cps = pick(p.cp);
  const cons = pick(p.construct);
  const state: Record<string, FoldFact> = {};
  const report = () => ctx.reportFacts?.({ fold: { fold: { ...state } } as unknown as Facts });
  const inner: WidgetCtx = {
    ...ctx,
    exam: true,
    complete: () => {},
    record: (ev: NewEvent) => {
      const e = ev as unknown as { kind?: string; id?: string; solved?: boolean; folds?: number };
      if (e.kind === 'x.fold.result' && e.id && [...cps, ...cons].some((t) => t.id === e.id)) {
        state[e.id] = { solved: !!e.solved, ...(e.folds !== undefined ? { folds: e.folds } : {}) };
        report();
      }
      ctx.record(ev);
    },
  };
  const root = h('div', { class: 'fold-exam' });
  el.append(root);
  const parts: Mounted[] = [];
  if (cps.length) {
    const box = h('div', {});
    root.append(box);
    parts.push(cpWidget.mount(box, { mode: 'exam', tasks: cps, series: true }, inner));
  }
  if (cons.length) {
    const box = h('div', {});
    root.append(box);
    parts.push(constructWidget.mount(box, { mode: 'exam', tasks: cons }, inner));
  }
  report();
  return {
    dispose: () => {
      parts.forEach((m) => m.dispose());
      root.remove();
    },
  };
}

export const foldExamWidget: WidgetReg = { id: FOLD_EXAM_WIDGET, mount };
