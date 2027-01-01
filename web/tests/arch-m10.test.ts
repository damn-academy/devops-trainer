// @vitest-environment jsdom
// Module 10 of the course arch: the models run their programs on the rvlab
// engine (the self-modifying add becomes a sub, the fields of every example
// word match the assembler, the forgotten ra returns into sumto), the quiz
// answers are computed by the machine, the disassembler and the assembler,
// the compiler output is real and runs (the -O2 build leaves 14 in a0), the
// hand-encoding check names the first wrong field, every scene frame keeps
// unique objects with cards inside the drawing, the exam has its pool and
// weights, and the Russian prose passes the style lint.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M10_EXPLAINERS, M10_LESSONS, M10_MODULE, M10_QUIZ, M10_WIDGETS } from '../src/blocks/arch/m10';
import { ELF_O2, OBJDUMP_O0, OBJDUMP_O2, XXD_TEXT } from '../src/blocks/arch/m10/compiled';
import { M10_CONCEPTS } from '../src/blocks/arch/m10/concepts';
import { ENCODE_LINES, firstDiff, wordOf } from '../src/blocks/arch/m10/encode';
import { CONVENTION, DECODE_X, DECODE_X_WORD, EXAM_M10, EXAM_PROGRAMS, MISALIGNED } from '../src/blocks/arch/m10/exam';
import { fieldsOf, formatOf, immOf } from '../src/blocks/arch/m10/fields';
import { DECODE_EXAMPLES, decodeScene } from '../src/blocks/arch/m10/models/decode';
import { stackRun, stackScene, STACK_TOP } from '../src/blocks/arch/m10/models/stack';
import { storedRun, storedScene } from '../src/blocks/arch/m10/models/stored';
import { parseHex, parseObjdump, questions, wordAt } from '../src/blocks/arch/m10/objdump';
import { PROGRAMS } from '../src/blocks/arch/m10/programs';
import * as Q from '../src/blocks/arch/m10/quiz';
import type { RvEngine } from '../src/blocks/arch/m10/rv';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { t } from '../src/core/i18n';
import type { QuizItem, Section } from '../src/core/types';
import { assemble, disasm, loadElf, loadProgram, Machine, parseElf } from '../src/engine/rvlab';
import { KINDS, outside, place } from '../src/engine/scene';

const RV: RvEngine = { Machine, assemble, loadProgram, disasm };
const SCENES = [storedScene(RV), decodeScene(RV), stackScene(RV)] as Scene<any>[];

function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0];
    if (k.hidden && k.kind !== 'toggle') continue;
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  for (const b of s.breaks ?? []) out.push({ p: base, b: new Set([b.id]) });
  return out;
}

/** Runs a few instructions from address 0x8000_0000 and returns the registers. */
function regsAfter(src: string): number[] {
  const r = assemble(src);
  expect(r.errors).toEqual([]);
  const m = new Machine();
  loadProgram(m, r);
  const n = src.split('\n').length;
  for (let i = 0; i < n; i++) m.step();
  return Array.from(m.harts[0].x);
}
const right = (q: QuizItem) => (q.kind === 'mcq' ? t(q.options.find((o) => o.correct)!.text as never) : '');

describe('the facts of the models', () => {
  it('the stored-program model: the plain run leaves 12 in cell 40, the self-modifying run rewrites cell 16 and leaves 2', () => {
    const plain = storedRun(RV, false).at(-1)!.state;
    expect(plain.mem[10]).toBe(12);
    expect(disasm(plain.mem[4], 16)).toMatch(/^add a2, a0, a1/);
    const patched = storedRun(RV, true).at(-1)!.state;
    expect(patched.mem[10]).toBe(2);
    expect(disasm(patched.mem[4], 16)).toMatch(/^sub a2, a0, a1/);
    expect(patched.bus).toBeGreaterThan(plain.bus);
    const sc = storedScene(RV);
    expect(sc.asks![0].resolve(sc.run({ patch: true }, new Set()), { patch: true })).toBe('diff');
  });

  it('the decode model: every example word has the fields and the immediate the assembler put there', () => {
    for (const e of DECODE_EXAMPLES) {
      const w = wordOf(e.src);
      const fm = formatOf(w);
      expect(fieldsOf(fm).reduce((n, f) => n + f.hi - f.lo + 1, 0), e.id).toBe(32);
      const back = disasm(w, 0)!;
      expect(back.split(/[\s,()]+/)[0], e.id).toBe(e.src.split(/\s+/)[0]);
    }
    expect(immOf(wordOf('addi a0, a0, -5'), 'I')).toBe(-5);
    expect(immOf(wordOf('sw a2, 8(sp)'), 'S')).toBe(8);
    expect(immOf(wordOf('beq a0, a1, -8'), 'B')).toBe(-8);
    expect(immOf(wordOf('jal ra, 2048'), 'J')).toBe(2048);
    expect(immOf(wordOf('lui a0, 0x12345'), 'U') >>> 0).toBe(0x12345000);
    // The sign of every immediate is in bit 31.
    for (const src of ['addi a0, a0, -5', 'sw a2, -8(sp)', 'beq a0, a1, -8', 'jal ra, -2048']) expect(wordOf(src) >>> 31, src).toBe(1);
  });

  it('the stack model: sumto(3) returns 6 with sp back at the top, and without saving ra the outer return lands inside sumto', () => {
    for (const n of [1, 2, 3]) {
      const f = stackRun(RV, n, false);
      const last = f.at(-1)!;
      expect(last.state.a0, `n=${n}`).toBe((n * (n + 1)) / 2);
      expect(last.state.spv).toBe(STACK_TOP);
      expect(f.filter((x) => x.id.startsWith('call'))).toHaveLength(n + 1);
      const broken = stackRun(RV, n, true);
      const stop = broken.at(-1)!;
      expect(stop.stop, `n=${n}`).toBeTruthy();
      expect(stop.state.lines[stop.state.cur].trim()).toBe('add  a0, a0, s0');
    }
    const sc = stackScene(RV);
    expect(sc.asks![0].resolve(sc.run({ n: 3 }, new Set(['nora'])), { n: 3 })).toBe('inside');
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

  it('a tap on a bit flips it in the decode model, and a typed line is assembled', () => {
    const sc = decodeScene(RV);
    let patch: Params = {};
    const api = { change: (_c: unknown, p?: Params) => { patch = p ?? {}; }, rerender: () => {} };
    expect(sc.tap!('bit-30', { ex: 'add', w: '' }, api)).toBe(true);
    const f = sc.run({ ex: 'add', ...patch }, new Set()).at(-1)!;
    expect(f.state.text).toMatch(/^sub a2, a0, a1/);
  });

  it('the module registers its three models and four widgets', () => {
    expect(M10_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
    expect(M10_WIDGETS.map((w) => w.id).sort()).toEqual(['arch.m10.encode', 'arch.m10.exam', 'arch.m10.objdump', 'arch.m10.program']);
  });
});

describe('the quiz answers are computed', () => {
  it('register predictions, decoded words and byte orders come from the machine and the disassembler', () => {
    expect(regsAfter(Q.PREDICT_SRC)[12] | 0).toBe(-4);
    expect(right(Q.PREDICT)).toBe('−4');
    expect(regsAfter(Q.F_PREDICT_SRC)[12] | 0).toBe(14);
    expect(right(Q.F_PREDICT)).toBe('14');
    expect(disasm(Q.DECODE_WORD, 0)).toBe(right(Q.DECODE));
    expect(disasm(Q.F_DECODE_WORD, 0x80000010)).toBe(right(Q.F_DECODE));
    expect(disasm(DECODE_X_WORD, 0)).toBe('lw ra, 12(sp)');
    expect(right(DECODE_X)).toMatch(/lw ra, 12\(sp\)/);
    expect(disasm(0x00a00513, 0)).toBe('li a0, 10');
    expect(right(Q.F_ENDIAN)).toBe('0x00a00513');
    // sw 0x12345678 at 0x80000200: the lowest address holds 0x78.
    const m = new Machine();
    const r = assemble('li t0, 0x80000200\nli t1, 0x12345678\nsw t1, 0(t0)');
    loadProgram(m, r);
    for (let i = 0; i < 6; i++) m.step();
    expect(m.peek(0x80000200, 1)).toBe(0x78);
    expect(right(Q.ENDIAN)).toBe('0x78');
    expect(right(Q.WORDADDR)).toBe('0x8000010c');
    expect(right(CONVENTION)).toMatch(/регистре s|s register/);
    expect(right(MISALIGNED)).toMatch(/невыровненный|misaligned/);
  });

  it('the off-by-one loop reads one word past the array, and bge fixes it', () => {
    const bug = Q.OFFBY1.code as string;
    const task = { ...PROGRAMS.max.task, id: 'sum', fn: 'sum', fixed: [], total: 5, gen: (rg: { ints(n: number, a: number, b: number): number[] }) => { const xs = rg.ints(5, 1, 9); const s = xs.reduce((a, b) => a + b, 0); return { mem: { input: [...xs, 99], input_len: [xs.length] }, shows: xs.join(','), uart: `${s}\n`, result: s }; } };
    return import('../src/engine/rvlab/ui/lib').then(({ checkFn }) => {
      expect(checkFn(task as never, bug, 's').pass).toBe(false);
      expect(checkFn(task as never, bug.replace('bgt  t1, a1', 'bge  t1, a1'), 's').pass).toBe(true);
    });
  }, 60_000);
});

describe('the compiler output', () => {
  it('the listings are real llvm-objdump output of the ELF that runs: the -O2 build leaves 14 in result', () => {
    const raw = Buffer.from(ELF_O2, 'base64');
    const bytes = new Uint8Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const img = parseElf(bytes);
    const m = new Machine();
    loadElf(m, bytes);
    m.harts[0].x[2] = 0x80100000;
    m.run(10_000);
    expect(m.halted?.reason).toBe('ebreak');
    expect(m.peek(img.symbols.result)).toBe(14);
    for (const l of parseObjdump(OBJDUMP_O2)) {
      const w = l.bytes.reduce((a, b, i) => a | (b << (8 * i)), 0) >>> 0;
      expect((m.peek(l.addr) ?? -1) >>> 0, l.addr.toString(16)).toBe(w);
    }
    expect(parseObjdump(OBJDUMP_O0).length).toBeGreaterThan(parseObjdump(OBJDUMP_O2).length);
    expect(XXD_TEXT).toMatch(/3386 c600/);
  });

  it('the questions read their answers off the listings, and a typed address is parsed', () => {
    const qs = questions();
    expect(qs.map((q) => q.answer.toString(16))).toEqual(['8000008c', '80000040', 'c68633']);
    expect(wordAt(OBJDUMP_O2, 0x80000040)).toBe(0x00c68633);
    expect(parseHex('0x8000_0040')).toBe(0x80000040);
    expect(parseHex(' 80000040 ')).toBe(0x80000040);
    expect(parseHex('zz')).toBeNull();
  });
});

describe('the hand-encoding task', () => {
  it('the three lines are one each of formats I, R and S, and the check names the first wrong field', () => {
    expect(ENCODE_LINES.map((l) => formatOf(wordOf(l)))).toEqual(['I', 'R', 'S']);
    expect(firstDiff(wordOf('addi a0, zero, 7'), wordOf('addi a0, zero, 7'))).toBeNull();
    expect(t(firstDiff(wordOf('addi a1, zero, 7'), wordOf('addi a0, zero, 7'))!)).toMatch(/Поле rd \(биты 11–7\) не совпало: у вас 01011, а ассемблер записал туда 01010\./);
    expect(t(firstDiff(0, wordOf('sw a2, 0(sp)'))!)).toMatch(/Поле (imm\[11:5\]|rs2)/);
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its lessons and its exam', () => {
    expect(M10_MODULE.title.ru).toBe('Модуль 10. Язык машины: система команд RISC-V');
    expect(M10_MODULE.lessons).toEqual(['arch.stored-program', 'arch.isa-contract', 'arch.rv32i-instructions', 'arch.branches-loops', 'arch.stack-calls', 'arch.compiler-output', 'arch.m10.lab-strings', 'arch.m10.final']);
    expect(M10_MODULE.exam).toBe(EXAM_M10.id);
  });

  it('introduces the eighteen concepts of module 10 once each', () => {
    const intro = M10_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M10_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(18);
  });

  it('opens every lesson but the quiz with a story, keeps 15–40 minutes, sources and never more than two text sections in a row', () => {
    for (const l of M10_LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
      expect(l.sources?.ru.length, l.id).toBeGreaterThan(0);
      if (l.id !== 'arch.m10.final') expect(l.sections[0].id, l.id).toBe('story');
      let run = 0;
      for (const s of l.sections as Section[]) {
        run = s.kind === 'text' && s.role !== 'howto' ? run + 1 : 0;
        expect(run, `${l.id}/${s.id}`).toBeLessThanOrEqual(2);
      }
    }
  });

  it('every model has a howto and a caption, every quiz id exists, and every program task has a working demo and a solution', () => {
    const quiz = new Set(M10_QUIZ.map((q) => q.id));
    const tasks: string[] = [];
    for (const l of M10_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'arch.m10.program') {
          const key = (s.props as { task: string }).task;
          expect(PROGRAMS[key], key).toBeTruthy();
          expect(PROGRAMS[key].demo, key).toBeTruthy();
          tasks.push(key);
        }
      }
    expect(tasks).toEqual(['add2', 'max', 'popcount', 'fact', 'upper', 'count']);
    expect(Q.FINAL_IDS).toHaveLength(5);
  });
});

describe('the exam', () => {
  it('draws one of four functions (critical), gives the beyond task 10 % and wires every goal to a program of the exam widget', () => {
    const fn = EXAM_M10.tasks.filter((x) => x.pool === 'fn');
    expect(fn).toHaveLength(4);
    expect(fn.every((x) => x.critical)).toBe(true);
    const drawn = [fn[0], ...EXAM_M10.tasks.filter((x) => !x.pool)];
    expect(drawn.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(drawn.find((x) => x.beyond)!.weight).toBe(10);
    const props = EXAM_M10.inTab!.props as { programs: Record<string, string> };
    for (const p of EXAM_PROGRAMS) {
      expect(PROGRAMS[props.programs[p.id]], p.id).toBeTruthy();
      expect(PROGRAMS[p.key].task.id).toBe(`arch.m10.${p.key}`);
    }
    for (const x of fn) for (const g of x.kind === 'real' ? x.real.goals ?? [] : []) expect(g.on).toMatch(/^arch\.m10\.x\./);
    expect(EXAM_M10.explain).toHaveLength(2);
  });
});

describe('the Russian prose', () => {
  it('passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of SCENES) {
      for (const { p, b } of states(s)) for (const f of s.run(p, b) as Frame<any>[]) { lint(`${s.id}/${f.id}`, f.caption.ru); lint(`${s.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, (c.what as { ru: string }).ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
      lint(`${s.id}/done`, s.done?.ru);
    }
    for (const l of M10_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
      }
    }
    for (const [k, p] of Object.entries(PROGRAMS)) { lint(`${k}/text`, p.text.ru); lint(`${k}/demo`, p.demoText?.ru); for (const h of p.hints ?? []) lint(`${k}/hint`, h.ru); }
    for (const c of M10_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of M10_QUIZ) {
      lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
      if (q.kind === 'mcq') for (const o of q.options) lint(`${q.id}/${o.id}`, (o.why as { ru?: string } | undefined)?.ru);
    }
    for (const x of EXAM_M10.tasks) if (x.kind === 'real') lint(x.id, x.real.solution?.ru);
    for (const x of EXAM_M10.tasks) if (x.kind === 'quiz') lint(x.id, (x.item as { prompt: { ru: string } }).prompt.ru);
    lint('exam', EXAM_M10.intro.ru);
    expect(findings).toEqual([]);
  }, 60_000);
});
