// Fixes of the beginner UX report of 31.12.2026 (foundations/math/reviews/
// ux-2026-12-31.ru.md) in the first lessons of csmath modules 3 and 4: sets
// and the Venn diagram, induction with the dominoes and the trominoes.
//
// - #2: quiz texts other than math items are not typeset, so a `$…$` or a
//   TeX command in them reaches the learner as raw code. No such text in the
//   quizzes and exams of modules 0–4.
// - #10: the Venn model opens on A ∪ B already shaded, the first lesson mount
//   offers only the operations it explains, the second one comes after the
//   complement is taught, and the delta line never reports a non-change.
// - #12: the dominoes open with the base and the step on and the first domino
//   down; a change lands on the result and the caption says what is on screen.
// - #1, #13: every placed tromino has a colour of its own, the opening frame
//   already shows the first piece, and the total stays hidden until the end.
// - #18: the worked proof writes its chain one transformation per line.
// - #22: learner-facing texts of modules 3 and 4 name lessons by title, not
//   by internal numbers such as «уроке 4.5».
// - Persona rerun of 01.01.2027: every csmath section can be completed (a
//   displayed formula is a text section, which counts once seen), and the
//   set task names the elements a learner who forgot the frame U left out.

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Bi } from '../src/core/i18n';
import type { Lesson, QuizItem, Section } from '../src/core/types';
import { moduleOfLesson } from '../src/blocks/csmath/concepts';
import { parseSetExpr } from '../src/blocks/csmath/m03/logic';
import { presetsOf, vennRun, vennScene } from '../src/blocks/csmath/m03/venn';
import { dominoesScene, dominoRun, N_DOMINOES } from '../src/blocks/csmath/m04/dominoes';
import { TILE_CLASSES, trominoRun, trominoScene } from '../src/blocks/csmath/m04/tromino';
import { checkAnswer } from '../src/engine/mathcheck/check';
import type { MathSpec } from '../src/engine/mathcheck/spec';

const lessons = [...registry.lessons.values()].filter((l) => l.block === 'csmath');
const early = lessons.filter((l) => {
  const n = moduleOfLesson(l.id);
  return n >= 0 && n <= 4;
});
const items = (sections: Section[]): QuizItem[] =>
  sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((it) => (typeof it === 'string' ? registry.quiz.get(it)! : it)) : []));
const texts = (it: QuizItem): Bi[] => {
  const out: Bi[] = [it.prompt];
  if (it.explain) out.push(it.explain);
  if ('options' in it && Array.isArray(it.options)) for (const o of it.options) out.push(...[o.text, o.why].filter((x): x is Bi => !!x && typeof x === 'object'));
  return out;
};
const RAW_TEX = /\$|\\[a-zA-Z{}]/;
const lesson = (id: string): Lesson => registry.lessons.get(id)!;
const sectionIndex = (l: Lesson, id: string) => l.sections.findIndex((s) => s.id === id);
const bodyOf = (l: Lesson, id: string) => {
  const s = l.sections.find((x) => x.id === id);
  return s && s.kind === 'text' ? s.body : null;
};

describe('raw TeX in quiz texts of modules 0–4 (#2)', () => {
  it('finds the early lessons', () => {
    expect(early.length).toBeGreaterThan(10);
  });
  it('no quiz text that is not typeset holds $…$ or a TeX command', () => {
    const bad: string[] = [];
    const scan = (where: string, list: QuizItem[]) => {
      for (const it of list) {
        if (!it || it.kind === 'math') continue; // math prompts and their feedback are typeset
        for (const b of texts(it)) for (const s of [b.ru, b.en]) if (RAW_TEX.test(s)) bad.push(`${where} ${it.id}: ${s}`);
      }
    };
    for (const l of early) scan(l.id, items(l.sections));
    for (const n of [0, 1, 2, 3, 4]) {
      const e = registry.exams.get(`csmath.exam.m${String(n).padStart(2, '0')}`);
      if (!e) continue;
      scan(e.id, e.tasks.flatMap((t) => (t.kind === 'quiz' && t.item ? [t.item as QuizItem] : [])));
    }
    expect(bad).toEqual([]);
  });
});

describe('the Venn diagram (#10)', () => {
  it('opens on A ∪ B with two circles and the result already shaded', () => {
    const knob = (id: string) => vennScene.knobs.find((k) => k.id === id)!.default;
    expect(knob('expr')).toBe('A ∪ B');
    expect(knob('sets')).toBe('2');
    const f = vennRun({ sets: '2', expr: 'A ∪ B' });
    expect(f[0].state.shown?.label).toBe('A ∪ B');
    expect(f[0].state.shown?.regions.length).toBeGreaterThan(0);
  });
  it('steps through the operands of a single operation before the result', () => {
    const f = vennRun({ sets: '2', expr: 'A ∩ B' });
    expect(f.map((x) => x.state.shown?.label)).toEqual(['A ∩ B', 'A', 'B', 'A ∩ B']);
  });
  it('the first mount offers only union, intersection and difference, the second one the complement', () => {
    const basic = presetsOf({ presets: 'basic', sets: '2' }).join(' ');
    expect(basic).not.toMatch(/′|C/);
    expect(basic).toMatch(/∪/);
    expect(basic).toMatch(/∩/);
    expect(basic).toMatch(/\\/);
    const laws = presetsOf({ presets: 'laws', sets: '2' });
    expect(laws).toContain('A′ ∩ B′');
    expect(laws).toContain('(A ∪ B)′');
    for (const x of presetsOf({ presets: 'all', sets: '3' })) expect(parseSetExpr(x, 3).ok, x).toBe(true);
  });
  it('the lesson explains the complement before the model that asks about it', () => {
    const l = lesson('csmath.sets');
    const first = sectionIndex(l, 'venn'), ops = sectionIndex(l, 'operations'), laws = sectionIndex(l, 'venn-laws');
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(ops);
    expect(ops).toBeLessThan(laws);
    const s1 = l.sections[first], s2 = l.sections[laws];
    expect(s1.kind === 'explainer' && s1.params?.presets).toBe('basic');
    expect(s2.kind === 'explainer' && s2.params?.presets).toBe('laws');
    // A short motivating paragraph, then the model.
    expect(first).toBe(1);
    const hook = bodyOf(l, 'hook')!;
    expect(hook.ru.split(/(?<=[.?!])\s+/).length).toBeLessThanOrEqual(4);
  });
  it('the delta line says nothing when the expression did not change', () => {
    const p = { sets: '2', expr: 'A ∪ B' };
    const fr = vennRun(p);
    expect(vennScene.delta!(fr, fr, { kind: 'param', id: 'expr', value: 'A ∪ B' }, p, p)).toBeNull();
    const q = { sets: '2', expr: 'A | B' };
    expect(vennScene.delta!(fr, vennRun(q), { kind: 'param', id: 'expr', value: 'A | B' }, p, q)).toBeNull();
    const r = { sets: '2', expr: 'A ∩ B' };
    expect(vennScene.delta!(fr, vennRun(r), { kind: 'param', id: 'expr', value: 'A ∩ B' }, p, r)).not.toBeNull();
  });
  it('the howto names the step button as it is on screen at both widths', () => {
    const l = lesson('csmath.sets');
    for (const s of l.sections) if (s.kind === 'explainer') expect(s.howto?.ru).toMatch(/▶/);
  });
});

describe('the dominoes (#12)', () => {
  it('open with the base and the step on and the first domino down', () => {
    const p = Object.fromEntries(dominoesScene.knobs.map((k) => [k.id, k.default]));
    expect(p).toMatchObject({ base: true, step: true });
    const f = dominoRun(p, new Set());
    expect(f[0].state.down).toBe(1);
    expect(f.at(-1)!.state.down).toBe(N_DOMINOES);
    // A short show: the push and the fall.
    expect(f.length).toBeLessThanOrEqual(3);
  });
  it('a knob or the break lands on the last frame, which shows the result', () => {
    const f = dominoRun({ base: true, step: true }, new Set(['gap']));
    expect(dominoesScene.jump!({ kind: 'break', id: 'gap', on: true }, f, { base: true, step: true })).toBe(f.length - 1);
    expect(dominoesScene.jump!({ kind: 'param', id: 'base', value: true }, f, { base: true, step: true })).toBe(f.length - 1);
  });
  it('asks about the missing base when the learner removes it from the working chain', () => {
    const ask = dominoesScene.asks!.find((a) => a.id === 'no-base')!;
    expect(ask.trigger({ kind: 'param', id: 'base', value: false }, { base: true, step: true })).toBe(true);
  });
});

describe('the trominoes (#1, #13)', () => {
  it('every level has a colour of its own', () => {
    expect(new Set(TILE_CLASSES).size).toBe(TILE_CLASSES.length);
    expect(TILE_CLASSES.length).toBeGreaterThanOrEqual(5);
  });
  it('opens with the first piece placed and asks for the total before the second level', () => {
    const f = trominoRun({ n: '3', hole: 'corner' });
    expect(f[0].state.placed).toBe(1);
    expect(f.at(-1)!.state.placed).toBe(21);
    const ask = trominoScene.asks!.find((a) => a.id === 'count')!;
    expect(ask.trigger({ kind: 'frame', id: f[1].id }, { n: '3' })).toBe(true);
  });
  it('the summary and the howto describe the cut-out cell the same way', () => {
    const l = lesson('csmath.induction-dominoes');
    const how = l.sections.find((s) => s.id === 'tromino');
    expect(how?.kind === 'explainer' && how.howto?.ru).toMatch(/тёмн.*красн/);
    expect(trominoScene.summary.ru).toMatch(/тёмн.*красн/);
  });
  it('the delta after a size change does not give the answer of the quiz away', () => {
    const a = trominoRun({ n: '3' }), b = trominoRun({ n: '4' });
    const d = trominoScene.delta!(a, b, { kind: 'param', id: 'n', value: '4' }, { n: '3' }, { n: '4' });
    expect(d?.ru ?? '').not.toMatch(/85/);
  });
});

describe('the worked induction proof (#18)', () => {
  it('writes the chain of the step one transformation per line', () => {
    const l = lesson('csmath.induction-dominoes');
    const chain = bodyOf(l, 'example-chain')!;
    for (const lang of ['ru', 'en'] as const) {
      const lines = chain[lang].split('\n\n').filter((x) => x.trim().startsWith('$'));
      expect(lines.length).toBeGreaterThanOrEqual(5);
      for (const ln of lines) expect(ln.match(/=/g)!.length, ln).toBeLessThanOrEqual(1);
    }
  });
});

describe('lesson numbers in modules 3 and 4 (#22)', () => {
  it('no learner-facing string names a lesson by its internal number', () => {
    const bad: string[] = [];
    for (const dir of ['m03', 'm04']) {
      const root = new URL(`../src/blocks/csmath/${dir}/`, import.meta.url);
      const walk = (u: URL): string[] => readdirSync(u, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, u)) : e.name.endsWith('.ts') ? [new URL(e.name, u).pathname] : []));
      for (const f of walk(root)) {
        // Comments are for developers; only string literals reach the learner.
        const src = readFileSync(f, 'utf8').split('\n').filter((ln) => !/^\s*(\/\/|\/\*|\*)/.test(ln)).join('\n');
        for (const m of src.matchAll(/(урок[а-я]*|lessons?)\s+\d+\.\d+/gi)) bad.push(`${f}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('completion and set feedback (persona rerun 01.01.2027)', () => {
  it('no csmath lesson holds a widget that never reports itself done', () => {
    // The `formula` widget never called complete() and kept the lesson open with «Осталось пройти: задание».
    const stuck = lessons.flatMap((l) => l.sections.filter((s) => s.kind === 'widget' && s.widget === 'formula').map((s) => `${l.id}/${s.id}`));
    expect(stuck).toEqual([]);
  });

  it('the complement task names the numbers outside A and B that a forgotten frame leaves out', async () => {
    const sets = lessons.find((l) => l.id === 'csmath.sets')!;
    const task = sets.sections.find((s) => s.id === 'csmath.m03.t.two-ops');
    expect(task?.kind).toBe('widget');
    const spec = ((task as Extract<Section, { kind: 'widget' }>).props as { spec: MathSpec }).spec;
    const r = await checkAnswer(spec, '{1, 2, 3, 6, 7}');
    expect(r.pass).toBe(false);
    expect(JSON.stringify(r)).toContain('8, 9 и 10');
  });
});
