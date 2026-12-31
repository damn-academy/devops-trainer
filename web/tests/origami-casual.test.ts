// @vitest-environment jsdom
// The origami course is taken for fun (owner's decision 31.12.2026): no exams,
// no level check and no progress on the course page or in lessons. Other
// courses keep their progress, which the last case checks on one of them.
import { beforeAll, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { coursePage } from '../src/app/course-page';
import { lessonPage } from '../src/app/lesson';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});

describe('origami is a casual course', () => {
  it('has no exams and no level check on its route', () => {
    const b = registry.blocks.get('origami')!;
    expect(b.casual).toBe(true);
    expect(b.placement).toEqual([]);
    expect(b.exam).toBeUndefined();
    expect((b.modules ?? []).filter((m) => m.exam)).toEqual([]);
  });

  it('shows no exam cards, done marks or certificate on the course page, even after a lesson was finished', () => {
    const first = registry.blocks.get('origami')!.lessons[0];
    store.record({ kind: 'lesson.done', lesson: first, concepts: [] });
    const page = coursePage('origami');
    expect(page.el.querySelector('.course-exam')).toBeNull();
    expect(page.el.querySelector('.course-card.done')).toBeNull();
    expect(page.el.querySelector('.course-card-done')).toBeNull();
    expect(page.el.textContent).not.toMatch(/сертификат|экзамен/i);
    page.dispose?.();
  });

  it('shows no progress in a lesson', () => {
    const view = lessonPage('origami.first-fold');
    expect(view.el.querySelector<HTMLElement>('.lesson-progress')!.hidden).toBe(true);
    expect([...view.el.querySelectorAll<HTMLElement>('.task-completion')].every((e) => e.hidden)).toBe(true);
    expect([...view.el.querySelectorAll<HTMLElement>('.lesson-left, .lesson-done')].every((e) => e.hidden)).toBe(true);
    view.dispose?.();
  });

  it('leaves other courses with their progress', () => {
    const other = [...registry.blocks.values()].find((b) => !b.casual && b.lessons.length)!;
    expect(other.casual).toBeFalsy();
    const view = lessonPage(other.lessons[0]);
    expect(view.el.querySelector<HTMLElement>('.lesson-progress')!.hidden).toBe(false);
    view.dispose?.();
  });
});
