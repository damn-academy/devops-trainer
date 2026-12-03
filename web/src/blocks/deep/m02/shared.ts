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
 * A structural diagram (deep.d.*) as detail material: never the first picture
 * of a lesson, always with a text before it and a "how to use" panel.
 */
export function detail(id: string, intro: Bi, howto: Bi): Section[] {
  if (!KNOWN.has(id)) throw new Error(`detail: ${id} is not a module 2 visual`);
  const key = `d-${id.slice(7)}`;
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto },
  ];
}

/** The last section of a theory lesson: the way to the module practice. */
export function practice(_slug: string): Section {
  return {
    id: 'practice',
    kind: 'callout',
    tone: 'note',
    step: 'review',
    title: { ru: 'Практика модуля', en: 'Module practice' },
    body: {
      ru: 'Задания этого урока вместе с заданиями остальных уроков модуля собраны в [практике модуля 2](#/lesson/deep.m02.practice): там каждый набор запускается на свежем узле Kubernetes, без текста урока вокруг.',
      en: 'This lesson\'s tasks, together with those of the other lessons of the module, are collected in [the module 2 practice](#/lesson/deep.m02.practice): there each set runs on a fresh Kubernetes node, without the lesson text around it.',
    },
  };
}
