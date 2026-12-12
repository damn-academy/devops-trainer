// @vitest-environment jsdom
// A quiz answered in a lesson shows the chosen answer and its result again
// after a reload (review round of 11.12.2026: the answer counted, but no
// option was selected). "Try again" mounts the item empty; review and exams
// never prefill.

import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { mountQuiz } from '../src/engine/quiz/render';
import type { QuizItem } from '../src/core/types';
import { t, UI } from '../src/core/i18n';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

const mcq = (id: string): QuizItem => ({
  id,
  kind: 'mcq',
  prompt: { ru: 'Что выбрать?', en: 'Which one?' },
  options: [
    { id: 'a', text: { ru: 'Первый', en: 'First' }, correct: true },
    { id: 'b', text: { ru: 'Второй', en: 'Second' }, why: { ru: 'Нет.', en: 'No.' } },
  ],
} as QuizItem);

const flush = () => new Promise((r) => setTimeout(r, 0));

function answer(root: HTMLElement, value: string) {
  const input = root.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
  input.checked = true;
  input.dispatchEvent(new Event('change'));
  root.querySelector<HTMLButtonElement>('.q-actions button')!.click();
}

describe('quiz answers after a reload', () => {
  it('a lesson shows the chosen option and the result again', async () => {
    const item = mcq('restore.lesson');
    const first = document.createElement('div');
    mountQuiz(first, item, { context: 'lesson' });
    answer(first, 'b');
    await flush();
    expect(store.state.quiz[item.id].last).toBe('b');

    const again = document.createElement('div');
    mountQuiz(again, item, { context: 'lesson' });
    await flush();
    const checked = again.querySelector<HTMLInputElement>('input:checked');
    expect(checked?.value).toBe('b');
    expect(checked?.disabled).toBe(true);
    expect(again.querySelector('.q-result')?.classList.contains('err')).toBe(true);
    expect(again.querySelector<HTMLButtonElement>('.q-actions button')!.disabled).toBe(true);
    // A second mount records nothing new.
    expect(store.state.quiz[item.id].attempts).toBe(1);

    // "Try again" starts empty, and a new answer replaces the saved one.
    [...again.querySelectorAll<HTMLButtonElement>('.q-feedback button')].find((b) => b.textContent?.includes(t(UI.retry)))!.click();
    expect(again.querySelector('input:checked')).toBeNull();
    answer(again, 'a');
    await flush();
    expect(store.state.quiz[item.id].last).toBe('a');
  });

  it('review never prefills an answer', async () => {
    const item = mcq('restore.review');
    const first = document.createElement('div');
    mountQuiz(first, item, { context: 'lesson' });
    answer(first, 'a');
    await flush();
    const review = document.createElement('div');
    mountQuiz(review, item, { context: 'review' });
    await flush();
    expect(review.querySelector('input:checked')).toBeNull();
    expect(review.querySelector('.q-result')).toBeNull();
  });
});
