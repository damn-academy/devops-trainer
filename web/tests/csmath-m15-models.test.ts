// The pure logic of the living models of module 15 (blocks/csmath/m15/
// logic.ts) and the runs of the models: what each model shows has to be
// mathematically true, because the lesson text and the predictions rest on
// it. The exact least-squares solver of the problem generators is checked
// here too.

import { describe, expect, it } from 'vitest';
import { dot, energyPerp, energyVert, fitLine, fitPerp, gramSchmidt, len, projLine, projPlane, qr, sub, type V3 } from '../src/blocks/csmath/m15/logic';
import { shadowModel, shadowRun } from '../src/blocks/csmath/m15/shadow';
import { DATA, springsModel, springsRun, TS } from '../src/blocks/csmath/m15/springs';
import { gsModel, gsRun, SETS } from '../src/blocks/csmath/m15/gram-schmidt';
import { lstsq, solveQ } from '../src/blocks/csmath/m15/problems/least-squares';

const defaults = (m: { knobs: { id: string; default: unknown }[] }) => Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
type AskT = { resolve: (f: never, p: never) => string; trigger: (c: unknown, p: unknown) => boolean };
const ask = (m: { asks?: { id: string }[] }, id: string) => m.asks!.find((a) => a.id === id)! as unknown as AskT;
const values = (m: { values?: unknown }, f: unknown, p: Record<string, unknown> = {}) => (m.values as (f: unknown, p: unknown) => Record<string, unknown>)(f, p);

describe('logic', () => {
  it('projects onto a line and a plane with a perpendicular error', () => {
    expect(projLine([2, 3], [1, 1])).toEqual([2.5, 2.5]);
    const a1: V3 = [1, 1, 0], a2: V3 = [1, 0, 1], b: V3 = [1, 2, 3];
    const p = projPlane(b, a1, a2);
    const e = sub(b, p);
    expect(dot(e, a1)).toBeCloseTo(0, 12);
    expect(dot(e, a2)).toBeCloseTo(0, 12);
  });
  it('fits the line of the service by the normal equations: y = 2.4 + 78/105 t', () => {
    const f = fitLine(TS, DATA.service);
    expect(f.c).toBeCloseTo(2.4, 12);
    expect(f.d).toBeCloseTo(78 / 105, 12);
    // The least energy is a minimum: nudging the line raises it.
    const e0 = energyVert(TS, DATA.service, f.c, f.d);
    for (const [dc, dd] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) expect(energyVert(TS, DATA.service, f.c + dc, f.d + dd)).toBeGreaterThan(e0);
  });
  it('the perpendicular fit minimises the perpendicular energy and is a different line', () => {
    const f = fitPerp(TS, DATA.service), l = fitLine(TS, DATA.service);
    const e0 = energyPerp(TS, DATA.service, f.c, f.d);
    expect(energyPerp(TS, DATA.service, l.c, l.d)).toBeGreaterThan(e0);
    for (const dd of [0.01, -0.01]) {
      // Keep the line through the centre and turn it a little.
      const mt = 3.5, my = DATA.service.reduce((s, x) => s + x, 0) / 6, d = f.d + dd;
      expect(energyPerp(TS, DATA.service, my - d * mt, d)).toBeGreaterThan(e0);
    }
    expect(Math.abs(f.d - l.d)).toBeGreaterThan(0.01);
  });
  it('Gram–Schmidt gives orthonormal vectors; the raw break does not', () => {
    for (const set of Object.values(SETS)) {
      const steps = gramSchmidt(set.a);
      const qs = steps[steps.length - 1].qs;
      expect(qs).toHaveLength(3);
      qs.forEach((q, i) => qs.forEach((p, j) => expect(dot(q, p)).toBeCloseTo(i === j ? 1 : 0, 9)));
    }
    const raw = gramSchmidt(SETS.easy.a, true);
    const sub2 = raw.find((s) => s.kind === 'subtract')!;
    expect(Math.abs(dot(sub2.w!, sub2.qs[0]))).toBeGreaterThan(0.1);
  });
  it('QR: R is upper triangular and QR = A', () => {
    const cols = [[3, 4], [1, 2]];
    const { q, r } = qr(cols);
    expect(r[1][0]).toBe(0);
    expect(r[0][0]).toBeCloseTo(5, 12);
    expect(r[0][1]).toBeCloseTo(11 / 5, 12);
    expect(r[1][1]).toBeCloseTo(2 / 5, 12);
    expect(q[1].map((x) => Math.round(x * 1e9) / 1e9)).toEqual([-0.8, 0.6]);
  });
  it('solves least squares exactly with fractions', () => {
    expect(solveQ([[2, 1], [1, 3]], [3, 5])).toEqual([[4, 5], [7, 5]]);
    expect(lstsq([[1, 0], [1, 1], [1, 2]], [1, 1, 3])).toEqual([[2, 3], [1, 1]]);
  });
});

describe('model runs', () => {
  it('shadow: the error is perpendicular to the plane at every tilt, and raising b over a floor keeps the shadow', () => {
    for (const tilt of [0, 15, 30, 45, 60]) {
      const s = shadowRun({ ...defaults(shadowModel), tilt })[0].state;
      expect(Math.abs(dot(s.e, s.a1))).toBeLessThan(1e-9);
      expect(Math.abs(dot(s.e, s.a2))).toBeLessThan(1e-9);
    }
    const p = { ...defaults(shadowModel), bz: 2.5 };
    const f = shadowRun(p);
    expect(ask(shadowModel, 'lift').resolve(f as never, p as never)).toBe('stay');
    expect(ask(shadowModel, 'lift').trigger({ kind: 'param', id: 'bz', value: 2 }, { ...p, tilt: 0 })).toBe(true);
    expect(ask(shadowModel, 'lift').trigger({ kind: 'param', id: 'bz', value: 2 }, defaults(shadowModel))).toBe(false);
  });
  it('shadow: the vertical break makes the error longer on a tilted plane', () => {
    const p = { ...defaults(shadowModel), tilt: 45 };
    const f = shadowRun(p, new Set(['vertical']))[0];
    const v = values(shadowModel, f);
    expect(v.worse as number).toBeGreaterThan(0.01);
    expect(v.perp).toBe(false);
    expect(values(shadowModel, shadowRun({ ...defaults(shadowModel), tilt: 0 }, new Set(['vertical']))[0]).worse as number).toBeCloseTo(0, 9);
  });
  it('springs: release puts the line at the least energy with Σr = Σt·r = 0', () => {
    const p0 = defaults(springsModel);
    const rel = springsModel.actions!.find((a) => a.id === 'release')!;
    const p = rel.apply(p0 as never) as Record<string, unknown>;
    const s = springsRun(p)[0].state;
    expect(s.energy).toBeCloseTo(s.emin, 9);
    expect(s.sr).toBeCloseTo(0, 9);
    expect(s.str).toBeCloseTo(0, 9);
    expect(ask(springsModel, 'where').resolve(springsRun(p) as never, p as never)).toBe('least');
    expect(ask(springsModel, 'perp-same').resolve(springsRun({ ...p, perp: true }) as never, p as never)).toBe('differs');
    expect(ask(springsModel, 'perp-same').trigger({ kind: 'param', id: 'perp', value: true }, p)).toBe(true);
    expect(ask(springsModel, 'perp-same').trigger({ kind: 'param', id: 'perp', value: true }, p0)).toBe(false);
  });
  it('springs: the hand task is reachable on the drag grid and the default line is far from it', () => {
    const v = values(springsModel, springsRun({ ...defaults(springsModel), y1: 3.25, y2: 6.75 })[0]);
    expect(v.energy as number).toBeLessThan(2.5);
    expect(values(springsModel, springsRun(defaults(springsModel))[0]).energy as number).toBeGreaterThan(2.5);
  });
  it('springs: the spoilt measurement pulls the line', () => {
    const a = fitLine(TS, DATA.service), b = fitLine(TS, DATA.outlier);
    expect(Math.abs(a.d - b.d)).toBeGreaterThan(0.3);
  });
  it('gram-schmidt: six frames, the second-vector rest is perpendicular, the table ends green', () => {
    const fr = gsRun(defaults(gsModel));
    expect(fr.map((f) => f.id)).toEqual(['start', 'q1', 'sub2', 'q2', 'sub3', 'q3']);
    expect(ask(gsModel, 'right-angle').resolve(fr as never, {} as never)).toBe('right');
    expect(ask(gsModel, 'raw-angle').resolve(gsRun(defaults(gsModel), new Set(['raw'])) as never, {} as never)).toBe('no');
    const last = values(gsModel, fr[fr.length - 1]);
    expect(last.built).toBe(3);
    expect(last.ortho).toBe(true);
    for (const f of fr) expect(f.caption.ru.length).toBeGreaterThan(40);
    const lens = fr[fr.length - 1].state.qs.map((q) => len(q));
    lens.forEach((l) => expect(l).toBeCloseTo(1, 12));
  });
});
