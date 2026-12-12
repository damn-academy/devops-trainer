// The DOM layer of textmark: draws a text as tappable tokens, lets the learner
// select a word, a run of words or the gap between words, and draws the
// corrections as proofreading marks on the screen: struck text with the
// correction above it, a caret ⁁ with the inserted text, a doubled underline
// for a change of case. Selection snaps to whole tokens, so a phone needs no
// precise dragging: tap a word, then widen the selection with the arrows; on
// a computer a mouse selection works too.

import { h } from '../../core/dom';
import { tokenize, type Token } from '../textkit/tokenize';
import type { Mark } from './model';

export type Selection = { kind: 'span'; start: number; end: number } | { kind: 'gap'; at: number };

/** A highlight drawn after a check: a span of the shown text with a class and a click handler. */
export interface Decoration {
  start: number;
  end: number;
  cls: string;
  title?: string;
  onClick?: () => void;
}

export interface MarkerOptions {
  text: string;
  marks: Mark[];
  selection?: Selection | null;
  decorations?: Decoration[];
  /** Show non-breaking spaces as ° and ordinary ones as · (the typography toggle). */
  invisibles?: boolean;
  readOnly?: boolean;
  onSelect?(sel: Selection | null): void;
}

const NBSP = /[  ]/u;

export function showSpaces(s: string, on: boolean): string {
  if (!on) return s;
  return s.replace(/[  ]/gu, '⍽').replace(/ /g, '·');
}

/** Token offsets for a DOM point inside the marker (mouse selection). */
function offsetOf(node: Node | null, edge: 'start' | 'end'): number | null {
  let el: Node | null = node;
  while (el && !(el instanceof HTMLElement && el.dataset.s !== undefined)) el = el.parentNode;
  if (!el) return null;
  const e = el as HTMLElement;
  return Number(edge === 'start' ? e.dataset.s : e.dataset.e);
}

export function renderMarker(root: HTMLElement, o: MarkerOptions): void {
  const tokens = tokenize(o.text);
  const marks = [...o.marks].sort((a, b) => a.start - b.start || a.end - b.end);
  const sel = o.selection ?? null;
  const paras: HTMLElement[] = [h('p.tm-p')];
  const add = (el: Node) => paras[paras.length - 1].append(el);
  const decoFor = (t: Token) => (o.decorations ?? []).filter((d) => (d.start === d.end ? d.start === t.start : d.start < t.end && t.start < d.end));
  const insertsAt = (at: number) => marks.filter((m) => m.start === m.end && m.start === at);

  const caret = (m: Mark) =>
    h('span.tm-ins', { 'data-mark': m.id, title: m.text }, h('span.tm-caret', { 'aria-hidden': 'true' }, '⁁'), h('span.tm-sup', {}, showSpaces(m.text, true)));
  /** The gap after the last word of a paragraph: an end-of-line mark is inserted here. */
  const eol = (at: number) => {
    const cls = ['tm-tok', 'tm-space', 'tm-eol'];
    if (sel?.kind === 'gap' && sel.at === at) cls.push('tm-sel');
    for (const d of (o.decorations ?? []).filter((d) => d.start === d.end && d.start === at)) cls.push(d.cls);
    const el = h(`span.${cls.join('.')}`, { 'data-s': at, 'data-e': at }, ' ');
    for (const m of insertsAt(at)) el.prepend(caret(m));
    return el;
  };

  tokens.forEach((t, i) => {
    if (t.kind === 'space' && t.text.includes('\n')) {
      add(eol(t.start));
      paras.push(h('p.tm-p'));
      return;
    }
    // An insertion before a word or a mark that is not at a space (a quote before a word).
    if (t.kind !== 'space') for (const m of insertsAt(t.start)) if (tokens[i - 1]?.kind !== 'space') add(caret(m));
    const covering = marks.find((m) => m.start < m.end && m.start < t.end && t.start < m.end);
    const isFirst = covering && covering.start >= t.start && covering.start < t.end;
    const cls = ['tm-tok', `tm-${t.kind}`];
    if (covering) cls.push(covering.kind === 'case' ? 'tm-case' : 'tm-del');
    if (sel?.kind === 'span' && sel.start < t.end && t.start < sel.end) cls.push('tm-sel');
    if (sel?.kind === 'gap' && t.kind === 'space' && sel.at === t.start) cls.push('tm-sel');
    if (t.kind === 'space' && NBSP.test(t.text)) cls.push('tm-nbsp');
    const decos = decoFor(t);
    for (const d of decos) cls.push(d.cls);
    const el = h(`span.${cls.join('.')}`, { 'data-s': t.start, 'data-e': t.end, title: decos.find((d) => d.title)?.title }, showSpaces(t.text, !!o.invisibles));
    if (t.kind === 'space') for (const m of insertsAt(t.start)) el.prepend(caret(m));
    if (covering && isFirst && covering.kind !== 'delete') el.prepend(h('span.tm-sup', { 'data-mark': covering.id }, showSpaces(covering.text, true)));
    if (covering && isFirst && covering.kind === 'delete') el.prepend(h('span.tm-sup.tm-delsign', { 'data-mark': covering.id, 'aria-label': 'delete' }, '⸗'));
    const click = decos.find((d) => d.onClick)?.onClick;
    if (click) el.addEventListener('click', (ev) => { ev.stopPropagation(); click(); });
    add(el);
  });
  if (!o.text.endsWith('\n')) add(eol(o.text.length));

  // Keyboard: the text is one tab stop; the arrow keys move between words and gaps, Enter or Space selects.
  const stops = paras.flatMap((p) => [...p.querySelectorAll<HTMLElement>('.tm-tok')]);
  const want = Number(root.dataset.focus ?? NaN);
  const current = stops.find((el) => Number(el.dataset.s) === want) ?? stops[0];
  for (const el of stops) el.tabIndex = el === current ? 0 : -1;
  for (const el of stops) if (el.classList.contains('tm-space')) el.setAttribute('aria-label', 'gap');

  root.replaceChildren(...paras);
  if (root.dataset.kbd === '1' && current && !o.readOnly) current.focus({ preventScroll: false });
  root.dataset.kbd = '';
  root.classList.add('tm');
  root.classList.toggle('tm-readonly', !!o.readOnly);
  root.classList.toggle('tm-inv', !!o.invisibles);
  if (o.readOnly || !o.onSelect) return;

  const onSelect = o.onSelect;
  root.onkeydown = (ev) => {
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const go = (i: number) => {
      const el = stops[Math.max(0, Math.min(stops.length - 1, i))];
      for (const x of stops) x.tabIndex = x === el ? 0 : -1;
      root.dataset.focus = el.dataset.s;
      el.focus();
    };
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); go(at + 1); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); go(at - 1); }
    else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      root.dataset.focus = stops[at].dataset.s;
      root.dataset.kbd = '1';
      stops[at].click();
    }
  };
  root.onclick = (ev) => {
    const s = window.getSelection();
    if (s && !s.isCollapsed && root.contains(s.anchorNode)) return; // handled by mouseup
    const tokEl = (ev.target as HTMLElement).closest<HTMLElement>('[data-s]');
    if (!tokEl) return onSelect(null);
    const start = Number(tokEl.dataset.s);
    const end = Number(tokEl.dataset.e);
    if (tokEl.classList.contains('tm-space')) return onSelect(sel?.kind === 'gap' && sel.at === start ? null : { kind: 'gap', at: start });
    if (sel?.kind === 'span' && sel.start === start && sel.end === end) return onSelect(null);
    onSelect({ kind: 'span', start, end });
  };
  root.onmouseup = () => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return;
    const r = s.getRangeAt(0);
    const a = offsetOf(r.startContainer, 'start');
    const b = offsetOf(r.endContainer, 'end');
    s.removeAllRanges();
    if (a === null || b === null || b <= a) return;
    // Trim spaces at the edges: a selection is a run of words and marks.
    const toks = tokenize(o.text).filter((t) => t.kind !== 'space' && t.start >= a && t.end <= b);
    if (toks.length) onSelect({ kind: 'span', start: toks[0].start, end: toks[toks.length - 1].end });
  };
}

/** Widen a span selection by one token to the left or right (the phone's way to select several words). */
export function widen(text: string, sel: Selection, dir: -1 | 1): Selection {
  if (sel.kind !== 'span') return sel;
  const toks = tokenize(text).filter((t) => t.kind !== 'space');
  if (dir < 0) {
    const prev = [...toks].reverse().find((t) => t.end <= sel.start);
    return prev ? { ...sel, start: prev.start } : sel;
  }
  const next = toks.find((t) => t.start >= sel.end);
  return next ? { ...sel, end: next.end } : sel;
}
