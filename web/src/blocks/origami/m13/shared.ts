// Section builders of module 13: theory text, the instruction panel, the
// construction widget and quiz items. Kept small and local so the module
// does not depend on another course's helpers.

import { bi, type Bi } from '../../../core/i18n';
import type { ExplainerSection, Level, QuizItem, QuizOption, Section, TextSection } from '../../../core/types';
import type { ConstructTaskDef, Op } from './construct-types';

export const txt = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: Bi): TextSection => ({ id, kind: 'text', step, body: bi(ru, en), ...(title ? { title } : {}) });

export const more = (id: string, ru: string, en: string, title?: Bi): TextSection => ({ ...txt(id, ru, en, 'explain', title), detail: true });

export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** The construction widget with one task or a series. */
export function construct(id: string, tasks: ConstructTaskDef[], levels?: Level[]): Section {
  return { id, kind: 'widget', step: 'practice', widget: 'fold.construct', props: tasks.length === 1 ? { task: tasks[0] } : { tasks }, ...(levels ? { levels } : {}) };
}

/** The free playground: every operation on a blank sheet, no goal. */
export function playground(id: string, ops?: Op[]): Section {
  return { id, kind: 'widget', step: 'try', widget: 'fold.construct', props: { free: true, ...(ops ? { ops } : {}) } };
}

export function explainer(id: string, explainerId: string, howtoText: Bi, caption: Bi, params?: ExplainerSection['params']): ExplainerSection {
  return { id, kind: 'explainer', step: 'look', explainer: explainerId, howto: howtoText, caption, ...(params ? { params } : {}) };
}

export const quiz = (id: string, items: (QuizItem | string)[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** Options of a multiple-choice item: the first is correct, every wrong one carries its «why not». */
export function opts(right: Bi, ...wrong: [Bi, Bi][]): QuizOption[] {
  return [{ id: 'a', text: right, correct: true }, ...wrong.map(([text, why], i) => ({ id: String.fromCharCode(98 + i), text, why }))];
}

/** A multiple-choice item; the right option is moved to a position that depends on the id, so it is not always first. */
export function mcq(id: string, prompt: Bi, options: QuizOption[], concepts: string[], explain?: Bi): QuizItem {
  const h = [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const k = h % options.length;
  const right = options[0];
  const ordered = [...options.slice(1, k + 1), right, ...options.slice(k + 1)];
  return { id, kind: 'mcq', prompt, options: ordered, concepts, ...(explain ? { explain } : {}) };
}
