// Controls of fold.design: labelled buttons, sliders, switches and lists,
// the explanation card under the stage and the status line that says in a
// full sentence what the model shows now.

import { h } from '../../../../core/dom';
import { t, type Bi } from '../../../../core/i18n';
import type { Vec } from '../types';

export const fmtNum = (x: number, d = 2): string => {
  const s = x.toFixed(d);
  return t({ ru: s.replace('.', ','), en: s });
};

export function button(label: Bi, onClick: () => void, o: { title?: Bi; small?: boolean } = {}): HTMLButtonElement {
  return h('button.btn' + (o.small ? '.small' : ''), { type: 'button', onclick: onClick, ...(o.title ? { title: t(o.title) } : {}) }, t(label)) as HTMLButtonElement;
}

export function slider(label: Bi, min: number, max: number, step: number, value: number, onInput: (v: number) => void, show: (v: number) => string = (v) => fmtNum(v)): { el: HTMLElement; set(v: number): void; input: HTMLInputElement } {
  const out = h('output.fd-val', {}, show(value));
  const input = h('input', { type: 'range', min, max, step, value, 'aria-label': t(label) }) as HTMLInputElement;
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = show(v);
    onInput(v);
  });
  return {
    el: h('label.fd-slider', {}, h('span.fd-lab', {}, t(label)), input, out),
    input,
    set(v: number) { input.value = String(v); out.textContent = show(v); },
  };
}

export function toggle(label: Bi, value: boolean, onChange: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox' }) as HTMLInputElement;
  input.checked = value;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label.fd-toggle', {}, input, h('span', {}, t(label)));
}

export function select<T extends string>(label: Bi, opts: { id: T; label: Bi }[], value: T, onChange: (v: T) => void): HTMLElement {
  const sel = h('select', { 'aria-label': t(label) }, ...opts.map((o) => h('option', { value: o.id, ...(o.id === value ? { selected: true } : {}) }, t(o.label)))) as HTMLSelectElement;
  sel.addEventListener('change', () => onChange(sel.value as T));
  return h('label.fd-select', {}, h('span.fd-lab', {}, t(label)), sel);
}

/** The card under the stage: what the clicked element is, in full sentences. */
export function card(): { el: HTMLElement; show(title: Bi, body: Bi[]): void; clear(): void } {
  const el = h('div.fd-card', { role: 'status', 'aria-live': 'polite' });
  return {
    el,
    show(title, body) {
      el.replaceChildren(h('strong', {}, t(title)), ...body.map((b) => h('p', {}, t(b))));
      el.hidden = false;
    },
    clear() { el.replaceChildren(); el.hidden = true; },
  };
}

/** The status line above the stage. */
export function status(): { el: HTMLElement; set(b: Bi, tone?: 'ok' | 'warn' | 'err' | ''): void } {
  const el = h('p.fd-status', { 'aria-live': 'polite' });
  return { el, set(b, tone = '') { el.textContent = t(b); el.className = 'fd-status' + (tone ? ` fd-${tone}` : ''); } };
}

/** The point of the sheet under a pointer event on an SVG drawn by sheetSvg. */
export function sheetPoint(svg: SVGSVGElement, e: PointerEvent | MouseEvent, pad: number, size: number): Vec {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = ((e.clientX - r.left) / r.width) * vb.width + vb.x;
  const y = ((e.clientY - r.top) / r.height) * vb.height + vb.y;
  return [(x - pad) / size, 1 - (y - pad) / size];
}
