// Modules 1 and 4 of the deep course as material for a live session (rework of
// 03.12.2026): the portion order of the reworked lessons, context around
// every diagram of the main line, «Подробнее» as an optional fold, and the
// presenter layer (minutes, answers, notes) behind the plan pages.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { Lesson, Section } from '../src/core/types';
import { DEEP_LESSONS, DEEP_MODULES } from '../src/blocks/deep';
import { PRESENTER as M01_PRESENTER } from '../src/blocks/deep/m01/presenter';
import { PRESENTER as M04_PRESENTER } from '../src/blocks/deep/m04/presenter';
import { PRESENTER as M05_PRESENTER } from '../src/blocks/deep/m05/presenter';
import { PRESENTER as M06_PRESENTER } from '../src/blocks/deep/m06/presenter';

// The lessons with a presenter layer in this file's map; other modules check theirs in their own tests.
const PRESENTER = { ...M01_PRESENTER, ...M04_PRESENTER, ...M05_PRESENTER, ...M06_PRESENTER };

// Labs and the final lesson are homework and the module quiz: they carry notes but no session minutes.
const taught = (l: Lesson) => !/\.(lab-[a-z0-9-]+|final)$/.test(l.id);
const lesson = (id: string): Lesson => DEEP_LESSONS.find((l) => l.id === id)!;
const main = (l: Lesson) => l.sections.filter((s) => !s.detail).map((s) => s.id);
const detail = (l: Lesson) => l.sections.filter((s) => s.detail).map((s) => s.id);

describe('deep module 1: portion order for a live session', () => {
  it('deep.intro: the idea and its overview come right after the hook, the demo after the reason to look from the host', () => {
    expect(main(lesson('deep.intro'))).toEqual([
      'hook', 'parts', 'look-mechanisms-intro', 'look-mechanisms', 'host-view', 'fig-nspid', 'two-numbers',
      'try-spawn', 'quiz-nspid', 'try-tree', 'quiz-vm', 'summary',
    ]);
    expect(detail(lesson('deep.intro'))).toEqual([]);
  });

  it('deep.ns: definition, model, UTS, the PID block, types, pod, nsenter; kernel-side material in «Подробнее»', () => {
    expect(main(lesson('deep.ns'))).toEqual([
      'hook', 'what', 'look-intro', 'look', 'try-uts',
      'pid-nesting', 'd-pid-tree-intro', 'd-pid-tree', 'pid-fork', 'pid-proc', 'try-pid', 'quiz-fork',
      'kinds', 'look-ns-types-intro', 'look-ns-types', 'quiz-kinds',
      'pod', 'd-pod-intro', 'd-pod', 'quiz-pod',
      'where', 'try-lsns', 'nsenter', 'try-nsenter', 'quiz-nsenter', 'summary',
    ]);
    expect(detail(lesson('deep.ns'))).toEqual(['flags', 'd-ns-types', 'persist', 'try-persist', 'd-process-ns-intro', 'd-process-ns']);
    expect(JSON.stringify(lesson('deep.ns').sections)).not.toContain('about-namespace-kinds');
  });

  it('defines a namespace without the word “copy” and explains the word “names”', () => {
    const what = lesson('deep.ns').sections.find((s) => s.id === 'what')!;
    const body = JSON.stringify(what);
    expect(body).toContain('отдельный экземпляр');
    expect(body).toContain('Почему «имён»');
    expect(body).not.toMatch(/копи[яю]/);
  });

  it('puts every structural diagram of the main line after its own intro and gives it a “how to use” panel', () => {
    for (const l of DEEP_LESSONS) {
      l.sections.forEach((s, i) => {
        if (s.kind !== 'explainer' || !s.explainer.startsWith('deep.d.') || s.detail) return;
        expect(l.sections[i - 1]?.id, `${l.id}/${s.id}: intro`).toBe(`${s.id}-intro`);
        expect(s.howto, `${l.id}/${s.id}: howto`).toBeTruthy();
      });
    }
  });

  it('keeps arrow keys out of the “how to use” panels: the controls explain themselves', () => {
    for (const l of DEEP_LESSONS) {
      for (const s of l.sections) {
        if (s.kind !== 'explainer' || !s.howto) continue;
        expect(`${s.howto.ru} ${s.howto.en}`, `${l.id}/${s.id}`).not.toMatch(/←|→|\bHome\b|со стрелками|клавиш|arrow (buttons|keys)/i);
      }
    }
  });

  it('keeps «Подробнее» optional: every lesson can be completed without its detail sections', () => {
    // Labs and the module quiz are a statement plus one task: they have no «Подробнее» to fold.
    const practice = (id: string) => /^deep\.m\d+\.(lab-[a-z-]+|final)$/.test(id);
    for (const l of DEEP_LESSONS.filter((x) => PRESENTER[x.id] && !practice(x.id))) {
      expect(l.sections.filter((s) => !s.detail).length, l.id).toBeGreaterThan(3);
    }
  });
});

describe('deep modules 1 and 4: the presenter layer', () => {
  const asks = (s: Section) => {
    if (s.kind === 'quiz') return true;
    if (s.kind !== 'widget' || s.widget !== 'deep.step') return false;
    const p = s.props as { lab: { tasks: { id: string; prompt: { ru: string } }[] }; tasks: string[] };
    return p.tasks.some((id) => p.lab.tasks.find((g) => g.id === id)?.prompt.ru.includes('?'));
  };

  it('gives every portion of the main line its minutes, and every question its expected answer', () => {
    for (const l of DEEP_LESSONS.filter((x) => PRESENTER[x.id] && taught(x))) {
      for (const s of l.sections) {
        if (s.detail) continue;
        expect(s.presenter?.minutes, `${l.id}/${s.id}: minutes`).toBeGreaterThan(0);
        if (asks(s)) expect(s.presenter?.answer, `${l.id}/${s.id}: answer`).toBeTruthy();
      }
    }
  });

  it('makes every taught lesson fit one sitting of at most 90 minutes and gives the module a note', () => {
    for (const l of DEEP_LESSONS.filter((x) => PRESENTER[x.id] && taught(x))) {
      const total = l.sections.reduce((k, s) => k + (s.detail ? 0 : s.presenter?.minutes ?? 0), 0);
      expect(total, l.id).toBeGreaterThan(0);
      expect(total, l.id).toBeLessThanOrEqual(90);
      expect(l.minutes, l.id).toBe(total);
    }
    for (const m of DEEP_MODULES) expect(m.presenter?.ru, m.title.ru).toBeTruthy();
  });

  it('marks the Docker demo of lesson 0 as the presenter’s', () => {
    const two = lesson('deep.intro').sections.find((s) => s.id === 'two-numbers')!;
    expect(two.presenter?.note?.ru).toContain('показывает ведущий на своей машине с Docker');
    expect(registry.explainers.has('deep.mechanisms')).toBe(true);
  });
});
