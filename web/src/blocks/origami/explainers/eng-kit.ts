// Shared parts of the living models of module 17 (origami in engineering).
//
// The models run on the deep course's explainer kit (knobs, breaks, asks,
// cards, the sticky step bar) with keyed objects on the living-model engine
// (engine/scene). Their geometry is real: a Miura sheet, a Kresling tower or
// a waterbomb tube is computed from its parameters in 3D, projected, and
// drawn as one object of the kind `eng-geo`. Every face is a path with a
// stable `data-morph` id, so the engine morphs the paper from one frame to
// the next and a fold is seen as motion, not as a jump; with reduced motion
// the engine shows the end state.

import { s } from '../../../core/dom';
import type { Bi } from '../../../core/i18n';
import type { ExplainerReg } from '../../../core/types';
import { defineKind, type Obj, type Placed } from '../../../engine/scene';
import { mountScene, type Params, type Scene } from '../../deep/explainers/kit';
import '../../deep/explainers/explainers.css';
import './eng-styles.css';

export type V3 = [number, number, number];
export type P2 = [number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => len(sub(a, b));
export const deg = (r: number) => (r * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const r1 = (v: number) => Math.round(v * 10) / 10;

/** A camera: yaw about the vertical axis, pitch down from the horizon, scale and the screen point of the origin. */
export interface Cam { yaw: number; pitch: number; scale: number; cx: number; cy: number }

const LIGHT: V3 = (() => { const l: V3 = [-0.45, -0.55, 0.7]; const n = len(l); return [l[0] / n, l[1] / n, l[2] / n]; })();

/** Screen point and depth (larger = farther) of a world point; z is up. */
export function project(p: V3, c: Cam): { x: number; y: number; depth: number } {
  const cy = Math.cos(rad(c.yaw)), sy = Math.sin(rad(c.yaw));
  const xr = p[0] * cy - p[1] * sy;
  const yr = p[0] * sy + p[1] * cy;
  const cp = Math.cos(rad(c.pitch)), sp = Math.sin(rad(c.pitch));
  const up = p[2] * cp + yr * sp;
  return { x: c.cx + c.scale * xr, y: c.cy - c.scale * up, depth: yr * cp - p[2] * sp };
}

/** The direction towards the camera in world coordinates. */
function toCamera(c: Cam): V3 {
  const cy = Math.cos(rad(c.yaw)), sy = Math.sin(rad(c.yaw));
  const cp = Math.cos(rad(c.pitch)), sp = Math.sin(rad(c.pitch));
  // depth axis is (sy, cy, 0)·cp − z·sp in world terms; the camera looks along +depth
  return [-sy * cp, -cy * cp, sp];
}

/** A face of folded paper in 3D: its corners in order (the paper's front side is counter-clockwise from above when flat). */
export interface Face3 { id: string; pts: V3[]; cls?: string; /** Lines drawn with this face (its creases), so faces in front hide them. */ edges?: Seg3[] }

/** A face projected for drawing. */
export interface Face2 { id: string; d: string; cls: string; depth: number; lines?: { id: string; d: string; cls: string }[] }

/** Projects faces, shades them by the light and the side of the paper the camera sees, and sorts them back to front. */
export function faces2(fs: Face3[], c: Cam): Face2[] {
  const view = toCamera(c);
  const out = fs.map((f) => {
    const pr = f.pts.map((p) => project(p, c));
    const n0 = cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0]));
    const nl = len(n0) || 1;
    const n: V3 = [n0[0] / nl, n0[1] / nl, n0[2] / nl];
    const front = dot(n, view) >= 0;
    const lit = Math.abs(dot(n, LIGHT));
    const sh = Math.min(4, Math.floor(lit * 5));
    const depth = pr.reduce((a, q) => a + q.depth, 0) / pr.length;
    const d = pr.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('') + 'Z';
    return { id: f.id, d, cls: `eng-face ${front ? 'eng-front' : 'eng-back'} eng-sh-${sh}${f.cls ? ` ${f.cls}` : ''}`, depth, ...(f.edges ? { lines: segs2(f.edges.map((e) => ({ ...e, id: `${f.id}-${e.id}` })), c) } : {}) };
  });
  return out.sort((a, b) => b.depth - a.depth);
}

/** A line in 3D drawn over the faces (a highlighted crease, a dimension). */
export interface Seg3 { id: string; a: V3; b: V3; cls: string }

export function segs2(ss: Seg3[], c: Cam): { id: string; d: string; cls: string }[] {
  return ss.map((sg) => {
    const a = project(sg.a, c), b = project(sg.b, c);
    return { id: sg.id, d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`, cls: sg.cls };
  });
}

/** The bounding box of drawn paths (numbers in their `d`). */
export function bboxOfPaths(ds: string[]): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const d of ds) {
    const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]);
      y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]);
    }
  }
  if (!isFinite(x0)) return { x: 0, y: 0, w: 0, h: 0 };
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

interface GeoProps { paths: { id: string; d: string; cls: string }[]; box: { x: number; y: number; w: number; h: number } }

// Objects built without geo() or flat() (the engine's own kind tests) carry no paths: draw an empty box.
const geoProps = (o: Placed): GeoProps => {
  const p = (o.props ?? {}) as Partial<GeoProps>;
  return { paths: Array.isArray(p.paths) ? p.paths : [], box: p.box ?? { x: o.x, y: o.y, w: 0, h: 0 } };
};

// One kind draws any computed geometry. It is absolute: the paths are in scene coordinates.
defineKind('eng-geo', {
  size: [0, 0],
  absolute: true,
  bbox(o: Placed) { return geoProps(o).box; },
  draw(o: Placed) {
    const p = geoProps(o);
    // The first child is an invisible hit area, so a click anywhere on the paper opens its card
    // and the focus ring of the engine has a shape to draw.
    const hit = s('rect', { x: p.box.x, y: p.box.y, width: Math.max(1, p.box.w), height: Math.max(1, p.box.h), class: 'eng-hit', rx: 6 });
    return [hit, ...p.paths.map((q) => s('path', { d: q.d, class: q.cls, 'data-morph': q.id }))];
  },
});

/** A geometry object: faces (sorted) and lines on top. */
export function geo(key: string, faces: Face2[], lines: { id: string; d: string; cls: string }[] = [], extra: Partial<Obj> = {}): Obj {
  const paths = [...faces.flatMap((f) => [{ id: `${key}-${f.id}`, d: f.d, cls: f.cls }, ...(f.lines ?? []).map((l) => ({ id: `${key}-${l.id}`, d: l.d, cls: l.cls }))]), ...lines.map((l) => ({ id: `${key}-${l.id}`, d: l.d, cls: l.cls }))];
  const box = bboxOfPaths(paths.map((q) => q.d));
  return { key, kind: 'eng-geo', props: { paths, box: { x: box.x - 2, y: box.y - 2, w: box.w + 4, h: box.h + 4 } }, ...extra };
}

/** A flat 2D drawing as a geometry object (a cross-section, a plot): paths in scene coordinates. */
export function flat(key: string, paths: { id: string; d: string; cls: string }[], extra: Partial<Obj> = {}): Obj {
  const box = bboxOfPaths(paths.map((q) => q.d));
  return { key, kind: 'eng-geo', props: { paths: paths.map((q) => ({ ...q, id: `${key}-${q.id}` })), box: { x: box.x - 2, y: box.y - 2, w: box.w + 4, h: box.h + 4 } }, ...extra };
}

/** A polyline path from points. */
export const poly = (pts: P2[], close = false) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('') + (close ? 'Z' : '');

/** Registers a module-17 scene for the origami course. */
export function engRegister<S>(scene: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: scene.id, title: scene.title, block: 'origami', summary: scene.summary, concepts, mount: (el, ctx) => mountScene(scene, el, ctx) };
}

/** The default parameters of a scene. */
export const defaults = (sc: Scene<any>): Params => Object.fromEntries(sc.knobs.map((k) => [k.id, k.default]));

/** A number in Russian and English notation. */
export function nb(n: number, digits = 1): Bi {
  const r = n.toLocaleString('ru-RU', { maximumFractionDigits: digits }).replace(/\s/g, '\u00a0');
  const e = n.toLocaleString('en-US', { maximumFractionDigits: digits });
  return { ru: r, en: e };
}
