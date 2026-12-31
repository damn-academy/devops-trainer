// The view of the step tracer, the notional machine of the course (du
// Boulay; Sorva; Python Tutor by Guo): frames stacked from the bottom on
// the left, objects on the right, arrows from names and cells to objects.
// Two modes: "values in the frame" (lists printed in place, modules 5–7 of
// csintro) and "objects and references" (arrows, from module 8). A table
// "step — line — names and values" is the text form for screen readers.

import { h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { HeapObj, LangId, TraceStep, TraceVal } from './types';

const T = {
  frames: bi('Кадры', 'Frames'),
  objects: bi('Объекты', 'Objects'),
  global: bi('глобальный кадр', 'global frame'),
  ret: bi('возвращает', 'returns'),
  empty: bi('пока нет имён', 'no names yet'),
  more: bi('ещё {n}', '{n} more'),
  step: bi('Шаг', 'Step'),
  line: bi('Строка', 'Line'),
  names: bi('Имена и значения', 'Names and values'),
  runs: bi('Сколько раз выполнилась', 'Times it ran'),
};

const fill = (s: string, n: number) => s.replace('{n}', String(n));

/** How many times each line started running in steps 0..upto (line events only). */
export function lineRuns(steps: TraceStep[], upto = steps.length - 1): Map<number, number> {
  const out = new Map<number, number>();
  for (let i = 0; i <= upto && i < steps.length; i++) if (steps[i].event === 'line') out.set(steps[i].line, (out.get(steps[i].line) ?? 0) + 1);
  return out;
}

/**
 * Lines with code that the recorded run never reached: the tracer greys them,
 * so the branch that ran stands out (csintro 5.3). Blank lines, comments,
 * closing brackets and headers that carry no code of their own (`else:`,
 * `try:`, `finally:`, `} else {`) are never greyed, because the interpreter
 * reports no step for them even when their block runs. A recording cut by
 * the step limit greys nothing: the rest of the program may still run.
 */
export function unreachedLines(src: string, steps: TraceStep[], truncated = false): number[] {
  if (truncated || !steps.length) return [];
  const ran = new Set(steps.filter((s) => s.event === 'line').map((s) => s.line));
  const out: number[] = [];
  src.split('\n').forEach((text, i) => {
    const x = text.trim();
    if (!x || x.startsWith('#') || x.startsWith('//') || /^[)\]}]+[;,]?$/.test(x)) return;
    if (/^(else|try|finally)\s*:$/.test(x) || /^\}?\s*(else|try|finally)\s*\{?$/.test(x)) return;
    if (!ran.has(i + 1)) out.push(i + 1);
  });
  return out;
}

/** The table «line — how many times it ran» for the whole recording (csintro 5.4: an endless loop shows its two lines running over and over). */
export function runsTable(steps: TraceStep[]): HTMLTableElement {
  const runs = [...lineRuns(steps).entries()].sort((a, b) => a[0] - b[0]);
  return <HTMLTableElement>h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t(T.line)), h('th', {}, t(T.runs)))), h('tbody', {}, ...runs.map(([line, n]) => h('tr', {}, h('td', {}, String(line)), h('td', {}, String(n))))));
}

/** A value printed in place: primitives as they are, objects through the heap. */
export function inlineRepr(v: TraceVal, heap: Record<string, HeapObj>, lang: LangId, depth = 0): string {
  if ('p' in v) return v.p;
  const o = heap[v.ref];
  if (!o || depth > 4) return '…';
  const inner = (x: TraceVal) => inlineRepr(x, heap, lang, depth + 1);
  const more = o.more ? `, …${o.more}` : '';
  switch (o.kind) {
    case 'list':
      return `[${(o.items ?? []).map(inner).join(', ')}${more}]`;
    case 'tuple':
      return `(${(o.items ?? []).map(inner).join(', ')}${o.items?.length === 1 ? ',' : ''}${more})`;
    case 'set':
      return lang === 'python' ? `{${(o.items ?? []).map(inner).join(', ')}${more}}` : `Set {${(o.items ?? []).map(inner).join(', ')}}`;
    case 'dict':
      return `{${(o.entries ?? []).map(([k, x]) => `${inner(k)}: ${inner(x)}`).join(', ')}${more}}`;
    case 'object':
      return `${o.type}(${(o.fields ?? []).map(([k, x]) => `${k}=${inner(x)}`).join(', ')})`;
    default:
      return o.repr ?? o.type;
  }
}

export interface TraceViewOpts {
  mode: 'simple' | 'full';
  lang: LangId;
}

/** Draws one step into `host`; returns a function that redraws the arrows (on resize). */
export function renderStep(host: HTMLElement, step: TraceStep, opts: TraceViewOpts): () => void {
  host.replaceChildren();
  const anchors: { from: HTMLElement; ref: string }[] = [];
  const boxes = new Map<string, HTMLElement>();
  const full = opts.mode === 'full';

  const cell = (v: TraceVal): HTMLElement => {
    if ('p' in v) return h('span.tr-prim', { 'data-type': v.type }, v.p);
    if (!full) return h('span.tr-prim.tr-inline', {}, inlineRepr(v, step.heap, opts.lang));
    const dot = h('span.tr-ref', { 'aria-label': `→ ${inlineRepr(v, step.heap, opts.lang)}`, title: inlineRepr(v, step.heap, opts.lang) }, '');
    anchors.push({ from: dot, ref: v.ref });
    return dot;
  };

  const frames = h('div.tr-frames', {}, h('h4.tr-h', {}, t(T.frames)));
  // Newest on top, the global frame at the bottom.
  for (const f of [...step.frames].reverse()) {
    const active = f === step.frames[step.frames.length - 1];
    const rows = f.vars.length
      ? f.vars.map(([name, v]) => h('div.tr-var', {}, h('span.tr-name', {}, name), cell(v)))
      : [h('div.tr-var.muted', {}, t(T.empty))];
    const title = f.func === 'global' ? t(T.global) : f.func;
    const box = h(`div.tr-frame${active ? '.active' : ''}`, {}, h('div.tr-ftitle', {}, title), ...rows);
    if (active && step.event === 'return' && step.ret) box.append(h('div.tr-var.tr-ret', {}, h('span.tr-name', {}, t(T.ret)), cell(step.ret)));
    frames.append(box);
  }

  const objects = h('div.tr-objects', {}, h('h4.tr-h', {}, t(T.objects)));
  if (full) {
    // Objects in the order they are first reached from the frames, then the rest.
    const order: string[] = [];
    const visit = (v: TraceVal) => {
      if (!('ref' in v) || order.includes(v.ref) || !step.heap[v.ref]) return;
      order.push(v.ref);
      const o = step.heap[v.ref];
      for (const x of o.items ?? []) visit(x);
      for (const [k, x] of o.entries ?? []) {
        visit(k);
        visit(x);
      }
      for (const [, x] of o.fields ?? []) visit(x);
    };
    for (const f of step.frames) for (const [, v] of f.vars) visit(v);
    if (step.ret) visit(step.ret);
    for (const id of order) {
      const o = step.heap[id];
      const body = h('div.tr-obody', {});
      if (o.items) o.items.forEach((x, i) => body.append(h('div.tr-item', {}, h('span.tr-idx', {}, String(i)), cell(x))));
      if (o.entries) for (const [k, x] of o.entries) body.append(h('div.tr-item', {}, h('span.tr-key', {}, 'p' in k ? k.p : inlineRepr(k, step.heap, opts.lang)), cell(x)));
      if (o.fields) for (const [k, x] of o.fields) body.append(h('div.tr-item', {}, h('span.tr-key', {}, k), cell(x)));
      if (!o.items && !o.entries && !o.fields) body.append(h('span.tr-prim', {}, o.repr ?? ''));
      if (o.more) body.append(h('div.tr-item.muted', {}, fill(t(T.more), o.more)));
      const box = h(`div.tr-obj.tr-${o.kind}`, {}, h('div.tr-otype', {}, o.type), body);
      boxes.set(id, box);
      objects.append(box);
    }
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'tr-arrows');
  svg.setAttribute('aria-hidden', 'true');
  const grid = h(`div.tr-grid${full ? '' : '.simple'}`, {}, frames, ...(full ? [objects] : []));
  grid.append(svg);
  host.append(grid);

  const draw = () => {
    svg.replaceChildren();
    const g = grid.getBoundingClientRect();
    svg.setAttribute('width', String(g.width));
    svg.setAttribute('height', String(g.height));
    for (const a of anchors) {
      const box = boxes.get(a.ref);
      if (!box) continue;
      const s = a.from.getBoundingClientRect();
      const d = box.getBoundingClientRect();
      const x1 = s.left + s.width / 2 - g.left;
      const y1 = s.top + s.height / 2 - g.top;
      const x2 = d.left - g.left;
      const y2 = d.top + 12 - g.top;
      const back = x2 < x1;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const c = Math.max(30, Math.abs(x2 - x1) / 2);
      path.setAttribute('d', back ? `M${x1},${y1} C${x1 + 40},${y1} ${d.right - g.left + 40},${y2} ${d.right - g.left},${y2}` : `M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`);
      path.setAttribute('class', 'tr-arrow');
      svg.append(path);
      const head = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      head.setAttribute('cx', String(back ? d.right - g.left : x2));
      head.setAttribute('cy', String(y2));
      head.setAttribute('r', '3');
      head.setAttribute('class', 'tr-head');
      svg.append(head);
    }
  };
  requestAnimationFrame(draw);
  return draw;
}

/** The text form of the whole trace: one row per step with the names of the active frame. */
export function traceTable(steps: TraceStep[], lang: LangId): HTMLTableElement {
  const rows = steps.map((s, i) => {
    const top = s.frames[s.frames.length - 1];
    const names = top ? top.vars.map(([n, v]) => `${n} = ${inlineRepr(v, s.heap, lang)}`).join('; ') : '';
    return h('tr', {}, h('td', {}, String(i + 1)), h('td', {}, String(s.line)), h('td', {}, `${s.func === 'global' ? '' : s.func + ': '}${names}${s.event === 'return' && s.ret ? ` → ${inlineRepr(s.ret, s.heap, lang)}` : ''}`));
  });
  return <HTMLTableElement>h('table.tr-table', {}, h('thead', {}, h('tr', {}, h('th', {}, t(T.step)), h('th', {}, t(T.line)), h('th', {}, t(T.names)))), h('tbody', {}, ...rows));
}
