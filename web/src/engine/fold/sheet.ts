// Sheet outlines in paper units. The square is [0,1]×[0,1]; other shapes fit
// the unit box with their longer side 1, origin at the bottom-left.

import type { PaperDef, Vec2 } from './types';

export const square = (): Vec2[] => [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** A rectangle with width / height = ratio, the longer side 1. */
export function rect(ratio: number): Vec2[] {
  const w = ratio >= 1 ? 1 : ratio;
  const h = ratio >= 1 ? 1 / ratio : 1;
  return [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
}

/** A regular polygon with n sides, flat side at the bottom, fitted to the unit box. */
export function regular(n: number): Vec2[] {
  const pts: Vec2[] = [];
  const start = -Math.PI / 2 - Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = start + (2 * Math.PI * i) / n;
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  return pts.map(([x, y]) => [(x - x0) / s, (y - y0) / s]);
}

export const a4 = (): Vec2[] => rect(1 / Math.SQRT2);
export const letter = (): Vec2[] => rect(8.5 / 11);
/** A banknote-like strip, 156 × 66 mm. */
export const bill = (): Vec2[] => rect(156 / 66);
export const hexagon = (): Vec2[] => regular(6);
export const pentagon = (): Vec2[] => regular(5);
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
