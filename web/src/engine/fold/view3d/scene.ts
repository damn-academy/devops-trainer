// Geometry of one frame for the renderers: triangles with the colour of each
// paper side, edge lines, and ribbons along the creases of the current step.
// Pure functions: the WebGL and Canvas2D renderers draw the same buffers.

import { faceAffines, faceMesh, interiorPaperOf, isSeam, pieceAt } from '../state';
import { applyA } from '../geom';
import type { Frame } from '../anim';
import type { FlatState, Vec2 } from '../types';
import { CREASE, HIGHLIGHT, INK, MOUNTAIN, UNASSIGNED, VALLEY, type RGB } from './colors';
import type { Vec3 } from './math';

export interface Mesh {
  /** xyz per vertex, three vertices per triangle. */
  pos: Float32Array;
  /** Colour seen on the side where the triangle winds counter-clockwise, and on the other side. */
  front: Float32Array;
  back: Float32Array;
  alpha: number;
}

export interface Lines {
  pos: Float32Array;
  col: Float32Array;
}

export interface SceneBuffers {
  meshes: Mesh[];
  lines: Lines;
  /** Ribbons along the current step's creases (drawn on top, both sides). */
  glow: Mesh;
  /** Bounds of every point, for framing the camera. */
  min: Vec3;
  max: Vec3;
}

export interface Paint {
  /** Colour of the sheet's front (coloured) side and back. */
  front: RGB;
  back: RGB;
  /** The colours of each sheet of a multi-sheet model. */
  sheets?: { front: RGB; back: RGB }[];
}

/** The paint of face f: its sheet's own colours in a multi-sheet model. */
function facePaint(s: FlatState, f: number, paint: Paint): { front: RGB; back: RGB } {
  return (s.pieces && paint.sheets?.[pieceAt(s, interiorPaperOf(s, f))]) || paint;
}

const edgeKey = (a: number, b: number): number => (a < b ? a * 1e6 + b : b * 1e6 + a);

function edgeIndex(s: FlatState): Map<number, number> {
  const m = new Map<number, number>();
  s.EV.forEach(([a, b], e) => m.set(edgeKey(a, b), e));
  return m;
}

/** The colour that faces the viewer (+z) for face f at rest, and the colour of its other side. */
function faceColours(s: FlatState, f: number, paint0: Paint): [RGB, RGB] {
  const paint = facePaint(s, f, paint0);
  const start = s.colourUp ? paint.front : paint.back;
  const other = s.colourUp ? paint.back : paint.front;
  return s.up[f] ? [start, other] : [other, start];
}

function signedArea(P: Vec2[]): number {
  let a = 0;
  for (let i = 0; i < P.length; i++) {
    const p = P[i];
    const q = P[(i + 1) % P.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** Edges of the state that the current step creased. */
export function stepEdges(s: FlatState, step: number): number[] {
  if (step < 0) return [];
  const segs = s.creases.filter((c) => c.step === step);
  if (!segs.length) return [];
  const out: number[] = [];
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] === 'B') return;
    const pa = s.V[a];
    const pb = s.V[b];
    if (segs.some((c) => onSeg(pa, c.a, c.b) && onSeg(pb, c.a, c.b))) out.push(e);
  });
  return out;
}

function onSeg(p: Vec2, a: Vec2, b: Vec2): boolean {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const apx = p[0] - a[0];
  const apy = p[1] - a[1];
  const l2 = abx * abx + aby * aby;
  if (l2 < 1e-18) return Math.hypot(apx, apy) < 1e-6;
  const t = (abx * apx + aby * apy) / l2;
  return Math.abs(abx * apy - aby * apx) / Math.sqrt(l2) < 1e-6 && t > -1e-6 && t < 1 + 1e-6;
}

class Grow {
  a: number[] = [];
  push3(v: Vec3 | RGB): void {
    this.a.push(v[0], v[1], v[2]);
  }
  out(): Float32Array {
    return Float32Array.from(this.a);
  }
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function normalize3(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** A ribbon of half-width w along p→q, lying in the plane with normal nrm, lifted by lift on both sides. */
function ribbon(pos: Grow, col: Grow, p: Vec3, q: Vec3, nrm: Vec3, w: number, c: RGB): void {
  const side = normalize3(cross3(nrm, sub3(q, p)));
  for (const lift of [0.0012, -0.0012]) {
    const o: Vec3 = [nrm[0] * lift, nrm[1] * lift, nrm[2] * lift];
    const A: Vec3 = [p[0] + side[0] * w + o[0], p[1] + side[1] * w + o[1], p[2] + side[2] * w + o[2]];
    const B: Vec3 = [p[0] - side[0] * w + o[0], p[1] - side[1] * w + o[1], p[2] - side[2] * w + o[2]];
    const C: Vec3 = [q[0] - side[0] * w + o[0], q[1] - side[1] * w + o[1], q[2] - side[2] * w + o[2]];
    const D: Vec3 = [q[0] + side[0] * w + o[0], q[1] + side[1] * w + o[1], q[2] + side[2] * w + o[2]];
    for (const v of [A, B, C, A, C, D]) {
      pos.push3(v);
      col.push3(c);
    }
  }
}

export interface BuildOptions {
  paint: Paint;
  /** Half-width of the glowing crease ribbon, in sheet units. */
  glow?: number;
}

/** Buffers of a frame. */
export function buildScene(frame: Frame, opt: BuildOptions): SceneBuffers {
  const meshes: Mesh[] = [];
  const lp = new Grow();
  const lc = new Grow();
  const gp = new Grow();
  const gc = new Grow();
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  const grow = (v: Vec3) => {
    for (let i = 0; i < 3; i++) {
      if (v[i] < min[i]) min[i] = v[i];
      if (v[i] > max[i]) max[i] = v[i];
    }
  };
  frame.layers.forEach((layer, li) => {
    if (layer.alpha <= 0.001) return;
    const s = layer.state;
    const mesh = faceMesh(s);
    const pos = new Grow();
    const fr = new Grow();
    const bk = new Grow();
    const P = new Map<number, Vec3>();
    const at = (f: number, v: number): Vec3 => {
      const k = f * 1e6 + v;
      let p = P.get(k);
      if (!p) {
        p = layer.point(f, s.Vf[v]);
        P.set(k, p);
        grow(p);
      }
      return p;
    };
    const ccw = s.FV.map((F) => signedArea(F.map((v) => s.Vf[v])) > 0);
    const fine = layer.mesh;
    if (fine) {
      // A curved pose: its own small triangles, wound counter-clockwise in the folded frame so
      // that the front colour is the one that faced the viewer at rest.
      const A = faceAffines(s);
      for (let t = 0; t < fine.faceOf.length; t++) {
        const f = fine.faceOf[t];
        const [up, down] = faceColours(s, f, opt.paint);
        const tri = [fine.tris[t * 3], fine.tris[t * 3 + 1], fine.tris[t * 3 + 2]];
        const [Q0, Q1, Q2] = tri.map((v) => applyA(A[f], fine.paper[v]));
        const triCcw = (Q1[0] - Q0[0]) * (Q2[1] - Q0[1]) - (Q1[1] - Q0[1]) * (Q2[0] - Q0[0]) > 0;
        for (const v of triCcw ? tri : [tri[0], tri[2], tri[1]]) {
          const p = fine.vertex(f, v);
          grow(p);
          pos.push3(p);
          fr.push3(up);
          bk.push3(down);
        }
      }
    }
    for (let t = 0; !fine && t < mesh.faceOf.length; t++) {
      const f = mesh.faceOf[t];
      const [up, down] = faceColours(s, f, opt.paint);
      // Triangle winding follows the face's folded winding; the front colour is the one seen where it winds counter-clockwise.
      const cf = ccw[f] ? up : down;
      const cb = ccw[f] ? down : up;
      const tri = [mesh.tris[t * 3], mesh.tris[t * 3 + 1], mesh.tris[t * 3 + 2]];
      const P0 = s.Vf[tri[0]];
      const P1 = s.Vf[tri[1]];
      const P2 = s.Vf[tri[2]];
      const triCcw = (P1[0] - P0[0]) * (P2[1] - P0[1]) - (P1[1] - P0[1]) * (P2[0] - P0[0]) > 0;
      const order = triCcw === ccw[f] ? tri : [tri[0], tri[2], tri[1]];
      for (const v of order) {
        pos.push3(at(f, v));
        fr.push3(cf);
        bk.push3(cb);
      }
    }
    meshes.push({ pos: pos.out(), front: fr.out(), back: bk.out(), alpha: layer.alpha });
    if (layer.alpha < 0.5 && frame.layers.length > 1) return;
    // The points of an edge of face f: its two corners, or on a curved pose the edge cut into
    // pieces placed on the surface, so the line does not cut through a swelling.
    const along = (f: number, a: number, b: number): Vec3[] => {
      const n = fine?.edgeSplit ?? 1;
      if (n <= 1) return [at(f, a), at(f, b)];
      const A = s.Vf[a];
      const B = s.Vf[b];
      const out: Vec3[] = [at(f, a)];
      for (let k = 1; k < n; k++) out.push(layer.point(f, [A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n]));
      out.push(at(f, b));
      return out;
    };
    // Edge lines: outline and folded edges in ink, flat creases light.
    const idx = edgeIndex(s);
    s.FV.forEach((F, f) => {
      for (let i = 0; i < F.length; i++) {
        const a = F[i];
        const b = F[(i + 1) % F.length];
        const e = idx.get(edgeKey(a, b));
        if (e === undefined || isSeam(s, e)) continue;
        const as = s.EA[e];
        const c = as === 'F' ? CREASE : INK;
        const pts = along(f, a, b);
        for (let k = 0; k + 1 < pts.length; k++) {
          lp.push3(pts[k]);
          lp.push3(pts[k + 1]);
          lc.push3(c);
          lc.push3(c);
        }
      }
    });
    if (li === frame.highlightLayer && frame.step >= 0) {
      for (const e of stepEdges(s, frame.step)) {
        const [a, b] = s.EV[e];
        const f = s.EF[e][0];
        const F = s.FV[f];
        const p0 = at(f, F[0]);
        const p1 = at(f, F[1]);
        const p2 = at(f, F[2]);
        const nrm = normalize3(cross3(sub3(p1, p0), sub3(p2, p0)));
        const pts = along(f, a, b);
        for (let k = 0; k + 1 < pts.length; k++) ribbon(gp, gc, pts[k], pts[k + 1], nrm, opt.glow ?? 0.006, HIGHLIGHT);
      }
    }
  });
  if (!Number.isFinite(min[0])) {
    min.splice(0, 3, 0, 0, 0);
    max.splice(0, 3, 1, 1, 0);
  }
  const gpos = gp.out();
  const gcol = gc.out();
  return { meshes, lines: { pos: lp.out(), col: lc.out() }, glow: { pos: gpos, front: gcol, back: gcol, alpha: 1 }, min, max };
}

/**
 * The crease view: the sheet unfolded flat (paper coordinates), seen from
 * the side that was up at step 0, with every crease in its colour (valley
 * blue, mountain red, precreases grey) and the current step's creases glowing.
 */
export function buildCreaseView(s: FlatState, step: number, opt: BuildOptions): SceneBuffers {
  const mesh = faceMesh(s);
  const pos = new Grow();
  const fr = new Grow();
  const bk = new Grow();
  for (let t = 0; t < mesh.faceOf.length; t++) {
    const paint = facePaint(s, mesh.faceOf[t], opt.paint);
    const start = s.colourUp ? paint.front : paint.back;
    const other = s.colourUp ? paint.back : paint.front;
    const tri = [mesh.tris[t * 3], mesh.tris[t * 3 + 1], mesh.tris[t * 3 + 2]];
    const [P0, P1, P2] = tri.map((v) => s.V[v]);
    const ccw = (P1[0] - P0[0]) * (P2[1] - P0[1]) - (P1[1] - P0[1]) * (P2[0] - P0[0]) > 0;
    const order = ccw ? tri : [tri[0], tri[2], tri[1]];
    for (const v of order) {
      pos.push3([s.V[v][0], s.V[v][1], 0]);
      fr.push3(start);
      bk.push3(other);
    }
  }
  const lp = new Grow();
  const lc = new Grow();
  s.EV.forEach(([a, b], e) => {
    if (isSeam(s, e)) return;
    const as = s.EA[e];
    const c = as === 'B' ? INK : as === 'V' ? VALLEY : as === 'M' ? MOUNTAIN : as === 'U' ? UNASSIGNED : CREASE;
    lp.push3([s.V[a][0], s.V[a][1], 0.0005]);
    lp.push3([s.V[b][0], s.V[b][1], 0.0005]);
    lc.push3(c);
    lc.push3(c);
  });
  const gp = new Grow();
  const gc = new Grow();
  for (const e of stepEdges(s, step)) {
    const [a, b] = s.EV[e];
    ribbon(gp, gc, [s.V[a][0], s.V[a][1], 0], [s.V[b][0], s.V[b][1], 0], [0, 0, 1], opt.glow ?? 0.006, HIGHLIGHT);
  }
  let min: Vec3 = [Infinity, Infinity, 0];
  let max: Vec3 = [-Infinity, -Infinity, 0];
  for (const p of s.pieces ? s.V : s.sheet) {
    min = [Math.min(min[0], p[0]), Math.min(min[1], p[1]), 0];
    max = [Math.max(max[0], p[0]), Math.max(max[1], p[1]), 0];
  }
  const g = gp.out();
  const gcol = gc.out();
  return { meshes: [{ pos: pos.out(), front: fr.out(), back: bk.out(), alpha: 1 }], lines: { pos: lp.out(), col: lc.out() }, glow: { pos: g, front: gcol, back: gcol, alpha: 1 }, min, max };
}

/** Number of triangles in a frame's buffers (the §9 budget is 4000). */
export const triangleCount = (b: SceneBuffers): number => b.meshes.reduce((n, m) => n + m.pos.length / 9, 0);
