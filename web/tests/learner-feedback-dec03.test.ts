import { describe, expect, it } from 'vitest';
import { gradeMulti } from '../src/engine/quiz/grade';
import { bi } from '../src/core/i18n';
import type { MultiItem } from '../src/core/types';

const item: MultiItem = {
  id: 't.multi',
  kind: 'multi',
  concepts: [],
  prompt: bi('?', '?'),
  options: [
    { id: 'a', text: bi('Справка', 'Help'), correct: true, why: bi('a-why', 'a-why') },
    { id: 'b', text: bi('Коллега', 'Colleague'), correct: true, why: bi('b-why', 'b-why') },
    { id: 'c', text: bi('Наугад', 'Random'), why: bi('c-why', 'c-why') },
  ],
};

describe('multi-select feedback names the missed options', () => {
  it('puts the missed option first when part of the answer is right', () => {
    const g = gradeMulti(item, ['a']);
    expect(g.correct).toBe(false);
    expect(g.feedback[0].ru).toContain('«Коллега»');
    expect(g.feedback[0].en).toContain('“Colleague”');
  });
  it('says nothing extra for a fully right answer', () => {
    const g = gradeMulti(item, ['a', 'b']);
    expect(g.correct).toBe(true);
    expect(g.feedback.some((b) => b.ru.includes('не отметили'))).toBe(false);
  });
  it('explains the right options after a fully right answer (persona reports: no text after «Correct»)', () => {
    const g = gradeMulti(item, ['a', 'b']);
    const whys = item.options.filter((o) => o.correct && o.why).map((o) => o.why!.en);
    expect(whys.length).toBeGreaterThan(0);
    for (const w of whys) expect(g.feedback.map((f) => f.en)).toContain(w);
  });
  it('does not add the note when nothing right was picked', () => {
    const g = gradeMulti(item, ['c']);
    expect(g.feedback.some((b) => b.ru.includes('не отметили'))).toBe(false);
  });
});
