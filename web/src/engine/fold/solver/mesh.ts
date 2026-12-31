// From the engine's crease pattern to the solver's triangle mesh.
//
// Every face of a crease pattern on a convex sheet is convex. A face is
// fanned from its first vertex, or from an added centre vertex when one of its
// vertices lies on a straight side (a fan from a corner would then give a
// triangle of zero area). Vertex i of the mesh is vertex i of the state;
// added centre vertices follow them.

import type { Assign, Crease, FlatState, Vec2 } from '../types';
import { faceAtPaper, faceAffines } from '../state';
import { applyA } from '../geom';
import { convexOverlap } from '../collide';
import type { SimEdge, SimInput } from './core';

export interface Mesh {
  /** Paper position of every mesh vertex (state vertices first, then face centres). */
  paper: Vec2[];
  /** Face of the state that owns each added centre vertex. */
  centreOf: number[];
  tris: Uint32Array;
  /** Face of every triangle. */
  faceOf: Uint32Array;
  /** One hinge per interior crease-pattern edge, in the order of `edge`. */
  hinges: SimEdge[];
  /** The state edge of every hinge. */
  edge: number[];
}

const turn = (a: Vec2, b: Vec2, c: Vec2) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);

/** Triangulates a crease pattern given as vertices and faces. */
export function triangulate(V: Vec2[], FV: number[][]): { paper: Vec2[]; centreOf: number[]; tris: number[]; faceOf: number[] } {
  const paper = V.slice();
  const centreOf: number[] = [];
  const tris: number[] = [];
  const faceOf: number[] = [];
  FV.forEach((F0, f) => {
    let area = 0;
    for (let i = 0; i < F0.length; i++) {
      const a = V[F0[i]], b = V[F0[(i + 1) % F0.length]];
      area += a[0] * b[1] - a[1] * b[0];
    }
    const F = area < 0 ? F0.slice().reverse() : F0;
    const straight = F.some((v, i) => Math.abs(turn(V[F[(i + F.length - 1) % F.length]], V[v], V[F[(i + 1) % F.length]])) < 1e-12);
    if (F.length === 3 || !straight) {
      for (let i = 1; i + 1 < F.length; i++) {
        tris.push(F[0], F[i], F[i + 1]);
        faceOf.push(f);
      }
      return;
    }
    const c: Vec2 = [0, 0];
    for (const v of F) {
      c[0] += V[v][0] / F.length;
      c[1] += V[v][1] / F.length;
    }
    const ci = paper.length;
    paper.push(c);
    centreOf.push(f);
    for (let i = 0; i < F.length; i++) {
      tris.push(ci, F[i], F[(i + 1) % F.length]);
      faceOf.push(f);
    }
  });
  return { paper, centreOf, tris, faceOf };
}

/** Fold angle of an assignment (radians; valley negative). */
export function angleOf(a: Assign | undefined, scale = 1): number {
  return a === 'V' ? -Math.PI * scale : a === 'M' ? Math.PI * scale : 0;
}

/** The source crease of every state edge (the one whose segment contains it), or null for boundary and unknown edges. */
export function edgeCreases(s: FlatState): (Crease | null)[] {
  return s.EV.map(([a, b]) => {
    const p = s.V[a], q = s.V[b];
    const m: Vec2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let best: Crease | null = null;
    for (const c of s.creases) {
      if (c.step < 0) continue;
      if (onSeg(p, c.a, c.b) && onSeg(q, c.a, c.b) && onSeg(m, c.a, c.b)) best = c;
    }
    return best;
  });
}

function onSeg(q: Vec2, a: Vec2, b: Vec2, eps = 1e-7): boolean {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  if (l < 1e-12) return false;
  const cr = (dx * (q[1] - a[1]) - dy * (q[0] - a[0])) / l;
  if (Math.abs(cr) > eps) return false;
  const t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (l * l);
  return t > -eps && t < 1 + eps;
}

/** The mesh of a state's crease pattern; hinge targets come from `target(edge)`. */
export type CPLike = Pick<FlatState, 'V' | 'EV' | 'EA' | 'FV' | 'EF'>;

export function stateMesh(s: CPLike, target: (e: number) => number = (e) => angleOf(s.EA[e])): Mesh {
  const t = triangulate(s.V, s.FV);
  const hinges: SimEdge[] = [];
  const edge: number[] = [];
  s.EV.forEach(([a, b], e) => {
    if (s.EF[e].length < 2 || s.EA[e] === 'B') return;
    hinges.push({ a, b, target: target(e), kind: 'crease' });
    edge.push(e);
  });
  return { paper: t.paper, centreOf: t.centreOf, tris: Uint32Array.from(t.tris), faceOf: Uint32Array.from(t.faceOf), hinges, edge };
}

/** Rest positions: the flat sheet in paper coordinates. */
export function restOf(m: Mesh): Float64Array {
  const r = new Float64Array(m.paper.length * 3);
  m.paper.forEach((p, i) => {
    r[3 * i] = p[0];
    r[3 * i + 1] = p[1];
  });
  return r;
}

/** Layer gap of a flat-folded pose in sheet units. */
export const GAP = 0.002;

/**
 * The 3D pose of a flat-folded state for the mesh of the same or a later
 * state of the same sheet: every mesh vertex goes where its paper point lies
 * in `s`, raised by the stacking rank of its face times the layer gap.
 */
/**
 * Local stacking heights: a face lies one layer above the highest face under
 * it that it overlaps. The order is the state's, but a face is not lifted by
 * layers elsewhere in the model, so the mesh tilts less at shared vertices.
 */
export function localHeights(s: FlatState): number[] {
  const order = s.z.map((_, f) => f).sort((a, b) => s.z[a] - s.z[b]);
  const poly = s.FV.map((F) => F.map((v) => s.Vf[v]));
  const h = new Array<number>(s.FV.length).fill(0);
  order.forEach((f, i) => {
    let top = -1;
    for (let j = 0; j < i; j++) {
      const g = order[j];
      if (h[g] > top && convexOverlap(poly[f], poly[g])) top = h[g];
    }
    h[f] = top + 1;
  });
  return h;
}

/** The deepest stack a pose keeps at the full layer gap; a deeper one is pressed thinner. */
export const MAX_GAP_LAYERS = 6;

export function foldedPose(s: FlatState, m: Mesh, gap0 = GAP): Float64Array {
  const aff = faceAffines(s);
  const lh = localHeights(s);
  // A deep stack at the full gap stands taller than a narrow model is wide, and its faces tilt
  // through one another where they meet at shared vertices: deeper stacks are pressed so that
  // the whole stack is as thick as MAX_GAP_LAYERS layers.
  const depth = Math.max(0, ...lh);
  const gap = depth > MAX_GAP_LAYERS ? (gap0 * MAX_GAP_LAYERS) / depth : gap0;
  const out = new Float64Array(m.paper.length * 3);
  // Height of a vertex: the mean rank of the faces of `m` around it, so a
  // folded edge sits between its layers.
  const zSum = new Float64Array(m.paper.length);
  const zCnt = new Float64Array(m.paper.length);
  const faceZ = new Map<number, number>();
  const zOfMeshFace = (mf: number) => {
    let z = faceZ.get(mf);
    if (z === undefined) {
      const tri = m.faceOf.indexOf(mf);
      const a = m.paper[m.tris[3 * tri]], b = m.paper[m.tris[3 * tri + 1]], c = m.paper[m.tris[3 * tri + 2]];
      const g: Vec2 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
      const f = faceAtPaper(s, g);
      z = f < 0 ? 0 : lh[f] * gap;
      faceZ.set(mf, z);
    }
    return z;
  };
  for (let t = 0; t < m.faceOf.length; t++) {
    const z = zOfMeshFace(m.faceOf[t]);
    for (let k = 0; k < 3; k++) {
      zSum[m.tris[3 * t + k]] += z;
      zCnt[m.tris[3 * t + k]]++;
    }
  }
  // Paper has thickness: a fold wraps the layers between its two faces, so its
  // edge lies outside the folds nested in it. Each vertex on a folded edge moves
  // away from the edge's faces by half their height difference, so nested
  // hinges do not meet on one line.
  const push = m.paper.map(() => [0, 0] as Vec2);
  s.EV.forEach(([a, b], e) => {
    if (s.EA[e] !== 'M' && s.EA[e] !== 'V' && s.EA[e] !== 'U') return;
    const F = s.EF[e];
    if (F.length < 2) return;
    const dh = Math.abs(lh[F[0]] - lh[F[1]]);
    if (!dh) return;
    const pa = s.Vf[a], pb = s.Vf[b];
    const dx = pb[0] - pa[0], dy = pb[1] - pa[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-12) return;
    let nx = -dy / len, ny = dx / len;
    // Away from the faces: both lie on one side of a flat fold.
    const c = s.FV[F[0]].reduce((acc, v) => [acc[0] + s.Vf[v][0], acc[1] + s.Vf[v][1]], [0, 0]).map((x) => x / s.FV[F[0]].length);
    if ((c[0] - pa[0]) * nx + (c[1] - pa[1]) * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const k = (dh / 2) * gap;
    m.paper.forEach((p, i) => {
      if (!onSeg(p, s.V[a], s.V[b])) return;
      // A vertex where several folded edges meet (a flap tip) moves with the deepest fold
      // only: summing them would carry it far outside the model.
      if (k > Math.hypot(push[i][0], push[i][1])) push[i] = [nx * k, ny * k];
    });
  });
  m.paper.forEach((p, i) => {
    const f = faceAtPaper(s, p);
    const q = f < 0 ? p : applyA(aff[f], p);
    out[3 * i] = q[0] + push[i][0];
    out[3 * i + 1] = q[1] + push[i][1];
    out[3 * i + 2] = zCnt[i] ? zSum[i] / zCnt[i] : 0;
  });
  return out;
}

/** The fold angle each hinge of `m` has in the flat-folded state `s` (0 inside a face of `s`). */
export function anglesIn(s: FlatState, m: Mesh): Float64Array {
  const out = new Float64Array(m.hinges.length);
  m.hinges.forEach((h, i) => {
    const p = m.paper[h.a], q = m.paper[h.b];
    const mid: Vec2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (let e = 0; e < s.EV.length; e++) {
      const [a, b] = s.EV[e];
      // The hinge is the edge itself or a piece of a longer edge of `s`.
      if (onSeg(mid, s.V[a], s.V[b])) {
        out[i] = angleOf(s.EA[e]);
        return;
      }
    }
  });
  return out;
}

export function simInput(m: Mesh, start?: Float64Array, theta0?: Float64Array, fixed?: number[]): SimInput {
  return { rest: restOf(m), tris: m.tris, hinges: m.hinges, start, theta0, fixed };
}
