// Shared pieces of the proofreader lessons: the reference books and the shape
// of a topic lesson (theory in the course's own words, then trainers).

import { bi, type Bi } from '../../core/i18n';
import type { Lesson, Section } from '../../core/types';

const NB = '\u00A0';

/** Reference books of the profession; initials are tied to the surname so that a line never parts them. */
export const SOURCES = {
  ru: [
    { title: `Правила русской орфографии и пунктуации. Полный академический справочник / под ред. В.${NB}В.${NB}Лопатина. М., 2006. Институт русского языка им. В.${NB}В.${NB}Виноградова РАН`, url: 'https://ruslang.ru/' },
    { title: `Розенталь Д.${NB}Э. Справочник по правописанию и стилистике (электронная версия на портале «Русский язык»)`, url: 'https://www.rusyaz.ru/pr/' },
    { title: `Мильчин А.${NB}Э., Чельцова Л.${NB}К. Справочник издателя и автора. Редакционно-издательское оформление издания. М., 2003 и позднейшие издания`, url: 'https://www.artlebedev.ru/izdal/spravochnik-izdatelya-i-avtora/' },
    { title: 'Орфографический академический ресурс «Академос», Институт русского языка РАН', url: 'https://orfo.ruslang.ru/' },
    { title: 'Викитека: тексты Толстого и Чехова для учебных образцов', url: 'https://ru.wikisource.org/' },
  ],
  en: [
    { title: `Rules of Russian spelling and punctuation. The full academic reference, ed. V.${NB}V.${NB}Lopatin, Moscow, 2006. Vinogradov Russian Language Institute (RAS)`, url: 'https://ruslang.ru/' },
    { title: `D.${NB}E.${NB}Rosenthal, A handbook of spelling and style (Справочник по правописанию и стилистике), online edition`, url: 'https://www.rusyaz.ru/pr/' },
    { title: `A.${NB}E.${NB}Milchin, L.${NB}K.${NB}Cheltsova, The publisher’s and author’s handbook (Справочник издателя и автора), Moscow, 2003 and later editions`, url: 'https://www.artlebedev.ru/izdal/spravochnik-izdatelya-i-avtora/' },
    { title: 'The Chicago Manual of Style, 18th edition, for the comparisons with English typesetting', url: 'https://www.chicagomanualofstyle.org/' },
    { title: 'Academos, the academic spelling resource of the Russian Language Institute (RAS)', url: 'https://orfo.ruslang.ru/' },
    { title: 'Russian Wikisource: the Tolstoy and Chekhov texts of the samples', url: 'https://ru.wikisource.org/' },
  ],
};

export interface TopicSpec {
  id: string;
  title: Bi;
  summary: Bi;
  minutes: number;
  /** Theory in Russian and in English. */
  body: [string, string];
  /** The trainers after the theory. */
  practice: Section[];
}

export const topicLesson = (spec: TopicSpec): Lesson => ({
  id: spec.id,
  block: 'proofreader',
  title: spec.title,
  summary: spec.summary,
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: spec.minutes,
  sources: SOURCES,
  sections: [{ id: 'theory', kind: 'text', step: 'explain', body: bi(spec.body[0], spec.body[1]) }, ...spec.practice],
});

/** A trainer section with a name, so that the lesson can say which part is left. */
export const trainer = (id: string, widget: string, title: Bi, props: unknown, step: 'practice' | 'exit' = 'practice'): Section =>
  ({ id, kind: 'widget', widget, step, title, props }) as Section;
