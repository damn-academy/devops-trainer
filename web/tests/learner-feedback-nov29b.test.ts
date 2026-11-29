// Learner reports of 29.11.2026 (second batch): the S0 goal counts tasks the
// developer finished, the work-types quiz names the type the lesson teaches,
// and a progress file is refused with a reason the learner can act on.

import { describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { EXPORT_FORMAT, ImportError, MemoryBackend, Store } from '../src/core/store';
import { goalConditions } from '../src/engine/flowlab/goals';
import { S0, S1 } from '../src/engine/flowlab/scenarios';
import { createState } from '../src/engine/flowlab/sim';
import type { MatchItem } from '../src/core/types';
import '../src/blocks/methodology';

describe('methodology.board: the S0 goal', () => {
  it('counts tasks the developer finished, not tasks with customers', () => {
    const [g] = goalConditions(S0, createState(S0));
    expect(g.text.ru).toBe('К концу 8-го дня разработчик закончил не меньше 6 задач.');
    expect(S0.goal.ru).not.toMatch(/покупател/);
    const howto = registry.lessons.get('methodology.board')!.sections.find((s) => s.id === 'practice-howto')!;
    const body = (howto as { body: { ru: string; en: string } }).body;
    expect(body.ru).toContain('разработчик закончил не меньше шести задач');
    expect(body.ru).not.toMatch(/у покупателей не меньше/);
    expect(body.en).toContain('the developer has finished at least six tasks');
  });
  it('keeps "with the customers" where the board has more stages', () => {
    expect(goalConditions(S1, createState(S1))[0].text.ru).toMatch(/покупател|процентиль/);
  });
});

describe('methodology.work-types: the matching quiz', () => {
  it('offers the type the lesson calls planned changes', () => {
    const q = registry.quiz.get('method.q.work-sort') as MatchItem;
    const rights = q.pairs.map((p) => (typeof p.right === 'string' ? p.right : p.right.ru));
    expect(rights).toContain('плановое изменение');
    const lesson = registry.lessons.get('methodology.work-types')!;
    const text = JSON.stringify(lesson.sections);
    expect(text).toContain('**плановые изменения**');
  });
});

describe('progress import', () => {
  const store = async () => {
    const s = new Store();
    await s.init(new MemoryBackend());
    return s;
  };
  it('tells a newer file version apart from a foreign file', async () => {
    const s = await store();
    await expect(s.importJSON('not json')).rejects.toMatchObject({ code: 'json' });
    await expect(s.importJSON('null')).rejects.toMatchObject({ code: 'format' });
    await expect(s.importJSON('{"format":"other"}')).rejects.toMatchObject({ code: 'format' });
    await expect(s.importJSON('{"format":"devops-trainer/progress@2","events":[]}')).rejects.toBeInstanceOf(ImportError);
    await expect(s.importJSON('{"format":"devops-trainer/progress@2","events":[]}')).rejects.toMatchObject({ code: 'version' });
    expect(EXPORT_FORMAT).toBe('devops-trainer/progress@1');
  });
  it('moves progress from one device to another by merging', async () => {
    const pc = await store();
    pc.record({ kind: 'lesson.done', lesson: 'methodology.board', concepts: [] });
    const phone = await store();
    phone.record({ kind: 'lesson.done', lesson: 'methodology.flow', concepts: [] });
    await phone.importJSON(pc.exportJSON());
    expect(Object.keys(phone.state.lessons).sort()).toEqual(['methodology.board', 'methodology.flow']);
  });
});
