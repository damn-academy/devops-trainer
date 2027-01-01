// The pure logic of the living models of module 13 (blocks/csmath/m13/
// logic.ts) and the runs of the models: what each model shows has to be
// mathematically true, because the lesson text and the predictions rest on
// it.

import { describe, expect, it } from 'vitest';
import { angleDeg, combo, cosine, dot, len, lp, lpCircle, rank, shadowFoot, sprayCoefs, touch } from '../src/blocks/csmath/m13/logic';
import { arrowModel, arrowRun } from '../src/blocks/csmath/m13/arrow';
import { paint3Model, paint3Run, paintModel, paintRun, SPRAY } from '../src/blocks/csmath/m13/paint';
import { shadowModel, shadowRun } from '../src/blocks/csmath/m13/shadow';
import { ballsRun, LINE, unitBallsModel } from '../src/blocks/csmath/m13/unit-balls';
import { combine, FAMILIES, SAMPLES, signalsModel, signalsRun } from '../src/blocks/csmath/m13/signals';

const defaults = (m: { knobs: { id: string; default: unknown }[] }) => Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
const ask = (m: { asks?: { id: string }[] }, id: string) => m.asks!.find((a) => a.id === id)! as unknown as { resolve: (f: never, p: never) => string; trigger: (c: unknown, p: unknown) => boolean };

describe('logic', () => {
  it('computes dot products, lengths, angles and shadows', () => {
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(len([2, 3, 6])).toBe(7);
    expect(angleDeg([1, 1, 0], [1, 0, 1])).toBeCloseTo(60, 9);
    expect(cosine([2, 2, 0, 1], [1, 2, 0, 2])).toBeCloseTo(8 / 9, 12);
    expect(shadowFoot([3, 4], [2, 0])).toEqual([3, 0]);
    expect(combo(2, [1, -2, 3], -3, [4, 0, -1])).toEqual([-10, -4, 9]);
  });
  it('the ℓp norms keep the order ℓ∞ ≤ ℓ₂ ≤ ℓ₁ and give 19, 13, 12 for (3, −4, 12)', () => {
    expect(lp([3, -4, 12], 1)).toBe(19);
    expect(lp([3, -4, 12], 2)).toBe(13);
    expect(lp([3, -4, 12], Infinity)).toBe(12);
    for (const v of [[1, 2], [-3, 0.5, 2], [0.1, -0.2, 0.3, 4]]) {
      expect(lp(v, Infinity)).toBeLessThanOrEqual(lp(v, 2) + 1e-12);
      expect(lp(v, 2)).toBeLessThanOrEqual(lp(v, 1) + 1e-12);
    }
  });
  it('points of the unit circle of ℓp have norm 1', () => {
    for (const p of [1, 1.5, 2, 3, Infinity]) for (let t = 0; t < 6.28; t += 0.37) expect(lp(lpCircle(p, t), p)).toBeCloseTo(1, 9);
  });
  it('rank counts independent vectors', () => {
    expect(rank([[1, 2], [2, 4]])).toBe(1);
    expect(rank([[2, 1], [1, 2]])).toBe(2);
    expect(rank([[0, 0], [0, 0]])).toBe(0);
    expect(rank([[1, 2, 3], [4, 5, 6], [7, 8, 9]])).toBe(2);
  });
  it('the smallest ball touching x + 2y = 2: the ℓ₁ corner (0; 1), the ℓ₂ point (0.4; 0.8), the ℓ∞ corner (2/3; 2/3)', () => {
    expect(touch(1, LINE.a, LINE.b, LINE.c).at).toEqual([0, 1]);
    const t2 = touch(2, LINE.a, LINE.b, LINE.c);
    expect(t2.at[0]).toBeCloseTo(0.4, 12);
    expect(t2.at[1]).toBeCloseTo(0.8, 12);
    const ti = touch(Infinity, LINE.a, LINE.b, LINE.c);
    expect(ti.at[0]).toBeCloseTo(2 / 3, 12);
    expect(ti.at[1]).toBeCloseTo(2 / 3, 12);
    // Each touch point lies on the line, and no point of the line has a smaller norm.
    for (const p of [1, 1.5, 2, 3, Infinity]) {
      const { at, r } = touch(p, LINE.a, LINE.b, LINE.c);
      expect(at[0] + 2 * at[1]).toBeCloseTo(2, 9);
      for (let x = -3; x <= 3; x += 0.01) expect(lp([x, (2 - x) / 2], p)).toBeGreaterThanOrEqual(r - 1e-9);
    }
  });
  it('the sprayed coefficients are reproducible and stay within the range', () => {
    expect(sprayCoefs(5)).toEqual(sprayCoefs(5));
    for (const [a, b] of sprayCoefs(200)) for (const x of [a, b]) expect(Math.abs(x)).toBeLessThanOrEqual(3);
  });
});

describe('arrow', () => {
  it('the sum prediction resolves to (3; 4) for the defaults', () => {
    const p = { ...defaults(arrowModel), sum: true };
    expect(ask(arrowModel, 'sum-tip').resolve(arrowRun(p) as never, p as never)).toBe('s33');
  });
  it('the broken scaling leaves the line of u', () => {
    const p = { ...defaults(arrowModel), k: 2 };
    const ok = arrowRun(p)[0].state, bad = arrowRun(p, new Set(['first-only']))[0].state;
    expect(arrowModel.values(arrowRun(p)[0], p)).toMatchObject({ k: 2 });
    expect(JSON.stringify(ok)).not.toBe(JSON.stringify(bad));
  });
});

describe('paint', () => {
  it('independent defaults reach (4; 5) with a = 1, b = 2 and fill the plane', () => {
    const p = { ...defaults(paintModel), a: 1, b: 2 };
    const f = paintRun(p)[0];
    expect(paintModel.values(f, p)).toMatchObject({ wx: 4, wy: 5, rank: 2 });
    expect(ask(paintModel, 'what-fills').resolve(paintRun({ ...p, spray: 1 }) as never, p as never)).toBe('plane');
  });
  it('vectors on one line spray only that line, and the zero second paint does the same', () => {
    const p = { ...defaults(paintModel), ux: 1, uy: 2, vx: 2, vy: 4, spray: 1 };
    const s = paintRun(p)[0].state;
    expect(s.rank).toBe(1);
    expect(s.cloud).toHaveLength(SPRAY);
    for (const [x, y] of s.cloud) expect(y).toBeCloseTo(2 * x, 9);
    const z = paintRun({ ...defaults(paintModel), spray: 1 }, new Set(['zero-v']))[0].state;
    expect(z.rank).toBe(1);
    expect(ask(paintModel, 'what-fills').resolve(paintRun(p) as never, p as never)).toBe('line');
  });
  it('in 3D the third vector out of the plane makes the three independent', () => {
    const base = defaults(paint3Model);
    expect(paint3Run({ ...base, third: 'in' })[0].state.rank).toBe(2);
    expect(paint3Run({ ...base, third: 'line' })[0].state.rank).toBe(2);
    const out = { ...base, third: 'out' };
    expect(paint3Run(out)[0].state.rank).toBe(3);
    expect(ask(paint3Model, 'out-independent').resolve(paint3Run(out) as never, out as never)).toBe('yes');
  });
});

describe('shadow', () => {
  it('both formulas of the dot product agree, and the shadow is u·v/|v|', () => {
    for (const angle of [0, 45, 60, 90, 120, 180]) {
      const p = { ...defaults(shadowModel), angle, vx: 3, vy: 4 };
      const s = shadowRun(p)[0].state;
      expect(s.dot).toBeCloseTo(s.ulen * 5 * Math.cos((angle * Math.PI) / 180), 6);
      expect(s.shadow).toBeCloseTo(s.dot / 5, 9);
    }
  });
  it('an obtuse angle gives a negative dot product, and the prediction resolves to «neg»', () => {
    const p = { ...defaults(shadowModel), angle: 105 };
    expect(ask(shadowModel, 'obtuse').resolve(shadowRun(p) as never, p as never)).toBe('neg');
    expect(shadowModel.values(shadowRun({ ...p, angle: 90 })[0], p)).toMatchObject({ dot: 0 });
  });
  it('the broken shadow misses the foot unless |v| = 1', () => {
    const p = { ...defaults(shadowModel), vx: 2, vy: 0 };
    const s = shadowRun(p, new Set(['no-divide']))[0].state;
    expect(s.drawn[0]).not.toBeCloseTo(s.foot[0], 6);
    const q = { ...p, vx: 1 };
    const t = shadowRun(q, new Set(['no-divide']))[0].state;
    expect(t.drawn[0]).toBeCloseTo(t.foot[0], 9);
  });
});

describe('unit balls', () => {
  it('the ℓ₁ prediction resolves to the corner, and the point values match the norms', () => {
    const p = { ...defaults(unitBallsModel), p: '1', line: true };
    expect(ask(unitBallsModel, 'l1-corner').resolve(ballsRun(p) as never, p as never)).toBe('corner');
    const q = { ...defaults(unitBallsModel), px: 0.75, py: 0.5 };
    expect(unitBallsModel.values(ballsRun(q)[0], q)).toMatchObject({ n1: 1.25, ninf: 0.75 });
  });
  it('p = 1/2 breaks the triangle inequality', () => {
    const s = ballsRun({ ...defaults(unitBallsModel), px: 1, py: 1 }, new Set(['p-half']))[0].state;
    expect(s.p).toBe(0.5);
    expect(s.np).toBeCloseTo(4, 12);
  });
});

describe('signals', () => {
  it('combinations act point by point and the samples follow a·f + b·g', () => {
    const F = FAMILIES.any;
    const s = signalsRun({ family: 'any', a: 2, b: -1, samples: true })[0].state;
    SAMPLES.forEach((x, i) => expect(s.samples[i]).toBeCloseTo(2 * F.f(x) - F.g(x), 9));
  });
  it('f(0) = 0 is closed under combinations, f(0) = 1 is not, and the prediction resolves to 2', () => {
    for (const [a, b] of [[1, 1], [2, -0.5], [-1.5, 2]]) expect(combine('zero', a, b)(0)).toBeCloseTo(0, 12);
    const p = { family: 'one', a: 1, b: 1, samples: false };
    expect(ask(signalsModel, 'one-plus-one').resolve(signalsRun(p) as never, p as never)).toBe('two');
    expect(FAMILIES.one.f(0)).toBe(1);
    expect(FAMILIES.one.g(0)).toBe(1);
  });
  it('the broken addition makes 0·f + 0·g the constant 1', () => {
    const s = signalsRun({ family: 'any', a: 0, b: 0, samples: true }, new Set(['plus-one']))[0].state;
    for (const y of s.samples) expect(y).toBe(1);
  });
});

describe('questions come after the learner has acted (rule of 31.12.2026)', () => {
  const tr = (m: { asks?: { id: string }[] }, id: string) => ask(m, id).trigger as unknown as (c: unknown, p: unknown) => boolean;
  it('no model asks on the first touch from its opening state', () => {
    expect(tr(arrowModel, 'sum-tip')({ kind: 'param', id: 'sum', value: true }, defaults(arrowModel))).toBe(false);
    expect(tr(arrowModel, 'sum-tip')({ kind: 'param', id: 'vx', value: 2 }, { ...defaults(arrowModel), sum: true })).toBe(true);
    expect(tr(paintModel, 'what-fills')({ kind: 'action', id: 'spray' }, defaults(paintModel))).toBe(false);
    expect(tr(paintModel, 'what-fills')({ kind: 'action', id: 'spray' }, { ...defaults(paintModel), spray: 0 })).toBe(true);
    expect(tr(paint3Model, 'out-independent')({ kind: 'param', id: 'third', value: 'out' }, defaults(paint3Model))).toBe(false);
    expect(tr(paint3Model, 'out-independent')({ kind: 'param', id: 'third', value: 'in' }, { ...defaults(paint3Model), third: 'out' })).toBe(true);
    expect(tr(shadowModel, 'obtuse')({ kind: 'param', id: 'angle', value: 105 }, { ...defaults(shadowModel), angle: 60 })).toBe(false);
    expect(tr(unitBallsModel, 'l1-corner')({ kind: 'param', id: 'line', value: true }, { ...defaults(unitBallsModel), p: '1' })).toBe(false);
    expect(tr(unitBallsModel, 'l1-corner')({ kind: 'param', id: 'p', value: '1' }, { ...defaults(unitBallsModel), line: true })).toBe(true);
    expect(tr(signalsModel, 'one-plus-one')({ kind: 'param', id: 'family', value: 'one' }, defaults(signalsModel))).toBe(false);
    expect(tr(signalsModel, 'one-plus-one')({ kind: 'param', id: 'family', value: 'one' }, { ...defaults(signalsModel), family: 'zero' })).toBe(true);
  });
  it('the opened paint already shows sprayed mixes, and the 3D one resolves w back in the plane to dependent', () => {
    expect(defaults(paintModel).spray).toBe(1);
    const p = { ...defaults(paint3Model), third: 'in' };
    expect(ask(paint3Model, 'out-independent').resolve(paint3Run(p) as never, p as never)).toBe('no');
  });
});
