// Shared helpers for the lessons of the course arch.

import { bi, type Bi } from '../../core/i18n';
import type { TextSection } from '../../core/types';

/**
 * The «машина урока» section that opens a module (plan §3, rule 5): a real
 * historical or modern machine on which the module's topic is visible, in a
 * sentence or two. Its prose may name a machine before module 24–26
 * introduces it as a concept; the concept-order check skips it in the
 * glossary scan (order.ts, isStorySection), but links and `uses` still count.
 * Use the id `story`, or `story-<suffix>` when a lesson has several.
 */
export function story(body: Bi, id: `story${'' | `-${string}`}` = 'story'): TextSection {
  return { kind: 'text', id, title: bi('Машина урока', 'The machine of the lesson'), body };
}
