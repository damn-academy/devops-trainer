// Crease-pattern tasks of module 12 (widget `fold.cp`, FOLD-ENGINE.md §8.2).
//
// A task is data: a crease pattern on the sheet and what the learner must do
// with it. The widget draws the pattern, lets the learner act (assign
// mountain and valley, click a crease or a vertex, add a crease, choose the
// folded result) and judges the result with the engine's checks: any
// assignment that folds flat is accepted, never one fixed answer. The props
// shape is filed as request R-P9-1 in arts/origami/build/requests.md; until
// the engine exports it from engine/fold/types.ts, the type lives here.
//
// Helpers below build the patterns from angles, so that every coordinate is
// computed, not typed by hand. The module test (tests/origami-m12.test.ts)
// checks every task with an independent single-vertex solver: the reference
// assignment folds, the untouched pattern does not count, and the answer of
// a «find» task is the only one that repairs the pattern.

import type { Bi } from '../../../core/i18n';
import type { ConceptId } from '../../../core/types';

export type Pt = [number, number];
/** M mountain, V valley, U unassigned (the learner assigns it), B border-like flat line that is drawn but is not a fold. */
export type Assign = 'M' | 'V' | 'U';

/** A crease pattern in paper coordinates; the default sheet is the unit square [0,1]×[0,1]. */
export interface CpDef {
  /** The sheet outline, counter-clockwise. Default: the unit square. */
  boundary?: Pt[];
  vertices: Pt[];
  /** Creases as [from, to, assignment] over `vertices`. */
  creases: [number, number, Assign][];
}

interface CpTaskBase {
  id: string;
  title: Bi;
  /** The situation and what to do, in full sentences. */
  prompt: Bi;
  /** Graduated hints, shown one by one on request (beginner level shows the first at once). */
  hints?: Bi[];
  /** Shown after the task is solved: why the answer is right, in terms of the theorems. */
  explain: Bi;
  concepts: ConceptId[];
  /** 1 easy … 5 hard; the series in the practice lesson goes up by it. */
  level: 1 | 2 | 3 | 4 | 5;
  cp: CpDef;
}

/**
 * Assign mountain or valley to every crease marked U so that the pattern
 * folds flat. Creases given as M or V are locked. `scope: 'vertex'` checks
 * the interior vertices one by one (Maekawa, Kawasaki, big–little–big and a
 * layer order around each vertex); `scope: 'global'` also asks the layer
 * solver for the whole sheet.
 */
export interface CpAssignTask extends CpTaskBase {
  kind: 'assign';
  scope: 'vertex' | 'global';
  /** A reference solution in crease order (every crease, locked ones included); the test checks that it folds. */
  reference: Assign[];
}

/**
 * Click the crease (or vertex) that keeps the pattern from folding flat.
 * `fix` says how the answer repairs it: flipping the crease's assignment,
 * or removing the crease. Any crease of `answer` is accepted.
 */
export interface CpFindTask extends CpTaskBase {
  kind: 'find';
  target: 'crease' | 'vertex';
  fix: 'flip' | 'remove' | 'none';
  /** Crease indices (target crease) or vertex indices (target vertex). */
  answer: number[];
}

/**
 * Complete a vertex: from vertex `vertex` add `missing` creases (snapped to
 * directions every `snapDeg` degrees, or through existing points), then
 * assign every U crease, so that the vertex folds flat. Accepted by the
 * check, so every valid completion counts.
 */
export interface CpCompleteTask extends CpTaskBase {
  kind: 'complete';
  vertex: number;
  missing: number;
  snapDeg: number;
  /** One valid completion: directions of the new creases in degrees and the full assignment after them. */
  reference: { addDeg: number[]; assign: Assign[] };
}

/**
 * Read the pattern and choose what it folds into. Each option is a crease
 * pattern too; the widget shows the folded result of every option (the
 * engine's `collapse`), so the learner compares shapes, not drawings.
 */
export interface CpReadTask extends CpTaskBase {
  kind: 'read';
  options: { id: string; label: Bi; model?: string; cp?: CpDef; correct?: boolean; why?: Bi }[];
}

export type CpTaskDef = CpAssignTask | CpFindTask | CpCompleteTask | CpReadTask;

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
