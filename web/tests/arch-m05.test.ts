// Module 5 of arch: the numeric kernels of the models compared with the
// formulas they must reproduce (the Rayleigh criterion, the Poisson yield,
// dies per 300 mm wafer, mirror losses), the process model of the fab with
// its reference flows and valid alternative orders, and the models and tasks
// judged the way the lesson page judges them.

import { describe, expect, it } from 'vitest';
import { expose, minPitch, rayleighCD, smallestPrinted, aerialImage } from '../src/blocks/arch/m05/models/litho-core';
import { FULL_FLOW, GATE_FLOW, compare, finalOf, matches, runFlow, type StepId } from '../src/blocks/arch/m05/models/fab-core';
import { RETICLE_MM2, defects, diesByArea, diesOnWafer, goodDieCost, killed, poissonYield, waferCalc } from '../src/blocks/arch/m05/models/wafer-core';
import { MIRROR_R, dropletSpacingMm, euvRun, throughput } from '../src/blocks/arch/m05/models/euv';
import { BUDGET, WAFER_COST, WAFER_MODEL, largestWithin, waferRun } from '../src/blocks/arch/m05/models/wafer';
import { FAB_LAB, FAB_LESSON, fabRun } from '../src/blocks/arch/m05/models/fab';
import { lithoRun, lithoState } from '../src/blocks/arch/m05/models/litho';
import { taskPasses } from '../src/blocks/arch/m05/models/util';
import { M05_EXAMS, M05_EXPLAINERS, M05_LESSONS, M05_MODULE, M05_QUIZ } from '../src/blocks/arch/m05';
import { CHIPS } from '../src/blocks/arch/data/chips';

const pitches = (() => { const a: number[] = []; for (let p = 5; p < 3000; p *= 1.01) a.push(p); return a; })();

describe('litho kernel: the Rayleigh criterion from a convolution', () => {
  it('computes CD = k1 · λ / NA', () => {
    expect(rayleighCD(193, 1.35, 0.27)).toBeCloseTo(38.6, 1);
    expect(rayleighCD(13.5, 0.33, 0.3)).toBeCloseTo(12.27, 2);
    expect(minPitch(13.5, 0.55, 0.3)).toBeCloseTo(14.73, 2);
  });
  it('puts the printed/unprinted pitch boundary of the numeric image at 2 · CD within 3 %', () => {
    for (const [lambda, na, k1] of [[193, 0.93, 0.3], [193, 1.35, 0.27], [13.5, 0.33, 0.32], [436, 0.5, 0.6], [13.5, 0.55, 0.27], [248, 0.8, 0.4]]) {
      const sp = smallestPrinted({ lambda, na, k1 }, pitches)!;
      expect(Math.abs(sp - minPitch(lambda, na, k1)) / minPitch(lambda, na, k1), `${lambda}/${na}/${k1}`).toBeLessThan(0.03);
    }
  }, 60_000); // six fine pitch sweeps of a numeric convolution: about 4 s locally, slower on a loaded runner
  it('halves the printable pitch with double patterning', () => {
    const one = smallestPrinted({ lambda: 193, na: 1.35, k1: 0.27 }, pitches)!;
    const two = smallestPrinted({ lambda: 193, na: 1.35, k1: 0.27 }, pitches, true)!;
    expect(two / one).toBeCloseTo(0.5, 1);
  }, 30_000);
  it('gives a flat image below the optical cutoff λ / (2 NA) and full contrast for a coarse mask', () => {
    expect(aerialImage(193, 0.93, 90).contrast).toBeLessThan(0.02);
    expect(aerialImage(193, 0.93, 2000).contrast).toBeGreaterThan(0.9);
  });
  it('never prints below k1 = 0.25 even at the lowest k1 of the model', () => {
    const p = minPitch(193, 1.35, 0.25);
    expect(expose({ lambda: 193, na: 1.35, k1: 0.27, pitch: p * 0.98 }).printed).toBe(false);
  });
});

describe('litho model', () => {
  it('prints 180 nm and not 100 nm with dry ArF at k1 = 0.3, as the prediction says', () => {
    expect(lithoState({ lambda: '193', na: '0.93', k1: '0.3', pitch: '180' }).out!.printed).toBe(true);
    expect(lithoState({ lambda: '193', na: '0.93', k1: '0.3', pitch: '100' }).out!.printed).toBe(false);
  });
  it('refuses NA above one in air and EUV mirrors above 0.55', () => {
    expect(lithoState({ lambda: '193', na: '1.35' }).invalid).toBeTruthy();
    expect(lithoState({ lambda: '193w', na: '1.35', pitch: '100' }).out!.printed).toBe(true);
    expect(lithoState({ lambda: '13.5', na: '0.8' }).invalid).toBeTruthy();
    expect(lithoRun({ lambda: '13.5', na: '0.8' })[0].stop).toBeTruthy();
    expect(lithoRun({}).length).toBe(4);
  });
});

describe('wafer kernel: dies, Poisson yield and cost', () => {
  it('counts whole square dies inside a 300 mm circle, fewer than the area ratio', () => {
    expect(diesOnWafer(100).length).toBe(657);
    expect(diesOnWafer(200).length).toBe(316);
    expect(diesByArea(100)).toBeCloseTo(706.86, 1);
    for (const a of [25, 100, 400, 858]) {
      const d = diesOnWafer(a);
      expect(d.length).toBeLessThan(diesByArea(a));
      for (const x of d) for (const [cx, cy] of [[x.x, x.y], [x.x + x.s, x.y], [x.x, x.y + x.s], [x.x + x.s, x.y + x.s]]) expect(Math.hypot(cx, cy)).toBeLessThanOrEqual(150 + 1e-9);
    }
  });
  it('uses Y = e^(−A·D0) with A in cm²', () => {
    expect(poissonYield(1, 0.2)).toBeCloseTo(Math.exp(-0.2), 12);
    expect(poissonYield(2, 0.2)).toBeCloseTo(0.6703, 4);
    expect(goodDieCost(20000, 657, poissonYield(1, 0.2))).toBeCloseTo(37.16, 1);
  });
  it('reproduces the lesson numbers: 100 → 200 mm² costs about 2.5 times more at D0 = 0.2', () => {
    const a = waferCalc(100, 0.2, WAFER_COST), b = waferCalc(200, 0.2, WAFER_COST);
    expect(Math.round(a.cost)).toBe(37);
    expect(Math.round(b.cost)).toBe(94);
    expect(b.cost / a.cost).toBeGreaterThan(2.4);
    expect(b.cost / a.cost).toBeLessThan(2.6);
    const c = waferCalc(300, 0.2, WAFER_COST).cost, d = waferCalc(600, 0.2, WAFER_COST).cost;
    expect(d / c).toBeGreaterThan(3.7);
    expect(d / c).toBeLessThan(4);
  });
  it('drops seeded defects near the Poisson mean, and the share of clean dies follows e^(−A·D0)', () => {
    expect(JSON.stringify(defects(0.2, 9))).toBe(JSON.stringify(defects(0.2, 9)));
    let good = 0, all = 0;
    const dies = diesOnWafer(100);
    for (let seed = 1; seed <= 60; seed++) { const k = killed(dies, defects(0.2, seed)); all += k.length; good += k.filter((x) => !x).length; }
    expect(Math.abs(good / all - poissonYield(1, 0.2))).toBeLessThan(0.02);
  });
  it('knows the reticle field of 26 × 33 mm', () => {
    expect(RETICLE_MM2).toBe(858);
    expect(waferCalc(900, 0.1, WAFER_COST).fits).toBe(false);
  });
});

describe('wafer model and its task', () => {
  it('opens at 100 mm² and falls defects in four batches', () => {
    expect(waferRun({}).length).toBe(5);
    expect(waferRun({}).at(-1)!.state.batch).toBe(4);
  });
  it('the budget task passes only at the largest area within budget at D0 = 0.1', () => {
    expect(largestWithin(0.1, BUDGET)).toBe(300);
    expect(taskPasses(WAFER_MODEL, { area: '300', d0: '0.1' }).budget).toBe(true);
    expect(taskPasses(WAFER_MODEL, { area: '200', d0: '0.1' }).budget).toBe(false);
    expect(taskPasses(WAFER_MODEL, { area: '400', d0: '0.1' }).budget).toBe(false);
    expect(taskPasses(WAFER_MODEL, { area: '300', d0: '0.2' }).budget).toBe(false);
    expect(taskPasses(WAFER_MODEL, {}).budget).toBe(false);
  });
});

describe('euv source', () => {
  it('multiplies mirror losses and spaces droplets by speed over rate', () => {
    expect(MIRROR_R).toBe(0.7);
    expect(throughput(6)).toBeCloseTo(0.1176, 4);
    expect(throughput(6) / throughput(12)).toBeCloseTo(8.5, 1);
    expect(dropletSpacingMm()).toBeCloseTo(1.4, 6);
    expect(euvRun({}).length).toBe(6);
  });
});

describe('fab process model', () => {
  const ref = (seq: StepId[]) => finalOf(seq);
  it('the reference flows leave no issue on the way', () => {
    for (const flow of [GATE_FLOW, FULL_FLOW]) for (const r of runFlow(flow)) expect(r.out.issue, r.step).toBeUndefined();
  });
  it('accepts a valid alternative order: resist stripped after the implantation', () => {
    const alt: StepId[] = ['oxidize', 'poly', 'resist', 'expose-gate', 'develop', 'etch', 'implant', 'strip'];
    expect(matches(finalOf(alt), ref(GATE_FLOW))).toBe(true);
    expect(matches(finalOf([...alt, ...FULL_FLOW.slice(8)]), ref(FULL_FLOW))).toBe(true);
  });
  it('rejects wrong orders and names the layer', () => {
    const early: StepId[] = ['oxidize', 'poly', 'implant', 'resist', 'expose-gate', 'develop', 'etch', 'strip'];
    expect(compare(finalOf(early), ref(GATE_FLOW)).find((c) => c.id === 'dope')!.pass).toBe(false);
    const noResistStrip = FULL_FLOW.filter((s, i) => !(s === 'strip' && i === FULL_FLOW.length - 3));
    expect(compare(finalOf(noResistStrip), ref(FULL_FLOW)).find((c) => !c.pass)).toBeTruthy();
    const noPolish = FULL_FLOW.slice(0, -1);
    expect(compare(finalOf(noPolish), ref(FULL_FLOW)).find((c) => c.id === 'metal')!.pass).toBe(false);
    expect(runFlow(['poly', 'etch']).at(-1)!.out.issue).toBeTruthy();
  });
  it('skipping development makes the next etch remove nothing', () => {
    const r = runFlow(['oxidize', 'poly', 'resist', 'expose-gate', 'develop', 'etch'], true);
    expect(r.at(-1)!.out.issue).toBeTruthy();
    expect(JSON.stringify(r.at(-1)!.s)).toBe(JSON.stringify(r.at(-2)!.s));
    const ask = FAB_LESSON.scene.asks![0];
    expect(ask.resolve([], { seq: 'oxidize,poly,resist,expose-gate,develop' })).toBe('nothing');
  });
  it('the lesson and lab models open mid-way and complete only on the reference section', () => {
    expect(fabRun({ seq: 'oxidize,poly,resist,expose-gate,develop', goal: 'gate' }, new Set()).length).toBe(6);
    expect(taskPasses(FAB_LESSON, {}).gate).toBe(false);
    expect(taskPasses(FAB_LESSON, { seq: GATE_FLOW.join(',') }).gate).toBe(true);
    expect(taskPasses(FAB_LAB, {}).full).toBe(false);
    expect(taskPasses(FAB_LAB, { seq: FULL_FLOW.join(',') }).full).toBe(true);
  });
});

describe('module 5 content', () => {
  it('lists every lesson, an exam and the explainers the lessons mount', () => {
    expect(M05_MODULE.lessons).toEqual(M05_LESSONS.map((l) => l.id));
    expect(M05_EXAMS[0].id).toBe(M05_MODULE.exam);
    const ids = new Set(M05_EXPLAINERS.map((e) => e.id));
    for (const l of M05_LESSONS) for (const s of l.sections) if (s.kind === 'explainer') expect(ids.has(s.explainer), s.explainer).toBe(true);
    const qids = new Set(M05_QUIZ.map((q) => q.id));
    for (const l of M05_LESSONS) for (const s of l.sections) if (s.kind === 'quiz') for (const q of s.items) { const id = typeof q === "string" ? q : q.id; expect(qids.has(id), id).toBe(true); }
  });
  it('weights the exam to 100 with a critical task and at least 10 % beyond the course', () => {
    const e = M05_EXAMS[0];
    const pools = new Map<string, { w: number; critical?: boolean; beyond?: boolean }>();
    for (const t of e.tasks) pools.set(t.pool ?? t.id, { w: t.weight, critical: t.critical, beyond: t.beyond });
    expect([...pools.values()].reduce((a, p) => a + p.w, 0)).toBe(100);
    expect([...pools.values()].some((p) => p.critical)).toBe(true);
    expect([...pools.values()].filter((p) => p.beyond).reduce((a, p) => a + p.w, 0)).toBeGreaterThanOrEqual(10);
    expect(e.pass).toBe(0.7);
  });
  it('quotes ASML figures that the chips table holds', () => {
    const exe = CHIPS.find((c) => c.id === 'asml-exe5200b')!.facts, nxe = CHIPS.find((c) => c.id === 'asml-nxe3800e')!.facts;
    expect(String(exe.wafersPerHour)).toMatch(/175.*50 mJ/);
    expect(String(nxe.wafersPerHour)).toMatch(/220.*30 mJ/);
  });
});
