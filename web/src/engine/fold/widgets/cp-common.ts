// Shared parts of fold.cp and fold.construct: the board's SVG frame, the
// line styles of mountain, valley and unassigned creases, hints, the series
// of tasks with its progress bar, and the result event for exam boards
// (`x.fold.result`, request R-P14-2). Not a widget itself.

import { h, s } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { WidgetCtx } from '../../../core/types';
import type { Vec2 } from '../types';

const CSS = `
.fold-cpw { font-family: var(--font-ui); display: flex; flex-direction: column; gap: 10px; }
.fold-cpw h3 { margin: 0; font-size: 1.05rem; }
.fold-cpw p { margin: 0; }
.fold-cpw-prompt { font-family: var(--font-text); }
.fold-cpw-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.fold-cpw-board { width: 100%; max-width: 440px; touch-action: manipulation; }
.fold-cpw-board svg { width: 100%; height: auto; display: block; background: var(--surface); border-radius: 8px; }
.fold-cpw-sheet { fill: var(--surface); stroke: var(--ink); stroke-width: 2; }
.fold-cpw-line { fill: none; stroke-width: 2.4; stroke-linecap: round; }
.fold-cpw-line.m { stroke: var(--c-err); stroke-dasharray: 12 4 2 4 2 4; }
.fold-cpw-line.v { stroke: var(--link); stroke-dasharray: 9 6; }
.fold-cpw-line.u { stroke: var(--muted); stroke-width: 1.4; }
.fold-cpw-line.edge { stroke: var(--ink); stroke-width: 1.6; }
.fold-cpw-line.given { stroke: var(--ink-2); stroke-width: 1.4; stroke-dasharray: 2 4; }
.fold-cpw-line.crease { stroke: var(--ink); stroke-width: 1.4; }
.fold-cpw-line.cand { stroke: var(--c-warn); stroke-width: 2.4; stroke-dasharray: 6 4; }
.fold-cpw-hit { fill: none; stroke: transparent; stroke-width: 18; cursor: pointer; pointer-events: stroke; }
.fold-cpw-hit:focus { outline: none; }
.fold-cpw-hit:focus-visible, .fold-cpw-hit.sel { stroke: color-mix(in oklch, var(--focus) 35%, transparent); }
.fold-cpw-pt { fill: var(--surface); stroke: var(--ink); stroke-width: 1.6; cursor: pointer; }
.fold-cpw-pt.given { fill: var(--ink); }
.fold-cpw-pt:focus { outline: none; }
.fold-cpw-pt:focus-visible, .fold-cpw-pt.sel { fill: var(--focus); }
.fold-cpw-ring { fill: none; stroke: var(--c-err); stroke-width: 3; }
.fold-cpw-goal { fill: none; stroke: var(--c-ok); stroke-width: 2.4; stroke-dasharray: 4 3; }
.fold-cpw-dir { fill: var(--bg-2); stroke: var(--ink-2); stroke-width: 1.2; cursor: pointer; }
.fold-cpw-dir:focus { outline: none; }
.fold-cpw-dir:focus-visible, .fold-cpw-dir:hover { fill: var(--focus); }
.fold-cpw-label { font: 600 13px var(--font-ui); fill: var(--ink-2); paint-order: stroke; stroke: var(--surface); stroke-width: 3; }
.fold-cpw-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.88rem; color: var(--ink-2); }
.fold-cpw-legend svg { width: 34px; height: 10px; vertical-align: middle; margin-right: 4px; }
.fold-cpw-status { min-height: 1.4em; }
.fold-cpw-status.ok { color: var(--c-ok); }
.fold-cpw-status.bad { color: var(--c-err); }
.fold-cpw-progress { height: 6px; border-radius: 3px; background: var(--bg-2); overflow: hidden; }
.fold-cpw-progress > div { height: 100%; background: var(--c-ok); transition: width 0.3s var(--ease); }
.fold-cpw-opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
.fold-cpw-opt { border: 1px solid var(--line); border-radius: 8px; background: var(--surface); padding: 6px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; align-items: center; font: inherit; color: var(--ink); min-height: 44px; }
.fold-cpw-opt svg { width: 100%; height: auto; max-height: 160px; }
.fold-cpw-opt[aria-pressed='true'] { border-color: var(--ink); box-shadow: 0 0 0 2px var(--focus); }
.fold-cpw-opt.ok { border-color: var(--c-ok); }
.fold-cpw-opt.bad { border-color: var(--c-err); }
.fold-cpw-tools .btn[aria-pressed='true'] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
.fold-cpw-hint { color: var(--ink-2); font-family: var(--font-text); }
`;

export function ensureCpCss(doc: Document = document): void {
  if (doc.getElementById('fold-cpw-css')) return;
  const st = doc.createElement('style');
  st.id = 'fold-cpw-css';
  st.textContent = CSS;
  doc.head.append(st);
}

/** Screen frame of a sheet: paper coordinates (y up) to SVG user units (y down). */
export interface Frame {
  size: number;
  pad: number;
  x0: number;
  y1: number;
  k: number;
  w: number;
  h: number;
}

export function frameOf(sheet: Vec2[], size = 400, pad = 22): Frame {
  const xs = sheet.map((p) => p[0]);
  const ys = sheet.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const k = (size - 2 * pad) / Math.max(x1 - x0, y1 - y0);
  return { size, pad, x0, y1, k, w: (x1 - x0) * k + 2 * pad, h: (y1 - y0) * k + 2 * pad };
}

export const toScreen = (f: Frame, p: Vec2): Vec2 => [f.pad + (p[0] - f.x0) * f.k, f.pad + (f.y1 - p[1]) * f.k];

export function svgBoard(f: Frame, label: string): SVGSVGElement {
  return s('svg', { viewBox: `0 0 ${f.w} ${f.h}`, role: 'group', 'aria-label': label }) as SVGSVGElement;
}

export function lineEl(f: Frame, a: Vec2, b: Vec2, cls: string): SVGElement {
  const [x1, y1] = toScreen(f, a);
  const [x2, y2] = toScreen(f, b);
  return s('line', { x1, y1, x2, y2, class: cls });
}

/** A focusable, clickable wide stroke over a line. */
export function hitLine(f: Frame, a: Vec2, b: Vec2, label: string, act: () => void): SVGElement {
  const el = lineEl(f, a, b, 'fold-cpw-hit');
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  el.append(s('title', {}, label));
  el.addEventListener('click', act);
  el.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      act();
    }
  });
  return el;
}

/** A focusable, clickable point. */
export function hitPoint(f: Frame, p: Vec2, label: string, cls: string, act: () => void, r = 7): SVGElement {
  const [cx, cy] = toScreen(f, p);
  const el = s('circle', { cx, cy, r, class: cls, tabindex: 0, role: 'button', 'aria-label': label });
  el.append(s('title', {}, label));
  el.addEventListener('click', act);
  el.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      act();
    }
  });
  return el;
}

export const L = {
  mountain: bi('гора', 'mountain'),
  valley: bi('долина', 'valley'),
  unassigned: bi('не назначена', 'not assigned'),
  hint: bi('Подсказка', 'Hint'),
  next: bi('Следующая задача', 'Next task'),
  check: bi('Проверить', 'Check'),
  reset: bi('Начать заново', 'Start over'),
  undo: bi('Отменить', 'Undo'),
  taskOf: (i: number, n: number) => bi(`Задача ${i} из ${n}`, `Task ${i} of ${n}`),
  allDone: bi('Все задачи серии решены.', 'Every task of the series is solved.'),
  examSaved: bi('Ответ записан, его можно изменить до конца экзамена.', 'The answer is recorded; you can change it until the exam ends.'),
};

/** The legend of crease styles. */
export function legend(withU = true): HTMLElement {
  const item = (cls: string, text: Bi) => {
    const sv = s('svg', { viewBox: '0 0 34 10', 'aria-hidden': 'true' }, s('line', { x1: 1, y1: 5, x2: 33, y2: 5, class: `fold-cpw-line ${cls}` }));
    return h('span', {}, sv, t(text));
  };
  return h('div', { class: 'fold-cpw-legend' }, item('m', L.mountain), item('v', L.valley), withU ? item('u', L.unassigned) : null);
}

/** Hints shown one by one; at the beginner level the first is open at once. Not shown in exams. */
export function hintBox(hints: Bi[] | undefined, ctx: WidgetCtx, exam: boolean): HTMLElement | null {
  if (exam || !hints?.length) return null;
  const list = h('div', {});
  let shown = 0;
  const btn = h('button', { type: 'button', class: 'btn' }, t(L.hint));
  const more = () => {
    if (shown >= hints.length) return;
    list.append(h('p', { class: 'fold-cpw-hint' }, t(hints[shown++])));
    if (shown >= hints.length) btn.setAttribute('disabled', '');
  };
  btn.addEventListener('click', more);
  if (ctx.level === 'beginner') more();
  return h('div', {}, list, btn);
}

export interface Result {
  solved: boolean;
  score: number;
  folds?: number;
}

/**
 * Runs one task or a series. `mountTask` builds a task into its element and
 * calls `done(result)` whenever the judged state changes. Results go out as
 * `x.fold.result` events with the task id (and the series id for the whole).
 */
export function series<T extends { id: string }>(
  root: HTMLElement,
  tasks: T[],
  opts: { id?: string; exam: boolean; ctx: WidgetCtx; showProgress: boolean },
  mountTask: (el: HTMLElement, task: T, done: (r: Result) => void) => () => void,
): { dispose(): void; describe(): string } {
  const results = new Map<string, Result>();
  let idx = 0;
  let cleanup: (() => void) | null = null;
  const bar = h('div', { class: 'fold-cpw-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': tasks.length });
  const fill = h('div', { style: 'width:0%' });
  bar.append(fill);
  const counter = h('p', { class: 'fold-cpw-count' });
  const body = h('div', {});
  const nav = h('div', { class: 'fold-cpw-row' });
  const head = opts.showProgress && tasks.length > 1 ? h('div', {}, counter, bar) : null;
  root.append(...[head, body, nav].filter(Boolean) as HTMLElement[]);
  const update = () => {
    const solved = [...results.values()].filter((r) => r.solved).length;
    fill.style.width = `${(100 * solved) / Math.max(1, tasks.length)}%`;
    bar.setAttribute('aria-valuenow', String(solved));
    counter.textContent = t(L.taskOf(idx + 1, tasks.length));
  };
  const record = (task: T, r: Result) => {
    results.set(task.id, r);
    opts.ctx.record({ kind: 'x.fold.result', id: tasks.length === 1 && opts.id ? opts.id : task.id, score: r.score, solved: r.solved, ...(r.folds !== undefined ? { folds: r.folds } : {}) });
    if (tasks.length > 1 && opts.id) {
      const total = tasks.reduce((s, x) => s + (results.get(x.id)?.score ?? 0), 0) / tasks.length;
      const all = tasks.every((x) => results.get(x.id)?.solved);
      opts.ctx.record({ kind: 'x.fold.result', id: opts.id, score: total, solved: all });
    }
    if (!opts.exam && tasks.every((x) => results.get(x.id)?.solved)) opts.ctx.complete();
    update();
    renderNav();
  };
  const renderNav = () => {
    nav.replaceChildren();
    if (tasks.length < 2) return;
    const solvedHere = results.get(tasks[idx].id)?.solved;
    if (idx + 1 < tasks.length) {
      const b = h('button', { type: 'button', class: `btn${solvedHere ? ' primary' : ''}` }, t(L.next));
      if (!solvedHere && !opts.exam) b.setAttribute('disabled', '');
      b.addEventListener('click', () => show(idx + 1));
      nav.append(b);
    } else if (tasks.every((x) => results.get(x.id)?.solved)) nav.append(h('p', { class: 'fold-cpw-status ok' }, t(L.allDone)));
  };
  const show = (i: number) => {
    cleanup?.();
    idx = i;
    body.replaceChildren();
    const el = h('div', {});
    body.append(el);
    cleanup = mountTask(el, tasks[i], (r) => record(tasks[i], r));
    update();
    renderNav();
  };
  show(0);
  return {
    dispose: () => cleanup?.(),
    describe: () => {
      const solved = [...results.values()].filter((r) => r.solved).length;
      return `${t(L.taskOf(idx + 1, tasks.length))}. ${solved}/${tasks.length}.`;
    },
  };
}
