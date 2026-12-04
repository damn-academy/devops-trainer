// The look step of module 10's lessons: the lead's text before a living model
// of this module and the model with its "how to use" panel (the course-wide
// look() in ../shared knows only the module 1 explainers).

import type { Bi } from '../../../core/i18n';
import type { Section } from '../../../core/types';
import { m10Explainers } from './explainers';

const KNOWN = new Set(m10Explainers.map((e) => e.id));

export function look(id: string, intro: Bi, howto: Bi, key = 'look'): Section[] {
  if (!KNOWN.has(id)) throw new Error(`module 10: no living model ${id}`);
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer: id, howto },
  ];
}
