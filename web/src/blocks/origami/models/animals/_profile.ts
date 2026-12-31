// Shared moves of the animals seen from the side (pass 3 of the animals
// category). The square is folded in half with the colour outside: the fold
// is the animal's back, the open edges are its belly. Short slits through
// both layers free the parts that move on their own: strips between the legs
// are tucked inside, a strip cut along the back or the belly is swung out as
// a tail, an ear, a horn or a tusk. Files whose name starts with an
// underscore hold helpers, not models. All points are positions in the
// folded model (P.now): x runs from the head (0) to the tail (1), y from the
// belly edge (0) to the back (H).

import type { Op } from '../../../../engine/fold/types';
import { cut, insideReverse, mountain, outsideReverse, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

/** Height of the folded model: the square folded in half. */
export const H = 0.5;

/** The square folded in half from top to bottom, white side up at the start, so the colour is outside and the fold is the back. */
export const halfFold = (): Op => valley({ line: O1(P.paper(0, 0.5), P.paper(1, 0.5)), moving: P.corner('tl'), layers: 'all' });

/** Slits from the belly edge up to height h at every x. */
export const bellySlits = (xs: number[], h: number): Op[] => xs.map((x) => cut({ from: P.now(x, -0.05), to: P.now(x, h) }));

/** The near layer of every strip whose middle is at x folded up inside the body along height h. */
export const tuckNear = (xs: number[], h: number): Op[] => xs.map((x) => mountain({ line: L.now([0, h], [1, h]), moving: P.now(x, h / 4), layers: { top: 1 } }));

/** The far layer of the same strips folded up inside, so both layers of each strip lie between the sides of the body. */
export const tuckFar = (xs: number[], h: number): Op[] => xs.map((x) => valley({ line: L.now([0, h], [1, h]), moving: P.now(x, h / 4), layers: { bottom: 1 } }));

/** A slit from the point `from` (outside the paper) to `to`. */
export const slit = (from: [number, number], to: [number, number]): Op => cut({ from: P.now(from[0], from[1]), to: P.now(to[0], to[1]) });

/** A strip freed by slits swung about the line a–b: both layers together, the moving point m inside the strip. */
export const swing = (a: [number, number], b: [number, number], m: [number, number]): Op => valley({ line: L.now([a[0], a[1]], [b[0], b[1]]), moving: P.now(m[0], m[1]), layers: 'stack' });

/** A reverse fold of a corner of the body (both layers, hinged at the back): inside keeps the colour, outside shows the white. */
export const reverse = (a: [number, number], b: [number, number], m: [number, number], outside = false): Op =>
  (outside ? outsideReverse : insideReverse)({ line: L.now([a[0], a[1]], [b[0], b[1]]), moving: P.now(m[0], m[1]) });

/** A fold of the near layer only (valley) and of the far layer only (mountain) along the same line: a free corner shows the white on both sides. */
export const nearFold = (a: [number, number], b: [number, number], m: [number, number]): Op => valley({ line: L.now([a[0], a[1]], [b[0], b[1]]), moving: P.now(m[0], m[1]), layers: { top: 1 } });
export const farFold = (a: [number, number], b: [number, number], m: [number, number]): Op => mountain({ line: L.now([a[0], a[1]], [b[0], b[1]]), moving: P.now(m[0], m[1]), layers: { bottom: 1 } });

/** A fold through every layer (rounding a corner that has no hinge). */
export const allFold = (a: [number, number], b: [number, number], m: [number, number], kind: 'valley' | 'mountain' = 'mountain'): Op =>
  (kind === 'valley' ? valley : mountain)({ line: L.now([a[0], a[1]], [b[0], b[1]]), moving: P.now(m[0], m[1]), layers: 'all' });
