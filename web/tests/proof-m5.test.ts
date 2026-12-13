// @vitest-environment jsdom
// Module 5 of the proofreader profession (grammar and usage errors): the
// lessons and their texts, the hand-made errors the trainers plant, the
// variant norms the key accepts either way, and the module check with three
// variants per question and a proofreading page.

import { beforeAll, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { pickTasks } from '../src/engine/quiz/exam';
import { scoreMarks } from '../src/engine/refcompare/score';
import { inject, restore } from '../src/engine/textkit/inject';
import { ruleByCode, ruleMatches } from '../src/engine/textkit/rules';
import { textById } from '../src/engine/textkit/samples';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});

const block = () => registry.blocks.get('proofreader')!;
const mod = () => block().modules![4];
const pages = (id: string) =>
  (registry.lessons.get(id)!.sections.filter((s) => s.kind === 'widget' && (s as { widget: string }).widget === 'proof.page') as unknown as { props: { text?: string; texts?: string[]; rules: string[]; count: number; mix: Record<string, number> } }[]).map((s) => s.props);

describe('module 5', () => {
  it('has six lessons in the block, open in the module list, with a check', () => {
    expect(mod().lessons).toHaveLength(6);
    for (const id of mod().lessons) {
      expect(registry.lessons.get(id), id).toBeDefined();
      expect(block().lessons).toContain(id);
    }
    expect(mod().exam).toBe('proofreader.m5.check');
  });

  it('names every planted error by a known gram.* rule, and every text has only hand-made candidates', () => {
    for (const id of mod().lessons) {
      for (const p of pages(id)) {
        for (const textId of p.text ? [p.text] : p.texts!) {
          const text = textById(textId)!;
          expect(text, textId).toBeDefined();
          expect(text.candidates.length, textId).toBeGreaterThanOrEqual(p.count);
          for (const c of text.candidates) {
            expect(c.rule.startsWith('gram.'), `${textId} ${c.rule}`).toBe(true);
            expect(ruleByCode(c.rule), c.rule).toBeDefined();
          }
          for (const seed of [1, 2, 3, 4, 5, 6]) {
            const v = inject(text, { seed, count: p.count, mix: p.mix, rules: p.rules, spread: p.rules.length > 1 });
            const errors = v.key.filter((k) => k.kind === 'error');
            expect(errors.length, `${id} ${textId} ${seed}`).toBe(p.count);
            for (const k of errors) expect(ruleMatches(k.rule, p.rules), `${id} ${k.rule}`).toBe(true);
            expect(restore(v), `${textId} ${seed}`).toBe(text.text);
          }
        }
      }
    }
  });

  it('accepts both forms of a variant norm and the other minimal fixes of a planted error', () => {
    const text = textById('own-gram-predicate-1')!;
    const v = inject(text, { seed: 3, count: 6, mix: { gram: 1 }, rules: ['gram.predicate'] });
    const at = v.text.indexOf('знает');
    const r = scoreMarks(v.text, v.key, [{ id: 'm1', kind: 'replace', start: at, end: at + 5, text: 'знают' }]);
    expect(r.extra).toHaveLength(0);
    const adverbial = textById('own-gram-participle-1')!.candidates.find((c) => c.rule === 'gram.adverbial' && c.wrong[0].startsWith('Придя'))!;
    expect(adverbial.accept).toContain('Придя на место сбора, отметьтесь у инструктора');
  });

  it('draws one of at least three variants per question and ends with a proofreading page', () => {
    const exam = registry.exams.get('proofreader.m5.check')!;
    const quiz = exam.tasks.filter((t) => t.kind === 'quiz');
    const pools = new Map<string, number>();
    for (const t of quiz) pools.set(t.pool!, (pools.get(t.pool!) ?? 0) + 1);
    expect(pools.size).toBe(10);
    for (const n of pools.values()) expect(n).toBeGreaterThanOrEqual(3);
    const page = exam.tasks.find((t) => t.kind === 'widget')!;
    expect(page.kind === 'widget' && page.widget).toBe('proof.page');
    expect(textById((page as unknown as { props: { text: string } }).props.text)).toBeDefined();
    expect(pickTasks(exam, 'a')).toHaveLength(11);
    const seeds = ['a', 'b', 'c', 'd'].map((x) => pickTasks(exam, x).map((t) => t.id).join());
    expect(new Set(seeds).size).toBeGreaterThan(1);
  });
});
