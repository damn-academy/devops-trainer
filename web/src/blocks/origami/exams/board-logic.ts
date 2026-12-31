// Pure parts of the exam board: the props each engine widget gets, how the
// parts of a task join into its result, and how results are read from the
// facts an engine widget reports. Kept apart from the DOM code for tests.

import { bi, type Bi } from '../../../core/i18n';
import type { BoardItem, FoldResult } from './board-types';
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
function withoutReference<T extends object>(task: T): T {
  if (!('reference' in task)) return task;
  const { reference: _omit, ...rest } = task as T & { reference: unknown };
  return rest as T;
}

export function widgetProps(id: string, fold: FoldItem, prompt: Bi = bi('', '')): { widget: string; props: Record<string, unknown> }[] {
  const mode = 'exam';
  switch (fold.widget) {
    case 'fold.task':
      return [{ widget: fold.widget, props: { id, mode, start: fold.start, goal: fold.goal } }];
    case 'fold.predict':
      // «Three steps in a row» is three predictions of consecutive steps; the board joins them.
      return Array.from({ length: fold.count }, (_, i) => ({ widget: fold.widget, props: { id: fold.count === 1 ? id : `${id}.${i + 1}`, mode, model: fold.model, step: fold.step + i } }));
    case 'fold.cp':
      // The cp widget judges by the theorems and the solver; the reference assignment stays on the server side of the exam data.
      return [{ widget: fold.widget, props: { id, mode, task: withoutReference(fold.task) } }];
    case 'fold.construct':
      return [{ widget: fold.widget, props: { id, mode, task: fold.task, ...(fold.maxFolds ? { maxFolds: fold.maxFolds } : {}) } }];
    case 'fold.assembly':
      return [{ widget: fold.widget, props: { id, mode, model: fold.model, task: 'colour', colours: fold.colours, rule: fold.rule } }];
    case 'fold.design':
      // fold.design (package P10) solves a packing in its exam mode `tasks` and reports facts.design[id].
      return [{ widget: fold.widget, props: { id, mode: 'tasks', tasks: [{ kind: 'pack', id, prompt, tree: designTree(fold.tree), minScale: fold.minScale }] } }];
    case 'fold.widget':
      return [{ widget: fold.mount, props: { ...fold.props, id, mode } }];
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

export const clamp = (x: unknown) => Math.max(0, Math.min(1, Number(x) || 0));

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

