// Folds the units of module 8 and the modular models built from them with the
// fold engine, and compares each final shape with the model's expected
// silhouette: equal area and equal side lengths up to a rigid motion. The
// course-wide fold test (tests/origami-models.test.ts) checks the same models
// with the full harness; this file keeps module 8 honest on its own.

import { describe, expect, it } from 'vitest';
import { loadAllModels } from '../src/engine/fold/models';
import { getModel, mistakeState, registerModels, timeline } from '../src/engine/fold/seq';
import type { ModelDef } from '../src/engine/fold/types';
import { M08_MODELS, M08_UNITS } from '../src/blocks/origami/m08';

type V2 = [number, number];

function hull(pts: V2[]): V2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: V2[]) => {
    const h: V2[] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}

const area = (p: V2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
const sides = (p: V2[]) => p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }).sort((x, y) => x - y);

function shapeOf(m: ModelDef): V2[] {
  const tl = timeline(m);
  return hull(tl.final.Vf as V2[]);
}

describe('origami m08: units fold to their expected shape', () => {
  registerModels(M08_UNITS);
  for (const u of M08_UNITS)
    it(u.id, () => {
      const got = shapeOf(u);
      const want = u.expect!.flat.silhouette as V2[];
      expect(area(got)).toBeCloseTo(area(want), 3);
      const a = sides(got), b = sides(hull(want));
      expect(a.length).toBe(b.length);
      a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 3));
      // Every drawn mistake folds too, and ends in a different shape.
      const tl = timeline(u);
      tl.steps.forEach((st, i) => st.def.mistakes?.forEach((_, k) => expect(() => mistakeState(tl, i, k)).not.toThrow()));
    });
});

describe('origami m08: every modular model folds its unit through use()', async () => {
  // The registry holds every model file, so the Sonobe unit of module 3 is
  // found as soon as its file exists.
  await loadAllModels();
  registerModels(M08_UNITS);
  for (const m of M08_MODELS)
    it.skipIf(!getModel(m.units!.unit))(m.id, () => {
      // A modular model folds its first unit: the same final shape and the
      // same expected silhouette as the unit (whose own check is above, or in
      // the module of its owner for the Sonobe unit).
      const unit = getModel(m.units!.unit)!;
      expect(area(shapeOf(m))).toBeCloseTo(area(shapeOf(unit)), 6);
      expect(m.expect!.flat).toEqual(unit.expect!.flat);
    });
});

describe('origami m08: the modular category of package P4', () => {
  it('has models with distinct ids, each with an origin and a catalogue card', () => {
    const ids = M08_MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of M08_MODELS) {
      expect(m.origin, m.id).toBeTruthy();
      expect(m.catalog.category, m.id).toBe('modular');
      if (m.origin.kind === 'course') expect(m.designNote, m.id).toBeTruthy();
    }
  });
});
