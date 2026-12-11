// @vitest-environment jsdom
// Modules 3 (spelling) and 6 (typography and layout) of the hidden profession
// «Корректор»: every lesson's trainer has enough errors of its own rules, the
// typography texts are their own reference, and the layout trainer scores
// marks by line and kind.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { MemoryBackend, store } from '../src/core/store';
import { setLang } from '../src/core/i18n';
import type { WidgetCtx } from '../src/core/types';
import { mountLayout, scoreLayout } from '../src/engine/proof/layout';
import { DEFECT_KINDS, LAYOUTS, type DefectKind } from '../src/engine/proof/layouts';
import { mountTypo } from '../src/engine/proof/typo';
import { inject } from '../src/engine/textkit/inject';
import { ruleMatches } from '../src/engine/textkit/rules';
import { textById } from '../src/engine/textkit/samples';
import { slotAccept, slotRule } from '../src/engine/textkit/typography';
import { scoreMarks } from '../src/engine/refcompare/score';

const events: { kind: string; score?: number }[] = [];
let completed = 0;
const ctx: WidgetCtx = { level: 'beginner', complete: () => { completed++; }, record: (e) => events.push(e as { kind: string }), openDoc: () => {} };
const click = (el: Element | null | undefined) => (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
const tick = () => new Promise((r) => setTimeout(r, 0));
const NB = ' ';

beforeAll(async () => {
  await store.init(new MemoryBackend());
  setLang('ru');
});
beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
  events.length = 0;
  completed = 0;
});

const widgets = (id: string) => registry.lessons.get(id)!.sections.filter((s) => s.kind === 'widget') as { widget: string; props: Record<string, unknown> }[];

describe('module 3: spelling', () => {
  const lessons = () => registry.blocks.get('proofreader')!.modules![2].lessons;

  it('plants the asked number of errors of the lesson’s rules in every variant', () => {
    for (const id of lessons()) {
      for (const w of widgets(id).filter((x) => x.widget === 'proof.page')) {
        const p = w.props as { text?: string; texts?: string[]; rules: string[]; count: number };
        for (const textId of p.text ? [p.text] : p.texts!) {
          for (const seed of [1, 2, 3, 4, 5]) {
            const v = inject(textById(textId)!, { seed, count: p.count, mix: { orth: 1 }, rules: p.rules });
            const errors = v.key.filter((k) => k.kind === 'error');
            expect(errors.length, `${id} ${textId} ${seed}`).toBe(p.count);
            for (const k of errors) expect(ruleMatches(k.rule, p.rules), `${id} ${k.rule}`).toBe(true);
          }
        }
      }
    }
  });

  it('accepts only the letter ё where the rules require it', () => {
    const v = inject(textById('own-orth-names-1')!, { seed: 1, count: 3, mix: { orth: 1 }, rules: ['orth.yo'] });
    const item = v.key.find((k) => k.rule === 'orth.yo' && k.kind === 'error')!;
    expect(item).toBeDefined();
    const [s, e] = item.span;
    expect(item.shown).not.toContain('ё');
    const fix = (text: string) => scoreMarks(v.text, v.key, [{ id: 'm1', kind: 'replace', start: s, end: e, text }]).items.find((x) => x.item.id === item.id)!.status;
    expect(fix(item.accept[0])).toBe('found');
    // The loose comparison folds ё into е; for this rule the comparison is strict, so the old spelling stays an error.
    expect(fix(item.shown)).not.toBe('found');
  });
});

describe('module 6: typography', () => {
  it('uses the hand-set text as its own reference', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountTypo(root, { text: 'own-typo-nbsp-1' }, ctx);
    for (let i = 0; i < 20 && !root.querySelector('.ty-slot'); i++) await tick();
    expect(root.querySelectorAll('.ty-slot').length).toBeGreaterThan(10);
    expect(root.textContent).not.toContain('typograf');
    m.dispose();
  });

  it('names the rule of a slot and accepts both dashes in a range and both spaces after a two-letter word', () => {
    expect(slotRule('dash', '–', '45', '48')).toBe('typo.en-dash');
    expect(slotRule('dash', '−', ' ', '25')).toBe('typo.minus');
    expect(slotRule('space', NB, 'А.', 'С.')).toBe('typo.nbsp');
    expect(slotAccept('–', '45', '48')).toEqual(expect.arrayContaining(['–', '—']));
    expect(slotAccept(' ', 'по', 'средам')).toEqual(expect.arrayContaining([' ', NB]));
    expect(slotAccept(NB, 'в', 'праздники')).toEqual([NB]);
  });
});

describe('module 6: layout', () => {
  const page = LAYOUTS[0];
  const lines = page.pages.flat();
  const all = () => new Map(lines.flatMap((l, i) => (l.defect ? [[i, l.defect] as [number, DefectKind]] : [])));

  it('scores 100 for every defect marked with its kind', () => {
    expect(scoreLayout(lines, all()).score).toBe(100);
  });
  it('counts a split marked on the other line, half a point for a wrong kind, and lowers precision for a trap', () => {
    const marks = all();
    const split = lines.findIndex((l) => l.defect === 'split');
    marks.delete(split);
    marks.set(lines[split].also![0], 'split');
    expect(scoreLayout(lines, marks).score).toBe(100);
    const wrong = all();
    wrong.set(lines.findIndex((l) => l.defect === 'dash'), 'widow');
    const n = lines.filter((l) => l.defect).length;
    expect(scoreLayout(lines, wrong).recall).toBeCloseTo((n - 0.5) / n);
    const trap = all();
    trap.set(lines.findIndex((l) => l.t.startsWith('тели закончили')), 'hyphen');
    const r = scoreLayout(lines, trap);
    expect(r.extra).toHaveLength(1);
    expect(r.precision).toBeLessThan(1);
  });
  it('marks lines on the page and completes the lesson from 70', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const m = mountLayout(root, { page: 'bridge' }, ctx);
    const buttons = [...root.querySelectorAll('.ly-line')];
    expect(buttons).toHaveLength(lines.length);
    for (const [i, kind] of all()) {
      click(root.querySelector(`.ly-line[data-line="${i}"]`));
      const title = DEFECT_KINDS.find((k) => k.id === kind)!.title.ru;
      click([...root.querySelectorAll('.ly-kinds button')].find((b) => b.textContent === title));
    }
    click([...root.querySelectorAll('button')].find((b) => b.textContent === 'Проверить'));
    expect(events.at(-1)).toMatchObject({ kind: 'x.proof.layout', score: 100 });
    expect(completed).toBe(1);
    m.dispose();
  });
});
