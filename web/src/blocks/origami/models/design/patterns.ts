// The crease patterns of the design models, built from their designs. Each
// function returns segments in paper coordinates of the unit square; the
// model files precrease the main lines and collapse along these.

import { rabbitTiling, type RabbitLeaf } from '../../../../engine/fold/design/rabbit';
import type { Crease, Vec } from '../../../../engine/fold/design/types';
import { mirror4, square8, uniq } from './kit';

const U = (segs: [Vec, Vec][]): Crease[] => uniq(segs).map(([a, b]) => ({ a, b, assign: 'U' }));
const fullLines = (): [Vec, Vec][] => [
  [[0.5, 0], [0.5, 1]],
  [[0, 0.5], [1, 0.5]],
  [[0, 0], [1, 1]],
  [[1, 0], [0, 1]],
];

/**
 * The lizard: a star tree with six flaps (head, two front legs, two hind
 * legs, tail). The head stands in the bottom-left corner, the tail in the
 * opposite corner, the hind legs in the other two corners and the front legs
 * on the two edges next to the head, at x from the corner. Every side of the
 * four triangles is an active path; x solves (1 − x)² + 1 = x²(1 + √2)².
 */
export function lizardLayout() {
  const k = (1 + Math.SQRT2) ** 2;
  const x = (-2 + Math.sqrt(4 + 8 * (k - 1))) / (2 * (k - 1));
  const front = x / Math.SQRT2;
  const head = x - front;
  const hind = 1 - x - front;
  const tail = 1 - hind;
  const leaves: RabbitLeaf[] = [
    { id: 'head', at: [0, 0], len: head },
    { id: 'front-r', at: [x, 0], len: front },
    { id: 'front-l', at: [0, x], len: front },
    { id: 'hind-r', at: [1, 0], len: hind },
    { id: 'hind-l', at: [0, 1], len: hind },
    { id: 'tail', at: [1, 1], len: tail },
  ];
  const tris: [string, string, string][] = [
    ['head', 'front-r', 'front-l'],
    ['front-r', 'tail', 'front-l'],
    ['front-r', 'hind-r', 'tail'],
    ['front-l', 'tail', 'hind-l'],
  ];
  return { x, leaves, tris, lengths: { head, front, hind, tail } };
}

export function lizardPattern(): Crease[] {
  const { leaves, tris } = lizardLayout();
  return rabbitTiling(leaves, tris).cp.creases;
}

/** The water strider: four long legs from the corners (0.5) and a short head from the centre (√½ − ½). */
export function striderPattern(): Crease[] {
  const c = Math.SQRT1_2 - 0.5;
  const leaves: RabbitLeaf[] = [
    { id: 'bl', at: [0, 0], len: 0.5 },
    { id: 'br', at: [1, 0], len: 0.5 },
    { id: 'tr', at: [1, 1], len: 0.5 },
    { id: 'tl', at: [0, 1], len: 0.5 },
    { id: 'head', at: [0.5, 0.5], len: c },
  ];
  return rabbitTiling(leaves, [['bl', 'br', 'head'], ['br', 'tr', 'head'], ['tr', 'tl', 'head'], ['tl', 'bl', 'head']]).cp.creases;
}

/** The sea turtle: nine flaps; the side middles give four long ones (√2/4), the corners and the centre five short ones (½ − √2/4). */
export function turtlePattern(): Crease[] {
  const b = Math.SQRT2 / 4;
  const a = 0.5 - b;
  const leaves: RabbitLeaf[] = [
    { id: 'bl', at: [0, 0], len: a },
    { id: 'br', at: [1, 0], len: a },
    { id: 'tr', at: [1, 1], len: a },
    { id: 'tl', at: [0, 1], len: a },
    { id: 'mb', at: [0.5, 0], len: b },
    { id: 'mr', at: [1, 0.5], len: b },
    { id: 'mt', at: [0.5, 1], len: b },
    { id: 'ml', at: [0, 0.5], len: b },
    { id: 'c', at: [0.5, 0.5], len: a },
  ];
  const tris: [string, string, string][] = [
    ['bl', 'mb', 'ml'], ['mb', 'br', 'mr'], ['mr', 'tr', 'mt'], ['mt', 'tl', 'ml'],
    ['mb', 'mr', 'c'], ['mr', 'mt', 'c'], ['mt', 'ml', 'c'], ['ml', 'mb', 'c'],
  ];
  return rabbitTiling(leaves, tris).cp.creases;
}

/**
 * The eight-pointed star base: eight equal flaps from the corners and the
 * side middles, scale 0.25. The universal molecule of the whole square:
 * the sides move in by h = ½ − √2/4, the middles of neighbouring sides
 * become active, the four corner triangles fold as rabbit ears (incentre at
 * (¼, ¼)) and the inner square shrinks to the centre.
 */
export function star8Pattern(): Crease[] {
  const h = 0.5 - Math.SQRT2 / 4;
  const segs: [Vec, Vec][] = [...fullLines()];
  for (const s of mirror4([0.5, h], [h, 0.5])) segs.push(s);
  const ridgeA = square8([0.5, h]);
  const inc = square8([0.25, 0.25]);
  // ridge from each side middle (moved in) to the incentre of its corner triangle
  for (let i = 0; i < 8; i++) segs.push([ridgeA[i], inc[i]]);
  // hinges from the incentres to the sheet edges
  for (const p of square8([0.25, 0])) {
    const q: Vec = [p[0] === 0 || p[0] === 1 ? (p[0] === 0 ? 0.25 : 0.75) : p[0], p[1] === 0 || p[1] === 1 ? (p[1] === 0 ? 0.25 : 0.75) : p[1]];
    segs.push([q, p]);
  }
  return U(segs);
}

/**
 * The box-pleated beetle: nine equal flaps on a 4 × 4 grid (scale 0.25 in
 * the square metric). Every flap is a square around its tip: quarters at
 * the corners, halves at the side middles and a whole square in the centre.
 * The creases are the grid lines at ¼, ½ and ¾, both diagonals and the
 * diamond through the side middles.
 */
export function bpBeetlePattern(): Crease[] {
  const segs: [Vec, Vec][] = [...fullLines()];
  for (const v of [0.25, 0.75]) {
    segs.push([[v, 0], [v, 1]], [[0, v], [1, v]]);
  }
  segs.push([[0.5, 0], [1, 0.5]], [[1, 0.5], [0.5, 1]], [[0.5, 1], [0, 0.5]], [[0, 0.5], [0.5, 0]]);
  return U(segs);
}

/**
 * A box-pleated lattice of n × n equal flaps (n odd): the tips stand on a
 * square lattice with step 1/(n − 1), each flap is the square of half that
 * step around its tip. The creases are the grid lines at every multiple of
 * 1/(2(n − 1)) and the diagonals x ± y = k/(n − 1). For n = 3 this is the
 * beetle's pattern.
 */
export function bpLatticePattern(n: number): Crease[] {
  const g = 2 * (n - 1);
  const segs: [Vec, Vec][] = [];
  for (let j = 1; j < g; j++) segs.push([[j / g, 0], [j / g, 1]], [[0, j / g], [1, j / g]]);
  const step = 1 / (n - 1);
  for (let k = 1; k < 2 * (n - 1); k++) {
    const c = k * step; // x + y = c
    segs.push([[Math.max(0, c - 1), Math.min(1, c)], [Math.min(1, c), Math.max(0, c - 1)]]);
  }
  for (let k = -(n - 2); k <= n - 2; k++) {
    const c = k * step; // x − y = c
    segs.push([[Math.max(0, c), Math.max(0, -c)], [Math.min(1, 1 + c), Math.min(1, 1 - c)]]);
  }
  return U(segs);
}
