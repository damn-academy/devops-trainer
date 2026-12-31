// Shared fields of the nine bases (not a model file: no exported ModelDef).
import { bi } from '../../../../core/i18n';
import type { CatalogDef, OriginDef, PaperDef } from '../../../../engine/fold/types';

export const BASE_ORIGIN = (en: string, ru: string): OriginDef => ({
  kind: 'traditional',
  note: bi(ru, en),
  sources: ['randlett-1961', 'kasahara-omnibus-1988'],
});

export const BASE_PAPER: PaperDef = {
  shape: 'square',
  sizeCm: [15, 25],
  front: 'paper.crimson',
  back: 'paper.white',
  kinds: ['kami', 'printer'],
};

export const baseCatalog = (tags: string[], techniques: string[], bases: string[] = []): CatalogDef => ({
  category: 'bases',
  tags: ['base', ...tags],
  sheets: 1,
  techniques,
  bases,
});
