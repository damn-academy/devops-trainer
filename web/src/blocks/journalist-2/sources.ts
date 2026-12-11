// Sources of the lessons of course 2 of the journalist profession, by topic:
// each lesson lists what its own text rests on, in English and in Russian.
// Every link was opened and checked on 11.12.2026.

import type { Sources } from '../../core/types';

const s = (title: string, url: string) => ({ title, url });

const SPJ = s('SPJ Code of Ethics', 'https://www.spj.org/spj-code-of-ethics/');
const AP = s('Telling the Story: sources and quotations — AP News Values and Principles', 'https://www.ap.org/about/news-values-and-principles/telling-the-story/');
const SOURCE = s('Source (journalism) — Wikipedia', 'https://en.wikipedia.org/wiki/Source_(journalism)');
const ONA_QUOTES = s('Quotations — ONA Ethics', 'https://ethics.journalists.org/topics/quotations/');
const IJ_THREE = s('Три совета о том, как лучше всего брать новостные интервью — IJNet', 'https://ijnet.org/ru/story/%D1%82%D1%80%D0%B8-%D1%81%D0%BE%D0%B2%D0%B5%D1%82%D0%B0-%D0%BE-%D1%82%D0%BE%D0%BC-%D0%BA%D0%B0%D0%BA-%D0%BB%D1%83%D1%87%D1%88%D0%B5-%D0%B2%D1%81%D0%B5%D0%B3%D0%BE-%D0%B1%D1%80%D0%B0%D1%82%D1%8C-%D0%BD%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D0%BD%D1%8B%D0%B5-%D0%B8%D0%BD%D1%82%D0%B5%D1%80%D0%B2%D1%8C%D1%8E');
const IJ_TWELVE = s('Что стоит и чего не стоит делать, проводя интервью: 12 советов журналистам — IJNet', 'https://ijnet.org/ru/story/%D1%87%D1%82%D0%BE-%D1%81%D1%82%D0%BE%D0%B8%D1%82-%D0%B8-%D1%87%D0%B5%D0%B3%D0%BE-%D0%BD%D0%B5-%D1%81%D1%82%D0%BE%D0%B8%D1%82-%D0%B4%D0%B5%D0%BB%D0%B0%D1%82%D1%8C-%D0%BF%D1%80%D0%BE%D0%B2%D0%BE%D0%B4%D1%8F-%D0%B8%D0%BD%D1%82%D0%B5%D1%80%D0%B2%D1%8C%D1%8E-12-%D1%81%D0%BE%D0%B2%D0%B5%D1%82%D0%BE%D0%B2-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%B0%D0%BC');
const IJ_ANON = s('Что каждый журналист должен знать о работе с анонимными источниками информации — IJNet', 'https://ijnet.org/ru/story/%D1%87%D1%82%D0%BE-%D0%BA%D0%B0%D0%B6%D0%B4%D1%8B%D0%B9-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82-%D0%B4%D0%BE%D0%BB%D0%B6%D0%B5%D0%BD-%D0%B7%D0%BD%D0%B0%D1%82%D1%8C-%D0%BE-%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%B5-%D1%81-%D0%B0%D0%BD%D0%BE%D0%BD%D0%B8%D0%BC%D0%BD%D1%8B%D0%BC%D0%B8-%D0%B8%D1%81%D1%82%D0%BE%D1%87%D0%BD%D0%B8%D0%BA%D0%B0%D0%BC%D0%B8-%D0%B8%D0%BD%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%86%D0%B8%D0%B8');
const UNICEF_RU = s('Руководство для журналистов, освещающих проблемы детей — ЮНИСЕФ', 'https://www.unicef.org/eca/ru/media/ethical-guidelines');

export const SOURCES2 = {
  history: {
    en: [
      s('Inventing the Interview — Michael Schudson, American Heritage', 'https://www.americanheritage.com/inventing-interview'),
      s('An Encounter with an Interviewer — Library of America, Story of the Week', 'https://storyoftheweek.loa.org/2024/11/an-encounter-with-interviewer.html'),
      s('Horace Greeley Interrogates Brigham Young — HistoryNet', 'https://www.historynet.com/horace-greeley-interrogates-brigham-young/'),
      s('Helen Jewett — Wikipedia', 'https://en.wikipedia.org/wiki/Helen_Jewett'),
    ],
    ru: [
      s('Беннетт, Джеймс Гордон (старший) — Википедия', 'https://ru.wikipedia.org/wiki/Беннетт,_Джеймс_Гордон_(старший)'),
      s('Грили, Хорас — Википедия', 'https://ru.wikipedia.org/wiki/Грили,_Хорас'),
      s('New-York Tribune — Википедия', 'https://ru.wikipedia.org/wiki/New-York_Tribune'),
    ],
  },
  map: {
    en: [
      s('Primary source — Wikipedia', 'https://en.wikipedia.org/wiki/Primary_source'),
      s('Verification Handbook — DataJournalism.com', 'https://datajournalism.com/read/handbook/verification-1'),
      SOURCE,
    ],
    ru: [
      s('Как проверять факты: советы для журналистов — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%BF%D1%80%D0%BE%D0%B2%D0%B5%D1%80%D1%8F%D1%82%D1%8C-%D1%84%D0%B0%D0%BA%D1%82%D1%8B-%E2%80%93-%D1%81%D0%BE%D0%B2%D0%B5%D1%82%D1%8B-%D0%B4%D0%BB%D1%8F-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%BE%D0%B2'),
      s('Основы работы с открытыми источниками для журналистов — IJNet', 'https://ijnet.org/ru/story/%D0%BE%D1%81%D0%BD%D0%BE%D0%B2%D1%8B-%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D1%8B-%D1%81-%D0%BE%D1%82%D0%BA%D1%80%D1%8B%D1%82%D1%8B%D0%BC%D0%B8-%D0%B8%D1%81%D1%82%D0%BE%D1%87%D0%BD%D0%B8%D0%BA%D0%B0%D0%BC%D0%B8-%D0%B4%D0%BB%D1%8F-%D0%B6%D1%83%D1%80%D0%BD%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%BE%D0%B2'),
    ],
  },
  terms: {
    en: [
      SOURCE,
      s('News embargo — Wikipedia', 'https://en.wikipedia.org/wiki/News_embargo'),
      s('Interviewing ‘off the record’ — Media Helping Media', 'https://mediahelpingmedia.org/basics/interviewing-off-the-record/'),
      s('Using Confidential Sources — RTDNA', 'https://www.rtdna.org/using-confidential-sources'),
    ],
    ru: [IJ_THREE, IJ_ANON],
  },
  questions: {
    en: [
      s('Open-ended question — Wikipedia', 'https://en.wikipedia.org/wiki/Open-ended_question'),
      s('Leading question — Wikipedia', 'https://en.wikipedia.org/wiki/Leading_question'),
      s('Double-barreled question — Wikipedia', 'https://en.wikipedia.org/wiki/Double-barreled_question'),
    ],
    ru: [IJ_THREE, IJ_TWELVE],
  },
  evasive: {
    en: [
      s('Guidance: Right of Reply — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidance/right-of-reply'),
      s('Right of reply — Wikipedia', 'https://en.wikipedia.org/wiki/Right_of_reply'),
      s('Advice for Doing Difficult Interviews — IJNet', 'https://ijnet.org/en/story/advice-doing-difficult-interviews'),
    ],
    ru: [IJ_TWELVE, IJ_THREE],
  },
  vulnerable: {
    en: [
      s('Ethical reporting guidelines — UNICEF', 'https://www.unicef.org/media/reporting-guidelines'),
      s('Children and Young People as Contributors — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidelines/children-and-young-people-as-contributors'),
      s('Guidance: Anonymity, including jigsaw identification — BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidance/anonymity'),
      s('Trauma-informed journalism: What it is and why it’s important — The Journalist’s Resource', 'https://journalistsresource.org/home/trauma-informed-journalism-explainer/'),
    ],
    ru: [
      UNICEF_RU,
      s('Как проводить интервью с жертвами травмирующих событий — IJNet', 'https://ijnet.org/ru/story/%D0%BA%D0%B0%D0%BA-%D0%BF%D1%80%D0%BE%D0%B2%D0%BE%D0%B4%D0%B8%D1%82%D1%8C-%D0%B8%D0%BD%D1%82%D0%B5%D1%80%D0%B2%D1%8C%D1%8E-%D1%81-%D0%B6%D0%B5%D1%80%D1%82%D0%B2%D0%B0%D0%BC%D0%B8-%D1%82%D1%80%D0%B0%D0%B2%D0%BC%D0%B8%D1%80%D1%83%D1%8E%D1%89%D0%B8%D1%85-%D1%81%D0%BE%D0%B1%D1%8B%D1%82%D0%B8%D0%B9'),
    ],
  },
  transcript: {
    en: [AP, ONA_QUOTES],
    ru: [
      s('Цитата — Википедия', 'https://ru.wikipedia.org/wiki/Цитата'),
      s('Многоточие — Википедия', 'https://ru.wikipedia.org/wiki/Многоточие'),
    ],
  },
  test: {
    en: [SPJ, AP, s('BBC Editorial Guidelines', 'https://www.bbc.com/editorialguidelines/guidelines')],
    ru: [IJ_TWELVE, UNICEF_RU, s('Журналистские этика и стандарты — Википедия', 'https://ru.wikipedia.org/wiki/Журналистские_этика_и_стандарты')],
  },
} satisfies Record<string, Sources>;
