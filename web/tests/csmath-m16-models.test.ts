// The pure logic of the living models of module 16 (blocks/csmath/m16/
// logic.ts) and the runs of the models: what each model shows has to be
// mathematically true, because the lesson text and the predictions rest on
// it. The questions of the models come after the learner has acted (rule of
// 31.12.2026): each trigger is checked on the opening state and after a first
// change of the same kind.

import { describe, expect, it } from 'vitest';
import { cond2, eig2, frob2, lowRank, meet, picture, svd2, svdJacobi } from '../src/blocks/csmath/m16/logic';
import { eigenModel, eigenRun, SYM_DEFAULT } from '../src/blocks/csmath/m16/eigen-grid';
import { bowlModel, bowlRun } from '../src/blocks/csmath/m16/bowl';
import { ellipseModel, ellipseRun, factors, P0 } from '../src/blocks/csmath/m16/ellipse';
import { compressModel, compressRun, data, ranksTo, stored } from '../src/blocks/csmath/m16/compress';
import { nearModel, nearRun, spreadOf } from '../src/blocks/csmath/m16/near-parallel';
import type { M2 } from '../src/blocks/csmath/m14/logic';

const defaults = (m: { knobs: { id: string; default: unknown }[] }) => Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
type AskT = { resolve: (f: never, p: never) => string; trigger: (c: unknown, p: unknown, b?: Set<string>) => boolean };
const ask = (m: { asks?: { id: string }[] }, id: string) => m.asks!.find((a) => a.id === id)! as unknown as AskT;
const values = (m: { values?: unknown }, f: unknown, p: Record<string, unknown> = {}) => (m.values as (f: unknown, p: unknown) => Record<string, unknown>)(f, p);
const mul = (a: M2, b: M2): M2 => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];

describe('logic', () => {
  it('finds real eigenvalues and eigen directions of 2 × 2 matrices', () => {
    const e = eig2([3, 1, 0, 2]);
    expect(e.l).toEqual([3, 2]);
    for (const [i, v] of e.v.entries()) {
      const w = [3 * v[0] + v[1], 2 * v[1]];
      expect(w[0]).toBeCloseTo(e.l[i] * v[0], 12);
      expect(w[1]).toBeCloseTo(e.l[i] * v[1], 12);
    }
    expect(eig2([0, -1, 1, 0]).real).toBe(false);
    expect(eig2([1, 1, 0, 1]).v).toHaveLength(1);
    expect(eig2([2, 0, 0, 2]).all).toBe(true);
  });
  it('decomposes a matrix as U Σ Vᵀ with turns and the singular values of AᵀA', () => {
    for (const m of [[2, 1, 0, 1], [3, 0, 4, 5], [1, 0, 0, -1], [2, 1, 2, 1], [0, -1, 1, 0]] as M2[]) {
      const d = svd2(m);
      const f = factors(d);
      const back = mul(f.u, mul(f.s, f.vt));
      back.forEach((x, i) => expect(x).toBeCloseTo(m[i], 9));
      expect(Math.abs(d.s[0] * d.s[1] - Math.abs(m[0] * m[3] - m[1] * m[2]))).toBeLessThan(1e-9);
    }
    const d = svd2([3, 0, 4, 5]);
    expect(d.s[0]).toBeCloseTo(Math.sqrt(45), 12);
    expect(d.s[1]).toBeCloseTo(Math.sqrt(5), 12);
  });
  it('the Jacobi SVD rebuilds the picture, and the error of rank k is the sum of the dropped σ²', () => {
    const img = picture(64);
    const d = svdJacobi(img);
    for (let i = 1; i < d.s.length; i++) expect(d.s[i]).toBeLessThanOrEqual(d.s[i - 1] + 1e-12);
    expect(frob2(img, lowRank(d, 64))).toBeLessThan(1e-12);
    for (const k of [1, 4, 8, 20]) {
      const dropped = d.s.slice(k).reduce((a, x) => a + x * x, 0);
      expect(frob2(img, lowRank(d, k))).toBeCloseTo(dropped, 8);
    }
  });
  it('meets two lines and gives the condition number', () => {
    expect(meet([1, 0, 1], [0, 1, 1])).toEqual([1, 1]);
    expect(meet([1, 1, 1], [2, 2, 3])).toBeNull();
    expect(cond2([3, -8, 4, 6])).toBeCloseTo(2, 12);
    expect(cond2([1, 1, 1, 1.01])).toBeCloseTo(402.0075, 3);
    expect(cond2([1e-20, 1, 1, 1])).toBeCloseTo((3 + Math.sqrt(5)) / 2, 9);
  });
});

describe('model runs', () => {
  it('eigen-grid: four frames from v to Av; the brown arrows stay on their lines; the turn has none', () => {
    const p = defaults(eigenModel);
    const fr = eigenRun(p);
    expect(fr.map((f) => f.id)).toEqual(['before', 't1', 't2', 'after']);
    expect(values(eigenModel, fr[3]).dirs).toBe(2);
    expect(ask(eigenModel, 'which').resolve(fr as never, p as never)).toBe('line');
    const rot = eigenModel.actions!.find((a) => a.id === 'rot')!.apply(p as never) as Record<string, unknown>;
    expect(ask(eigenModel, 'rotate').resolve(eigenRun(rot) as never, rot as never)).toBe('none');
    for (const f of fr) expect(f.caption.ru.length).toBeGreaterThan(40);
  });
  it('eigen-grid: a symmetric matrix keeps its eigen directions perpendicular', () => {
    for (const [a, b, d] of [[2, 1, 2], [3, -1.5, 0.5], [-2, 2.5, 1], [1, 0.5, -3]]) {
      const s = eigenRun({ ...defaults(eigenModel), sym: 'sym', a, b, d })[3].state;
      expect(s.angle).toBeCloseTo(90, 9);
    }
    expect(eigenRun({ ...defaults(eigenModel), sym: 'free' })[3].state.angle).toBeCloseTo(45, 9);
  });
  it('eigen-grid: questions come after the learner has acted', () => {
    const p = defaults(eigenModel);
    const c = { kind: 'param', id: 'b', value: 1.5 };
    expect(ask(eigenModel, 'which').trigger(c, p)).toBe(false);
    expect(ask(eigenModel, 'which').trigger(c, { ...p, b: 1.5 })).toBe(true);
    const sp = { ...p, sym: 'sym', ...SYM_DEFAULT };
    expect(ask(eigenModel, 'sym-angle').trigger(c, sp)).toBe(false);
    expect(ask(eigenModel, 'sym-angle').trigger(c, { ...sp, b: 1.5 })).toBe(true);
    expect(eigenModel.firstTouch).toBe('knob-b');
    expect(eigenModel.autoplay).toBe(true);
  });
  it('bowl: the shape follows the signs of the eigenvalues; the diagonal test is fooled by a large b', () => {
    const p = defaults(bowlModel);
    expect(bowlRun(p)[0].state.shape).toBe('bowl');
    expect(bowlRun({ ...p, d: 0 })[0].state.shape).toBe('trough');
    expect(bowlRun({ ...p, d: -0.5 })[0].state.shape).toBe('saddle');
    expect(bowlRun({ ...p, a: -1, d: -1 })[0].state.shape).toBe('cap');
    const fooled = bowlRun({ ...p, a: 1, b: 1.5, d: 1 }, new Set(['diag']))[0].state;
    expect(fooled.diagSays).toBe(true);
    expect(fooled.pd).toBe(false);
    expect(fooled.shape).toBe('saddle');
  });
  it('bowl: the saddle question waits for a first change and comes before the sign flips', () => {
    const p = defaults(bowlModel);
    expect(ask(bowlModel, 'saddle').trigger({ kind: 'param', id: 'd', value: -0.5 }, p)).toBe(false);
    expect(ask(bowlModel, 'saddle').trigger({ kind: 'param', id: 'd', value: -0.5 }, { ...p, d: 0 })).toBe(true);
    expect(ask(bowlModel, 'saddle').trigger({ kind: 'param', id: 'd', value: 0.5 }, { ...p, d: 1.5 })).toBe(false);
    expect(ask(bowlModel, 'saddle').resolve(bowlRun({ ...p, d: -0.5 }) as never, p as never)).toBe('saddle');
    expect(ask(bowlModel, 'axes').trigger({ kind: 'param', id: 'view', value: 'levels' }, p)).toBe(false);
    expect(ask(bowlModel, 'axes').trigger({ kind: 'param', id: 'view', value: 'levels' }, { ...p, b: 0.5 })).toBe(true);
  });
  it('ellipse: the last frame lands on A; skipping Vᵀ keeps the ellipse but moves p', () => {
    const p = defaults(ellipseModel);
    const fr = ellipseRun(p);
    expect(fr.map((f) => f.id)).toEqual(['circle', 'vt', 'sigma', 'u']);
    expect(values(ellipseModel, fr[3]).landed).toBe(true);
    const br = ellipseRun(p, new Set(['skip']));
    expect(values(ellipseModel, br[3]).landed).toBe(false);
    expect(ask(ellipseModel, 'semi').resolve(fr as never, p as never)).toBe('sv');
    expect(ask(ellipseModel, 'semi').trigger({ kind: 'frame', id: 'sigma' }, p)).toBe(false);
    expect(ask(ellipseModel, 'semi').trigger({ kind: 'frame', id: 'sigma' }, { ...p, b: 1.5 })).toBe(true);
    const flatP = { ...p, a: 2, b: 1, c: 2, d: 1 };
    expect(ask(ellipseModel, 'flat').resolve(ellipseRun(flatP) as never, flatP as never)).toBe('segment');
    expect(ask(ellipseModel, 'flat').trigger({ kind: 'param', id: 'c', value: 2 }, { ...p, d: 1, b: 1, a: 2, c: 0.5 })).toBe(true);
    expect(ask(ellipseModel, 'flat').trigger({ kind: 'param', id: 'd', value: 0 }, p)).toBe(false);
    expect(P0[0] ** 2 + P0[1] ** 2).toBeCloseTo(1, 12);
  });
  it('compress: frames add terms up to k; the squared error is the dropped energy; the break keeps the smallest', () => {
    expect(ranksTo(8)).toEqual([1, 2, 4, 8]);
    expect(ranksTo(9)).toEqual([1, 2, 4, 9]);
    expect(ranksTo(1)).toEqual([1]);
    const p = defaults(compressModel);
    const fr = compressRun(p);
    expect(fr.map((f) => f.id)).toEqual(['r1', 'r2', 'r4', 'final']);
    const last = fr[fr.length - 1].state;
    expect(last.err2).toBeCloseTo(last.dropped, 6);
    expect(ask(compressModel, 'error-drop').resolve(fr as never, p as never)).toBe('sq');
    expect(ask(compressModel, 'storage').resolve([] as never, p as never)).toBe('k32');
    expect(stored(32)).toBeGreaterThan(64 * 64);
    expect(stored(31)).toBeLessThanOrEqual(64 * 64);
    const bad = compressRun(p, new Set(['smallest']));
    expect(bad[bad.length - 1].state.energy).toBeLessThan(0.01);
    expect(last.energy).toBeGreaterThan(0.95);
    expect(data().d.s.length).toBe(64);
    expect(ask(compressModel, 'error-drop').trigger({ kind: 'action', id: 'more' }, p)).toBe(false);
    expect(ask(compressModel, 'error-drop').trigger({ kind: 'action', id: 'more' }, { ...p, k: 9 })).toBe(true);
  });
  it('near-parallel: the spread grows as 1 / sin of the angle and in proportion to ε; rounding at 2° makes the lines parallel', () => {
    const r = spreadOf(30, 0.1) / spreadOf(60, 0.1);
    expect(r).toBeGreaterThan(1.4);
    expect(r).toBeLessThan(3);
    const far = spreadOf(2, 0.1) / spreadOf(60, 0.1);
    expect(far).toBeGreaterThan(20);
    expect(far).toBeLessThan(30);
    expect(spreadOf(15, 0.2) / spreadOf(15, 0.1)).toBeCloseTo(2, 9);
    const p = defaults(nearModel);
    const fr = nearRun(p);
    expect(fr.map((f) => f.state.shaken.length)).toEqual([0, 4, 8, 12]);
    const closer = nearModel.actions!.find((a) => a.id === 'closer')!.apply({ ...p, angle: '30' } as never) as Record<string, unknown>;
    expect(ask(nearModel, 'spread').resolve(nearRun(closer) as never, closer as never)).toBe('two');
    expect(ask(nearModel, 'spread').trigger({ kind: 'action', id: 'closer' }, p)).toBe(false);
    expect(ask(nearModel, 'spread').trigger({ kind: 'action', id: 'closer' }, { ...p, angle: '30' })).toBe(true);
    expect(values(nearModel, nearRun({ ...p, angle: '2' }, new Set(['round']))[3]).roundedParallel).toBe(true);
    expect(values(nearModel, nearRun(p, new Set(['round']))[3]).roundedParallel).toBe(false);
  });
});
