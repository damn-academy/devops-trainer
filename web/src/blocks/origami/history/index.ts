// The «Откуда она» history cards of the origami course (package P13).
//
// For other packages:
//   historySection('origami.history.crane')   — the card as a lesson section;
//   historyCardFor(model.id)                  — the card of a model, for the model page;
//   historyBody(card)                         — the card as markdown-lite text;
//   historySources(cardId)                    — the links to add to a lesson's sources.
// A model without a card (no dated record found) gets undefined, and the
// model page shows only its origin line.

import type { Section, Sources } from '../../../core/types';
import { GEOMETRY_CARDS } from './cards-geometry';
import { TRADITIONAL_CARDS } from './cards-traditional';
import { cardSection, cardSourceKeys, sourcesOf } from './render';
import type { HistoryCard } from './types';

export type { HistoryCard, HistoryFact, HistorySource, HistoryImage, HistoryKind } from './types';
export { HISTORY_SOURCES } from './sources';
export { historyBody, historyBodyIn, factText, sourcesOf, cardSourceKeys } from './render';

/** All cards, in the order of their earliest record. */
export const HISTORY_CARDS: HistoryCard[] = [...TRADITIONAL_CARDS, ...GEOMETRY_CARDS].sort((a, b) => a.year - b.year);

const BY_ID = new Map(HISTORY_CARDS.map((c) => [c.id, c]));

export function historyCard(id: string): HistoryCard {
  const c = BY_ID.get(id);
  if (!c) throw new Error(`origami history: no card ${id}`);
  return c;
}

/** The slug of a model id: `origami.model.crane` → `crane`. */
const slugOf = (id: string) => id.replace(/^origami\.model\./, '').replace(/^origami\./, '');

/**
 * The card of a model, by its id. A card lists the model ids and slugs it
 * belongs to; an id matches exactly, a slug matches the part after
 * `origami.model.` (alternatives like `crane.alt-fish` match by their prefix).
 */
export function historyCardFor(modelId: string): HistoryCard | undefined {
  const slug = slugOf(modelId);
  const base = slug.split('.')[0];
  return HISTORY_CARDS.find((c) => c.models.includes(modelId) || c.models.includes(slug) || c.models.includes(base));
}

/** The card as a lesson section titled «Откуда она: …». */
export function historySection(cardId: string, sectionId?: string): Section {
  return cardSection(historyCard(cardId), sectionId);
}

/** The sources a lesson that shows the card must list. */
export function historySources(...cardIds: string[]): Sources {
  return sourcesOf(cardIds.flatMap((id) => cardSourceKeys(historyCard(id))));
}

