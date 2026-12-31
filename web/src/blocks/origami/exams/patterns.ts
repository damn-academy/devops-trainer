// The crease patterns, constructions and trees of the exams. None of them
// appears in a lesson: the exam asks the learner to apply the theorems and the
// operations to something new. Every coordinate is computed from angles or
// from the sheet, and every reference is checked by tests/origami-exams.test.ts
// with the independent checks of exams/verify.ts.

import type { CpDef } from '../../../engine/fold/check/types';
import type { Pt } from '../../../engine/fold/check/types';
import type { TreeDef } from './types';

const rad = (d: number) => (d * Math.PI) / 180;

/** Where the ray from `c` in direction `d` degrees leaves the unit square. */
export function toBorder(c: Pt, d: number): Pt {
  const dx = Math.cos(rad(d));
  const dy = Math.sin(rad(d));
  let t = Infinity;
  if (dx > 1e-12) t = Math.min(t, (1 - c[0]) / dx);
  if (dx < -1e-12) t = Math.min(t, -c[0] / dx);
  if (dy > 1e-12) t = Math.min(t, (1 - c[1]) / dy);
  if (dy < -1e-12) t = Math.min(t, -c[1] / dy);
  const snap = (x: number) => (Math.abs(x) < 1e-12 ? 0 : Math.abs(x - 1) < 1e-12 ? 1 : x);
  return [snap(c[0] + t * dx), snap(c[1] + t * dy)];
}

const build = (vertices: Pt[], edges: [number, number][], as: string): CpDef => ({
  vertices,
  creases: edges.map(([a, b], i) => [a, b, as[i] as 'M' | 'V' | 'U']),
});

export const unassigned = (cp: CpDef): CpDef => ({ ...cp, creases: cp.creases.map(([a, b]) => [a, b, 'U']) });
export const letters = (cp: CpDef): string[] => cp.creases.map((c) => c[2]);

/**
 * Two degree-4 vertices on one horizontal crease: v1 at (0.35, 0.5) with creases at 0°, 180° − a,
 * 180°, 180° + a (sectors 180 − a, a, a, 180 − a) and v2 at (0.65, 0.5) with creases at 0°, a,
 * 180°, 360° − a. Both satisfy Kawasaki; the shared crease ties their assignments. a < 90°.
 */
export function twinVertices(a = 60): CpDef {
  const v1: Pt = [0.35, 0.5];
  const v2: Pt = [0.65, 0.5];
  const vs: Pt[] = [v1, v2, [0, 0.5], toBorder(v1, 180 - a), toBorder(v1, 180 + a), [1, 0.5], toBorder(v2, a), toBorder(v2, 360 - a)];
  // creases: v1v2, v1-left, v1 up, v1 down, v2-right, v2 up, v2 down
  return build(vs, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]], 'VVMVVMV');
}

/** A degree-6 vertex at (0.45, 0.55) with sectors 40, 70, 60, 50, 80, 60 (odd and even sums 180°). */
export function sixFold(): CpDef {
  const c: Pt = [0.45, 0.55];
  const dirs = [0, 40, 110, 170, 220, 300];
  const vs: Pt[] = [c, ...dirs.map((d) => toBorder(c, d))];
  return build(vs, dirs.map((_, i) => [0, i + 1] as [number, number]), 'VMVMVV');
}

/**
 * A Miura-ori block: horizontal creases at y = 1/3 and 2/3, two zig-zag creases whose
 * corners alternate between x = b and x = b + 0.1 (b = 0.3, 0.7). Four interior vertices.
 */
export function miuraBlock(): CpDef {
  const ys = [0, 1 / 3, 2 / 3, 1];
  const zx = (b: number, j: number) => b + (j % 2 ? 0.1 : 0);
  const vs: Pt[] = [];
  const idx = (p: Pt) => {
    const k = vs.findIndex((q) => Math.abs(q[0] - p[0]) < 1e-12 && Math.abs(q[1] - p[1]) < 1e-12);
    if (k >= 0) return k;
    vs.push(p);
    return vs.length - 1;
  };
  const edges: [number, number][] = [];
  for (const b of [0.3, 0.7]) for (let j = 0; j < 3; j++) edges.push([idx([zx(b, j), ys[j]]), idx([zx(b, j + 1), ys[j + 1]])]);
  for (const j of [1, 2]) {
    const row = [idx([0, ys[j]]), idx([zx(0.3, j), ys[j]]), idx([zx(0.7, j), ys[j]]), idx([1, ys[j]])];
    for (let k = 0; k < 3; k++) edges.push([row[k], row[k + 1]]);
  }
  // The two zig-zags have opposite assignments; along each row the horizontal creases alternate.
  return build(vs, edges, 'VVVMMMMVMVMV');
}

/**
 * A square twist: the central square with corners (0.35, 0.35), (0.65, 0.35), (0.65, 0.65),
 * (0.35, 0.65) and at every corner two perpendicular pleat creases, turned 30° from the
 * extensions of the square's sides, running to the border. Fourfold symmetric.
 */
export function squareTwist(): CpDef {
  const cs: Pt[] = [[0.35, 0.35], [0.65, 0.35], [0.65, 0.65], [0.35, 0.65]];
  const vs: Pt[] = [...cs];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]];
  cs.forEach((c, k) => {
    // At corner A (k = 0) the side to B points at 0°; the pleats leave at 210° and 300°; rotate by 90° per corner.
    for (const d of [210, 300]) {
      vs.push(toBorder(c, d + 90 * k));
      edges.push([k, vs.length - 1]);
    }
  });
  return build(vs, edges, 'MMMMMVMVMVMV');
}

// ── Constructions ────────────────────────────────────────────────────────

/** The trisected angle: a crease from the bottom-left corner at `deg` degrees to the border. */
export const ray = (d: number): [Pt, Pt] => [[0, 0], toBorder([0, 0], d)];
export const trisector = (d: number): [Pt, Pt] => [[0, 0], [Math.cos(rad(d / 3)), Math.sin(rad(d / 3))]];

// ── Trees ────────────────────────────────────────────────────────────────

/** A four-legged animal: head and front legs from the shoulders, hind legs and tail from the hips. */
export const animalTree: TreeDef = {
  nodes: ['head', 'shoulders', 'front-left', 'front-right', 'hips', 'hind-left', 'hind-right', 'tail'],
  edges: [
    ['head', 'shoulders', 1],
    ['shoulders', 'front-left', 1],
    ['shoulders', 'front-right', 1],
    ['shoulders', 'hips', 1],
    ['hips', 'hind-left', 1],
    ['hips', 'hind-right', 1],
    ['hips', 'tail', 1],
  ],
};
export const animalPacking: { scale: number; at: Record<string, Pt> } = {
  scale: 0.25,
  at: { 'front-left': [0, 1], head: [0.5, 1], 'front-right': [1, 1], 'hind-left': [0, 0], tail: [0.5, 0], 'hind-right': [1, 0] },
};

/** A bird with long wings: head, tail and two wings twice as long from one body point. */
export const birdTree: TreeDef = {
  nodes: ['body', 'head', 'tail', 'wing-left', 'wing-right'],
  edges: [
    ['body', 'head', 1],
    ['body', 'tail', 1],
    ['body', 'wing-left', 2],
    ['body', 'wing-right', 2],
  ],
};
export const birdPacking: { scale: number; at: Record<string, Pt> } = {
  scale: 1 / 3,
  at: { 'wing-left': [0, 0], 'wing-right': [1, 1], head: [1, 0], tail: [0, 1] },
};
