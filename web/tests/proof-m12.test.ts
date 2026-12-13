// @vitest-environment jsdom
// Modules 1 and 2 of the proofreader profession (the job, norms and
// references), their module checks that an experienced proofreader passes
// instead of the lessons, and the review fixes of 11.12.2026: the book page of
// the layout trainer and the button that moves a trainer to another text.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { creditedByModuleCheck, isQuizCheck } from '../src/app/status';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';
import { mountLayout, scoreLayout } from '../src/engine/proof/layout';
import { LAYOUTS, STORY_KINDS, type DefectKind } from '../src/engine/proof/layouts';
import { mountPunct } from '../src/engine/proof/punct';
import { pickTasks } from '../src/engine/quiz/exam';
import { inject } from '../src/engine/textkit/inject';
import { ruleMatches } from '../src/engine/textkit/rules';
import { textById } from '../src/engine/textkit/samples';

const ctx: WidgetCtx = { level: 'beginner', complete: () => {}, record: () => {}, openDoc: () => {} };
const click = (el: Element | null | undefined) => (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
});

const block = () => registry.blocks.get('proofreader')!;
const widgets = (id: string) => registry.lessons.get(id)!.sections.filter((s) => s.kind === 'widget') as { widget: string; props: Record<string, unknown> }[];

describe('modules 1 and 2', () => {
  it('open with lessons and end with a check made of questions only', () => {
    for (const i of [0, 1]) {
      const mod = block().modules![i];
      expect(mod.lessons.length, `module ${i + 1}`).toBeGreaterThanOrEqual(3);
      for (const id of mod.lessons) expect(registry.lessons.get(id), id).toBeDefined();
      const exam = registry.exams.get(mod.exam!)!;
      expect(exam, `module ${i + 1}`).toBeDefined();
      expect(isQuizCheck(exam)).toBe(true);
      // Ten questions per attempt, each drawn from three variants on the same point, so a retake differs;
      // the module 2 check also has a proofreading page.
      const quiz = exam.tasks.filter((t) => t.kind === 'quiz');
      expect(quiz).toHaveLength(30);
      expect(pickTasks(exam, 'a').filter((t) => t.kind === 'quiz')).toHaveLength(10);
      expect(exam.tasks.filter((t) => t.kind === 'widget')).toHaveLength(i === 1 ? 1 : 0);
      const seeds = ['a', 'b', 'c', 'd'].map((x) => pickTasks(exam, x).map((t) => t.id).join());
      expect(new Set(seeds).size).toBeGreaterThan(1);
    }
  });

  it('plants the asked number of errors of the asked kinds in every text of every trainer', () => {
    for (const i of [0, 1]) {
      for (const id of block().modules![i].lessons) {
        for (const w of widgets(id).filter((x) => x.widget === 'proof.page')) {
          const p = w.props as { text?: string; texts?: string[]; rules?: string[]; count: number; mix: Record<string, number> };
          for (const textId of p.text ? [p.text] : p.texts!) {
            const text = textById(textId);
            expect(text, textId).toBeDefined();
            for (const seed of [1, 2, 3, 4, 5]) {
              const v = inject(text!, { seed, count: p.count, mix: p.mix, rules: p.rules });
              const errors = v.key.filter((k) => k.kind === 'error');
              expect(errors.length, `${id} ${textId} ${seed}`).toBe(p.count);
              if (p.rules) for (const k of errors) expect(ruleMatches(k.rule, p.rules), `${id} ${k.rule}`).toBe(true);
              // Module 2 trains lexical and grammatical norms only.
              if (i === 1) for (const k of errors) expect(k.rule.startsWith('gram.'), `${id} ${textId} ${k.rule}`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('credits the lessons of a module once its check is passed in exam mode, not in training', () => {
    const mod = block().modules![0];
    const first = mod.lessons[0];
    expect(creditedByModuleCheck(first)).toBe(false);
    store.record({ kind: 'exam.result', exam: mod.exam!, mode: 'training', score: 1, passed: false });
    expect(creditedByModuleCheck(first)).toBe(false);
    store.record({ kind: 'exam.result', exam: mod.exam!, mode: 'exam', score: 1, passed: true });
    expect(creditedByModuleCheck(first)).toBe(true);
    // The check of module 1 does not credit module 2, and modules without a check are never credited.
    expect(creditedByModuleCheck(block().modules![1].lessons[0])).toBe(false);
    expect(creditedByModuleCheck(block().modules![2].lessons[0])).toBe(false);
  });
});

describe('the book page of the layout trainer', () => {
  const book = LAYOUTS.find((l) => l.id === 'book')!;
  const lines = book.pages.flat();
  const all = () => new Map(lines.flatMap((l, i) => (l.defect ? [[i, l.defect] as [number, DefectKind]] : [])));

  it('has a defect of every book kind, and the story pages use only the story kinds', () => {
    for (const kind of ['river', 'runhead', 'folio', 'footnote'] as DefectKind[]) expect(lines.some((l) => l.defect === kind), kind).toBe(true);
    for (const layout of LAYOUTS.filter((l) => !l.kinds)) for (const l of layout.pages.flat()) if (l.defect) expect(STORY_KINDS).toContain(l.defect);
  });

  it('counts a river marked on every line it crosses as one defect, not as extra marks', () => {
    const marks = all();
    const river = lines.findIndex((l) => l.defect === 'river');
    for (const j of lines[river].also!) marks.set(j, 'river');
    const r = scoreLayout(lines, marks);
    expect(r.score).toBe(100);
    expect(r.extra).toHaveLength(0);
  });

  it('shows the book kinds in the palette and the running heads and folios on the page', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLayout(root, { page: 'book' }, ctx);
    click(root.querySelector('.ly-line[data-line="1"]'));
    expect(root.querySelectorAll('.ly-kinds button')).toHaveLength(book.kinds!.length);
    expect(root.querySelectorAll('.ly-r-head').length).toBe(3);
    expect(root.querySelectorAll('.ly-r-folio').length).toBe(3);
    m.dispose();
  });
});

describe('another text', () => {
  it('moves the punctuation trainer to the next text of the lesson', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountPunct(root, { texts: ['own-homogeneous-1', 'own-homogeneous-2'] }, ctx);
    const title = () => root.querySelector('.pf-title')!.textContent;
    const before = title();
    click([...root.querySelectorAll('button')].find((b) => b.textContent === 'Другой текст'));
    expect(title()).not.toBe(before);
    expect(title()).toBe(textById('own-homogeneous-2')!.title);
    m.dispose();
  });
});

describe('persona review fixes of 12.12.2026', () => {
  it('labels a capital «Вы» by the client style guide and dictionary spellings by orth.word', () => {
    for (const id of ['own-job-places-1', 'own-job-places-2']) {
      const you = textById(id)!.candidates.filter((c) => c.wrong.some((w) => ['Вы', 'Вас', 'Ваше'].includes(w)));
      expect(you.length).toBeGreaterThan(0);
      for (const c of you) expect(c.rule).toBe('orth.address');
    }
    const staff = textById('own-job-places-2')!.candidates.find((c) => c.wrong.includes('сотрутнику'))!;
    expect(staff.rule).toBe('orth.word');
  });

  it('keeps a quoted word part such as «‑тся» from breaking after its hyphen', () => {
    for (const id of block().lessons) {
      const json = JSON.stringify(registry.lessons.get(id)!.sections);
      expect(json, id).not.toMatch(/«-[а-яё]/);
    }
  });

  it('never turns «перед тем как» into a noun error and accepts both fixes of a blended collocation', () => {
    const g2 = textById('own-norm-grammar-2')!;
    expect(g2.candidates.some((c) => c.wrong.includes('тьма') || c.wrong.includes('тьмы'))).toBe(false);
    for (const id of ['own-norm-lexical-1', 'own-norm-grammar-2']) {
      const col = textById(id)!.candidates.find((c) => c.rule === 'gram.collocation' && c.accept?.length)!;
      expect(col.accept![0]).toMatch(/внимание на /);
    }
  });
});
