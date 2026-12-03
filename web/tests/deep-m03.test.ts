// Module 3 «Управляющий слой изнутри» of the course `deep`: one course
// module with nine lessons, four labs, the module quiz and the module exam;
// the core idea opens every lesson before the first hands-on step; every
// task has a check, a reason when it runs on one engine only, and the
// structural diagrams stay out of the first place of a lesson.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Section } from '../src/core/types';
import { DEEP_MODULES } from '../src/blocks/deep/index';
import { M03_ALL, M03_EXAMS, M03_LESSONS, M03_MODULE, M03_QUIZ } from '../src/blocks/deep/m03';
import { M03_CONCEPTS } from '../src/blocks/deep/m03/concepts';

const LESSONS = ['api-objects', 'k8s-namespaces', 'request-path', 'etcd-revisions', 'controllers', 'owners', 'scheduler-bind', 'leases', 'apply'];
const END = ['m03.lab-orphans', 'm03.lab-stale-write', 'm03.lab-broken-cp', 'm03.lab-field-owner', 'm03.quiz'];
const terminals = (secs: Section[]) => secs.filter((s) => s.kind === 'terminal');

describe('deep, module 3: structure', () => {
  it('is one course module «Модуль 3. …» of the course deep, in order', () => {
    expect(M03_ALL.map((l) => l.id)).toEqual([...LESSONS, ...END].map((s) => `deep.${s}`));
    expect(M03_MODULE.title.ru).toBe('Модуль 3. Управляющий слой изнутри');
    expect(DEEP_MODULES).toContainEqual(M03_MODULE);
    for (const l of M03_ALL) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
    expect(registry.blocks.has('training') ? registry.lessons.has('training.api-objects') : false).toBe(false);
  });

  it('ends with the module quiz (4–6 items of two types or more, an application task, a documentation task) and links the module exam', () => {
    const quiz = M03_ALL[M03_ALL.length - 1];
    const ids = quiz.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []));
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.length).toBeLessThanOrEqual(6);
    const kinds = new Set(ids.map((id) => registry.quiz.get(id)!.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(2);
    expect(kinds.has('fill-command')).toBe(true);
    expect(quiz.sections.some((s) => s.kind === 'docs')).toBe(true);
    expect(JSON.stringify(quiz.sections)).toContain('#/exam/deep.m03.exam');
    const exam = M03_EXAMS[0];
    expect(registry.exams.get(exam.id)).toBeTruthy();
    expect(exam.tasks.filter((t) => t.critical).length).toBeGreaterThanOrEqual(2);
    expect(exam.pass).toBeGreaterThan(0);
  });

  it('opens every lesson with its idea in words (hook text) before any terminal, term table or model', () => {
    for (const l of M03_LESSONS) {
      const first = l.sections[0];
      expect(first.kind, l.id).toBe('text');
      expect(first.step, l.id).toBe('hook');
      const firstTerminal = l.sections.findIndex((s) => s.kind === 'terminal');
      const firstExplainer = l.sections.findIndex((s) => s.kind === 'explainer');
      expect(firstTerminal, `${l.id}: a hands-on step`).toBeGreaterThan(0);
      if (firstExplainer >= 0) expect(firstExplainer, l.id).toBeGreaterThan(firstTerminal);
    }
  });

  it('puts an intro before every model and diagram and gives each a how-to panel; no structural diagram opens a lesson', () => {
    for (const l of M03_ALL) {
      l.sections.forEach((s, i) => {
        if (s.kind !== 'explainer') return;
        expect(l.sections[i - 1]?.id, `${l.id}/${s.id}`).toBe(`${s.id}-intro`);
        expect(s.howto?.ru && s.howto.en, `${l.id}/${s.id} howto`).toBeTruthy();
        expect(s.howto!.ru, `${l.id}/${s.id}`).not.toMatch(/←|→|Home|стрелк/);
        expect(registry.explainers.has(s.explainer), `${l.id}/${s.explainer}`).toBe(true);
      });
    }
  });

  it('checks every task, writes goals as sentences, and gives a long reason when a task runs on one engine only', () => {
    for (const l of M03_ALL) {
      for (const s of terminals(l.sections)) {
        if (s.kind !== 'terminal') continue;
        for (const t of s.tasks) {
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
    for (const q of M03_QUIZ) expect(registry.quiz.has(q.id), q.id).toBe(true);
    for (const c of M03_CONCEPTS) expect(registry.concepts.has(c.id), c.id).toBe(true);
  });
});
