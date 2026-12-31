// The course «Математика для информатики и ИИ» (csmath), plan
// foundations/math/COURSE-PLAN.ru.md: the course wiring, the concept
// registry and its planned order (with the plan's «preliminary meetings»,
// `Lesson.previews`), the lesson and module structure, every math answer
// checked by the engine (references pass, known mistakes fail), every proof
// problem run through proofsteps (right answers pass, wrong ones fail),
// every code task run through the Node twin of the shared runner, the quiz,
// exam and level-check rules.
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
import type { Lesson, MathItem, QuizItem, Section } from '../src/core/types';
import { CSMATH_CONCEPTS, LESSON_ORDER, LESSON_PLAN, moduleOfLesson } from '../src/blocks/csmath/concepts';
import type { CsmathExamProps } from '../src/blocks/csmath/exam-widget';
import { HANDBOOK } from '../src/blocks/csmath/handbook';
import type { CsTask, ProofCase } from '../src/blocks/csmath/shared';
import { starters, taskOf } from '../src/blocks/csmath/shared';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import { checkAnswer } from '../src/engine/mathcheck/check';
import { instanceOf, referenceText } from '../src/engine/mathcheck/quiz';
import type { MathSpec } from '../src/engine/mathcheck/spec';
import { checkBlocks } from '../src/engine/proofsteps/blocks';
import { checkFindError } from '../src/engine/proofsteps/finderror';
import { checkFitch } from '../src/engine/proofsteps/fitch';
import { checkInduction } from '../src/engine/proofsteps/induction';
import { checkSteps } from '../src/engine/proofsteps/steps';
import type { ProofstepsProps } from '../src/engine/proofsteps/widget';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';

const parts = import.meta.glob<Record<string, unknown>>(['../src/blocks/csmath/m[0-9][0-9]/index.ts', '../src/blocks/csmath/exams/index.ts'], { eager: true });
const exported = <T>(suffix: string): T[] => Object.values(parts).flatMap((m) => Object.entries(m).flatMap(([n, v]) => (n.endsWith(suffix) && Array.isArray(v) ? (v as T[]) : [])));
const TASKS = exported<CsTask>('_TASKS');
const PROOFS = exported<ProofCase>('_PROOFS');
const LESSONS = [...registry.lessons.values()].filter((l) => l.block === 'csmath');
const EXAMS = [...registry.exams.values()].filter((e) => e.block === 'csmath');
const BLOCK = registry.blocks.get('csmath')!;
const pos = (id: string) => LESSON_ORDER.indexOf(id);
const concept = new Map(CSMATH_CONCEPTS.map((c) => [c.id, c]));
const isTheory = (id: string) => !/^csmath\.m\d\d\./.test(id);

const quizItems = (l: Lesson): QuizItem[] => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((it) => (typeof it === 'string' ? registry.quiz.get(it)! : it)) : []));
const widgets = (l: Lesson, w: string) => l.sections.filter((s): s is Extract<Section, { kind: 'widget' }> => s.kind === 'widget' && s.widget === w);

describe('course wiring', () => {
  it('is a hidden course with both language addresses and a cover in each language', () => {
    const p = PRODUCTS.find((x) => x.id === 'csmath');
    expect(p?.kind).toBe('course');
    expect(p?.hidden).toBe(true);
    expect(visibleProducts('course').map((x) => x.id)).not.toContain('csmath');
    expect(BLOCK.hidden).toBe(true);
    for (const lang of ['ru', 'en']) expect(existsSync(new URL(`../public/covers/course-csmath.${lang}.jpg`, import.meta.url)), lang).toBe(true);
  });
  it('lists the lessons of each built module in the planned order, with its exam', () => {
    for (const m of BLOCK.modules ?? []) {
      const ids = m.lessons;
      const n = moduleOfLesson(ids[0]);
      expect(n, ids[0]).toBeGreaterThanOrEqual(0);
      expect(m.title.ru.startsWith(`Модуль ${n}. `), m.title.ru).toBe(true);
      expect(m.title.en.startsWith(`Module ${n}. `), m.title.en).toBe(true);
      // The one exception: module 16 is built in two waves (build/log-w2-b.md).
      // Lessons 16.2, 16.3 and 16.6, the practice and the exam need modules 9,
      // 10 and 12, so for now the module lists only its built lessons, in the
      // planned order, and has no exam. Every other module is checked in full.
      if (n === 16) {
        const planned = LESSON_PLAN[16].map((s) => `csmath.${s}`);
        const at = ids.map((id) => planned.indexOf(id));
        expect(at.every((i) => i >= 0), m.title.en).toBe(true);
        expect(at, m.title.en).toEqual([...at].sort((a, b) => a - b));
        expect(new Set(ids).size, m.title.en).toBe(ids.length);
        expect(m.exam, m.title.en).toBeUndefined();
        continue;
      }
      expect(ids, m.title.en).toEqual(LESSON_PLAN[n].map((s) => `csmath.${s}`));
      expect(m.exam).toBe(`csmath.exam.m${String(n).padStart(2, '0')}`);
      expect(registry.exams.has(m.exam!), m.exam).toBe(true);
    }
  });
});

describe('concept registry', () => {
  it('has unique ids, every concept introduced in a planned lesson', () => {
    expect(new Set(CSMATH_CONCEPTS.map((c) => c.id)).size).toBe(CSMATH_CONCEPTS.length);
    for (const c of CSMATH_CONCEPTS) {
      expect(c.id.startsWith('csmath.'), c.id).toBe(true);
      expect(pos(c.introducedIn), `${c.id} → ${c.introducedIn}`).toBeGreaterThanOrEqual(0);
      expect(c.short.ru.trim() && c.short.en.trim(), c.id).toBeTruthy();
    }
    expect(CSMATH_CONCEPTS.length).toBeGreaterThan(320);
  });
  it('no planned lesson introduces more than four concepts (one main and three helpers)', () => {
    const per = new Map<string, number>();
    for (const c of CSMATH_CONCEPTS) per.set(c.introducedIn, (per.get(c.introducedIn) ?? 0) + 1);
    for (const [l, n] of per) expect(n, l).toBeLessThanOrEqual(4);
  });
  it('built lessons introduce exactly the concepts that name them', () => {
    for (const l of LESSONS) {
      const expected = CSMATH_CONCEPTS.filter((c) => c.introducedIn === l.id).map((c) => c.id).sort();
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
        if (!u.startsWith('csmath.')) continue;
        const c = concept.get(u);
        if (!c) issues.push(`${l.id} uses unknown ${u}`);
        else if (pos(c.introducedIn) >= here) issues.push(`${l.id} uses ${u} before ${c.introducedIn}`);
      }
      for (const p of l.previews ?? []) {
        const c = concept.get(p);
        if (!c) issues.push(`${l.id} previews unknown ${p}`);
        else if (pos(c.introducedIn) <= here) issues.push(`${l.id} previews ${p}, which is already introduced`);
      }
      for (const { path, bi } of texts(l))
        for (const txt of [bi.ru, bi.en])
          for (const link of conceptLinks(txt)) {
            if (!link.id.startsWith('csmath.')) continue;
            const c = concept.get(link.id);
            if (!c) issues.push(`${l.id} ${path} links unknown [[${link.id}]]`);
            else if (pos(c.introducedIn) > here) issues.push(`${l.id} ${path} links [[${link.id}]] before ${c.introducedIn}`);
          }
    }
    expect(issues.join('\n')).toBe('');
  });
  it('no term appears in the text of a built lesson planned before the lesson that introduces it, except as a marked preview', () => {
    const issues: string[] = [];
    const prepared = LESSONS.map((l) => ({ l, at: pos(l.id), bis: texts(l).map(({ path, bi }) => ({ path, ru: plainText(bi.ru), en: plainText(bi.en) })) }));
    for (const c of CSMATH_CONCEPTS) {
      if (c.scan === false) continue;
      const at = pos(c.introducedIn);
      const ru = wordRe([c.term.ru, ...(c.forms?.ru ?? [])]);
      const en = wordRe([c.term.en, ...(c.forms?.en ?? [])]);
      for (const p of prepared) {
        if (p.at >= at || p.l.previews?.includes(c.id)) continue;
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

describe('lessons, quizzes, exams and level checks', () => {
  it('every lesson states its minutes; theory lessons last 20–40 minutes and end with a quiz', () => {
    for (const l of LESSONS) {
      expect(l.minutes, l.id).toBeGreaterThan(0);
      if (!isTheory(l.id)) continue;
      expect(l.minutes!, l.id).toBeGreaterThanOrEqual(20);
      expect(l.minutes!, l.id).toBeLessThanOrEqual(40);
      expect(l.sections.some((s) => s.kind === 'quiz'), `${l.id} has no quiz`).toBe(true);
    }
  });
  it('a lesson with formulas in its text is typeset (math: true)', () => {
    for (const l of LESSONS) {
      const hasTex = l.sections.some((s) => (s.kind === 'text' || s.kind === 'callout') && /\$[^$\s][^$]*\$/.test(s.body.ru + s.body.en));
      if (hasTex) expect(l.math, l.id).toBe(true);
    }
  });
  it('each final lesson has a quiz of 4–6 items, of at least two kinds, with an application item', () => {
    for (const l of LESSONS.filter((x) => x.id.endsWith('.final'))) {
      const items = quizItems(l);
      expect(items.length, l.id).toBeGreaterThanOrEqual(4);
      expect(items.length, l.id).toBeLessThanOrEqual(6);
      expect(new Set(items.map((i) => i.kind)).size, l.id).toBeGreaterThanOrEqual(2);
      expect(items.some((i) => i.kind === 'math'), l.id).toBe(true);
    }
  });
  it('every module exam follows the exam rules, opens the handbook, has an editor for every proof or code task and gives other variants on a retake', () => {
    expect(EXAMS.length).toBeGreaterThan(0);
    for (const e of EXAMS) {
      expect(lintExam(e), e.id).toEqual([]);
      expect(e.allowedDocs, e.id).toContain(HANDBOOK);
      const editors = Object.keys(((e.inTab?.props ?? {}) as Partial<CsmathExamProps>).editors ?? {});
      for (const t of e.tasks) if (t.kind === 'real') for (const g of t.real.goals ?? []) expect(editors, `${e.id} ${t.id}`).toContain(g.on);
      const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((s) => pickTasks(e, s).map((t) => t.id).join(',')));
      expect(variants.size, e.id).toBeGreaterThan(1);
      expect(e.tasks.some((t) => t.beyond), e.id).toBe(true);
      expect(e.explain?.length ?? 0, e.id).toBeGreaterThan(0);
    }
  });
  it('the handbook has a page per built module in each language', () => {
    const pages = registry.corpus.bySource([HANDBOOK]);
    for (const m of BLOCK.modules ?? []) {
      const n = String(moduleOfLesson(m.lessons[0])).padStart(2, '0');
      for (const lang of ['ru', 'en']) expect(pages.some((p) => p.id === `${HANDBOOK}/${lang}/m${n}`), `${lang} m${n}`).toBe(true);
    }
  });
  it('the level check of each built part has 6–10 tasks, at least two of them key', () => {
    const partOf = (m: number) => (m === 0 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : m <= 10 ? 3 : m <= 12 ? 4 : m <= 16 ? 5 : m <= 19 ? 6 : m <= 21 ? 7 : 8);
    const built = new Set((BLOCK.modules ?? []).map((m) => partOf(moduleOfLesson(m.lessons[0]))));
    const byPart = new Map<number, typeof BLOCK.placement>();
    for (const t of BLOCK.placement) {
      const m = Math.max(...t.concepts.map((c) => moduleOfLesson(concept.get(c)!.introducedIn)));
      const p = partOf(m);
      (byPart.get(p) ?? byPart.set(p, []).get(p)!).push(t);
    }
    for (const p of built) {
      const list = byPart.get(p) ?? [];
      expect(list.length, `part ${p}`).toBeGreaterThanOrEqual(6);
      expect(list.length, `part ${p}`).toBeLessThanOrEqual(10);
      expect(list.filter((t) => t.key).length, `part ${p}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('math answers', () => {
  // Every math answer of the course: quiz items in lessons, banks, exams and
  // level checks, and the mathcheck widgets of lessons.
  const items: { where: string; spec: MathSpec; mistakes: string[]; ref: string }[] = [];
  const add = (where: string, item: MathItem) => {
    for (const seed of item.gen ? [1, 2, 3] : [0]) {
      const spec = instanceOf(item, seed).spec;
      items.push({ where: `${where}#${seed}`, spec, mistakes: (spec.mistakes ?? []).map((m) => m.answer), ref: referenceText(item, seed) });
    }
  };
  for (const q of registry.quiz.values()) if (q.id.startsWith('csmath.') && q.kind === 'math') add(q.id, q);
  for (const l of LESSONS) {
    for (const q of quizItems(l)) if (q.kind === 'math') add(`${l.id} ${q.id}`, q);
    for (const w of widgets(l, 'mathcheck')) {
      const p = w.props as { id: string; prompt: never; spec?: MathSpec; gen?: MathItem['gen'] };
      add(`${l.id} ${p.id}`, { id: p.id, kind: 'math', prompt: p.prompt, ...(p.spec ? { spec: p.spec } : {}), ...(p.gen ? { gen: p.gen } : {}) });
    }
  }
  for (const e of EXAMS) for (const t of e.tasks) if (t.kind === 'quiz' && t.item.kind === 'math') add(`${e.id} ${t.id}`, t.item);
  for (const t of BLOCK.placement) if (t.kind === 'quiz' && t.item.kind === 'math') add(`placement ${t.id}`, t.item);

  it('the reference of every answer passes its own check, and no known mistake does', async () => {
    const issues: string[] = [];
    for (const it of items) {
      if (it.ref && !['antiderivative', 'kernel-basis', 'eigenvector', 'topo-order', 'counterexample'].includes(it.spec.type)) {
        const r = await checkAnswer(it.spec, it.ref, { seed: '1' });
        if (!r.pass) issues.push(`${it.where}: the reference ${JSON.stringify(it.ref)} fails: ${r.why?.en ?? r.taskError ?? ''}`);
      }
      for (const m of it.mistakes) {
        const r = await checkAnswer(it.spec, m, { seed: '1' });
        if (r.pass) issues.push(`${it.where}: the known mistake ${JSON.stringify(m)} passes`);
      }
    }
    expect(issues.join('\n')).toBe('');
  }, 120_000);
});

describe('proofs', () => {
  const run = (c: ProofCase, a: unknown): boolean => {
    switch (c.mode) {
      case 'blocks': return checkBlocks(c.problem, a as string[]).pass;
      case 'steps': return checkSteps(c.problem, a as never).pass;
      case 'induction': return checkInduction(c.problem, a as never).pass;
      case 'fitch': return checkFitch(c.problem, a as never).pass;
      case 'finderror': return checkFindError(c.problem, a as never).pass;
    }
  };
  it('problem ids are unique, every right answer passes and every wrong one fails', () => {
    const issues: string[] = [];
    const ids = PROOFS.map((c) => c.problem.id);
    expect(new Set(ids).size, ids.join(' ')).toBe(ids.length);
    for (const c of PROOFS) {
      if (!c.right.length) issues.push(`${c.problem.id}: no right answer`);
      if (!c.wrong.length) issues.push(`${c.problem.id}: no wrong answer`);
      c.right.forEach((a, i) => { if (!run(c, a)) issues.push(`${c.problem.id}: right answer ${i} fails`); });
      c.wrong.forEach((a, i) => { if (run(c, a)) issues.push(`${c.problem.id}: wrong answer ${i} passes`); });
    }
    expect(issues.join('\n')).toBe('');
  });
  it('every proof in a lesson or an exam is one of the checked cases', () => {
    const known = new Set(PROOFS.map((c) => c.problem.id));
    const used: string[] = [];
    for (const l of LESSONS) for (const w of widgets(l, 'proofsteps')) used.push((w.props as ProofstepsProps).problem.id);
    for (const e of EXAMS) for (const ed of Object.values(((e.inTab?.props ?? {}) as Partial<CsmathExamProps>).editors ?? {})) if (ed.kind === 'proof') used.push(ed.props.problem.id);
    expect(used.filter((id) => !known.has(id))).toEqual([]);
  });
});

describe('code tasks on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  it('task ids are unique', () => {
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length);
  });

  // One test per module, each with its own time limit, so a slow lab shows
  // up by name and no single test approaches the runner's limit. The cost of
  // every task is printed to stderr to keep it visible.
  const taskModules = Object.keys(parts)
    .sort()
    .flatMap((f) => {
      const ts = Object.entries(parts[f]).flatMap(([n, v]) => (n.endsWith('_TASKS') && Array.isArray(v) ? (v as CsTask[]) : []));
      return ts.length ? [[f.replace(/^.*\/(m\d\d|exams)\/index\.ts$/, '$1'), ts] as [string, CsTask[]]] : [];
    });
  for (const [mod, tasks] of taskModules) {
    it(`every checked task of ${mod} has reference solutions that pass, wrong ones and a starter that fail`, async () => {
      const issues: string[] = [];
      for (const t of tasks) {
        const t0 = Date.now();
        const task = taskOf(t);
        if (!task) {
          for (const st of starters(t)) {
            const r = await R.run({ lang: 'python', src: st, stdin: t.stdin ?? [] });
            if (!r.ok) issues.push(`${t.id}: the playground starter fails with ${r.error?.type}`);
          }
          process.stderr.write(`code task ${t.id}: ${Date.now() - t0} ms\n`);
          continue;
        }
        if (!t.pass?.length) issues.push(`${t.id}: no reference solution`);
        if (!t.fail?.length) issues.push(`${t.id}: no wrong solution`);
        for (const [i, src] of (t.pass ?? []).entries()) {
          const r = await R.check(task, src, 'csmath-seed');
          if (!r.pass) issues.push(`${t.id}: reference ${i} fails: ${JSON.stringify(r.tests.filter((x) => !x.pass).map((x) => [x.id, x.error, x.cases.find((c) => !c.pass), x.rules?.filter((q) => q.holds !== q.must)]))}`);
        }
        for (const [i, src] of (t.fail ?? []).entries()) {
          const r = await R.check(task, src, 'csmath-seed');
          if (r.pass) issues.push(`${t.id}: wrong solution ${i} passes`);
          if (r.tests.some((x) => x.error?.type === 'TaskError')) issues.push(`${t.id}: wrong solution ${i} breaks the task: ${JSON.stringify(r.tests.map((x) => x.error))}`);
        }
        for (const st of starters(t)) {
          const r = await R.check(task, st, 'csmath-seed');
          if (r.pass && !t.starterPasses) issues.push(`${t.id}: the starter passes`);
          if (!r.pass && t.starterPasses) issues.push(`${t.id}: the starter is meant to pass but fails`);
        }
        process.stderr.write(`code task ${t.id}: ${Date.now() - t0} ms\n`);
      }
      expect(issues.join('\n')).toBe('');
    }, 120_000);
  }
});

