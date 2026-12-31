// Origami modules 10–11 (package P8): the lesson and exam frame, the quiz
// items, and the step texts of the 30 tessellation and geometric models.
// The fold test of the models themselves is the course harness
// (origami-models.test.ts); this file checks what that harness does not.

import { describe, expect, it } from 'vitest';
import { lintQuizItem, type LintIssue } from '../src/core/lint';
import type { Lesson } from '../src/core/types';
import { lintExam } from '../src/engine/quiz/exam';
import { M10_CONCEPTS, M10_EXAMS, M10_LESSONS, M10_MODULE, M10_QUIZ, M10_WIDGETS } from '../src/blocks/origami/m10';
import { M11_CONCEPTS, M11_EXAMS, M11_LESSONS, M11_MODULE, M11_QUIZ, M11_WIDGETS } from '../src/blocks/origami/m11';
import { TESSELLATION_MODELS } from '../src/blocks/origami/models/tessellations';
import { GEOMETRIC_MODELS } from '../src/blocks/origami/models/geometric';

const MODULES = [
  { name: 'module 10', module: M10_MODULE, lessons: M10_LESSONS, quiz: M10_QUIZ, exams: M10_EXAMS, concepts: M10_CONCEPTS, widgets: M10_WIDGETS },
  { name: 'module 11', module: M11_MODULE, lessons: M11_LESSONS, quiz: M11_QUIZ, exams: M11_EXAMS, concepts: M11_CONCEPTS, widgets: M11_WIDGETS },
];

const filled = (b: { ru: string; en: string } | undefined) => !!b && b.ru.trim().length > 0 && b.en.trim().length > 0;

describe.each(MODULES)('origami $name', ({ module, lessons, quiz, exams, concepts, widgets }) => {
  it('lists exactly its lessons in order', () => {
    expect(module.lessons).toEqual(lessons.map((l: Lesson) => l.id));
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  });

  it('gives every lesson a title, a summary, minutes and sources in both languages', () => {
    for (const l of lessons) {
      expect(filled(l.title), l.id).toBe(true);
      expect(filled(l.summary), l.id).toBe(true);
      expect(l.minutes, l.id).toBeGreaterThan(0);
      expect(l.sources, l.id).toBeTruthy();
    }
  });

  it('introduces each of its concepts in one of its lessons', () => {
    const ids = new Set(lessons.map((l) => l.id));
    for (const c of concepts) expect(ids.has(c.introducedIn), c.id).toBe(true);
  });

  it('has quiz items without lint errors and with unique ids', () => {
    const issues: LintIssue[] = [];
    for (const q of quiz) lintQuizItem(q, q.id, issues);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(new Set(quiz.map((q) => q.id)).size).toBe(quiz.length);
  });

  it('has an exam that follows the block exam frame', () => {
    expect(exams.length).toBe(1);
    expect(lintExam(exams[0])).toEqual([]);
  });

  it('registers its widgets under unique ids', () => {
    expect(new Set(widgets.map((w) => w.id)).size).toBe(widgets.length);
  });
});

describe('origami models of package P8', () => {
  const models = [...TESSELLATION_MODELS, ...GEOMETRIC_MODELS];

  it('ships 15 tessellations and 15 geometric models with unique ids', () => {
    expect(TESSELLATION_MODELS.length).toBe(15);
    expect(GEOMETRIC_MODELS.length).toBe(15);
    expect(new Set(models.map((m) => m.id)).size).toBe(30);
    for (const m of TESSELLATION_MODELS) expect(m.catalog.category).toBe('tessellations');
    for (const m of GEOMETRIC_MODELS) expect(m.catalog.category).toBe('geometric');
  });

  it('says and checks every step in both languages', () => {
    for (const m of models)
      m.steps.forEach((s, i) => {
        const st = s as { say?: { ru: string; en: string }; check?: { ru: string; en: string } };
        expect(filled(st.say), `${m.id} step ${i + 1} say`).toBe(true);
        expect(filled(st.check), `${m.id} step ${i + 1} check`).toBe(true);
      });
  });

  it('credits every model and declares its expected shape', () => {
    for (const m of models) {
      expect(m.origin.sources.length, m.id).toBeGreaterThan(0);
      expect(filled(m.origin.note), m.id).toBe(true);
      expect(m.expect.flat.silhouette.length, m.id).toBeGreaterThanOrEqual(3);
      if (m.origin.kind === 'course') expect(filled(m.designNote), m.id).toBe(true);
    }
  });
});
