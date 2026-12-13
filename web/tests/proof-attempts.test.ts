// @vitest-environment jsdom
// The engine leftovers of the proofreader review of 11–13.12.2026: saved
// attempts that survive a reload, disputes that recalculate the score once the
// key accepts the learner's variant, the proofreading page as a task of a
// module check, and module checks with at least three variants per question.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { isQuizCheck } from '../src/app/status';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import type { NewEvent, WidgetCtx } from '../src/core/types';
import { attemptKey, loadAttempt, rescore, restoredMarks, saveAttempt, settle, textHash } from '../src/engine/proof/attempts';
import { learnerId } from '../src/engine/proof/common';
import { mountProofPage } from '../src/engine/proof/page';
import { addDispute, listDisputes } from '../src/engine/refcompare/disputes';
import { scoreMarks } from '../src/engine/refcompare/score';
import { exerciseSeed, inject, restore } from '../src/engine/textkit/inject';
import { textById } from '../src/engine/textkit/samples';
import type { AnnotatedText } from '../src/engine/textkit/types';
import type { Mark } from '../src/engine/textmark/model';

const click = (el: Element | null | undefined) => (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
});

/** A one-sentence text with one grammar candidate; `accept` grows the key as an accepted dispute would. */
const text = (accept?: string[], fragileAccept?: string[]): AnnotatedText => {
  const t = 'Мы вернёмся по окончании сезона.';
  const s = t.indexOf('окончании');
  const v = t.indexOf('вернёмся');
  return {
    format: 'textkit/1', id: 'test-dispute', title: 'Тест', lang: 'ru',
    source: { author: 'test', work: 'test', license: 'own' },
    text: t, words: [], punct: [], inserts: [],
    candidates: [{ s, e: s + 'окончании'.length, rule: 'gram.preposition', wrong: ['окончанию'], ...(accept ? { accept } : {}) }],
    fragile: fragileAccept ? [{ s: v, e: v + 'вернёмся'.length, why: 'test', accept: fragileAccept }] : [],
  };
};

describe('disputes recalculate the score when the key accepts the learner’s variant', () => {
  it('turns a fix that differed from the key into a found error and marks the dispute accepted', () => {
    const before = inject(text(), { seed: 7, count: 1, mix: { gram: 1 } });
    const at = before.text.indexOf('окончанию');
    const marks: Mark[] = [{ id: 'm1', kind: 'replace', start: at, end: at + 'окончанию'.length, text: 'завершении' }];
    const first = scoreMarks(before.text, before.key, marks);
    expect(first.items[0].status).toBe('wrong');
    const d = addDispute({ exercise: 'proof.page:test-dispute', textId: 'test-dispute', seed: 7, place: `item:${first.items[0].item.id}`, shown: before.text, learner: 'завершении', comment: 'Так тоже верно' });
    // The authors accept the variant: the key grows, the same seed gives the same shown text.
    const after = inject(text(['завершении']), { seed: 7, count: 1, mix: { gram: 1 } });
    expect(textHash(after.text)).toBe(textHash(before.text));
    const second = scoreMarks(after.text, after.key, marks);
    expect(second.items[0].status).toBe('found');
    const failing = new Set(second.items.filter((r) => r.status !== 'found').map((r) => `item:${r.item.id}`));
    const re = rescore(first.score, second.score, 'proof.page:test-dispute', 7, failing)!;
    expect(re.accepted.map((x) => x.id)).toEqual([d.id]);
    expect(re.after).toBeGreaterThan(re.before);
    settle(re);
    expect(listDisputes()[0]).toMatchObject({ status: 'accepted', accepted: { before: re.before, after: re.after } });
    // An accepted dispute is not accepted twice.
    expect(rescore(second.score, second.score, 'proof.page:test-dispute', 7, failing)).toBeNull();
  });

  it('turns a disputed over-correction into a neutral change once the text accepts it', () => {
    const v = inject(text(), { seed: 3, count: 1, mix: { gram: 1 } });
    const at = v.text.indexOf('вернёмся');
    const fix = v.text.indexOf('окончанию');
    const marks: Mark[] = [
      { id: 'm1', kind: 'replace', start: fix, end: fix + 'окончанию'.length, text: 'окончании' },
      { id: 'm2', kind: 'replace', start: at, end: at + 'вернёмся'.length, text: 'придём' },
    ];
    const first = scoreMarks(v.text, v.key, marks);
    expect(first.extra).toHaveLength(1);
    addDispute({ exercise: 'proof.page:test-dispute', textId: 'test-dispute', seed: 3, place: `extra:${first.extra[0].window[0]}`, shown: v.text, learner: 'придём', comment: 'Синоним' });
    const grown = inject(text(undefined, ['придём']), { seed: 3, count: 1, mix: { gram: 1 } });
    expect(grown.text).toBe(v.text);
    const second = scoreMarks(grown.text, grown.key, marks);
    expect(second.extra).toHaveLength(0);
    const failing = new Set(second.extra.map((x) => `extra:${x.window[0]}`));
    expect(rescore(first.score, second.score, 'proof.page:test-dispute', 3, failing)!.accepted).toHaveLength(1);
  });
});

describe('saved attempts', () => {
  it('are kept per lesson section and never in a module check', () => {
    expect(attemptKey({ lessonId: 'l', sectionId: 's' }, 'proof.page')).toContain('proof.page:l:s');
    expect(attemptKey({ lessonId: 'l', sectionId: 's', exam: true }, 'proof.page')).toBeNull();
    expect(attemptKey({ lessonId: 'l', sectionId: 's', seed: 'x' }, 'proof.page')).toBeNull();
    const key = attemptKey({ lessonId: 'l', sectionId: 's' }, 'proof.page');
    saveAttempt(key, { textId: 'a', attempt: 1, hash: textHash('abc'), marks: [1], checked: false });
    const saved = loadAttempt<number[]>(key);
    expect(restoredMarks(saved, 'a', 1, 'abc')).toEqual([1]);
    // Marks never land on another text or another variant.
    expect(restoredMarks(saved, 'a', 1, 'abd')).toBeUndefined();
    expect(restoredMarks(saved, 'b', 1, 'abc')).toBeUndefined();
  });

  it('restore the marks of a proofreading page after a reload and re-score a checked attempt', () => {
    const textId = 'own-norm-grammar-1';
    const props = { text: textId, count: 7, mix: { gram: 1 }, rules: ['gram.form', 'gram.numeral', 'gram.govern-verb', 'gram.preposition'] };
    const lessonId = 'proofreader.norm-grammar';
    const ann = textById(textId)!;
    const v = inject(ann, { seed: exerciseSeed(learnerId(), `proof.page:${lessonId}:${textId}`, 0), count: 7, mix: { gram: 1 }, rules: props.rules, spread: true });
    // Every error fixed as the key wants: the clean text, as marks over the shown one.
    const marks: Mark[] = v.key.filter((k) => k.kind === 'error').map((k, i) => ({ id: `m${i + 1}`, kind: 'replace', start: k.span[0], end: k.span[1], text: k.accept[0] }));
    expect(restore(v)).toBe(ann.text);
    // The learner saw 40 at the last check; the key has grown since and the same marks are now all right.
    saveAttempt(attemptKey({ lessonId, sectionId: 'trainer' }, 'proof.page'), { textId, attempt: 0, hash: textHash(v.text), marks, checked: true, score: 40 });
    const events: NewEvent[] = [];
    let done = 0;
    const ctx: WidgetCtx = { level: 'beginner', lessonId, sectionId: 'trainer', complete: () => { done++; }, record: (e) => events.push(e), openDoc: () => {} };
    const root = document.createElement('div');
    document.body.append(root);
    mountProofPage(root, props, ctx);
    expect(root.querySelector('.pf-notice')!.textContent).toContain('40 → 100');
    expect(events.filter((e) => e.kind === 'x.proof.check')).toHaveLength(1);
    expect(done).toBe(1);
    expect(loadAttempt(attemptKey(ctx, 'proof.page'))).toMatchObject({ checked: true, score: 100 });
  });
});

describe('the proofreading page as a task of a module check', () => {
  it('reports its score and shows no review in exam mode', () => {
    const scores: number[] = [];
    const root = document.createElement('div');
    document.body.append(root);
    mountProofPage(root, { text: 'own-norm-grammar-1', count: 5, mix: { gram: 1 }, rules: ['gram.'] }, { level: 'experienced', exam: true, seed: 'abc:page', complete: () => {}, record: () => {}, openDoc: () => {}, reportScore: (s) => scores.push(s) });
    const buttons = [...root.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttons).not.toContain('Другой вариант');
    click([...root.querySelectorAll('button')].find((b) => b.textContent === 'Проверить'));
    expect(scores).toHaveLength(1);
    expect(scores[0]).toBeGreaterThanOrEqual(0);
    expect(scores[0]).toBeLessThan(1);
    expect(root.querySelector('.pf-result')!.textContent).toContain('Результат этого задания появится');
    expect(root.querySelector('.pf-items')).toBeNull();
    // Nothing of a check attempt is saved as a lesson attempt.
    expect(Object.keys(localStorage).some((k) => k.startsWith('dt.proof.attempt'))).toBe(false);
  });

  it('gives another variant for another attempt seed', () => {
    const shown = (seed: string) => {
      const root = document.createElement('div');
      mountProofPage(root, { text: 'own-norm-grammar-1', count: 5, mix: { gram: 1 }, rules: ['gram.'] }, { level: 'experienced', exam: true, seed, complete: () => {}, record: () => {}, openDoc: () => {} });
      return root.querySelector('.pf-text')!.textContent;
    };
    expect(new Set(['a', 'b', 'c', 'd'].map(shown)).size).toBeGreaterThan(1);
  });
});

describe('module checks of the proofreader profession', () => {
  const exams = () => [...registry.exams.values()].filter((e) => e.block === 'proofreader');

  it('give every question at least three variants on the same point', () => {
    expect(exams().length).toBeGreaterThanOrEqual(2);
    for (const exam of exams()) {
      const pools = new Map<string, number>();
      for (const t of exam.tasks) {
        if (t.kind !== 'quiz') continue;
        expect(t.pool, `${exam.id}.${t.id} has no pool`).toBeDefined();
        pools.set(t.pool!, (pools.get(t.pool!) ?? 0) + 1);
      }
      for (const [pool, n] of pools) expect(n, `${exam.id} ${pool}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('stay checks without machines, so a passed check credits the lessons', () => {
    for (const exam of exams()) expect(isQuizCheck(exam), exam.id).toBe(true);
  });

  it('plant the asked errors in the text of every proofreading task', () => {
    for (const exam of exams()) {
      for (const t of exam.tasks) {
        if (t.kind !== 'widget' || t.widget !== 'proof.page') continue;
        expect(registry.widgets.has(t.widget)).toBe(true);
        const p = t.props as { text: string; count: number; mix: Record<string, number>; rules?: string[] };
        const ann = textById(p.text);
        expect(ann, p.text).toBeDefined();
        for (const seed of [1, 2, 3, 4, 5, 6]) {
          const v = inject(ann!, { seed, count: p.count, mix: p.mix, rules: p.rules, spread: (p.rules?.length ?? 0) > 1 });
          expect(v.key.filter((k) => k.kind === 'error'), `${exam.id} ${seed}`).toHaveLength(p.count);
        }
      }
    }
  });
});
