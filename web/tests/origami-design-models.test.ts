// Fold test of the design models (package P10) until the shared harness
// (web/tests/origami-models.test.ts) lands: every model folds from the flat
// sheet in the fold engine, and the outline of the result matches the
// declared shape. For the collapsed bases the declared shape was computed
// independently by the design engine's own flat folder from the pattern.
// Shapes are compared by their convex hulls (area and side lengths), which
// do not change under turning over, rotation and translation.

import { describe, expect, it } from 'vitest';
import { foldFlat, silhouette } from '../src/engine/fold/design/flatfold';
import { silhouette as foldedOutline } from '../src/engine/fold/check/shape';
import { clearTimelineCache, registerModels, timeline } from '../src/engine/fold/seq';
import { blintz } from '../src/blocks/origami/models/bases/blintz';
import { frog } from '../src/blocks/origami/models/bases/frog';
import { preliminary } from '../src/blocks/origami/models/bases/preliminary';
import type { Vec2 } from '../src/engine/fold/types';
import { DESIGN_MODELS } from '../src/blocks/origami/models/design';
import { pieces } from '../src/blocks/origami/models/design/kit';
import { bpBeetlePattern, bpLatticePattern, lizardLayout, striderPattern, turtlePattern } from '../src/blocks/origami/models/design/patterns';
import { rabbitTiling } from '../src/engine/fold/design/rabbit';


/** Drops repeated points, collinear points and zero-width spikes of an outline. */
function clean(poly: Vec2[]): Vec2[] {
  let p = [...poly];
  for (let changed = true; changed && p.length > 3; ) {
    changed = false;
    for (let i = 0; i < p.length && p.length > 3; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 || Math.abs(cr) < 1e-9) {
        p = p.filter((_, k) => k !== i);
        changed = true;
        break;
      }
    }
  }
  return p;
}

/** A shape signature that does not change under rigid motions and mirroring: area and sorted side lengths. */
function signature(poly: Vec2[]): { area: number; sides: number[] } {
  let a = 0;
  const sides: number[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
    sides.push(Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  return { area: Math.abs(a) / 2, sides: sides.sort((x, y) => x - y) };
}

/** The convex hull (monotone chain). */
function hull(points: Vec2[]): Vec2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (pts: Vec2[]) => {
    const h: Vec2[] = [];
    for (const q of pts) {
      while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}

function sameShape(a0: Vec2[], b0: Vec2[], tol: number) {
  const a = hull(a0), b = hull(b0);
  const A = signature(clean(a)), B = signature(clean(b));
  expect(A.sides.length).toBe(B.sides.length);
  expect(Math.abs(A.area - B.area)).toBeLessThan(tol);
  A.sides.forEach((s, i) => expect(Math.abs(s - B.sides[i])).toBeLessThan(tol));
}

describe('design models fold', () => {
  registerModels([blintz, preliminary, frog]);
  for (const m of DESIGN_MODELS) {
    it(m.id, () => {
      clearTimelineCache();
      const t0 = Date.now();
      const tl = timeline(m);
      // The shared harness allows 1.5 s in Node; the shared build pod is slower than that machine.
      expect(Date.now() - t0).toBeLessThan(3000);
      sameShape(tl.final.Vf, m.expect.flat.silhouette, m.expect.flat.tol ?? 0.01);
      expect(m.origin.kind).toBe('course');
      expect(m.designNote).toBeTruthy();
      for (const st of m.steps) if ('do' in st) expect(st.say.ru && st.say.en && st.check?.ru && st.check?.en).toBeTruthy();
    });
  }
});

describe('design patterns', () => {
  const SQ: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  // The lizard folds from the frog base; its designed packing is tested below.
  const cases = { 'design-water-strider': striderPattern, 'design-sea-turtle': turtlePattern, 'design-bp-beetle': bpBeetlePattern };
  for (const [slug, f] of Object.entries(cases)) {
    it(`${slug}: the pattern folds flat in the design engine and gives the declared shape`, () => {
      const fd = foldFlat({ boundary: SQ, creases: pieces(f()) });
      expect(fd.conflicts).toEqual([]);
      const m = DESIGN_MODELS.find((x) => x.id === `origami.model.${slug}`)!;
      // A model that goes on shaping its base after the collapse: compare the base the fold engine collapsed.
      const at = m.steps.findIndex((st) => 'do' in st && st.do.some((op) => op.op === 'collapse'));
      const shaped = at >= 0 && at < m.steps.length - 1;
      const base = shaped ? (foldedOutline(timeline(m).steps[at].after).loops[0] as Vec2[]) : m.expect.flat.silhouette;
      sameShape(silhouette(fd) as Vec2[], base, 0.001);
    });
  }

  it('the beetle is the lattice of three by three', () => {
    expect(pieces(bpLatticePattern(3)).length).toBe(pieces(bpBeetlePattern()).length);
  });

  it('the lizard packing is all active and covers the sheet', () => {
    const { leaves, tris, lengths } = lizardLayout();
    const r = rabbitTiling(leaves, tris);
    expect(r.inactive).toEqual([]);
    expect(Math.abs(r.uncovered)).toBeLessThan(1e-12);
    expect(lengths.tail).toBeGreaterThan(lengths.front);
    expect(lengths.front).toBeGreaterThan(lengths.hind);
    expect(lengths.hind).toBeGreaterThan(lengths.head);
  });
});
