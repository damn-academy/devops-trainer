// Module 8 «Расширение API и операторы» of the course `deep`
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
import { M08_EXAM } from '../src/blocks/deep/m08/exam';
import { M08_LESSONS, M08_MODULE, M08_PRACTICE, M08_QUIZ, M08_THEORY } from '../src/blocks/deep/m08';
import { M08_CONCEPTS } from '../src/blocks/deep/m08/concepts';
import { PRESENTER } from '../src/blocks/deep/m08/presenter';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { createSimMachine } from '../src/engine/terminal/shell';
import { evaluateCheck } from '../src/core/check';

const THEORY = ['crd-intro', 'crd-validation', 'crd-versions', 'operator-loop', 'finalizers', 'operator-vs-helm'];
const PRACTICE = ['m08.lab-crd-design', 'm08.lab-stuck-namespace', 'm08.lab-operator', 'm08.lab-go-operator'];
const lessonOf = (id: string) => M08_LESSONS.find((l) => l.id === id)!;

describe('deep, module 8: structure', () => {
  it('is one course module «Модуль 3. …» of the course deep: theory, practice lessons, the final lesson', () => {
    expect(M08_LESSONS.map((l) => l.id)).toEqual([...THEORY, ...PRACTICE, 'm08.final'].map((s) => `deep.${s}`));
    expect(M08_MODULE.title.ru).toBe('Модуль 8. Расширение API и операторы');
    expect(DEEP_MODULES).toContainEqual(M08_MODULE);
    for (const l of M08_LESSONS) expect(registry.lessons.get(l.id)?.block, l.id).toBe('deep');
  });

  it('links every practice lesson back to its theory lesson and gives it a terminal', () => {
    for (const l of M08_PRACTICE) {
      const back = /#\/lesson\/(deep\.[a-z0-9-]+)/.exec(JSON.stringify(l.sections.find((s) => s.id === 'theory')))?.[1];
      expect(back && M08_THEORY.some((t) => t.id === back), `${l.id} → ${back}`).toBe(true);
      expect(l.sections.some((s) => s.kind === 'terminal' || (s.kind === 'widget' && s.widget === 'deep.operator-lab')), l.id).toBe(true);
    }
  });

  it('ends with the module quiz and a module exam that passes the exam linter', () => {
    const final = lessonOf('deep.m08.final');
    const ids = final.sections.flatMap((s) => (s.kind === 'quiz' ? s.items.map((x) => (typeof x === 'string' ? x : x.id)) : []));
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.length).toBeLessThanOrEqual(6);
    const kinds = new Set(ids.map((id) => registry.quiz.get(id)!.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(2);
    expect([...kinds].some((k) => ['fill-command', 'predict-output', 'bugfind'].includes(k))).toBe(true);
    expect(M08_MODULE.exam).toBe('deep.exam.m08');
    expect(DEEP_EXAMS).toContain(M08_EXAM);
    expect(registry.exams.get('deep.exam.m08')).toBeTruthy();
    expect(JSON.stringify(final.sections)).toContain('#/exam/deep.exam.m08');
    expect(lintExam(M08_EXAM)).toEqual([]);
    const variants = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => pickTasks(M08_EXAM, seed).map((t) => t.id).join(',')));
    expect(variants.size).toBeGreaterThan(1);
  });

  it('opens every theory lesson with its idea in words before any terminal or model', () => {
    for (const l of M08_THEORY) {
      expect(l.sections[0].kind, l.id).toBe('text');
      expect(l.sections[0].step, l.id).toBe('hook');
      const firstTerminal = l.sections.findIndex((s) => s.kind === 'terminal' || s.kind === 'widget');
      expect(firstTerminal, `${l.id}: a hands-on step`).toBeGreaterThan(0);
    }
  });

  it('puts an intro before every model and diagram, gives each a how-to panel, and keeps reference diagrams under «Подробнее»', () => {
    for (const l of M08_LESSONS) {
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
    for (const l of M08_LESSONS) {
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
    for (const q of M08_QUIZ) expect(registry.quiz.has(q.id), q.id).toBe(true);
    for (const c of M08_CONCEPTS) expect(registry.concepts.has(c.id), c.id).toBe(true);
  });
});

describe('deep, module 8: the presenter layer', () => {
  const asks = (s: Section) => s.kind === 'quiz' || s.kind === 'widget' || (s.kind === 'terminal' && s.tasks.some((t) => t.prompt.ru.includes('?')));

  it('gives every main-line portion of a theory lesson its minutes and every question its expected answer', () => {
    for (const l of M08_THEORY) {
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
    for (const l of M08_THEORY) {
      const lesson = lessonOf(l.id);
      const total = lesson.sections.reduce((k, s) => k + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
      expect(total, l.id).toBeGreaterThan(0);
      expect(total, l.id).toBeLessThanOrEqual(90);
      expect(lesson.minutes, l.id).toBe(total);
    }
    expect(M08_MODULE.presenter?.ru).toBeTruthy();
  });
});

describe('deep, module 8: the exam does not count recreated sites', () => {
  it('passes the columns card when the CRD changes and fails it when the sites were recreated', async () => {
    const card = M08_EXAM.tasks.find((t) => t.id === 'columns-replicas')!;
    if (card.kind !== 'task') throw new Error('columns-replicas is a terminal task');
    const column = `kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/additionalPrinterColumns","value":[{"name":"Replicas","type":"integer","jsonPath":".spec.replicas"}]}]'`;
    for (const recreate of [false, true]) {
      const m = await createSimMachine(card.setup);
      const start = await m.facts();
      if (recreate) {
        await m.exec('kubectl get websites -o yaml > sites.yaml');
        await m.exec('kubectl delete websites --all');
        await m.exec('kubectl apply -f sites.yaml');
        expect((await m.exec('kubectl get websites -o name')).out).toContain('website.web.example.com/shop');
      }
      await m.exec(column);
      expect(evaluateCheck(card.task.check, await m.facts(), start).pass, `recreated: ${recreate}`).toBe(!recreate);
    }
  });
});
