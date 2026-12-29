// Learner reports of 29.12.2026 that need only the registry: quiz answers and wording.
import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { FillCommandItem, MatchItem } from '../src/core/types';
import { gradeFill } from '../src/engine/quiz/grade';

describe('deep.q.m01-nsenter', () => {
  const item = () => registry.quiz.get('deep.q.m01-nsenter') as FillCommandItem;

  it('explains why nsenter without a command is not the answer', async () => {
    for (const a of ['nsenter -t 4242 -n', 'nsenter --target 4242 --net', 'nsenter -n -t 4242']) {
      const g = await gradeFill(item(), a);
      expect(g.correct, a).toBe(false);
      expect(JSON.stringify(g.feedback), a).toMatch(/Без команды в конце|Without a command at the end/);
    }
  });

  it('accepts the one-command answers', async () => {
    for (const a of ['nsenter -t 4242 -n ip addr', 'nsenter -t 4242 -n ip a', 'nsenter -t 4242 -n ip addr show', 'nsenter --target 4242 --net ip address']) expect((await gradeFill(item(), a)).correct, a).toBe(true);
  });
});

describe('linux.q.signals', () => {
  it('names the kernel as the one that ends the process on KILL', () => {
    const item = registry.quiz.get('linux.q.signals') as MatchItem;
    const kill = item.pairs.find((p) => p.id === 'kill')!;
    const right = kill.right as { ru: string; en: string };
    expect(right.ru).toMatch(/^ядро сразу завершает процесс/);
    expect(right.en).toMatch(/^the kernel ends the process/);
  });
});
