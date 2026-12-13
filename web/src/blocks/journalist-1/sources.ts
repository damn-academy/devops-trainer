// Sources of the lessons of course 1 of the journalist profession, by topic:
// each lesson lists what its own text rests on, in English and in Russian.
// A practice lesson shares the list of its theory lesson. Every link was
// opened and checked on 11.12.2026.

import type { Sources } from '../../core/types';

const s = (title: string, url: string) => ({ title, url });

const PYRAMID = s('Inverted pyramid (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Inverted_pyramid_(journalism)');
const OWL_PYRAMID = s('The Inverted Pyramid — Purdue OWL', 'https://owl.purdue.edu/owl/subject_specific_writing/journalism_and_journalistic_writing/the_inverted_pyramid.html');
const LEDE_RU = s('Лид (журналистика) — Википедия', 'https://ru.wikipedia.org/wiki/Лид_(журналистика)');
const IJ_LEDE = s('Как написать лид — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%BD%D0%B0%D0%BF%D0%B8%D1%81%D0%B0%D1%82%D1%8C-%D0%BB%D0%B8%D0%B4');
const AP = s('Telling the Story: sources and quotations — AP News Values and Principles', 'https://www.ap.org/about/news-values-and-principles/telling-the-story/');

export const SOURCES1 = {
  history: {
    en: [
      PYRAMID,
      s('Just the Facts: How “Objectivity” Came to Define American Journalism — David T. Z. Mindich, NYU Press', 'https://nyupress.org/9780814756140/just-the-facts/'),
      s('Illinois Daily State Journal, 15 April 1865: Stanton’s dispatch to General Dix — Remembering Lincoln, Ford’s Theatre', 'https://rememberinglincoln.fords.org/node/624'),
      OWL_PYRAMID,
    ],
    ru: [
      s('Убийство Авраама Линкольна — Википедия', 'https://ru.wikipedia.org/wiki/Убийство_Авраама_Линкольна'),
      s('Стэнтон, Эдвин — Википедия', 'https://ru.wikipedia.org/wiki/Стэнтон,_Эдвин'),
      LEDE_RU,
    ],
  },
  newsworth: {
    en: [
      s('News values — Wikipedia', 'https://en.wikipedia.org/wiki/News_values'),
      s('The Components of “Newsworthiness” — Purdue OWL', 'https://owl.purdue.edu/owl/subject_specific_writing/journalism_and_journalistic_writing/components_of_newsworthiness.html'),
      s('Churnalism — Wikipedia', 'https://en.wikipedia.org/wiki/Churnalism'),
    ],
    ru: [
      s('Новостные ценности — Википедия', 'https://ru.wikipedia.org/wiki/Новостные_ценности'),
      s('Пресс-релиз — Википедия', 'https://ru.wikipedia.org/wiki/Пресс-релиз'),
    ],
  },
  'fact-opinion': {
    en: [
      s('Impartiality — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidelines/impartiality'),
      s('Journalistic objectivity — Wikipedia', 'https://en.wikipedia.org/wiki/Journalistic_objectivity'),
      s('Rumor — Wikipedia', 'https://en.wikipedia.org/wiki/Rumor'),
    ],
    ru: [
      s('Молодое поколение лучше различает факты и мнения — IJNet', 'https://ijnet.org/ru/story/molodoe-pokolenie-luchshe-razlichaet-fakty-i-mneniya'),
      s('Как проверять факты: советы для журналистов — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%BF%D1%80%D0%BE%D0%B2%D0%B5%D1%80%D1%8F%D1%82%D1%8C-%D1%84%D0%B0%D0%BA%D1%82%D1%8B-%E2%80%93-%D1%81%D0%BE%D0%B2%D0%B5%D1%82%D1%8B-%D0%B4%D0%BB%D1%8F-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%BE%D0%B2'),
      s('Слух — Википедия', 'https://ru.wikipedia.org/wiki/Слух'),
    ],
  },
  attribution: {
    en: [
      s('Source (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Source_(journalism)'),
      AP,
      s('Guidance: Anonymity — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidance/anonymity'),
      s('SPJ Code of Ethics', 'https://www.spj.org/spj-code-of-ethics/'),
    ],
    ru: [
      s('Что каждый журналист должен знать о работе с анонимными источниками информации — IJNet', 'https://ijnet.org/ru/story/%D1%87%D1%82%D0%BE-%D0%BA%D0%B0%D0%B6%D0%B4%D1%8B%D0%B9-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82-%D0%B4%D0%BE%D0%BB%D0%B6%D0%B5%D0%BD-%D0%B7%D0%BD%D0%B0%D1%82%D1%8C-%D0%BE-%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%B5-%D1%81-%D0%B0%D0%BD%D0%BE%D0%BD%D0%B8%D0%BC%D0%BD%D1%8B%D0%BC%D0%B8-%D0%B8%D1%81%D1%82%D0%BE%D1%87%D0%BD%D0%B8%D0%BA%D0%B0%D0%BC%D0%B8-%D0%B8%D0%BD%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%86%D0%B8%D0%B8'),
      s('Журналистские этика и стандарты — Википедия', 'https://ru.wikipedia.org/wiki/Журналистские_этика_и_стандарты'),
    ],
  },
  quotes: {
    en: [AP, s('Quotations — ONA Ethics', 'https://ethics.journalists.org/topics/quotations/'), s('Quotation — Wikipedia', 'https://en.wikipedia.org/wiki/Quotation')],
    ru: [s('Цитата — Википедия', 'https://ru.wikipedia.org/wiki/Цитата')],
  },
  lede: {
    en: [
      s('Lead paragraph — Wikipedia', 'https://en.wikipedia.org/wiki/Lead_paragraph'),
      s('How to Write a Lead — Purdue OWL', 'https://owl.purdue.edu/owl/subject_specific_writing/journalism_and_journalistic_writing/writing_leads.html'),
    ],
    ru: [IJ_LEDE, LEDE_RU],
  },
  structure: {
    en: [PYRAMID, OWL_PYRAMID, s('The hourglass: serving the news, serving the reader — Poynter', 'https://www.poynter.org/reporting-editing/2003/the-hourglass-serving-the-news-serving-the-reader/')],
    ru: [IJ_LEDE, LEDE_RU],
  },
  numbers: {
    en: [
      s('Guidance: Reporting Statistics and Data — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidance/reporting-statistics-and-data'),
      s('The biggest mistakes journalists make with numbers — IJNet', 'https://ijnet.org/en/story/bbc-biggest-mistakes-journalists-make-numbers'),
      s('Percentage point — Wikipedia', 'https://en.wikipedia.org/wiki/Percentage_point'),
      s('Per capita — Wikipedia', 'https://en.wikipedia.org/wiki/Per_capita'),
    ],
    ru: [
      s('Би-би-си: самые крупные ошибки, которые журналисты допускают, рассказывая о цифрах — IJNet', 'https://ijnet.org/ru/story/%D0%B1%D0%B8-%D0%B1%D0%B8-%D1%81%D0%B8-%D1%81%D0%B0%D0%BC%D1%8B%D0%B5-%D0%BA%D1%80%D1%83%D0%BF%D0%BD%D1%8B%D0%B5-%D0%BE%D1%88%D0%B8%D0%B1%D0%BA%D0%B8-%D0%BA%D0%BE%D1%82%D0%BE%D1%80%D1%8B%D0%B5-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D1%8B-%D0%B4%D0%BE%D0%BF%D1%83%D1%81%D0%BA%D0%B0%D1%8E%D1%82-%D1%80%D0%B0%D1%81%D1%81%D0%BA%D0%B0%D0%B7%D1%8B%D0%B2%D0%B0%D1%8F-%D0%BE-%D1%86%D0%B8%D1%84%D1%80%D0%B0%D1%85'),
      s('Процентный пункт — Википедия, статья «Процент»', 'https://ru.wikipedia.org/wiki/Процент#Процентный_пункт'),
    ],
  },
  headlines: {
    en: [
      s('Headline — Wikipedia', 'https://en.wikipedia.org/wiki/Headline'),
      s('Betteridge’s law of headlines — Wikipedia', 'https://en.wikipedia.org/wiki/Betteridge%27s_law_of_headlines'),
      s('Clickbait — Wikipedia', 'https://en.wikipedia.org/wiki/Clickbait'),
      s('How A/B testing can (and can’t) improve your headline writing — Nieman Lab', 'https://www.niemanlab.org/2021/10/how-a-b-testing-can-and-cant-improve-your-headline-writing/'),
    ],
    ru: [
      s('Кликбейт — Википедия', 'https://ru.wikipedia.org/wiki/Кликбейт'),
      s('Закон заголовков Беттериджа — Википедия', 'https://ru.wikipedia.org/wiki/Закон_заголовков_Беттериджа'),
    ],
  },
  updates: {
    en: [
      s('Correction (newspaper) — Wikipedia', 'https://en.wikipedia.org/wiki/Correction_(newspaper)'),
      s('Corrections — ONA Ethics', 'https://ethics.journalists.org/topics/corrections/'),
      s('Be Transparent About Corrections — PBS Standards', 'https://www.pbs.org/standards/blogs/standards-memos/issuing-corrections/'),
      s('Accuracy — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidelines/accuracy'),
    ],
    ru: [
      s('Как вносить исправления в уже опубликованные журналистские материалы — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%B2%D0%BD%D0%BE%D1%81%D0%B8%D1%82%D1%8C-%D0%B8%D1%81%D0%BF%D1%80%D0%B0%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F-%D0%B2-%D1%83%D0%B6%D0%B5-%D0%BE%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%BE%D0%B2%D0%B0%D0%BD%D0%BD%D1%8B%D0%B5-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D1%81%D0%BA%D0%B8%D0%B5-%D0%BC%D0%B0%D1%82%D0%B5%D1%80%D0%B8%D0%B0%D0%BB%D1%8B'),
      s('Как координировать исправления в контенте, распространяемом на разных платформах — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%BA%D0%BE%D0%BE%D1%80%D0%B4%D0%B8%D0%BD%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D1%82%D1%8C-%D0%B8%D1%81%D0%BF%D1%80%D0%B0%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F-%D0%B2-%D0%BA%D0%BE%D0%BD%D1%82%D0%B5%D0%BD%D1%82%D0%B5-%D1%80%D0%B0%D1%81%D0%BF%D1%80%D0%BE%D1%81%D1%82%D1%80%D0%B0%D0%BD%D1%8F%D0%B5%D0%BC%D0%BE%D0%BC-%D0%BD%D0%B0-%D1%80%D0%B0%D0%B7%D0%BD%D1%8B%D1%85-%D0%BF%D0%BB%D0%B0%D1%82%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%85'),
    ],
  },
} satisfies Record<string, Sources>;

/** The topic of a lesson of course 1: its theory lesson, without the course prefix and the «-write» suffix; the test assignment rests on the update sources. */
export function sources1(lessonId: string): Sources {
  const topic = lessonId.replace(/^journalist-1\./, '').replace(/-write$/, '');
  return topic in SOURCES1 ? SOURCES1[topic as keyof typeof SOURCES1] : SOURCES1.updates;
}
