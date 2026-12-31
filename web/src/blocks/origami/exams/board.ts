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
import { bi, t, type Bi } from '../../../core/i18n';
import { registry } from '../../../core/registry';
import type { Mounted, NewEvent, WidgetCtx, WidgetReg } from '../../../core/types';
import { prose } from '../../../app/common';
import { BOARD_WIDGET, type BoardFacts, type BoardItem, type BoardProps, type FoldResult, type FoldResultEvent } from './board-types';
import type { FoldItem, TreeDef } from './types';

/** A tree in the form of fold.design: nodes with editor positions (a ring; the editor lays them out again) and edges as objects. */
export function designTree(tree: TreeDef): { nodes: { id: string; at: [number, number] }[]; edges: { a: string; b: string; len: number }[] } {
  const n = tree.nodes.length;
  return {
    nodes: tree.nodes.map((id, i) => ({ id, at: [0.5 + 0.4 * Math.cos((2 * Math.PI * i) / n), 0.5 + 0.4 * Math.sin((2 * Math.PI * i) / n)] })),
    edges: tree.edges.map(([a, b, len]) => ({ a, b, len })),
  };
}

/** The props an engine widget gets for one task: the task without its reference solution. */
export function widgetProps(id: string, fold: FoldItem, prompt: Bi = bi('', '')): { widget: string; props: Record<string, unknown> }[] {
  const mode = 'exam';
  switch (fold.widget) {
    case 'fold.task':
      return [{ widget: fold.widget, props: { id, mode, start: fold.start, goal: fold.goal } }];
    case 'fold.predict':
      // «Three steps in a row» is three predictions of consecutive steps; the board joins them.
      return Array.from({ length: fold.count }, (_, i) => ({ widget: fold.widget, props: { id: fold.count === 1 ? id : `${id}.${i + 1}`, mode, model: fold.model, step: fold.step + i } }));
    case 'fold.cp':
      return [{ widget: fold.widget, props: { id, mode, task: fold.task } }];
    case 'fold.construct':
      return [{ widget: fold.widget, props: { id, mode, task: fold.task, ...(fold.maxFolds ? { maxFolds: fold.maxFolds } : {}) } }];
    case 'fold.assembly':
      return [{ widget: fold.widget, props: { id, mode, model: fold.model, task: 'colour', colours: fold.colours, rule: fold.rule } }];
    case 'fold.design':
      // fold.design (package P10) solves a packing in its exam mode `tasks` and reports facts.design[id].
      return [{ widget: fold.widget, props: { id, mode: 'tasks', tasks: [{ kind: 'pack', id, prompt, tree: designTree(fold.tree), minScale: fold.minScale }] } }];
  }
}

/** The result of a task from the results of its parts: every part solved; a construction within its fold budget. */
export function joinResults(item: BoardItem, parts: Map<string, FoldResult>): FoldResult {
  const ids = widgetProps(item.id, item.fold).map((w) => String(w.props.id));
  const got = ids.map((id) => parts.get(id));
  const folds = got[0]?.folds;
  const within = item.fold.widget !== 'fold.construct' || !item.fold.maxFolds || folds === undefined || folds <= item.fold.maxFolds;
  const solved = got.every((r) => r?.solved) && within;
  const score = got.reduce((s, r) => s + (r?.score ?? 0), 0) / ids.length;
  return { solved, score: solved ? 1 : Math.min(score, 0.99), ...(folds !== undefined ? { folds } : {}) };
}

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

const clamp = (x: unknown) => Math.max(0, Math.min(1, Number(x) || 0));

/** A task's result in the facts an engine widget reported, if it reported one. */
export function factResult(machines: Record<string, unknown>, id: string): FoldResult | null {
  for (const f of Object.values(machines)) {
    const m = f as { design?: Record<string, { pass?: boolean; score?: number }>; fold?: Record<string, { solved?: boolean; score?: number; folds?: number }> };
    const d = m.design?.[id];
    if (d) return { solved: !!d.pass, score: clamp(d.score ?? (d.pass ? 1 : 0)) };
    const fo = m.fold?.[id];
    if (fo) return { solved: !!fo.solved, score: clamp(fo.score ?? (fo.solved ? 1 : 0)), ...(fo.folds !== undefined ? { folds: fo.folds } : {}) };
  }
  return null;
}

const isResult = (ev: NewEvent): ev is FoldResultEvent & NewEvent => ev.kind === 'x.fold.result' && typeof (ev as { id?: unknown }).id === 'string';

export function mountBoard(el: HTMLElement, raw: unknown, ctx: WidgetCtx): Mounted {
  const props = raw as BoardProps;
  const drawn = ctx.examTasks?.length ? new Set(ctx.examTasks) : null;
  const items = props.items.filter((i) => !drawn || drawn.has(i.id));
  const parts = new Map<string, FoldResult>();
  // A prediction counts with its first answer: later answers to the same step are ignored.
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
        if (w.widget === 'fold.predict') {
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
