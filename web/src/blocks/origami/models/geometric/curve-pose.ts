// The shaping step of the curved-crease and odd-polygon models (module 11).
//
// A scored curve (`score`) only marks the paper: it does not split the faces,
// so the bar-and-hinge solver of `final.shaping` kind `sim` has no hinge along
// it and the sheet stays flat. The last step therefore lays the creases out
// as real crease segments: first the straight lines along which the paper
// bends between the creases (rulings, flat creases 'F' that are not folded),
// then the curve as a chain of short segments whose ends lie on those lines.
// The lines cross the whole sheet, so every face stays convex, and each piece
// of the chain crosses its face from edge to edge.

import { collapse, tag } from '../../../../engine/fold/ops';
import { precreaseSegment, RefBook, type Mv, type SheetFrame } from '../tessellations/cp-lib';

export type Xy = readonly [number, number];
export type Line2 = readonly [Xy, Xy];

const DEG = Math.PI / 180;

/** The sheet outline of a frame as points, counter-clockwise. */
const outline = (frame: SheetFrame): Xy[] => frame.corners.map((c) => c.at);

const inside = (poly: Xy[], p: Xy, eps = 1e-9): boolean => {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -eps) return false;
  }
  return true;
};

/** Where the infinite line through p and q crosses the border of the convex sheet. */
export function clipToSheet(frame: SheetFrame, p: Xy, q: Xy): Line2 | null {
  const poly = outline(frame);
  const d: Xy = [q[0] - p[0], q[1] - p[1]];
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den;
    const u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
    if (u > -1e-9 && u < 1 + 1e-9) {
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
  }
  if (!(hi - lo > 1e-6)) return null;
  return [
    [p[0] + lo * d[0], p[1] + lo * d[1]],
    [p[0] + hi * d[0], p[1] + hi * d[1]],
  ];
}

/** Rays from a point at the given angles (degrees), each clipped to the sheet as a full line. */
export function raysFrom(frame: SheetFrame, o: Xy, angles: number[]): Line2[] {
  return angles.flatMap((a) => {
    const l = clipToSheet(frame, o, [o[0] + Math.cos(a * DEG), o[1] + Math.sin(a * DEG)]);
    return l ? [l] : [];
  });
}

/** Vertical lines x = k/n, k = 1 … n − 1, across the sheet. */
export function verticals(frame: SheetFrame, n: number): Line2[] {
  return Array.from({ length: n - 1 }, (_, i) => clipToSheet(frame, [(i + 1) / n, 0], [(i + 1) / n, 1])).filter((l): l is Line2 => !!l);
}

/** The points of a circle arc where it crosses the given lines, with its own ends, clipped to the sheet, in arc order. */
export function arcVertices(frame: SheetFrame, c: Xy, r: number, from: number, to: number, lines: Line2[]): Xy[] {
  const poly = outline(frame);
  const angs: number[] = [];
  const inRange = (a: number) => {
    let x = a;
    while (x < from - 1e-9) x += 360;
    while (x > from + 360) x -= 360;
    return x <= to + 1e-9 ? x : null;
  };
  const cross = (p: Xy, q: Xy) => {
    // Circle and line through p, q.
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const fx = p[0] - c[0];
    const fy = p[1] - c[1];
    const A = dx * dx + dy * dy;
    const B = 2 * (fx * dx + fy * dy);
    const C = fx * fx + fy * fy - r * r;
    const disc = B * B - 4 * A * C;
    if (disc < 0) return [] as number[];
    const s = Math.sqrt(disc);
    return [(-B - s) / (2 * A), (-B + s) / (2 * A)];
  };
  for (const [p, q] of lines)
    for (const t of cross(p, q)) {
      if (t < -1e-9 || t > 1 + 1e-9) continue;
      const x = p[0] + t * (q[0] - p[0]);
      const y = p[1] + t * (q[1] - p[1]);
      const a = inRange(Math.atan2(y - c[1], x - c[0]) / DEG);
      if (a !== null) angs.push(a);
    }
  // Ends of the arc: its own ends inside the sheet, or where it leaves the sheet.
  const poly2: Line2[] = poly.map((p, i) => [p, poly[(i + 1) % poly.length]] as Line2);
  for (const [p, q] of poly2)
    for (const t of cross(p, q)) {
      if (t < -1e-9 || t > 1 + 1e-9) continue;
      const a = inRange(Math.atan2(p[1] + t * (q[1] - p[1]) - c[1], p[0] + t * (q[0] - p[0]) - c[0]) / DEG);
      if (a !== null) angs.push(a);
    }
  // An end that lies within half a degree of the border is snapped to the border: a chain
  // stopping a hair short of the edge would leave a dangling crease and a sliver face.
  const border: number[] = [];
  for (const [p, q] of poly2)
    for (const t of cross(p, q)) {
      if (t < -1e-9 || t > 1 + 1e-9) continue;
      let a = Math.atan2(p[1] + t * (q[1] - p[1]) - c[1], p[0] + t * (q[0] - p[0]) - c[0]) / DEG;
      while (a < from - 180) a += 360;
      while (a > from + 180) a -= 360;
      border.push(a);
    }
  for (const a of [from, to]) {
    const snap = border.find((b) => Math.abs(b - a) < 0.5);
    if (snap !== undefined) angs.push(snap);
    else if (inside(poly, [c[0] + r * Math.cos(a * DEG), c[1] + r * Math.sin(a * DEG)])) angs.push(a);
  }
  angs.sort((x, y) => x - y);
  const out: Xy[] = [];
  for (const a of angs) {
    const p: Xy = [c[0] + r * Math.cos(a * DEG), c[1] + r * Math.sin(a * DEG)];
    if (!inside(poly, p, 1e-6)) continue;
    if (out.length && Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) < 1e-4) continue;
    out.push(p);
  }
  return out;
}

/** The rulings as flat creases: the paper bends along them, they are never folded. */
export function rulings(lines: Line2[]) {
  return collapse({ cp: { creases: lines.map(([a, b]) => ({ a: [a[0], a[1]] as [number, number], b: [b[0], b[1]] as [number, number], assign: 'F' as const })) } });
}

/** A polyline (whose vertices lie on the rulings) as crease segments of one assignment. */
export function chain(frame: SheetFrame, tag: string, pts: Xy[], mv: Mv) {
  const book = new RefBook(frame);
  return pts.slice(0, -1).map((p, i) => precreaseSegment(book, `${tag}-${i}`, [p[0], p[1], pts[i + 1][0], pts[i + 1][1], mv] as const));
}

/** Rulings first, then every arc as a chain on them: the ops of the shaping step. */
export function curvedShaping(frame: SheetFrame, lines: Line2[], arcs: { tag: string; c: Xy; r: number; from: number; to: number; mv: Mv }[]) {
  return [rulings(lines), ...arcs.flatMap((a) => chain(frame, a.tag, arcVertices(frame, a.c, a.r, a.from, a.to, lines), a.mv))];
}

/** Evenly spaced angles strictly between a and b (degrees). */
export const between = (a: number, b: number, n: number): number[] => Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n);

/**
 * The pleated odd polygon (circumradius 0.5 about the centre of the sheet): the
 * lines from the centre to the middles of the edges as rulings, then the radii
 * as valleys and the rings at k/8 of the radius, mountains on odd k.
 */
export function ringShaping(frame: SheetFrame, n: number, a0: number) {
  const vtx = (k: number, r = 0.5): Xy => {
    const a = (a0 + (360 * k) / n) * DEG;
    return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)];
  };
  const mid = (k: number, r = 0.5): Xy => {
    const a = vtx(k, r);
    const b = vtx(k + 1, r);
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  return [
    rulings(Array.from({ length: n }, (_, k) => [[0.5, 0.5], mid(k)] as Line2)),
    ...Array.from({ length: n }, (_, k) => chain(frame, `pose-rad${k}`, [[0.5, 0.5], vtx(k)], 'V')).flat(),
    ...[7, 6, 5, 4, 3, 2, 1].flatMap((j) => Array.from({ length: n }, (_, i) => chain(frame, `pose-ring${j}-${i}`, [vtx(i, j / 16), mid(i, j / 16), vtx(i + 1, j / 16)], j % 2 ? 'M' : 'V')).flat()),
  ];
}

/** Tags the whole folded model as region `all` in its last step, for an `open` shaping of every fold. */
export function tagAll<T>(def: T): T {
  const d = def as unknown as { steps: { do: unknown[] }[] };
  const last = d.steps[d.steps.length - 1];
  last.do = [...last.do, tag('all', { region: [[-9, -9], [9, -9], [9, 9], [-9, 9]] })];
  return def;
}
