// Every model of the course in one module, for the catalogue: the catalogue
// page and the model pages import it on demand (one chunk, loaded only on
// those pages), the share pages and the tests import it directly. Models,
// bases and units are found anywhere under blocks/origami/models/ (P2
// request 6); a model file exports constants whose `id` starts with
// 'origami.' and that have `steps`. Importing this module registers the
// models for use() (seq.ts), as loadAllModels() in models.ts does.

import { registerModels } from './seq';
import type { ModelDef } from './types';
import { buildIndex, type CatalogEntry } from './catalog';

const files = import.meta.glob<Record<string, unknown>>('../../blocks/origami/models/**/*.ts', { eager: true });

const isModel = (x: unknown): x is ModelDef =>
  !!x && typeof x === 'object' && typeof (x as ModelDef).id === 'string' && (x as ModelDef).id.startsWith('origami.') && Array.isArray((x as ModelDef).steps) && !!(x as ModelDef).catalog;

/** Every model, base and unit, listed or not, in id order. */
export const ALL_MODELS: ModelDef[] = [
  ...new Map(
    Object.values(files)
      .flatMap((mod) => Object.values(mod).filter(isModel))
      .map((m) => [m.id, m] as const),
  ).values(),
].sort((a, b) => a.id.localeCompare(b.id));

registerModels(ALL_MODELS);

/** The catalogue index of the listed models. */
export const CATALOG: CatalogEntry[] = buildIndex(ALL_MODELS);

const BY_ID = new Map(ALL_MODELS.map((m) => [m.id, m]));
const BY_SLUG = new Map(CATALOG.map((e) => [e.slug, e]));

export const modelById = (id: string): ModelDef | undefined => BY_ID.get(id);

/** The listed model of an address name, or undefined. */
export function modelBySlug(slug: string): { entry: CatalogEntry; model: ModelDef } | undefined {
  const entry = BY_SLUG.get(slug);
  const model = entry && BY_ID.get(entry.id);
  return entry && model ? { entry, model } : undefined;
}
