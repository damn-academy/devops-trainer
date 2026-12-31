// The coordinate scene `plane`: a kind of the living-model engine that draws
// a mathematical object in coordinates (design: foundations/math/COURSE-PLAN
// §11.3). One `plane` object draws the axes, the grid (also a grid deformed by
// a matrix) and the static mathematical items of a frame from its props; the
// draggable points are separate objects of the kind `plane-pt` that sit on the
// plane by an anchor `xy:<x>,<y>`, so the engine moves and drags them like any
// other thing and every drag names the knob that does the same.
//
//   { key: 'pl', kind: 'plane', x: 20, y: 20, w: 400, h: 400, props: {
//       x: [-5, 5], y: [-5, 5], matrix: [a, b, c, d],
//       items: [{ t: 'fn', f: (x) => x * x, sig: 'x^2' }, { t: 'vector', to: [2, 1], label: 'u' }] } }
//   { key: 'A', kind: 'plane-pt', at: 'pl/xy:2,1', label: 'A', card: 'A',
//     drag: { alt: 'knob:ax', quiet: true, targets: gridTargets(planeObj, 'A') } }
//
// Functions inside items (graphs, fields, surfaces) are not compared between
// frames: an item carries the parameters it depends on in `sig`.

import { s } from '../../core/dom';
import { contour, fmtNum, niceStep, project, round, sampleFn, sampleParam, surfaceQuads, ticks, toPx, type Frame2, type V2, type V3, type View3 } from './plane-math';
import type { DropTarget, KindDef, Placed } from './types';

type El = SVGElement | null | false;

/** A colour family of a mathematical object (design/08 §6: data, model, error; state colours stay for state). */
export type PlaneFam = 'data' | 'model' | 'error' | 'accent' | 'muted';

export type PlaneItem =
  | { t: 'point'; at: V2; label?: string; fam?: PlaneFam }
  | { t: 'vector'; to: V2; from?: V2; label?: string; fam?: PlaneFam }
  | { t: 'segment'; a: V2; b: V2; label?: string; fam?: PlaneFam; dash?: boolean }
  | { t: 'line'; a: V2; b: V2; label?: string; fam?: PlaneFam; dash?: boolean }
  | { t: 'polygon'; pts: V2[]; fam?: PlaneFam; label?: string }
  | { t: 'region'; f: (x: number) => number; g?: (x: number) => number; a: number; b: number; fam?: PlaneFam; sig?: string }
  | { t: 'fn'; f: (x: number) => number; a?: number; b?: number; label?: string; fam?: PlaneFam; dash?: boolean; sig?: string }
  | { t: 'param'; f: (t: number) => V2; t0: number; t1: number; label?: string; fam?: PlaneFam; sig?: string }
  | { t: 'implicit'; f: (x: number, y: number) => number; fam?: PlaneFam; label?: string; sig?: string }
  | { t: 'contour'; f: (x: number, y: number) => number; levels: number[]; fam?: PlaneFam; sig?: string }
  | { t: 'field'; f: (x: number, y: number) => V2; step?: number; fam?: PlaneFam; sig?: string }
  | { t: 'bars'; bars: { x: number; w?: number; h: number; label?: string }[]; fam?: PlaneFam }
  | { t: 'cloud'; pts: V2[]; fam?: PlaneFam; r?: number }
  | { t: 'label'; at: V2; text: string; fam?: PlaneFam }
  // 3D (with props.d3)
  | { t: 'surface'; f: (x: number, y: number) => number; n?: number; sig?: string }
  | { t: 'cloud3'; pts: V3[]; fam?: PlaneFam }
  | { t: 'vector3'; to: V3; from?: V3; label?: string; fam?: PlaneFam }
  | { t: 'plane3'; normal: V3; d: number; fam?: PlaneFam };

export interface PlaneProps {
  /** The window: x from…to, y from…to (−5…5 by default). */
  x?: V2;
  y?: V2;
  /** Grid step, or false for no grid (by default a nice step for the window). */
  grid?: number | false;
  axes?: boolean;
  /** Numbers on the axes (on by default). */
  numbers?: boolean;
  /** Draw the grid deformed by this matrix (columns i ↦ (a, c), j ↦ (b, d)). */
  matrix?: [number, number, number, number];
  items?: PlaneItem[];
  /** 3D mode: the camera (degrees), perspective and the half-size of the scene box. */
  d3?: { yaw?: number; pitch?: number; persp?: number; radius?: number };
  /** Labels of the axes. */
  xLabel?: string;
  yLabel?: string;
}

/** Limits from the design (COURSE-PLAN §11.3): a surface up to 60 × 60, a cloud up to 2,000 points. */
export const PLANE_LIMITS = { surface: 60, cloud3: 2000, cloud: 2000, field: 400 };

const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const pair = (v: unknown, d: V2): V2 => (Array.isArray(v) && v.length === 2 && v.every((q) => typeof q === 'number' && Number.isFinite(q)) && v[1] > v[0] ? [v[0], v[1]] : d);
const num2 = (v: unknown): v is V2 => Array.isArray(v) && v.length >= 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]);
const num3 = (v: unknown): v is V3 => Array.isArray(v) && v.length >= 3 && Number.isFinite(v[0]) && Number.isFinite(v[1]) && Number.isFinite(v[2]);
const fn = (v: unknown): v is (...a: number[]) => unknown => typeof v === 'function';

/** The props of a plane object, with every missing or malformed field replaced by its default. */
export function planeProps(o: Pick<Placed, 'props'>): Required<Pick<PlaneProps, 'x' | 'y' | 'axes' | 'numbers'>> & PlaneProps {
  const p = (o.props ?? {}) as PlaneProps;
  return { ...p, x: pair(p.x, [-5, 5]), y: pair(p.y, [-5, 5]), axes: p.axes !== false, numbers: p.numbers !== false, items: arr<PlaneItem>(p.items) };
}

export function planeFrame(o: Placed): Frame2 {
  const p = planeProps(o);
  return { x: p.x, y: p.y, w: o.w, h: o.h };
}

/** A mathematical point of a plane object in scene coordinates. */
export function planeAt(o: Placed, pt: V2): V2 {
  const q = toPx(planeFrame(o), pt);
  return [o.x + q[0], o.y + q[1]];
}

/**
 * Drop targets for a point dragged on a plane: every node of the grid with the
 * given step inside the window, in scene coordinates, with ids `xy:<x>,<y>`.
 * The catch radius is half a grid cell, so a drop always lands on the nearest node.
 */
export function gridTargets(o: Placed, step = 1, within?: { x?: V2; y?: V2 }): DropTarget[] {
  const p = planeProps(o);
  const xr = within?.x ?? p.x;
  const yr = within?.y ?? p.y;
  const f = planeFrame(o);
  const cell = Math.min((step / (f.x[1] - f.x[0])) * f.w, (step / (f.y[1] - f.y[0])) * f.h);
  const out: DropTarget[] = [];
  for (const x of ticks(xr[0], xr[1], step)) {
    for (const y of ticks(yr[0], yr[1], step)) {
      const [sx, sy] = planeAt(o, [x, y]);
      out.push({ id: `xy:${x},${y}`, x: sx, y: sy, r: Math.max(6, cell / 2 + 0.5) });
    }
  }
  return out;
}

/** The point a target id `xy:<x>,<y>` stands for, or null. */
export function parseXY(id: string): V2 | null {
  const m = /^xy:(-?[\d.]+),(-?[\d.]+)$/.exec(id);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/**
 * The control a drop of a point on a grid target stands for: both knobs of the
 * point at once (`knob:ax=2;ay=1`). The kit runs the first assignment as the
 * change and applies the rest with it.
 */
export function dropOnGrid(target: string, kx: string, ky: string): string | null {
  const p = parseXY(target);
  return p ? `knob:${kx}=${round(p[0])};${ky}=${round(p[1])}` : null;
}

// ── drawing ────────────────────────────────────────────────────────────────

const famCls = (f?: PlaneFam) => `pl-fam-${f ?? 'model'}`;
const d = (pts: V2[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');

/** Clips the segment a–b to the box 0…w × 0…h (Liang–Barsky); null when it misses. */
function clip(a: V2, b: V2, w: number, h: number): [V2, V2] | null {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const tests: [number, number][] = [[-dx, a[0]], [dx, w - a[0]], [-dy, a[1]], [dy, h - a[1]]];
  for (const [p, q] of tests) {
    if (p === 0) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return null;
    }
  }
  return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
}

function arrow(a: V2, b: V2, cls: string, label?: string): El[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 0.5) return [s('circle', { cx: a[0], cy: a[1], r: 3, class: `${cls} pl-dot` })];
  const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
  const hl = Math.min(10, len * 0.4);
  const base: V2 = [b[0] - ux * hl, b[1] - uy * hl];
  return [
    s('path', { d: d([a, base]), class: `${cls} pl-stroke` }),
    s('path', { d: `M${b[0]} ${b[1]}L${base[0] - uy * hl * 0.45} ${base[1] + ux * hl * 0.45}L${base[0] + uy * hl * 0.45} ${base[1] - ux * hl * 0.45}Z`, class: `${cls} pl-head` }),
    label ? s('text', { x: b[0] + ux * 8 + 4, y: b[1] + uy * 8 + 4, class: `sc-t pl-label ${cls}` }, label) : null,
  ];
}

function drawGrid(f: Frame2, p: PlaneProps): El[] {
  const out: El[] = [];
  const step = p.grid === false ? 0 : typeof p.grid === 'number' && p.grid > 0 ? p.grid : niceStep(Math.max(f.x[1] - f.x[0], f.y[1] - f.y[0]), 10);
  const P = (q: V2) => toPx(f, q);
  if (step) {
    const xs = ticks(f.x[0], f.x[1], step), ys = ticks(f.y[0], f.y[1], step);
    out.push(s('path', { class: 'pl-grid', d: [...xs.map((x) => d([P([x, f.y[0]]), P([x, f.y[1]])])), ...ys.map((y) => d([P([f.x[0], y]), P([f.x[1], y])]))].join('') }));
    const m = p.matrix;
    if (Array.isArray(m) && m.length === 4 && m.every(Number.isFinite)) {
      // The grid deformed by the matrix: images of the grid lines, clipped to the window.
      const img = (q: V2): V2 => P([m[0] * q[0] + m[1] * q[1], m[2] * q[0] + m[3] * q[1]]);
      const R = 3 * Math.max(Math.abs(f.x[0]), Math.abs(f.x[1]), Math.abs(f.y[0]), Math.abs(f.y[1]));
      const segs: string[] = [];
      for (const k of ticks(-R, R, step)) {
        for (const [a, b] of [[[k, -R], [k, R]], [[-R, k], [R, k]]] as [V2, V2][]) {
          const c = clip(img(a), img(b), f.w, f.h);
          if (c) segs.push(d(c));
        }
      }
      out.push(s('path', { class: 'pl-grid-m', d: segs.join('') }));
    }
  }
  if (p.axes !== false) {
    const ax: El[] = [];
    if (f.y[0] <= 0 && f.y[1] >= 0) ax.push(...arrow(P([f.x[0], 0]), P([f.x[1], 0]), 'pl-axis'));
    if (f.x[0] <= 0 && f.x[1] >= 0) ax.push(...arrow(P([0, f.y[0]]), P([0, f.y[1]]), 'pl-axis'));
    out.push(...ax);
    if (p.numbers !== false) {
      const ns = niceStep(Math.max(f.x[1] - f.x[0], f.y[1] - f.y[0]), 6);
      const y0 = f.y[0] <= 0 && f.y[1] >= 0 ? 0 : f.y[0];
      const x0 = f.x[0] <= 0 && f.x[1] >= 0 ? 0 : f.x[0];
      for (const x of ticks(f.x[0], f.x[1], ns)) if (x !== 0 && x < f.x[1]) { const q = P([x, y0]); out.push(s('text', { x: q[0], y: q[1] + 13, class: 'sc-t sc-t-tiny pl-num', 'text-anchor': 'middle' }, fmtNum(x))); }
      for (const y of ticks(f.y[0], f.y[1], ns)) if (y !== 0 && y < f.y[1]) { const q = P([x0, y]); out.push(s('text', { x: q[0] - 5, y: q[1] + 3.5, class: 'sc-t sc-t-tiny pl-num', 'text-anchor': 'end' }, fmtNum(y))); }
    }
    if (p.xLabel) out.push(s('text', { x: f.w - 4, y: P([0, Math.max(f.y[0], Math.min(f.y[1], 0))])[1] - 6, class: 'sc-t sc-t-small pl-num', 'text-anchor': 'end' }, p.xLabel));
    if (p.yLabel) out.push(s('text', { x: P([Math.max(f.x[0], Math.min(f.x[1], 0)), 0])[0] + 6, y: 12, class: 'sc-t sc-t-small pl-num' }, p.yLabel));
  }
  return out;
}

function drawItem(it: PlaneItem, f: Frame2): El[] {
  if (!it || typeof it !== 'object') return [];
  const P = (q: V2) => toPx(f, q);
  const cls = famCls((it as { fam?: PlaneFam }).fam);
  switch (it.t) {
    case 'point': {
      if (!num2(it.at)) return [];
      const q = P(it.at);
      return [s('circle', { cx: q[0], cy: q[1], r: 4, class: `${cls} pl-dot` }), it.label ? s('text', { x: q[0] + 7, y: q[1] - 7, class: `sc-t pl-label ${cls}` }, it.label) : null];
    }
    case 'vector':
      return num2(it.to) ? arrow(P(num2(it.from) ? it.from : [0, 0]), P(it.to), cls, it.label) : [];
    case 'segment': {
      if (!num2(it.a) || !num2(it.b)) return [];
      const a = P(it.a), b = P(it.b);
      return [s('path', { d: d([a, b]), class: `${cls} pl-stroke${it.dash ? ' pl-dash' : ''}` }), it.label ? s('text', { x: (a[0] + b[0]) / 2 + 6, y: (a[1] + b[1]) / 2 - 6, class: `sc-t pl-label ${cls}` }, it.label) : null];
    }
    case 'line': {
      if (!num2(it.a) || !num2(it.b) || (it.a[0] === it.b[0] && it.a[1] === it.b[1])) return [];
      const a = P(it.a), b = P(it.b);
      const L = 4 * (f.w + f.h);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u: V2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const c = clip([a[0] - u[0] * L, a[1] - u[1] * L], [a[0] + u[0] * L, a[1] + u[1] * L], f.w, f.h);
      return c ? [s('path', { d: d(c), class: `${cls} pl-stroke${it.dash ? ' pl-dash' : ''}` }), it.label ? s('text', { x: c[1][0] - 4, y: c[1][1] + (u[1] > 0 ? -6 : 14), class: `sc-t pl-label ${cls}`, 'text-anchor': 'end' }, it.label) : null] : [];
    }
    case 'polygon': {
      const pts = arr<V2>(it.pts).filter(num2);
      if (pts.length < 2) return [];
      return [s('path', { d: `${d(pts.map(P))}Z`, class: `${cls} pl-area` })];
    }
    case 'region': {
      if (!fn(it.f) || !Number.isFinite(it.a) || !Number.isFinite(it.b)) return [];
      const n = 120;
      const top: V2[] = [], bottom: V2[] = [];
      for (let i = 0; i <= n; i++) {
        const x = it.a + ((it.b - it.a) * i) / n;
        const y1 = Number(it.f(x)), y0 = fn(it.g) ? Number(it.g(x)) : 0;
        if (!Number.isFinite(y1) || !Number.isFinite(y0)) continue;
        const cl = (y: number) => Math.max(f.y[0], Math.min(f.y[1], y));
        top.push(P([x, cl(y1)]));
        bottom.unshift(P([x, cl(y0)]));
      }
      return top.length > 1 ? [s('path', { d: `${d([...top, ...bottom])}Z`, class: `${cls} pl-area` })] : [];
    }
    case 'fn': {
      if (!fn(it.f)) return [];
      const a = Number.isFinite(it.a) ? Math.max(f.x[0], it.a!) : f.x[0];
      const b = Number.isFinite(it.b) ? Math.min(f.x[1], it.b!) : f.x[1];
      const span = f.y[1] - f.y[0];
      const lines = sampleFn(it.f as (x: number) => number, a, b, { tol: span / 1500, jump: span * 2 });
      const out: El[] = [];
      for (const ln of lines) {
        // Points far outside the window are pulled to its edge, so a steep branch still leaves through the edge.
        const pts = ln.map(([x, y]) => P([x, Math.max(f.y[0] - span, Math.min(f.y[1] + span, y))]));
        out.push(s('path', { d: d(pts), class: `${cls} pl-stroke pl-curve${it.dash ? ' pl-dash' : ''}` }));
      }
      if (it.label && lines.length) {
        const last = lines[lines.length - 1].filter(([, y]) => y >= f.y[0] && y <= f.y[1]);
        const q = last.length ? P(last[Math.floor(last.length * 0.85)]) : null;
        if (q) out.push(s('text', { x: q[0] + 6, y: q[1] - 6, class: `sc-t pl-label ${cls}` }, it.label));
      }
      return out;
    }
    case 'param': {
      if (!fn(it.f)) return [];
      return sampleParam(it.f as (t: number) => V2, Number(it.t0) || 0, Number.isFinite(it.t1) ? it.t1 : 1).map((ln) => s('path', { d: d(ln.map(P)), class: `${cls} pl-stroke pl-curve` }));
    }
    case 'implicit':
    case 'contour': {
      if (!fn(it.f)) return [];
      const levels = it.t === 'implicit' ? [0] : arr<number>(it.levels).filter(Number.isFinite);
      return levels.map((lv, i) => {
        const segs = contour(it.f as (x: number, y: number) => number, f.x, f.y, lv, 56);
        return s('path', { d: segs.map(([a, b]) => d([P(a), P(b)])).join(''), class: `${cls} pl-stroke pl-level`, 'data-level-index': i });
      });
    }
    case 'field': {
      if (!fn(it.f)) return [];
      const step = typeof it.step === 'number' && it.step > 0 ? it.step : niceStep(f.x[1] - f.x[0], 12);
      const pts: [V2, V2][] = [];
      let max = 0;
      for (const x of ticks(f.x[0], f.x[1], step)) for (const y of ticks(f.y[0], f.y[1], step)) {
        if (pts.length >= PLANE_LIMITS.field) break;
        let v: V2;
        try { v = (it.f as (x: number, y: number) => V2)(x, y); } catch { continue; }
        if (!num2(v)) continue;
        max = Math.max(max, Math.hypot(v[0], v[1]));
        pts.push([[x, y], v]);
      }
      // Arrows are scaled so that the longest one fills 0.9 of a cell; their length still shows the size of the vector.
      const k = max > 0 ? (step * 0.9) / max : 0;
      return pts.flatMap(([q, v]) => arrow(P([q[0] - (v[0] * k) / 2, q[1] - (v[1] * k) / 2]), P([q[0] + (v[0] * k) / 2, q[1] + (v[1] * k) / 2]), `${cls} pl-field`));
    }
    case 'bars':
      return arr<{ x: number; w?: number; h: number; label?: string }>(it.bars).filter((b) => Number.isFinite(b?.x) && Number.isFinite(b?.h)).flatMap((b) => {
        const w = b.w ?? 1;
        const a = P([b.x, Math.max(0, b.h)]), c = P([b.x + w, Math.min(0, b.h)]);
        return [s('rect', { x: Math.min(a[0], c[0]), y: Math.min(a[1], c[1]), width: Math.abs(c[0] - a[0]), height: Math.abs(c[1] - a[1]), class: `${cls} pl-bar` }), b.label ? s('text', { x: (a[0] + c[0]) / 2, y: a[1] - 4, class: 'sc-t sc-t-tiny', 'text-anchor': 'middle' }, b.label) : null];
      });
    case 'cloud': {
      const pts = arr<V2>(it.pts).filter(num2).slice(0, PLANE_LIMITS.cloud);
      const r = typeof it.r === 'number' ? it.r : 2.5;
      return [s('path', { class: `${cls} pl-cloud`, d: pts.map((q) => { const [x, y] = P(q); return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }).join('') })];
    }
    case 'label': {
      if (!num2(it.at)) return [];
      const q = P(it.at);
      return [s('text', { x: q[0], y: q[1], class: `sc-t pl-label ${cls}` }, String(it.text ?? ''))];
    }
    default:
      return [];
  }
}

function draw3(o: Placed, p: PlaneProps): El[] {
  const c = p.d3 ?? {};
  const v: View3 = { yaw: Number.isFinite(c.yaw) ? c.yaw! : 35, pitch: Number.isFinite(c.pitch) ? c.pitch! : 25, persp: c.persp, radius: c.radius && c.radius > 0 ? c.radius : 3 };
  const P = (q: V3) => project(v, q, o.w, o.h).at;
  const out: El[] = [];
  const r = v.radius;
  // The floor grid and the three axes.
  const floor: string[] = [];
  for (const k of ticks(-r, r, niceStep(2 * r, 6))) floor.push(d([P([k, -r, 0]), P([k, r, 0])]), d([P([-r, k, 0]), P([r, k, 0])]));
  out.push(s('path', { class: 'pl-grid', d: floor.join('') }));
  if (p.axes !== false) {
    for (const [e, name] of [[[r * 1.15, 0, 0], p.xLabel ?? 'x'], [[0, r * 1.15, 0], p.yLabel ?? 'y'], [[0, 0, r * 1.15], 'z']] as [V3, string][]) out.push(...arrow(P([0, 0, 0]), P(e), 'pl-axis', name));
  }
  type Face = { depth: number; el: El };
  const faces: Face[] = [];
  for (const it of arr<PlaneItem>(p.items)) {
    const cls = famCls((it as { fam?: PlaneFam }).fam);
    if (it?.t === 'surface' && fn(it.f)) {
      for (const q of surfaceQuads(it.f as (x: number, y: number) => number, v, o.w, o.h, Math.min(PLANE_LIMITS.surface, it.n ?? 30))) {
        faces.push({ depth: q.depth, el: s('path', { d: `${d(q.pts)}Z`, class: 'pl-face', style: `--lv:${Math.round(q.level * 100)}%` }) });
      }
    } else if (it?.t === 'cloud3') {
      for (const q of arr<V3>(it.pts).filter(num3).slice(0, PLANE_LIMITS.cloud3)) {
        const pr = project(v, q, o.w, o.h);
        faces.push({ depth: pr.depth, el: s('circle', { cx: pr.at[0].toFixed(1), cy: pr.at[1].toFixed(1), r: 2.2, class: `${cls} pl-dot` }) });
      }
    } else if (it?.t === 'vector3' && num3(it.to)) {
      const from = num3(it.from) ? it.from : ([0, 0, 0] as V3);
      const pr = project(v, it.to, o.w, o.h);
      faces.push({ depth: pr.depth + 1e-3, el: s('g', {}, ...arrow(P(from), pr.at, cls, it.label)) });
    } else if (it?.t === 'plane3' && num3(it.normal) && Number.isFinite(it.d)) {
      // The plane n·x = d drawn over the box, solved for the coordinate with the largest normal component.
      const n = it.normal;
      const k = [0, 1, 2].reduce((b, i) => (Math.abs(n[i]) > Math.abs(n[b]) ? i : b), 0);
      if (Math.abs(n[k]) < 1e-12) continue;
      const corner = (a: number, b: number): V3 => {
        const q: number[] = [0, 0, 0];
        const [i, j] = [0, 1, 2].filter((x) => x !== k);
        q[i] = a; q[j] = b; q[k] = (it.d - n[i] * a - n[j] * b) / n[k];
        return q as V3;
      };
      const cs = [corner(-r, -r), corner(r, -r), corner(r, r), corner(-r, r)];
      const depth = cs.reduce((sum, q) => sum + project(v, q, o.w, o.h).depth, 0) / 4;
      faces.push({ depth, el: s('path', { d: `${d(cs.map(P))}Z`, class: `${cls} pl-area pl-plane3` }) });
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  out.push(...faces.map((x) => x.el));
  return out;
}

/** The coordinate scene. */
export const plane: KindDef = {
  size: [360, 360],
  draw(o) {
    const p = planeProps(o);
    const out: El[] = [s('rect', { x: 0, y: 0, width: o.w, height: o.h, class: 'pl-bg', rx: 4 })];
    if (p.d3) {
      // A 3D drawing is clipped to its box too: a steep plane3 reaches up to twice the radius.
      const id = `pl-clip3-${o.key.replace(/[^\w-]/g, '_')}`;
      out.push(s('clipPath', { id }, s('rect', { x: 0, y: 0, width: o.w, height: o.h })));
      out.push(s('g', { 'clip-path': `url(#${id})` }, ...draw3(o, p).filter(Boolean) as SVGElement[]));
    } else {
      const f = planeFrame(o);
      out.push(...drawGrid(f, p));
      const id = `pl-clip-${o.key.replace(/[^\w-]/g, '_')}`;
      out.push(s('clipPath', { id }, s('rect', { x: 0, y: 0, width: o.w, height: o.h })));
      out.push(s('g', { 'clip-path': `url(#${id})` }, ...(p.items ?? []).flatMap((it) => drawItem(it, f)).filter(Boolean) as SVGElement[]));
    }
    return out;
  },
  /** `xy:<x>,<y>` is the mathematical point (x, y) on the plane; any such key resolves. */
  anchors(o) {
    return new Proxy({} as Record<string, [number, number]>, {
      get(_, k) {
        const q = typeof k === 'string' ? parseXY(k) : null;
        return q ? toPx(planeFrame(o), q) : undefined;
      },
    });
  },
};

/**
 * A point the learner can drag on a plane: it sits with its centre on its
 * anchor (`at: 'plane/xy:2,1'`), shows its label and, optionally, its
 * coordinates.
 */
export const planePt: KindDef = {
  size: [0, 0],
  glide: true,
  draw(o) {
    const fam = (o.props?.fam as PlaneFam | undefined) ?? 'accent';
    const coords = o.props?.coords === true && Array.isArray(o.props?.xy) ? `(${(o.props!.xy as number[]).map(fmtNum).join('; ')})` : '';
    return [
      // A larger transparent disc is the target for a finger (44 px across).
      s('circle', { cx: 0, cy: 0, r: 22, class: 'pl-hit' }),
      s('circle', { cx: 0, cy: 0, r: 7, class: `${famCls(fam)} pl-handle${o.state === 'err' ? ' sc-st-err' : o.state === 'ok' ? ' sc-st-ok' : ''}` }),
      o.label ? s('text', { x: 10, y: -10, class: `sc-t sc-t-strong pl-label ${famCls(fam)}` }, `${o.label}${coords ? ' ' + coords : ''}`) : null,
    ];
  },
  bbox(o) {
    return { x: o.x - 22, y: o.y - 22, w: 44, h: 44 };
  },
};
