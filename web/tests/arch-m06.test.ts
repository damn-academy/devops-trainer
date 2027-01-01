// @vitest-environment jsdom
// Module 6 of the course arch: the models compute with the real logic
// engine (the press table, the scales of formulas, the false 0 of a race),
// the Karnaugh map reaches a formula that lights segment e on the right
// digits, a reference circuit passes every spec of the module, including
// the chain of library chips the later modules build on, a chip that passed
// appears in the palette of a later task, every scene frame keeps unique
// objects with cards inside the drawing, the exam has its pools and weights,
// and the Russian prose passes the style lint.

import { describe, expect, it, vi } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M06_CONCEPTS } from '../src/blocks/arch/m06/concepts';
import { CRIT_PATH, EXAM_M06, HINDRANCE, RULES, SEG_C_EDITOR } from '../src/blocks/arch/m06/exam';
import { engineTable, parse, show, type LogicEngine } from '../src/blocks/arch/m06/formula';
import { M06_EXPLAINERS, M06_LESSONS, M06_MODULE, M06_QUIZ } from '../src/blocks/arch/m06';
import * as L from '../src/blocks/arch/m06/lessons';
import * as S from '../src/blocks/arch/m06/logic-specs';
import { keysScene } from '../src/blocks/arch/m06/models/keys';
import { bestGroup, cellValue, groupProblem, kmapScene, NAMES, term } from '../src/blocks/arch/m06/models/kmap';
import { raceRun, raceScene } from '../src/blocks/arch/m06/models/race';
import { SCALES_START, SCALES_STEPS, scalesScene } from '../src/blocks/arch/m06/models/scales';
import { FINAL_IDS } from '../src/blocks/arch/m06/quiz';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { setLang, t } from '../src/core/i18n';
import type { QuizItem, Section } from '../src/core/types';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { EventSim } from '../src/engine/logic/event';
import { flatten } from '../src/engine/logic/flatten';
import { behaviouralResolver, libraryFile, mergeLibrary, promote } from '../src/engine/logic/library';
import type { ChipSpec } from '../src/engine/logic/spec';
import { saveLibraryChip } from '../src/engine/logic/storage';
import type { CircuitFile } from '../src/engine/logic/types';
import { mountLogicEditor } from '../src/engine/logic/editor/widget';
import { KINDS, outside, place } from '../src/engine/scene';

const ENG: LogicEngine = { flatten, EventSim };
const SCENES = [keysScene(ENG), scalesScene(ENG), kmapScene, raceScene(ENG)] as Scene<any>[];
const SPECS = new Map<string, ChipSpec>(S.LOGIC_SPECS.flatMap((s) => [[s.id, s] as [string, ChipSpec], ...(s.library ? [[s.library.chip, { ...s, id: s.library.chip }] as [string, ChipSpec]] : [])]));

function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    if (k.hidden) continue;
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0];
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  return out;
}

const table = (inputs: string[], f: (v: number[]) => number) => Array.from({ length: 1 << inputs.length }, (_, r) => f(inputs.map((_, i) => (r >> (inputs.length - 1 - i)) & 1)));

describe('the facts of the models', () => {
  it('the press table of the keys model is the engine’s answer for press = l·r·¬o + k on all 16 rows', () => {
    const f = keysScene(ENG).run({ l: true, r: true, o: false, k: false, gates: false }, new Set()).at(-1)! as Frame<any>;
    expect(f.state.table).toEqual(table(['l', 'r', 'o', 'k'], ([l, r, o, k]) => (l & r & (o ^ 1)) | k));
    expect(f.state.press).toBe(1);
    const open = keysScene(ENG).run({ l: true, r: true, o: true, k: false, gates: false }, new Set());
    expect(keysScene(ENG).asks![0].resolve(open, { l: true, r: true, o: true, k: false })).toBe('dark');
  });

  it('every true law of the scales keeps the table, every wrong rewrite changes it, and the formula ends as A', () => {
    const start = engineTable(ENG, parse(SCALES_START), ['A', 'B']);
    expect(start).toEqual([0, 0, 1, 1]);
    for (const s of SCALES_STEPS) {
      expect(engineTable(ENG, parse(s.right), ['A', 'B']), s.id).toEqual(start);
      expect(engineTable(ENG, parse(s.wrong), ['A', 'B']), s.id).not.toEqual(start);
    }
    expect(show(parse(SCALES_STEPS.at(-1)!.right))).toBe('A');
  });

  it('the false 0 lasts as long as the inverter delay, only on a falling A, and the product B·C removes it', () => {
    for (const inv of [1, 2, 3, 4]) {
      const r = raceRun(ENG, inv, false, true);
      expect(r.glitch, `inv=${inv}`).not.toBeNull();
      expect(r.glitch![1] - r.glitch![0] + 1, `inv=${inv}`).toBe(inv);
      expect(raceRun(ENG, inv, true, true).glitch, `inv=${inv} cover`).toBeNull();
      expect(raceRun(ENG, inv, false, false).glitch, `inv=${inv} rise`).toBeNull();
    }
    const sc = raceScene(ENG);
    expect(sc.asks![0].resolve(sc.run({ inv: 2, cover: true, edge: 'fall' }, new Set()), { inv: 2, cover: true, edge: 'fall' })).toBe('gone');
  });

  it('the Karnaugh map covers segment e with the largest groups and reaches ¬b2·¬b0 + b1·¬b0', () => {
    for (const seg of ['e', 'g', 'c']) {
      const covered = new Set<number>();
      const terms: string[] = [];
      for (let g = bestGroup(seg, covered); g; g = bestGroup(seg, covered)) {
        expect(groupProblem(seg, g), `${seg} ${g}`).toBeNull();
        g.forEach((c) => covered.add(c));
        terms.push(term(g));
      }
      const f = engineTable(ENG, parse(terms.join(' + ')), NAMES);
      for (let n = 0; n < 10; n++) expect(f[n], `${seg} digit ${n}: ${terms.join(' + ')}`).toBe(cellValue(seg, n));
      if (seg === 'e') expect(terms.sort()).toEqual(['b1·¬b0', '¬b2·¬b0'].sort());
    }
    expect(groupProblem('e', [0, 1])).not.toBeNull();
    expect(groupProblem('e', [0, 5])).not.toBeNull();
  });
});

// ── reference circuits ──

const REF: Record<string, () => CircuitFile> = {
  'arch.m06.press': () => circuit('press', chipDef('press', ['l', 'r', 'o', 'k'], ['press'], [part('n1', 'not'), part('g1', 'and', { inputs: 3 }), part('g2', 'or')], 'o n1.a; l g1.a; r g1.b; n1.y g1.c; g1.y g2.a; k g2.b; g2.y press')),
  'arch.m06.simplify': () => circuit('s', chipDef('s', ['a', 'b', 'c'], ['y'], [part('n', 'not'), part('g1', 'and'), part('g2', 'and'), part('o', 'or')], 'a n.a; a g1.a; c g1.b; n.y g2.a; b g2.b; g1.y o.a; g2.y o.b; o.y y')),
  'arch.m06.xor-nand': () => circuit('x', chipDef('x', ['a', 'b'], ['y'], [part('n1', 'nand'), part('n2', 'nand'), part('n3', 'nand'), part('n4', 'nand')], 'a n1.a; b n1.b; a n2.a; n1.y n2.b; n1.y n3.a; b n3.b; n2.y n4.a; n3.y n4.b; n4.y y')),
  'arch.m06.seg-e': () => circuit('e', chipDef('e', ['b3', 'b2', 'b1', 'b0'], ['e'], [part('n0', 'not'), part('n2', 'not'), part('o', 'or'), part('g', 'and')], 'b0 n0.a; b2 n2.a; n2.y o.a; b1 o.b; n0.y g.a; o.y g.b; g.y e')),
  'arch.m06.mux2': () => circuit('m', chipDef('m', ['d0', 'd1', 's'], ['y'], [part('n', 'not'), part('g0', 'and'), part('g1', 'and'), part('o', 'or')], 's n.a; n.y g0.a; d0 g0.b; s g1.a; d1 g1.b; g0.y o.a; g1.y o.b; o.y y')),
  'arch.m06.dec2': () => circuit('d', chipDef('d', ['s0', 's1'], ['y0', 'y1', 'y2', 'y3'], [part('n0', 'not'), part('n1', 'not'), part('a0', 'and'), part('a1', 'and'), part('a2', 'and'), part('a3', 'and')],
    's0 n0.a; s1 n1.a; n1.y a0.a; n0.y a0.b; n1.y a1.a; s0 a1.b; s1 a2.a; n0.y a2.b; s1 a3.a; s0 a3.b; a0.y y0; a1.y y1; a2.y y2; a3.y y3')),
  'arch.m06.bus': () => circuit('b', chipDef('b', ['d0', 'd1', 's'], ['line'], [part('n', 'not'), part('t0', 'tri'), part('t1', 'tri')], 's n.a; d0 t0.a; n.y t0.en; d1 t1.a; s t1.en; t0.y line; t1.y line')),
  'arch.m06.parity4': () => circuit('p', chipDef('p', ['a', 'b', 'c', 'd'], ['p'], [part('x1', 'xor'), part('x2', 'xor'), part('x3', 'xor')], 'a x1.a; b x1.b; c x2.a; d x2.b; x1.y x3.a; x2.y x3.b; x3.y p')),
  'arch.m06.alarm': () => circuit('a', chipDef('a', ['g', 'd', 'w', 'p'], ['siren'], [part('o1', 'or'), part('g1', 'and'), part('o2', 'or')], 'd o1.a; w o1.b; g g1.a; o1.y g1.b; g1.y o2.a; p o2.b; o2.y siren')),
  'arch.m06.majority': () => circuit('m', chipDef('m', ['a', 'b', 'c'], ['y'], [part('g1', 'and'), part('g2', 'and'), part('g3', 'and'), part('o', 'or', { inputs: 3 })], 'a g1.a; b g1.b; a g2.a; c g2.b; b g3.a; c g3.b; g1.y o.a; g2.y o.b; g3.y o.c; o.y y')),
  'arch.m06.parity3': () => circuit('p', chipDef('p', ['a', 'b', 'c'], ['odd'], [part('x1', 'xor'), part('x2', 'xor')], 'a x1.a; b x1.b; x1.y x2.a; c x2.b; x2.y odd')),
  'arch.m06.seg-c': () => circuit('c', chipDef('c', ['b3', 'b2', 'b1', 'b0'], ['c'], [part('n', 'not'), part('o1', 'or'), part('o2', 'or')], 'b1 n.a; b0 o1.a; n.y o1.b; o1.y o2.a; b2 o2.b; o2.y c')),
};

/** Passes `file` against its spec and, if the spec feeds the library, returns the library file. */
function pass(file: CircuitFile, specId: string, libs: CircuitFile[] = []): CircuitFile | null {
  const merged = mergeLibrary(file, libs);
  const spec = SPECS.get(specId)!;
  const r = promote(merged, merged.main, spec, SPECS);
  expect(r.pass, `${specId}: ${JSON.stringify([r.error, r.violations, r.mismatch])}`).toBe(true);
  return spec.library ? libraryFile(merged, merged.main, spec.library.chip, spec.library.label) : null;
}

describe('the specs of the module', () => {
  it('a reference circuit passes every spec that is not built from the library', () => {
    for (const [id, make] of Object.entries(REF)) pass(make(), id);
  });

  it('the chain NOT → AND → OR, XOR, MUX2 → MUX4, DEC2 and the whole decimal decoder BCD7 is built from learner chips', async () => {
    const NOT = pass(circuit('n', chipDef('n', ['a'], ['y'], [part('n1', 'nand')], 'a n1.a; a n1.b; n1.y y')), 'arch.m06.not-nand')!;
    const AND = pass(circuit('a', chipDef('a', ['a', 'b'], ['y'], [part('n1', 'nand'), part('i', 'chip:NOT')], 'a n1.a; b n1.b; n1.y i.a; i.y y')), 'arch.m06.and-nand', [NOT])!;
    const OR = pass(circuit('o', chipDef('o', ['a', 'b'], ['y'], [part('i1', 'chip:NOT'), part('i2', 'chip:NOT'), part('n1', 'nand')], 'a i1.a; b i2.a; i1.y n1.a; i2.y n1.b; n1.y y')), 'arch.m06.or-nand', [NOT])!;
    const XOR = pass(REF['arch.m06.xor-nand'](), 'arch.m06.xor-nand')!;
    const MUX2 = pass(REF['arch.m06.mux2'](), 'arch.m06.mux2')!;
    const MUX4 = pass(circuit('m4', chipDef('m4', ['d0', 'd1', 'd2', 'd3', 's0', 's1'], ['y'], [part('m0', 'chip:MUX2'), part('m1', 'chip:MUX2'), part('m2', 'chip:MUX2')],
      'd0 m0.d0; d1 m0.d1; s0 m0.s; d2 m1.d0; d3 m1.d1; s0 m1.s; m0.y m2.d0; m1.y m2.d1; s1 m2.s; m2.y y')), 'arch.m06.mux4', [MUX2])!;
    const DEC2 = pass(REF['arch.m06.dec2'](), 'arch.m06.dec2')!;
    expect([NOT, AND, OR, XOR, MUX2, MUX4, DEC2].map((f) => f.main)).toEqual(['NOT', 'AND', 'OR', 'XOR', 'MUX2', 'MUX4', 'DEC2']);

    // The lab: each segment from the library chips. Segments as sums over the digit code with × for 10–15.
    const segs: Record<string, string> = { a: 'b3 + b1 + b2·b0 + ¬b2·¬b0', b: '¬b2 + b1·b0 + ¬b1·¬b0', c: 'b0 + ¬b1 + b2', d: 'b3 + ¬b2·¬b0 + b1·¬b0 + ¬b2·b1 + b2·¬b1·b0', e: '¬b2·¬b0 + b1·¬b0', f: 'b3 + ¬b1·¬b0 + b2·¬b1 + b2·¬b0', g: 'b3 + b2·¬b1 + ¬b2·b1 + b1·¬b0' };
    for (const [s, f] of Object.entries(segs)) {
      const v = engineTable(ENG, parse(f), NAMES);
      for (let n = 0; n < 10; n++) expect(v[n], `segment ${s} digit ${n}`).toBe(S.lit(n, s));
    }
    // Build the decoder with learner chips only: NOT, AND, OR (two-input), wired by a small formula compiler.
    const parts: ReturnType<typeof part>[] = [];
    const wires: string[] = [];
    let k = 0;
    const nots = new Map<string, string>();
    const node = (f: ReturnType<typeof parse>): string => {
      if (f.k === 'var') return f.n;
      if (f.k === 'not') {
        const a = node(f.a);
        if (!nots.has(a)) { const id = `i${k++}`; parts.push(part(id, 'chip:NOT')); wires.push(`${a} ${id}.a`); nots.set(a, `${id}.y`); }
        return nots.get(a)!;
      }
      if (f.k === 'const') throw new Error('no constants');
      return f.xs.map(node).reduce((x, y) => { const id = `g${k++}`; parts.push(part(id, f.k === 'and' ? 'chip:AND' : 'chip:OR')); wires.push(`${x} ${id}.a`, `${y} ${id}.b`); return `${id}.y`; });
    };
    for (const s of S.SEGMENTS) wires.push(`${node(parse(segs[s]))} ${s}`);
    const built = structuredClone(S.BCD7_START);
    const main = built.chips.find((c) => c.id === built.main)!;
    main.parts.push(...parts);
    main.wires.push(...wires.map((w) => w.split(' ') as [string, string]));
    const BCD7 = pass(built, 'arch.m06.bcd7', [NOT, AND, OR])!;
    expect(BCD7.main).toBe('BCD7');

    // The library chips survive the storage and appear in the palette of a later task.
    for (const f of [NOT, AND, OR, XOR, MUX2, MUX4, DEC2, BCD7]) await saveLibraryChip('arch', f);
  });

  it('the palette limits are read by the check: a NOT chip is refused where the task allows only NAND', () => {
    const NOT = pass(circuit('n', chipDef('n', ['a'], ['y'], [part('n1', 'nand')], 'a n1.a; a n1.b; n1.y y')), 'arch.m06.not-nand')!;
    const xor = mergeLibrary(circuit('x', chipDef('x', ['a', 'b'], ['y'], [part('i', 'chip:NOT'), part('n1', 'nand'), part('n2', 'nand')], 'a n1.a; b n1.b; n1.y i.a; i.y n2.a; b n2.b; n2.y y')), [NOT]);
    const r = promote(xor, xor.main, SPECS.get('arch.m06.xor-nand')!, SPECS, { behavioural: behaviouralResolver(xor, SPECS) } as never);
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.code)).toContain('palette');
  });

  it('the critical path check reads the engine’s delay: the chain of three XORs fails, the tree of two passes', () => {
    const chain = structuredClone(S.PARITY_CHAIN);
    const r = promote(chain, chain.main, SPECS.get('arch.m06.parity4')!, SPECS);
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.code)).toContain('max-delay');
  });

  it('a wrong answer is named by its row: an OR where the alarm needs the AND', () => {
    const wrong = circuit('a', chipDef('a', ['g', 'd', 'w', 'p'], ['siren'], [part('o1', 'or'), part('g1', 'or'), part('o2', 'or')], 'd o1.a; w o1.b; g g1.a; o1.y g1.b; g1.y o2.a; p o2.b; o2.y siren'));
    expect(promote(wrong, wrong.main, SPECS.get('arch.m06.alarm')!, SPECS).pass).toBe(false);
  });
});

describe('the editor widget with the learner’s library', () => {
  const ctx = () => ({ level: 'beginner' as const, lessonId: 'arch.mux-decoder', sectionId: 'mux4', complete: vi.fn(), record: vi.fn(), openDoc: vi.fn() });
  const flush = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

  it('offers MUX2 in the palette of the MUX4 task once it has passed', async () => {
    setLang('ru');
    const MUX2 = pass(REF['arch.m06.mux2'](), 'arch.m06.mux2')!;
    await saveLibraryChip('arch', MUX2);
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLogicEditor(root, L.MUX4_EDITOR, ctx());
    await flush();
    [...root.querySelectorAll<HTMLButtonElement>('.le-capbtns button')].find((b) => b.textContent === 'Собрать самому')!.click();
    await flush();
    const items = [...root.querySelectorAll<HTMLButtonElement>('.le-pal-item')].map((b) => b.textContent ?? '');
    expect(items.some((x) => x.includes('MUX2')), items.join(' | ')).toBe(true);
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
    });
  }

  it('the module registers its four models', () => {
    expect(M06_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its lessons and its exam', () => {
    expect(M06_MODULE.title.ru).toBe('Модуль 6. Логика и булева алгебра');
    expect(M06_MODULE.title.en).toBe('Module 6. Logic and Boolean algebra');
    expect(M06_MODULE.lessons).toEqual(['arch.truth-tables', 'arch.boolean-algebra', 'arch.nand-universal', 'arch.karnaugh', 'arch.mux-decoder', 'arch.gate-delay', 'arch.m06.lab-seven-segment', 'arch.m06.final']);
    expect(M06_MODULE.exam).toBe(EXAM_M06.id);
  });

  it('introduces the seventeen concepts of module 6 once each', () => {
    const intro = M06_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M06_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(17);
  });

  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M06_LESSONS) {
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

  it('every model has a howto and a caption, every quiz id exists, and every build task has a phone path and a module spec', () => {
    const quiz = new Set(M06_QUIZ.map((q) => q.id));
    const specs = new Set(S.LOGIC_SPECS.map((s) => s.id));
    const demos = new Set(S.LOGIC_DEMOS.map((d) => d.id));
    let editors = 0;
    for (const l of M06_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'logic.editor') {
          editors++;
          const p = s.props as { spec: string; demo?: string; phoneTask?: string };
          expect(specs.has(p.spec), p.spec).toBe(true);
          expect(p.phoneTask, p.spec).toBe('table');
          if (p.demo) expect(demos.has(p.demo), p.demo).toBe(true);
        }
      }
    expect(editors).toBe(13);
    expect(FINAL_IDS).toHaveLength(5);
  });

  it('the multiple-choice answers are right: the true option of each item is computed from the module', () => {
    const right = (q: QuizItem) => (q.kind === 'mcq' ? t(q.options.find((o) => o.correct)!.text as never) : '');
    expect(right(CRIT_PATH)).toBe('5');
    expect(right(HINDRANCE)).toMatch(/X \+ Y/);
  });
});

describe('the exam', () => {
  it('draws one of three rules (critical), gives the beyond task 10 % and wires every real task to an editor', () => {
    const rule = EXAM_M06.tasks.filter((x) => x.pool === 'rule');
    expect(rule).toHaveLength(3);
    expect(rule.every((x) => x.critical)).toBe(true);
    const drawn = [rule[0], ...EXAM_M06.tasks.filter((x) => !x.pool)];
    expect(drawn.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(drawn.find((x) => x.beyond)!.weight).toBe(10);
    const editors = (EXAM_M06.inTab!.props as { editors: Record<string, { id: string; spec: string }> }).editors;
    for (const r of RULES) expect(editors[`rule-${r.id}`].spec).toBe(r.editor.spec);
    expect(editors['seg-c'].id).toBe(SEG_C_EDITOR.id);
    for (const x of EXAM_M06.tasks) if (x.kind === 'real') for (const g of (x.real!.goals ?? [])) expect(Object.values(editors).some((e) => e.id === g.on), g.on).toBe(true);
    expect(EXAM_M06.explain).toHaveLength(2);
  });
});

describe('the Russian prose', () => {
  it('passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of SCENES) {
      for (const { p, b } of states(s)) for (const f of s.run(p, b) as Frame<any>[]) { lint(`${s.id}/${f.id}`, f.caption.ru); lint(`${s.id}/${f.id}/stop`, f.stop?.note.ru); }
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
    }
    for (const l of M06_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
        if (s.kind === 'widget') lint(`${l.id}/${s.id}/task`, (s.props as { task?: { ru: string } }).task?.ru);
      }
    }
    for (const c of M06_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of M06_QUIZ) lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
    for (const x of EXAM_M06.tasks) if (x.kind === 'real') lint(x.id, x.real!.solution?.ru);
    lint('exam', EXAM_M06.intro.ru);
    expect(findings).toEqual([]);
  });
});
