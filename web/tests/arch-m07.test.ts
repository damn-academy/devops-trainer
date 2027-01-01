// @vitest-environment jsdom
// Module 7 of the course arch: the arithmetic of the module (arith.ts) agrees
// with the hardware it describes, the models show the engine's figures (the
// carry wave runs the real 32-bit adders in event mode), a reference circuit
// passes every spec of the module, including the library chain HA → FA →
// ADD4 → ADDSUB4, the ALU slice replicated to 32 bits and the lab's ALU32
// built from it and from SHIFT32, the replica appears in the palette of the
// lab, every scene frame keeps unique objects with cards inside the drawing,
// the quiz answers are computed from the module, the exam has its pools and
// weights, and the Russian prose passes the style lint.

import { describe, expect, it, vi } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M07_EXPLAINERS, M07_LESSONS, M07_MODULE, M07_QUIZ } from '../src/blocks/arch/m07';
import { cla32, FA_GATES, ripple32 } from '../src/blocks/arch/m07/adders32';
import { addF32, addFlags, alu, alu4Flags, ALU_OPS, bitsFloat, fields, floatBits, opCode, shift32, signed, subFlags } from '../src/blocks/arch/m07/arith';
import { ADD4_START, ALU4_START } from '../src/blocks/arch/m07/circuits';
import { M07_CONCEPTS } from '../src/blocks/arch/m07/concepts';
import * as E from '../src/blocks/arch/m07/editors';
import { BLOCKS, DECODE_X, EVEN_X, EXAM_M07, FLAG_CASES, FLAG_ITEMS } from '../src/blocks/arch/m07/exam';
import * as S from '../src/blocks/arch/m07/logic-specs';
import { addRun, carryScene, CASES } from '../src/blocks/arch/m07/models/carry';
import { exactDecimal, ieeeScene } from '../src/blocks/arch/m07/models/ieee';
import { multiplierScene, partials, tree } from '../src/blocks/arch/m07/models/multiplier';
import { digits, drums, odometerScene, turned } from '../src/blocks/arch/m07/models/odometer';
import { wheelScene } from '../src/blocks/arch/m07/models/wheel';
import * as Q from '../src/blocks/arch/m07/quiz';
import type { LogicEngine } from '../src/blocks/arch/m06/formula';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { setLang, t } from '../src/core/i18n';
import type { MathItem, QuizItem, Section } from '../src/core/types';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { EventSim } from '../src/engine/logic/event';
import { flatten } from '../src/engine/logic/flatten';
import { libraryFile, mergeLibrary, promote, replicaLibraryFile, replicaSpecs } from '../src/engine/logic/library';
import { checkAnswer } from '../src/engine/mathcheck/check';
import type { ChipSpec } from '../src/engine/logic/spec';
import { saveLibraryChip } from '../src/engine/logic/storage';
import type { CircuitFile, Part } from '../src/engine/logic/types';
import { mountLogicEditor } from '../src/engine/logic/editor/widget';
import { KINDS, outside, place } from '../src/engine/scene';

const ENG: LogicEngine = { flatten, EventSim };
const SCENES = [odometerScene, wheelScene, carryScene(ENG), multiplierScene, ieeeScene] as Scene<any>[];
const SPECS = new Map<string, ChipSpec>(S.LOGIC_SPECS.flatMap((s) => [
  [s.id, s] as [string, ChipSpec],
  ...(s.library ? [[s.library.chip, { ...s, id: s.library.chip }] as [string, ChipSpec]] : []),
  ...replicaSpecs(s).map((r) => [r.id, r] as [string, ChipSpec]),
]));

function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    if (k.hidden) continue;
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0];
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  // The actions, once each from the defaults and twice in a row.
  for (const a of s.actions ?? []) {
    const p1 = a.apply(base);
    out.push({ p: p1, b: new Set() }, { p: a.apply(p1), b: new Set() });
  }
  return out;
}

// ── the arithmetic ──

describe('the arithmetic of the module', () => {
  it('two’s complement, the flags and the subtraction agree with plain integer arithmetic on every 4-bit pair', () => {
    for (let a = 0; a < 16; a++)
      for (let b = 0; b < 16; b++) {
        const r = addFlags(a, b, 0, 4);
        expect(r.y).toBe((a + b) & 15);
        expect(r.f.c).toBe(a + b > 15 ? 1 : 0);
        const s = signed(a, 4) + signed(b, 4);
        expect(r.f.v, `${a}+${b}`).toBe(s > 7 || s < -8 ? 1 : 0);
        const d = subFlags(a, b, 4);
        expect(d.y).toBe((a - b + 16) & 15);
        expect(d.f.c).toBe(a >= b ? 1 : 0);
      }
    expect(signed(0x80000000, 32)).toBe(-2147483648);
    expect(addFlags(0x7fffffff, 1, 0, 32)).toEqual({ y: 0x80000000, f: { z: 0, n: 1, c: 0, v: 1 } });
  });

  it('the ALU codes are the RISC-V funct3 with bit 30 on top, and every operation computes as JavaScript does', () => {
    expect(ALU_OPS.map((o) => [o.name, o.code])).toEqual([['add', 0], ['sub', 8], ['sll', 1], ['slt', 2], ['sltu', 3], ['xor', 4], ['srl', 5], ['sra', 13], ['or', 6], ['and', 7]]);
    const cases = [[0x7fffffff, 1], [0x80000000, 31], [5, 7], [0xffffffff, 1], [0x12345678, 0x24]];
    for (const [a, b] of cases) {
      expect(alu(a, b, opCode('add'))).toBe((a + b) >>> 0);
      expect(alu(a, b, opCode('sub'))).toBe((a - b) >>> 0);
      expect(alu(a, b, opCode('sll'))).toBe((a << (b & 31)) >>> 0);
      expect(alu(a, b, opCode('srl'))).toBe(a >>> (b & 31));
      expect(alu(a, b, opCode('sra'))).toBe((a >> (b & 31)) >>> 0);
      expect(alu(a, b, opCode('slt'))).toBe((a | 0) < (b | 0) ? 1 : 0);
      expect(alu(a, b, opCode('sltu'))).toBe(a >>> 0 < b >>> 0 ? 1 : 0);
      expect(alu(a, b, opCode('xor'))).toBe((a ^ b) >>> 0);
      expect(alu(a, b, opCode('or'))).toBe((a | b) >>> 0);
      expect(alu(a, b, opCode('and'))).toBe((a & b) >>> 0);
    }
    expect(shift32(0x80000000, 31, 1, 1)).toBe(0xffffffff);
    expect(alu4Flags(3, 5, 8)).toEqual({ z: 0, n: 1, c: 0, v: 0 });
  });

  it('IEEE 754: the fields, the exact decimal of 0.1, round to nearest even and the special values', () => {
    expect(exactDecimal(floatBits(0.1))).toBe('0.100000001490116119384765625');
    expect(floatBits(0.1).toString(2).padStart(32, '0')).toBe('00111101110011001100110011001101');
    expect(bitsFloat(floatBits(16777217))).toBe(16777216);
    expect(bitsFloat(floatBits(16777219))).toBe(16777220);
    expect(fields(floatBits(-0)).kind).toBe('zero');
    expect(fields(floatBits(-0)).sign).toBe(1);
    expect(fields(floatBits(Infinity)).kind).toBe('inf');
    expect(fields(floatBits(NaN)).kind).toBe('nan');
    expect(fields(1).kind).toBe('subnormal');
    expect(exactDecimal(floatBits(3))).toBe('3');
    expect(exactDecimal(floatBits(-2.5))).toBe('−2.5');
    expect(addF32(16777216, 1)).toBe(16777216);
    expect(0.1 + 0.2).toBe(0.30000000000000004);
  });
});

// ── the models ──

describe('the facts of the models', () => {
  it('the odometer needs 8, 3 and 2 drums, and +1 on 0000 0111 turns four drums', () => {
    expect([2, 10, 16].map(drums)).toEqual([8, 3, 2]);
    expect(digits(182, 16)).toEqual([6, 11]);
    expect(turned(7, 8, 2)).toBe(4);
    expect(turned(8, 9, 2)).toBe(1);
    const f = odometerScene.run({ base: '2', n: 7, group: false }, new Set());
    const sc = odometerScene.run({ base: '2', n: 8, group: false }, new Set());
    expect(odometerScene.asks![0].resolve(sc, { base: '2', n: 8 })).toBe('many');
    expect(f.length).toBeGreaterThan(1);
  });

  it('the number wheel: 6 + 3 crosses the red seam in 4 bits, the warehouse shows −56 with V raised', () => {
    const f = wheelScene.run({ w: '4' }, new Set()).at(-1)! as Frame<any>;
    expect(f.state.at).toBe(9);
    expect(f.state.f.v).toBe(1);
    const st = wheelScene.run({ store: true, w: '8', from: 100, add: 100 }, new Set()).at(-1)! as Frame<any>;
    expect(signed(st.state.at, 8)).toBe(-56);
    expect(st.state.f).toEqual({ z: 0, n: 1, c: 0, v: 1 });
  });

  it('the carry wave: the ripple adder settles bit by bit and more than four times slower than carry lookahead', () => {
    for (const [a, b] of Object.values(CASES)) {
      const r = addRun(ENG, false, a, b);
      const c = addRun(ENG, true, a, b);
      expect(r.s[r.T] >>> 0, `ripple ${a}+${b}`).toBe((a + b) >>> 0);
      expect(c.s[c.T] >>> 0, `cla ${a}+${b}`).toBe((a + b) >>> 0);
    }
    const r = addRun(ENG, false, 0x7fffffff, 1);
    const c = addRun(ENG, true, 0x7fffffff, 1);
    expect(r.T).toBeGreaterThanOrEqual(60);
    expect(c.T).toBeLessThanOrEqual(14);
    expect(r.T / c.T).toBeGreaterThan(4);
    for (let i = 1; i < 32; i++) expect(r.settle[i], `bit ${i}`).toBeGreaterThan(r.settle[i - 1]);
    const sc = carryScene(ENG);
    expect(sc.asks![0].resolve(sc.run({ ex: 'max', fast: true }, new Set()), { ex: 'max', fast: true })).toBe('many');
  }, 60_000);

  it('the two 32-bit adders agree with addition on random words', () => {
    const rs = new EventSim(flatten(ripple32()));
    const cs = new EventSim(flatten(cla32()));
    let x = 12345;
    const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return x; };
    for (let k = 0; k < 40; k++) {
      const a = rnd(), b = rnd(), cin = k & 1;
      for (const sim of [rs, cs]) {
        sim.set('a', a); sim.set('b', b); sim.set('cin', cin); sim.settle();
        expect(sim.get('s').v >>> 0).toBe((a + b + cin) >>> 0);
        expect(sim.get('cout').v & 1).toBe(a + b + cin > 0xffffffff ? 1 : 0);
      }
    }
  }, 60_000);

  it('the multiplier: the partial products add up to the product, and the tree has three levels', () => {
    for (const [a, b] of [[13, 11], [200, 3], [255, 255]]) {
      const ps = partials(a, b);
      expect(ps.reduce((x, y) => x + y, 0)).toBe(a * b);
      const lv = tree(ps);
      expect(lv.map((l) => l.length)).toEqual([8, 4, 2, 1]);
      expect(lv[3][0]).toBe(a * b);
    }
  });
});

// ── reference circuits ──

const ones = (n: number) => Array.from({ length: n }, () => 1);

function claRef(): CircuitFile {
  const parts: Part[] = [part('sa', 'split', { params: { parts: ones(4) } }), part('sb', 'split', { params: { parts: ones(4) } }), part('ms', 'merge', { params: { parts: ones(4) } })];
  const w: string[] = ['a sa.a', 'b sb.a', 'ms.y s'];
  let k = 0;
  const gate = (type: string, xs: string[]) => { if (xs.length === 1) return xs[0]; const id = `n${k++}`; parts.push(part(id, type, { inputs: xs.length })); xs.forEach((x, i) => w.push(`${x} ${id}.${'abcdefgh'[i]}`)); return `${id}.y`; };
  const g: string[] = [], p: string[] = [];
  for (let i = 0; i < 4; i++) { parts.push(part(`g${i}`, 'and'), part(`p${i}`, 'xor')); w.push(`sa.y${i} g${i}.a`, `sb.y${i} g${i}.b`, `sa.y${i} p${i}.a`, `sb.y${i} p${i}.b`); g.push(`g${i}.y`); p.push(`p${i}.y`); }
  const carry = (m: number) => { const terms: string[] = []; for (let j = m - 1; j >= 0; j--) terms.push(gate('and', [...p.slice(j + 1, m), g[j]])); terms.push(gate('and', [...p.slice(0, m), 'cin'])); return gate('or', terms); };
  for (let i = 0; i < 4; i++) { const c = i ? carry(i) : 'cin'; parts.push(part(`s${i}`, 'xor')); w.push(`${p[i]} s${i}.a`, `${c} s${i}.b`, `s${i}.y ms.a${i}`); }
  w.push(`${carry(4)} cout`);
  return circuit('cla4', chipDef('cla4', ['a:4', 'b:4', 'cin'], ['s:4', 'cout'], parts, w.join(';')));
}

/** The 4-bit ALU of lesson 5 from four ALU1 slices, a few gates for the slice code, the flags and slt. */
function alu4Ref(): CircuitFile {
  const f = structuredClone(ALU4_START);
  const d = f.chips[0];
  const add = (...ps: Part[]) => d.parts.push(...ps);
  const wire = (s: string) => d.wires.push(...s.split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s+/) as [string, string]));
  add(
    part('nop2', 'not'), part('nop1', 'not'), part('nop0', 'not'),
    part('s1', 'or'), part('t0', 'and'), part('s0', 'or'), part('mop', 'merge', { params: { parts: [1, 1] } }),
    part('isslt', 'and', { inputs: 3 }), part('isar', 'and', { inputs: 3 }), part('binv', 'or'),
    part('sa', 'split', { params: { parts: ones(4) } }), part('sb', 'split', { params: { parts: ones(4) } }), part('my', 'merge', { params: { parts: ones(4) } }),
    part('u0', 'chip:ALU1'), part('u1', 'chip:ALU1'), part('u2', 'chip:ALU1'), part('u3', 'chip:ALU1'),
    part('bb', 'xor'), part('sg', 'xnor'), part('df', 'xor'), part('vv', 'and'), part('lt', 'xor'),
    part('k0', 'const', { width: 3, params: { value: 0 } }), part('mlt', 'merge', { params: { parts: [1, 3] } }), part('mx', 'mux', { width: 4, inputs: 1 }),
    part('sy', 'split', { params: { parts: ones(4) } }), part('nz', 'nor', { inputs: 4 }), part('cf', 'and'), part('vf', 'and'),
  );
  wire(`sop.y2 nop2.a; sop.y1 nop1.a; sop.y0 nop0.a
    nop2.y s1.a; nop1.y s1.b; sop.y1 t0.a; nop0.y t0.b; nop2.y s0.a; t0.y s0.b; s0.y mop.a0; s1.y mop.a1
    nop2.y isslt.a; sop.y1 isslt.b; nop0.y isslt.c; nop2.y isar.a; nop1.y isar.b; nop0.y isar.c
    sop.y3 binv.a; isslt.y binv.b
    a sa.a; b sb.a
    sa.y0 u0.a; sb.y0 u0.b; binv.y u0.cin; binv.y u0.binv; mop.y u0.op
    sa.y1 u1.a; sb.y1 u1.b; u0.cout u1.cin; binv.y u1.binv; mop.y u1.op
    sa.y2 u2.a; sb.y2 u2.b; u1.cout u2.cin; binv.y u2.binv; mop.y u2.op
    sa.y3 u3.a; sb.y3 u3.b; u2.cout u3.cin; binv.y u3.binv; mop.y u3.op
    u0.y my.a0; u1.y my.a1; u2.y my.a2; u3.y my.a3
    sb.y3 bb.a; binv.y bb.b; sa.y3 sg.a; bb.y sg.b; sa.y3 df.a; u3.y df.b; sg.y vv.a; df.y vv.b; u3.y lt.a; vv.y lt.b
    lt.y mlt.a0; k0.y mlt.a1; my.y mx.d0; mlt.y mx.d1; isslt.y mx.s; mx.y y
    mx.y sy.a; sy.y0 nz.a; sy.y1 nz.b; sy.y2 nz.c; sy.y3 nz.d; nz.y z; sy.y3 n
    u3.cout cf.a; isar.y cf.b; cf.y c; vv.y vf.a; isar.y vf.b; vf.y v`);
  return f;
}

/** The 32-bit barrel shifter: five stages left, five stages right, a multiplexer by `right`. */
function shiftRef(): CircuitFile {
  const parts: Part[] = [part('ssh', 'split', { params: { parts: ones(5) } }), part('sa', 'split', { params: { parts: [31, 1] } }), part('fb', 'and'), part('out', 'mux', { width: 32, inputs: 1 })];
  const w: string[] = ['sh ssh.a', 'a sa.a', 'arith fb.a', 'sa.y1 fb.b', 'right out.s', 'out.y y'];
  let L = 'a', R = 'a';
  for (const [bit, k] of [[4, 16], [3, 8], [2, 4], [1, 2], [0, 1]] as const) {
    parts.push(part(`ls${k}`, 'split', { params: { parts: [32 - k, k] } }), part(`lk${k}`, 'const', { width: k, params: { value: 0 } }), part(`lm${k}`, 'merge', { params: { parts: [k, 32 - k] } }), part(`lx${k}`, 'mux', { width: 32, inputs: 1 }));
    w.push(`${L} ls${k}.a`, `lk${k}.y lm${k}.a0`, `ls${k}.y0 lm${k}.a1`, `${L} lx${k}.d0`, `lm${k}.y lx${k}.d1`, `ssh.y${bit} lx${k}.s`);
    L = `lx${k}.y`;
    parts.push(part(`rs${k}`, 'split', { params: { parts: [k, 32 - k] } }), part(`rf${k}`, 'merge', { params: { parts: ones(k) } }), part(`rm${k}`, 'merge', { params: { parts: [32 - k, k] } }), part(`rx${k}`, 'mux', { width: 32, inputs: 1 }));
    for (let i = 0; i < k; i++) w.push(`fb.y rf${k}.a${i}`);
    w.push(`${R} rs${k}.a`, `rs${k}.y1 rm${k}.a0`, `rf${k}.y rm${k}.a1`, `${R} rx${k}.d0`, `rm${k}.y rx${k}.d1`, `ssh.y${bit} rx${k}.s`);
    R = `rx${k}.y`;
  }
  w.push(`${L} out.d0`, `${R} out.d1`);
  return circuit('shift32', chipDef('shift32', ['a:32', 'sh:5', 'right', 'arith'], ['y:32'], parts, w.join(';')));
}

/** The lab's ALU from the learner's ALU1x32 and SHIFT32. */
function alu32Ref(): CircuitFile {
  const parts: Part[] = [
    part('sop', 'split', { params: { parts: [3, 1] } }), part('sf', 'split', { params: { parts: ones(3) } }),
    part('n2', 'not'), part('n1', 'not'), part('n0', 'not'), part('s1', 'or'), part('t0', 'and'), part('s0', 'or'), part('mop', 'merge', { params: { parts: [1, 1] } }),
    part('iscmp', 'and'), part('isadd', 'and', { inputs: 3 }), part('issub', 'and'), part('binv', 'or'), part('al', 'chip:ALU1x32'),
    part('sb', 'split', { params: { parts: [5, 27] } }), part('sh', 'chip:SHIFT32'),
    part('sa31', 'split', { params: { parts: [31, 1] } }), part('sb31', 'split', { params: { parts: [31, 1] } }), part('sy31', 'split', { params: { parts: [31, 1] } }),
    part('bb', 'xor'), part('sg', 'xnor'), part('df', 'xor'), part('vv', 'and'), part('lt', 'xor'), part('ltu', 'not'),
    part('k31', 'const', { width: 31, params: { value: 0 } }), part('mlt', 'merge', { params: { parts: [1, 31] } }), part('mltu', 'merge', { params: { parts: [1, 31] } }),
    part('mx', 'mux', { width: 32, inputs: 3 }),
    part('sy', 'split', { params: { parts: ones(32) } }), part('z0', 'nor', { inputs: 8 }), part('z1', 'nor', { inputs: 8 }), part('z2', 'nor', { inputs: 8 }), part('z3', 'nor', { inputs: 8 }), part('za', 'and', { inputs: 4 }),
  ];
  const w: string[] = [
    'op sop.a', 'sop.y0 sf.a', 'sf.y2 n2.a', 'sf.y1 n1.a', 'sf.y0 n0.a',
    'n2.y s1.a', 'n1.y s1.b', 'sf.y1 t0.a', 'n0.y t0.b', 'n2.y s0.a', 't0.y s0.b', 's0.y mop.a0', 's1.y mop.a1',
    'n2.y iscmp.a', 'sf.y1 iscmp.b', 'n2.y isadd.a', 'n1.y isadd.b', 'n0.y isadd.c', 'isadd.y issub.a', 'sop.y1 issub.b', 'issub.y binv.a', 'iscmp.y binv.b',
    'a al.a', 'b al.b', 'binv.y al.cin', 'binv.y al.binv', 'mop.y al.op',
    'b sb.a', 'a sh.a', 'sb.y0 sh.sh', 'sf.y2 sh.right', 'sop.y1 sh.arith',
    'a sa31.a', 'b sb31.a', 'al.y sy31.a',
    'sb31.y1 bb.a', 'binv.y bb.b', 'sa31.y1 sg.a', 'bb.y sg.b', 'sa31.y1 df.a', 'sy31.y1 df.b', 'sg.y vv.a', 'df.y vv.b', 'sy31.y1 lt.a', 'vv.y lt.b', 'al.cout ltu.a',
    'lt.y mlt.a0', 'k31.y mlt.a1', 'ltu.y mltu.a0', 'k31.y mltu.a1',
    'al.y mx.d0', 'sh.y mx.d1', 'mlt.y mx.d2', 'mltu.y mx.d3', 'al.y mx.d4', 'sh.y mx.d5', 'al.y mx.d6', 'al.y mx.d7', 'sop.y0 mx.s', 'mx.y y',
    'mx.y sy.a', 'z0.y za.a', 'z1.y za.b', 'z2.y za.c', 'z3.y za.d', 'za.y zero',
  ];
  for (let i = 0; i < 32; i++) w.push(`sy.y${i} z${i >> 3}.${'abcdefgh'[i & 7]}`);
  return circuit('alu32', chipDef('alu32', ['a:32', 'b:32', 'op:4'], ['y:32', 'zero'], parts, w.join(';')));
}

function pass(file: CircuitFile, specId: string, libs: CircuitFile[] = []): CircuitFile | null {
  const merged = mergeLibrary(file, libs);
  const spec = SPECS.get(specId)!;
  const r = promote(merged, merged.main, spec, SPECS);
  expect(r.pass, `${specId}: ${JSON.stringify([r.error, r.violations, r.mismatch])}`).toBe(true);
  return spec.library ? libraryFile(merged, merged.main, spec.library.chip, spec.library.label) : null;
}

const HA = () => pass(circuit('ha', chipDef('ha', ['a', 'b'], ['s', 'c'], [part('x', 'xor'), part('n', 'and')], 'a x.a; b x.b; a n.a; b n.b; x.y s; n.y c')), 'arch.m07.ha')!;
const FA = (ha: CircuitFile) => pass(circuit('fa', chipDef('fa', ['a', 'b', 'cin'], ['s', 'cout'], [part('h1', 'chip:HA'), part('h2', 'chip:HA'), part('o', 'or')], 'a h1.a; b h1.b; h1.s h2.a; cin h2.b; h2.s s; h1.c o.a; h2.c o.b; o.y cout')), 'arch.m07.fa', [ha])!;
function ADD4(libs: CircuitFile[]) {
  const f = structuredClone(ADD4_START);
  const d = f.chips[0];
  for (let i = 0; i < 4; i++) {
    d.parts.push(part(`f${i}`, 'chip:FA'));
    d.wires.push([`sa.y${i}`, `f${i}.a`], [`sb.y${i}`, `f${i}.b`], [i ? `f${i - 1}.cout` : 'cin', `f${i}.cin`], [`f${i}.s`, `ms.a${i}`]);
  }
  d.wires.push(['f3.cout', 'cout']);
  return pass(f, 'arch.m07.add4', libs)!;
}
const ALU1 = () => pass(circuit('alu1', { ...S.ALU1_GATES, id: 'alu1' }), 'arch.m07.alu1')!;

describe('the specs of the module', () => {
  it('the chain HA → FA → ADD4 → ADDSUB4 is built from learner chips, and 7 − 9 is −2 with no carry', () => {
    const ha = HA();
    const fa = FA(ha);
    const add4 = ADD4([ha, fa]);
    const addsub = pass(circuit('as', chipDef('as', ['a:4', 'b:4', 'sub'], ['s:4', 'cout'], [part('m', 'merge', { params: { parts: ones(4) } }), part('x', 'xor', { width: 4 }), part('ad', 'chip:ADD4')],
      'sub m.a0; sub m.a1; sub m.a2; sub m.a3; b x.a; m.y x.b; a ad.a; x.y ad.b; sub ad.cin; ad.s s; ad.cout cout')), 'arch.m07.addsub4', [ha, fa, add4])!;
    expect([ha, fa, add4, addsub].map((f) => f.main)).toEqual(['HA', 'FA', 'ADD4', 'ADDSUB4']);
    const sim = new EventSim(flatten(mergeLibrary(circuit('t', chipDef('t', ['a:4', 'b:4', 'sub'], ['s:4', 'cout'], [part('u', 'chip:ADDSUB4')], 'a u.a; b u.b; sub u.sub; u.s s; u.cout cout')), [ha, fa, add4, addsub])));
    sim.set('a', 7); sim.set('b', 9); sim.set('sub', 1); sim.settle();
    expect(signed(sim.get('s').v, 4)).toBe(-2);
    expect(sim.get('cout').v & 1).toBe(0);
  });

  it('carry lookahead fits in five gate delays, and the ripple adder of FA chips does not', () => {
    pass(claRef(), 'arch.m07.cla4');
    const f = circuit('r4', { ...S.RIPPLE4, id: 'r4' }, FA_GATES);
    const r = promote(f, f.main, SPECS.get('arch.m07.cla4')!, SPECS);
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.code)).toContain('max-delay');
  });

  it('the ALU slice passes, is replicated to ALU1x32, and the 4-bit ALU with flags is built from four slices', () => {
    const alu1 = ALU1();
    const replica = replicaLibraryFile(alu1, SPECS.get('arch.m07.alu1')!, 32);
    expect(replica.main).toBe('ALU1x32');
    expect(replica.verified?.ALU1x32).toBeTruthy();
    pass(alu4Ref(), 'arch.m07.alu4', [alu1]);
  }, 60_000);

  it('the lab: SHIFT32 from stages of multiplexers and ALU32 from the replicated slice and the shifter pass their random and edge vectors', () => {
    const shift = pass(shiftRef(), 'arch.m07.shift32')!;
    const alu1 = ALU1();
    const replica = replicaLibraryFile(alu1, SPECS.get('arch.m07.alu1')!, 32);
    const alu32 = pass(alu32Ref(), 'arch.m07.alu32', [alu1, replica, shift])!;
    expect(alu32.main).toBe('ALU32');
    // The edge vectors cover every operation.
    expect(new Set(S.ALU32_EDGES.map((v) => v.op)).size).toBe(ALU_OPS.length);
  }, 60_000);

  it('the exam blocks pass with the library chips', () => {
    const ha = HA();
    const fa = FA(ha);
    const add4 = ADD4([ha, fa]);
    const addsub = pass(circuit('as', chipDef('as', ['a:4', 'b:4', 'sub'], ['s:4', 'cout'], [part('m', 'merge', { params: { parts: ones(4) } }), part('x', 'xor', { width: 4 }), part('ad', 'chip:ADD4')],
      'sub m.a0; sub m.a1; sub m.a2; sub m.a3; b x.a; m.y x.b; a ad.a; x.y ad.b; sub ad.cin; ad.s s; ad.cout cout')), 'arch.m07.addsub4', [ha, fa, add4])!;
    const libs = [ha, fa, add4, addsub];
    pass(circuit('bw', chipDef('bw', ['a:4', 'b:4'], ['d:4', 'borrow'], [part('k', 'const', { params: { value: 1 } }), part('u', 'chip:ADDSUB4'), part('n', 'not')], 'a u.a; b u.b; k.y u.sub; u.s d; u.cout n.a; n.y borrow')), 'arch.m07.borrow4', libs);
    pass(circuit('si', chipDef('si', ['a:4'], ['y:4'], [part('k0', 'const', { width: 4, params: { value: 0 } }), part('k1', 'const', { params: { value: 1 } }), part('k15', 'const', { width: 4, params: { value: 15 } }), part('u', 'chip:ADD4'), part('m', 'mux', { width: 4, inputs: 1 })],
      'a u.a; k0.y u.b; k1.y u.cin; u.s m.d0; k15.y m.d1; u.cout m.s; m.y y')), 'arch.m07.satinc4', libs);
    pass(circuit('cm', chipDef('cm', ['a:4', 'b:4'], ['lt', 'eq'], [
      part('k', 'const', { params: { value: 1 } }), part('u', 'chip:ADDSUB4'), part('sa', 'split', { params: { parts: [3, 1] } }), part('sb', 'split', { params: { parts: [3, 1] } }), part('sd', 'split', { params: { parts: ones(4) } }),
      part('ds', 'xor'), part('dd', 'xor'), part('v', 'and'), part('l', 'xor'), part('z', 'nor', { inputs: 4 }),
    ], 'a u.a; b u.b; k.y u.sub; a sa.a; b sb.a; u.s sd.a; sa.y1 ds.a; sb.y1 ds.b; sa.y1 dd.a; sd.y3 dd.b; ds.y v.a; dd.y v.b; sd.y3 l.a; v.y l.b; l.y lt; sd.y0 z.a; sd.y1 z.b; sd.y2 z.c; sd.y3 z.d; z.y eq')), 'arch.m07.cmp4', libs);
  }, 60_000);
});

describe('the editor widget with the learner’s library', () => {
  const ctx = () => ({ level: 'beginner' as const, lessonId: 'arch.m07.lab-alu32', sectionId: 'alu32', complete: vi.fn(), record: vi.fn(), openDoc: vi.fn() });
  const flush = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

  it('offers the replicated slice ALU1x32 and SHIFT32 in the palette of the lab', async () => {
    setLang('ru');
    const alu1 = ALU1();
    await saveLibraryChip('arch', alu1);
    await saveLibraryChip('arch', replicaLibraryFile(alu1, SPECS.get('arch.m07.alu1')!, 32));
    await saveLibraryChip('arch', pass(shiftRef(), 'arch.m07.shift32')!);
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLogicEditor(root, E.ALU32_EDITOR, ctx());
    await flush();
    [...root.querySelectorAll<HTMLButtonElement>('.le-capbtns button')].find((b) => b.textContent === 'Собрать самому')!.click();
    await flush();
    const items = [...root.querySelectorAll<HTMLButtonElement>('.le-pal-item')].map((b) => b.textContent ?? '');
    expect(items.some((x) => x.includes('ALU1x32')), items.join(' | ')).toBe(true);
    expect(items.some((x) => x.includes('SHIFT32')), items.join(' | ')).toBe(true);
    m.dispose();
    root.remove();
  }, 60_000);
});

describe('the predictions of the models', () => {
  // The kit calls trigger with the params after an action and with the params before a knob
  // change (the new value is in the change), then resolves on the frames of the new params.
  const viaActions = (s: Scene<any>, act: string, max: number) => {
    let p = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
    for (let k = 0; k < max; k++) {
      const next = s.actions!.find((a) => a.id === act)!.apply({ ...p });
      const ask = s.asks!.find((a) => a.trigger({ kind: 'action', id: act }, next));
      if (ask) return ask.resolve(s.run(next, new Set()), next);
      p = next;
    }
    return null;
  };
  const viaKnob = (s: Scene<any>, id: string, value: unknown) => {
    const p = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
    const ask = s.asks!.find((a) => a.trigger({ kind: 'param', id, value } as never, p));
    const next = { ...p, [id]: value } as Params;
    return ask ? ask.resolve(s.run(next, new Set()), next) : null;
  };
  it('each question appears on the learner’s path and the model then shows the right answer', () => {
    expect(viaActions(odometerScene, 'inc', 20)).toBe('many');
    expect(viaActions(wheelScene, 'inc', 20)).toBe('neg');
    expect(viaKnob(carryScene(ENG), 'fast', true)).toBe('many');
    expect(viaKnob(multiplierScene, 'fast', true)).toBe('three');
    expect(viaKnob(ieeeScene, 'x', 'p16m')).toBe('low');
  }, 60_000);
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
    expect(M07_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its lessons and its exam', () => {
    expect(M07_MODULE.title.ru).toBe('Модуль 7. Числа и арифметика в железе');
    expect(M07_MODULE.title.en).toBe('Module 7. Numbers and arithmetic in hardware');
    expect(M07_MODULE.lessons).toEqual(['arch.binary-hex', 'arch.twos-complement', 'arch.adders', 'arch.fast-carry', 'arch.alu', 'arch.shift-multiply', 'arch.floating-point', 'arch.m07.lab-alu32', 'arch.m07.final']);
    expect(M07_MODULE.exam).toBe(EXAM_M07.id);
  });

  it('introduces the fifteen concepts of module 7 once each', () => {
    const intro = M07_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M07_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(15);
  });

  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M07_LESSONS) {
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

  it('every model has a howto and a caption, every quiz id exists, and every build task has a phone path, a module spec and a demo', () => {
    const quiz = new Set(M07_QUIZ.map((q) => q.id));
    const specs = new Map(S.LOGIC_SPECS.map((s) => [s.id, s]));
    const demos = new Set(S.LOGIC_DEMOS.map((d) => d.id));
    let editors = 0;
    for (const l of M07_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'logic.editor') {
          editors++;
          const p = s.props as { spec: string; demo?: string; phoneTask?: string; palette: string[]; library?: string[]; phoneRows?: Record<string, number>[] };
          const spec = specs.get(p.spec)!;
          expect(spec, p.spec).toBeTruthy();
          expect(p.phoneTask, p.spec).toBe('table');
          expect(demos.has(p.demo!), p.demo).toBe(true);
          // What the editor offers, the check accepts.
          for (const x of p.palette) expect(spec.constraints!.palette!.includes(x), `${p.spec}: ${x}`).toBe(true);
          // Learner chips are offered only once saved (the widget appends them from the library), never as a bare name.
          expect(p.palette.filter((x) => x.startsWith('chip:')), p.spec).toEqual([]);
          for (const c of p.library ?? []) expect(spec.constraints!.palette!.includes(`chip:${c}`), `${p.spec}: chip:${c}`).toBe(true);
          // A phone row names every input of the spec.
          for (const r of p.phoneRows ?? []) expect(Object.keys(r).sort(), p.spec).toEqual(spec.inputs.map((i) => i.name).sort());
        }
      }
    expect(editors).toBe(9);
    expect(Q.FINAL_IDS).toHaveLength(5);
  });

  it('the answers are computed from the module', async () => {
    const right = (q: QuizItem) => (q.kind === 'mcq' ? t(q.options.find((o) => o.correct)!.text as never) : '');
    setLang('ru');
    const num = (q: MathItem) => Number((q.spec as { value: string }).value);
    expect(num(Q.BIN_DEC)).toBe(0b10110110);
    expect(Number.parseInt((Q.HEX_BIN.spec as { value: string }).value, 2)).toBe(0x3c);
    expect(num(Q.F_HEX)).toBe(0xb7);
    expect(num(Q.DELAY16)).toBe(3 + 2 * 15);
    expect(num(Q.F_DELAY)).toBe(3 + 2 * 31);
    const f8 = addFlags(0x70, 0x20, 0, 8).f;
    expect([f8.v, f8.n, f8.c]).toEqual([1, 1, 0]);
    expect(right(Q.NEG5)).toContain((-5 & 0xff).toString(2).replace(/(.{4})/, '$1 '));
    expect(alu4Flags(3, 5, opCode('sub'))).toEqual({ z: 0, n: 1, c: 0, v: 0 });
    expect(right(Q.DECODE3)).toBe(String(bitsFloat(0x40400000)));
    expect(right(DECODE_X)).toBe(String(bitsFloat(0xc1200000)).replace('-', '−'));
    const ff = addFlags(0b0101, 0b0100, 0, 4).f;
    expect([ff.v, ff.n, ff.c, ff.z]).toEqual([1, 1, 0, 0]);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += 0.1;
    expect(sum).toBe(0.9999999999999999);
    expect(alu(0xffffffff, 1, opCode('slt'))).toBe(1);
    expect(alu(0xffffffff, 1, opCode('sltu'))).toBe(0);
    expect(right(EVEN_X)).toMatch(/чётному|вверх и вниз/);
    // The five flag cases of the exam.
    for (const c of FLAG_CASES) {
      const f = addFlags(c.a, c.b, 0, c.w).f;
      const got = `${f.c ? 'C' : ''}${f.v ? 'V' : ''}${f.n ? 'N' : ''}${f.z ? 'Z' : ''}`.split('').sort().join('') || 'none';
      const want = c.right === 'none' ? 'none' : c.right.split('').sort().join('');
      expect(got, c.id).toBe(want);
    }
    expect(FLAG_ITEMS).toHaveLength(5);
    // The predicate task takes the example and refuses a pair whose sum keeps b.
    const lost = Q.LOST.spec!;
    expect((await checkAnswer(lost, '16777216, 1')).pass).toBe(true);
    expect((await checkAnswer(lost, '1000, 0.5')).pass).toBe(false);
    expect((await checkAnswer(lost, '1e30, 1')).pass).toBe(true);
  });
});

describe('the exam', () => {
  it('draws one of three blocks (critical), gives the beyond task 10 % and wires every real task to an editor', () => {
    const block = EXAM_M07.tasks.filter((x) => x.pool === 'block');
    expect(block).toHaveLength(3);
    expect(block.every((x) => x.critical)).toBe(true);
    const drawn = [block[0], ...EXAM_M07.tasks.filter((x) => !x.pool)];
    expect(drawn.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(drawn.find((x) => x.beyond)!.weight).toBe(10);
    const editors = (EXAM_M07.inTab!.props as { editors: Record<string, { id: string; spec: string }> }).editors;
    for (const b of BLOCKS) expect(editors[`block-${b.id}`].spec).toBe(b.editor.spec);
    for (const x of EXAM_M07.tasks) if (x.kind === 'real') for (const g of (x.real!.goals ?? [])) expect(Object.values(editors).some((e) => e.id === g.on), g.on).toBe(true);
    expect(EXAM_M07.explain).toHaveLength(2);
  });
});

describe('the Russian prose', () => {
  it('passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of SCENES) {
      for (const { p, b } of states(s)) for (const f of s.run(p, b) as Frame<any>[]) lint(`${s.id}/${f.id}`, f.caption.ru);
      lint(s.id, s.summary.ru);
      lint(`${s.id}/done`, s.done?.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
    }
    for (const l of M07_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
        if (s.kind === 'widget') lint(`${l.id}/${s.id}/task`, (s.props as { task?: { ru: string } }).task?.ru);
      }
    }
    for (const c of M07_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of [...M07_QUIZ, ...FLAG_ITEMS, DECODE_X, EVEN_X]) lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
    for (const x of EXAM_M07.tasks) if (x.kind === 'real') lint(x.id, x.real!.solution?.ru);
    for (const d of S.LOGIC_DEMOS) for (const st of d.script) lint(d.id, st.caption(() => 1).ru);
    lint('exam', EXAM_M07.intro.ru);
    expect(findings).toEqual([]);
  });
});
