// @vitest-environment jsdom
// Progress belongs to the lesson, not to the level (01 §4.1): switching the
// level never changes what is done, and a passed level check credits the
// block's lessons except those on its holes.
import { beforeEach, expect, it } from 'vitest';
import { registry } from '../core/registry';
import { MemoryBackend, store } from '../core/store';
import { setLang } from '../core/i18n';
import { LEVELS, type Level } from '../core/types';
import { blockPage } from './block';
import { professionPage } from './home';
import { lessonPage } from './lesson';
import { lessonComplete, lessonStatus, placementDisposition, remainingShare } from './status';

const B = 'orient';
const lessons = () => registry.blocks.get(B)!.lessons.map(id => registry.lessons.get(id)!);
const setLevel = (level: Level) => store.record({ kind: 'level.set', block: B, level, via: 'choice' });
const placementAt = (claimed: Level) => [...new Set(registry.blocks.get(B)!.placement.filter(p => p.level === claimed).flatMap(p => p.concepts))];
const pass = (claimed: Level, gaps: string[] = []) => {
  store.record({ kind: 'placement.result', block: B, claimed, passed: true, score: 1, failed: [], concepts: placementAt(claimed), gaps });
  store.record({ kind: 'level.set', block: B, level: claimed, via: 'placement' });
};
const counters = () => {
  const page = blockPage(B).el;
  const route = professionPage('devops').el.querySelector(`[data-block="${B}"]`)!;
  return {
    marks: [...page.querySelectorAll('.lesson-list li')].map(li => li.className),
    route: route.querySelector('.route-meta')!.textContent,
    complete: route.classList.contains('complete'),
    share: remainingShare(B),
  };
};

beforeEach(async () => { await store.init(new MemoryBackend()); await store.reset(); setLang('ru'); });

it('keeps a lesson finished at one level finished at every level', () => {
  setLevel('intermediate');
  const first = lessons()[0];
  store.record({ kind: 'lesson.done', lesson: first.id, concepts: first.introduces });
  const seen = LEVELS.map(level => { setLevel(level); return { status: lessonStatus(first), ...counters() }; });
  expect(seen[0].status).toBe('done');
  expect(seen[0].route).toContain('1 / 10');
  for (const s of seen) expect(s).toEqual(seen[0]);
});

it('credits the block after a passed intermediate check and counts it at every level', () => {
  pass('intermediate');
  const seen = LEVELS.map(level => { setLevel(level); return { statuses: lessons().map(lessonStatus), ...counters() }; });
  expect(seen[0].statuses.every(s => s === 'credited')).toBe(true);
  expect(lessons().every(lessonComplete)).toBe(true);
  expect(seen[0].route).toContain('10 / 10');
  expect(seen[0].complete).toBe(true);
  expect(seen[0].share).toBe(0);
  expect(seen[0].marks.every(c => c === 'st-credited')).toBe(true);
  for (const s of seen) expect(s).toEqual(seen[0]);
  expect(blockPage(B).el.textContent).toContain('Зачтено проверкой уровня');
});

it('keeps lessons on holes open and recommended', () => {
  const hole = lessons()[1];
  pass('intermediate', [hole.introduces[0]]);
  expect(lessonStatus(hole)).toBe('new');
  expect(placementDisposition(hole)).toBe('recommended');
  expect(lessons().filter(lessonComplete)).toHaveLength(lessons().length - 1);
  expect(counters().route).toContain('9 / 10');
  expect(blockPage(B).el.textContent).toContain('Рекомендуем пройти');
});

it('credits nothing after a failed check and keeps an earlier pass after a failed higher one', () => {
  store.record({ kind: 'placement.result', block: B, claimed: 'intermediate', passed: false, score: 0.3, failed: [], concepts: placementAt('intermediate'), gaps: [lessons()[0].introduces[0]] });
  expect(lessons().some(lessonComplete)).toBe(false);
  expect(placementDisposition(lessons()[0])).toBe('recommended');
  expect(placementDisposition(lessons()[2])).toBeUndefined();
  pass('intermediate');
  store.record({ kind: 'placement.result', block: B, claimed: 'experienced', passed: false, score: 0.3, failed: [], concepts: placementAt('experienced'), gaps: [] });
  setLevel('experienced');
  expect(lessons().every(l => lessonStatus(l) === 'credited')).toBe(true);
});

it('lets a credited lesson still be finished by hand', () => {
  pass('intermediate');
  const first = lessons()[0];
  store.record({ kind: 'lesson.done', lesson: first.id, concepts: first.introduces });
  expect(lessonStatus(first)).toBe('done');
  expect(lessonStatus(lessons()[1])).toBe('credited');
});

it('shows a credited lesson as complete on its own page', () => {
  pass('intermediate');
  const page = lessonPage(lessons()[0].id);
  expect(page.el.querySelector<HTMLElement>('.lesson-done')!.hidden).toBe(false);
  expect(page.el.querySelector('.lesson-done')!.textContent).toContain('зачтён проверкой уровня');
  expect((page.el.querySelector('.lesson-progress span') as HTMLElement).style.width).toBe('100%');
  page.dispose?.();
});
