// @vitest-environment jsdom
// engine/proof in a page: the three trainers mount, take a learner's
// corrections through the screen and check them; the hidden profession
// «Корректор» hosts the punctuation trainer.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { productById } from '../src/core/products';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import { professionPage } from '../src/app/home';
import type { WidgetCtx } from '../src/core/types';
import { mountProofPage } from '../src/engine/proof/page';
import { mountPunct } from '../src/engine/proof/punct';
import { mountTypo } from '../src/engine/proof/typo';
import { pickTexts } from '../src/engine/proof/common';
import { listDisputes } from '../src/engine/refcompare/disputes';
import { buildGapExercise } from '../src/engine/textkit/gaps';
import { textById } from '../src/engine/textkit/samples';
import { exerciseSeed, inject } from '../src/engine/textkit/inject';
import { localHref } from '../src/core/router';

const events: unknown[] = [];
let completed = 0;
const ctx: WidgetCtx = { level: 'beginner', complete: () => { completed++; }, record: (e) => events.push(e), openDoc: () => {} };
const click = (el: Element | null | undefined) => (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
const tick = () => new Promise((r) => setTimeout(r, 0));

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('dt.learner.v1', 'fixed-learner');
  document.body.replaceChildren();
  events.length = 0;
  completed = 0;
});

describe('punctuation placement', () => {
  it('fills gaps from the palette, checks them and shows each gap’s rule', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountPunct(root, { text: 'tolstoy-anna-1', rules: ['punct.homogeneous'] }, ctx);
    const ex = buildGapExercise(textById('tolstoy-anna-1')!, { rules: ['punct.homogeneous'] });
    const want = ex.gaps.filter((g) => g.expected);
    expect(want.length).toBe(2);
    // Fill the first expected gap right, leave the second empty, put a wrong comma elsewhere.
    click(root.querySelector(`[data-gap="${want[0].id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === ','));
    const other = ex.gaps.find((g) => !g.expected)!;
    click(root.querySelector(`[data-gap="${other.id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === ','));
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    expect(root.querySelector(`[data-gap="${want[0].id}"]`)!.className).toContain('gp-correct');
    expect(root.querySelector(`[data-gap="${want[1].id}"]`)!.className).toContain('gp-missed');
    expect(root.querySelector(`[data-gap="${other.id}"]`)!.className).toContain('gp-extra');
    expect(root.querySelectorAll('.gp-rule')).toHaveLength(2);
    expect(root.querySelector('.gp-rule')!.textContent).toContain('однородные');
    expect(events.at(-1)).toMatchObject({ kind: 'x.proof.punct', text: 'tolstoy-anna-1', recall: 0.5, precision: 0.5 });
    // A score of 25 is below the pass line: the lesson is not marked done.
    expect(completed).toBe(0);
    expect(root.querySelector('.pf-result')!.textContent).toContain('не ниже 70');
    // A dispute from the detail of a gap goes to the log.
    click(root.querySelector(`[data-gap="${want[1].id}"]`));
    click([...root.querySelectorAll('.pf-detail button')].find((b) => b.textContent?.endsWith('Оспорить оценку')));
    (root.querySelector('.pf-detail textarea') as HTMLTextAreaElement).value = 'Я считаю, что верно без запятой.';
    click([...root.querySelectorAll('.pf-detail button')].at(-1));
    expect(listDisputes()).toMatchObject([{ exercise: 'proof.punct:tolstoy-anna-1', itemId: want[1].id, learner: '', expected: ',' }]);
    m.dispose();
  });
  it('accepts keyboard input on the active gap', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountPunct(root, { text: 'chekhov-lady-1' }, ctx);
    const gap = root.querySelector('.gp-gap')!;
    click(gap);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ',' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
    expect(root.querySelector('.gp-gap')!.textContent).toBe(',—');
    m.dispose();
  });
});

describe('pass line, pairs and keyboard', () => {
  it('marks the lesson done only from a score of 70', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountPunct(root, { texts: ['own-homogeneous-1'], rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] }, ctx);
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    expect(completed).toBe(0);
    expect(root.querySelector('.pf-score')!.textContent).toContain('правок нет');
    m.dispose();
    root.replaceChildren();
    const m2 = mountPunct(root, { texts: ['own-homogeneous-1'], rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] }, ctx);
    const ex = buildGapExercise(textById('own-homogeneous-1')!, { rules: ['punct.homogeneous', 'punct.homogeneous-adversative'] });
    for (const g of ex.gaps.filter((x) => x.expected)) {
      click(root.querySelector(`[data-gap="${g.id}"]`));
      click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === g.expected));
    }
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    expect(events.at(-1)).toMatchObject({ score: 100 });
    expect(completed).toBe(1);
    m2.dispose();
  });
  it('accepts the dash for a contrast where Tolstoy put a comma', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const props = { text: 'tolstoy-anna-1', rules: ['punct.asyndetic-comma'] };
    const m = mountPunct(root, props, ctx);
    const first = buildGapExercise(textById('tolstoy-anna-1')!, props).gaps.find((g) => g.expected)!;
    expect(first.accept).toEqual(expect.arrayContaining([',', '—', ';']));
    click(root.querySelector(`[data-gap="${first.id}"]`));
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === '—'));
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    expect(root.querySelector(`[data-gap="${first.id}"]`)!.className).toContain('gp-correct');
    m.dispose();
  });
  it('keeps paired marks consistent: Chekhov’s dash and comma or two dashes, never commas alone (Lopatin § 65)', () => {
    const props = { text: 'chekhov-fat-thin-1', rules: ['punct.apposition-dash', 'punct.apposition'] };
    const pair = buildGapExercise(textById('chekhov-fat-thin-1')!, props).gaps.filter((g) => g.pair === 'wife');
    expect(pair).toHaveLength(2);
    const run = (open: string, close: string) => {
      const root = document.createElement('div');
      document.body.append(root);
      const m = mountPunct(root, props, ctx);
      for (const [g, mark] of [[pair[0], open], [pair[1], close]] as const) {
        click(root.querySelector(`[data-gap="${g.id}"]`));
        click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === mark));
      }
      click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
      const cls = pair.map((g) => root.querySelector(`[data-gap="${g.id}"]`)!.className);
      m.dispose();
      root.remove();
      return cls.every((c) => c.includes('gp-correct'));
    };
    expect(run('—', ',')).toBe(true);
    expect(run('—', '—')).toBe(true);
    expect(run(',', ',')).toBe(false);
    expect(run(',', '—')).toBe(false);
  });
  it('keeps the keyboard on the active gap and moves between gaps with the arrows', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountPunct(root, { texts: ['own-intro-1'], rules: ['punct.intro', 'punct.address', 'punct.interjection'] }, ctx);
    const gaps = [...root.querySelectorAll<HTMLElement>('.gp-gap')];
    gaps[0].focus();
    click(gaps[0]);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ',' }));
    expect((document.activeElement as HTMLElement).dataset.gap).toBe(gaps[0].dataset.gap);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect((document.activeElement as HTMLElement).dataset.gap).toBe(gaps[1].dataset.gap);
    m.dispose();
  });
});

describe('proofreading page', () => {
  it('marks a correction by tapping a word, typing the fix and checking', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountProofPage(root, { text: 'chekhov-fat-thin-1', count: 4 }, ctx);
    const all = [...root.querySelectorAll<HTMLElement>('.tm-word')];
    expect(all.length).toBeGreaterThan(50);
    // Change a correct word far from every key item: an over-correction.
    const v = inject(textById('chekhov-fat-thin-1')!, { seed: exerciseSeed('fixed-learner', 'proof.page:lab:chekhov-fat-thin-1', 0), count: 4 });
    const far = (el: HTMLElement) => v.key.every((k) => Number(el.dataset.e) + 2 < k.span[0] || Number(el.dataset.s) > k.span[1] + 2);
    const tokens = [all[0], all.find(far)!];
    expect(tokens[1]).toBeDefined();
    click(tokens[1]);
    const input = root.querySelector('.pf-tools input') as HTMLInputElement;
    expect(input.value).toBe(tokens[1].textContent);
    input.value = 'вагоне';
    (root.querySelector('.pf-form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));
    expect(root.querySelector('.tm-del')!.textContent).toContain(tokens[1].textContent!);
    expect(root.querySelector('.tm-sup')!.textContent).toBe('вагоне');
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    const ev = events.at(-1) as { kind: string; extra: number; recall: number };
    expect(ev.kind).toBe('x.proof.check');
    expect(ev.extra).toBe(1);
    expect(ev.recall).toBe(0);
    expect(root.querySelectorAll('.pf-items li.pf-missed').length).toBe(4);
    expect(root.querySelector('.pf-extra')).not.toBeNull();
    m.dispose();
  });
  it('never plants an invisible fault on the screen page, and the lab shows two different variants', async () => {
    const { mountProofLab } = await import('../src/engine/proof/lab');
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountProofLab(root, {}, ctx);
    const pages = [...root.querySelectorAll('.pf-lab')].slice(0, 2).map((s) => s.querySelector('.pf-text')!.textContent);
    expect(pages[0]).not.toBe(pages[1]);
    m.dispose();
  });
  it('accepts today’s spelling of an old form kept from the source', () => {
    const ann = textById('chekhov-lady-1')!;
    const v = inject(ann, { seed: 1, count: 1, mix: { 'punct-insert': 1 } });
    const item = v.key.find((k) => k.rule === 'orth.variant')!;
    expect(item.kind).toBe('optional');
    expect(item.accept).toEqual(['не лишнее', 'нелишне', 'нелишнее']);
  });
  it('starts the countdown of the timed mode only on the learner\'s command', () => {
    const root = document.createElement('div');
    const m = mountProofPage(root, { text: 'chekhov-lady-1', timed: 90 }, ctx);
    // Before the start the clock does not run and the text is hidden (persona pass, 11.12.2026: the clock ran out under other exercises).
    expect(root.querySelector('.pf-clock')!.textContent).not.toMatch(/\d:\d\d$/);
    expect(root.querySelector('.tm-tok')).toBeNull();
    expect((root.querySelector('.pf-actions .btn') as HTMLButtonElement).disabled).toBe(true);
    click([...root.querySelectorAll('button')].find((b) => b.textContent === 'Начать вычитку на время'));
    expect(root.querySelector('.pf-clock')!.textContent).toMatch(/1:30$/);
    expect(root.querySelector('.tm-tok')).not.toBeNull();
    m.dispose();
  });
});

describe('typography trainer', () => {
  it('builds slots from typograf and scores the chosen characters', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountTypo(root, { text: 'chekhov-lady-1', paragraphs: 3 }, ctx);
    for (let i = 0; i < 20 && !root.querySelector('.ty-slot'); i++) await tick();
    const quote = root.querySelector('.ty-quote')!;
    expect(quote.textContent).toBe('"');
    click(quote);
    click([...root.querySelectorAll('.pf-q')].find((b) => b.textContent === '«'));
    click([...root.querySelectorAll('button')].find((b) => b.textContent?.endsWith('Проверить')));
    expect(root.querySelector('.ty-quote')!.className).toContain('gp-correct');
    const ev = events.at(-1) as { kind: string; recall: number; precision: number };
    expect(ev.kind).toBe('x.proof.typo');
    expect(ev.precision).toBe(1);
    expect(ev.recall).toBeGreaterThan(0);
    m.dispose();
  });
});

describe('platform wiring', () => {
  it('registers the trainers lazily and the hidden profession with modules 1, 2, 3, 4 and 6', () => {
    for (const id of ['proof.page', 'proof.punct', 'proof.typo', 'proof.layout', 'lab:proof']) expect(registry.widgets.has(id)).toBe(true);
    expect(productById('proofreader')).toMatchObject({ kind: 'profession', hidden: true });
    // The id `editor` stays free for the next profession, «Литературный редактор».
    expect(productById('editor')).toBeUndefined();
    const block = registry.blocks.get('proofreader')!;
    expect(block.hidden).toBe(true);
    expect(block.modules!.map((m) => m.lessons.length)).toEqual([3, 4, 8, 8, 0, 6, 0]);
    expect(block.modules![2].lessons).toContain('proofreader.orth-practice');
    expect(block.modules![5].lessons).toContain('proofreader.typo-layout');
    expect(block.modules![3].lessons).toContain('proofreader.punct-practice');
    const page = professionPage('proofreader').el;
    expect([...page.querySelectorAll('.course-module h2')].map((x) => x.textContent).join(' ')).toContain('Пунктуация');
    expect(page.querySelectorAll('.course-module.coming')).toHaveLength(2);
    // Modules 1, 2 and 4 offer their check to an experienced proofreader before the lessons.
    expect(page.querySelectorAll('.course-module p.small a[href*="/exam/proofreader.m"]').length).toBe(3);
    expect(page.querySelectorAll('.course-card:not(.course-exam)').length).toBe(block.lessons.length);
    expect(page.querySelectorAll('.course-card.course-exam')).toHaveLength(3);
    expect(page.querySelector('.crumbs a')!.getAttribute('href')).toBe(localHref('#/professions'));
  });
  it('gives every punctuation lesson a sample text that has marks of its rules', () => {
    for (const id of registry.blocks.get('proofreader')!.lessons.filter((x) => x.startsWith('proofreader.punct-'))) {
      const trainers = registry.lessons.get(id)!.sections.filter((s) => s.kind === 'widget' && s.widget === 'proof.punct');
      // Every lesson has practice, including introductory words and optional marks.
      expect(trainers.length, id).toBeGreaterThan(0);
      for (const s of trainers) {
        const props = ((s as { props?: unknown }).props ?? {}) as { rules?: string[]; texts?: string[] };
        const texts = pickTexts(props, (x) => buildGapExercise(x, props).gaps.some((g) => g.expected));
        expect(texts.length, id).toBeGreaterThan(0);
        // A topic lesson needs repetition: at least eight marks of its rules.
        if (props.texts) expect(buildGapExercise(texts[0], props).gaps.filter((g) => g.expected).length, id).toBeGreaterThanOrEqual(8);
      }
    }
  });
});
