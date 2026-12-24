// @vitest-environment jsdom
// Every multiple-answer question of the Cozystack courses tells the learner to
// mark all correct answers exactly once, in Russian and in English: the
// engine's task guide says it, and the prompt does not repeat it (re-check
// round 24.12.2026, language Н-12: the English prompts said «Select all that
// apply.» next to the guide).
import { beforeAll, expect, it } from 'vitest';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { mountQuiz } from '../src/engine/quiz/render';
import type { QuizItem } from '../src/core/types';

beforeAll(async () => { await store.init(new MemoryBackend()); });

const INSTRUCTION = /select all|mark all|отметьте все|выберите все/gi;

it('shows the select-all instruction once for every Cozystack multi item in both languages', async () => {
  const { C1_QUIZ } = await import('../src/blocks/cozystack/c1');
  const { registry } = await import('../src/core/registry');
  await import('../src/blocks/cozystack');
  const items = [...registry.quiz.values()].filter((q): q is QuizItem => q.kind === 'multi' && q.id.startsWith('cozy.q.'));
  expect(items.length).toBeGreaterThan(20);
  expect(C1_QUIZ.some((q) => q.kind === 'multi')).toBe(true);
  for (const lang of ['ru', 'en'] as const) {
    setLang(lang);
    for (const item of items) {
      const root = document.createElement('div');
      const m = mountQuiz(root, item, { context: 'lesson' });
      const text = (root.querySelector('.q-prompt')?.textContent ?? '') + ' ' + (root.querySelector('.task-guide')?.textContent ?? '');
      expect(text.match(INSTRUCTION)?.length ?? 0, `${lang}: ${item.id}`).toBe(1);
      m.dispose();
    }
  }
});
