// @vitest-environment jsdom
// Module 8 of the course arch: a reference circuit passes every spec of the
// module, the chain of library chips DLATCH → DFF → REG4, CNT4, REGFILE8 is
// built from learner chips, a transparent latch fails the flip-flop task,
// the broken counter of the exam fails and its repair passes, the models
// compute with the real engine (the metastable latch settles by the seed,
// the traffic light of the palm model follows the spec, the overclocked
// register goes wrong above the calculated frequency), the clock steps view
// of the phone gives the spec's outputs, every scene frame keeps unique
// objects with cards, the exam has its pools and weights, and the Russian
// prose passes the style lint.

import { describe, expect, it, vi } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M08_CONCEPTS } from '../src/blocks/arch/m08/concepts';
import type { Engine8 } from '../src/blocks/arch/m08/engine';
import { EXAM_M08, FIX_EDITOR, MACHINES } from '../src/blocks/arch/m08/exam';
import { M08_EXPLAINERS, M08_LESSONS, M08_MODULE, M08_QUIZ } from '../src/blocks/arch/m08';
import * as L from '../src/blocks/arch/m08/lessons';
import * as S from '../src/blocks/arch/m08/logic-specs';
import { EDGE_AT, edgeRun, edgeScene, edgeWindow } from '../src/blocks/arch/m08/models/edge';
import { ADDER_PATH, overclockLimit, overclockRun, overclockScene, TCQ, TSU } from '../src/blocks/arch/m08/models/overclock';
import { palmRun, palmScene } from '../src/blocks/arch/m08/models/palm';
import { rsRun, rsScene } from '../src/blocks/arch/m08/models/rs';
import { sramRun, sramScene } from '../src/blocks/arch/m08/models/sram';
import { FINAL_IDS } from '../src/blocks/arch/m08/quiz';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { setLang } from '../src/core/i18n';
import type { Section } from '../src/core/types';
import { EventSim } from '../src/engine/logic/event';
import { flatten } from '../src/engine/logic/flatten';
import { SwitchSim } from '../src/engine/logic/switch';
import { saveLibraryChip } from '../src/engine/logic/storage';
import { mountLogicEditor } from '../src/engine/logic/editor/widget';
import { KINDS, outside, place } from '../src/engine/scene';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { libraryFile, mergeLibrary, promote } from '../src/engine/logic/library';
import { checkChip, selfCheck, type ChipSpec } from '../src/engine/logic/spec';
import type { CircuitFile } from '../src/engine/logic/types';
import { seqRows } from '../src/engine/logic/editor/seq';

const ENG: Engine8 = { flatten, EventSim, SwitchSim };
const SCENES = [rsScene(ENG), edgeScene(ENG), palmScene(ENG), sramScene(ENG), overclockScene(ENG)] as Scene<any>[];
const SPECS = new Map<string, ChipSpec>(S.LOGIC_SPECS.flatMap((s) => [[s.id, s] as [string, ChipSpec], ...(s.library ? [[s.library.chip, { ...s, id: s.library.chip }] as [string, ChipSpec]] : [])]));

/** Passes `file` against its spec and, if the spec feeds the library, returns the library file. */
function pass(file: CircuitFile, specId: string, libs: CircuitFile[] = []): CircuitFile | null {
  const merged = mergeLibrary(file, libs);
  const spec = SPECS.get(specId)!;
  const r = promote(merged, merged.main, spec, SPECS);
  expect(r.pass, `${specId}: ${JSON.stringify([r.error, r.violations, r.mismatch])}`).toBe(true);
  return spec.library ? libraryFile(merged, merged.main, spec.library.chip, spec.library.label) : null;
}

const fails = (file: CircuitFile, specId: string, libs: CircuitFile[] = []) => {
  const merged = mergeLibrary(file, libs);
  return promote(merged, merged.main, SPECS.get(specId)!, SPECS);
};

// ── reference circuits ──

export const DLATCH_NAND = () => circuit('dl', chipDef('dl', ['d', 'e'], ['q'], [part('n1', 'nand'), part('n2', 'nand'), part('n3', 'nand'), part('n4', 'nand')],
  'd n1.a; e n1.b; n1.y n2.a; e n2.b; n1.y n3.a; n4.y n3.b; n2.y n4.a; n3.y n4.b; n3.y q'));

export const DFF_OF_LATCHES = () => circuit('ff', chipDef('ff', ['d', 'clk'], ['q'], [part('i', 'not'), part('m', 'chip:DLATCH'), part('s', 'chip:DLATCH')],
  'clk i.a; d m.d; i.y m.e; m.q s.d; clk s.e; s.q q'));

const bits4 = (id: string) => part(id, 'split', { params: { parts: [1, 1, 1, 1] } });
const join4 = (id: string) => part(id, 'merge', { params: { parts: [1, 1, 1, 1] } });

export const REG4_OF_DFF = () => circuit('r4', chipDef('r4', ['d:4', 'we', 'clk'], ['q:4'], [part('f', 'dff', { width: 4 }), part('m', 'mux', { width: 4, inputs: 1 })],
  'f.q m.d0; d m.d1; we m.s; m.y f.d; clk f.clk; f.q q'));

/** The counter of the exam with the fault fixed: bit 2 toggles when q1·q0 = 1. */
export const CNT4_FIXED = () => {
  const f = structuredClone(S.BROKEN_COUNTER);
  const def = f.chips[0];
  def.wires = def.wires.map(([a, b]) => (a === 'sp.y1' && b === 'x2.b' ? ['a1.y', 'x2.b'] : [a, b]) as [string, string]);
  return f;
};

export const SEQ1011 = () => circuit('sq', chipDef('sq', ['x', 'clk'], ['y'], [part('h', 'dff', { width: 4 }), bits4('sp'), join4('mg'), part('n', 'not'), part('g', 'and', { inputs: 4 })],
  'clk h.clk; h.q sp.a; x mg.a0; sp.y0 mg.a1; sp.y1 mg.a2; sp.y2 mg.a3; mg.y h.d; sp.y3 g.a; sp.y2 n.a; n.y g.b; sp.y1 g.c; sp.y0 g.d; g.y y'));

export const REGFILE8 = () => circuit('rf', chipDef('rf', ['ra:3', 'rb:3', 'wa:3', 'wd:8', 'we', 'clk'], ['qa:8', 'qb:8'],
  [part('d', 'decoder', { inputs: 3, params: { en: true } }), ...Array.from({ length: 8 }, (_, k) => part(`r${k}`, 'dff', { width: 8, params: { en: true } })), part('ma', 'mux', { width: 8, inputs: 3 }), part('mb', 'mux', { width: 8, inputs: 3 })],
  [['wa', 'd.s'], ['we', 'd.en'], ['ra', 'ma.s'], ['rb', 'mb.s'], ['ma.y', 'qa'], ['mb.y', 'qb'], ...Array.from({ length: 8 }, (_, k) => [[`d.y${k}`, `r${k}.en`], ['wd', `r${k}.d`], ['clk', `r${k}.clk`], [`r${k}.q`, `ma.d${k}`], [`r${k}.q`, `mb.d${k}`]] as [string, string][]).flat()]));

/** The register file of the learner's chips: REG4 pairs for every register, DEC2 and MUX4/MUX2 chips for addresses. */
export const REGFILE8_OF_CHIPS = () => {
  const parts = [part('sw', 'split', { params: { parts: [2, 1] } }), part('da', 'chip:DEC2'), part('n2', 'not'), part('g', 'and', { inputs: 3 }), part('g2', 'and', { inputs: 3 }), part('sd', 'split', { params: { parts: [4, 4] } })];
  const wires: [string, string][] = [['wa', 'sw.a'], ['sw.y1', 'n2.a'], ['wd', 'sd.a']];
  // DEC2 takes the two low address bits as s0, s1.
  parts.push(part('s2', 'split', { params: { parts: [1, 1] } }));
  wires.push(['sw.y0', 's2.a'], ['s2.y0', 'da.s0'], ['s2.y1', 'da.s1']);
  for (let k = 0; k < 8; k++) {
    parts.push(part(`w${k}`, 'and', { inputs: 3 }), part(`lo${k}`, 'chip:REG4'), part(`hi${k}`, 'chip:REG4'), part(`j${k}`, 'merge', { params: { parts: [4, 4] } }));
    wires.push([`da.y${k & 3}`, `w${k}.a`], ['we', `w${k}.b`], [k < 4 ? 'n2.y' : 'sw.y1', `w${k}.c`]);
    for (const h of ['lo', 'hi']) wires.push([`w${k}.y`, `${h}${k}.we`], ['clk', `${h}${k}.clk`], [h === 'lo' ? 'sd.y0' : 'sd.y1', `${h}${k}.d`]);
    wires.push([`lo${k}.q`, `j${k}.a0`], [`hi${k}.q`, `j${k}.a1`]);
  }
  for (const [port, sel] of [['qa', 'ra'], ['qb', 'rb']]) {
    parts.push(part(`m${port}`, 'mux', { width: 8, inputs: 3 }));
    wires.push([sel, `m${port}.s`], [`m${port}.y`, port]);
    for (let k = 0; k < 8; k++) wires.push([`j${k}.y`, `m${port}.d${k}`]);
  }
  return circuit('rf', chipDef('rf', ['ra:3', 'rb:3', 'wa:3', 'wd:8', 'we', 'clk'], ['qa:8', 'qb:8'], parts.filter((p) => !['g', 'g2'].includes(p.id)), wires));
};

export const SRAM_DONE = () => {
  const f = structuredClone(S.SRAM_START);
  const def = f.chips[0];
  def.parts.push(part('p1', 'pmos'), part('n1', 'nmos'), part('p2', 'pmos'), part('n2', 'nmos'));
  def.wires.push(...`qb p1.g; qb n1.g; vdd.y p1.a; p1.b q; q n1.a; n1.b gnd.y; q p2.g; q n2.g; vdd.y p2.a; p2.b qb; qb n2.a; n2.b gnd.y`.split(';').map((w) => w.trim().split(' ') as [string, string]));
  return f;
};

/** The traffic light of gates: phase bits p0 (yellow) and p1 (walk), timer t1 t0, request r. */
export const TRAFFIC_GATES = () => circuit('tl', chipDef('tl', ['btn', 'clk'], ['cg', 'cy', 'cr', 'walk'], [
  ...['p0', 'p1', 't0', 't1', 'r'].map((id) => part(id, 'dff')),
  part('np0', 'not'), part('np1', 'not'), part('G', 'and'), part('rb', 'or'),
  part('eg', 'and', { inputs: 3 }), part('ey', 'and'), part('ew', 'and', { inputs: 3 }), part('adv', 'or', { inputs: 3 }), part('nadv', 'not'),
  part('a1', 'and'), part('a2', 'and'), part('o1', 'or'), part('a3', 'and'), part('a4', 'and'), part('o2', 'or'),
  part('nt0', 'not'), part('gt1', 'and'), part('ngt1', 'not'), part('t0n', 'and', { inputs: 3 }), part('x', 'xor'), part('t1n', 'and'), part('rn', 'and', { inputs: 3 }),
], `clk p0.clk; clk p1.clk; clk t0.clk; clk t1.clk; clk r.clk
   p0.q np0.a; p1.q np1.a; np0.y G.a; np1.y G.b; r.q rb.a; btn rb.b
   G.y eg.a; t1.q eg.b; rb.y eg.c; p0.q ey.a; t0.q ey.b; p1.q ew.a; t1.q ew.b; t0.q ew.c
   eg.y adv.a; ey.y adv.b; ew.y adv.c; adv.y nadv.a
   adv.y a1.a; G.y a1.b; nadv.y a2.a; p0.q a2.b; a1.y o1.a; a2.y o1.b; o1.y p0.d
   adv.y a3.a; p0.q a3.b; nadv.y a4.a; p1.q a4.b; a3.y o2.a; a4.y o2.b; o2.y p1.d
   t0.q nt0.a; G.y gt1.a; t1.q gt1.b; gt1.y ngt1.a; nadv.y t0n.a; nt0.y t0n.b; ngt1.y t0n.c; t0n.y t0.d
   t1.q x.a; t0.q x.b; nadv.y t1n.a; x.y t1n.b; t1n.y t1.d
   G.y rn.a; nadv.y rn.b; rb.y rn.c; rn.y r.d
   G.y cg; p0.q cy; p1.q cr; p1.q walk`));

export const LOCK = () => {
  // State s1 s0: 0 start, 1 after a, 2 after a b, 3 open.
  // a·¬b → 1; b·¬a → s=1 → 2, s=2 → 3, else 0; a·b → 0; none → keep.
  return circuit('lk', chipDef('lk', ['a', 'b', 'clk'], ['open'], [
    part('s0', 'dff'), part('s1', 'dff'), part('na', 'not'), part('nb', 'not'), part('n0', 'not'), part('n1', 'not'),
    part('oa', 'and'), part('ob', 'and'), part('none', 'and'),
    part('k0', 'and'), part('k1', 'and'), part('b1', 'and', { inputs: 3 }), part('b2', 'and', { inputs: 3 }), part('b3', 'and', { inputs: 3 }),
    part('d0', 'or', { inputs: 3 }), part('d1', 'or', { inputs: 3 }), part('op', 'and'),
  ], `clk s0.clk; clk s1.clk; a na.a; b nb.a; s0.q n0.a; s1.q n1.a
     a oa.a; nb.y oa.b; b ob.a; na.y ob.b; na.y none.a; nb.y none.b
     none.y k0.a; s0.q k0.b; none.y k1.a; s1.q k1.b
     ob.y b1.a; s0.q b1.b; n1.y b1.c
     ob.y b2.a; n0.y b2.b; s1.q b2.c
     ob.y b3.a; s0.q b3.b; s1.q b3.c
     oa.y d0.a; k0.y d0.b; b2.y d0.c; d0.y s0.d
     b1.y d1.a; b2.y d1.b; k1.y d1.c; d1.y s1.d
     s0.q op.a; s1.q op.b; op.y open`));
};

describe('the specs of the module', () => {
  it('every spec agrees with its own reference model', () => {
    for (const s of S.LOGIC_SPECS) expect(selfCheck(s), s.id).toBe(true);
  });

  it('the chain DLATCH → DFF → REG4 → REGFILE8 and CNT4 is built from learner chips', () => {
    const DLATCH = pass(DLATCH_NAND(), 'arch.m08.dlatch')!;
    const DFF = pass(DFF_OF_LATCHES(), 'arch.m08.dff', [DLATCH])!;
    const REG4 = pass(REG4_OF_DFF(), 'arch.m08.reg4', [DFF])!;
    const CNT4 = pass(CNT4_FIXED(), 'arch.m08.cnt4')!;
    pass(SEQ1011(), 'arch.m08.seq1011');
    const RF = pass(REGFILE8(), 'arch.m08.regfile8')!;
    expect([DLATCH, DFF, REG4, CNT4, RF].map((f) => f.main)).toEqual(['DLATCH', 'DFF', 'REG4', 'CNT4', 'REGFILE8']);
  }, 60_000);

  it('a latch open on the high clock fails the flip-flop task at the step that changes d while the clock is high', () => {
    const DLATCH = pass(DLATCH_NAND(), 'arch.m08.dlatch')!;
    const r = fails(circuit('ff', chipDef('ff', ['d', 'clk'], ['q'], [part('s', 'chip:DLATCH')], 'd s.d; clk s.e; s.q q')), 'arch.m08.dff', [DLATCH]);
    expect(r.pass).toBe(false);
    expect(r.mismatch).toBeTruthy();
  });

  it('the SRAM cell of transistors passes in switch mode, and the traffic light of gates passes all ten scenarios', () => {
    pass(SRAM_DONE(), 'arch.m08.sram');
    pass(TRAFFIC_GATES(), 'arch.m08.traffic');
    pass(LOCK(), 'arch.m08.x.lock');
    expect(S.trafficSpec.tests!.sequences).toHaveLength(10);
  }, 60_000);

  it('the ROM traffic light of the demo behaves as the spec', () => {
    const f = circuit('traffic', S.trafficRomChip);
    const r = checkChip(f, 'traffic', S.trafficSpec);
    expect(r.mismatch, JSON.stringify(r.mismatch)).toBeUndefined();
    expect(r.passed).toBe(r.total);
  });

  it('the broken counter of the exam fails, and the fix of one wire passes', () => {
    const r = fails(structuredClone(S.BROKEN_COUNTER), 'arch.m08.x.cnt-fix');
    expect(r.pass).toBe(false);
    pass(CNT4_FIXED(), 'arch.m08.x.cnt-fix');
  });
});

describe('the clock steps view of the phone', () => {
  it('gives the spec outputs step by step, including the change while the clock is high', () => {
    const rows = seqRows(S.dffSpec, S.dffSpec.tests!.sequences![1]);
    expect(rows.map((r) => r.outputs.q)).toEqual([1, 0, 1, 1, 1]);
    const cnt = seqRows(S.cnt4Spec, S.cnt4Spec.tests!.sequences![1]);
    expect(cnt.map((r) => r.outputs.q)).toEqual([1, 2, 3, 0, 1, 2, 0, 0, 1]);
    const dl = seqRows(S.dlatchSpec, S.dlatchSpec.tests!.sequences![0]);
    expect(dl.map((r) => r.outputs.q)).toEqual([1, 0, 1, 1, 1, 1, 1, 0, 0, 0]);
  });
});

function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    if (k.hidden) continue;
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0];
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  out.push({ p: { ...base, act: 'both', seed: 4, dt: 0, period: 9, skew: 4, op: 'read', init: true, press: 'late' }, b: new Set() });
  return out;
}

describe('the facts of the models', () => {
  it('the SR latch is set and reset by pulses, and after a simultaneous release it swings and settles on the side of the push', () => {
    expect(rsRun(ENG, 'set').v.q.at(-1)).toBe(1);
    expect(rsRun(ENG, 'reset').v.q.at(-1)).toBe(0);
    const ends = new Set<number>();
    for (let seed = 1; seed <= 6; seed++) {
      const r = rsRun(ENG, 'both', seed);
      expect(r.osc, `seed ${seed}`).not.toBeNull();
      expect(r.v.q.at(-1), `seed ${seed}`).toBe(r.push!.side === 'q' ? 0 : 1);
      expect(r.v.qb.at(-1)).toBe(r.v.q.at(-1)! ^ 1);
      ends.add(r.v.q.at(-1)!);
    }
    expect([...ends].sort()).toEqual([0, 1]);
  });

  it('the flip-flop of nine gates stores a change before the edge, keeps the old value after it and swings when they coincide', () => {
    const w = edgeWindow(ENG);
    expect(w.join(' ')).toBe('ok ok ok ok ok ok bad old old old old');
    expect(edgeRun(ENG, 0).outcome).toBe('bad');
    expect(edgeRun(ENG, -1).v.q[EDGE_AT + 5]).toBe(1);
  });

  it('the palm model follows the traffic light spec clock by clock', () => {
    for (const press of ['none', 'early', 'late', 'yellow']) {
      let st = 0;
      for (const s of palmRun(ENG, press)) {
        expect(s.cur, press).toBe(st);
        st = S.trafficNext(st, s.btn);
        expect(s.next, press).toBe(st);
      }
    }
    expect(palmRun(ENG, 'late')[5].next & 3).toBe(1);
  });

  it('the SRAM cell is written through the strong access switches and read without change at the level of transistors', () => {
    for (const init of [0, 1]) {
      expect(sramRun(ENG, 'write1', init).at(-1)!.v.q).toBe(1);
      expect(sramRun(ENG, 'write0', init).at(-1)!.v.q).toBe(0);
      const r = sramRun(ENG, 'read', init);
      const sense = r.find((f) => f.note === 'sense')!;
      expect([sense.v.bl, sense.v.blb]).toEqual(init ? [1, 0] : [0, 1]);
      expect(r.at(-1)!.v.q).toBe(init);
    }
  });

  it('the overclocked circuit goes wrong exactly below the calculated period, skew helps a little and breaks it from 4 ns', () => {
    expect(TCQ + ADDER_PATH + TSU).toBe(10);
    expect(overclockLimit(ENG, 0)).toBe(10);
    expect(overclockRun(ENG, 9, 0).ok).toBe(false);
    expect(overclockRun(ENG, 12, 0).edges.map((e) => e.got)).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
    expect(overclockLimit(ENG, 2)!).toBeLessThan(10);
    expect(overclockLimit(ENG, 3)).not.toBeNull();
    for (const s of [4, 5, 6]) expect(overclockLimit(ENG, s), `skew ${s}`).toBeNull();
  }, 60_000);
});

describe('the editor widget with the learner’s library', () => {
  const ctx = () => ({ level: 'beginner' as const, lessonId: 'arch.flip-flop-clock', sectionId: 'dff', complete: vi.fn(), record: vi.fn(), openDoc: vi.fn() });
  const flush = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

  it('offers DLATCH in the palette of the flip-flop task once it has passed, and shows the clock steps tab', async () => {
    setLang('ru');
    const DLATCH = pass(DLATCH_NAND(), 'arch.m08.dlatch')!;
    await saveLibraryChip('arch', DLATCH);
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLogicEditor(root, L.DFF_EDITOR, ctx());
    await flush();
    [...root.querySelectorAll<HTMLButtonElement>('.le-capbtns button')].find((b) => b.textContent === 'Собрать самому')!.click();
    await flush();
    const items = [...root.querySelectorAll<HTMLButtonElement>('.le-pal-item')].map((b) => b.textContent ?? '');
    expect(items.some((x) => x.includes('DLATCH')), items.join(' | ')).toBe(true);
    const tabs = [...root.querySelectorAll<HTMLButtonElement>('.le-tab')].map((b) => b.textContent);
    expect(tabs).toContain('Такты');
    m.dispose();
    root.remove();
  });
});

describe('the scenes', () => {
  for (const s of SCENES) {
    it(`${s.id}: opens in motion with a guided first touch, and every frame keeps unique objects with cards inside the drawing`, () => {
      expect(s.autoplay).toBe(true);
      expect(s.firstTouch).toBeTruthy();
      for (const { p, b } of states(s)) {
        for (const f of s.run(p, b) as Frame<any>[]) {
          for (const narrow of [false, true]) {
            const objs = s.objects!(f, { narrow, animate: false, focus: f.focus, p });
            expect(objs.length, `${s.id} ${f.id}`).toBeGreaterThan(2);
            const keys = objs.map((o) => o.key);
            expect(keys.filter((k, i) => keys.indexOf(k) !== i), `${s.id} ${f.id} duplicate keys`).toEqual([]);
            expect(outside(place(objs, KINDS), KINDS, s.size(narrow), 2), `${s.id} ${f.id} narrow=${narrow}`).toEqual([]);
            for (const o of objs) expect(o.card && s.cards[o.card], `${s.id} ${f.id} card of ${o.key}`).toBeTruthy();
          }
        }
      }
    }, 60_000);
  }

  it('the module registers its five models', () => {
    expect(M08_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its lessons and its exam', () => {
    expect(M08_MODULE.title.ru).toBe('Модуль 8. Память из обратной связи: триггеры, такт, автоматы');
    expect(M08_MODULE.lessons).toEqual(['arch.feedback-latch', 'arch.flip-flop-clock', 'arch.registers-counters', 'arch.fsm', 'arch.register-file-memory', 'arch.sram-cell', 'arch.max-clock', 'arch.m08.lab-traffic', 'arch.m08.final']);
    expect(M08_MODULE.exam).toBe(EXAM_M08.id);
  });

  it('introduces the sixteen concepts of module 8 once each', () => {
    const intro = M08_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M08_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(16);
  });

  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M08_LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
      expect(l.sources?.ru.length, l.id).toBeGreaterThan(0);
      let run = 0;
      for (const s of l.sections as Section[]) {
        run = s.kind === 'text' && s.role !== 'howto' ? run + 1 : 0;
        expect(run, `${l.id}/${s.id}`).toBeLessThanOrEqual(2);
      }
    }
  });

  it('every model has a howto and a caption, every quiz id exists, and every build task has a running demo, a phone path and a module spec', () => {
    const quiz = new Set(M08_QUIZ.map((q) => q.id));
    const specs = new Set(S.LOGIC_SPECS.map((s) => s.id));
    const demos = new Set(S.LOGIC_DEMOS.map((d) => d.id));
    let editors = 0;
    for (const l of M08_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'logic.editor') {
          editors++;
          const p = s.props as { spec: string; demo?: string; phoneTask?: string };
          expect(specs.has(p.spec), p.spec).toBe(true);
          expect(p.phoneTask, p.spec).toBe('sequence');
          expect(demos.has(p.demo!), p.spec).toBe(true);
        }
      }
    expect(editors).toBe(8);
    expect(FINAL_IDS).toHaveLength(5);
  });
});

describe('the exam', () => {
  it('draws one of three machines (critical), gives the beyond task 10 % and wires every real task to an editor', () => {
    const fsm = EXAM_M08.tasks.filter((x) => x.pool === 'fsm');
    expect(fsm).toHaveLength(3);
    expect(fsm.every((x) => x.critical)).toBe(true);
    const drawn = [fsm[0], ...EXAM_M08.tasks.filter((x) => !x.pool)];
    expect(drawn.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(drawn.find((x) => x.beyond)!.weight).toBe(10);
    const editors = (EXAM_M08.inTab!.props as { editors: Record<string, { id: string; spec: string }> }).editors;
    for (const m of MACHINES) expect(editors[`fsm-${m.id}`].spec).toBe(m.editor.spec);
    expect(editors.fix.id).toBe(FIX_EDITOR.id);
    for (const x of EXAM_M08.tasks) if (x.kind === 'real') for (const g of (x.real!.goals ?? [])) expect(Object.values(editors).some((e) => e.id === g.on), g.on).toBe(true);
    expect(EXAM_M08.explain).toHaveLength(2);
  });
});

describe('the Russian prose', () => {
  it('passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of SCENES) {
      for (const { p, b } of states(s)) for (const f of s.run(p, b) as Frame<any>[]) lint(`${s.id}/${f.id}`, f.caption.ru);
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
    }
    for (const l of M08_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
        if (s.kind === 'widget') lint(`${l.id}/${s.id}/task`, (s.props as { task?: { ru: string } }).task?.ru);
      }
    }
    for (const c of M08_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of M08_QUIZ) lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
    for (const x of EXAM_M08.tasks) if (x.kind === 'real') { lint(x.id, x.real!.solution?.ru); lint(x.id, x.real!.prompt.ru); }
    lint('exam', EXAM_M08.intro.ru);
    if (findings.length) console.log('LINT\n' + findings.join('\n'));
    expect(findings).toEqual([]);
  });
});
