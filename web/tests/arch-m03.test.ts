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
import { boardFacts, runBoard, type BoardPart } from '../src/engine/semi/board';
import { MIN_SCALE, minBoardWidth, type BreadboardProps } from '../src/engine/semi/breadboard';
import { evaluateCheck } from '../src/core/check';
import { DIODE_BOARD, LAB_BOARD, LAB_POINTS, LED_BOARD } from '../src/blocks/arch/m03/boards';
import { EXAM_BOARD, EXAM_M03 } from '../src/blocks/arch/m03/exam';
import { M03_LESSONS, M03_MODULE, M03_QUIZ } from '../src/blocks/arch/m03';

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

const boardGoals = (b: BreadboardProps, parts: BoardPart[], goals = b.goals ?? []) => {
  const run = runBoard(parts, b.layout, b.transient);
  const f = boardFacts(b.machine ?? `semi-${b.id}`, b.id, run, b.layout);
  return Object.fromEntries(goals.map((g) => [g.id, evaluateCheck(g.check, f).pass]));
};
const withPart = (parts: BoardPart[], id: string, patch: Partial<BoardPart>) => parts.map((p) => (p.id === id ? { ...p, ...patch } : p));

describe('breadboards of module 3: goals read the solver current', () => {
  it('the diode board opens reversed and passes when the diode is turned around, not when it is replaced by a wire', () => {
    expect(boardGoals(DIODE_BOARD, DIODE_BOARD.start).forward).toBe(false);
    expect(boardGoals(DIODE_BOARD, withPart(DIODE_BOARD.start, 'd1', { from: 'B4', to: 'C4' })).forward).toBe(true);
    expect(boardGoals(DIODE_BOARD, withPart(DIODE_BOARD.start, 'd1', { kind: 'wire' })).forward).toBe(false);
  });
  it('the LED board opens dim at 330 Ω and passes at 150 Ω (10 mA from 3.3 V)', () => {
    expect(boardGoals(LED_BOARD, LED_BOARD.start)['ten-ma']).toBe(false);
    expect(boardGoals(LED_BOARD, withPart(LED_BOARD.start, 'r1', { value: 150 }))['ten-ma']).toBe(true);
    expect(boardGoals(LED_BOARD, withPart(LED_BOARD.start, 'r1', { value: 100 }))['ten-ma']).toBe(false);
  });
  it('the lab passes with the resistors from Ohm’s law, R ≈ (5 V − Vd) / I, and its diode voltages run from 0.58 to 0.71 V', () => {
    const rs: Record<string, number> = { r2: 88000, r3: 7300, r4: 2150, r5: 860, r6: 430 };
    let parts = LAB_BOARD.start;
    expect(Object.values(boardGoals(LAB_BOARD, parts)).some(Boolean)).toBe(false);
    for (const [id, value] of Object.entries(rs)) parts = withPart(parts, id, { value });
    expect(boardGoals(LAB_BOARD, parts)).toEqual(Object.fromEntries(LAB_POINTS.map((q) => [q.id, true])));
    const run = runBoard(parts, LAB_BOARD.layout);
    const vd = LAB_POINTS.map((q) => run.s.vd[q.id]);
    expect(vd[0]).toBeCloseTo(0.58, 2);
    expect(vd[4]).toBeCloseTo(0.71, 1);
    for (let k = 1; k < vd.length; k++) expect(vd[k]).toBeGreaterThan(vd[k - 1]);
  });
  it('the exam board passes at about 190 Ω and not at the starting 1 kΩ', () => {
    const task = EXAM_M03.tasks.find((t) => t.kind === 'real')!;
    const goals = task.kind === 'real' ? task.real.goals! : [];
    expect(Object.values(boardGoals(EXAM_BOARD, EXAM_BOARD.start, goals))).toEqual([false]);
    expect(Object.values(boardGoals(EXAM_BOARD, withPart(EXAM_BOARD.start, 'r1', { value: 190 }), goals))).toEqual([true]);
  });
});

describe('breadboards on a phone', () => {
  // A 390 px phone leaves about 358 px for the widget. The four-column boards
  // fit; the six-column lab keeps 60 % of its natural size and scrolls
  // sideways instead of shrinking its labels to 5 px.
  it('keeps wide boards readable and lets narrow ones fit', () => {
    expect(minBoardWidth(DIODE_BOARD.layout.cols)).toBeLessThanOrEqual(358);
    expect(minBoardWidth(LAB_BOARD.layout.cols)).toBeGreaterThan(358);
    expect(12 * MIN_SCALE).toBeGreaterThanOrEqual(7);
  });
});

describe('module 3 content', () => {
  it('lists its lessons and exam, and the exam weights sum to 100 per draw with a critical task and 10 % beyond the course', () => {
    expect(M03_MODULE.lessons).toEqual(M03_LESSONS.map((l) => l.id));
    const pools = new Map<string, number>();
    for (const t of EXAM_M03.tasks) pools.set(t.pool ?? t.id, t.weight);
    expect([...pools.values()].reduce((a, b) => a + b, 0)).toBe(100);
    expect(EXAM_M03.tasks.some((t) => t.critical)).toBe(true);
    expect(EXAM_M03.tasks.filter((t) => t.beyond).every((t) => t.weight === 10)).toBe(true);
    expect(EXAM_M03.pass).toBe(0.7);
  });
  it('keeps every lesson between 15 and 40 minutes and every quiz item in the bank', () => {
    const bank = new Set(M03_QUIZ.map((q) => q.id));
    for (const l of M03_LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
      for (const s of l.sections) if (s.kind === 'quiz') for (const it of s.items) expect(bank.has(typeof it === 'string' ? it : it.id), `${l.id}: ${String(it)}`).toBe(true);
    }
  });
});
