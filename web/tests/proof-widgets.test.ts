// @vitest-environment jsdom
// engine/proof in a page: the three trainers mount, take a learner's
// corrections through the screen and check them; the hidden profession
// «Корректор и литературный редактор» hosts the punctuation trainer.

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
    expect(completed).toBe(1);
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
  it('runs a countdown in the timed mode', () => {
    const root = document.createElement('div');
    const m = mountProofPage(root, { text: 'chekhov-lady-1', timed: 90 }, ctx);
    expect(root.querySelector('.pf-clock')!.textContent).toMatch(/1:30$/);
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
  it('registers the trainers lazily and the hidden profession with module 4', () => {
    for (const id of ['proof.page', 'proof.punct', 'proof.typo', 'lab:proof']) expect(registry.widgets.has(id)).toBe(true);
    expect(productById('editor')).toMatchObject({ kind: 'profession', hidden: true });
    const block = registry.blocks.get('editor')!;
    expect(block.hidden).toBe(true);
    expect(block.modules![0].lessons).toContain('editor.punct-practice');
    const page = professionPage('editor').el;
    expect(page.querySelector('.course-module h2')!.textContent).toContain('Пунктуация');
    expect(page.querySelectorAll('.course-card').length).toBe(block.lessons.length);
    expect(page.querySelector('.crumbs a')!.getAttribute('href')).toBe('#/professions');
  });
  it('gives every punctuation lesson a sample text that has marks of its rules', () => {
    for (const id of registry.blocks.get('editor')!.lessons) {
      for (const s of registry.lessons.get(id)!.sections) {
        if (s.kind !== 'widget' || s.widget !== 'proof.punct') continue;
        const props = (s.props ?? {}) as { rules?: string[] };
        expect(pickTexts({}, (x) => buildGapExercise(x, props).gaps.some((g) => g.expected)).length, id).toBeGreaterThan(0);
      }
    }
  });
});
