// Tests of fold.design's mathematics: trees, circle packing, box pleating,
// molecules, the flat fold of a crease pattern, the straight skeleton.

import { describe, expect, it } from 'vitest';
import { leafPairs, leaves, preset, PRESET_IDS, validate, treeDist } from './tree';
import { optimise, packingReport, ringPlacement, riverField } from './packing';
import { activePolygons, creasesFromPacking } from './molecule';
import { bestUnit, gridPlace, gridReport } from './boxpleat';
import { arrange, foldFlat, localChecks, silhouette } from './flatfold';
import { foldAndCut, straightSkeleton, cutShape } from './cut';
import { area } from './geom';
import type { CreasePattern, LeafPlacement, Vec } from './types';

describe('trees', () => {
  it('every preset is a valid tree', () => {
    for (const id of PRESET_IDS) expect(validate(preset(id)), id).toBeNull();
  });
  it('counts flaps and path lengths', () => {
    const l = preset('lizard');
    expect(leaves(l)).toHaveLength(6);
    expect(treeDist(l, 'head', 'tail')).toBeCloseTo(0.6 + 1 + 1.4);
    expect(leafPairs(preset('star8'))).toHaveLength(28);
  });
});

describe('circle packing', () => {
  const corners: LeafPlacement = { r1: [0, 0], r2: [1, 0], r3: [1, 1], r4: [0, 1] };
  it('star4 at the corners has scale 1/2 and the four sides active', () => {
    const r = packingReport(preset('star4'), corners);
    expect(r.scale).toBeCloseTo(0.5);
    expect(r.active).toHaveLength(4);
    expect(r.overlaps).toHaveLength(0);
  });
  it('reports overlaps at a larger scale', () => {
    expect(packingReport(preset('star4'), corners, 0.6).overlaps).toHaveLength(4);
  });
  it('a leaf off the paper is reported and gives scale 0', () => {
    const r = packingReport(preset('star4'), { ...corners, r2: [1.2, 0] });
    expect(r.outside).toEqual(['r2']);
    expect(r.scale).toBe(0);
  });
  it('the optimiser reaches the known optima of star4 (1/2) and star8 (1/4)', () => {
    expect(optimise(preset('star4')).scale).toBeGreaterThan(0.499);
    expect(optimise(preset('star8')).scale).toBeGreaterThan(0.25 - 1e-3);
  });
  it('the optimiser improves on the ring for the lizard and keeps every leaf on the paper', () => {
    const t = preset('lizard');
    const ring = packingReport(t, ringPlacement(t)).scale;
    const o = optimise(t);
    expect(o.scale).toBeGreaterThan(ring);
    expect(packingReport(t, o.placement).outside).toHaveLength(0);
  });
  it('the river field puts leaf tips in circles and finds rivers of inner edges', () => {
    const t = preset('lizard');
    const o = optimise(t);
    const f = riverField(t, o.placement, o.scale);
    expect(f(o.placement.head).kind).toBe('circle');
    let rivers = 0;
    for (let x = 0; x <= 1; x += 0.02) for (let y = 0; y <= 1; y += 0.02) if (f([x, y]).kind === 'river') rivers++;
    expect(rivers).toBeGreaterThan(10);
  });
});

describe('molecules', () => {
  const t = preset('star4');
  const P: LeafPlacement = { r1: [0, 0], r2: [1, 0], r3: [1, 1], r4: [0, 1] };
  it('star4 at the corners: one active polygon, the square', () => {
    const polys = activePolygons(t, P, 0.5);
    expect(polys).toHaveLength(1);
    expect(polys[0].leaves).toHaveLength(4);
  });
  it('the universal molecule of the square is the preliminary base and folds flat', () => {
    const { cp } = creasesFromPacking(t, P, 0.5);
    expect(cp.creases.filter((c) => c.role === 'ridge')).toHaveLength(4);
    expect(cp.creases.filter((c) => c.role === 'hinge')).toHaveLength(4);
    const f = foldFlat({ ...cp, creases: cp.creases.filter((c) => c.role !== 'axial') });
    expect(f.conflicts).toHaveLength(0);
    expect(Math.abs(area(silhouette(f)))).toBeLessThanOrEqual(0.25 + 1e-9);
  });
  it('the rabbit-ear molecule of a triangle: three ridges meet at the incentre', () => {
    // three equal flaps of a star with the leaves at three corners: the right isosceles triangle
    // leaf lengths chosen so that all three sides of the right triangle with legs 1 are active at m = 1
    const s2 = Math.SQRT1_2;
    const t3 = { nodes: [{ id: 'c', at: [0.5, 0.5] as Vec }, { id: 'a', at: [0, 0] as Vec }, { id: 'b', at: [1, 0] as Vec }, { id: 'd', at: [0, 1] as Vec }], edges: [{ a: 'c', b: 'a', len: 1 - s2 }, { a: 'c', b: 'b', len: s2 }, { a: 'c', b: 'd', len: s2 }] };
    const Q: LeafPlacement = { a: [0, 0], b: [1, 0], d: [0, 1] };
    const { polygons, cp } = creasesFromPacking(t3, Q, 1);
    expect(polygons).toHaveLength(1);
    const ridges = cp.creases.filter((c) => c.role === 'ridge');
    expect(ridges).toHaveLength(3);
    const r = 1 - Math.SQRT1_2; // inradius of the right triangle with legs 1
    for (const c of ridges) { expect(c.b[0]).toBeCloseTo(r, 6); expect(c.b[1]).toBeCloseTo(r, 6); }
  });
});

describe('box pleating', () => {
  it('star8 on an 8×8 grid fits with 2 cells per unit', () => {
    const t = preset('star8');
    const P = gridPlace(t, 8, 2);
    expect(P).not.toBeNull();
    const r = gridReport(t, P!, 8, 2);
    expect(r.overlaps).toHaveLength(0);
    expect(r.outside).toHaveLength(0);
    expect(bestUnit(t, P!)).toBeGreaterThanOrEqual(2);
  });
  it('2.5 cells per unit does not fit', () => {
    expect(gridPlace(preset('star8'), 8, 2.5, 20000)).toBeNull();
  });
});

describe('flat fold', () => {
  it('folding a square along the diagonal gives a triangle of half the area, one face flipped', () => {
    const cp: CreasePattern = { boundary: [[0, 0], [1, 0], [1, 1], [0, 1]], creases: [{ a: [0, 0], b: [1, 1], assign: 'V' }] };
    const f = foldFlat(cp, [0.9, 0.1]);
    expect(arrange(cp).faces).toHaveLength(2);
    expect(f.faces.filter((x) => x.flipped)).toHaveLength(1);
    expect(Math.abs(area(silhouette(f)))).toBeCloseTo(0.5, 6);
  });
  it('Maekawa and Kawasaki hold at the centre of the preliminary base and fail at a three-crease vertex', () => {
    const c: Vec = [0.5, 0.5];
    const good: CreasePattern = { boundary: [[0, 0], [1, 0], [1, 1], [0, 1]], creases: [
      { a: [0, 0], b: c, assign: 'V' }, { a: [1, 1], b: c, assign: 'V' }, { a: [1, 0], b: c, assign: 'V' }, { a: [0, 1], b: c, assign: 'V' },
      { a: [0.5, 0], b: c, assign: 'M' }, { a: [0.5, 1], b: c, assign: 'M' }, { a: [0, 0.5], b: c, assign: 'M' }, { a: [1, 0.5], b: c, assign: 'V' },
    ] };
    const g = localChecks(good).find((v) => Math.abs(v.v[0] - 0.5) < 1e-9 && Math.abs(v.v[1] - 0.5) < 1e-9)!;
    expect(g.kawasaki).toBe(true);
    expect(g.maekawa).toBe(true);
    const bad: CreasePattern = { boundary: good.boundary, creases: good.creases.slice(0, 3) };
    expect(localChecks(bad)[0].kawasaki).toBe(false);
  });
});

describe('straight skeleton and fold-and-cut', () => {
  it('a square shrinks to its centre: four arcs to (0.5, 0.5)', () => {
    const { arcs } = straightSkeleton([[[0, 0], [1, 0], [1, 1], [0, 1]]]);
    expect(arcs).toHaveLength(4);
    for (const [, b] of arcs) { expect(b[0]).toBeCloseTo(0.5); expect(b[1]).toBeCloseTo(0.5); }
  });
  it('a 2×1 rectangle has a ridge of length 1 along its middle', () => {
    const { arcs } = straightSkeleton([[[0, 0], [2, 0], [2, 1], [0, 1]]]);
    expect(arcs.some(([a, b]) => Math.abs(a[1] - 0.5) < 1e-9 && Math.abs(b[1] - 0.5) < 1e-9 && Math.abs(Math.abs(a[0] - b[0]) - 1) < 1e-9)).toBe(true);
    expect(arcs).toHaveLength(5);
  });
  it('builds for every start shape, convex or not, with arcs from every corner', () => {
    for (const s of ['square', 'triangle', 'star5', 'heart', 'letter-L', 'arrow', 'house'] as const) {
      const r = foldAndCut(cutShape(s));
      expect(r, s).not.toBeNull();
      expect(r!.skeleton.length, s).toBeGreaterThanOrEqual(cutShape(s).length);
      for (const p of r!.polygon) expect(r!.skeleton.some(([a]) => Math.hypot(a[0] - p[0], a[1] - p[1]) < 1e-9), `${s} corner`).toBe(true);
    }
  });
});
