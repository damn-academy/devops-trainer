// Renders a DiagramSpec as an SVG figure with clickable, focusable parts, a
// card panel, optional layers, zoom and an element list for small screens.

import { clear, h, onVisible, put, s } from '../../../../core/dom';
import { t, type Bi } from '../../../../core/i18n';
import type { ExplainerCtx, ExplainerReg, Mounted } from '../../../../core/types';
import { isEdge, type DiagramSpec, type EdgeItem, type Item, type ItemText, type NodeItem } from './types';
import { UI } from './ui';
import './diagram.css';

type Pt = [number, number];

const FONT = { label: 15, mono: 13.5, sub: 12.5, edge: 12.5, chip: 12.5, cell: 13.5, head: 14 };
/** Average glyph width in em: the UI font and the monospace font. */
const EM = { ui: 0.55, mono: 0.6 };

/** Break text into lines of at most `max` characters, keeping '\n' breaks and long words whole. */
export function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (!line) line = word;
      else if (line.length + 1 + word.length <= max) line += ' ' + word;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

/** How the label and sub-text of a node are set: font size, padding, lines and height. */
export function nodeText(n: NodeItem, label: string, sub: string) {
  const kind = n.kind ?? 'box';
  const mono = !!n.mono;
  // Russian or English prose in a sub-line stays in the UI font even on a monospace box.
  const subMono = (mono || !!n.monoSub) && !/[а-яё]/i.test(sub) && !/[a-z]{3,} [a-z]{3,}/i.test(sub);
  const size = kind === 'chip' ? FONT.chip : kind === 'cell' ? FONT.cell : kind === 'head' ? FONT.head : mono ? FONT.mono : FONT.label;
  const pad = kind === 'chip' ? 7 : 9;
  const maxL = Math.max(4, Math.floor((n.w - 2 * pad) / (size * (mono ? EM.mono : EM.ui))));
  const maxS = Math.max(4, Math.floor((n.w - 2 * pad) / (FONT.sub * (subMono ? EM.mono : EM.ui))));
  const lLines = label ? wrap(label, maxL) : [];
  const sLines = sub ? wrap(sub, maxS) : [];
  const blockH = lLines.length * size * 1.22 + (sLines.length ? 4 + sLines.length * FONT.sub * 1.22 : 0);
  return { size, pad, mono, subMono, maxL, maxS, lLines, sLines, blockH };
}

const textOf = (spec: DiagramSpec, id: string): ItemText => spec.text[id];
/** The card shown for an element (cells of a table row may borrow the row's card). */
export function cardFor(spec: DiagramSpec, id: string): ItemText {
  const own = spec.text[id];
  return own?.cardOf ? { ...spec.text[own.cardOf], label: own.label, sub: own.sub ?? spec.text[own.cardOf].sub, example: own.example ?? spec.text[own.cardOf].example } : own;
}

const plain = (b: Bi | string | undefined) => t(b ?? '');

function center(n: NodeItem): Pt {
  return [n.x + n.w / 2, n.y + n.h / 2];
}

/** The point where the segment from the centre of `n` towards `p` crosses its border. */
function clip(n: NodeItem, p: Pt): Pt {
  const [cx, cy] = center(n);
  const dx = p[0] - cx;
  const dy = p[1] - cy;
  if (!dx && !dy) return [cx, cy];
  const sx = dx ? n.w / 2 / Math.abs(dx) : Infinity;
  const sy = dy ? n.h / 2 / Math.abs(dy) : Infinity;
  const k = Math.min(sx, sy);
  return [cx + dx * k, cy + dy * k];
}

/** The polyline of an edge. Nodes side by side are joined by a straight horizontal or vertical line. */
export function route(e: EdgeItem, a: NodeItem, b: NodeItem): Pt[] {
  const via = e.via ?? [];
  if (via.length) {
    const p0 = e.fromAt ?? clip(a, via[0]);
    const p1 = e.toAt ?? clip(b, via[via.length - 1]);
    return [p0, ...via, p1];
  }
  if (e.fromAt && e.toAt) return [e.fromAt, e.toAt];
  const y0 = Math.max(a.y, b.y);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  const x0 = Math.max(a.x, b.x);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  if (y1 - y0 > 4 && (a.x + a.w <= b.x || b.x + b.w <= a.x)) {
    const y = e.fromAt?.[1] ?? e.toAt?.[1] ?? (y0 + y1) / 2;
    const right = a.x + a.w <= b.x;
    return [e.fromAt ?? [right ? a.x + a.w : a.x, y], e.toAt ?? [right ? b.x : b.x + b.w, y]];
  }
  if (x1 - x0 > 4 && (a.y + a.h <= b.y || b.y + b.h <= a.y)) {
    const x = e.fromAt?.[0] ?? e.toAt?.[0] ?? (x0 + x1) / 2;
    const down = a.y + a.h <= b.y;
    return [e.fromAt ?? [x, down ? a.y + a.h : a.y], e.toAt ?? [x, down ? b.y : b.y + b.h]];
  }
  return [e.fromAt ?? clip(a, center(b)), e.toAt ?? clip(b, center(a))];
}

function labelPoint(pts: Pt[]): Pt {
  let best = 0;
  let len = -1;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (l > len) {
      len = l;
      best = i;
    }
  }
  return [(pts[best][0] + pts[best + 1][0]) / 2, (pts[best][1] + pts[best + 1][1]) / 2];
}

let uid = 0;

/** `code` spans of card text as <code> elements. */
function inline(text: string): (string | HTMLElement)[] {
  return text.split(/(`[^`]+`)/).filter(Boolean).map((part) => (part.startsWith('`') && part.endsWith('`') ? h('code', {}, part.slice(1, -1)) : part));
}

function textBlock(lines: string[], x: number, y: number, size: number, cls: string, anchor: 'start' | 'middle'): SVGElement {
  const el = s(`text.${cls}`, { x, y, 'font-size': size, 'text-anchor': anchor });
  lines.forEach((l, i) => el.append(s('tspan', { x, dy: i ? size * 1.22 : 0 }, l)));
  return el;
}

function drawNode(n: NodeItem, tx: ItemText): SVGElement {
  const kind = n.kind ?? 'box';
  const g = s(`g.dg-item.dg-node.k-${kind}.t-${n.tone ?? 'neutral'}`, { 'data-id': n.id, tabindex: 0, role: 'button' });
  const r = kind === 'cell' || kind === 'head' ? 2 : kind === 'chip' ? Math.min(n.h / 2, 12) : kind === 'group' ? 12 : 8;
  g.append(s('rect.dg-shape', { x: n.x, y: n.y, width: n.w, height: n.h, rx: r, ...(n.dashed ? { 'stroke-dasharray': '6 4' } : {}) }));
  const label = plain(tx.label);
  const sub = plain(tx.sub);
  const { size, pad, mono, subMono, lLines, sLines, blockH } = nodeText(n, label, sub);
  const align = n.align ?? (kind === 'group' || kind === 'cell' || kind === 'head' || kind === 'note' ? 'left' : 'center');
  const ax = align === 'left' ? n.x + pad : n.x + n.w / 2;
  const anchor = align === 'left' ? 'start' : 'middle';
  const top = kind === 'group' || kind === 'cell' || kind === 'head' ? n.y + pad + size * 0.85 : n.y + (n.h - blockH) / 2 + size * 0.85;
  if (lLines.length) g.append(textBlock(lLines, ax, top, size, `dg-label${mono ? '.mono' : ''}`, anchor));
  if (sLines.length) g.append(textBlock(sLines, ax, top + lLines.length * size * 1.22 + 4 - size * 0.85 + FONT.sub * 0.85, FONT.sub, `dg-sub${subMono ? '.mono' : ''}`, anchor));
  g.append(s('title', {}, [label, sub].filter(Boolean).join(' — ')));
  return g;
}

export interface MountOpts {
  onComplete?(): void;
}

export function mountDiagram(host: HTMLElement, spec: DiagramSpec, opts: MountOpts = {}): Mounted {
  const id = `dg${++uid}`;
  const nodes = new Map<string, NodeItem>();
  for (const it of spec.items) if (!isEdge(it)) nodes.set(it.id, it);
  const layers = new Map<string, boolean>((spec.layers ?? []).map((l) => [l.id, !!l.on]));
  let selected: string | null = null;
  let zoom = 1;

  const visible = (it: Item) => (!it.layer || layers.get(it.layer)) && !(it.notLayer && layers.get(it.notLayer));

  // ── SVG ────────────────────────────────────────────────────────────────
  const titleId = `${id}-t`;
  const descId = `${id}-d`;
  const svg = s('svg.dg-svg', { viewBox: `0 0 ${spec.width} ${spec.height}`, role: 'group', 'aria-labelledby': titleId, 'aria-describedby': descId, preserveAspectRatio: 'xMinYMin meet' });
  svg.append(
    s('title', { id: titleId }, t(spec.title)),
    s('desc', { id: descId }, t(spec.summary)),
    s('defs', {}, s('marker', { id: `${id}-a`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, s('path.dg-head', { d: 'M0,0 L10,5 L0,10 z' }))),
  );
  const gGroups = s('g.dg-layer-groups');
  const gEdges = s('g.dg-layer-edges');
  const gNodes = s('g.dg-layer-nodes');
  const gLabels = s('g.dg-layer-labels');
  svg.append(gGroups, gEdges, gNodes, gLabels);
  const els = new Map<string, SVGElement[]>();
  const add = (key: string, el: SVGElement) => {
    const list = els.get(key) ?? [];
    list.push(el);
    els.set(key, list);
  };

  for (const it of spec.items) {
    const tx = textOf(spec, it.id);
    if (!tx) continue;
    if (isEdge(it)) {
      const a = nodes.get(it.from);
      const b = nodes.get(it.to);
      if (!a || !b) continue;
      const pts = route(it, a, b);
      const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      const arrow = it.arrow ?? 'end';
      const line = s(`g.dg-item.dg-edge.t-${it.tone ?? 'neutral'}`, { 'data-id': it.id });
      line.append(
        s('path.dg-hit', { d }),
        s('path.dg-line', {
          d,
          ...(it.dashed ? { 'stroke-dasharray': '6 5' } : {}),
          ...(arrow !== 'none' ? { 'marker-end': `url(#${id}-a)` } : {}),
          ...(arrow === 'both' ? { 'marker-start': `url(#${id}-a)` } : {}),
        }),
      );
      gEdges.append(line);
      add(it.id, line);
      const label = plain(tx.label);
      const [lx, ly] = it.labelAt ?? labelPoint(pts);
      const lines = wrap(label, 26);
      const mono = it.mono ?? (/^[\w./:<>[\]*=+-]+$/.test(label) && /[._/:<>[\]*=0-9]/.test(label));
      const w = Math.max(...lines.map((l) => l.length)) * FONT.edge * (mono ? EM.mono : EM.ui) + 10;
      const hh = lines.length * FONT.edge * 1.22 + 6;
      const lg = s(`g.dg-item.dg-elabel.t-${it.tone ?? 'neutral'}`, { 'data-id': it.id, tabindex: 0, role: 'button' });
      lg.append(s('rect.dg-elabel-bg', { x: lx - w / 2, y: ly - hh / 2, width: w, height: hh, rx: 4 }));
      lg.append(textBlock(lines, lx, ly - hh / 2 + 3 + FONT.edge * 0.9, FONT.edge, `dg-etext${mono ? '.mono' : ''}`, 'middle'));
      lg.append(s('title', {}, label));
      gLabels.append(lg);
      add(it.id, lg);
    } else {
      const g = drawNode(it, tx);
      (it.kind === 'group' ? gGroups : gNodes).append(g);
      add(it.id, g);
    }
  }

  // ── Chrome: toolbar, viewport, card, list ──────────────────────────────
  const view = h('div.dg-view', { tabindex: -1 });
  view.append(svg);
  const card = h('aside.dg-card', { 'aria-live': 'polite', hidden: true });
  const list = h('div.dg-list', { hidden: true });
  const layerBar = h('div.dg-layers', { role: 'group', 'aria-label': t(UI.layers) });
  const zoomLabel = h('span.dg-zoom-v', {}, '100%');
  const fullBtn = h('button.btn.small.dg-fullbtn', { type: 'button', onclick: () => toggleFull() }, t(UI.full));
  const listBtn = h('button.btn.small.dg-listbtn', { type: 'button', 'aria-pressed': 'false' }, t(UI.list));
  const toolbar = h(
    'div.dg-toolbar',
    {},
    layerBar,
    h(
      'div.dg-zoom',
      { role: 'group', 'aria-label': t(UI.zoom) },
      h('button.btn.small', { type: 'button', 'aria-label': t(UI.zoomOut), onclick: () => setZoom(zoom / 1.25) }, '−'),
      zoomLabel,
      h('button.btn.small', { type: 'button', 'aria-label': t(UI.zoomIn), onclick: () => setZoom(zoom * 1.25) }, '+'),
      h('button.btn.small', { type: 'button', onclick: () => setZoom(1) }, t(UI.fit)),
      fullBtn,
      listBtn,
    ),
  );
  const frame = h('figure.dg', { 'data-diagram': spec.id }, h('figcaption.dg-title', {}, t(spec.title)), h('p.dg-summary', {}, t(spec.summary)), toolbar, h('div.dg-stage', {}, view, card), list);
  frame.style.setProperty('--dg-ar', String(spec.width / spec.height));
  host.append(frame);

  // Full screen for presenting: the whole figure fits the screen, the card floats over it.
  const canFull = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
  if (!canFull) fullBtn.hidden = true;
  function toggleFull() {
    if (document.fullscreenElement === frame) void document.exitFullscreen();
    else void frame.requestFullscreen?.().then(() => setZoom(1));
  }

  const minPx = spec.fitNarrow ? 0 : Math.round(spec.width * 0.62);
  function setZoom(z: number) {
    zoom = Math.min(4, Math.max(0.5, z));
    (svg as unknown as HTMLElement).style.width = `max(${(zoom * 100).toFixed(0)}%, ${Math.round(minPx * zoom)}px)`;
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  }
  setZoom(1);

  // Layers
  const layerBtns = new Map<string, HTMLElement>();
  for (const l of spec.layers ?? []) {
    const b = h('button.btn.small.dg-layer', { type: 'button', 'aria-pressed': String(!!l.on), onclick: () => toggleLayer(l.id) }, t(l.label));
    layerBtns.set(l.id, b);
    layerBar.append(b);
  }
  if (!spec.layers?.length) layerBar.hidden = true;
  function toggleLayer(lid: string) {
    const on = !layers.get(lid);
    const def = spec.layers!.find((l) => l.id === lid)!;
    if (on && def.group) for (const o of spec.layers!) if (o.group === def.group) layers.set(o.id, false);
    layers.set(lid, on);
    applyLayers();
  }
  function applyLayers() {
    for (const [lid, b] of layerBtns) b.setAttribute('aria-pressed', String(!!layers.get(lid)));
    for (const it of spec.items) {
      const show = visible(it);
      for (const el of els.get(it.id) ?? []) {
        el.style.display = show ? '' : 'none';
        if (show) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', 'true');
      }
    }
    // Crop the figure to what is shown, so a layer that adds a bottom row leaves no empty band when it is off.
    let bottom = 0;
    for (const n of nodes.values()) if (visible(n)) bottom = Math.max(bottom, n.y + n.h);
    const height = Math.min(spec.height, Math.ceil(bottom + 12));
    svg.setAttribute('viewBox', `0 0 ${spec.width} ${height}`);
    frame.style.setProperty('--dg-ar', String(spec.width / height));
    if (selected && !visible(spec.items.find((i) => i.id === selected)!)) select(null);
    else if (selected) select(selected);
    renderList();
  }

  // Selection and card
  const related = (sel: string): Set<string> => {
    const out = new Set<string>();
    for (const it of spec.items) {
      if (!isEdge(it) || !visible(it)) continue;
      if (it.id === sel) {
        out.add(it.from);
        out.add(it.to);
      } else if (it.from === sel || it.to === sel) {
        out.add(it.id);
        out.add(it.from === sel ? it.to : it.from);
      }
    }
    return out;
  };

  function select(sel: string | null, focusCard = false) {
    selected = sel;
    svg.classList.toggle('has-sel', !!sel);
    const rel = sel ? related(sel) : new Set<string>();
    for (const [key, list] of els) for (const el of list) {
      el.classList.toggle('sel', key === sel);
      el.classList.toggle('rel', rel.has(key));
    }
    clear(card);
    if (!sel) {
      card.hidden = true;
      return;
    }
    const item = spec.items.find((i) => i.id === sel)!;
    const c = cardFor(spec, sel);
    const conns = [...rel].filter((r) => r !== sel && spec.text[r]);
    const node = !isEdge(item) ? item : undefined;
    const side = node && center(node)[0] < spec.width / 2 ? 'right' : 'left';
    card.dataset.side = side;
    put(
      card,
      h('div.dg-card-head', {}, h(`h4.dg-card-title${/[а-яё]/i.test(plain(c.label)) ? '' : '.mono'}`, {}, plain(c.label)), h('button.btn.small.dg-close', { type: 'button', 'aria-label': t(UI.close), onclick: () => { select(null); focusItem(sel); } }, '×')),
      c.sub ? h('p.dg-card-sub', {}, plain(c.sub)) : null,
      c.example ? h('p.dg-card-example', {}, t(UI.example)) : null,
      c.what ? h('p.dg-card-what', {}, inline(t(c.what))) : null,
      c.who ? h('p.dg-card-who', {}, h('span.k', {}, t(UI.who)), ' ', inline(t(c.who))) : null,
      c.see?.length ? h('div.dg-card-see', {}, h('span.k', {}, t(UI.see)), h('ul', {}, c.see.map((cmd) => h('li', {}, h('code', {}, cmd))))) : null,
      conns.length
        ? h('div.dg-card-links', {}, h('span.k', {}, t(UI.links)), h('ul', {}, conns.map((r) => h('li', {}, h('button.linkish', { type: 'button', onclick: () => { select(r, true); focusItem(r); } }, plain(spec.text[r].label))))))
        : null,
    );
    card.hidden = false;
    if (focusCard) card.scrollIntoView?.({ block: 'nearest' });
  }

  function focusItem(key: string) {
    const el = els.get(key)?.find((e) => e.getAttribute('tabindex') === '0');
    (el as unknown as HTMLElement | undefined)?.focus?.();
  }

  const itemOf = (target: EventTarget | null): string | null => {
    const el = (target as Element | null)?.closest?.('.dg-item');
    return el?.getAttribute('data-id') ?? null;
  };
  svg.addEventListener('click', (e) => {
    if (dragged) return;
    const key = itemOf(e.target);
    select(key && key !== selected ? key : null);
  });
  svg.addEventListener('keydown', (e) => {
    const ke = e as KeyboardEvent;
    const key = itemOf(ke.target);
    if (!key) return;
    if (ke.key === 'Enter' || ke.key === ' ') {
      ke.preventDefault();
      select(key === selected ? null : key);
    }
  });
  svg.addEventListener('focusin', (e) => {
    const el = (e.target as Element).closest?.('.dg-item') as Element | null;
    if (!el) return;
    // keep the focused part in view when the figure is zoomed
    const r = el.getBoundingClientRect();
    const v = view.getBoundingClientRect();
    if (r.left < v.left || r.right > v.right) view.scrollLeft += r.left < v.left ? r.left - v.left - 20 : r.right - v.right + 20;
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && selected) {
      const was = selected;
      select(null);
      focusItem(was);
    }
  };
  frame.addEventListener('keydown', onKey);

  // Drag to pan with a mouse (touch screens scroll natively).
  let drag: { x: number; y: number; sl: number } | null = null;
  let dragged = false;
  view.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, sl: view.scrollLeft };
    dragged = false;
  });
  const onMove = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true;
    view.classList.add('dragging');
    view.scrollLeft = drag.sl - dx;
    window.scrollBy(0, -(e.movementY || 0));
  };
  const onUp = () => {
    drag = null;
    view.classList.remove('dragging');
    setTimeout(() => (dragged = false), 0);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  // Element list: every part as a button, the way to read the figure on a phone or with a screen reader.
  function renderList() {
    clear(list);
    const groups = spec.items.filter((i) => !isEdge(i) && visible(i));
    const edges = spec.items.filter((i) => isEdge(i) && visible(i));
    const mk = (items: Item[], title: Bi): HTMLElement | null =>
      items.length
        ? h('div', {}, h('p.k', {}, t(title)), h('ul', {}, items.map((i) => h('li', {}, h('button.linkish', { type: 'button', onclick: () => { select(i.id, true); } }, plain(textOf(spec, i.id)?.label), textOf(spec, i.id)?.sub ? h('span.dg-list-sub', {}, ' · ' + plain(textOf(spec, i.id).sub).replace(/\n/g, ' ')) : null)))))
        : null;
    put(list, mk(groups, UI.parts), mk(edges, UI.edges));
  }
  listBtn.addEventListener('click', () => {
    list.hidden = !list.hidden;
    listBtn.setAttribute('aria-pressed', String(!list.hidden));
  });
  applyLayers();

  const stopVisible = opts.onComplete ? onVisible(frame, opts.onComplete, 0.3) : () => {};

  return {
    dispose() {
      stopVisible();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      frame.remove();
    },
    describe() {
      const parts = spec.items.filter(visible).map((i) => plain(textOf(spec, i.id)?.label)).filter(Boolean);
      return `${t(spec.title)}. ${t(spec.summary)} ${parts.join('; ')}` + (selected ? ` [${plain(textOf(spec, selected).label)}]` : '');
    },
  };
}

/** Wrap a spec as an explainer: reachable at #/explainer/<id> and placeable as { kind: 'explainer', explainer: id }. */
export function diagramExplainer(spec: DiagramSpec): ExplainerReg & { diagram: DiagramSpec } {
  return {
    id: spec.id,
    title: spec.title,
    block: 'deep',
    summary: spec.summary,
    concepts: spec.concepts,
    diagram: spec,
    mount: (el: HTMLElement, ctx: ExplainerCtx) => mountDiagram(el, spec, { onComplete: () => ctx.onComplete() }),
  };
}
