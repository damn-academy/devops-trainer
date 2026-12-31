// @vitest-environment jsdom
// Every exam with a lab in the tab (Exam.inTab) mounts its widget with the props the exam wrote and
// the drawn task ids in the context. On 24.12.2026 the page put the ids into the widget's own `tasks`
// prop, which a lab reads as goals with checks, and «Start the lab» failed in every such exam with
// «Cannot read properties of undefined (reading 'when')» (learner reports of 29.12.2026).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { registry } from '../src/core/registry';
import type { Mounted, WidgetCtx, WidgetReg } from '../src/core/types';
import { goalPredicates } from '../src/blocks/linux/reallab/spec';

const tabExams = () => [...registry.exams.values()].filter((e) => e.inTab);

describe('in-tab exam labs', () => {
  const saved = new Map<string, WidgetReg>();
  afterEach(() => {
    for (const [id, w] of saved) registry.widgets.set(id, w);
    saved.clear();
    document.body.innerHTML = '';
    localStorage.clear();
  });

  it('covers the exams the learners reported and one of each widget kind', () => {
    const ids = tabExams().map((e) => e.id);
    for (const id of ['deep.exam.m01', 'iac.exam.cloud', 'cicd.exam.tab']) expect(ids).toContain(id);
    const kinds = new Set(tabExams().map((e) => e.inTab!.widget));
    for (const k of ['linux.lab', 'iac.cloudlab', 'v86.editor', 'cozystack.lab', 'net.reallab']) expect(kinds).toContain(k);
  });

  for (const exam of tabExams()) {
    it(`${exam.id}: starts an attempt with the lab props intact and goals that carry checks`, async () => {
      const id = exam.inTab!.widget;
      const real = registry.widgets.get(id);
      expect(real, id).toBeTruthy();
      saved.set(id, real!);
      const calls: { props: unknown; ctx: WidgetCtx }[] = [];
      registry.widgets.set(id, { ...real!, mount: (_el: HTMLElement, props: unknown, ctx: WidgetCtx): Mounted => { calls.push({ props, ctx }); return { dispose() {} }; } });
      const { examPage } = await import('../src/app/exam-page');
      const page = examPage(exam.id);
      document.body.append(page.el);
      const startBtn = page.el.querySelector<HTMLButtonElement>('.row .btn.primary');
      expect(startBtn, 'the "Exam" button').toBeTruthy();
      startBtn!.click();
      expect(calls).toHaveLength(1);
      const { props, ctx } = calls[0];
      expect(props).toEqual(exam.inTab!.props ?? {});
      expect(ctx.exam).toBe(true);
      expect(ctx.examTasks?.length).toBeGreaterThan(0);
      for (const t of ctx.examTasks!) expect(exam.tasks.some((x) => x.id === t), t).toBe(true);
      // What the labs do on «Start»: collect the string predicates of their goals.
      const goals = (props as { tasks?: unknown[] }).tasks;
      if (goals) for (const g of goals) {
        expect(typeof g, exam.id).toBe('object');
        expect(() => goalPredicates(g as Parameters<typeof goalPredicates>[0])).not.toThrow();
      }
      page.dispose?.();
    });
  }

  // СЕР-2/4 of the C2 review of 29.12.2026: the in-tab Cozystack platform boots and prepares the drawn tasks for
  // minutes, and the exam clock ran meanwhile. The page is shared, so every Cozystack exam is checked.
  for (const exam of tabExams().filter((e) => e.inTab!.widget === 'cozystack.lab')) {
    it(`${exam.id}: starts the clock only when the platform reports ready, also after a reload`, async () => {
      vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z'), toFake: ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
      try {
        const id = exam.inTab!.widget;
        const real = registry.widgets.get(id)!;
        expect(real.reportsReady, id).toBe(true);
        saved.set(id, real);
        let ctx: WidgetCtx | undefined;
        registry.widgets.set(id, { ...real, mount: (_el: HTMLElement, _props: unknown, c: WidgetCtx): Mounted => { ctx = c; return { dispose() {} }; } });
        const { examPage } = await import('../src/app/exam-page');
        const open = () => { const page = examPage(exam.id); document.body.append(page.el); page.el.querySelector<HTMLButtonElement>('.row .btn.primary')!.click(); return page; };
        const timer = () => document.querySelector('.exam-timer')!.textContent ?? '';
        let page = open();
        vi.advanceTimersByTime(12 * 60_000);
        expect(timer()).not.toMatch(/^\d+ \//);
        ctx!.ready!();
        expect(timer()).toMatch(/^0 \//);
        vi.advanceTimersByTime(5 * 60_000);
        expect(timer()).toMatch(/^5 \//);
        // A reload boots the platform again: that wait is not counted either.
        page.dispose?.();
        document.body.innerHTML = '';
        page = open();
        vi.advanceTimersByTime(7 * 60_000);
        expect(timer()).not.toMatch(/^\d+ \//);
        ctx!.ready!();
        expect(timer()).toMatch(/^5 \//);
        page.dispose?.();
      } finally {
        vi.useRealTimers();
      }
    });
  }

  it('starts the clock at once for a widget that does not report readiness', async () => {
    const exam = tabExams().find((e) => !registry.widgets.get(e.inTab!.widget)?.reportsReady)!;
    expect(exam).toBeTruthy();
    const { examPage } = await import('../src/app/exam-page');
    const id = exam.inTab!.widget;
    const real = registry.widgets.get(id)!;
    saved.set(id, real);
    registry.widgets.set(id, { ...real, mount: (): Mounted => ({ dispose() {} }) });
    const page = examPage(exam.id);
    document.body.append(page.el);
    page.el.querySelector<HTMLButtonElement>('.row .btn.primary')!.click();
    expect(document.querySelector('.exam-timer')!.textContent).toMatch(/^\d+/);
    page.dispose?.();
  });
});
