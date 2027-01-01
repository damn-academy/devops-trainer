// @vitest-environment jsdom
// Module 1 of the course arch: the facts the models show (the machine word
// of `add a2, a3, a2` assembled by the course's RISC-V assembler, the delays
// of the keypress path, the errors on a noisy wire, the relay chain), every
// scene frame on a desktop and a phone (unique objects inside the drawing,
// a card for every object), the answers of the prediction questions
// computed from the models, the goal of the real Linux machine on command
// logs, the exam's pools and editors, and the Russian style of the prose.

import { describe, expect, it } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M01_CONCEPTS } from '../src/blocks/arch/m01/concepts';
import { EXAM_M01, OR_EXAM_EDITOR, SITUATIONS } from '../src/blocks/arch/m01/exam';
import { M01_EXPLAINERS, M01_LESSONS, M01_MODULE, M01_QUIZ } from '../src/blocks/arch/m01';
import { keypressRun, keypressScene, keypressTimes } from '../src/blocks/arch/m01/keypress';
import { ASM, FIELDS, addBits, levelsRun, levelsScene, PRICE, SUM, TOTAL, WORD } from '../src/blocks/arch/m01/levels';
import { AND_EDITOR, grew, IRQ_CHECK, ttyCount } from '../src/blocks/arch/m01/lessons';
import { LOGIC_SPECS } from '../src/blocks/arch/m01/logic-specs';
import { errorsOf, marginRun, marginScene } from '../src/blocks/arch/m01/margin';
import { FINAL_IDS, POLL } from '../src/blocks/arch/m01/quiz';
import { relayRun, relayScene } from '../src/blocks/arch/m01/relay';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { evaluateCheck } from '../src/core/check';
import { t, type Bi } from '../src/core/i18n';
import type { Facts, Section, TermRecord } from '../src/core/types';
import { assemble } from '../src/engine/rvlab/asm';
import { KINDS, outside, place } from '../src/engine/scene';

const SCENES = [keypressScene, marginScene, relayScene, levelsScene] as Scene<any>[];

/** Every knob value and every break of a scene, one at a time. */
function states(s: Scene<any>): { p: Params; b: Set<string> }[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [{ p: base, b: new Set<string>() }];
  for (const k of s.knobs ?? []) {
    const vals = k.kind === 'choice' ? (k.options ?? []).map((o) => o.id) : k.kind === 'toggle' ? [true, false] : [k.min ?? 0, k.max ?? 0, ((k.min ?? 0) + (k.max ?? 0)) / 2];
    for (const v of vals) out.push({ p: { ...base, [k.id]: v }, b: new Set() });
  }
  for (const br of s.breaks ?? []) out.push({ p: base, b: new Set([br.id]) });
  return out;
}

describe('the facts of the models', () => {
  it('the machine word of the levels model is what the course assembler makes of the clang instruction', () => {
    const r = assemble(`${ASM}\n`);
    expect(r.ok, JSON.stringify(r.errors)).toBe(true);
    const b = r.text.bytes;
    expect((b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0).toBe(WORD);
    expect(WORD).toBe(0x00c68633);
    expect(FIELDS.map((f) => f.bits).join('')).toHaveLength(32);
  });

  it('the adder slices add 120 and 45 to 165 with the carries of column addition', () => {
    const a = addBits(TOTAL, PRICE);
    expect(parseInt(a.sum.slice().reverse().join(''), 2)).toBe(SUM);
    expect(a.sum.slice().reverse().join('')).toBe('10100101');
  });

  it('the keypress path: the totals of the four settings and the answer of the prediction', () => {
    expect(+keypressTimes(125, 60).total.toFixed(1)).toBe(27.7);
    expect(+keypressTimes(1000, 60).total.toFixed(1)).toBe(24.2);
    expect(+keypressTimes(125, 144).total.toFixed(1)).toBe(18);
    expect(+keypressTimes(1000, 144).total.toFixed(1)).toBe(14.5);
    const k = keypressTimes(125, 60);
    expect(k.mon).toBeGreaterThan(k.kbd);
    expect(k.pc).toBeLessThan(2);
    const ask = keypressScene.asks!.find((a) => a.id === 'usb-1000')!;
    expect(ask.resolve(keypressRun({ usb: '1000', hz: '60' }), { usb: '1000', hz: '60' })).toBe('lt');
    const right = POLL.kind === 'mcq' ? POLL.options.find((o) => o.correct)! : null;
    expect(t(right!.text as Bi)).toBe(t({ ru: '14,5\u00a0мс', en: '14.5\u00a0ms' }));
  });

  it('a wire with two levels reads everything at 0.5 V of interference, one with ten levels does not', () => {
    const last = (p: Params) => marginRun(p).at(-1)!.state;
    expect(errorsOf(last({ levels: '2', noise: 0.5 }))).toBe(0);
    expect(errorsOf(last({ levels: '2', noise: 1 }))).toBe(0);
    expect(errorsOf(last({ levels: '10', noise: 0.5 }))).toBeGreaterThanOrEqual(4);
    expect(marginScene.asks![0].resolve(marginRun({ levels: '10', noise: 0.5 }), { levels: '10', noise: 0.5 })).toBe('many');
  });

  it('the relay chain lights the lamp, and a long wire stops it at relay 2', () => {
    expect(relayRun({ button: true }, new Set()).at(-1)!.state.lamp).toBe(true);
    const broken = relayRun({ button: true }, new Set(['long'])).at(-1)!;
    expect(broken.state.lamp).toBe(false);
    expect(broken.state.contact1).toBe(true);
    expect(relayRun({ button: false }, new Set()).at(-1)!.state.lamp).toBe(false);
    expect(relayScene.asks![0].resolve(relayRun({ button: true }, new Set(['long'])), { button: true })).toBe('no');
  });

  it('the relay drawing links the armature to the contact with a rod of constant length', () => {
    const rodOf = (state: 'on' | 'off') => {
      const els = KINDS['arch-relay'].draw({ key: 'r', kind: 'arch-relay', x: 0, y: 0, w: 110, h: 90, state, props: { armature: 'armature' } } as never, {} as never).filter(Boolean) as SVGElement[];
      const rod = els.find((e) => e.getAttribute('class') === 'am-rod')!;
      expect(rod, state).toBeTruthy();
      expect(els.some((e) => (e.getAttribute('class') ?? '').startsWith('am-armature')), state).toBe(true);
      return Number(rod.getAttribute('y1')) - Number(rod.getAttribute('y2'));
    };
    expect(rodOf('on')).toBeCloseTo(rodOf('off'), 6);
  });

  it('the levels model goes down all seven steps, and the knob jumps to each', () => {
    const f = levelsRun();
    expect([...new Set(f.map((x) => x.state.level))]).toEqual(['l5', 'l4', 'l3', 'l2', 'l1', 'l0', 'dev']);
    for (const l of ['l5', 'l4', 'l3', 'l2', 'l1', 'l0', 'dev']) expect(f[levelsScene.jump!({ kind: 'param', id: 'level', value: l } as never, f, { level: l })!].state.level).toBe(l);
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

  it('the module registers its four scenes', () => {
    expect(M01_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its four lessons and its exam', () => {
    expect(M01_MODULE.title.ru).toBe('Модуль 1. Путь нажатия клавиши: компьютер как лестница машин');
    expect(M01_MODULE.title.en).toBe('Module 1. The path of a keypress: the computer as a ladder of machines');
    expect(M01_MODULE.lessons).toEqual(['arch.keypress-journey', 'arch.bits-and-switches', 'arch.levels-of-machines', 'arch.m01.final']);
    expect(M01_MODULE.exam).toBe(EXAM_M01.id);
  });

  it('introduces the ten concepts of module 1, each with a glossary text', () => {
    const ids = ['arch.bit', 'arch.switch', 'arch.logic-level', 'arch.gate-idea', 'arch.abstraction-level', 'arch.virtual-machine-level', 'arch.interpretation', 'arch.translation', 'arch.tanenbaum-levels', 'arch.interrupt-idea'];
    expect(M01_LESSONS.flatMap((l) => l.introduces).sort()).toEqual([...ids].sort());
    expect(M01_CONCEPTS.map((c) => c.id).sort()).toEqual([...ids].sort());
  });

  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M01_LESSONS) {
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

  it('every living model has a howto and a caption, and every quiz id exists', () => {
    const quiz = new Set(M01_QUIZ.map((q) => q.id));
    for (const l of M01_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
      }
    expect(FINAL_IDS).toHaveLength(5);
  });

  it('the circuit editor sections use the module specs', () => {
    const specs = LOGIC_SPECS.map((s) => s.id);
    expect(specs).toContain(AND_EDITOR.spec);
    expect(specs).toContain(OR_EXAM_EDITOR.spec);
    const and = LOGIC_SPECS.find((s) => s.id === 'arch.m01.and-keys')!;
    const o = new Uint32Array(1);
    and.comb!(Uint32Array.of(1, 1), o, {} as never); expect(o[0]).toBe(1);
    and.comb!(Uint32Array.of(1, 0), o, {} as never); expect(o[0]).toBe(0);
  });
});

describe('the real machine goal', () => {
  const table = (n: number) => `           CPU0\n  0:       5000   IO-APIC   2-edge      timer\n  1:         10   IO-APIC   1-edge      i8042\n  4:   ${String(n).padStart(8)}   IO-APIC   4-edge      ttyS0\nNMI:          0   Non-maskable interrupts\nERR:          0\n`;
  const rec = (line: string, out = ''): TermRecord => ({ line, exit: 0, out });
  const facts = (main: TermRecord[]) => ({ term: { main } }) as unknown as Facts;

  it('reads the ttyS0 counter from the table the lesson machine prints', () => {
    expect(ttyCount(table(296))).toBe(296);
    expect(ttyCount('no such line')).toBeNull();
  });

  it('counts when two snapshots show ttyS0 grown by 10 or more, and explains what is missing otherwise', () => {
    expect(grew([rec('cat /proc/interrupts', table(83)), rec('echo hello'), rec('cat /proc/interrupts', table(240))])).toBe(true);
    expect(evaluateCheck(IRQ_CHECK, facts([rec('cat /proc/interrupts', table(83)), rec('cat /proc/interrupts', table(240))])).pass).toBe(true);
    const one = evaluateCheck(IRQ_CHECK, facts([rec('cat /proc/interrupts', table(83))]));
    expect(one.pass).toBe(false);
    expect(one.failIndex).toBe(0);
    const small = evaluateCheck(IRQ_CHECK, facts([rec('cat /proc/interrupts', table(83)), rec('cat /proc/interrupts', table(88))]));
    expect(small.pass).toBe(false);
    expect(small.failIndex).toBe(1);
  });
});

describe('the exam', () => {
  it('draws one of six level situations, requires the OR circuit and gives the beyond task 10 %', () => {
    const level = EXAM_M01.tasks.filter((x) => x.pool === 'level');
    expect(level).toHaveLength(6);
    expect(new Set(SITUATIONS.map((s) => s.level)).size).toBe(6);
    const or = EXAM_M01.tasks.find((x) => x.id === 'or-keys')!;
    expect(or.critical).toBe(true);
    const beyond = EXAM_M01.tasks.find((x) => x.beyond)!;
    expect(beyond.weight / (50 + 40 + beyond.weight)).toBeCloseTo(0.1);
    expect((EXAM_M01.inTab!.props as { editors: Record<string, { id: string }> }).editors['or-keys'].id).toBe(OR_EXAM_EDITOR.id);
    expect(EXAM_M01.explain).toHaveLength(6);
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
    for (const l of M01_LESSONS) for (const s of l.sections as Section[]) {
      if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
      if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
    }
    for (const c of M01_CONCEPTS) lint(c.id, c.short.ru);
    expect(findings).toEqual([]);
  });
});
