// Reference points and lines (contract §4.1). These constructors only build
// data; resolve.ts finds where each reference is in a folded state.

import { SHEET_GAP } from './sheet';
import type { Corner, EdgeName, LineRef, PointRef, TagSelector, Vec2 } from './types';

export const P = {
  corner: (c: Corner): PointRef => ({ k: 'corner', c }),
  mid: (e: EdgeName): PointRef => ({ k: 'mid', e }),
  center: (): PointRef => ({ k: 'center' }),
  /** The point num/den along an edge (bottom and top run left to right, left and right run bottom to top). */
  frac: (e: EdgeName, num: number, den: number): PointRef => ({ k: 'frac', e, num, den }),
  /** A point of the sheet by its paper coordinates. */
  paper: (x: number, y: number): PointRef => ({ k: 'paper', x, y }),
  /** A point of sheet k of a multi-sheet model, by that sheet's own paper coordinates. */
  sheet: (k: number, x: number, y: number): PointRef => ({ k: 'paper', x: x + k * SHEET_GAP, y }),
  /** The point at parameter t along a line's segment (0 at its first end, 1 at its second). */
  on: (line: LineRef, t: number): PointRef => ({ k: 'on', line, t }),
  intersect: (a: LineRef, b: LineRef): PointRef => ({ k: 'intersect', a, b }),
  tip: (flap: string): PointRef => ({ k: 'tip', flap }),
  vertex: (tag: string): PointRef => ({ k: 'vertex', tag }),
  /** A point of the current folded silhouette, in the view frame. */
  now: (x: number, y: number): PointRef => ({ k: 'now', x, y }),
  /** The mirror image of a point across a line (in the current state). */
  reflect: (p: PointRef, line: LineRef): PointRef => ({ k: 'reflect', p, line }),
};

export const L = {
  edge: (e: EdgeName): LineRef => ({ k: 'edge', e }),
  /** 'a' runs from the bottom-left to the top-right corner, 'b' from the bottom-right to the top-left. */
  diag: (d: 'a' | 'b'): LineRef => ({ k: 'diag', d }),
  crease: (tag: string): LineRef => ({ k: 'crease', tag }),
  /** The line through two points (O1). */
  through: (p: PointRef, q: PointRef): LineRef => ({ k: 'O1', p, q }),
  /** The fold that places corner a onto point b (O2). */
  foldCornerTo: (a: PointRef, b: PointRef): LineRef => ({ k: 'O2', p: a, q: b }),
  /** The fold that places line e onto line l (O3). */
  foldEdgeTo: (e: LineRef, l: LineRef, pick?: number): LineRef => ({ k: 'O3', l1: e, l2: l, pick }),
  /** A segment of the current folded state, in the view frame. */
  now: (a: Vec2, b: Vec2): LineRef => ({ k: 'now', a, b }),
};

/** Shorthand selectors for `tag()`. */
export const S = {
  flapAt: (p: PointRef, hinge?: LineRef): TagSelector => ({ flapAt: p, hinge }),
  crease: (line: LineRef): TagSelector => ({ crease: line }),
  vertex: (p: PointRef): TagSelector => ({ vertex: p }),
};
