// Crease patterns of uniaxial bases whose active polygons are all triangles
// (Lang, Origami Design Secrets, ch. 11). For a star tree, every side of a
// triangle is an active path: the distance between two leaves equals the
// sum of their flap lengths. Each triangle then folds as a rabbit-ear
// molecule: the ridges are the angle bisectors, they meet at the incentre,
// and the hinge from the incentre touches side ij at distance l_i from leaf
// i. The same point is found from the triangle on the other side of ij, so
// the hinges of neighbouring triangles continue each other and the whole
// pattern folds flat.

import { add, dist, mul, sub } from './geom';
import type { Crease, CreasePattern, Vec } from './types';

export interface RabbitLeaf {
  id: string;
  at: Vec;
  /** The length of the flap the leaf becomes, in sheet units. */
  len: number;
}

export interface RabbitReport {
  cp: CreasePattern;
  /** Sides whose length differs from the sum of the flap lengths (not active). */
  inactive: { a: string; b: string; gap: number }[];
  /** Area of the sheet the triangles leave uncovered. */
  uncovered: number;
}

const onBoundary = (a: Vec, b: Vec, sheet: Vec[]): boolean =>
  sheet.some((p, i) => {
    const q = sheet[(i + 1) % sheet.length];
    const d = sub(q, p);
    const L = Math.hypot(d[0], d[1]);
    const off = (x: Vec) => Math.abs((x[0] - p[0]) * d[1] - (x[1] - p[1]) * d[0]) / L;
    return off(a) < 1e-9 && off(b) < 1e-9;
  });

const triArea = (a: Vec, b: Vec, c: Vec) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

/** The incentre of a triangle. */
export function incentre(a: Vec, b: Vec, c: Vec): Vec {
  const la = dist(b, c), lb = dist(a, c), lc = dist(a, b);
  const s = la + lb + lc;
  return [(la * a[0] + lb * b[0] + lc * c[0]) / s, (la * a[1] + lb * b[1] + lc * c[1]) / s];
}

/** The rabbit-ear crease pattern of a triangulated star-tree packing. */
export function rabbitTiling(leaves: RabbitLeaf[], triangles: [string, string, string][], sheet: Vec[] = [[0, 0], [1, 0], [1, 1], [0, 1]]): RabbitReport {
  const L = new Map(leaves.map((l) => [l.id, l]));
  const creases: Crease[] = [];
  const inactive: RabbitReport['inactive'] = [];
  const axial = new Set<string>();
  let covered = 0;
  for (const tri of triangles) {
    const [A, B, C] = tri.map((id) => {
      const l = L.get(id);
      if (!l) throw new Error(`rabbitTiling: no leaf ${id}`);
      return l;
    });
    covered += triArea(A.at, B.at, C.at);
    const I = incentre(A.at, B.at, C.at);
    for (const [p, q] of [[A, B], [B, C], [C, A]] as [RabbitLeaf, RabbitLeaf][]) {
      const d = dist(p.at, q.at);
      const gap = d - (p.len + q.len);
      if (Math.abs(gap) > 1e-9) inactive.push({ a: p.id, b: q.id, gap });
      const key = [p.id, q.id].sort().join('|');
      if (!axial.has(key) && !onBoundary(p.at, q.at, sheet)) {
        axial.add(key);
        creases.push({ a: p.at, b: q.at, assign: 'U', role: 'axial' });
      }
      // hinge: from the incentre to the point at l_p from p along pq
      const foot = add(p.at, mul(sub(q.at, p.at), p.len / d));
      creases.push({ a: I, b: foot, assign: 'U', role: 'hinge' });
    }
    for (const v of [A, B, C]) creases.push({ a: I, b: v.at, assign: 'U', role: 'ridge' });
  }
  const sheetArea = Math.abs(sheet.reduce((s, p, i) => s + p[0] * sheet[(i + 1) % sheet.length][1] - sheet[(i + 1) % sheet.length][0] * p[1], 0)) / 2;
  return { cp: { boundary: sheet, creases }, inactive, uncovered: sheetArea - covered };
}
