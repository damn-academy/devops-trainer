// @vitest-environment jsdom
// Learner reports of 13–14 December 2026: a report about a question carries the
// question and the learner's answer.

import { describe, expect, it, vi } from 'vitest';
import { collectContext } from '../src/engine/feedback/context';
import { rememberAnswer } from '../src/engine/quiz/recent';

describe('reports about questions', () => {
  it('carry the last answer given to the question on this page', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    location.hash = '#/review';
    document.body.innerHTML = '<main id="main"><div class="quiz-item" data-id="orient.q.fill-echo"><input></div></main>';
    rememberAnswer('orient.q.fill-echo', '$ echo hello > hello.txt');
    const el = document.querySelector('.quiz-item input')!;
    expect(collectContext(el)).toMatchObject({ quiz: 'orient.q.fill-echo', answer: '$ echo hello > hello.txt' });
    vi.unstubAllGlobals();
  });
});
