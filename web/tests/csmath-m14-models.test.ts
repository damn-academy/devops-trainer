// The pure logic of the living models of module 14 (blocks/csmath/m14/
// logic.ts) and the runs of the models: what each model shows has to be
// mathematically true, because the lesson text and the predictions rest on
// it.

import { describe, expect, it } from 'vitest';
import { applyOp, decodeOps, det, echelon, encodeOps, inv, kind, mul, nextOp, nullBasis, rank, solve, type Op, type Row } from '../src/blocks/csmath/m14/logic';
import { gridModel, gridRun, SECOND } from '../src/blocks/csmath/m14/grid';
import { areaModel, areaRun } from '../src/blocks/csmath/m14/area';
import { elimRun, eliminationModel, SYSTEMS } from '../src/blocks/csmath/m14/elimination';
import { bigPictureModel, bigRun, LEFT, MATRICES } from '../src/blocks/csmath/m14/big-picture';

const defaults = (m: { knobs: { id: string; default: unknown }[] }) => Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
type AskT = { resolve: (f: never, p: never) => string; trigger: (c: unknown, p: unknown) => boolean };
const ask = (m: { asks?: { id: string }[] }, id: string) => m.asks!.find((a) => a.id === id)! as unknown as AskT;
const values = (m: { values?: unknown }, f: unknown, p: Record<string, unknown> = {}) => (m.values as (f: unknown, p: unknown) => Record<string, unknown>)(f, p);

/** Runs nextOp until it stops. */
function eliminate(rows: Row[]): { rows: Row[]; ops: Op[] } {
  const ops: Op[] = [];
  let r = rows;
  for (let i = 0; i < 12; i++) {
    const op = nextOp(r);
    if (!op) break;
    ops.push(op);
    r = applyOp(r, op);
  }
  return { rows: r, ops };
}

describe('logic', () => {
  it('multiplies, inverts and takes determinants of 2 × 2 matrices', () => {
    const r = [0, -1, 1, 0] as [number, number, number, number], s = [2, 0, 0, 1] as [number, number, number, number];
    expect(mul(s, r)).toEqual([0, -2, 1, 0]);
    expect(mul(r, s)).toEqual([0, -1, 2, 0]);
    expect(det([3, 2, 4, 1])).toBe(-5);
    expect(inv([2, 1, 5, 3])).toEqual([3, -1, -5, 2]);
    expect(inv([1, 2, 2, 4])).toBeNull();
    expect(det(mul([1, 2, 3, 4], [0, 1, -1, 5]))).toBeCloseTo(det([1, 2, 3, 4]) * det([0, 1, -1, 5]), 12);
  });
  it('ranks, kinds and solutions of systems', () => {
    expect(rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]])).toBe(2);
    expect(kind(SYSTEMS.one.rows)).toBe('one');
    expect(kind(SYSTEMS.parallel.rows)).toBe('none');
    expect(kind(SYSTEMS.prism.rows)).toBe('none');
    expect(kind(SYSTEMS.many.rows)).toBe('many');
    expect(solve(SYSTEMS.one.rows)).toEqual([1, 2, 3].map((x) => expect.closeTo(x, 9)));
    expect(solve([[1, 1, 1, 6], [1, 1, -1, 0], [2, 1, 1, 7]])!.map((x) => Math.round(x * 1e9) / 1e9)).toEqual([1, 2, 3]);
  });
  it('encodes and decodes operations', () => {
    const ops: Op[] = [{ t: 'sub', i: 1, j: 0, k: 2 }, { t: 'swap', i: 0, j: 2 }, { t: 'sub', i: 2, j: 1, k: -0.5 }];
    expect(decodeOps(encodeOps(ops))).toEqual(ops);
  });
  it('the null basis has n − r vectors, each sent to zero', () => {
    const a: Row[] = [[1, 2, 3], [2, 4, 6]];
    const b = nullBasis(a);
    expect(b.length).toBe(2);
    for (const v of b) for (const r of a) expect(r.reduce((s, x, i) => s + x * v[i], 0)).toBeCloseTo(0, 12);
  });
});

describe('elimination', () => {
  it('nextOp reaches echelon form for one solution and keeps the solution', () => {
    const { rows } = eliminate(SYSTEMS.one.rows);
    expect(echelon(rows)).toBe(true);
    expect(solve(rows)!.map((x) => Math.round(x * 1e9) / 1e9)).toEqual([1, 2, 3]);
  });
  it('parallel planes and the prism end in 0 = c, the line of solutions in 0 = 0', () => {
    for (const key of ['parallel', 'prism']) {
      const { rows } = eliminate(SYSTEMS[key].rows);
      expect(rows.some((r) => r.slice(0, -1).every((x) => Math.abs(x) < 1e-9) && Math.abs(r[3]) > 1e-9), key).toBe(true);
    }
    const { rows } = eliminate(SYSTEMS.many.rows);
    expect(rows.some((r) => r.every((x) => Math.abs(x) < 1e-9))).toBe(true);
  });
  it('the hand-traced steps of the lesson: r2 − 2·r1 in the parallel system gives 0 = 5', () => {
    const r = applyOp(SYSTEMS.parallel.rows, { t: 'sub', i: 1, j: 0, k: 2 });
    expect(r[1]).toEqual([0, 0, 0, 5]);
  });
  it('the run has a frame per operation and the values match', () => {
    const p = { ...defaults(eliminationModel), preset: 'parallel', ops: `parallel|${encodeOps([{ t: 'sub', i: 1, j: 0, k: 2 }])}` };
    const frames = elimRun(p);
    expect(frames.length).toBe(2);
    const v = values(eliminationModel, frames[frames.length - 1]);
    expect(v.contradiction).toBe(true);
    expect(v.isone).toBe(false);
  });
  it('operations stored for another preset are dropped', () => {
    const p = { ...defaults(eliminationModel), preset: 'many', ops: `parallel|${encodeOps([{ t: 'sub', i: 1, j: 0, k: 2 }])}` };
    expect(elimRun(p).length).toBe(1);
  });
  it('the prediction “the point stays” resolves to same after a subtraction', () => {
    const p = { ...defaults(eliminationModel), preset: 'one', ops: `one|${encodeOps([{ t: 'sub', i: 1, j: 0, k: 2 }])}` };
    expect(ask(eliminationModel, 'point-stays').resolve(elimRun(p) as never, p as never)).toBe('same');
  });
  it('the broken model changes the solution', () => {
    const p = { ...defaults(eliminationModel), preset: 'one', ops: `one|${encodeOps([{ t: 'sub', i: 1, j: 0, k: 2 }])}` };
    expect(ask(eliminationModel, 'point-stays').resolve(elimRun(p, new Set(['no-rhs'])) as never, p as never)).toBe('moves');
  });
});

describe('grid', () => {
  it('Ax is the combination of the columns with the coordinates of x', () => {
    const p = { ...defaults(gridModel), ax: 2, ay: 1, bx: -1, by: 3 };
    const f = gridRun(p);
    expect(f[0].state.ax).toEqual([0, 7]);
    expect(ask(gridModel, 'x-follows').resolve(f as never, p as never)).toBe('combo');
  });
  it('the order prediction: a turn and a stretch do not commute, two turns do', () => {
    const p = { ...defaults(gridModel), mode: 'compare', second: 'rot', ax: 2, ay: 0, bx: 0, by: 1 };
    expect(ask(gridModel, 'order').resolve(gridRun(p) as never, p as never)).toBe('differ');
    const q = { ...p, ax: 0, ay: 1, bx: -1, by: 0 };
    expect(ask(gridModel, 'order').resolve(gridRun(q) as never, q as never)).toBe('same');
    expect(values(gridModel, gridRun(q)[0]).commute).toBe(true);
  });
  it('in the mode ab the total is A·B', () => {
    const p = { ...defaults(gridModel), mode: 'ab', second: 'rot', ax: 2, ay: 0, bx: 0, by: 1 };
    expect(gridRun(p)[0].state.ab).toEqual(mul([2, 0, 0, 1], SECOND.rot.m));
  });
  it('the rot90 task is met by the turn matrix', () => {
    const v = values(gridModel, gridRun({ ...defaults(gridModel), ax: 0, ay: 1, bx: -1, by: 0 })[0]);
    expect([v.a, v.b, v.c, v.d]).toEqual([0, -1, 1, 0]);
  });
});

describe('area', () => {
  it('the area is ad − bc, the lamp goes off at zero, the broken model shows a·d', () => {
    const v = values(areaModel, areaRun({ ...defaults(areaModel), ax: 2, ay: 1, bx: 1, by: 3.5 })[0]);
    expect(v.det).toBe(6);
    expect(v.invertible).toBe(true);
    const z = values(areaModel, areaRun({ ...defaults(areaModel), ax: 1, ay: 1, bx: 2, by: 2 })[0]);
    expect(z.det).toBe(0);
    expect(z.invertible).toBe(false);
    expect(areaRun({ ...defaults(areaModel), ax: 2, ay: 1, bx: 1, by: 3 }, new Set(['no-bc']))[0].state.shown).toBe(6);
  });
  it('a shear keeps the area (the first prediction)', () => {
    const p = { ...defaults(areaModel), bx: 2.5, by: 1 };
    expect(values(areaModel, areaRun(p)[0]).det).toBe(2);
    expect(ask(areaModel, 'shear-area').resolve(areaRun(p) as never, p as never)).toBe('height');
  });
});

describe('big picture', () => {
  it('x = x_r + x_n, A·x_n = 0, A·x_r = Ax and the two parts are perpendicular', () => {
    for (const key of Object.keys(MATRICES))
      for (let xx = -7; xx <= -3; xx++)
        for (let xy = -2; xy <= 2; xy++) {
          const s = bigRun({ matrix: key, xx, xy })[0].state;
          expect(s.xr[0] + s.xn[0]).toBeCloseTo(s.x[0], 12);
          expect(s.xr[1] + s.xn[1]).toBeCloseTo(s.x[1], 12);
          expect(Math.hypot(...s.axn)).toBeLessThan(1e-9);
          expect(s.axr[0]).toBeCloseTo(s.ax[0], 9);
          expect(s.axr[1]).toBeCloseTo(s.ax[1], 9);
          expect(s.xr[0] * s.xn[0] + s.xr[1] * s.xn[1]).toBeCloseTo(0, 9);
        }
  });
  it('for rank 1 every output lies on the column line (the first prediction)', () => {
    const p = { ...defaults(bigPictureModel), matrix: 'diag', xx: LEFT[0] + 1, xy: 2 };
    const s = bigRun(p)[0].state;
    expect(s.col[0] * s.ax[1] - s.col[1] * s.ax[0]).toBeCloseTo(0, 12);
    expect(ask(bigPictureModel, 'where-ax').resolve(bigRun(p) as never, p as never)).toBe('line');
  });
  it('the broken split leaves a nonzero image of the second part', () => {
    const s = bigRun({ matrix: 'diag', xx: -3, xy: 1 }, new Set(['oblique']))[0].state;
    expect(Math.hypot(...s.axn)).toBeGreaterThan(1e-6);
  });
});

describe('questions come after the learner has acted (rule of 31.12.2026)', () => {
  const tr = (m: { asks?: { id: string }[] }, id: string) => ask(m, id).trigger as unknown as (c: unknown, p: unknown) => boolean;
  it('no model asks on the first touch from its opening state', () => {
    expect(tr(gridModel, 'x-follows')({ kind: 'param', id: 'ax', value: 2 }, defaults(gridModel))).toBe(false);
    expect(tr(gridModel, 'x-follows')({ kind: 'param', id: 'by', value: 2 }, { ...defaults(gridModel), ax: 2 })).toBe(true);
    expect(tr(gridModel, 'order')({ kind: 'param', id: 'mode', value: 'compare' }, defaults(gridModel))).toBe(false);
    expect(tr(areaModel, 'shear-area')({ kind: 'param', id: 'bx', value: 1 }, { ...defaults(areaModel), ax: 2, ay: 0 })).toBe(false);
    expect(tr(bigPictureModel, 'where-ax')({ kind: 'param', id: 'xx', value: -4 }, defaults(bigPictureModel))).toBe(false);
    expect(tr(eliminationModel, 'point-stays')({ kind: 'action', id: 'sub' }, defaults(eliminationModel))).toBe(false);
  });
});
