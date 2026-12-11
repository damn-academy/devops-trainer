// @vitest-environment jsdom
// Prose tables of course C0 opt into one card per row on a phone with the
// marker line `<!-- table: cards -->`; other tables keep the scrolling layout.

import { expect, it } from 'vitest';
import { renderMd } from '../src/core/markdown';
import { M1_LESSONS } from '../src/blocks/cozystack/c0/m1';

const table = '| Способ | Что это | Чего это стоит |\n|---|---|---|\n| OpenStack | службы | команда |';
const host = (md: string) => { const el = document.createElement('div'); el.append(renderMd(md, { lang: 'ru' })); return el; };

it('turns a marked table into cards with column labels and leaves the marker out of the page', () => {
  const el = host(`Текст до таблицы.\n\n<!-- table: cards -->\n${table}`);
  const scroll = el.querySelector('.md-table-scroll')!;
  expect(scroll.classList.contains('cards')).toBe(true);
  expect([...el.querySelectorAll('td')].map((td) => td.getAttribute('data-label'))).toEqual(['Способ', 'Что это', 'Чего это стоит']);
  expect(el.textContent).not.toContain('table: cards');
});

it('leaves an unmarked table as it was', () => {
  const el = host(table);
  expect(el.querySelector('.md-table-scroll')!.classList.contains('cards')).toBe(false);
  expect(el.querySelector('td')!.hasAttribute('data-label')).toBe(false);
});

it('shows the comparison table of why-kubernetes as cards on a phone in both languages', () => {
  const lesson = M1_LESSONS.find((l) => l.id === 'cozystack-fundamentals.why-kubernetes')!;
  const compare = lesson.sections.find((s) => s.id === 'compare')!;
  if (compare.kind !== 'text') throw new Error('compare is not a text section');
  for (const md of [compare.body.ru, compare.body.en]) expect(host(md).querySelector('.md-table-scroll.cards')).not.toBeNull();
});
