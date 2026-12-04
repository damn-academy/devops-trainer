// Module 7 «Доступ, идентичность и допуск» of the course `deep`
// (~/projects/damn-academy/deep/STRUCTURE.md): theory lessons with practice
// inline, practice lessons that link back to their theory, the final lesson
// with the module quiz and the link to the module exam; the idea opens every
// theory lesson before the first hands-on step; every task has a check and a
// reason when it runs on one engine only; the presenter layer gives every
// main-line portion its minutes and every question its answer.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section } from '../src/core/types';
import { DEEP_EXAMS, DEEP_MODULES } from '../src/blocks/deep';
import { M07_EXAM } from '../src/blocks/deep/m07/exam';
import { M07_LESSONS, M07_MODULE, M07_PRACTICE, M07_QUIZ, M07_THEORY } from '../src/blocks/deep/m07';
import { M07_CONCEPTS } from '../src/blocks/deep/m07/concepts';
import { PRESENTER } from '../src/blocks/deep/m07/presenter';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';

const THEORY = ['authentication', 'service-accounts', 'authorization', 'validating-policy', 'mutating-webhooks', 'pod-security', 'api-audit'];
const PRACTICE = ['m07.lab-least-privilege', 'm07.lab-webhook-outage', 'm07.lab-restricted'];
const lessonOf = (id: string) => M07_LESSONS.find((l) => l.id === id)!;

describe('deep, module 7: structure', () => {
  it('is one course module «Модуль 7. …» of the course deep: theory, practice lessons, the final lesson', () => {
    expect(M07_LESSONS.map((l) => l.id)).toEqual([...THEORY, ...PRACTICE, 'm07.final'].map((s) => `deep.${s}`));
    expect(M07_MODULE.title.ru).toBe('Модуль 7. Доступ, идентичность и допуск');
    expect(DEEP_MODULES).toContainEqual(M07_MODULE);
    for (const l of M07_LESSONS) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
  });

  it('links every practice lesson back to its theory lesson and gives it a terminal', () => {
    for (const l of M07_PRACTICE) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && M07_THEORY.some((t) => t.id === back), `${l.id} → ${back}`).toBe(true);
      expect(l.sections.some((s) => s.kind === 'terminal'), l.id).toBe(true);
    }
  });

  it('ends with the module quiz and a module exam that passes the exam linter', () => {
    const final = lessonOf('deep.m07.final');
    const ids = final.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []));
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.length).toBeLessThanOrEqual(6);
    const kinds = new Set(ids.map((id) => registry.quiz.get(id)!.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(2);
    expect([...kinds].some((k) => ['fill-command', 'predict-output', 'bugfind'].includes(k))).toBe(true);
    expect(M07_MODULE.exam).toBe('deep.exam.m07');
    expect(DEEP_EXAMS).toContain(M07_EXAM);
    expect(registry.exams.get('deep.exam.m07')).toBeTruthy();
    expect(JSON.stringify(final.sections)).toContain('#/exam/deep.exam.m07');
    expect(lintExam(M07_EXAM)).toEqual([]);
    const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => pickTasks(M07_EXAM, seed).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
    expect(M07_EXAM.tasks.filter((t) => t.critical).length).toBeGreaterThanOrEqual(1);
    expect(M07_EXAM.explain?.length).toBeGreaterThanOrEqual(1);
    // Each variant weighs 100, and the task beyond the course is at least a tenth of it.
    for (const seed of ['a', 'b', 'c', 'd']) {
      const picked = pickTasks(M07_EXAM, seed);
      expect(picked.reduce((n, t) => n + t.weight, 0), seed).toBe(100);
      expect(picked.filter((t) => t.beyond).reduce((n, t) => n + t.weight, 0), seed).toBeGreaterThanOrEqual(10);
    }
  });

  it('opens every theory lesson with its idea in words before any terminal or model', () => {
    for (const l of M07_THEORY) {
      expect(l.sections[0].kind, l.id).toBe('text');
      expect(l.sections[0].step, l.id).toBe('hook');
      const firstTerminal = l.sections.findIndex((s) => s.kind === 'terminal');
      const firstExplainer = l.sections.findIndex((s) => s.kind === 'explainer');
      expect(firstTerminal, `${l.id}: a hands-on step`).toBeGreaterThan(0);
      if (firstExplainer >= 0) expect(firstExplainer, l.id).toBeGreaterThan(firstTerminal);
    }
  });

  it('puts an intro before every model and diagram, gives each a how-to panel, and keeps reference diagrams under «Подробнее»', () => {
    for (const l of M07_LESSONS) {
      l.sections.forEach((s, i) => {
        if (s.kind !== 'explainer') return;
        expect(l.sections[i - 1]?.id, `${l.id}/${s.id}`).toBe(`${s.id}-intro`);
        expect(s.howto?.ru && s.howto.en, `${l.id}/${s.id} howto`).toBeTruthy();
        expect(s.howto!.ru, `${l.id}/${s.id}`).not.toMatch(/←|→|Home|стрелк/);
        expect(registry.explainers.has(s.explainer), `${l.id}/${s.explainer}`).toBe(true);
        if (s.explainer.startsWith('deep.d.')) expect(s.detail && l.sections[i - 1].detail, `${l.id}/${s.id}: detail`).toBe(true);
      });
    }
  });

  it('checks every task, writes goals as sentences, and gives a long reason when a task runs on one engine only', () => {
    for (const l of M07_LESSONS) {
      for (const s of l.sections as Section[]) {
        const tasks = s.kind === 'terminal' ? s.tasks : s.kind === 'docs' && s.terminal ? [s.terminal.task] : [];
        for (const t of tasks) {
          expect(t.check.when || t.check.stdout, `${l.id}/${t.id}`).toBeTruthy();
          for (const lang of ['ru', 'en'] as const) {
            expect(t.prompt[lang].trim(), `${l.id}/${t.id}`).toMatch(/[.!?]$/);
            expect(t.prompt[lang], `${l.id}/${t.id}: dangling reference`).not.toMatch(/шаг(и|ах)? \d|steps? \d/i);
          }
          const r = t.real as Record<string, { ru: string; en: string }> | undefined;
          for (const k of ['simOnly', 'realOnly']) if (r?.[k]) for (const lang of ['ru', 'en'] as const) expect(r[k][lang].length, `${l.id}/${t.id}`).toBeGreaterThan(40);
        }
      }
    }
  });

  it('registers every quiz item and every concept of the module', () => {
    for (const q of M07_QUIZ) expect(registry.quiz.has(q.id), q.id).toBe(true);
    for (const c of M07_CONCEPTS) expect(registry.concepts.has(c.id), c.id).toBe(true);
  });
});

describe('deep, module 7: the presenter layer', () => {
  const asks = (s: Section) => s.kind === 'quiz' || (s.kind === 'terminal' && s.tasks.some((t) => t.prompt.ru.includes('?')));

  it('gives every main-line portion of a theory lesson its minutes and every question its expected answer', () => {
    for (const l of M07_THEORY) {
      const lesson = lessonOf(l.id);
      expect(PRESENTER[l.id], l.id).toBeTruthy();
      for (const id of Object.keys(PRESENTER[l.id])) expect(lesson.sections.some((s) => s.id === id), `${l.id}: note for unknown section ${id}`).toBe(true);
      for (const s of lesson.sections) {
        if (s.detail) continue;
        expect(s.presenter?.minutes, `${l.id}/${s.id}: minutes`).toBeGreaterThan(0);
        if (asks(s)) expect(s.presenter?.answer, `${l.id}/${s.id}: answer`).toBeTruthy();
      }
    }
  });

  it('fits every theory lesson into one sitting of at most 90 minutes and gives the module a note', () => {
    for (const l of M07_THEORY) {
      const lesson = lessonOf(l.id);
      const total = lesson.sections.reduce((k, s) => k + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
      expect(total, l.id).toBeGreaterThan(0);
      expect(total, l.id).toBeLessThanOrEqual(90);
      expect(lesson.minutes, l.id).toBe(total);
    }
    expect(M07_MODULE.presenter?.ru).toBeTruthy();
  });
});
