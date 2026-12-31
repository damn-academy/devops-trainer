// Crease-pattern tasks of module 12 (widget `fold.cp`, FOLD-ENGINE.md §8.2).
//
// A task is data: a crease pattern on the sheet and what the learner must do
// with it. The widget draws the pattern, lets the learner act (assign
// mountain and valley, click a crease or a vertex, add a crease, choose the
// folded result) and judges the result with the engine's checks: any
// assignment that folds flat is accepted, never one fixed answer. The task
// types live in the engine (engine/fold/check/types.ts, request R-P9-1).
//
// Helpers below build the patterns from angles, so that every coordinate is
// computed, not typed by hand. The module test (tests/origami-m12.test.ts)
// checks every task with the engine's checks and an independent single-vertex
// solver: the reference assignment folds, the untouched pattern does not
// count, and the answer of a «find» task is the only one that repairs it.

import type { CpAssign, CpDef, Pt } from '../../../engine/fold/check/types';

export type { CpAssignTask, CpCompleteTask, CpDef, CpFindTask, CpReadTask, CpTaskDef, Pt } from '../../../engine/fold/check/types';
/** M mountain, V valley, U unassigned. */
export type Assign = CpAssign;

// ── Builders ─────────────────────────────────────────────────────────────

const rad = (d: number) => (d * Math.PI) / 180;

/** Where the ray from `c` in direction `deg` leaves the unit square. */
export function rayToSquare(c: Pt, deg: number): Pt {
  const dx = Math.cos(rad(deg));
  const dy = Math.sin(rad(deg));
  let t = Infinity;
  if (dx > 1e-12) t = Math.min(t, (1 - c[0]) / dx);
  if (dx < -1e-12) t = Math.min(t, -c[0] / dx);
  if (dy > 1e-12) t = Math.min(t, (1 - c[1]) / dy);
  if (dy < -1e-12) t = Math.min(t, -c[1] / dy);
  const p: Pt = [c[0] + t * dx, c[1] + t * dy];
  // Snap to the sheet so that border points lie on the border exactly.
  return [Math.min(1, Math.max(0, Math.abs(p[0]) < 1e-12 ? 0 : p[0])), Math.min(1, Math.max(0, Math.abs(p[1]) < 1e-12 ? 0 : p[1]))];
}

/**
 * One interior vertex at `c` with creases to the border in directions `deg`
 * (degrees, counter-clockwise from +x) and assignments `as` (a string such
 * as 'MVVV' or 'UUUU'). Vertex 0 is the centre; crease i goes to vertex i+1.
 */
export function radial(degs: number[], as: string, c: Pt = [0.5, 0.5]): CpDef {
  if (degs.length !== as.length) throw new Error(`radial: ${degs.length} angles but ${as.length} assignments`);
  const vertices: Pt[] = [c, ...degs.map((d) => rayToSquare(c, d))];
  const creases = degs.map((_, i) => [0, i + 1, as[i] as Assign] as [number, number, Assign]);
  return { vertices, creases };
}

/** Sector angles (degrees) of a vertex from the directions of its creases. */
export function sectors(degs: number[]): number[] {
  const s = [...degs].sort((a, b) => a - b);
  return s.map((d, i) => (i + 1 < s.length ? s[i + 1] - d : 360 - d + s[0]));
}

/** Directions from sector angles, starting at `start` degrees. */
export function fromSectors(sec: number[], start = 0): number[] {
  const out: number[] = [];
  let a = start;
  for (const s of sec) {
    out.push(a);
    a += s;
  }
  return out;
}

/** A grid pattern from explicit vertices and creases with one assignment string. */
export function cp(vertices: Pt[], edges: [number, number][], as: string): CpDef {
  if (edges.length !== as.length) throw new Error(`cp: ${edges.length} creases but ${as.length} assignments`);
  return { vertices, creases: edges.map(([a, b], i) => [a, b, as[i] as Assign]) };
}

/** Replace the assignments of a pattern (to make the untouched U version of a solved one). */
export function withAssign(def: CpDef, as: string): CpDef {
  if (def.creases.length !== as.length) throw new Error(`withAssign: ${def.creases.length} creases but ${as.length} assignments`);
  return { ...def, creases: def.creases.map(([a, b], i) => [a, b, as[i] as Assign]) };
}

export const assigns = (s: string): Assign[] => s.split('') as Assign[];

/**
 * Several interior vertices: `nodes` are the vertices (indices 0…n−1, in
 * this order), `links` are creases between two of them (they come first in
 * crease order), and each node's `rays` run from it to the border in the
 * given direction (they follow the links, node by node).
 */
export function net(nodes: { at: Pt; rays: [number, Assign][] }[], links: [number, number, Assign][]): CpDef {
  const vertices: Pt[] = nodes.map((n) => n.at);
  const creases: [number, number, Assign][] = links.map(([a, b, s]) => [a, b, s]);
  nodes.forEach((n, i) => {
    for (const [deg, s] of n.rays) {
      vertices.push(rayToSquare(n.at, deg));
      creases.push([i, vertices.length - 1, s]);
    }
  });
  return { vertices, creases };
}

/** The assignment string of a pattern, in crease order. */
export const assignOf = (def: CpDef): string => def.creases.map((c) => c[2]).join('');
