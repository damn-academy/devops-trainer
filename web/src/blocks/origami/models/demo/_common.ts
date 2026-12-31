// Shared fields of the demo models (not a model file). Demo models are hidden
// from the catalogue: they exercise one engine feature each, for the engine's
// tests and the README, and are folded by the fold test like any model.
import { bi } from '../../../../core/i18n';
import type { CatalogDef, OriginDef, PaperDef } from '../../../../engine/fold/types';

export const DEMO_ORIGIN = (en: string, ru: string): OriginDef => ({ kind: 'traditional', note: bi(ru, en), sources: ['randlett-1961', 'kasahara-omnibus-1988'] });

export const DEMO_PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'printer'] };

export const demoCatalog = (tags: string[], techniques: string[]): CatalogDef => ({ category: 'demo', tags: ['demo', ...tags], sheets: 1, techniques, hidden: true });
