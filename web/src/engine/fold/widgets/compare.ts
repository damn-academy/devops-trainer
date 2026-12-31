// fold.player with `compare` (request P2-17e): two sheets side by side fold
// the same op list, the reference and a copy where one fold is a few degrees
// off. In mode 'copied' the later folds of the same family copy the error, as
// when a fan is folded by laying each new fold against the previous one: the
// rays from one point keep the first ray's (wrong) spacing. A switch picks the
// error, and at the end both sheets open out with the lengths of their sides,
// the shortest side marked.

import { h } from '../../../core/dom';
import { bi, t, type Bi } from '../../../core/i18n';
import type { Mounted } from '../../../core/types';
import { silhouette } from '../check/shape';
import { applyOp } from '../ops/apply';
import { unfold } from '../ops/index';
import { L, P } from '../refs';
import { resolveLine, resolvePoint } from '../resolve';
import { initialState } from '../state';
import type { FlatState, LineRef, Op, PaperDef, PointRef, Vec2 } from '../types';
import { paintOf, stateSvg } from '../view3d/support';

export interface CompareSpec {
  /** Index of the fold that is off (into `ops`). */
  op: number;
  /** The errors to choose from, in degrees. */
  deg: number[];
  /** 'copied': later rays of the same family copy the first ray's spacing; otherwise only that fold is off. */
  mode?: 'copied' | 'single';
}

const DEFAULT_PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white' };

const T = {
  error: bi('Ошибка первой складки', 'Error of the first fold'),
  reference: bi('Образец: все складки точные', 'Reference: every fold is exact'),
  copy: (d: number): Bi => bi(`Копия: первая складка сбита на ${d}°`, `Copy: the first fold is ${d}° off`),
  next: bi('Дальше', 'Next'),
  prev: bi('Назад', 'Back'),
  play: bi('Проиграть', 'Play'),
  start: bi('Сначала', 'From the start'),
  step: (i: number, n: number): Bi => bi(`Складка ${i} из ${n}`, `Fold ${i} of ${n}`),
  begin: bi('Перед вами два одинаковых листа. Нажимайте «Дальше», и они сложатся по одним и тем же складкам.', 'Here are two identical sheets. Press «Next» and both fold through the same folds.'),
  open: bi(
    'Оба листа развёрнуты. Под каждым подписаны длины сторон, а сторона, которая сильнее всего отличается от остальных, выделена красным.',
    'Both sheets are unfolded. The side lengths are written under each, and the side that differs most from the others is marked in red.',
  ),
  sides: bi('Стороны, см', 'Sides, cm'),
};

const key = (x: unknown) => JSON.stringify(x);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The line of an op, if it has one. */
function lineOf(op: Op): LineRef | undefined {
  return (op as { line?: LineRef }).line;
}

/**
 * The op list with the fold at `index` turned by `deg` degrees about the first
 * point of its line. In mode 'copied', every other line through the same point
 * (a family of rays) is respaced by the first ray's new spacing. A cut stays
 * where the reference makes it on the table (its line in folded coordinates):
 * it starts on the fold edge, which does not move, and runs the same way.
 */
export function offOps(ops: Op[], index: number, deg: number, mode: CompareSpec['mode'], paper: PaperDef = DEFAULT_PAPER): Op[] {
  if (!deg) return ops;
  const first = lineOf(ops[index]);
  if (!first || first.k !== 'O1') return ops;
  const sheet = initialState(paper);
  const at = (p: PointRef): Vec2 => resolvePoint(sheet, p);
  const pivotRef = first.p;
  const pivot = at(pivotRef);
  // The family: distinct O1 lines through the same first point, in the order they appear.
  const family: LineRef[] = [];
  for (const op of ops) {
    const l = lineOf(op);
    if (l && l.k === 'O1' && key(l.p) === key(pivotRef) && !family.some((f) => key(f) === key(l))) family.push(l);
  }
  const angle = (l: LineRef & { k: 'O1' }) => {
    const q = at(l.q);
    return Math.atan2(q[1] - pivot[1], q[0] - pivot[0]);
  };
  const k0 = family.findIndex((f) => key(f) === key(first));
  const rays = mode === 'copied' ? family.slice(k0) : [first];
  const th = rays.map((r) => angle(r as LineRef & { k: 'O1' }));
  const w = th.length > 1 ? wrap(th[1] - th[0]) : 0;
  const sign = w < 0 ? -1 : 1;
  const d = (deg * Math.PI) / 180 * sign;
  const base = th[0] - w;
  const moved = new Map<string, LineRef>();
  rays.forEach((r, i) => {
    const a = mode === 'copied' && th.length > 1 ? base + (i + 1) * (w + d) : th[i] + d;
    moved.set(key(r), L.through(P.paper(pivot[0], pivot[1]), P.paper(pivot[0] + 0.3 * Math.cos(a), pivot[1] + 0.3 * Math.sin(a))));
  });
  let ref = sheet;
  return ops.map((op, i) => {
    const before = ref;
    ref = applyOp(ref, op, i).state;
    const l = lineOf(op);
    const m = l && moved.get(key(l));
    let next: Op = m ? ({ ...op, line: m } as Op) : op;
    if (op.op === 'cut' && l) next = { ...op, line: cutOnTable(before, l) } as Op;
    return next;
  });
}

/** A cut line of the reference state, kept where it lies on the table (in folded coordinates). */
function cutOnTable(ref: FlatState, l: LineRef): LineRef {
  const r = resolveLine(ref, l);
  return L.now(r.p, [r.p[0] + r.d[0], r.p[1] + r.d[1]]);
}

/** The states after each op (index 0: the sheet), and the opened sheet at the end when asked. */
export function foldAll(ops: Op[], paper: PaperDef, unfoldAtEnd: boolean): FlatState[] {
  const out = [initialState(paper)];
  ops.forEach((op, i) => out.push(applyOp(out[i], op, i).state));
  if (unfoldAtEnd) out.push(applyOp(out[out.length - 1], unfold({ all: true }), ops.length).state);
  return out;
}

/** The outer outline of a state and the lengths of its sides (in sheet units), joining collinear pieces. */
export function outlineSides(s: FlatState): { loop: Vec2[]; sides: number[] } {
  const loops = silhouette(s).loops;
  const area = (l: Vec2[]) => l.reduce((a, p, i) => a + p[0] * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * p[1], 0) / 2;
  const outer = loops.reduce<Vec2[] | null>((b, l) => (!b || Math.abs(area(l)) > Math.abs(area(b)) ? l : b), null) ?? [];
  // Drop vertices where the outline runs straight on.
  const loop = outer.filter((p, i) => {
    const a = outer[(i + outer.length - 1) % outer.length];
    const b = outer[(i + 1) % outer.length];
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-7;
  });
  const sides = loop.map((p, i) => Math.hypot(loop[(i + 1) % loop.length][0] - p[0], loop[(i + 1) % loop.length][1] - p[1]));
  return { loop, sides };
}

/** The side farthest from the median length, or -1 when all sides are equal within a millimetre on a 15 cm sheet. */
export function oddSide(sides: number[]): number {
  const sorted = [...sides].sort((x, y) => x - y);
  const med = sorted[Math.floor(sorted.length / 2)];
  let best = -1;
  let gap = 0.1 / 15;
  sides.forEach((x, j) => {
    if (Math.abs(x - med) > gap) {
      gap = Math.abs(x - med);
      best = j;
    }
  });
  return best;
}

export function mountCompare(root: HTMLElement, ops: Op[], spec: CompareSpec, opts: { unfoldAtEnd?: boolean; paper?: Partial<PaperDef> }): Mounted {
  const paper: PaperDef = { ...DEFAULT_PAPER, ...(opts.paper ?? {}) };
  const paint = paintOf({ paper });
  const unfoldAtEnd = !!opts.unfoldAtEnd;
  const degs = spec.deg.length ? spec.deg : [0];
  const cache = new Map<number, FlatState[]>();
  const statesFor = (d: number) => {
    if (!cache.has(d)) cache.set(d, foldAll(offOps(ops, spec.op, d, spec.mode, paper), paper, unfoldAtEnd));
    return cache.get(d)!;
  };
  const ref = statesFor(0);
  const N = ref.length - 1;
  let k = 0;
  let deg = degs.find((d) => d > 0) ?? degs[0];
  let timer = 0;

  const msg = h('p', { class: 'fold-task-msg', 'aria-live': 'polite' });
  const left = h('figure', { class: 'fold-compare-side' });
  const right = h('figure', { class: 'fold-compare-side' });
  const label = h('span', { class: 'muted small' });
  const sw = h('div', { class: 'fold-task-controls', role: 'radiogroup', 'aria-label': t(T.error) }, h('span', { class: 'small' }, t(T.error)));
  const degBtns = degs.map((d) => {
    const b = h('button', { type: 'button', class: 'btn small', role: 'radio', 'aria-checked': String(d === deg), onclick: () => setDeg(d) }, `${d}°`) as HTMLButtonElement;
    sw.append(b);
    return b;
  });
  const prevB = h('button', { type: 'button', class: 'btn small ghost', onclick: () => go(k - 1) }, t(T.prev)) as HTMLButtonElement;
  const nextB = h('button', { type: 'button', class: 'btn small primary', onclick: () => go(k + 1) }, t(T.next)) as HTMLButtonElement;
  const playB = h('button', { type: 'button', class: 'btn small', onclick: () => play() }, t(T.play)) as HTMLButtonElement;
  const startB = h('button', { type: 'button', class: 'btn small ghost', onclick: () => go(0) }, t(T.start)) as HTMLButtonElement;
  root.append(sw, h('div', { class: 'fold-compare' }, left, right), msg, h('div', { class: 'fold-task-controls' }, startB, prevB, nextB, playB, label));

  const cm = (u: number) => (u * paper.sizeCm[0]).toFixed(1).replace('.', t(bi(',', '.')));

  function side(fig: HTMLElement, s: FlatState, caption: Bi, open: boolean, frame: [Vec2, Vec2]): void {
    const svg = stateSvg(s, paint, { pad: 0.06, frame });
    const cap = h('figcaption', { class: 'small' }, t(caption));
    fig.replaceChildren(svg, cap);
    if (!open) return;
    const { loop, sides } = outlineSides(s);
    if (!sides.length) return;
    const i = oddSide(sides);
    if (i < 0) {
      fig.append(h('p', { class: 'small' }, `${t(T.sides)}: `, sides.map(cm).join(' · ')));
      return;
    }
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    const NS = 'http://www.w3.org/2000/svg';
    const ln = document.createElementNS(NS, 'line');
    for (const [k2, v] of Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'rgb(214,40,40)', 'stroke-width': 0.02, 'stroke-linecap': 'round' })) ln.setAttribute(k2, String(v));
    (svg.firstChild as SVGGElement).append(ln);
    fig.append(
      h(
        'p',
        { class: 'small' },
        `${t(T.sides)}: `,
        ...sides.flatMap((x, j) => [j ? ' · ' : '', j === i ? h('strong', { style: 'color: rgb(214,40,40)' }, cm(x)) : cm(x)]),
      ),
    );
  }

  function draw(): void {
    const cur = statesFor(deg);
    const open = unfoldAtEnd && k === N;
    const all = [ref[k], cur[k]];
    const xs = all.flatMap((s) => s.Vf.map((p) => p[0]));
    const ys = all.flatMap((s) => s.Vf.map((p) => p[1]));
    const frame: [Vec2, Vec2] = [
      [Math.min(...xs), Math.min(...ys)],
      [Math.max(...xs), Math.max(...ys)],
    ];
    side(left, ref[k], T.reference, open, frame);
    side(right, cur[k], deg ? T.copy(deg) : T.reference, open, frame);
    msg.textContent = t(k === 0 ? T.begin : open ? T.open : T.step(Math.min(k, ops.length), ops.length));
    label.textContent = t(T.step(Math.min(k, ops.length), ops.length));
    prevB.disabled = k === 0;
    nextB.disabled = k === N;
    degBtns.forEach((b, j) => b.setAttribute('aria-checked', String(degs[j] === deg)));
  }

  function go(i: number): void {
    clearInterval(timer);
    k = Math.max(0, Math.min(N, i));
    draw();
  }

  function play(): void {
    clearInterval(timer);
    if (k === N) k = 0;
    draw();
    timer = window.setInterval(() => {
      if (k >= N) return clearInterval(timer);
      k++;
      draw();
    }, 900);
  }

  function setDeg(d: number): void {
    deg = d;
    draw();
  }

  draw();
  return {
    dispose() {
      clearInterval(timer);
      root.replaceChildren();
    },
    describe: () => msg.textContent ?? '',
  };
}
