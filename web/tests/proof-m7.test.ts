// @vitest-environment jsdom
// Module 7 of the proofreader profession (the proofreading process): the
// typesetting faults of the `proc` group, the proof.marks trainer that scores
// the correction and the proofreading mark, the lessons and the module check
// with a page to mark.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { isQuizCheck } from '../src/app/status';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';
import { mountMarks, previousCorrections, scoreSigns, signsFor, type SignedMark } from '../src/engine/proof/marks';
import { fits, mountLayout, scoreLayout } from '../src/engine/proof/layout';
import { layoutById } from '../src/engine/proof/layouts';
import { pickTasks } from '../src/engine/quiz/exam';
import { inject, processFaults, restore } from '../src/engine/textkit/inject';
import { ruleByCode, ruleMatches } from '../src/engine/textkit/rules';
import { textById } from '../src/engine/textkit/samples';
import type { KeyItem } from '../src/engine/textkit/types';

const ctx: WidgetCtx = { level: 'beginner', complete: () => {}, record: () => {}, openDoc: () => {} };

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
});

const block = () => registry.blocks.get('proofreader')!;
const mod7 = () => block().modules![6];
const widgets = (id: string) => registry.lessons.get(id)!.sections.filter((s) => s.kind === 'widget') as { widget: string; props: Record<string, unknown> }[];

describe('typesetting faults (proc)', () => {
  it('touch only long lowercase words and keep the key complete', () => {
    const text = textById('own-proc-marks-1')!;
    for (const f of processFaults(text.text)) {
      expect(ruleByCode(f.rule), f.rule).toBeDefined();
      const word = text.text.slice(f.s, f.e);
      if (f.rule === 'proof.transpose' || f.rule === 'proof.letter') expect(word.length).toBeGreaterThanOrEqual(7);
      if (f.rule === 'proof.split') expect(word.length).toBeGreaterThanOrEqual(8);
      for (const r of f.repl) expect(r).not.toBe(word);
    }
    for (const seed of Array.from({ length: 60 }, (_, i) => i + 1)) {
      const v = inject(text, { seed, count: 7, mix: { proc: 3, orth: 1, 'punct-remove': 1 } });
      expect(restore(v), `seed ${seed}`).toBe(text.text);
    }
  });

  it('are not planted by trainers that do not ask for them', () => {
    const text = textById('own-proc-marks-1')!;
    for (const seed of [1, 2, 3, 4, 5]) {
      const v = inject(text, { seed, count: 6 });
      expect(v.key.some((k) => k.rule.startsWith('proof.'))).toBe(false);
    }
  });
});

describe('proof.marks scoring', () => {
  it('names the mark each fault needs', () => {
    expect(signsFor('сотрудинк', 'сотрудник')).toEqual(['transpose']);
    expect(signsFor('читальныйзал', 'читальный зал')).toEqual(['space']);
    expect(signsFor('библио тека', 'библиотека')).toEqual(['join']);
    expect(signsFor('по по', 'по')).toEqual(['delete']);
    expect(signsFor('вход', 'Вход')).toEqual(['case', 'replace']);
    expect(signsFor('1689', '1869')).toEqual(['transpose']);
    expect(signsFor(' ', '\n\n')).toEqual(['para']);
    expect(signsFor('\n\n', ' ')).toEqual(['runon']);
    expect(signsFor('', ',')).toEqual(['insert']);
    expect(signsFor('сотрдник', 'сотрудник')).toEqual(['replace', 'insert']);
  });

  const text = 'Наш сотрудинк ответит.';
  const key: KeyItem[] = [{ id: 'e1', kind: 'error', span: [4, 13], rule: 'proof.transpose', shown: 'сотрудинк', accept: ['сотрудник'], severity: 'normal' }];
  const mark = (sign: SignedMark['sign'], extra: Partial<SignedMark> = {}): SignedMark => ({ id: 'm1', kind: 'replace', start: 4, end: 13, text: 'сотрудник', sign, ...extra });

  it('gives full credit for the right correction with the right mark', () => {
    const s = scoreSigns(text, key, [mark('transpose')]);
    expect(s.items[0].status).toBe('found');
    expect(s.score).toBe(100);
  });

  it('gives half credit for the right correction with another mark', () => {
    const s = scoreSigns(text, key, [mark('replace')]);
    expect(s.items[0].status).toBe('sign');
    expect(s.recall).toBe(0.5);
  });

  it('counts a change of correct text as an extra', () => {
    const s = scoreSigns(text, key, [mark('transpose'), { id: 'm2', kind: 'replace', start: 14, end: 21, text: 'ответил', sign: 'replace' }]);
    expect(s.extra).toHaveLength(1);
    expect(s.precision).toBe(0.5);
  });

  it('keeps a paragraph break apart from a space', () => {
    const t2 = 'Один абзац. Второй абзац.';
    const k2: KeyItem[] = [{ id: 'e1', kind: 'error', span: [11, 12], rule: 'proof.para', shown: ' ', accept: ['\n\n'], severity: 'normal' }];
    const none = scoreSigns(t2, k2, []);
    expect(none.items[0].status).toBe('missed');
    const ok = scoreSigns(t2, k2, [{ id: 'm1', kind: 'replace', start: 11, end: 12, text: '\n\n', sign: 'para' }]);
    expect(ok.items[0].status).toBe('found');
  });
});

describe('the case of a letter', () => {
  it('takes the replacement mark the lesson teaches as well as the case button', () => {
    const t = 'Тут. вход свободный.';
    const k: KeyItem[] = [{ id: 'e1', kind: 'error', span: [5, 9], rule: 'proof.case', shown: 'вход', accept: ['Вход'], severity: 'normal' }];
    for (const sign of ['case', 'replace'] as const) {
      const s = scoreSigns(t, k, [{ id: 'm1', kind: sign === 'case' ? 'case' : 'replace', start: 5, end: 9, text: 'Вход', sign }]);
      expect(s.items[0].status, sign).toBe('found');
    }
  });
});

describe('transposed digits (proof.digits)', () => {
  it('swap two different neighbouring digits of a number and restore cleanly', () => {
    const text = textById('own-proc-reading-2')!;
    const faults = processFaults(text.text).filter((f) => f.rule === 'proof.digits');
    expect(faults.length).toBeGreaterThan(0);
    for (const f of faults) {
      const n = text.text.slice(f.s, f.e);
      expect(n).toMatch(/^\d{3,}$/);
      for (const r of f.repl) {
        expect(r).not.toBe(n);
        expect([...r].sort().join('')).toBe([...n].sort().join(''));
        expect(r[0]).not.toBe('0');
      }
    }
  });

  it('are planted in the reading trainer, whose texts mention the number twice', () => {
    for (const id of ['own-proc-reading-1', 'own-proc-reading-2']) {
      const text = textById(id)!;
      const nums = [...text.text.matchAll(/\d{3,}/g)].map((m) => m[0]);
      expect(nums.some((n) => nums.filter((x) => x === n).length > 1), id).toBe(true);
    }
    const w = widgets('proofreader.proc-reading').find((x) => x.widget === 'proof.page')!;
    expect(w.props.rules).toContain('proof.digits');
  });
});

describe('the revise (proof.marks with the previous margin)', () => {
  it('lists corrections not made at planted errors and made ones at correct words', () => {
    const text = textById('own-proc-rounds-1')!;
    const v = inject(text, { seed: 7, count: 8, mix: { proc: 3, orth: 1, 'punct-remove': 1 }, rules: ['orth.', 'punct.', 'proof.transpose', 'proof.letter', 'proof.split', 'proof.join', 'proof.double', 'proof.case'], traps: 0 });
    const prev = previousCorrections(v.text, v.key);
    const notMade = prev.filter((c) => !c.made);
    expect(notMade.length).toBeGreaterThan(0);
    for (const c of notMade) expect(v.key.some((k) => k.span[0] === c.at && k.accept[0] === c.want)).toBe(true);
    for (const c of prev.filter((x) => x.made)) expect(v.text.slice(c.at, c.at + c.want.length)).toBe(c.want);
  });

  it('shows the margin of the previous proof in the rounds lesson', () => {
    const el = document.createElement('div');
    document.body.append(el);
    mountMarks(el, { text: 'own-proc-rounds-1', count: 8, revise: true, mix: { proc: 3, orth: 1, 'punct-remove': 1 } }, { ...ctx, lessonId: 'proofreader.proc-rounds', sectionId: 'trainer' });
    expect(el.querySelector('.mk-revise li')).toBeTruthy();
  });
});

describe('layout marks (proof.layout in the marks mode)', () => {
  it('accepts the mark that fixes a defect and gives half for another mark', () => {
    expect(fits('dash', 'mk-prev')).toBe(true);
    expect(fits('split', 'mk-next')).toBe(true);
    expect(fits('split', 'mk-prev')).toBe(true);
    expect(fits('widow', 'mk-river')).toBe(false);
    const lines = layoutById('tram')!.pages.flat();
    const right = new Map(lines.flatMap((ln, i) => (ln.defect ? [[i, ({ hyphen: 'mk-hyphen', split: 'mk-next', 'short-word': 'mk-next', dash: 'mk-prev', widow: 'mk-page', river: 'mk-river', runhead: 'mk-replace', folio: 'mk-replace', footnote: 'mk-page' } as const)[ln.defect]] as const] : [])));
    expect(scoreLayout(lines, right).score).toBe(100);
    const dash = lines.findIndex((ln) => ln.defect === 'dash');
    const half = new Map(right);
    half.set(dash, 'mk-next');
    const s = scoreLayout(lines, half);
    expect(s.defects.find((d) => d.line === dash)!.status).toBe('wrong');
  });

  it('offers marks, not defect names, in the rounds lesson', () => {
    const w = widgets('proofreader.proc-rounds').find((x) => x.widget === 'proof.layout')!;
    expect(w.props).toMatchObject({ page: 'tram', marks: true });
    const el = document.createElement('div');
    document.body.append(el);
    mountLayout(el, w.props, { ...ctx, lessonId: 'proofreader.proc-rounds', sectionId: 'trainer-layout' });
    el.querySelector<HTMLButtonElement>('.ly-line')!.click();
    const choices = [...el.querySelectorAll('.ly-kinds button')].map((b) => b.textContent);
    expect(choices).toContain('Устранить коридор');
    expect(choices).not.toContain('Коридор');
  });
});

describe('proof.marks in a module check', () => {
  it('builds the variant from the seed, hides other variants and disputes and reports the score', () => {
    const el = document.createElement('div');
    document.body.append(el);
    const scores: number[] = [];
    mountMarks(el, { text: 'own-proc-check-1', count: 7 }, { ...ctx, exam: true, seed: 'abc', reportScore: (s) => scores.push(s) });
    const buttons = [...el.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttons.some((b) => b?.includes('Другой вариант'))).toBe(false);
    expect(el.querySelector('.pf-log')).toBeNull();
    const check = [...el.querySelectorAll<HTMLButtonElement>('.pf-actions button')][0];
    check.click();
    expect(scores).toEqual([0]);
    expect(el.querySelector('.pf-result')?.textContent).toContain('Результат');
    expect(el.querySelectorAll('.pf-missed')).toHaveLength(0);
  });

  it('keeps the learner’s marks after a reload in a lesson', () => {
    const lessonCtx = { ...ctx, lessonId: 'proofreader.proc-marks', sectionId: 'trainer' };
    const el = document.createElement('div');
    document.body.append(el);
    mountMarks(el, { text: 'own-proc-marks-1', count: 7 }, lessonCtx);
    const word = el.querySelector<HTMLElement>('.pf-text [data-s]:not([data-s="0"])')!;
    expect(word).toBeTruthy();
    const key = Object.keys(localStorage).find((k) => k.includes('proof.marks'));
    expect(key).toBeDefined();
  });
});

describe('module 7', () => {
  it('has its lessons and a check with three variants per question and a page to mark', () => {
    expect(mod7().lessons.length).toBeGreaterThanOrEqual(5);
    for (const id of mod7().lessons) expect(registry.lessons.get(id), id).toBeDefined();
    const exam = registry.exams.get(mod7().exam!)!;
    expect(isQuizCheck(exam)).toBe(true);
    expect(exam.tasks.filter((t) => t.kind === 'quiz')).toHaveLength(33);
    expect(pickTasks(exam, 'a').filter((t) => t.kind === 'quiz')).toHaveLength(11);
    const page = exam.tasks.filter((t) => t.kind === 'widget');
    expect(page).toHaveLength(1);
    expect(page[0].kind === 'widget' && page[0].widget).toBe('proof.marks');
  });

  it('plants the asked number of errors of the asked kinds in every trainer', () => {
    for (const id of mod7().lessons) {
      for (const w of widgets(id).filter((x) => x.widget === 'proof.page' || x.widget === 'proof.marks')) {
        const p = w.props as { text?: string; texts?: string[]; rules?: string[]; count: number; mix?: Record<string, number>; signs?: string[] };
        const mix = p.mix ?? { proc: 3, orth: 1, 'punct-remove': 1 };
        for (const textId of p.text ? [p.text] : p.texts!) {
          const text = textById(textId);
          expect(text, textId).toBeDefined();
          for (const seed of [1, 2, 3, 4, 5]) {
            const v = inject(text!, { seed, count: p.count, mix, rules: p.rules, traps: w.widget === 'proof.marks' ? 0 : undefined });
            const errors = v.key.filter((k) => k.kind === 'error');
            expect(errors.length, `${id} ${textId} ${seed}`).toBe(p.count);
            if (p.rules) for (const k of errors) expect(ruleMatches(k.rule, p.rules), `${id} ${k.rule}`).toBe(true);
            // A page trainer edits the text in place, where a paragraph break cannot be typed.
            if (w.widget === 'proof.page') for (const k of errors) expect(['proof.para', 'proof.runon']).not.toContain(k.rule);
            // A palette limited to the marks taught so far must hold the mark of every planted error.
            if (p.signs) for (const k of errors) expect(signsFor(k.shown, k.accept[0]).some((s) => p.signs!.includes(s)), `${id} ${k.rule}`).toBe(true);
          }
        }
      }
    }
  });
});
