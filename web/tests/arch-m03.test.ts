// Module 3 of arch: the semiconductor engine (engine/semi/lattice.ts and
// junction.ts) compared with the textbook formulas, and the models and tasks of
// the module judged on their facts, the way the lesson page judges them.

import { describe, expect, it } from 'vitest';
import { planeFacts } from '../src/engine/plane/model';
import { depletionApprox, shockley, solveJunction, sweepJunction } from '../src/engine/semi/junction';
import { conductivity, count, intrinsic, latticeRun, latticeStart, meanX, mobility, thermalVoltage, visiblePairs } from '../src/engine/semi/lattice';
import { BRUSH_DEFAULT_PAINT, brushModel, paint, parsePaint } from '../src/blocks/arch/m03/models/brush';
import { bandsModel, crystalModel } from '../src/blocks/arch/m03/models/crystal';
import { junctionModel, solution } from '../src/blocks/arch/m03/models/junction';
import type { PlaneModel } from '../src/engine/plane/model';
import type { Params } from '../src/blocks/deep/explainers/kit';

const SPEC = { Nd: 1e16, Na: 1e16 };
const defaults = (m: PlaneModel<unknown>): Params => Object.fromEntries(m.knobs.map((k) => [k.id, k.default])) as Params;
const facts = (m: PlaneModel<unknown>, p: Params) => (planeFacts(m, p) as unknown as { plane: { values: Record<string, number>; tasks: { id: string; pass: boolean }[] } }).plane;
const passes = (m: PlaneModel<unknown>, p: Params) => Object.fromEntries(facts(m, p).tasks.map((t) => [t.id, t.pass]));

describe('semi lattice: silicon numbers', () => {
  it('ties the intrinsic concentration to 1e10 cm⁻³ at 300 K and grows it steeply with temperature (Ioffe NSM)', () => {
    expect(intrinsic(300)).toBeCloseTo(1e10, -7);
    expect(intrinsic(350) / intrinsic(300)).toBeGreaterThan(20);
    expect(intrinsic(400) / intrinsic(300)).toBeGreaterThan(300);
    expect(intrinsic(200)).toBeLessThan(1e5);
    expect(thermalVoltage(300)).toBeCloseTo(0.02585, 4);
  });
  it('uses the mobilities of pure silicon and lowers them with doping', () => {
    expect(mobility('e', 300, 0)).toBe(1400);
    expect(mobility('h', 300, 0)).toBe(450);
    expect(mobility('e', 300, 1e16)).toBeCloseTo(1164, 0);
    expect(mobility('e', 300, 1e17)).toBeCloseTo(693, 0);
    expect(conductivity(300, 0, 0)).toBeCloseTo(2.96e-6, 8);
    expect(conductivity(300, 1e16, 0)).toBeCloseTo(1.87, 2);
  });
  it('keeps the particle model deterministic per seed and near its pair count', () => {
    const o = { w: 14, h: 8, T: 300, E: 0, seed: 11 };
    expect(JSON.stringify(latticeRun(o, 10))).toBe(JSON.stringify(latticeRun(o, 10)));
    const counts = latticeRun(o, 40).map((s) => count(s, 'e'));
    const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
    expect(Math.abs(mean - visiblePairs(300))).toBeLessThan(2.5);
    expect(visiblePairs(200)).toBe(0);
    expect(visiblePairs(450)).toBeGreaterThan(visiblePairs(350));
  });
  it('drifts electrons against the field and holes with it, holes slower', () => {
    const o = { w: 40, h: 8, T: 500, E: 2000, seed: 5, thermal: true, wrap: false };
    const s0 = latticeStart(o);
    const s = latticeRun(o, 12, 2).at(-1)!;
    const de = meanX(s, 'e') - meanX(s0, 'e'), dh = meanX(s, 'h') - meanX(s0, 'h');
    expect(de).toBeLessThan(0);
    expect(dh).toBeGreaterThan(0);
  });
});

describe('semi junction: drift-diffusion against the textbook', () => {
  const Vs = [-3, -2, -1, -0.5, 0, 0.1, 0.2, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6];
  const sols = sweepJunction(SPEC, Vs);
  it('converges at every bias from −3 to +1 V', () => {
    for (const s of [...sols, solveJunction(SPEC, 0.8), solveJunction(SPEC, 1)]) expect(s.converged, `V=${s.V}`).toBe(true);
  });
  it('gives the built-in voltage Vt·ln(NaNd/ni²) as the barrier at equilibrium and Vbi − V under bias', () => {
    const d = depletionApprox(SPEC, 0);
    expect(d.Vbi).toBeCloseTo(thermalVoltage(300) * Math.log((1e16 * 1e16) / 1e20), 6);
    for (const s of sols.filter((x) => x.V <= 0.3)) expect(s.drop).toBeCloseTo(d.Vbi - s.V, 2);
  });
  it('matches the depletion width of the full-depletion approximation: within 3 % with the 2Vt correction, within 6 % without it at zero and reverse bias', () => {
    const Vt = thermalVoltage(300);
    for (const s of sols.filter((x) => x.V <= 0.3)) {
      const d = depletionApprox(SPEC, s.V);
      const corrected = d.W * Math.sqrt(Math.max(0, d.Vbi - s.V - 2 * Vt) / (d.Vbi - s.V));
      expect(Math.abs(s.W - corrected) / corrected, `V=${s.V}`).toBeLessThan(0.03);
      if (s.V <= 0) expect(Math.abs(s.W - d.W) / d.W, `V=${s.V}`).toBeLessThan(0.06);
    }
    expect(solution(-3).W).toBeGreaterThan(2 * solution(0).W);
  });
  it('follows the Shockley shape in forward bias: within 5 % at 0.35–0.55 V with an ideality factor near 1', () => {
    for (const s of sols.filter((x) => x.V >= 0.35 && x.V <= 0.55)) expect(Math.abs(s.J / shockley(SPEC, s.V) - 1), `V=${s.V}`).toBeLessThan(0.05);
    const a = sols.find((s) => s.V === 0.4)!, b = sols.find((s) => s.V === 0.5)!;
    const n = 0.1 / (thermalVoltage(300) * Math.log(b.J / a.J));
    expect(n).toBeGreaterThan(0.98);
    expect(n).toBeLessThan(1.1);
  });
  it('passes almost nothing in reverse bias', () => {
    const r = sols.find((s) => s.V === -3)!, f = sols.find((s) => s.V === 0.6)!;
    expect(r.J).toBeLessThan(0);
    expect(Math.abs(r.J) / f.J).toBeLessThan(1e-6);
    expect(Math.abs(solveJunction(SPEC, 0).J)).toBeLessThan(1e-10);
  });
  it('puts the numbers the lessons quote: 0.41 and 0.97 μm, 0.71 eV, 0.04 and 1.6 mA', () => {
    expect(solution(0).W * 1e4).toBeCloseTo(0.41, 2);
    expect(solution(-3).W * 1e4).toBeCloseTo(0.97, 2);
    expect(solution(0).drop).toBeCloseTo(0.71, 2);
    expect(solution(-3).drop).toBeCloseTo(3.71, 2);
    expect(solution(0.55).I * 1e3).toBeCloseTo(0.04, 2);
    expect(solution(0.65).I * 1e3).toBeCloseTo(1.6, 1);
    const k = solution(0.65).I / solution(0.55).I;
    expect(k).toBeGreaterThan(35);
    expect(k).toBeLessThan(48);
  });
});

describe('model «Кристалл»', () => {
  const p = defaults(crystalModel as PlaneModel<unknown>);
  it('opens in motion at 300 K with carriers and no field', () => {
    const v = facts(crystalModel as PlaneModel<unknown>, p).values;
    expect(v.T).toBe(300);
    expect(v.ni).toBeCloseTo(1e10, -7);
    expect(crystalModel.autoplay).toBe(true);
    expect(crystalModel.run(p, new Set()).length).toBeGreaterThan(5);
  });
  it('completes heating, cooling and the field by the knobs', () => {
    const m = crystalModel as PlaneModel<unknown>;
    expect(passes(m, p)).toEqual({ heat: false, cool: false, field: false });
    expect(passes(m, { ...p, T: 400 }).heat).toBe(true);
    expect(passes(m, { ...p, T: 250 }).cool).toBe(true);
    expect(passes(m, { ...p, E: 1000 }).field).toBe(true);
    expect(facts(m, { ...p, T: 200 }).values.electrons).toBe(0);
  });
  it('the bands placement asks for 450 K on the floors of energy', () => {
    const m = bandsModel as PlaneModel<unknown>;
    const q = defaults(m);
    expect(q.view).toBe('bands');
    expect(passes(m, q)['bands-heat']).toBe(false);
    expect(passes(m, { ...q, T: 450 })['bands-heat']).toBe(true);
  });
});

describe('model «Кисть легирования»', () => {
  const m = brushModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('opens with phosphorus painted and diffusing', () => {
    expect(p.paint).toBe(BRUSH_DEFAULT_PAINT);
    expect(parsePaint(p.paint).filter(Boolean)).toHaveLength(5);
    expect(facts(m, p).values.ntype).toBe(1);
  });
  it('judges the strip task by the concentration and conductivity of the marked columns', () => {
    const at = (el: 'P' | 'B', lg: number, from: number, to: number, base: Params = p) => paint({ ...base, el, lg, from, to });
    expect(passes(m, p).strip).toBe(false);
    expect(passes(m, at('P', 16, 3, 8)).strip).toBe(true);
    expect(passes(m, at('P', 16, 3, 5)).strip).toBe(false);
    expect(passes(m, at('P', 16.25, 3, 8)).strip).toBe(false);
    expect(passes(m, at('P', 15.75, 3, 8)).strip).toBe(false);
    expect(passes(m, at('B', 16, 3, 8)).strip).toBe(false);
    const mixed = at('B', 16, 6, 6, at('P', 16, 3, 8));
    expect(passes(m, { ...mixed, from: 3, to: 8 }).strip).toBe(false);
    expect(passes(m, at('P', 16, 7, 10, mixed)).strip).toBe(true);
  });
  it('completes boron and drift by what is on the strip', () => {
    expect(passes(m, paint({ ...p, el: 'B', lg: 16, from: 12, to: 14 })).boron).toBe(true);
    expect(passes(m, { ...p, mode: 'drift' }).drift).toBe(true);
  });
});

describe('model «Переход»', () => {
  const m = junctionModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('plays the contact and ends at equilibrium', () => {
    expect(junctionModel.run(p, new Set()).map((f) => f.id)).toEqual(['apart', 'contact', 'meet', 'now']);
    expect(facts(m, p).values.npts).toBe(0);
  });
  it('builds the characteristic from recorded points, judged by the solver current', () => {
    const rec = junctionModel.actions!.find((a) => a.id === 'rec')!.apply;
    let q: Params = { ...p };
    for (const V of [-2.5, 0, 0.5, 0.6, 0.65]) q = rec({ ...q, V });
    const v = facts(m, q).values;
    expect(v.npts).toBe(5);
    expect(v.maxI).toBeCloseTo(solution(0.65).I, 9);
    expect(passes(m, q)).toEqual({ forward: true, reverse: true, five: true });
    expect(passes(m, rec({ ...p, V: 0.6 })).forward).toBe(false);
  });
});
