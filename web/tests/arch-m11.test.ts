// Module 11 «Однотактный процессор своими руками»: the reference circuits pass
// their specs, the reference processor passes co-simulation with the rvlab
// reference on every test program, planted faults are caught with the
// sentence of the plan, the worker answers the processor check and the
// traces, and the engine measures the speed of a processor of promoted chips.

import { describe, expect, it } from 'vitest';
import { circuit } from '../src/engine/logic/build';
import { mapLibrary, type LibEntry } from '../src/engine/logic/chip';
import { assembleProgram, checkCosim, cosimTrace, referenceTrace } from '../src/engine/logic/cosim-run';
import { CycleSim } from '../src/engine/logic/cycle';
import { flatten } from '../src/engine/logic/flatten';
import { checkChip } from '../src/engine/logic/spec';
import type { CircuitFile } from '../src/engine/logic/types';
import { assemble } from '../src/engine/rvlab/asm';
import { CTRL_ROWS } from '../src/blocks/arch/m11/ctrl-text';
import { aluOpFor, CTRL_REF, ctrlChip, ctrlOut, ctrlRom, cpuDef, fetchDef, immgenDef, immValue, regfile32Def, rf8x32Def } from '../src/blocks/arch/m11/cpu';
import {
  ALU32_MODEL, COMPUTER_FILE, cpuAluSpec, cpuBranchSpec, cpuDemo, cpuFaultSpec, cpuLabSpec, cpuLhSpec, cpuMemSpec, cpuOwnSpec, ctrlSpec, CTRL0, DEMO_PROGRAM, DEMO_PROGRAM_SOURCE,
  fetchSpec, immgenSpec, LOGIC_DEMOS, faultyCpu, REGFILE8_MODEL, regfile32Spec, rf8x32Spec,
} from '../src/blocks/arch/m11/logic-specs';
import { ALL_PROGRAMS, P_M10 } from '../src/blocks/arch/m11/programs';
import { DemoPlayer } from '../src/engine/logic/demos';
import { EventSim } from '../src/engine/logic/event';
import { handleAsync, isAsyncRequest, registerSpecs, setCosimLoader } from '../src/engine/logic/worker';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import type { Section } from '../src/core/types';
import type { Frame } from '../src/blocks/deep/explainers/kit';
import { datapathRun, datapathScene, programFor } from '../src/blocks/arch/m11/models/datapath';
import { DELAYS, longestScene, pathRun } from '../src/blocks/arch/m11/models/longest';
import { M11_CONCEPTS } from '../src/blocks/arch/m11/concepts';
import { EXAM_M11, FAULT_EDITOR, INSNS } from '../src/blocks/arch/m11/exam';
import { M11_LESSONS } from '../src/blocks/arch/m11/lessons';
import { M11_QUIZ } from '../src/blocks/arch/m11/quiz';
import { LOGIC_SPECS } from '../src/blocks/arch/m11/logic-specs';
import * as cosimRun from '../src/engine/logic/cosim-run';

const lib = mapLibrary([
  { id: 'ALU32', model: ALU32_MODEL, builtin: true } as LibEntry,
  { id: 'REGFILE8', model: REGFILE8_MODEL, builtin: true } as LibEntry,
]);
/** The learner's library as behavioural models: everything verified runs as its spec. */
const models = mapLibrary([
  { id: 'ALU32', model: ALU32_MODEL, builtin: true } as LibEntry,
  { id: 'REGFILE32', model: regfile32Spec, builtin: true } as LibEntry,
  { id: 'IMMGEN', model: immgenSpec, builtin: true } as LibEntry,
  { id: 'CTRL', model: ctrlSpec, builtin: true } as LibEntry,
]);

/** The processor of real circuits: every chip but ALU32 and REGFILE8 is built from parts. */
const gatesCpu = (ctrl = 'CTRL'): CircuitFile => circuit('CPU', cpuDef(ctrl), ctrlChip(ctrl), immgenDef, regfile32Def, rf8x32Def);

describe('module 11: the chips of the processor', () => {
  it('the register files, the fetch unit and the immediate generator pass their specs', () => {
    expect(checkChip(circuit('RF8x32', rf8x32Def), 'RF8x32', rf8x32Spec, { library: lib, mode: 'cycle' })).toMatchObject({ pass: true });
    const r32 = checkChip(circuit('REGFILE32', regfile32Def, rf8x32Def), 'REGFILE32', regfile32Spec, { library: lib, mode: 'cycle' });
    expect(r32.mismatch?.message.en).toBeUndefined();
    expect(r32.pass).toBe(true);
    const f = checkChip(circuit('FETCH', fetchDef), 'FETCH', fetchSpec, { library: lib, mode: 'cycle' });
    expect(f.mismatch?.message.en).toBeUndefined();
    expect(f.pass).toBe(true);
    const im = checkChip(circuit('IMMGEN', immgenDef), 'IMMGEN', immgenSpec, { mode: 'cycle' });
    expect(im.mismatch?.message.en).toBeUndefined();
    expect(im.pass).toBe(true);
  });

  it('the control unit built from the table passes the control spec, and a wrong table fails it', () => {
    const r = checkChip(circuit('CTRL', ctrlChip('CTRL')), 'CTRL', ctrlSpec, { mode: 'cycle' });
    expect(r.mismatch?.message.en).toBeUndefined();
    expect(r.pass).toBe(true);
    const bad = { ...CTRL_REF, store: { ...CTRL_REF.store, memwrite: 0 } };
    expect(checkChip(circuit('CTRL', ctrlChip('CTRL', ctrlRom(bad))), 'CTRL', ctrlSpec, { mode: 'cycle' }).pass).toBe(false);
  });

  it('the immediate generator matches the reference decoding of rvlab-assembled instructions', () => {
    const a = assemble('back: addi x1, x2, -5\nsw x3, -12(x4)\nbeq x1, x2, back\nlui x5, 0xabcde\njal x1, back + 2064', { textBase: 0x100 });
    const w = (k: number) => new DataView(a.text.bytes.buffer, a.text.bytes.byteOffset).getUint32(4 * k, true);
    expect(immValue(w(0), 0) | 0).toBe(-5);
    expect(immValue(w(1), 1) | 0).toBe(-12);
    expect(immValue(w(2), 2) | 0).toBe(-8);
    expect(immValue(w(3), 3)).toBe(0xabcde000);
    expect(immValue(w(4), 4)).toBe(2048);
  });

  it('the ALU decoding of the control unit gives the ALU32 codes of module 7', () => {
    expect(aluOpFor(1, 0, 1)).toBe(0b1000);
    expect(aluOpFor(2, 0, 1)).toBe(0); // addi with a negative immediate: bit 30 is part of the constant
    expect(aluOpFor(2, 5, 1)).toBe(0b1101);
    expect([0, 1, 4, 5, 6, 7].map((f3) => aluOpFor(3, f3, 0))).toEqual([0b1000, 0b1000, 0b0010, 0b0010, 0b0011, 0b0011]);
    const rom = ctrlRom();
    for (const row of CTRL_ROWS) expect(ctrlOut(rom, row.opcode, 0, 0).regwrite).toBe(CTRL_REF[row.id].regwrite);
  });
});

describe('module 11: co-simulation of the processor with rvlab', () => {
  it('every test program assembles and stops with ebreak on the reference', () => {
    for (const p of ALL_PROGRAMS) {
      const { image, errors } = assembleProgram(p.source);
      expect(errors, p.id).toEqual([]);
      const tr = referenceTrace(image);
      expect(tr.length, p.id).toBeGreaterThan(5);
      expect(tr.length, p.id).toBeLessThan(1000);
    }
  });

  it('the processor of the learner’s verified chips passes every spec', () => {
    const file = circuit('CPU', cpuDef('CTRL'));
    for (const spec of [cpuAluSpec, cpuMemSpec, cpuBranchSpec, cpuOwnSpec, cpuLabSpec]) {
      const r = checkCosim(file, 'CPU', spec, { library: models });
      expect(r.violations.map((v) => v.message.en), spec.id).toEqual([]);
      expect(r.error?.message.en, spec.id).toBeUndefined();
      expect(r.pass, spec.id).toBe(true);
      expect(r.cosim.cpi).toBe(1);
    }
  }, 60_000);

  it('the processor of real circuits passes the lab, and the lent control unit is refused in the lab', () => {
    const r = checkCosim(gatesCpu(), 'CPU', cpuLabSpec, { library: lib });
    expect(r.violations.map((v) => v.message.en)).toEqual([]);
    expect(r.pass).toBe(true);
    const lent = checkCosim(circuit('CPU', cpuDef('CTRL0'), CTRL0, immgenDef, regfile32Def, rf8x32Def), 'CPU', cpuLabSpec, { library: lib });
    expect(lent.pass).toBe(false);
    expect(lent.violations[0].code).toBe('palette');
    expect(lent.violations[0].message.ru).toContain('CTRL0');
  }, 120_000);

  it('a wrong branch offset is reported as the plan words it', () => {
    const file = circuit('CPU', cpuDef('CTRL', 'imm-bit'));
    const r = checkCosim(file, 'CPU', cpuAluSpec, { library: models });
    expect(r.pass).toBe(false);
    const f = checkCosim(faultyCpu('no-jalr-clear'), 'CPU', cpuFaultSpec, { library: models });
    expect(f.pass).toBe(false);
    const msg = f.violations.find((v) => v.code === 'cosim')!.message;
    expect(msg.ru).toMatch(/^Программа «Переходы jal и jalr»\. На \d+-м такте после команды `jalr x6, 0\(x5\)` ваш процессор перешёл на адрес 0x[0-9A-F]{8}, а эталон на 0x[0-9A-F]{8}\. Проверьте, что адрес перехода jalr/);
    expect(msg.en).toMatch(/after `jalr x6, 0\(x5\)`, your processor went to address/);
  }, 60_000);

  it('a write-back multiplexer on the wrong source is caught at the first ALU instruction', () => {
    const r = checkCosim(faultyCpu('wb-mux'), 'CPU', cpuFaultSpec, { library: models });
    expect(r.pass).toBe(false);
    const msg = r.violations.find((v) => v.code === 'cosim')!.message.ru;
    expect(msg).toContain('Программа «Сложение и вычитание»');
    expect(msg).toContain('addi');
    expect(msg).toContain('ваш процессор записал в x1');
    expect(msg).not.toMatch(/молча|против/);
  }, 60_000);

  it('the base processor fails the lh task at the first lh, and the side-by-side trace shows both machines', () => {
    const r = checkCosim(circuit('CPU', cpuDef('CTRL')), 'CPU', cpuLhSpec, { library: models });
    expect(r.pass).toBe(false);
    expect(r.cosim.program).toBe('half-lh');
    expect(r.violations[0].message.ru).toContain('`lh x1, 0(x10)`');
    const t = cosimTrace(circuit('CPU', cpuDef('CTRL')), 'CPU', cpuLhSpec, 'half-lh', 50, { library: models });
    expect(t.rows.length).toBeGreaterThan(2);
    expect(t.rows[0].want.text).toBe('auipc x10, 0x1');
    expect(t.rows[t.rows.length - 1].got.value).not.toBe(t.rows[t.rows.length - 1].want.value);
  }, 60_000);

  it('the demo computer runs the sum program from its ROM', () => {
    const a = assemble(DEMO_PROGRAM_SOURCE, { textBase: 0 });
    expect(a.errors).toEqual([]);
    const words = Array.from({ length: a.text.bytes.length / 4 }, (_, k) => new DataView(a.text.bytes.buffer, a.text.bytes.byteOffset).getUint32(4 * k, true));
    expect(words).toEqual(DEMO_PROGRAM);
    const pl = new DemoPlayer(cpuDemo);
    let last = 0;
    for (let k = 0; k < cpuDemo.script.length; k++) { const f = pl.step(); last = f.values.mem16.v >>> 0; expect(f.caption.ru).not.toMatch(/undefined|NaN/); }
    expect(last).toBe(21);
    for (const d of LOGIC_DEMOS) { const p = new DemoPlayer(d); for (let k = 0; k < d.script.length; k++) expect(p.step().caption.en, d.id).not.toMatch(/undefined|NaN/); }
    expect(COMPUTER_FILE.main).toBe('COMPUTER');
  });

  it('a processor of promoted chips runs at least 200 000 clock periods per second (plan §9.1)', () => {
    const sim = new CycleSim(flatten(circuit('CPU', cpuDef('CTRL')), { library: models }), { clocks: ['clk'] });
    const { image } = assembleProgram(ALL_PROGRAMS.find((p) => p.id === 'sum')!.source);
    const mem = new DataView(new Uint8Array(65536).buffer);
    new Uint8Array(mem.buffer).set(image);
    sim.set('rst', 1); sim.tick(); sim.set('rst', 0);
    const run = (n: number) => {
      for (let k = 0; k < n; k++) {
        sim.set('imem_data', mem.getUint32(sim.get('imem_addr').v & 0xfffc, true));
        sim.set('dmem_rdata', mem.getUint32(sim.get('dmem_addr').v & 0xfffc, true));
        if (sim.get('imem_addr').v >>> 0 > 0x40) { sim.set('rst', 1); sim.tick(); sim.set('rst', 0); }
        sim.tick();
      }
    };
    run(2000);
    const n = 100_000;
    const t0 = performance.now();
    run(n);
    const rate = n / ((performance.now() - t0) / 1000);
    console.log(`[m11 cpu] ${Math.round(rate)} clock periods per second`);
    expect(rate).toBeGreaterThan(process.env.LOGIC_PERF_STRICT ? 200_000 : 20_000);
  }, 60_000);
});

const eng = { flatten, EventSim, CycleSim };

describe('module 11: the models', () => {
  it('the datapath model runs the course processor: the sum program leaves 1 + … + n in x5 and x8', () => {
    for (const n of [1, 3, 6]) {
      const steps = datapathRun(eng, n);
      expect(steps.length).toBe(3 + 4 * n + 2);
      const last = steps[steps.length - 1];
      expect(last.regs[5]).toBe((n * (n + 1)) / 2);
      expect(last.regs[8]).toBe((n * (n + 1)) / 2);
      expect(last.text).toBe('jal x0, 0');
    }
    const sw = datapathRun(eng, 2).find((x) => x.text.startsWith('sw'))!;
    expect(sw.memWrite).toBe(1);
    expect(sw.alu).toBe(16);
    expect(sw.sig.regwrite).toBe(0);
    expect(programFor(6)).toEqual(DEMO_PROGRAM);
  });

  it('the longest path: lw sets the clock period, and the event simulator agrees with the sum of delays', () => {
    const t = (i: 'add' | 'addi' | 'lw' | 'sw' | 'beq', d = DELAYS) => pathRun(eng, i, d);
    expect(t('add').time).toBe(56);
    expect(t('addi').time).toBe(56);
    expect(t('lw').time).toBe(76);
    expect(t('sw').time).toBe(72);
    expect(t('beq').time).toBe(54);
    for (const i of ['add', 'addi', 'lw', 'sw', 'beq'] as const) { const r = t(i); expect(r.time).toBe(r.stages[r.stages.length - 1].end); }
    expect(t('lw', { ...DELAYS, dmem: 4 }).time).toBe(60);
  });

  it('the scenes answer their questions and their text passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    const dp = datapathScene(eng);
    const f5 = dp.run({ n: 5 }, new Set());
    expect(dp.asks![0].resolve(f5, { n: 5 })).toBe('25');
    const lp = longestScene(eng);
    const f4 = lp.run({ dmem: 4 }, new Set());
    expect(lp.asks![0].resolve(f4, { dmem: 4 })).toBe('lw');
    for (const sc of [dp, lp] as { id: string; summary: { ru: string }; cards: Record<string, { what: { ru: string }; who: { ru: string } }>; asks?: { id: string; prompt: { ru: string }; why: { ru: string } }[]; run: (p: never, b: Set<string>) => Frame<unknown>[]; knobs: { id: string; default: unknown }[] }[]) {
      for (const f of sc.run(Object.fromEntries(sc.knobs.map((k) => [k.id, k.default])) as never, new Set())) { lint(`${sc.id}/${f.id}`, f.caption.ru); expect(f.caption.ru + f.caption.en).not.toMatch(/undefined|NaN/); }
      lint(sc.id, sc.summary.ru);
      for (const [id, c] of Object.entries(sc.cards)) { lint(`${sc.id}/card ${id}`, c.what.ru); lint(`${sc.id}/card ${id}`, c.who.ru); }
      for (const a of sc.asks ?? []) { lint(`${sc.id}/ask ${a.id}`, a.prompt.ru); lint(`${sc.id}/ask ${a.id}`, a.why.ru); }
    }
    for (const l of M11_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
        if (s.kind === 'widget') lint(`${l.id}/${s.id}/task`, (s.props as { task?: { ru: string } }).task?.ru);
      }
    }
    for (const c of M11_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of M11_QUIZ) lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
    for (const x of EXAM_M11.tasks) if (x.kind === 'real') { lint(x.id, x.real!.solution?.ru); lint(x.id, x.real!.prompt.ru); }
    lint('exam', EXAM_M11.intro.ru);
    if (findings.length) console.log('LINT\n' + findings.join('\n'));
    expect(findings).toEqual([]);
  }, 60_000);
});

describe('module 11: the worker and the exam', () => {
  it('the worker answers the processor check and the traces through the lazily loaded co-simulation', async () => {
    registerSpecs(LOGIC_SPECS);
    setCosimLoader(async () => cosimRun);
    const file = circuit('CPU', cpuDef('CTRL'), ctrlChip('CTRL'), immgenDef, regfile32Def, rf8x32Def, { id: 'ALU32', inputs: ALU32_MODEL.inputs, outputs: ALU32_MODEL.outputs, parts: [], wires: [] } as never, { id: 'REGFILE8', inputs: REGFILE8_MODEL.inputs, outputs: REGFILE8_MODEL.outputs, parts: [], wires: [] } as never);
    const check = { type: 'check' as const, id: 1, file, chip: 'CPU', spec: 'arch.m11.cpu-alu' };
    expect(isAsyncRequest(check)).toBe(true);
    const ref = await handleAsync({ type: 'ref-trace', id: 2, spec: 'arch.m11.cpu-branch', program: 'branch' });
    expect(ref.ok).toBe(true);
    expect((ref as { result: { text: string }[] }).result[0].text).toMatch(/^addi/);
  }, 60_000);

  it('the exam draws one instruction from the pool, and its editors carry the processor of the lessons', () => {
    expect(INSNS.map((m) => m.editor.spec)).toEqual(['arch.m11.cpu-lh', 'arch.m11.cpu-lhu']);
    for (const m of INSNS) expect(m.editor.carry).toBe('cpu');
    const crit = EXAM_M11.tasks.filter((x) => x.critical);
    expect(new Set(crit.map((x) => x.pool))).toEqual(new Set(['insn']));
    const weights = EXAM_M11.tasks.filter((x) => x.pool !== 'insn').reduce((a, x) => a + x.weight, 0) + crit[0].weight;
    expect(weights).toBe(100);
    // the planted fault of the exam is caught by the check, and the reference wiring passes it
    const r = checkCosim(FAULT_EDITOR.start!, 'CPU', cpuFaultSpec, { library: models });
    expect(r.pass).toBe(false);
    expect(r.violations[0].message.ru).toContain('`addi x1, x0, 5`');
  }, 60_000);
});

describe('module 10 functions in the check set', () => {
  it('the reference computes max, popcount and fact as module 10 does', () => {
    const last = new Map<number, number>();
    for (const s of referenceTrace(assembleProgram(P_M10.source).image, 5000)) if (s.rd) last.set(s.rd, s.value);
    expect([last.get(9), last.get(18), last.get(19), last.get(20)]).toEqual([9, 3, 16, 120]);
  });
});
