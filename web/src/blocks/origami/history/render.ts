// How a history card becomes lesson text: the facts in order, each followed
// by the links that support it, the public-domain facsimile when the card has
// one, and the paragraph «что из этого вышло». The same text serves the
// lessons of every package (historySection), the model page (historyCardFor
// + historyBody) and module 18.

import type { Bi } from '../../../core/i18n';
import type { Section, SourceLink, Sources } from '../../../core/types';
import { HISTORY_SOURCES } from './sources';
import type { HistoryCard, HistoryFact } from './types';

type L = 'ru' | 'en';

/** The links of a fact in brackets after it: «(Wikipedia, Метрополитен-музей)». */
function links(f: HistoryFact, l: L): string {
  const parts = f.src.map((k) => {
    const s = HISTORY_SOURCES[k];
    if (!s) throw new Error(`history: unknown source ${k}`);
    return `[${s.short[l]}](${s.url})`;
  });
  return parts.length ? ` (${parts.join(', ')})` : '';
}

/** A fact as text: the sentence, then its links before the final full stop. */
export function factText(f: HistoryFact, l: L): string {
  const t = f.text[l].trim();
  const m = /([.!?…»"]+)$/.exec(t);
  const end = m && /[.!?…]/.test(m[1]) ? m[1] : '.';
  const body = m && /[.!?…]/.test(m[1]) ? t.slice(0, -m[1].length) : t;
  // A closing quote after the stop stays after the links.
  return `${body}${links(f, l)}${end}`;
}

const RESULT: Bi = { ru: 'Что из этого вышло', en: 'What came of it' };

/** The whole card as markdown-lite, in one language. */
export function historyBodyIn(card: HistoryCard, l: L): string {
  const out: string[] = [];
  out.push(card.facts.map((f) => factText(f, l)).join(' '));
  if (card.image) {
    const img = card.image;
    const src = HISTORY_SOURCES[img.src];
    if (!src) throw new Error(`history: unknown image source ${img.src}`);
    // The caption is plain text; the link to the collection goes in the paragraph under it.
    out.push(`![${img.alt[l].replace(/[\]\n]/g, ' ')}](${img.file} "${img.caption[l].replace(/"/g, '«').replace(/\n/g, ' ')}")`);
    out.push(l === 'ru' ? `Это изображение находится в общественном достоянии, а его источник указан в скобках ([${src.short.ru}](${src.url})).` : `This image is in the public domain, and its source is given in brackets ([${src.short.en}](${src.url})).`);
  }
  out.push(`**${RESULT[l]}.** ${factText(card.result, l)}`);
  return out.join('\n\n');
}

export function historyBody(card: HistoryCard): Bi {
  return { ru: historyBodyIn(card, 'ru'), en: historyBodyIn(card, 'en') };
}

/** Every source key a card uses, facts, result and image. */
export function cardSourceKeys(card: HistoryCard): string[] {
  const keys = [...card.facts.flatMap((f) => f.src), ...card.result.src, ...(card.image ? [card.image.src] : [])];
  return [...new Set(keys)];
}

/**
 * Sources of a lesson from source keys: Russian pages go into the Russian
 * list, pages in other languages into both lists (an English or Japanese page
 * is the source for both versions of the text).
 */
export function sourcesOf(keys: string[]): Sources {
  const en: SourceLink[] = [], ru: SourceLink[] = [];
  for (const k of [...new Set(keys)]) {
    const s = HISTORY_SOURCES[k];
    if (!s) throw new Error(`history: unknown source ${k}`);
    const link = { title: s.title, url: s.url };
    if (s.lang === 'ru') ru.push(link);
    else { en.push(link); ru.push(link); }
  }
  return { en, ru };
}

/** The card as a lesson section, titled «Откуда она: журавль». */
export function cardSection(card: HistoryCard, id = `history-${card.id.split('.').pop()}`): Section {
  const low = (x: string) => (card.proper ? x : x[0].toLowerCase() + x.slice(1));
  return {
    kind: 'text',
    id,
    title: { ru: `Откуда она: ${low(card.title.ru)}`, en: `Where it comes from: ${low(card.title.en)}` },
    body: historyBody(card),
  };
}
