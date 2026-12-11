// Sources of the lessons of course 2 of the journalist profession, by topic:
// each lesson lists what its own text rests on, in English and in Russian.

import type { Sources } from '../../core/types';

const wiki = (title: string, url: string) => ({ title, url });

export const SOURCES2 = {
  history: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  map: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  terms: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  questions: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  evasive: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  vulnerable: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  transcript: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
  test: { en: [wiki('Interview (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Interview_(journalism)')], ru: [wiki('Интервью — Википедия', 'https://ru.wikipedia.org/wiki/Интервью')] },
} satisfies Record<string, Sources>;
