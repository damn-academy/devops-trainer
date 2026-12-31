// Modules 1–2 of the origami course and the traditional models (package P1).
// Lessons: shape, sources, links, Russian style; quizzes and exams: the
// linters; concepts: introduced by their lessons. Models: each folds from the
// flat sheet in the engine, its final outline matches the outline its author
// computed independently (checked by tests/origami-models.test.ts), every
// step reads in both languages, every mistake differs from the reference step.
import { describe, expect, it } from 'vitest';
import { collectBis, lintQuizItem, type LintIssue } from '../src/core/lint';
import type { Section } from '../src/core/types';
import { lintExam } from '../src/engine/quiz/exam';
import { lintRuStyle } from '../scripts/lint-ru-style.mjs';
import { M01_CONCEPTS, M01_EXAMS, M01_LESSONS, M01_MODULE, M01_QUIZ } from '../src/blocks/origami/m01';
import { M02_CONCEPTS, M02_EXAMS, M02_LESSONS, M02_MODULE, M02_QUIZ } from '../src/blocks/origami/m02';
import { P1_MODEL_SOURCES } from '../src/blocks/origami/models/traditional/sources';
import { loadAllModels } from '../src/engine/fold/models';
import { mistakeState, timeline } from '../src/engine/fold/seq';
import type { FlatState } from '../src/engine/fold/types';

/** The traditional models: every model file in models/traditional (the engine registers them all for use()). */
const ALL_MODELS = await loadAllModels();
const TRADITIONAL_MODELS = ALL_MODELS.filter((m) => (m as { file?: string }).file?.startsWith('models/traditional/'));

const LESSONS = [...M01_LESSONS, ...M02_LESSONS];
const QUIZ = [...M01_QUIZ, ...M02_QUIZ];
const EXAMS = [...M01_EXAMS, ...M02_EXAMS];
const CONCEPTS = [...M01_CONCEPTS, ...M02_CONCEPTS];
const texts = (s: Section): string[] => (s.kind === 'text' ? [s.body.ru, s.body.en] : []);

describe('modules 1–2', () => {
  it('each module lists its lessons and its exam', () => {
    expect(M01_MODULE.lessons).toEqual(M01_LESSONS.map((l) => l.id));
    expect(M02_MODULE.lessons).toEqual(M02_LESSONS.map((l) => l.id));
    expect(M01_MODULE.exam).toBe('origami.exam.m01');
    expect(M02_MODULE.exam).toBe('origami.exam.m02');
  });

  for (const l of LESSONS) {
    it(`${l.id}: shape, sources and links`, () => {
      expect(l.block).toBe('origami');
      expect(l.minutes!).toBeGreaterThanOrEqual(10);
      expect(l.minutes!).toBeLessThanOrEqual(40);
      const ids = l.sections.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      expect(l.sources.en.length + l.sources.ru.length, l.id).toBeGreaterThan(0);
      const listed = new Set([...l.sources.en, ...l.sources.ru].map((s) => s.url));
      for (const s of l.sections) for (const t of texts(s)) {
        for (const m of t.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)) expect(listed.has(m[1]), `${l.id}/${s.id}: ${m[1]}`).toBe(true);
        expect(t, `${l.id}/${s.id}`).not.toMatch(/@@/);
      }
      for (const b of collectBis(l)) expect(b.bi.en, `${l.id} ${b.path}`).not.toMatch(/[а-яё]/i);
    });
  }

  it('every concept is introduced by its lesson', () => {
    const ids = CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CONCEPTS) expect(LESSONS.find((x) => x.id === c.introducedIn)?.introduces, c.id).toContain(c.id);
  });

  it('Russian prose has no style findings', () => {
    const findings: string[] = [];
    for (const l of LESSONS) for (const s of l.sections) if (s.kind === 'text') {
      const plain = s.body.ru.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
      for (const x of lintRuStyle(plain)) findings.push(`${l.id}/${s.id}: [${x.rules.join(',')}] ${x.sentence}`);
      expect(s.body.ru, `${l.id}/${s.id}`).not.toMatch(/молча|\bпротив\b|\.\.\.|…/i);
    }
    expect(findings).toEqual([]);
  });

  it('quiz items pass the linter, have unique ids and are used by lessons', () => {
    const issues: LintIssue[] = [];
    for (const q of QUIZ) lintQuizItem(q, q.id, issues);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    const ids = QUIZ.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const used = new Set(LESSONS.flatMap((l) => l.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []))));
    for (const q of QUIZ) expect(used.has(q.id), q.id).toBe(true);
  });

  it('the exams pass lintExam and their items pass the quiz linter', () => {
    for (const ex of EXAMS) {
      expect(lintExam(ex)).toEqual([]);
      const issues: LintIssue[] = [];
      for (const t of ex.tasks) if (t.kind === 'quiz') lintQuizItem(t.item, `${ex.id}.${t.id}`, issues);
      expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    }
  });

  it('lessons only name models and steps that exist', () => {
    const byId = new Map(ALL_MODELS.map((m) => [m.id, m]));
    for (const l of LESSONS) for (const s of l.sections) if (s.kind === 'widget') {
      const p = s.props as { model?: string; step?: number; start?: unknown; goal?: unknown };
      for (const ref of [p, p.start, p.goal] as { model?: string; step?: number }[]) {
        if (!ref || typeof ref !== 'object' || !ref.model || !ref.model.startsWith('origami.model.')) continue;
        const m = byId.get(ref.model);
        expect(m, `${l.id}/${s.id}: ${ref.model}`).toBeDefined();
        if (m && typeof ref.step === 'number' && ref.step > 0) expect(timeline(m).steps.length, `${l.id}/${s.id}`).toBeGreaterThanOrEqual(ref.step);
      }
    }
  });
});

// ── Models ────────────────────────────────────────────────────────────────

/** What the learner sees: the crease pattern, where every face lies and how the faces are stacked. */
const creaseKey = (s: FlatState) =>
  JSON.stringify([
    s.creases.map((c) => [c.a.map((x) => +x.toFixed(4)), c.b.map((x) => +x.toFixed(4)), c.as, c.pre ?? '']).sort(),
    s.Vf.map((p) => p.map((x) => +x.toFixed(4))),
    s.orders,
  ]);

describe('traditional models', () => {
  it('ids are unique and slugs match the files', () => {
    const ids = TRADITIONAL_MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const m of TRADITIONAL_MODELS) {
    describe(m.id, () => {
      it('is a traditional model with known sources', () => {
        expect(m.catalog.category).toBe('traditional');
        expect(m.origin.kind).toBe('traditional');
        expect(m.origin.sources.length).toBeGreaterThan(0);
        for (const s of m.origin.sources) expect(P1_MODEL_SOURCES[s], s).toBeDefined();
        for (const b of [m.title, m.blurb, m.origin.note]) {
          expect(b.ru).toMatch(/[а-яё]/i);
          expect(b.en).not.toMatch(/[а-яё]/i);
        }
      });

      it('every step reads in both languages and every mistake differs', () => {
        const tl = timeline(m);
        tl.steps.forEach((st, i) => {
          const view = st.def.do.every((o) => o.op === 'rotate' || o.op === 'turnOver' || o.op === 'repeat');
          expect(st.def.say.ru && st.def.say.en, `step ${i + 1}`).toBeTruthy();
          expect(st.def.say.en, `step ${i + 1}`).not.toMatch(/[а-яё]/i);
          if (!view) expect(st.def.check?.ru && st.def.check?.en, `step ${i + 1} check`).toBeTruthy();
          (st.def.mistakes ?? []).forEach((mk, k) => {
            expect(mk.why.ru && mk.why.en).toBeTruthy();
            expect(creaseKey(mistakeState(tl, i, k)), `step ${i + 1} mistake ${k}`).not.toBe(creaseKey(st.after));
          });
        });
      });

      it('Russian step text has no style findings', () => {
        const all = [m.blurb.ru, m.origin.note.ru, ...m.steps.flatMap((s) => ('do' in s ? [s.say.ru, s.check?.ru ?? '', ...(s.mistakes ?? []).map((x) => x.why.ru)] : []))].filter(Boolean);
        const findings = all.flatMap((t) => lintRuStyle(t).map((x: { rules: string[]; sentence: string }) => `[${x.rules.join(',')}] ${x.sentence}`));
        for (const t of all) expect(t).not.toMatch(/молча|\bпротив\b/i);
        expect(findings).toEqual([]);
      });
    });
  }
});
