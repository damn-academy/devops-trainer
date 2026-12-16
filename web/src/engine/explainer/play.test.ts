// @vitest-environment jsdom
// "Play button not working" (learner report of 16.12.2026 on orient.inside):
// Play waited the reading time of the step already on screen, up to 22 s,
// before it moved, so the diagram looked frozen after the press.
import { afterEach, expect, it, vi } from 'vitest';
import { bi } from '../../core/i18n';
import type { ExplainerCtx, ProcessModel } from '../../core/types';
import { mountModel, PLAY_START_MS } from './render';

const card = { what: bi('Узел', 'Node'), who: bi('Курс', 'Course') };
const long = 'Очень длинная подпись шага, которую читают долго. '.repeat(12);
const model: ProcessModel = {
  id: 'play', block: 'orient', title: bi('Проигрывание', 'Play'),
  diagram: { width: 600, height: 300, nodes: [{ id: 'a', label: 'A', x: 20, y: 100, w: 100, h: 50, family: 'node', card }, { id: 'b', label: 'B', x: 480, y: 100, w: 100, h: 50, family: 'node', card }], edges: [] },
  params: [], breaks: [],
  run: () => [
    { id: 'one', label: '1', caption: bi(long, long), focus: ['a'] },
    { id: 'two', label: '2', caption: bi('Второй шаг', 'Step two'), focus: ['b'] },
    { id: 'three', label: '3', caption: bi('Третий шаг', 'Step three'), focus: ['a'] },
  ],
  explainDelta: () => bi('', ''),
};
const ctx: ExplainerCtx = { level: 'beginner', record() {}, onComplete() {}, openDoc() {} };

afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

it('moves to the next step right after Play, then waits the reading time of each step', () => {
  vi.useFakeTimers();
  const root = document.createElement('div');
  document.body.append(root);
  const m = mountModel(root, model, ctx);
  const step = () => root.querySelector<HTMLElement>('[data-feedback-step]')?.dataset.feedbackStep;
  root.querySelector<HTMLButtonElement>('.ex-play')!.click();
  vi.advanceTimersByTime(PLAY_START_MS + 50);
  expect(step()).toBe('two');
  vi.advanceTimersByTime(1000);
  expect(step()).toBe('two');
  vi.advanceTimersByTime(10_000);
  expect(step()).toBe('three');
  m.dispose();
});
