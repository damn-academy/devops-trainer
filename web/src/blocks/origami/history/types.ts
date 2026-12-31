// Types of the «Откуда она» history cards of the origami course (plan §2,
// «Истории моделей»; package P13). A card tells who first described a
// traditional or engineering model, when, and what came of it. Lessons show a
// card where the learner folds the model (historySection), the model page
// shows it under the origin line (historyCardFor), and module 18 tells the
// same events as one story and links every card to the influence map.
//
// The rule of the package is that every claim has a link. A card is
// therefore not free prose: it is a list of facts, and every fact names the
// sources (keys of HISTORY_SOURCES) that support it. The renderer prints each
// fact with its links, and the test fails on a fact without a source.

import type { Bi } from '../../../core/i18n';

/** A stable page that supports a claim. `title` is in the language of the page. */
export interface HistorySource {
  title: string;
  url: string;
  /** Language of the page: it decides in which language list of `Sources` the link goes. */
  lang: 'en' | 'ru' | 'ja' | 'de' | 'es' | 'fr';
  /** The short name printed after a fact: «Метрополитен-музей», «Wikipedia». */
  short: Bi;
}

/** One claim of a card, with the sources that support it. */
export interface HistoryFact {
  text: Bi;
  src: string[];
}

/** A public-domain image from an open collection, stored under web/public/media/origami/history/. */
export interface HistoryImage {
  /** Path under web/public, starting with `media/`. */
  file: string;
  alt: Bi;
  caption: Bi;
  /** The collection page of the original (a key of HISTORY_SOURCES). */
  src: string;
}

export type HistoryKind = 'traditional' | 'mathematical' | 'engineering';

export interface HistoryCard {
  /** `origami.history.<slug>` */
  id: string;
  /** The subject of the card: «Журавль», «Складка Миуры». */
  title: Bi;
  /** The title starts with a proper name and keeps its capital in «Откуда она: …». */
  proper?: boolean;
  kind: HistoryKind;
  /**
   * Model ids and slugs this card belongs to. `historyCardFor` matches a model
   * id exactly, then by its slug (the part after `origami.model.`).
   */
  models: string[];
  /** The earliest dated evidence, for sorting and for the influence map. */
  year: number;
  /** How the date reads on the card: «1797», «не позже 1845 года». */
  when: Bi;
  /** Who and when first described it, and how the model reached us. */
  facts: HistoryFact[];
  /** What came of it. */
  result: HistoryFact;
  image?: HistoryImage;
  /** The node of the influence map this card opens. */
  mapNode?: string;
  /** The module 18 lesson that tells this part of the story at length. */
  lesson?: string;
}
