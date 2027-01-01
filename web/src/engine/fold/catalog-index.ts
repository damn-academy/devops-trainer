// The catalogue for the browser: the cards come from the generated index
// (catalog-index.gen.ts), so the catalogue page downloads no model file until a
// card's picture scrolls into view, and a model page loads only its own model
// and the models it needs. catalog-data.ts, which imports every model file,
// serves the share pages and the tests.

import type { CatalogEntry } from './catalog';
import { CATALOG_INDEX } from './catalog-index.gen';
import { loadModel } from './models';
import type { ModelDef } from './types';

/** The catalogue index of the listed models. */
export const CATALOG: CatalogEntry[] = CATALOG_INDEX;

const BY_SLUG = new Map(CATALOG.map((e) => [e.slug, e]));

/** The listed model of an address name with its card, or undefined. */
export async function modelBySlug(slug: string): Promise<{ entry: CatalogEntry; model: ModelDef } | undefined> {
  const entry = BY_SLUG.get(slug);
  const model = entry && (await loadModel(entry.id));
  return entry && model ? { entry, model } : undefined;
}
