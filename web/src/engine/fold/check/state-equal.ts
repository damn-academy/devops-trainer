// State equality for fold.task, fold.predict and exams (FOLD-ENGINE.md §8.1).
//
// Two folded states are equal when (1) their silhouettes coincide after a
// rigid motion, (2) every paper point lands in the same place under that
// motion, and (3) overlapping layers lie in the same order. The motions a
// learner may make with a real model are allowed unless the task forbids
// them: rotating it on the table and turning it over (which mirrors the
// outline and reverses the stack). A mirror image without turning over is a
// different model and counts only with `mirror: true`.
//
// The paper itself has symmetries: a square folded along one diagonal is the
// same as a square folded along the other, because the learner cannot tell
// the corners apart. `paperSymmetry` (on by default) lets any symmetry of
// the sheet relabel the paper points of the second state.
//
// Conditions (2) and (3) are checked together at sample points, one inside
// every face of both states: at each point the stack of paper points, top
// first, must be the same, and each layer must show the same side.

import type { Bi } from '../../../core/i18n';
import { type Affine, applyA, dist, segDistance } from '../geom';
import { facesAt, foldedPoly, foldedToPaper } from '../state';
import type { FlatState, Vec2 } from '../types';
import { bestMotion, candidateMotions, hausdorff, type Seg, silhouette } from './shape';

export interface EqualOptions {
  /** Rotation in the plane (default true). */
  rotate?: boolean;
  /** Turning the model over (default true). */
  turnOver?: boolean;
  /** A mirror image without turning over (default false). */
  mirror?: boolean;
  /** Relabel the paper by the sheet's own symmetries (default true). */
  paperSymmetry?: boolean;
  /** Silhouette tolerance (default 1e-5 sheet units). */
  tol?: number;
}

export type EqualFailure = 'silhouette' | 'faces' | 'order';

export interface EqualResult {
  equal: boolean;
  failed?: EqualFailure;
  /** Where the difference is, in the first state's folded frame. */
  region?: Vec2;
  message?: Bi;
  /** The motion from the first state's frame to the second's, when the states are equal. */
  motion?: Affine;
}

const MESSAGES: Record<EqualFailure, Bi> = {
  silhouette: {
    ru: 'Очертания модели не совпадают с образцом, даже если повернуть или перевернуть модель.',
    en: 'The outline is different: the contours do not match even when the model is rotated or turned over.',
  },
  faces: {
    ru: 'Очертания совпадают с образцом, но бумага легла иначе: в отмеченном месте другое число слоёв или там лежат другие части листа.',
    en: 'The outline matches, but the paper lies differently: the marked place has a different number of layers or other parts of the sheet.',
  },
  order: {
    ru: 'В отмеченном месте лежат те же части листа, но в другом порядке: какой-то слой оказался сверху, хотя должен лежать снизу.',
    en: 'The same parts of the sheet lie in the marked place in another order: some layer ended up on top where it should be underneath.',
  },
};

/** Isometries of the sheet polygon onto itself (identity first). */
export function sheetSymmetries(sheet: Vec2[]): Affine[] {
  const n = sheet.length;
  const out: Affine[] = [];
  const near = (a: Vec2, b: Vec2) => dist(a, b) < 1e-7;
  const p0 = sheet[0];
  const p1 = sheet[1];
  for (let k = 0; k < n; k++)
    for (const dir of [1, -1]) {
      const q0 = sheet[k];
      const q1 = sheet[(k + dir + n) % n];
      if (Math.abs(dist(p0, p1) - dist(q0, q1)) > 1e-7) continue;
      const m = fromTwo(p0, p1, q0, q1, dir < 0);
      if (sheet.every((p) => sheet.some((q) => near(applyA(m, p), q)))) out.push(m);
    }
  return out.length ? out : [[1, 0, 0, 1, 0, 0]];
}

/** The isometry taking p0→q0 and the direction p0p1 to q0q1, reflected when asked. */
function fromTwo(p0: Vec2, p1: Vec2, q0: Vec2, q1: Vec2, reflect: boolean): Affine {
  const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const b = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
  let L: [number, number, number, number];
  if (!reflect) {
    const t = b - a;
    L = [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t)];
  } else {
    // Reflection across the line at angle (a + b) / 2 through the origin.
    const t = a + b;
    L = [Math.cos(t), Math.sin(t), Math.sin(t), -Math.cos(t)];
  }
  return [L[0], L[1], L[2], L[3], q0[0] - (L[0] * p0[0] + L[2] * p0[1]), q0[1] - (L[1] * p0[0] + L[3] * p0[1])];
}

function invert(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

const WEIGHTS: [number, number, number][] = [
  [1 / 3, 1 / 3, 1 / 3],
  [0.6, 0.2, 0.2],
  [0.2, 0.6, 0.2],
  [0.2, 0.2, 0.6],
  [0.45, 0.45, 0.1],
  [0.1, 0.45, 0.45],
  [0.45, 0.1, 0.45],
];

function allEdges(s: FlatState): Seg[] {
  const out: Seg[] = [];
  for (const F of s.FV) for (let i = 0; i < F.length; i++) out.push([s.Vf[F[i]], s.Vf[F[(i + 1) % F.length]]]);
  return out;
}

/** Points inside every face, away from every folded edge of both states (so stacks are read inside cells). */
function samplePoints(a: FlatState, edgesA: Seg[], edgesBinA: Seg[]): Vec2[] {
  const pts: Vec2[] = [];
  const clear = (q: Vec2) => [...edgesA, ...edgesBinA].every(([p, r]) => segDistance(q, p, r) > 1e-6);
  for (let f = 0; f < a.FV.length; f++) {
    const P = foldedPoly(a, f);
    let done = false;
    for (let i = 1; i + 1 < P.length && !done; i++)
      for (const [x, y, z] of WEIGHTS) {
        const q: Vec2 = [P[0][0] * x + P[i][0] * y + P[i + 1][0] * z, P[0][1] * x + P[i][1] * y + P[i + 1][1] * z];
        if (clear(q)) {
          pts.push(q);
          done = true;
          break;
        }
      }
  }
  return pts;
}

interface Layer {
  p: Vec2;
  up: boolean;
}

const stackAt = (s: FlatState, q: Vec2): Layer[] => facesAt(s, q).map((f) => ({ p: foldedToPaper(s, f, q), up: s.up[f] }));

function compareStacks(A: Layer[], B: Layer[], sigma: Affine, reversed: boolean): EqualFailure | null {
  if (A.length !== B.length) return 'faces';
  const b = reversed ? [...B].reverse().map((l) => ({ ...l, up: !l.up })) : B;
  const sa = A.map((l) => ({ p: applyA(sigma, l.p), up: l.up }));
  const same = (x: Layer, y: Layer) => dist(x.p, y.p) < 1e-6 && x.up === y.up;
  if (sa.every((x, i) => same(x, b[i]))) return null;
  // Same layers in another order, or different layers?
  const all = sa.every((x) => b.some((y) => same(x, y)));
  return all ? 'order' : 'faces';
}

/** Are two folded states the same (§8.1)? */
export function statesEqual(a: FlatState, b: FlatState, opts: EqualOptions = {}): EqualResult {
  const tol = opts.tol ?? 1e-5;
  const turnOver = opts.turnOver !== false;
  const mirror = opts.mirror === true;
  const segA = silhouette(a).segs;
  const segB = silhouette(b).segs;
  const motions = candidateMotions(segA, segB, { rotate: opts.rotate !== false, mirror: turnOver || mirror });
  // Identity first: most tasks compare states in the same frame.
  motions.unshift([1, 0, 0, 1, 0, 0]);
  const shapeOk = motions.filter((m) => hausdorff(segA.map(([p, q]) => [applyA(m, p), applyA(m, q)] as Seg), segB) <= tol);
  if (!shapeOk.length) {
    const { motion } = bestMotion(segA, segB, { rotate: opts.rotate !== false, mirror: turnOver || mirror });
    return { equal: false, failed: 'silhouette', message: MESSAGES.silhouette, region: worstPoint(segA, segB, motion) };
  }
  const sigmas = opts.paperSymmetry === false ? [[1, 0, 0, 1, 0, 0] as Affine] : sheetSymmetries(a.sheet);
  const edgesA = allEdges(a);
  let firstFail: EqualResult | null = null;
  for (const m of shapeOk) {
    const det = m[0] * m[3] - m[1] * m[2];
    const reversals: boolean[] = det > 0 ? [false] : [...(turnOver ? [true] : []), ...(mirror ? [false] : [])];
    const inv = invert(m);
    const edgesBinA = allEdges(b).map(([p, q]) => [applyA(inv, p), applyA(inv, q)] as Seg);
    const pts = samplePoints(a, edgesA, edgesBinA);
    // Points inside the second state's faces too, carried into the first frame.
    const ptsB = samplePoints(b, allEdges(b), edgesA.map(([p, q]) => [applyA(m, p), applyA(m, q)] as Seg)).map((q) => applyA(inv, q));
    const samples = [...pts, ...ptsB];
    const stacksA = samples.map((q) => stackAt(a, q));
    const stacksB = samples.map((q) => stackAt(b, applyA(m, q)));
    for (const reversed of reversals)
      for (const sigma of sigmas) {
        let fail: { kind: EqualFailure; at: Vec2 } | null = null;
        for (let i = 0; i < samples.length && !fail; i++) {
          const r = compareStacks(stacksA[i], stacksB[i], sigma, reversed);
          if (r) fail = { kind: r, at: samples[i] };
        }
        if (!fail) return { equal: true, motion: m };
        if (!firstFail || (firstFail.failed === 'faces' && fail.kind === 'order'))
          firstFail = { equal: false, failed: fail.kind, region: fail.at, message: MESSAGES[fail.kind] };
      }
  }
  return firstFail ?? { equal: false, failed: 'faces', message: MESSAGES.faces };
}

function worstPoint(a: Seg[], b: Seg[], m: Affine): Vec2 | undefined {
  let worst: Vec2 | undefined;
  let wd = -1;
  for (const [p] of a) {
    const q = applyA(m, p);
    let d = Infinity;
    for (const [x, y] of b) d = Math.min(d, segDistance(q, x, y));
    if (d > wd) {
      wd = d;
      worst = p;
    }
  }
  return worst;
}
