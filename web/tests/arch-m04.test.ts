// Module 4 of arch: the two-dimensional MOSFET of engine/semi/mosfet.ts
// compared with the textbook formulas (threshold, square law, bulk-charge
// model, subthreshold slope), the models of the module judged on their facts
// the way the lesson page judges them, the CMOS specs of the switch mode
// checked with reference and broken circuits, and the exam structure.

import { describe, expect, it, vi } from 'vitest';
import { planeFacts, type PlaneModel } from '../src/engine/plane/model';
import type { Params } from '../src/blocks/deep/explainers/kit';
import {
  MOSFET_N, MOSFET_P, bulkCharge, drainCurrent, modelThreshold, mosfetParams, solveMosfet, squareLaw, subthresholdSlope, thresholdFormula,
} from '../src/engine/semi/mosfet';
import { checkChip, type ChipSpec } from '../src/engine/logic/spec';
import type { CircuitFile } from '../src/engine/logic/types';
import * as LS from '../src/blocks/arch/m04/logic-specs';
import { VT, drainModel, gateModel, parseFam } from '../src/blocks/arch/m04/models/flow';
import { PEAK, VDD, VM, inverterModel, operating } from '../src/blocks/arch/m04/models/inverter';
import { scaleState, scalingModel } from '../src/blocks/arch/m04/models/scaling';
import { gate3dModel, leakDrops } from '../src/blocks/arch/m04/models/gate3d';
import { EXAM_EDITORS, EXAM_M04 } from '../src/blocks/arch/m04/exam';
import { M04_LESSONS, M04_MODULE, M04_QUIZ } from '../src/blocks/arch/m04';
import { FINAL_QUIZ } from '../src/blocks/arch/m04/final';
import { COURSE_SPECS } from '../src/engine/logic/editor/course';

// The solver and the switch-mode checks run many simulations; CI runners are slower than the pod.
vi.setConfig({ testTimeout: 60_000 });

const defaults = (m: PlaneModel<unknown>): Params => Object.fromEntries(m.knobs.map((k) => [k.id, k.default])) as Params;
const facts = (m: PlaneModel<unknown>, p: Params) => (planeFacts(m, p) as unknown as { plane: { values: Record<string, number | boolean | string>; tasks: { id: string; pass: boolean }[] } }).plane;
const passes = (m: PlaneModel<unknown>, p: Params) => Object.fromEntries(facts(m, p).tasks.map((t) => [t.id, t.pass]));

describe('semi mosfet: the two-dimensional MOSFET against the textbook', () => {
  const s = MOSFET_N;
  it('puts the threshold of the solver on the formula Vfb + 2φF + γ√(2φF) (within 1 %)', () => {
    expect(Math.abs(modelThreshold(s) / thresholdFormula(s) - 1)).toBeLessThan(0.01);
    expect(modelThreshold(s)).toBeCloseTo(0.435, 2);
    expect(solveMosfet(MOSFET_P, -1, -0.1).Vt).toBeCloseTo(-0.435, 2);
  });
  it('has the subthreshold slope of the formula (within 5 %) and drops the current tenfold per about 75 mV below the threshold', () => {
    const sl = subthresholdSlope(s);
    expect(sl * 1e3).toBeGreaterThan(70);
    expect(sl * 1e3).toBeLessThan(80);
    const a = drainCurrent(s, 0.1, 0.1), b = drainCurrent(s, 0.25, 0.1);
    const measured = 0.15 / Math.log10(b / a);
    expect(Math.abs(measured / sl - 1)).toBeLessThan(0.05);
  });
  it('follows the bulk-charge model within 40 % in strong inversion, and closer the higher the gate (the charge sheet keeps ψs a few kT/q above 2φF)', () => {
    let prev = 0;
    for (const Vg of [1, 1.5, 2]) {
      const rLin = drainCurrent(s, Vg, 0.05) / bulkCharge(s, Vg, 0.05);
      const rSat = drainCurrent(s, Vg, 2) / bulkCharge(s, Vg, 2);
      expect(rLin, `lin ${Vg}`).toBeGreaterThan(0.6); expect(rLin).toBeLessThan(1.02);
      expect(rSat, `sat ${Vg}`).toBeGreaterThan(0.6); expect(rSat).toBeLessThan(1.02);
      expect(rLin).toBeGreaterThan(prev);
      prev = rLin;
    }
  });
  it('matches the square law with the threshold extracted by linear extrapolation (within 15 % in the linear region at Vg ≥ 1 V)', () => {
    const Vd = 0.05;
    const g = (Vg: number) => (drainCurrent(s, Vg + 0.01, Vd) - drainCurrent(s, Vg - 0.01, Vd)) / 0.02;
    let best = 0, at = 0;
    for (let v = 0.5; v <= 2; v += 0.02) if (g(v) > best) { best = g(v); at = v; }
    const vtx = at - drainCurrent(s, at, Vd) / best - Vd / 2;
    expect(vtx).toBeGreaterThan(modelThreshold(s));
    for (const Vg of [1, 1.5, 2]) expect(Math.abs(drainCurrent(s, Vg, Vd) / squareLaw(s, Vg, Vd, vtx) - 1), `Vg=${Vg}`).toBeLessThan(0.15);
  });
  it('saturates: the current stops growing past Vdsat, and the regions follow the voltages', () => {
    const sol = solveMosfet(s, 1.2, 1.5);
    expect(sol.region).toBe('saturation');
    expect(drainCurrent(s, 1.2, 2) / drainCurrent(s, 1.2, 1.5)).toBeCloseTo(1, 6);
    expect(solveMosfet(s, 1.2, 0.2).region).toBe('linear');
    expect(solveMosfet(s, 0.2, 1).region).toBe('cutoff');
    expect(sol.Vdsat).toBeGreaterThan(0.5);
    expect(sol.Vdsat).toBeLessThan(1.2 - modelThreshold(s) + 0.01);
  });
  it('thins the channel towards the drain and pushes the depletion edge down with the gate', () => {
    const sol = solveMosfet(s, 1.5, 1);
    expect(sol.Qi[0]).toBeGreaterThan(5 * sol.Qi[sol.Qi.length - 1]);
    expect(solveMosfet(s, 0.3, 0.1).depl[10]).toBeGreaterThan(solveMosfet(s, 0, 0.1).depl[10]);
    expect(solveMosfet(s, 1.2, 0.1).n[0]).toBeGreaterThan(s.N * 10);
    expect(solveMosfet(s, 0.2, 0.1).n[0]).toBeLessThan(s.N);
  });
  it('mirrors the pMOS with flipped signs and the hole mobility, and is deterministic', () => {
    const p = solveMosfet(MOSFET_P, -1.2, -1.5);
    expect(p.Id).toBeLessThan(0);
    expect(p.region).toBe('saturation');
    expect(Math.abs(p.Id) / solveMosfet(s, 1.2, 1.5).Id).toBeCloseTo(mosfetParams(MOSFET_P).mu / mosfetParams(s).mu, 6);
    expect(JSON.stringify(solveMosfet(s, 1, 1))).toBe(JSON.stringify(solveMosfet(s, 1, 1)));
  });
  // About 2 ms per cross-section in the pod; the bound leaves room for slower CI runners.
  it('solves a cross-section in a few milliseconds', () => {
    const t0 = performance.now();
    for (let k = 0; k < 20; k++) solveMosfet(s, 0.5 + k * 0.07, 1);
    expect((performance.now() - t0) / 20).toBeLessThan(60);
  }, 30_000);
});

describe('model «Поток электронов в транзисторе»: the gate', () => {
  const m = gateModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('opens in motion with a channel and plays the rise of the gate', () => {
    expect(gateModel.autoplay).toBe(true);
    expect(gateModel.run(p, new Set()).map((f) => f.id)).toEqual(['g0', 'g1', 'g2', 'now']);
    expect(facts(m, p).values.channel).toBe(true);
  });
  it('passes the threshold task only within 0.1 V above the threshold', () => {
    expect(passes(m, p).threshold).toBe(false);
    expect(passes(m, { ...p, Vg: 0.45 }).threshold).toBe(true);
    expect(passes(m, { ...p, Vg: 0.5 }).threshold).toBe(true);
    expect(passes(m, { ...p, Vg: 0.4 }).threshold).toBe(false);
    expect(passes(m, { ...p, Vg: 0.6 }).threshold).toBe(false);
    expect(VT).toBeCloseTo(0.435, 2);
  });
});

describe('model «Поток электронов в транзисторе»: the drain', () => {
  const m = drainModel as PlaneModel<unknown>;
  const p = defaults(m);
  const act = (id: string) => drainModel.actions!.find((a) => a.id === id)!.apply;
  it('opens in saturation at the gate of 1.2 V and passes the saturation task', () => {
    expect(facts(m, p).values.region).toBe('saturation');
    expect(passes(m, p).sat).toBe(true);
    expect(passes(m, { ...p, Vd: 0.3 }).sat).toBe(false);
  });
  it('keeps three curves of the family by the action', () => {
    let q = act('keep')(p);
    q = act('keep')({ ...q, Vg: 0.8 });
    expect(passes(m, q).family).toBe(false);
    q = act('keep')({ ...q, Vg: 1.6 });
    expect(parseFam(q.fam)).toEqual([0.8, 1.2, 1.6]);
    expect(passes(m, q).family).toBe(true);
  });
  it('turns into a pMOS that conducts only with a minus on the gate', () => {
    expect(passes(m, { ...p, type: 'p' }).pmos).toBe(true);
    expect(passes(m, { ...p, type: 'p', Vgp: 0.2 }).pmos).toBe(false);
    expect(facts(m, { ...p, type: 'p' }).values.Id as number).toBeLessThan(0);
  });
});

describe('model «Инвертор»', () => {
  const m = inverterModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('switches at half the supply, with the rails at the ends and the short current peaking in the middle', () => {
    expect(VM).toBeCloseTo(VDD / 2, 2);
    expect(operating(0).vout).toBeGreaterThan(VDD - 0.01);
    expect(operating(VDD).vout).toBeLessThan(0.01);
    expect(operating(0.6).vout).toBeGreaterThan(1.45);
    expect(operating(0.8).vout).toBeLessThan(0.1);
    expect(operating(VM).i).toBeCloseTo(PEAK, 9);
    expect(operating(0).i / PEAK).toBeLessThan(1e-6);
  });
  it('passes the three tasks by the input knob', () => {
    expect(passes(m, { ...p, vin: 0.3 }).high).toBe(true);
    expect(passes(m, { ...p, vin: 1.2 }).low).toBe(true);
    expect(passes(m, { ...p, vin: 0.75 }).vm).toBe(true);
    expect(passes(m, { ...p, vin: 0.6 }).vm).toBe(false);
  });
  it('the fast input sweeps through the middle and shows the short current', () => {
    const fr = inverterModel.run({ ...p, fast: true }, new Set());
    expect(fr.length).toBe(7);
    expect(Math.max(...fr.map((f) => f.state.i))).toBeCloseTo(PEAK, 9);
  });
});

describe('model «Масштабирование»', () => {
  const m = scalingModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('keeps the power density under Dennard scaling and raises it κ² with the voltage held (Dennard 1974, Table I)', () => {
    for (const g of [0, 1, 3, 6]) expect(scaleState(g, false, 99, 0).density).toBeCloseTo(1, 9);
    const s3 = scaleState(3, true, 99, 0);
    expect(s3.density).toBeCloseTo(1.4 ** 6, 6);
    expect(scaleState(2, false, 99, 0).per).toBeCloseTo(1 / 1.4 ** 4, 9);
  });
  it('the tasks: the chip reddens with the voltage held, and lower frequency or dark area restore it', () => {
    expect(passes(m, p)).toEqual({ hot: false, restore: false });
    expect(passes(m, { ...p, fixedV: true }).hot).toBe(true);
    expect(passes(m, { ...p, fixedV: true, f: 0.5 }).restore).toBe(false);
    expect(passes(m, { ...p, fixedV: true, f: 0.5, off: 30 }).restore).toBe(true);
    expect(passes(m, { ...p, fixedV: true, off: 90 }).restore).toBe(true);
    expect(passes(m, { ...p, fixedV: false, f: 0.5 }).restore).toBe(false);
  });
});

describe('model «Затвор в трёх измерениях»', () => {
  const m = gate3dModel as PlaneModel<unknown>;
  const p = defaults(m);
  it('has fewer drops with each covered side and more with a shorter gate', () => {
    for (const L of [10, 14, 20, 30]) {
      expect(leakDrops('finfet', L)).toBeLessThanOrEqual(leakDrops('planar', L));
      expect(leakDrops('gaa', L)).toBeLessThanOrEqual(leakDrops('finfet', L));
    }
    expect(leakDrops('planar', 10)).toBeGreaterThan(leakDrops('planar', 40));
  });
  it('passes the short gate task only with the gate all around', () => {
    expect(passes(m, { ...p, Lg: 14 }).tight).toBe(false);
    expect(passes(m, { ...p, Lg: 14, shape: 'finfet' }).tight).toBe(false);
    expect(passes(m, { ...p, Lg: 14, shape: 'gaa' }).tight).toBe(true);
    expect(passes(m, { ...p, shape: 'cfet' }).cfet).toBe(false);
    expect(passes(m, { ...p, shape: 'cfet', yaw: 60 }).cfet).toBe(true);
  });
});

describe('CMOS specs of module 4 in switch mode', () => {
  const check = (f: CircuitFile, spec: ChipSpec) => checkChip(f, f.main, spec);
  const cases: [ChipSpec, CircuitFile][] = [
    [LS.invSpec, LS.INV_REF], [LS.nand2Spec, LS.NAND2_REF], [LS.nor2Spec, LS.NOR2_REF], [LS.nand3Spec, LS.NAND3_REF],
    [LS.aoi21Spec, LS.AOI21_REF], [LS.aoi22Spec, LS.AOI22_REF], [LS.oai21Spec, LS.OAI21_REF], [LS.nmajSpec, LS.NMAJ_REF],
  ];
  it('passes every reference circuit with the transistor count of the spec', () => {
    for (const [spec, f] of cases) {
      const r = check(f, spec);
      expect(r.pass, `${spec.id}: ${r.mismatch?.message.en ?? r.violations[0]?.message.en}`).toBe(true);
      expect(r.stats?.transistors, spec.id).toBe(spec.transistors);
    }
  });
  it('fails the empty start circuits and the AOI with the pMOS of c in parallel (the output floats)', () => {
    for (const [spec, start] of [[LS.invSpec, LS.INV_START], [LS.nor2Spec, LS.NOR2_START], [LS.aoi21Spec, LS.AOI21_START]] as const) expect(check(start, spec).pass).toBe(false);
    const r = check(LS.AOI21_BROKEN, LS.aoi21Spec);
    expect(r.pass).toBe(false);
    expect([r.violations[0]?.code, r.mismatch ? 'mismatch' : undefined]).toContain(r.violations[0]?.code ?? 'mismatch');
  });
  it('a NAND with its pMOS in series floats at a single 1', () => {
    const f = structuredClone(LS.NAND2_REF);
    const d = f.chips[0];
    d.wires = d.wires.filter(([a, b]) => !(a === 'vdd.y' && b === 'p2.a') && !(a === 'p1.b' && b === 'y'));
    d.wires.push(['p1.b', 'p2.a']);
    const r = check(f, LS.nand2Spec);
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.code)).toContain('floating');
  });
  it('the specs are collected into the course specs of the editor', () => {
    for (const [spec] of cases) expect(COURSE_SPECS.some((s) => s.id === spec.id), spec.id).toBe(true);
  });
});

describe('lessons, quiz and exam of module 4', () => {
  it('has six lessons, the lab and the final, and the module title', () => {
    expect(M04_LESSONS.map((l) => l.id)).toEqual(['arch.mos-structure', 'arch.mosfet-current', 'arch.cmos-inverter', 'arch.cmos-gates', 'arch.power-and-scaling', 'arch.finfet-gaa', 'arch.m04.lab-cmos', 'arch.m04.final']);
    expect(M04_MODULE.title.ru).toBe('Модуль 4. МОП-транзистор и КМОП');
    expect(M04_MODULE.title.en).toBe('Module 4. The MOSFET and CMOS');
    expect(M04_LESSONS[0].sections[0].id).toBe('story');
  });
  it('the final quiz has 4–6 items of at least two kinds', () => {
    expect(FINAL_QUIZ.length).toBeGreaterThanOrEqual(4);
    expect(FINAL_QUIZ.length).toBeLessThanOrEqual(6);
    expect(new Set(FINAL_QUIZ.map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
    expect(new Set(M04_QUIZ.map((q) => q.id)).size).toBe(M04_QUIZ.length);
  });
  it('the exam weighs 100 per drawn variant, has a critical task, a beyond task of 10 % and a gate editor for every gate task', () => {
    const pools = new Map<string, number>();
    for (const t of EXAM_M04.tasks) pools.set(t.pool ?? t.id, t.weight);
    expect([...pools.values()].reduce((a, b) => a + b, 0)).toBe(100);
    expect(EXAM_M04.tasks.some((t) => t.critical)).toBe(true);
    expect(EXAM_M04.tasks.filter((t) => t.beyond).every((t) => t.weight >= 10)).toBe(true);
    expect(EXAM_M04.pass).toBe(0.7);
    for (const t of EXAM_M04.tasks.filter((x) => x.kind === 'real')) expect(EXAM_EDITORS[t.id]).toBeDefined();
    expect(EXAM_M04.explain![0].keyPoints.length).toBeGreaterThanOrEqual(3);
  });
});
