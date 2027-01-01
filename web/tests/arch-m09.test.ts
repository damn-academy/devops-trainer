// @vitest-environment jsdom
// Module 9 of the course arch (optional, no exam): the Verilog model lights
// the line of every gate and its text comes from the engine; the FPGA model
// shows the engine's tables and a manual move lengthens the wires; the flow
// model's timing check fails at period 10 and passes after the cells move
// closer; a reference circuit passes every spec of the module, the two-bit
// adder is refused on two tables, and the demo runs on three; the quiz
// answers are computed by the engine; every scene frame keeps unique
// objects with cards inside the drawing; the editor shows the Verilog and
// FPGA tabs; and the Russian prose passes the style lint.

import { describe, expect, it, vi } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M09_CONCEPTS } from '../src/blocks/arch/m09/concepts';
import { ADD2C, ADD4C, FA, type M09Engine } from '../src/blocks/arch/m09/engine';
import { M09_EXPLAINERS, M09_LESSONS, M09_MODULE, M09_QUIZ } from '../src/blocks/arch/m09';
import * as L from '../src/blocks/arch/m09/lessons';
import * as S from '../src/blocks/arch/m09/logic-specs';
import { flowScene, PLACE_CLOSED, PLACE_FIRST, timing } from '../src/blocks/arch/m09/models/flow';
import { fpgaScene } from '../src/blocks/arch/m09/models/fpga';
import { textScene } from '../src/blocks/arch/m09/models/text';
import { F_BUG, F_SUM_ROWS, FINAL_IDS } from '../src/blocks/arch/m09/quiz';
import { VOTE_VERILOG } from '../src/blocks/arch/m09/verilog-text';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { setLang, t } from '../src/core/i18n';
import type { QuizItem, Section } from '../src/core/types';
import { chipDef, circuit, part } from '../src/engine/logic/build';
import { EventSim } from '../src/engine/logic/event';
import { flatten } from '../src/engine/logic/flatten';
import { checkFpga, mapToLuts, moveLut, place } from '../src/engine/logic/fpga';
import { checkChip } from '../src/engine/logic/spec';
import type { CircuitFile } from '../src/engine/logic/types';
import { toVerilog } from '../src/engine/logic/verilog';
import { mountLogicEditor } from '../src/engine/logic/editor/widget';
import { KINDS, outside, place as placeObjs } from '../src/engine/scene';

const ENG: M09Engine = { flatten, EventSim, toVerilog, mapToLuts, place, moveLut };
const SCENES = [textScene(ENG), fpgaScene(ENG), flowScene] as Scene<any>[];

function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    if (k.hidden) continue;
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0];
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  // The states reached by taps and actions, which change hidden knobs.
  if (s.id === 'arch.m09.text') for (const sel of ['x1', 'x2', 'a1', 'a2', 'o1', 'L0', 'L1', 'L7', 'L15']) out.push({ p: { ...base, sel }, b: new Set() });
  if (s.id === 'arch.m09.fpga') for (const circuit of ['fa', 'add2', 'add4']) {
    out.push({ p: { ...base, circuit, manual: true, pick: 'L1' }, b: new Set() });
    out.push({ p: { ...base, circuit, manual: true, moves: 'L1@4,0|L2@0,2' }, b: new Set() });
  }
  if (s.id === 'arch.m09.flow') for (let stage = 0; stage < 6; stage++) for (const closed of [false, true]) for (const period of [8, 10, 20]) out.push({ p: { ...base, stage, closed, period }, b: new Set() });
  return out;
}

describe('the facts of the models', () => {
  it('the Verilog model shows the engine’s text and lights the one line of every gate it selects', () => {
    const sc = textScene(ENG);
    const v = toVerilog(FA);
    for (const g of ['x1', 'x2', 'a1', 'a2', 'o1']) {
      const f = sc.run({ a: true, b: false, cin: true, view: 'struct', sel: g }, new Set()).at(-1)! as Frame<any>;
      expect(f.state.lines).toEqual(v.lines.map((l) => l.text));
      expect(f.state.hl, g).toHaveLength(1);
      expect(v.lines[f.state.hl[0]].part).toBe(g);
    }
    const f = sc.run({ a: true, b: false, cin: true, view: 'struct', sel: '' }, new Set()).at(-1)! as Frame<any>;
    expect([f.state.values.s, f.state.values.cout]).toEqual([0, 1]);
    const all = sc.run({ a: true, b: true, cin: true, view: 'struct', sel: '' }, new Set()).at(-1)! as Frame<any>;
    expect([all.state.values.s, all.state.values.cout]).toEqual([1, 1]);
  });

  it('the FPGA model shows the engine’s tables, and the manual moves lengthen the wires', () => {
    const sc = fpgaScene(ENG);
    const counts = (['fa', 'add2', 'add4'] as const).map((c) => (sc.run({ circuit: c, manual: false, moves: '', pick: '' }, new Set()).at(-1)! as Frame<any>).state.mapping.luts.length);
    expect(counts).toEqual([2, 4, 8]);
    const auto = sc.run({ circuit: 'add4', manual: false, moves: '', pick: '' }, new Set()).at(-1)! as Frame<any>;
    const moved = sc.run({ circuit: 'add4', manual: true, moves: 'L1@4,0', pick: '' }, new Set()).at(-1)! as Frame<any>;
    expect(moved.state.placement.length).toBeGreaterThan(auto.state.placement.length);
    expect(t(moved.caption)).toMatch(/больше|more/);
  });

  it('the flow model’s timing check fails at period 10 and passes after the cells move closer', () => {
    const first = timing(PLACE_FIRST), closed = timing(PLACE_CLOSED);
    expect(first.delay).toBeGreaterThan(14);
    expect(closed.delay).toBeLessThanOrEqual(14);
    expect(closed.wire).toBeLessThan(first.wire);
    const run = (closedCells: boolean) => flowScene.doneFor!(flowScene.run({ stage: 4, period: 14, closed: closedCells }, new Set()) as Frame<any>[], {});
    expect(run(false)!.ok).toBe(false);
    expect(run(true)!.ok).toBe(true);
    expect(flowScene.doneFor!(flowScene.run({ stage: 4, period: 20, closed: false }, new Set()) as Frame<any>[], {})!.ok).toBe(true);
  });
});

describe('the specs of the module', () => {
  const VOTE: CircuitFile = circuit('vote', chipDef('vote', ['a', 'b', 'c'], ['y'],
    [part('g1', 'and'), part('g2', 'and'), part('g3', 'and'), part('g4', 'or'), part('g5', 'or')],
    'a g1.a; b g1.b; b g2.a; c g2.b; a g3.a; c g3.b; g1.y g4.a; g2.y g4.b; g4.y g5.a; g3.y g5.b; g5.y y'));

  it('the circuit built from the vote text passes, and the engine writes it back as the same gate lines', () => {
    expect(checkChip(VOTE, 'vote', S.voteSpec).pass).toBe(true);
    const gates = (txt: string) => txt.split('\n').filter((l) => /^\s+(and|or)\s/.test(l)).map((l) => l.replace(/\s+/g, ' ').trim());
    expect(gates(toVerilog(VOTE).text).map((l) => l.split(' (')[0]).sort()).toEqual(gates(VOTE_VERILOG).map((l) => l.split(' (')[0]).sort());
  });

  it('the two-bit adder passes on three tables, is refused when it takes more, and the demo runs on three tables', () => {
    const r = checkFpga(S.ADD2_GATES, 'add2', S.add2Spec, { maxLuts: S.add2Spec.fpga!.maxLuts });
    expect(r.pass).toBe(true);
    expect(r.mapping!.luts).toHaveLength(3);
    // Every output depends on at most four inputs, so any correct circuit fits three tables; two are refused.
    expect(checkFpga(S.ADD2_GATES, 'add2', S.add2Spec, { maxLuts: 2 }).pass).toBe(false);
    expect(checkChip(S.ADD2_LUTS, S.ADD2_LUTS.main, { ...S.add2Spec, constraints: {} }).pass).toBe(true);
    expect(S.ADD2_LUTS.chips[0].parts.filter((p) => p.type === 'rom')).toHaveLength(3);
    expect(S.add2Demo.file).toBe(S.ADD2_LUTS);
  });

  it('the models’ adders are adders', () => {
    for (const [f, n] of [[ADD2C, 2], [ADD4C, 4]] as const) {
      const sim = new EventSim(flatten(f));
      for (let a = 0; a < 1 << n; a++) for (const b of [0, (1 << n) - 1, 1]) for (const cin of [0, 1]) {
        for (let k = 0; k < n; k++) { sim.set(`a${k}`, (a >> k) & 1); sim.set(`b${k}`, (b >> k) & 1); }
        sim.set('cin', cin);
        sim.settle();
        let got = 0;
        for (let k = 0; k < n; k++) got |= (sim.get(`s${k}`).v & 1) << k;
        got |= (sim.get('cout').v & 1) << n;
        expect(got, `${a}+${b}+${cin}`).toBe(a + b + cin);
      }
    }
  });
});

describe('the quiz answers are computed by the engine', () => {
  it('the Verilog bug is the a2 line: with cin there the adder is right, with a it loses the carry at 0 + 1 + 1', () => {
    const lines = t(F_BUG.code).split('\n');
    expect(lines[F_BUG.bug[0] - 1]).toContain('and a2 (a2_y, x1_y, a);');
    const fixed = lines.join('\n').replace('and a2 (a2_y, x1_y, a);', 'and a2 (a2_y, x1_y, cin);');
    expect(fixed.split('\n').slice(2, 7).join('\n')).toBe(toVerilog(FA).lines.filter((l) => l.part).map((l) => l.text).join('\n'));
    const buggy = structuredClone(FA);
    buggy.chips[0].wires = buggy.chips[0].wires.map(([x, y]) => (x === 'cin' && y === 'a2.b' ? ['a', 'a2.b'] : [x, y]) as [string, string]);
    const sim = new EventSim(flatten(buggy));
    sim.set('a', 0); sim.set('b', 1); sim.set('cin', 1); sim.settle();
    expect(sim.get('cout').v & 1).toBe(0);
  });

  it('the rows of the sum table are 1, 2, 4 and 7', () => {
    const s = mapToLuts(FA).luts.find((l) => l.signal === 's')!;
    const ones = s.table.map((v, i) => (v ? i : -1)).filter((i) => i >= 0 && i < 8);
    const right = (q: QuizItem) => (q.kind === 'mcq' ? t(q.options.find((o) => o.correct)!.text as never) : '');
    setLang('ru');
    expect(right(F_SUM_ROWS)).toBe(`${ones.slice(0, 3).join(', ')} и ${ones[3]}`);
  });
});

describe('the editor widget', () => {
  const ctx = () => ({ level: 'beginner' as const, lessonId: 'arch.hdl-intro', sectionId: 'vote', complete: vi.fn(), record: vi.fn(), openDoc: vi.fn() });
  const flush = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };
  it('shows the Verilog tab in the build phase', async () => {
    setLang('ru');
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLogicEditor(root, L.VOTE_EDITOR, ctx());
    await flush();
    [...root.querySelectorAll<HTMLButtonElement>('.le-capbtns button')].find((b) => b.textContent === 'Собрать самому')!.click();
    await flush();
    const tabs = [...root.querySelectorAll('button')].map((b) => b.textContent ?? '');
    expect(tabs).toContain('Verilog');
    m.dispose();
    root.remove();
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
            expect(outside(placeObjs(objs, KINDS), KINDS, s.size(narrow), 2), `${s.id} ${f.id} narrow=${narrow}`).toEqual([]);
            for (const o of objs) expect(o.card && s.cards[o.card], `${s.id} ${f.id} card of ${o.key}`).toBeTruthy();
          }
        }
      }
    }, 60_000);
  }
  it('the module registers its three models', () => {
    expect(M09_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan, lists its lessons and has no exam', () => {
    expect(M09_MODULE.title.ru).toBe('Модуль 9. От схемы к кремнию: HDL, FPGA, ASIC (по выбору)');
    expect(M09_MODULE.lessons).toEqual(['arch.hdl-intro', 'arch.fpga-lut', 'arch.asic-flow', 'arch.m09.final']);
    expect(M09_MODULE.exam).toBeUndefined();
    expect(M09_LESSONS.every((l) => l.tier === 'plus')).toBe(true);
    expect(M09_LESSONS[0].sections[0].id).toBe('story');
  });
  it('introduces the eight concepts of module 9 once each', () => {
    const intro = M09_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M09_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(8);
  });
  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M09_LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThanOrEqual(15);
      expect(l.minutes, l.id).toBeLessThanOrEqual(40);
      expect(l.sources?.ru.length, l.id).toBeGreaterThan(0);
      expect(new Set(l.sources!.ru.map((s) => s.url)).size, l.id).toBe(l.sources!.ru.length);
      let run = 0;
      for (const s of l.sections as Section[]) {
        run = s.kind === 'text' && s.role !== 'howto' ? run + 1 : 0;
        expect(run, `${l.id}/${s.id}`).toBeLessThanOrEqual(2);
      }
    }
  });
  it('every model has a howto and a caption, every quiz id exists, and every build task has a phone path, a spec and a demo', () => {
    const quiz = new Set(M09_QUIZ.map((q) => q.id));
    const specs = new Set(S.LOGIC_SPECS.map((s) => s.id));
    const demos = new Set([...S.LOGIC_DEMOS.map((d) => d.id), 'full-adder']);
    let editors = 0;
    for (const l of M09_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'logic.editor') {
          editors++;
          const p = s.props as { spec: string; demo?: string; phoneTask?: string; palette?: string[] };
          expect(specs.has(p.spec), p.spec).toBe(true);
          expect(p.phoneTask, p.spec).toBe('table');
          expect(p.demo && demos.has(p.demo), p.spec).toBeTruthy();
          const allowed = S.LOGIC_SPECS.find((x) => x.id === p.spec)!.constraints?.palette ?? [];
          for (const ty of p.palette ?? []) expect(allowed, `${p.spec}: ${ty}`).toContain(ty);
        }
      }
    expect(editors).toBe(2);
    expect(FINAL_IDS).toHaveLength(4);
    expect(new Set(M09_QUIZ.filter((q) => FINAL_IDS.includes(q.id)).map((q) => q.kind)).size).toBeGreaterThanOrEqual(2);
  });
  it('the add2 palette lists the library adders among the allowed chips', () => {
    expect(S.add2Spec.constraints!.palette).toEqual(expect.arrayContaining(['chip:HA', 'chip:FA']));
    expect(L.ADD2_EDITOR.library).toEqual(['HA', 'FA']);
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
      lint(`${s.id}/done`, s.done?.ru);
    }
    for (const l of M09_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text') lint(`${l.id}/${s.id}`, s.body.ru.replace(/```[\s\S]*?```/g, ''));
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
      }
    }
    for (const q of M09_QUIZ) lint(q.id, JSON.stringify(q).match(/"ru":"([^"]*)"/g)?.map((x) => x.slice(6, -1)).join(' '));
    for (const c of M09_CONCEPTS) lint(c.id, c.short.ru);
    expect(findings.join('\n')).toBe('');
  });
});
