// The course «Введение в информатику» (csintro), plan
// foundations/intro/COURSE-PLAN.ru.md §11.3: the course wiring, the concept
// registry and its planned order, the module structure, every code task run
// through the Node twin of the shared runner (reference solutions pass,
// typical wrong ones and the starters fail), "what will it print" items
// checked against real Python, the quiz and exam rules.
//
// The order check runs on the whole registry with the planned lesson order
// (concepts.ts, LESSON_PLAN), so a module built early cannot use a term of a
// module that is not built yet, and a later module cannot redefine a term.

import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { collectBis, wordRe } from '../src/core/lint';
import { conceptLinks, plainText } from '../src/core/markdown';
import { PRODUCTS, visibleProducts } from '../src/core/products';
import { registry } from '../src/core/registry';
import type { Exam, Lesson, QuizItem } from '../src/core/types';
import { CSINTRO_CONCEPTS, LESSON_ORDER, LESSON_PLAN, moduleOfLesson } from '../src/blocks/csintro/concepts';
import type { CsTask } from '../src/blocks/csintro/shared';
import { starters, taskOf } from '../src/blocks/csintro/shared';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import { predictOutput, setPredictRunner } from '../src/engine/code/predict';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { normalizeOutput } from '../src/engine/quiz/grade';

const parts = import.meta.glob<Record<string, unknown>>(['../src/blocks/csintro/m[0-9][0-9]/index.ts', '../src/blocks/csintro/exams/index.ts'], { eager: true });
const exported = <T>(suffix: string): T[] => Object.values(parts).flatMap((m) => Object.entries(m).flatMap(([n, v]) => (n.endsWith(suffix) && Array.isArray(v) ? (v as T[]) : [])));
const TASKS = exported<CsTask>('_TASKS');
const LESSONS = [...registry.lessons.values()].filter((l) => l.block === 'csintro');
const EXAMS = [...registry.exams.values()].filter((e) => e.block === 'csintro');
const pos = (id: string) => LESSON_ORDER.indexOf(id);
const concept = new Map(CSINTRO_CONCEPTS.map((c) => [c.id, c]));

const quizItems = (l: Lesson): QuizItem[] => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((it) => (typeof it === 'string' ? registry.quiz.get(it)! : it)) : []));

describe('course wiring', () => {
  it('is a hidden course with both language addresses and a cover in each language', () => {
    const p = PRODUCTS.find((x) => x.id === 'csintro');
    expect(p?.kind).toBe('course');
    expect(p?.hidden).toBe(true);
    expect(visibleProducts('course').map((x) => x.id)).not.toContain('csintro');
    expect(registry.blocks.get('csintro')?.hidden).toBe(true);
    for (const lang of ['ru', 'en']) expect(existsSync(new URL(`../public/covers/course-csintro.${lang}.jpg`, import.meta.url)), lang).toBe(true);
  });
  it('lists the lessons of each built module in the planned order', () => {
    const block = registry.blocks.get('csintro')!;
    for (const m of block.modules ?? []) {
      const ids = m.lessons;
      const n = moduleOfLesson(ids[0]);
      expect(n, ids[0]).toBeGreaterThan(0);
      const planned = LESSON_PLAN[n].map((s) => `csintro.${s}`);
      expect(ids, m.title.en).toEqual(planned.filter((x) => ids.includes(x)));
      // The last group is the final project, closed by the final exam of the course (plan §7).
      const last = n === 24;
      expect(last ? m.title.ru === 'Итоговый проект и итоговый экзамен' : m.title.ru.startsWith(`Модуль ${n}. `), m.title.ru).toBe(true);
      expect(last ? m.title.en === 'Final project and final exam' : m.title.en.startsWith(`Module ${n}. `), m.title.en).toBe(true);
      expect(m.exam).toBe(last ? 'csintro.exam.final' : `csintro.exam.m${String(n).padStart(2, '0')}`);
      expect(registry.exams.has(m.exam!), m.exam).toBe(true);
    }
  });
});

describe('concept registry', () => {
  it('has unique ids, every concept introduced in a planned lesson, tiers by the register', () => {
    expect(new Set(CSINTRO_CONCEPTS.map((c) => c.id)).size).toBe(CSINTRO_CONCEPTS.length);
    for (const c of CSINTRO_CONCEPTS) {
      expect(c.id.startsWith('csintro.'), c.id).toBe(true);
      expect(pos(c.introducedIn), `${c.id} → ${c.introducedIn}`).toBeGreaterThanOrEqual(0);
      expect(c.short.ru.trim() && c.short.en.trim(), c.id).toBeTruthy();
    }
    expect(CSINTRO_CONCEPTS.length).toBeGreaterThan(270);
  });
  it('keeps interpreter-run (module 1) and interpreter (module 20) apart', () => {
    expect(concept.get('csintro.interpreter-run')?.introducedIn).toBe('csintro.first-program');
    expect(concept.get('csintro.interpreter')?.introducedIn).toBe('csintro.compile-interpret');
  });
  it('built lessons introduce exactly the concepts that name them', () => {
    for (const l of LESSONS) {
      const expected = CSINTRO_CONCEPTS.filter((c) => c.introducedIn === l.id).map((c) => c.id).sort();
      expect([...l.introduces].sort(), l.id).toEqual(expected);
    }
  });
});

describe('planned concept order', () => {
  const texts = (l: Lesson) => [...collectBis({ title: l.title, summary: l.summary, sections: l.sections }), ...collectBis({ bank: quizItems(l) })];
  it('every built lesson uses and links only concepts introduced earlier', () => {
    const issues: string[] = [];
    for (const l of LESSONS) {
      const here = pos(l.id);
      expect(here, l.id).toBeGreaterThanOrEqual(0);
      for (const u of l.uses) {
        const c = concept.get(u);
        if (!u.startsWith('csintro.')) continue;
        if (!c) issues.push(`${l.id} uses unknown ${u}`);
        else if (pos(c.introducedIn) >= here) issues.push(`${l.id} uses ${u} before ${c.introducedIn}`);
      }
      for (const { path, bi } of texts(l))
        for (const txt of [bi.ru, bi.en])
          for (const link of conceptLinks(txt)) {
            const c = concept.get(link.id);
            if (!link.id.startsWith('csintro.')) continue;
            if (!c) issues.push(`${l.id} ${path} links unknown [[${link.id}]]`);
            else if (pos(c.introducedIn) > here) issues.push(`${l.id} ${path} links [[${link.id}]] before ${c.introducedIn}`);
          }
    }
    expect(issues.join('\n')).toBe('');
  });
  it('no term appears in the text of a built lesson planned before the lesson that introduces it', () => {
    const issues: string[] = [];
    const prepared = LESSONS.map((l) => ({ l, at: pos(l.id), bis: texts(l).map(({ path, bi }) => ({ path, ru: plainText(bi.ru), en: plainText(bi.en) })) }));
    for (const c of CSINTRO_CONCEPTS) {
      if (c.scan === false) continue;
      const at = pos(c.introducedIn);
      const ru = wordRe([c.term.ru, ...(c.forms?.ru ?? [])]);
      const en = wordRe([c.term.en, ...(c.forms?.en ?? [])]);
      for (const p of prepared) {
        if (p.at >= at) continue;
        for (const b of p.bis) {
          const hit = ru?.exec(b.ru)?.[0] ?? en?.exec(b.en)?.[0];
          if (hit) {
            issues.push(`${p.l.id} ${b.path}: "${hit}" (${c.id}, introduced in ${c.introducedIn})`);
            break;
          }
        }
      }
    }
    expect(issues.join('\n')).toBe('');
  });
});

describe('module quizzes and exams', () => {
  it('each final lesson has a quiz of 4–6 items, of at least two kinds, with an application item', () => {
    for (const l of LESSONS.filter((x) => x.id.endsWith('.final'))) {
      const items = quizItems(l);
      expect(items.length, l.id).toBeGreaterThanOrEqual(4);
      expect(items.length, l.id).toBeLessThanOrEqual(6);
      expect(new Set(items.map((i) => i.kind)).size, l.id).toBeGreaterThanOrEqual(2);
      expect(items.some((i) => ['predict-output', 'bugfind'].includes(i.kind)), l.id).toBe(true);
    }
  });
  it('every module exam follows the exam rules, has a code editor for every code task and gives other variants on a retake', () => {
    for (const e of EXAMS) {
      expect(lintExam(e), e.id).toEqual([]);
      const editors = Object.keys(((e.inTab?.props ?? {}) as { editors?: Record<string, unknown> }).editors ?? {});
      for (const t of e.tasks) if (t.kind === 'real') for (const g of t.real.goals ?? []) expect(editors, `${e.id} ${t.id}`).toContain(g.on);
      const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((s) => pickTasks(e, s).map((t) => t.id).join(',')));
      expect(variants.size, e.id).toBeGreaterThan(1);
      expect(e.tasks.some((t) => t.beyond), e.id).toBe(true);
      expect(e.explain?.length ?? 0, e.id).toBeGreaterThan(0);
    }
  });
});

describe('code tasks and predictions on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
    setPredictRunner((p) => R.run({ lang: p.lang, src: p.src, stdin: p.stdin ?? [] }));
  }, 60_000);
  afterAll(async () => {
    setPredictRunner(null);
    await R.close();
  });

  it('task ids are unique', () => {
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length);
  });

  it('every checked task has reference solutions that pass, wrong ones and a starter that fail', async () => {
    const issues: string[] = [];
    for (const t of TASKS) {
      const task = taskOf(t);
      if (!task) {
        for (const st of starters(t)) {
          const r = await R.run({ lang: 'python', src: st, stdin: t.stdin ?? [] });
          if (!r.ok) issues.push(`${t.id}: the playground starter fails with ${r.error?.type}`);
        }
        continue;
      }
      if (!t.pass?.length) issues.push(`${t.id}: no reference solution`);
      for (const [i, src] of (t.pass ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (!r.pass) issues.push(`${t.id}: reference ${i} fails: ${JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error, x.cases.find((c) => !c.pass), x.rules?.filter((q) => q.holds !== q.must)]))}`);
      }
      for (const [i, src] of (t.fail ?? []).entries()) {
        const r = await R.check(task, src, 'csintro-seed');
        if (r.pass) issues.push(`${t.id}: wrong solution ${i} passes`);
        if (r.tests.some((x) => x.error?.type === 'TaskError')) issues.push(`${t.id}: wrong solution ${i} breaks the task: ${JSON.stringify(r.tests.map((x) => x.error))}`);
      }
      for (const st of starters(t)) {
        const r = await R.check(task, st, 'csintro-seed');
        if (r.pass && !t.starterPasses) issues.push(`${t.id}: the starter passes`);
        if (!r.pass && t.starterPasses) issues.push(`${t.id}: the starter is meant to pass but fails`);
      }
    }
    expect(issues.join('\n')).toBe('');
  }, 600_000);

  it('the correct option of every "what will it print" item is what Python prints, and no distractor is', async () => {
    const items = [...registry.quiz.values(), ...EXAMS.flatMap((e: Exam) => e.tasks.flatMap((t) => (t.kind === 'quiz' ? [t.item] : [])))].filter((q) => q.id.startsWith('csintro.') && q.kind === 'predict-output');
    const issues: string[] = [];
    for (const q of items) {
      if (q.kind !== 'predict-output' || !q.program) continue;
      const out = normalizeOutput(predictOutput(await R.run({ lang: 'python', src: q.program.src, stdin: q.program.stdin ?? [] })));
      if (!out) issues.push(`${q.id}: the program prints nothing`);
      for (const o of q.options ?? []) {
        const txt = normalizeOutput(typeof o.text === 'string' ? o.text : o.text.en);
        if (o.correct && txt !== out) issues.push(`${q.id}: correct option ${JSON.stringify(txt)} but Python prints ${JSON.stringify(out)}`);
        if (!o.correct && txt === out) issues.push(`${q.id}: distractor ${o.id} is what Python prints`);
      }
    }
    expect(issues.join('\n')).toBe('');
  }, 120_000);
});
