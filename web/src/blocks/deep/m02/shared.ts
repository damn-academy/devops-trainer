// Helpers of the module 2 lessons. The look and diagram helpers of module 1
// know only module 1's visuals, so module 2 has its own over M02_VISUALS;
// everything else is reused from ../shared.

import type { Bi } from '../../../core/i18n';
import type { ExplainerSection, Section } from '../../../core/types';
import { M02_VISUALS } from './visuals';

export { mcq, options, quiz, step, text } from '../shared';

const KNOWN = new Set(M02_VISUALS.map((e) => e.id));

/**
 * A living model with the text before it (what situation it shows, where to
 * start) and its "how to use" panel. Every model of the module has both.
 */
export function look(id: string, intro: Bi, howto: Bi, params?: ExplainerSection['params'], key = 'look'): Section[] {
  if (!KNOWN.has(id)) throw new Error(`look: ${id} is not a module 2 visual`);
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto, ...(params ? { params } : {}) },
  ];
}

/**
 * A structural diagram (deep.d.*) as detail material under «Подробнее»: never the first picture
 * of a lesson, always with a text before it and a "how to use" panel.
 */
export function detail(id: string, intro: Bi, howto: Bi): Section[] {
  if (!KNOWN.has(id)) throw new Error(`detail: ${id} is not a module 2 visual`);
  const key = `d-${id.slice(7)}`;
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro, detail: true },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto, detail: true },
  ];
}

