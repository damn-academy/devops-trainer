// No single-answer question of the Cozystack courses, in a lesson or written
// into an exam, gives its answer away by length: the correct option is at
// most one and a half times as long as the longest wrong one, in Russian and
// in English (re-check round 24.12.2026, methodist Н-1 and ЗАД-6/1: 13 of the
// 17 questions of the C0 exam failed this, and the length test did not read
// exam questions at all).
import { expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import type { QText, QuizItem } from '../src/core/types';
import '../src/blocks/cozystack';

const RATIO = 1.5;
const visible = (s: string): number => [...s
  .replace(/\[\[([^\]]+)\]\]/g, (_, ref: string) => ref.split('|').at(-1)!)
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/[*_`]/g, '')
  .replace(/\s+/g, ' ')
  .trim()].length;
const text = (v: QText, lang: 'ru' | 'en'): string => (typeof v === 'string' ? v : 'ru' in v ? v[lang] : JSON.stringify(v));

const cozyQuestions = (): { item: QuizItem; where: string }[] => {
  const out = new Map<string, { item: QuizItem; where: string }>();
  for (const q of registry.quiz.values()) if (q.id.startsWith('cozy.')) out.set(q.id, { item: q, where: 'bank' });
  for (const exam of registry.exams.values()) for (const t of exam.tasks) if (t.kind === 'quiz' && t.item.id.startsWith('cozy.')) out.set(t.item.id, { item: t.item, where: exam.id });
  return [...out.values()];
};

it('reads the questions written into both Cozystack exams', () => {
  const where = new Set(cozyQuestions().map((q) => q.where));
  expect([...where].filter((w) => w !== 'bank').length).toBeGreaterThanOrEqual(1);
  expect(cozyQuestions().some((q) => q.item.id === 'cozy.q.exam-vm-pod')).toBe(true);
});

it('keeps the correct option within 1.5 times the longest wrong one', () => {
  const failures: string[] = [];
  for (const { item, where } of cozyQuestions()) {
    if (!('options' in item) || !item.options || item.options.filter((o) => o.correct).length !== 1) continue;
    for (const lang of ['ru', 'en'] as const) {
      const right = visible(text(item.options.find((o) => o.correct)!.text, lang));
      const wrong = Math.max(...item.options.filter((o) => !o.correct).map((o) => visible(text(o.text, lang))));
      if (right > RATIO * wrong) failures.push(`${where} ${item.id} ${lang}: ${right}/${wrong}`);
    }
  }
  expect(failures, failures.join('\n')).toEqual([]);
});

// Per exam (review round 30.12.2026, v02-06 Н-3): over the whole cozy family the share of questions whose
// correct option is the longest stayed low, while 14 of the 24 questions of the C2 exam gave the answer away
// to a learner who always takes the longest option. Each exam is checked on its own, in each language.
const MAX_LONGEST_SHARE = 0.4;
it('keeps the correct option the longest in at most 40 % of the questions of each exam', () => {
  const failures: string[] = [];
  for (const exam of registry.exams.values()) {
    const items = exam.tasks.flatMap((t) => (t.kind === 'quiz' && t.item.id.startsWith('cozy.') && 'options' in t.item && t.item.options && t.item.options.filter((o) => o.correct).length === 1 ? [t.item] : []));
    if (!items.length) continue;
    for (const lang of ['ru', 'en'] as const) {
      const longest = items.filter((item) => {
        const opts = (item as QuizItem & { options: { text: QText; correct?: boolean }[] }).options;
        const right = visible(text(opts.find((o) => o.correct)!.text, lang));
        return right > Math.max(...opts.filter((o) => !o.correct).map((o) => visible(text(o.text, lang))));
      });
      if (longest.length > MAX_LONGEST_SHARE * items.length) failures.push(`${exam.id} ${lang}: ${longest.length}/${items.length} (${longest.map((x) => x.id).join(', ')})`);
    }
  }
  expect(failures, failures.join('\n')).toEqual([]);
});
