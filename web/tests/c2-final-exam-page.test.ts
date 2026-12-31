// @vitest-environment jsdom
// The exam page of course C2 after the persona round of 29.12.2026 (reviews/C2/round-2026-12-29, p35-rafael and
// p36-hanna):
// - p35 №20, p36 №21: the theory questions could be answered while the platform was prepared and the clock stood;
//   now the tasks wait with the clock;
// - p35 №22, p36 №24: «No documentation was opened» although `kubectl explain` was run; the exam's own rules call it
//   the allowed documentation, so each explain goes into the trail; the alert table of a question was glued into one
//   line on the result page; the result of a passed exam could not be opened in the other language;
// - p35 №12: an unsolved practical task showed only «0 of 8», without what was checked, what did not hold and how
//   the task is solved.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { registry } from '../src/core/registry';
import { setLang } from '../src/core/i18n';
import { readDraft, writeDraft } from '../src/core/draft';
import { pickTasks } from '../src/engine/quiz/exam';
import { explainPages } from '../src/engine/cozystack-kw/lab';
import type { Mounted, RealTask, WidgetCtx, WidgetReg } from '../src/core/types';

const EXAM = 'cozystack-platform-operator.exam';
/** The page's text with the non-breaking spaces of the typesetter as plain ones. */
const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\u00a0/g, ' ');

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= function () {};
  window.scrollTo = (() => {}) as typeof window.scrollTo;
});

const real = registry.widgets.get('cozystack.lab') as WidgetReg;
afterEach(() => {
  registry.widgets.set('cozystack.lab', real);
  document.body.innerHTML = '';
  localStorage.clear();
  setLang('ru');
});

/** Opens the exam page with a stand-in platform widget and returns its context once «Exam» is pressed. */
async function startExam(): Promise<{ page: { el: HTMLElement; dispose?: () => void }; ctx: () => WidgetCtx }> {
  let ctx: WidgetCtx | undefined;
  registry.widgets.set('cozystack.lab', { ...real, mount: (_el: HTMLElement, _p: unknown, c: WidgetCtx): Mounted => { ctx = c; return { dispose() {} }; } });
  const { examPage } = await import('../src/app/exam-page');
  const page = examPage(EXAM);
  document.body.append(page.el);
  page.el.querySelector<HTMLButtonElement>('.row .btn.primary')!.click();
  return { page, ctx: () => ctx! };
}

describe('the C2 exam: the tasks wait with the clock', () => {
  it('keeps the tasks and the submit button closed until the platform is ready', async () => {
    const { page, ctx } = await startExam();
    const list = page.el.querySelector('.ex2-tasks')!;
    const submit = [...page.el.querySelectorAll<HTMLButtonElement>('button.btn.primary')].at(-1)!;
    const note = page.el.querySelector<HTMLElement>('.ex2-wait')!;
    expect(list.hasAttribute('inert')).toBe(true);
    expect(submit.disabled).toBe(true);
    expect(note.hidden).toBe(false);
    expect(plain(note)).toMatch(/задания и вопросы закрыты: они откроются, когда платформа будет готова/);
    ctx().ready!();
    expect(list.hasAttribute('inert')).toBe(false);
    expect(submit.disabled).toBe(false);
    expect(note.hidden).toBe(true);
    page.dispose?.();
  });
});

describe('the C2 exam: kubectl explain is the documentation of the trail', () => {
  it('names the pages a command line opened', () => {
    expect(explainPages('kubectl explain vminstances.spec.resources', 0)).toEqual(['kubectl explain vminstances.spec.resources']);
    expect(explainPages('kubectl explain postgres.spec.postgresql --recursive | grep -i preload', 0)).toEqual(['kubectl explain postgres.spec.postgresql']);
    expect(explainPages('k -n x explain redis.spec.tls', 0)).toEqual(['kubectl explain redis.spec.tls']);
    expect(explainPages('kubectl explain postgres.spec.nosuch', 1)).toEqual([]);
    expect(explainPages('kubectl get postgres -o yaml', 0)).toEqual([]);
  });

  it('lists each explain on the result page, keeps the result for the other language, and reviews unsolved real tasks', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T09:00:00Z') });
    try {
      const { page, ctx } = await startExam();
      ctx().ready!();
      vi.setSystemTime(new Date('2026-12-31T09:05:00Z'));
      // What lab.ts records for `kubectl explain` (engine/cozystack-kw/lab.ts mountExam).
      ctx().record({ kind: 'doc.open', page: 'kubectl explain vminstances.spec.resources', source: 'kubectl-explain', via: 'terminal' });
      vi.setSystemTime(new Date('2026-12-31T09:20:00Z'));
      const submit = () => [...page.el.querySelectorAll<HTMLButtonElement>('button.btn.primary')].at(-1)!.click();
      submit();
      // The explain questions, then the result.
      submit();
      const text = plain(page.el);
      expect(text).toContain('kubectl explain vminstances.spec.resources');
      expect(text).not.toContain('Документацию во время экзамена вы не открывали');
      // An unsolved real task says what was checked and why it did not count; a ticket also shows its solution.
      const reviews = page.el.querySelectorAll('.ex2-real-review');
      expect(reviews.length).toBeGreaterThan(0);
      expect(text).toContain('Что проверялось');
      expect(text).toContain('Платформа не прислала фактов для этой проверки до конца попытки.');
      expect(text).toContain('Как решают эту задачу');
      // The result is kept for every exam, so the page in the other language shows it again instead of the intro.
      expect(readDraft(`exam/${EXAM}/last`)).toBeTruthy();
      page.dispose?.();
      document.body.innerHTML = '';
      setLang('en');
      const { examPage } = await import('../src/app/exam-page');
      const again = examPage(EXAM);
      document.body.append(again.el);
      expect(plain(again.el)).toContain('This is the result of your last attempt.');
      expect(plain(again.el)).toContain('kubectl explain vminstances.spec.resources');
      expect(plain(again.el)).toContain('How this task is solved');
      expect(again.el.querySelector('.ex2-again')!.textContent).toBe('To the exam description');
      again.dispose?.();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('the C2 exam result page', () => {
  it('keeps the alert table of a question as a code block, not one glued line', async () => {
    const exam = registry.exams.get(EXAM)!;
    let seed = '';
    for (let i = 0; i < 500 && !seed; i++) if (pickTasks(exam, `s${i}`).some((x) => x.kind === 'quiz' && /```/.test(x.item.prompt.ru))) seed = `s${i}`;
    expect(seed, 'a variant with a table in a question').not.toBe('');
    const tasks = pickTasks(exam, seed);
    writeDraft(`exam/${EXAM}/last`, { mode: 'exam', seed, started: '2026-12-31T09:00:00.000Z', finished: '2026-12-31T09:40:00.000Z', results: tasks.map((x) => [x.id, 0]), answers: [], explain: [] });
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(EXAM);
    document.body.append(page.el);
    const pre = [...page.el.querySelectorAll('.ex2-results pre')].map((p) => p.textContent ?? '');
    expect(pre.some((p) => /PodReplicasColocated|etcdMembersDown/.test(p) && p.includes('\n'))).toBe(true);
    expect(page.el.querySelector('.ex2-results')!.textContent).not.toMatch(/``/);
    page.dispose?.();
  });

  it('names the goal that did not hold and why, from the state kept with the attempt', async () => {
    const exam = registry.exams.get(EXAM)!;
    let seed = '';
    for (let i = 0; i < 500 && !seed; i++) if (pickTasks(exam, `a${i}`).some((x) => x.id === 'e-audit')) seed = `a${i}`;
    expect(seed).not.toBe('');
    const tasks = pickTasks(exam, seed);
    const audit = tasks.find((x) => x.id === 'e-audit')!;
    const goal = (audit as { real: RealTask }).real.goals![0];
    writeDraft(`exam/${EXAM}/last`, { mode: 'exam', seed, started: '2026-12-31T09:00:00.000Z', finished: '2026-12-31T09:40:00.000Z', results: tasks.map((x) => [x.id, 0]), answers: [], explain: [], goals: [['e-audit', [{ id: goal.id, held: false, say: { ru: 'Классы аудита или журнал подключений заданы, но модуль pgaudit не загружается при старте.', en: 'x' } }]]] });
    const { examPage } = await import('../src/app/exam-page');
    const page = examPage(EXAM);
    document.body.append(page.el);
    const li = [...page.el.querySelectorAll('.ex2-results > li')].find((x) => x.textContent?.includes('Аудиторам') || x.textContent?.includes('аудиторам'))!;
    expect(li, 'the audit ticket').toBeTruthy();
    expect(plain(li)).toContain('не выполнено');
    expect(plain(li)).toContain('модуль pgaudit не загружается при старте');
    expect(plain(li)).toContain('audit.enabled: true');
    page.dispose?.();
  });
});

describe('the real card reports the state of each goal', () => {
  it('gives the failing explanation of a goal that does not hold', async () => {
    const { mountRealCard } = await import('../src/app/real/panel');
    const task: RealTask = { prompt: { ru: 'x', en: 'x' }, goals: [
      { id: 'a', label: { ru: 'A', en: 'A' }, on: 'm', check: { when: (f) => (f as { ok?: boolean }).ok === true, fail: [{ if: () => true, say: { ru: 'нет A', en: 'no A' } }] } },
    ] };
    const notes: unknown[] = [];
    const card = mountRealCard(task, { feedback: false, onScore: () => {}, onGoals: (n) => notes.push(n) });
    card.update({ m: { ok: false } as never });
    expect(notes.at(-1)).toEqual([{ id: 'a', held: false, say: { ru: 'нет A', en: 'no A' } }]);
    card.update({ m: { ok: true } as never });
    expect(notes.at(-1)).toEqual([{ id: 'a', held: true }]);
  });
});
