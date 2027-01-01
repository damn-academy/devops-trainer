// Module 2 of the course arch: the living models compute what they show
// (Ohm's law and the drift speed, the RC curve from the solver, CV² and the
// chip's power, the wire delay growing as the square of the length), their
// predictions resolve to the answer the run gives, every board opens with a
// working circuit whose goal a reference solution passes, the calculations
// agree with the solver, and the exam passes the platform's exam linter.

import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { checkAnswer } from '../src/engine/mathcheck/check';
import { lintExam } from '../src/engine/quiz/exam';
import { shuffle } from '../src/engine/quiz/shuffle';
import { boardFacts, runBoard, type BoardPart } from '../src/engine/semi/board';
import type { BreadboardProps } from '../src/engine/semi/breadboard';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { DIVIDER_BOARD, EXAM_BOARD, KCL_BOARD, LAB_RC_BOARD, OHM_BOARD, RC_BOARD } from '../src/blocks/arch/m02/boards';
import { EXAM_DIVIDERS, EXAM_M02 } from '../src/blocks/arch/m02/exam';
import { M02_CONCEPTS, M02_EXPLAINERS, M02_LESSONS, M02_MODULE, M02_QUIZ } from '../src/blocks/arch/m02';
import { electronsRun, electronsScene, wirePhysics } from '../src/blocks/arch/m02/models/electrons';
import { charge, fillRun, fillScene } from '../src/blocks/arch/m02/models/fill';
import { chipPower, joulesRun, joulesScene, NODE_CAPS } from '../src/blocks/arch/m02/models/joules';
import { CHIPS } from '../src/blocks/arch/data/chips';
import { longWireRun, wireRun, wireScene } from '../src/blocks/arch/m02/models/wire';
import { POWER_FINAL, POWER_L3 } from '../src/blocks/arch/m02/quiz';
import type { MathItem } from '../src/core/types';

/** What a prediction resolves to when the learner turns knob `id` from the default to `value`. */
function predict<S>(sc: Scene<S>, id: string, value: string): { asked: string | undefined; right: string | undefined } {
  const p: Params = Object.fromEntries((sc.knobs ?? []).map((k) => [k.id, k.default]));
  const ask = sc.asks?.find((a) => a.trigger({ kind: 'param', id, value }, p));
  if (!ask) return { asked: undefined, right: undefined };
  const next = { ...p, [id]: value };
  return { asked: ask.id, right: ask.resolve(sc.run(next, new Set()) as Frame<unknown>[], next) };
}

const goalsPass = (b: BreadboardProps, parts: BoardPart[]) => {
  const run = runBoard(parts, b.layout, b.transient);
  const facts = boardFacts(b.machine ?? `semi-${b.id}`, b.id, run, b.layout);
  return (b.goals ?? []).every((g) => evaluateCheck(g.check, facts).pass);
};
const withPart = (b: BreadboardProps, id: string, patch: Partial<BoardPart>) => b.start.map((x) => (x.id === id ? { ...x, ...patch } : x));

describe('arch module 2: models', () => {
  it('electrons: Ohm’s law and the drift speed of copper', () => {
    const ph = wirePhysics({ volt: '0.05', area: '1', metal: 'cu' });
    expect(ph.resistance).toBeCloseTo(0.0168, 6);
    expect(ph.current).toBeCloseTo(2.976, 2);
    expect(ph.drift * 1000).toBeCloseTo(0.2196, 3);
    const f = electronsRun({ volt: '0.05', area: '1', metal: 'cu' });
    expect(f[0].state.field).toBe(false);
    expect(f.at(-1)!.state.moved).toBeCloseTo(6 * ph.drift * 1000, 9);
    // A thicker wire carries more current at the same drift speed.
    expect(wirePhysics({ volt: '0.05', area: '2.5', metal: 'cu' }).drift).toBeCloseTo(ph.drift, 12);
    expect(electronsRun({ volt: '0' })).toHaveLength(2);
    expect(predict(electronsScene, 'volt', '0.1')).toEqual({ asked: 'double', right: 'double' });
  });

  it('fill: the solver’s curve reaches half the supply at 0.69 RC', () => {
    for (const [r, c] of [[1000, 1e-12], [2000, 0.5e-12], [4000, 2e-12]]) {
      const run = charge(r, c, 40e-9);
      expect(run.half / (r * c)).toBeCloseTo(Math.LN2, 2);
      expect(run.tau / (r * c)).toBeCloseTo(1, 1);
    }
    const f = fillRun({ r: '2000', c: '1e-12' });
    expect(f[0].state.v).toBeCloseTo(0, 6);
    expect(f.find((x) => x.focus === 'gate')!.state.v).toBeGreaterThanOrEqual(0.49);
    expect(predict(fillScene, 'r', '4000')).toEqual({ asked: 'double-r', right: 'twice' });
  });

  it('joules: the capacitance choices come from the cited 65 nm example, which gives 6.1 W', () => {
    const h = CHIPS.find((c) => c.id === 'harris-65nm-soc')!.facts as Record<string, number>;
    const perUm = (h.gateCapFFPerUm + h.diffCapFFPerUm) * 1e-15;
    const logic = h.logicTransistors * h.logicWidthLambda * h.lambdaUm * perUm;
    const memory = h.memoryTransistors * h.memoryWidthLambda * h.lambdaUm * perUm;
    expect(logic / 1e-9).toBeCloseTo(h.logicCapNF, 0);
    expect(memory / 1e-9).toBeCloseTo(h.memoryCapNF, 0);
    expect((h.logicActivity * logic + h.memoryActivity * memory) * h.vddV ** 2 * h.clockGHz * 1e9).toBeCloseTo(h.dynamicW, 1);
    expect(NODE_CAPS.logic / 1e-15).toBeCloseTo(1.08, 9);
    expect(NODE_CAPS.memory / 1e-15).toBeCloseTo(0.36, 9);
    expect(NODE_CAPS.wired / 1e-15).toBeCloseTo(2.08, 9);
    const def = joulesRun({}).at(-1)!.state;
    expect(def.power).toBeGreaterThan(50);
    expect(def.power).toBeLessThan(150);
  });

  it('joules: CV² per cycle, half of it heat on each edge, and the chip’s power', () => {
    const f = joulesRun({ v: '1', c: '5e-16', f: '3000000000', alpha: '0.05' });
    const last = f.at(-1)!.state;
    expect(last.perCycle / 5e-16).toBeCloseTo(1, 12);
    expect(last.drawn / 1e-15).toBeCloseTo(1, 12);
    expect(last.heat / 1e-15).toBeCloseTo(1, 12);
    expect(last.power).toBeCloseTo(75, 9);
    expect(chipPower(0.5, 1e-14, 3e9, 0.1) * 4).toBeCloseTo(chipPower(1, 1e-14, 3e9, 0.1), 9);
    expect(predict(joulesScene, 'v', '0.5')).toEqual({ asked: 'half-v', right: '4' });
  });

  it('wire: the delay grows as the square of the length', () => {
    const one = wireRun(1), two = wireRun(2), quarter = wireRun(0.25);
    expect(one.r).toBeCloseTo(800, 6);
    expect(one.c).toBeCloseTo(200e-15, 20);
    expect(one.delay / (one.r * one.c)).toBeGreaterThan(0.36);
    expect(one.delay / (one.r * one.c)).toBeLessThan(0.42);
    expect(two.delay / one.delay).toBeCloseTo(4, 1);
    expect(one.delay / quarter.delay).toBeCloseTo(16, 0);
    expect(longWireRun({ len: '1' }).some((x) => x.focus === 'rx')).toBe(true);
    expect(predict(wireScene, 'len', '2')).toEqual({ asked: 'double-len', right: 'four' });
  });

  it('every scene autoplays, has a first touch and a card for every element it draws', () => {
    for (const sc of [electronsScene, fillScene, joulesScene, wireScene]) {
      expect(sc.autoplay, sc.id).toBe(true);
      expect(sc.firstTouch, sc.id).toBeTruthy();
      expect(sc.knobs?.some((k) => `knob-${k.id}` === sc.firstTouch), sc.id).toBe(true);
      for (const f of sc.run(Object.fromEntries((sc.knobs ?? []).map((k) => [k.id, k.default])), new Set())) {
        expect(f.caption.ru.length, `${sc.id} ${f.id}`).toBeGreaterThan(20);
        expect(f.caption.en.length, `${sc.id} ${f.id}`).toBeGreaterThan(20);
        if (f.focus) expect(sc.cards?.[f.focus], `${sc.id} ${f.id} focus ${f.focus}`).toBeTruthy();
      }
    }
    expect(M02_EXPLAINERS.map((e) => e.id)).toEqual(['arch.m02.electrons', 'arch.m02.fill', 'arch.m02.joules', 'arch.m02.wire']);
  });
});

describe('arch module 2: boards', () => {
  it('each board opens with a working circuit that does not yet meet its goal', () => {
    for (const b of [OHM_BOARD, KCL_BOARD, RC_BOARD, DIVIDER_BOARD, LAB_RC_BOARD]) {
      const run = runBoard(b.start, b.layout, b.transient);
      expect(run.s.converged, b.id).toBe(true);
      expect(run.s.shorts, b.id).toEqual([]);
      expect(goalsPass(b, b.start), b.id).toBe(false);
    }
  });

  it('reference solutions pass, near misses fail', () => {
    expect(goalsPass(OHM_BOARD, withPart(OHM_BOARD, 'r1', { value: 2500 }))).toBe(true);
    expect(goalsPass(OHM_BOARD, withPart(OHM_BOARD, 'r1', { value: 2700 }))).toBe(false);
    // 5 mA from 6 V: 3 kΩ gives 2 mA, so the second branch needs 3 mA, 2 kΩ.
    expect(goalsPass(KCL_BOARD, withPart(KCL_BOARD, 'r2', { value: 2000 }))).toBe(true);
    expect(goalsPass(RC_BOARD, withPart(RC_BOARD, 'r1', { value: 3600 }))).toBe(true);
    expect(goalsPass(RC_BOARD, withPart(RC_BOARD, 'r1', { value: 5000 }))).toBe(false);
    expect(goalsPass(DIVIDER_BOARD, withPart(DIVIDER_BOARD, 'r1', { value: 1750 }))).toBe(true);
    // Two resistors in series as the upper arm work too: the check reads voltages, not the layout.
    const split = [...withPart(DIVIDER_BOARD, 'w1', { to: 'A3' }), { id: 'rx', kind: 'resistor' as const, from: 'A3', to: 'A4', value: 750 }];
    expect(goalsPass(DIVIDER_BOARD, split)).toBe(true);
    const lab = withPart(LAB_RC_BOARD, 'sw1', { closed: true }).map((x) => (x.id === 'r1' ? { ...x, value: 2885 } : x));
    expect(goalsPass(LAB_RC_BOARD, lab)).toBe(true);
    expect(goalsPass(LAB_RC_BOARD, withPart(LAB_RC_BOARD, 'r1', { value: 2885 }))).toBe(false);
  });

  it('the exam’s divider tasks read the exam board’s facts', () => {
    const facts = (r1: number, r2: number) => {
      const parts = EXAM_BOARD.start.map((x) => (x.id === 'r1' ? { ...x, value: r1 } : x.id === 'r2' ? { ...x, value: r2 } : x));
      return boardFacts('bench', EXAM_BOARD.id, runBoard(parts, EXAM_BOARD.layout), EXAM_BOARD.layout);
    };
    const [v20, v15] = EXAM_DIVIDERS.map((t) => t.goals![0]);
    expect(v20.on).toBe('bench');
    expect(evaluateCheck(v20.check, facts(3000, 2000)).pass).toBe(true);
    expect(evaluateCheck(v15.check, facts(7000, 3000)).pass).toBe(true);
    expect(evaluateCheck(v15.check, facts(1000, 1000)).pass).toBe(false);
  });
});

describe('arch module 2: content', () => {
  it('the module is complete', () => {
    expect(M02_MODULE.title.ru).toBe('Модуль 2. Электричество, из которого сделаны вычисления');
    expect(M02_MODULE.lessons).toEqual(['arch.charge-voltage-current', 'arch.capacitor-rc', 'arch.switching-energy', 'arch.wires-are-slow', 'arch.m02.lab-circuits', 'arch.m02.final']);
    const introduced = M02_LESSONS.flatMap((l) => l.introduces).sort();
    expect(introduced).toEqual(M02_CONCEPTS.map((c) => c.id).sort());
    expect(introduced).toHaveLength(11);
    for (const l of M02_LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
      // Never more than two text sections in a row without something to do.
      let run = 0;
      for (const s of l.sections.filter((x) => !x.detail)) {
        run = s.kind === 'text' ? run + 1 : 0;
        expect(run, `${l.id} ${s.id}`).toBeLessThanOrEqual(2);
      }
    }
    expect(lintExam(EXAM_M02)).toEqual([]);
  });

  it('right answers are spread over the places on screen', () => {
    const want: Record<string, number> = { 'arch.m02.q-drift': 0, 'arch.m02.q-rc-swap': 1, 'arch.m02.q-freq': 2, 'arch.m02.q-wire-split': 0, 'arch.m02.f-drift': 1, 'arch.m02.f-rc': 2, 'arch.m02.f-wire': 0, 'arch.exam.m02.laptop': 3 };
    for (const q of M02_QUIZ) if (q.kind === 'mcq') expect(shuffle(q.options, q.id).findIndex((o) => o.correct), q.id).toBe(want[q.id]);
  });

  it('calculations take a comma or a point and agree with their formulas', async () => {
    const byId = new Map(M02_QUIZ.map((q) => [q.id, q]));
    const num = async (id: string, text: string) => (await checkAnswer((byId.get(id) as MathItem).spec!, text)).pass;
    expect(await num('arch.m02.q-ohm', '3')).toBe(true);
    expect(await num('arch.m02.q-kcl', '2,5')).toBe(true);
    expect(await num('arch.m02.q-kcl', '2.5')).toBe(true);
    expect(await num('arch.m02.q-rc', '0,69')).toBe(true);
    expect(await num('arch.m02.q-power', '121,5')).toBe(true);
    expect(await num('arch.m02.q-power', '2430')).toBe(false);
    expect(await num('arch.m02.q-wire-rc', '160')).toBe(true);
    expect(await num('arch.m02.f-power', '51,2')).toBe(true);
    expect(await num('arch.exam.m02.hc00-typ', '75')).toBe(true);
    expect(await num('arch.exam.m02.hc00-max', '250')).toBe(true);
    expect(POWER_L3).toBeCloseTo(121.5, 9);
    expect(POWER_FINAL).toBeCloseTo(51.2, 9);
    // The series circuit of the final quiz, on the solver.
    const series = runBoard([
      { id: 'b', kind: 'source', from: 'A1', to: 'C1', value: 10 },
      { id: 'am', kind: 'ammeter', from: 'A1', to: 'A2' },
      { id: 'r1', kind: 'resistor', from: 'A2', to: 'B2', value: 2000 },
      { id: 'r2', kind: 'resistor', from: 'B2', to: 'C1', value: 3000 },
    ], { cols: 3, rows: 3, ground: 'C1' });
    expect(series.s.i.am * 1000).toBeCloseTo(2, 6);
  });
});
