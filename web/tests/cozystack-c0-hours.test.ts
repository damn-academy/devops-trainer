// @vitest-environment jsdom
// Lesson 1 of «Основы Cozystack» names the same length of the course as the
// course page computes from its lessons and exams (persona round 24.12.2026:
// «примерно десять часов» in the lesson, «около 12 часов» on the page).
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

const RU = ['', '', '', '', '', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать'];
const EN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];

describe('C0 course length', () => {
  it('lesson 1 and the course page agree', async () => {
    const { courseTotal } = await import('../src/app/course-page');
    const { COZYSTACK_MODULES, C0_LESSONS } = await import('../src/blocks/cozystack');
    const total = courseTotal(COZYSTACK_MODULES)!;
    const hours = Math.round((total.lessons + total.exams) / 60);
    const lesson = C0_LESSONS.find((l) => l.id === 'cozystack-fundamentals.cloud-services')!;
    const text = JSON.stringify(lesson.sections);
    expect(text).toContain(`примерно на ${RU[hours]} часов`);
    expect(text).toContain(`about ${EN[hours]} hours`);
  });
});
