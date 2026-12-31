// The exam board (widget `origami.exam-board`): the fold tasks of an exam
// attempt, each in its card with its statement and the fold engine's own
// widget in exam mode. The board mounts only the tasks this attempt drew
// (ctx.examTasks), listens to the result events of the engine widgets
// (`x.fold.result`, request R-P14-2) and reports the results to the exam page
// as facts of the machine `paper`, where the task cards judge them
// (exams/adapter.ts). The board itself grades nothing: a fold task is solved
// when the engine says the paper is in the goal state, a pattern folds flat,
// a construction is present or a packing is valid.

import { h } from '../../../core/dom';
import { bi, t } from '../../../core/i18n';
import { registry } from '../../../core/registry';
import type { Mounted, NewEvent, WidgetCtx, WidgetReg } from '../../../core/types';
import { prose } from '../../../app/common';
import { BOARD_WIDGET, type BoardFacts, type BoardProps, type FoldResult, type FoldResultEvent } from './board-types';

export { factResult, joinResults, widgetProps } from './board-logic';
import { clamp, factResult, joinResults, widgetProps } from './board-logic';

function paperFacts(fold: Record<string, FoldResult>): BoardFacts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'sim', machine: 'paper', kernel: '', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: 'paper',
    vars: {},
    procs: [],
    files: {},
    term: {},
    fold,
  };
}

const isResult = (ev: NewEvent): ev is FoldResultEvent & NewEvent => ev.kind === 'x.fold.result' && typeof (ev as { id?: unknown }).id === 'string';

export function mountBoard(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = raw as BoardProps;
  const drawn = ctx.examTasks?.length ? new Set(ctx.examTasks) : null;
  const items = props.items.filter((i) => !drawn || drawn.has(i.id));
  const parts = new Map<string, FoldResult>();
  // A prediction or a picture question counts with its first answer: later answers to the same part are ignored.
  const firstOnly = new Set<string>();
  const results: Record<string, FoldResult> = {};
  const mounts: Mounted[] = [];
  const report = () => ctx.reportFacts?.({ paper: paperFacts({ ...results }) });

  const list = h('ol.ex2-board', { 'aria-label': t(bi('Задания со складыванием', 'Folding tasks')) });
  el.append(h('h2', {}, t(bi('Доска заданий', 'Task board'))), list);
  for (const item of items) {
    const card = h('li.ex2-board-card', { 'data-board-id': item.id }, h('h3', {}, t(item.title)), prose(item.prompt));
    list.append(card);
    for (const w of widgetProps(item.id, item.fold, item.prompt)) {
      const host = h('div.widget-host');
      card.append(host);
      const reg: WidgetReg | undefined = registry.widgets.get(w.widget);
      if (!reg) {
        host.append(h('p.err', {}, t(bi(`Виджет движка складывания ${w.widget} не загрузился, поэтому задание сейчас выполнить нельзя.`, `The fold engine widget ${w.widget} did not load, so the task cannot be done now.`))));
        continue;
      }
      const partId = String(w.props.id);
      const take = (r: FoldResult) => {
        if (w.widget === 'fold.predict' || w.widget === 'fold.pick') {
          if (firstOnly.has(partId)) return;
          firstOnly.add(partId);
        }
        parts.set(partId, r);
        results[item.id] = joinResults(item, parts);
        report();
      };
      const inner: WidgetCtx = {
        ...ctx,
        exam: true,
        examTasks: [partId],
        record(ev) {
          if (!isResult(ev) || ev.id !== partId) return;
          take({ solved: !!ev.solved, score: clamp(ev.score), ...(ev.folds !== undefined ? { folds: ev.folds } : {}) });
        },
        // Engine widgets that report facts in their exam mode (fold.design: facts.design[id]; fold.exam of R-P9-4: facts.fold[id]).
        reportFacts(machines) {
          const r = factResult(machines, partId);
          if (r) take(r);
        },
        complete() {},
      };
      mounts.push(reg.mount(host, w.props, inner));
    }
  }
  report();
  return {
    dispose: () => mounts.splice(0).forEach((m) => m.dispose()),
    describe: () => items.map((i) => `${t(i.title)}: ${results[i.id]?.solved ? '✓' : '·'}`).join('\n'),
  };
}

export const examBoard: WidgetReg = { id: BOARD_WIDGET, mount: mountBoard };
