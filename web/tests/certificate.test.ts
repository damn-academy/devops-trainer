// @vitest-environment jsdom
// The certificate section decides that a product is finished from the progress
// in this browser: every lesson of its blocks done and every exam of them
// passed in exam mode (app/certificate.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { completion } from '../src/app/certificate';
import { loadRegistry, registry } from '../src/core/registry';
import { store } from '../src/core/store';

beforeAll(async () => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await loadRegistry();
});

const finishLessons = (block: string) => {
  for (const lesson of registry.blocks.get(block)!.lessons) store.record({ kind: 'lesson.done', lesson, concepts: [] });
};

describe('certificate of completion', () => {
  it('opens a course without exams once every lesson is done', () => {
    const before = completion(['scithink']);
    expect(before.exams.total).toBe(0);
    expect(before.completed).toBeUndefined();
    finishLessons('scithink');
    const after = completion(['scithink']);
    expect(after.lessons.done).toBe(after.lessons.total);
    expect(after.completed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('waits for every exam of a block, and a training run does not count', () => {
    const exams = [...registry.exams.values()].filter((x) => x.block === 'networks').map((x) => x.id);
    expect(exams.length).toBeGreaterThan(0);
    finishLessons('networks');
    expect(completion(['networks']).completed).toBeUndefined();
    for (const exam of exams) store.record({ kind: 'exam.result', exam, mode: 'training', score: 1, passed: true });
    expect(completion(['networks']).completed).toBeUndefined();
    for (const exam of exams) store.record({ kind: 'exam.result', exam, mode: 'exam', score: 0.9, passed: true });
    const c = completion(['networks']);
    expect(c.exams).toEqual({ done: exams.length, total: exams.length });
    expect(c.completed).toBeDefined();
  });
});
