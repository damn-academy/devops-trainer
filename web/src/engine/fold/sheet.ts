// Sheet outlines in paper units, vertices counter-clockwise (vertex i is
// P.corner('v<i>'), edge i runs from vertex i to vertex i+1 and is 'e<i>').
// The square is [0,1]×[0,1] with v0 at the bottom-left; rectangles and strips
// lie along x with width 1; polygons are inscribed in the circle of diameter 1
// centred at (0.5, 0.5).

import type { PaperDef, Vec2 } from './types';

export const square = (): Vec2[] => [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** A rectangle lying along x: width 1, height min(ratio, 1/ratio). */
export function rect(ratio: number): Vec2[] {
  const h = ratio > 1 ? 1 / ratio : ratio;
  return [
    [0, 0],
    [1, 0],
    [1, h],
    [0, h],
  ];
}

/** A portrait rectangle: height 1, width = ratio (< 1). */
function portrait(ratio: number): Vec2[] {
  return [
    [0, 0],
    [ratio, 0],
    [ratio, 1],
    [0, 1],
  ];
}

/**
 * A regular polygon inscribed in the circle of diameter 1 centred at (0.5, 0.5),
 * vertex v0 at angle `start` degrees, vertices counter-clockwise.
 */
export function regular(n: number, start = -90 - 180 / n): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((start + (360 * i) / n) * Math.PI) / 180;
    pts.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]);
  }
  return pts;
}

export const a4 = (): Vec2[] => portrait(1 / Math.SQRT2);
export const letter = (): Vec2[] => portrait(8.5 / 11);
/** A banknote-like strip, 156 × 66 mm. */
export const bill = (): Vec2[] => rect(156 / 66);
/** v0 at 0°. */
export const hexagon = (): Vec2[] => regular(6, 0);
/** v0 at the top (90°). */
export const pentagon = (): Vec2[] => regular(5, 90);
export const octagon = (): Vec2[] => regular(8);
export const strip = (ratio: number): Vec2[] => rect(ratio);
/** A circle approximated by a regular n-gon. */
export const circle = (n = 32): Vec2[] => regular(n);

export function sheetOf(paper: PaperDef): Vec2[] {
  switch (paper.shape) {
    case 'square':
      return square();
    case 'rect':
      return rect(paper.ratio ?? 2);
    case 'a4':
      return a4();
    case 'letter':
      return letter();
    case 'bill':
      return bill();
    case 'hexagon':
      return hexagon();
    case 'pentagon':
      return pentagon();
    case 'octagon':
      return octagon();
    case 'strip':
      return strip(paper.ratio ?? 8);
    case 'circle':
      return circle();
    case 'custom':
      if (!paper.polygon || paper.polygon.length < 3) throw new Error('a custom sheet needs a polygon of at least three points');
      return paper.polygon;
  }
}

/** How far apart along x the paper coordinates of the sheets of a multi-sheet model lie. */
export const SHEET_GAP = 2;
