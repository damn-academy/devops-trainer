// @vitest-environment jsdom
// Module 12 of the course arch: «Кроха-8» on the logic engine runs every
// program of the tasks like the reference interpreter, the reference
// microprograms pass every task, wrong ones fail with the right sentence
// (two sources on the bus give the engine's bus conflict with both drivers
// named), the models compute with the engine, the lessons, quiz and exam are
// wired, and the Russian prose passes the style lint.

import { describe, expect, it, vi } from 'vitest';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M12_CONCEPTS, M12_EXPLAINERS, M12_LESSONS, M12_MODULE, M12_QUIZ, M12_WIDGETS } from '../src/blocks/arch/m12';
import { BREAK_X, EXAM_M12, NEW, READ_X } from '../src/blocks/arch/m12/exam';
import { assemble, controlStore, MICRO, reference, SIG, TASK, TASKS, withRows, word } from '../src/blocks/arch/m12/isa';
import { checkTask, runMachine, type Engine12 } from '../src/blocks/arch/m12/machine';
import { krokhaRun, krokhaScene, stepsOf } from '../src/blocks/arch/m12/models/krokha';
import { matrixRun, matrixScene, MATRIX_ROWS } from '../src/blocks/arch/m12/models/matrix';
import { FINAL_IDS, PREDICT } from '../src/blocks/arch/m12/quiz';
import { mountMc } from '../src/blocks/arch/m12/widget';
import type { Frame, Params, Scene } from '../src/blocks/deep/explainers/kit';
import { setLang } from '../src/core/i18n';
import type { Section } from '../src/core/types';
import { CycleSim } from '../src/engine/logic/cycle';
import { flatten } from '../src/engine/logic/flatten';
import { KINDS, outside, place } from '../src/engine/scene';

const ENG: Engine12 = { flatten, CycleSim };

describe('Кроха-8 on the engine', () => {
  it('runs every test program of every task like the reference interpreter', () => {
    const store = controlStore();
    for (const t of TASKS)
      for (const tp of t.tests) {
        const program = assemble(tp.src);
        const run = runMachine(ENG, store, program);
        const want = reference(program);
        expect(run.halted, `${t.id} ${tp.name.en}`).toBe(true);
        expect(run.conflict, `${t.id} ${tp.name.en}`).toBeUndefined();
        expect({ a: run.final.a, c: run.final.c, pc: run.final.pc, mem: run.final.mem, out: run.final.out }, `${t.id} ${tp.name.en}`).toEqual({ a: want.a, c: want.c, pc: want.pc, mem: want.mem, out: want.out });
      }
  }, 60_000);

  it('splits ADD 14 into three fetch microsteps and three of its own', () => {
    const run = runMachine(ENG, controlStore(), assemble('ADD 14; HLT; 14: .5'));
    expect(run.steps.slice(0, 6).map((m) => m.row)).toEqual([0, 1, 2, 8, 9, 10]);
    expect(run.steps[0].writers).toEqual(['pco']);
    expect(run.steps[4].bus).toBe(5);
  });

  it('passes every task with the reference microprogram and fails it with empty rows', () => {
    for (const t of TASKS) {
      const ok = checkTask(ENG, t, MICRO[t.insn]);
      expect(ok.pass, `${t.id}: ${ok.message?.en}`).toBe(true);
      const bad = checkTask(ENG, t, [0, 0, 0, 0]);
      expect(bad.pass, t.id).toBe(false);
    }
  }, 60_000);

  it('reports the engine bus conflict with both sources, and a forgotten carry flag', () => {
    const add = TASKS.find((t) => t.id === 'arch.m12.add')!;
    const clash = checkTask(ENG, add, [word('iro', 'mari'), word('ramo', 'ao', 'bi'), word('alo', 'ai', 'fi', 'end')]);
    expect(clash.pass).toBe(false);
    expect(clash.conflicts).toBeGreaterThan(0);
    expect(clash.message!.ru).toContain('ОЗУ→');
    expect(clash.message!.ru).toContain('A→');
    expect(clash.message!.en).toContain('bus conflict');
    const noC = checkTask(ENG, add, [word('iro', 'mari'), word('ramo', 'bi'), word('alo', 'ai', 'end')]);
    expect(noC.pass).toBe(false);
    expect(noC.message!.ru).toContain('флаг C');
    const noEnd = checkTask(ENG, add, [word('iro', 'mari'), word('ramo', 'bi'), word('alo', 'ai', 'fi')]);
    expect(noEnd.message!.en).toMatch(/did not reach HLT|holds|output/);
  }, 60_000);
});

const SCENES = [krokhaScene(ENG), matrixScene(ENG)] as Scene<any>[];

function states(s: Scene<any>): Params[] {
  const base = Object.fromEntries((s.knobs ?? []).map((k) => [k.id, k.default])) as Params;
  const out = [base];
  for (const k of s.knobs ?? []) if (!k.hidden && k.kind === 'choice') for (const o of k.options ?? []) out.push({ ...base, [k.id]: o.id });
  return out;
}

describe('the models', () => {
  it('the «Кроха-8» model counts the clocks of STA as the ask expects, and every program halts', () => {
    const sta = krokhaRun(ENG, 'sta');
    expect(stepsOf(sta.steps, 1)).toBe(5);
    for (const p of ['add', 'sta', 'jmp']) expect(krokhaRun(ENG, p).steps.at(-1)!.ctl & (1 << SIG.hlt), p).toBeTruthy();
    expect(krokhaRun(ENG, 'add').steps.find((m) => m.writers[0] === 'alo')!.bus).toBe(12);
  });

  it('the matrix model outputs 12 with the right dots, clashes on row 9 with the extra A→ dot and loops without END', () => {
    const ok = matrixRun(ENG, { preset: 'ready', mc: '' });
    expect(ok[0].halted).toBe(true);
    expect(ok[0].out).toEqual([12]);
    const clash = matrixRun(ENG, { preset: 'clash', mc: '' });
    const bad = clash.find((s) => s.m.conflict)!;
    expect(bad.m.row).toBe(9);
    expect(bad.m.conflict!.drivers.map((d) => d.sig).sort()).toEqual(['ao', 'ramo']);
    expect(clash[0].halted, 'the machine goes on after the conflict and reaches HLT').toBe(true);
    expect(matrixRun(ENG, { preset: 'noend', mc: '' })[0].out).not.toEqual([12]);
    const rom = controlStore();
    const mc = MATRIX_ROWS.map((r) => rom[r].toString(16)).join('.');
    expect(matrixRun(ENG, { preset: 'custom', mc })[0].out).toEqual([12]);
  });

  for (const s of SCENES) {
    it(`${s.id}: opens in motion with a guided first touch, and every frame keeps unique objects with cards inside the drawing`, () => {
      expect(s.autoplay).toBe(true);
      expect(s.firstTouch).toBeTruthy();
      for (const p of states(s)) {
        const frames = s.run(p, new Set()) as Frame<any>[];
        expect(frames.length).toBeGreaterThan(3);
        for (const f of frames) {
          for (const narrow of [false, true]) {
            const objs = s.objects!(f, { narrow, animate: false, focus: f.focus, p });
            const keys = objs.map((o) => o.key);
            expect(keys.filter((k, i) => keys.indexOf(k) !== i), `${s.id} ${f.id} duplicate keys`).toEqual([]);
            expect(outside(place(objs, KINDS), KINDS, s.size(narrow), 2), `${s.id} ${f.id} narrow=${narrow}`).toEqual([]);
            for (const o of objs) expect(o.card && s.cards[o.card], `${s.id} ${f.id} card of ${o.key}`).toBeTruthy();
          }
        }
      }
    }, 60_000);
  }

  it('the module registers its two models and two widgets', () => {
    expect(M12_EXPLAINERS.map((e) => e.id).sort()).toEqual(SCENES.map((s) => s.id).sort());
    expect(M12_WIDGETS.map((w) => w.id).sort()).toEqual(['arch.m12.exam', 'arch.m12.mc']);
  });
});

describe('the lessons', () => {
  it('the module is titled as in the plan and lists its lessons and its exam', () => {
    expect(M12_MODULE.title.ru).toBe('Модуль 12. Микропрограммное управление');
    expect(M12_MODULE.lessons).toEqual(['arch.multicycle', 'arch.microcode-matrix', 'arch.microsequencer', 'arch.microcode-today', 'arch.m12.lab-new-instruction', 'arch.m12.final']);
    expect(M12_MODULE.exam).toBe(EXAM_M12.id);
    expect(M12_LESSONS[0].sections[0].id).toBe('story');
  });

  it('introduces the eight concepts of module 12 once each and uses no concept of modules 10 and 11', () => {
    const intro = M12_LESSONS.flatMap((l) => l.introduces);
    expect(new Set(intro).size).toBe(intro.length);
    expect([...intro].sort()).toEqual(M12_CONCEPTS.map((c) => c.id).sort());
    expect(intro).toHaveLength(8);
    const uses = M12_LESSONS.flatMap((l) => l.uses ?? []);
    for (const id of ['arch.single-cycle-cpu', 'arch.control-signals', 'arch.cpi-idea', 'arch.iron-law']) expect(uses).not.toContain(id);
  });

  it('keeps lessons within 15–40 minutes, with sources and never more than two text sections in a row', () => {
    for (const l of M12_LESSONS) {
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

  it('every model has a howto and a caption, every quiz id exists, and every editor has a running demo and a task with a passing reference', () => {
    const quiz = new Set(M12_QUIZ.map((q) => q.id));
    let editors = 0;
    for (const l of M12_LESSONS)
      for (const s of l.sections as Section[]) {
        if (s.kind === 'explainer') { expect(s.howto, s.id).toBeTruthy(); expect(s.caption, s.id).toBeTruthy(); }
        if (s.kind === 'quiz') for (const i of s.items) expect(quiz.has(i as string), i as string).toBe(true);
        if (s.kind === 'widget' && s.widget === 'arch.m12.mc') {
          editors++;
          const p = s.props as { task: string; demo?: { insn: string } };
          expect(TASK.has(p.task), p.task).toBe(true);
          expect(p.demo, p.task).toBeTruthy();
          expect(p.demo!.insn).not.toBe(TASK.get(p.task)!.insn);
        }
      }
    expect(editors).toBe(3);
    expect(FINAL_IDS).toHaveLength(5);
  });

  it('the prediction of the quiz and the readings of the exam agree with the engine', () => {
    // PREDICT: rows 52–54 of code D subtract M[a] from A without touching C.
    const d = withRows(controlStore(), 'SUBI', [0, 0, 0, 0]);
    d[52] = word('iro', 'mari'); d[53] = word('ramo', 'bi'); d[54] = word('alo', 'sub', 'ai', 'end');
    const p = runMachine(ENG, d, assemble('LDI 10; .214; HLT; 6: .3'));
    expect(p.final.a).toBe(7);
    expect(PREDICT.kind).toBe('mcq');
    // READ_X: rows 32–34 of code 8 copy A into B and load M[a].
    const r = controlStore();
    r[32] = word('iro', 'mari'); r[33] = word('ao', 'bi'); r[34] = word('ramo', 'ai', 'end');
    const rr = runMachine(ENG, r, assemble('LDI 4; .142; HLT; 14: .9'));
    expect([rr.final.a, rr.final.b]).toEqual([9, 4]);
    expect(READ_X.kind).toBe('mcq');
    // BREAK_X: LDA in one row drives IR and RAM onto the bus at once.
    const b = controlStore();
    b[4] = word('iro', 'mari', 'ramo', 'ai', 'end');
    expect(runMachine(ENG, b, assemble('LDA 14; HLT; 14: .7')).conflict).toBeTruthy();
    expect(BREAK_X.kind).toBe('mcq');
  });
});

describe('the exam', () => {
  it('draws one of three new instructions (critical), gives the beyond task 10 % and wires every real task to an editor', () => {
    const pool = EXAM_M12.tasks.filter((x) => x.pool === 'new');
    expect(pool).toHaveLength(3);
    expect(pool.every((x) => x.critical)).toBe(true);
    const drawn = [pool[0], ...EXAM_M12.tasks.filter((x) => !x.pool)];
    expect(drawn.reduce((a, x) => a + x.weight, 0)).toBe(100);
    expect(drawn.find((x) => x.beyond)!.weight).toBe(10);
    const editors = (EXAM_M12.inTab!.props as { editors: Record<string, { id: string; task: string }> }).editors;
    for (const m of NEW) expect(editors[`new-${m.id}`].task).toBe(m.editor.task);
    for (const x of EXAM_M12.tasks) if (x.kind === 'real') for (const g of x.real!.goals ?? []) expect(Object.values(editors).some((e) => e.id === g.on), g.on).toBe(true);
    expect(EXAM_M12.explain).toHaveLength(2);
  });
});

describe('the editor widget', () => {
  const flush = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

  it('opens on the running demo, and the reference rows entered by clicks pass the ADD task', async () => {
    setLang('ru');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const root = document.createElement('div');
    document.body.append(root);
    const complete = vi.fn();
    const record = vi.fn();
    const reportFacts = vi.fn();
    const m = mountMc(root, { id: 'arch.m12.e.add', task: 'arch.m12.add', demo: { insn: 'LDA', program: 'LDA 14; OUT; HLT; 14: .7' } }, { level: 'beginner', lessonId: 'arch.microcode-matrix', sectionId: 'add', complete, record, reportFacts, openDoc: vi.fn() } as never);
    const btn = (label: string) => [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label);
    expect(btn('Шаг вперёд')).toBeTruthy();
    btn('Написать ADD самому')!.click();
    for (const [i, w] of MICRO.ADD.entries())
      for (let s = 0; s < 21; s++)
        if ((w >>> s) & 1) root.querySelector<HTMLButtonElement>(`button[data-r="${8 + i}"][data-s="${s}"]`)!.click();
    btn('Проверить микропрограмму')!.click();
    vi.useRealTimers();
    await flush();
    expect(complete).toHaveBeenCalled();
    expect(reportFacts).toHaveBeenCalled();
    m.dispose();
    root.remove();
  }, 60_000);
});

describe('the Russian prose', () => {
  it('passes the style lint', () => {
    const findings: string[] = [];
    const lint = (where: string, s: string | undefined) => { if (s) for (const x of lintRuStyle(s)) findings.push(`${where}: [${x.rules.join(',')}] ${x.sentence}`); };
    for (const s of SCENES) {
      for (const p of states(s)) for (const f of s.run(p, new Set()) as Frame<any>[]) lint(`${s.id}/${f.id}`, f.caption.ru);
      lint(s.id, s.summary.ru);
      for (const [id, c] of Object.entries(s.cards)) { lint(`${s.id}/card ${id}`, c.what.ru); lint(`${s.id}/card ${id}`, c.who.ru); }
      for (const a of s.asks ?? []) { lint(`${s.id}/ask ${a.id}`, a.prompt.ru); lint(`${s.id}/ask ${a.id}`, a.why.ru); }
    }
    for (const l of M12_LESSONS) {
      lint(`${l.id}/summary`, l.summary?.ru);
      for (const s of l.sections as Section[]) {
        if (s.kind === 'text' || s.kind === 'callout') lint(`${l.id}/${s.id}`, s.body.ru);
        if (s.kind === 'explainer') { lint(`${l.id}/${s.id}/howto`, s.howto?.ru); lint(`${l.id}/${s.id}/caption`, s.caption?.ru); }
        if (s.kind === 'widget') lint(`${l.id}/${s.id}/task`, (s.props as { text?: { ru: string } }).text?.ru);
      }
    }
    for (const c of M12_CONCEPTS) lint(c.id, c.short.ru);
    for (const q of M12_QUIZ) lint(q.id, (q as { prompt?: { ru: string } }).prompt?.ru);
    for (const x of EXAM_M12.tasks) if (x.kind === 'real') { lint(x.id, x.real!.solution?.ru); lint(x.id, x.real!.prompt.ru); }
    lint('exam', EXAM_M12.intro.ru);
    if (findings.length) console.log('LINT\n' + findings.join('\n'));
    expect(findings).toEqual([]);
  });
});
