// Problem generators on 1000 seeds each: a seed always gives the same
// variant, the reference passes the variant's own check, the known mistakes
// fail it, and the variants are equally hard (ЗАД-10): the same number of
// steps and numbers of comparable size.

import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../src/engine/mathcheck/check';
import { generate, MAGNITUDE_SPREAD } from '../src/engine/mathcheck/gen';
import { ALL_GENERATORS, referenceAnswer } from './mathcheck-generators';

const SEEDS = 1000;

describe('generators', () => {
  it('are found', () => {
    expect(ALL_GENERATORS.length).toBeGreaterThanOrEqual(7);
    expect(new Set(ALL_GENERATORS.map((g) => g.id)).size).toBe(ALL_GENERATORS.length);
  });

  describe.each(ALL_GENERATORS.map((g) => [g.id, g] as const))('%s', (_id, g) => {
    it('gives the same variant for the same seed', () => {
      for (const s of [0, 1, 42, 999]) expect(JSON.stringify(generate(g, s))).toBe(JSON.stringify(generate(g, s)));
      const distinct = new Set(Array.from({ length: 50 }, (_, s) => JSON.stringify(generate(g, s).sympy)));
      expect(distinct.size).toBeGreaterThan(5);
    });

    it(`passes its own reference and fails its mistakes on ${SEEDS} seeds`, async () => {
      for (let s = 0; s < SEEDS; s++) {
        const p = generate(g, s);
        const r = await checkAnswer(p.spec, referenceAnswer(p), { seed: String(s) });
        expect(r.pass, `seed ${s}: ${referenceAnswer(p)} ${JSON.stringify(r)}`).toBe(true);
        for (const m of p.spec.mistakes ?? []) {
          const w = await checkAnswer(p.spec, m.answer, { seed: String(s) });
          expect(w.pass, `seed ${s}: mistake ${m.id} = ${m.answer}`).toBe(false);
        }
      }
    }, 120_000);

    it('keeps the variants equally hard', () => {
      const ds = Array.from({ length: SEEDS }, (_, s) => generate(g, s).difficulty);
      expect(new Set(ds.map((d) => d.steps)).size).toBe(1);
      const mags = ds.map((d) => d.magnitude);
      expect(Math.min(...mags)).toBeGreaterThan(0);
      expect(Math.max(...mags) / Math.min(...mags)).toBeLessThanOrEqual(g.spread ?? MAGNITUDE_SPREAD);
    });
  });
});
