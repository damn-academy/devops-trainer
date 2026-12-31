// The pure logic of the living models of module 0 (blocks/csmath/m00/
// logic.ts) and the runs of the models: what each model shows has to be
// mathematically true, because the lesson text and the predictions rest on
// it.

import { describe, expect, it } from 'vitest';
import { applyRule, bestFraction, circlePoint, compound, floatValues, fractionsIn, gapAt, nearestFloat, overtakeDay, race, scalePos, slideRead } from '../src/blocks/csmath/m00/logic';
import { zoomRun } from '../src/blocks/csmath/m00/zoom-line';
import { machineRun, machineScene } from '../src/blocks/csmath/m00/machine';
import { doublingRun } from '../src/blocks/csmath/m00/doubling';
import { slideRun, slideRuleScene } from '../src/blocks/csmath/m00/slide-rule';
import { floatRun, floatsModel } from '../src/blocks/csmath/m00/floats';
import { unitCircleModel } from '../src/blocks/csmath/m00/unit-circle';
import { zoomLineModel } from '../src/blocks/csmath/m00/zoom-line';
import { doublingModel } from '../src/blocks/csmath/m00/doubling';

describe('zoom-line: fractions near a number', () => {
  it('hits 3/7 exactly once the denominator reaches 7, and never hits √2', () => {
    expect(bestFraction(3 / 7, 6).err).toBeGreaterThan(0);
    expect(bestFraction(3 / 7, 7)).toMatchObject({ p: 3, q: 7, err: 0 });
    for (let n = 1; n <= 60; n++) expect(bestFraction(Math.SQRT2, n).err).toBeGreaterThan(1e-6);
  });
  it('the error for √2 never grows with N and falls below 0.001 by N = 30', () => {
    let prev = Infinity;
    for (let n = 1; n <= 60; n++) {
      const e = bestFraction(Math.SQRT2, n).err;
      expect(e).toBeLessThanOrEqual(prev + 1e-15);
      prev = e;
    }
    expect(bestFraction(Math.SQRT2, 30).err).toBeLessThan(0.001);
    expect(bestFraction(Math.SQRT2, 29)).toMatchObject({ p: 41, q: 29 });
    expect(bestFraction(Math.SQRT2, 29).err).toBeLessThan(0.0005);
  });
  it('lists fractions in lowest terms inside the window', () => {
    const fs = fractionsIn(0, 1, 4);
    expect(fs.map((f) => `${f.p}/${f.q}`).sort()).toEqual(['0/1', '1/1', '1/2', '1/3', '1/4', '2/3', '3/4'].sort());
  });
  it('the model run reports the task values', () => {
    const f = zoomRun({ target: 'frac', zoom: '1', maxq: 7 })[0];
    expect(zoomLineModel.values(f, {})).toMatchObject({ frac: 1, err: 0 });
    const g = zoomRun({ target: 'sqrt2', zoom: '100', maxq: 30 })[0];
    expect(Number(zoomLineModel.values(g, {}).err)).toBeLessThan(0.001);
  });
});

describe('machine: rules, domain and the trace', () => {
  it('applies the rules and leaves out inputs outside the domain', () => {
    expect(applyRule('line', 3, 2, 1)).toBe(7);
    expect(applyRule('square', -2, 0, 0, 3, -2, 0)).toBe(16);
    expect(applyRule('root', -4)).toBeNull();
    expect(applyRule('root', 9)).toBe(3);
    expect(applyRule('ln1p', -1)).toBeNull();
    expect(applyRule('ln1p', 0.1)).toBeCloseTo(Math.log(1.1), 12);
  });
  it('a dropped ball gives a frame; a ball outside the domain is stuck and leaves no point', () => {
    const p = { rule: 'root', k: 2, b: 1, qa: 1, qb: 0, qc: 0, dropped: '4,-4' };
    const fr = machineRun(p);
    expect(fr).toHaveLength(3);
    expect(fr[1].state.current).toEqual({ x: 4, y: 2 });
    expect(fr[2].state.current).toEqual({ x: -4, y: null });
    expect(fr[2].state.done).toEqual([{ x: 4, y: 2 }]);
  });
  it('the prediction about the point (3; 7) resolves to the right answer', () => {
    const ask = machineScene.asks!.find((a) => a.id === 'line-point')!;
    const p = { rule: 'line', k: 2, b: 1, qa: 1, qb: 0, qc: 0, dropped: '3' };
    expect(ask.resolve(machineRun(p), p)).toBe('p37');
    const neg = machineScene.asks!.find((a) => a.id === 'negative-root')!;
    const q = { rule: 'root', dropped: '-4' };
    expect(neg.resolve(machineRun(q), q)).toBe('stuck');
  });
  it('ln(1 + x) is close to x for small x', () => {
    for (const x of [0.01, -0.01, 0.05]) expect(Math.abs((applyRule('ln1p', x) ?? 0) - x)).toBeLessThan(x * x);
  });
});

describe('doubling and compound interest', () => {
  it('doubling overtakes adding a cell a day on day 2, and the factor 1.08 only on day 52', () => {
    expect(overtakeDay(2)).toBe(2);
    expect(overtakeDay(1.08)).toBe(52);
    expect(race(30, 2)[30]).toEqual({ day: 30, add: 31, mul: 2 ** 30 });
  });
  it('the year-end balance grows with n towards e and never passes it', () => {
    const ends = [1, 2, 4, 12, 52, 365].map((n) => compound(n)[n]);
    expect(ends[0]).toBe(2);
    expect(ends[3]).toBeCloseTo(2.613035, 5);
    expect(ends[5]).toBeCloseTo(2.714567, 5);
    for (let i = 1; i < ends.length; i++) expect(ends[i]).toBeGreaterThan(ends[i - 1]);
    for (const e of ends) expect(e).toBeLessThan(Math.E);
  });
  it('the model values match the run', () => {
    const f = doublingRun({ mode: 'interest', n: '12' })[0];
    expect(Number(doublingModel.values(f, {}).balance)).toBeCloseTo(2.613035, 5);
  });
});

describe('slide rule', () => {
  it('logarithmic scales multiply, even scales add', () => {
    expect(slideRead(2, 3)).toEqual({ value: 6, off: false });
    expect(slideRead(2, 4, true)).toEqual({ value: 5, off: false });
    expect(slideRead(4, 5).off).toBe(true);
    expect(scalePos(10)).toBe(1);
    expect(scalePos(2) + scalePos(3)).toBeCloseTo(scalePos(6), 12);
  });
  it('the prediction 2 × 4 resolves to 8', () => {
    const ask = slideRuleScene.asks![0];
    const p = { a: '2', b: '4' };
    expect(ask.resolve(slideRun(p, new Set()), p)).toBe('8');
  });
});

describe('floats', () => {
  it('every power-of-two piece holds 2^m marks', () => {
    for (const m of [1, 2, 3, 4]) {
      const v = floatValues(m, 3);
      expect(v.filter((x) => x >= 1 && x < 2)).toHaveLength(2 ** m);
      expect(v.filter((x) => x >= 0.25 && x < 0.5)).toHaveLength(2 ** m);
    }
  });
  it('the gap doubles with each power of two', () => {
    const v = floatValues(4, 3);
    expect(gapAt(v, 1.01)).toBeCloseTo(1 / 16, 12);
    expect(gapAt(v, 2.01)).toBeCloseTo(1 / 8, 12);
  });
  it('0.1 never lands on a mark, 0.75 always does', () => {
    for (const m of [1, 2, 3, 4, 5, 6]) {
      const v = floatValues(m, 3);
      expect(nearestFloat(v, 0.1).err).toBeGreaterThan(0);
      expect(nearestFloat(v, 0.75).err).toBe(0);
    }
  });
  it('with two mantissa bits the stored 0.1 + 0.2 differs from the stored 0.3, as the model says', () => {
    const s = floatRun({ mode: 'sum', m: 2, e: 3 })[0].state;
    expect(s.a).toBe(0.09375);
    expect(s.b).toBe(0.1875);
    expect(s.ab).toBe(0.25);
    expect(s.c).toBe(0.3125);
    const ask = floatsModel.asks![0];
    expect(ask.resolve([{ id: 'now', caption: { ru: '', en: '' }, state: s }], {})).toBe('no');
  });
  it('ties round to an even mantissa', () => {
    const v = floatValues(2, 3);
    expect(nearestFloat(v, 0.28125).v).toBe(0.25);
  });
});

describe('unit circle', () => {
  it('the point is (cos, sin) and the arc is the angle in radians', () => {
    expect(circlePoint(0)).toMatchObject({ x: 1, y: 0, rad: 0 });
    expect(circlePoint(90)).toMatchObject({ x: 0, y: 1 });
    expect(circlePoint(120).x).toBeCloseTo(-0.5, 12);
    expect(circlePoint(180).rad).toBeCloseTo(Math.PI, 12);
    const c = circlePoint(240);
    expect(c.x).toBeCloseTo(-0.5, 12);
    expect(c.y).toBeCloseTo(-Math.sqrt(3) / 2, 12);
  });
  it('the cosine prediction at 120° resolves to negative', () => {
    const f = unitCircleModel.run({ deg: 120, units: 'deg', wave: false }, new Set());
    expect(unitCircleModel.asks![0].resolve(f, {})).toBe('neg');
  });
});
