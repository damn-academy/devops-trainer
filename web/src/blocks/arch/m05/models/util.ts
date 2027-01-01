// Shared helpers of the module 5 models: number formatting in the lesson
// language, and a model with tasks. A task model is a scene of the living-
// model kit whose section counts only when its tasks have held (the lab's
// comparison with the reference, the budget task of the wafer), the way the
// plane engine counts its tasks (engine/plane/model.ts); under the drawing it
// shows one sentence about the state for a screen reader and the list of
// tasks with their marks.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { ExplainerCtx, ExplainerReg, Mounted } from '../../../../core/types';
import '../../../../engine/plane/plane.css';
import { mountScene, type Frame, type Params, type Scene, type SceneApi } from '../../../deep/explainers/kit';

export const lang = (): 'ru' | 'en' => (t(bi('ru', 'en')) === 'en' ? 'en' : 'ru');

/** A number with `digits` decimals, a decimal comma and thin groups in Russian. */
export function num(x: number, digits = 0, l: 'ru' | 'en' = lang()): string {
  const s = x.toLocaleString(l === 'ru' ? 'ru-RU' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return l === 'ru' ? s.replace(/\s/g, ' ') : s;
}
/** A percentage in the lesson language: a non-breaking space before % in Russian, none in English. */
export const pct = (x: number, digits = 0, l: 'ru' | 'en' = lang()): string => `${num(x, digits, l)}${l === 'ru' ? '\u00a0' : ''}%`;
export const numBi = (x: number, digits = 0): Bi => bi(num(x, digits, 'ru'), num(x, digits, 'en'));

export interface ModelTask<S> {
  id: string;
  label: Bi;
  pass(f: Frame<S>, p: Params): boolean;
  hint?: Bi;
}

export interface TaskModel<S> {
  scene: Scene<S>;
  tasks?: ModelTask<S>[];
  /** One or two sentences about the state, read by a screen reader. */
  describe(f: Frame<S>, p: Params): Bi;
  /** More HTML under the sentence (a comparison table, readouts). */
  extra?(f: Frame<S>, p: Params): HTMLElement | null;
  concepts?: string[];
}

const T = {
  now: bi('Сейчас', 'Now'),
  tasks: bi('Задачи модели', 'Tasks of the model'),
  allDone: bi('Все задачи модели выполнены.', 'All tasks of the model are done.'),
};

/** Which tasks hold in a state (tests and the lab check use it). */
export const taskPasses = <S>(m: TaskModel<S>, p: Params): Record<string, boolean> => {
  const full = { ...Object.fromEntries(m.scene.knobs.map((k) => [k.id, k.default])), ...p };
  const f = m.scene.run(full, new Set()).slice(-1)[0];
  return Object.fromEntries((m.tasks ?? []).map((tk) => [tk.id, tk.pass(f, full)]));
};

export function mountTaskModel<S>(m: TaskModel<S>, el: HTMLElement, ctx: ExplainerCtx): Mounted {
  const passed = new Set<string>();
  const hasTasks = !!m.tasks?.length;
  let completed = false;
  const complete = () => { if (!completed) { completed = true; ctx.onComplete(); } };
  const below = (f: Frame<S>, p: Params, _api: SceneApi, all: Frame<S>[]): HTMLElement => {
    // A task is judged on the last frame of the run: the state the learner has built.
    const last = all.at(-1) ?? f;
    const now = new Map((m.tasks ?? []).map((tk) => [tk.id, tk.pass(last, p)]));
    for (const [id, ok] of now) if (ok && !passed.has(id)) { passed.add(id); ctx.record({ kind: 'x.model.task', model: m.scene.id, task: id }); }
    const out = h('div.pl-below.m5-below', {}, h('p.pl-summary', { 'aria-live': 'polite', role: 'status' }, h('span.pl-summary-k', {}, `${t(T.now)}: `), t(m.describe(f, p))));
    const extra = m.extra?.(f, p);
    if (extra) out.append(extra);
    if (hasTasks) {
      out.append(h('div.pl-tasks', {},
        h('h4', {}, t(T.tasks)),
        h('ul', {}, ...m.tasks!.map((tk) => {
          const done = passed.has(tk.id);
          return h('li', { class: done ? 'done' : '', 'data-task': tk.id }, h('span.pl-mark', { 'aria-hidden': 'true' }, done ? '✓' : '○'), ' ', t(tk.label),
            !done && tk.hint ? h('span.pl-hint', {}, ` ${t(tk.hint)}`) : null);
        })),
        m.tasks!.every((tk) => passed.has(tk.id)) ? h('p.pl-ok', {}, t(T.allDone)) : null));
      if (m.tasks!.every((tk) => passed.has(tk.id))) queueMicrotask(complete);
    }
    return out;
  };
  return mountScene({ ...m.scene, below }, el, { ...ctx, onComplete: () => { if (!hasTasks) complete(); } });
}

export function taskExplainer<S>(m: TaskModel<S>): ExplainerReg {
  return { id: m.scene.id, title: m.scene.title, block: 'arch', summary: m.scene.summary, ...(m.concepts ? { concepts: m.concepts } : {}), mount: (el, ctx) => mountTaskModel(m, el, ctx) };
}
