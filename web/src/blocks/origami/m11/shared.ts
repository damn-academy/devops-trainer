// Helpers for the lessons of module 11 «Криволинейные складки» of the origami
// course (package P8): prose sections, the how-to panel of a living model,
// the engine widgets (fold.player, fold.sim, fold.selfcheck, fold.photo) and
// quiz items. Kept inside m11 so the module does not depend on files of other
// packages.

import { bi, type Bi } from '../../../core/i18n';
import type { CalloutSection, LessonStep, QuizItem, QuizOption, SourceLink, Sources, TextSection, WidgetSection } from '../../../core/types';

export { bi };

/** Both source lists; the Russian list reuses the English one when no Russian source exists. */
export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });

/** Lesson prose. */
export const text = (id: string, step: LessonStep, ru: string, en: string, title?: Bi): TextSection => ({
  id,
  kind: 'text',
  step,
  body: bi(ru, en),
  ...(title ? { title } : {}),
});

/** The instruction panel placed right before a living model, in UI type. */
export const howto = (id: string, ru: string, en: string, step: LessonStep = 'look'): TextSection => ({ id, kind: 'text', step, role: 'howto', body: bi(ru, en) });

export const note = (id: string, step: LessonStep, ru: string, en: string, title?: Bi): CalloutSection => ({
  id,
  kind: 'callout',
  tone: 'note',
  step,
  body: bi(ru, en),
  ...(title ? { title } : {}),
});

export const widget = (id: string, step: LessonStep, name: string, props: unknown): WidgetSection => ({ id, kind: 'widget', step, widget: name, props });

/** The 2D diagram and «Смотреть сборку» of a catalogue model with the self-check after each step. */
export const player = (id: string, model: string): WidgetSection => widget(id, 'practice', 'fold.player', { model, mode: 'learn' });
/** «Ваша модель выглядит так?» for the final state of a model. */
export const selfcheck = (id: string, model: string): WidgetSection => widget(id, 'practice', 'fold.selfcheck', { model });
/** The camera with the reference silhouette and the optional review by the learner's own AI. */
export const photo = (id: string, model: string): WidgetSection => widget(id, 'practice', 'fold.photo', { model });

/** Options of a single-choice item: the first is correct, every wrong one carries its «why». */
export function options(right: Bi | [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/** One option of a multiple-choice item. A wrong option must carry `why`. */
export const opt = (id: string, correct: boolean, text: Bi, why: Bi): QuizOption => ({ id, text, why, ...(correct ? { correct } : {}) });

export const mcq = (id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain: Bi): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, concepts, explain });

export const multi = (id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain: Bi): QuizItem => ({ id, kind: 'multi', prompt, options: opts, concepts, explain });

export const match = (id: string, prompt: Bi, pairs: [string, Bi, Bi][], concepts: string[], explain: Bi): QuizItem => ({
  id,
  kind: 'match',
  prompt,
  pairs: pairs.map(([pid, left, right]) => ({ id: pid, left, right })),
  concepts,
  explain,
});

export const order = (id: string, prompt: Bi, steps: [string, Bi][], concepts: string[], explain: Bi): QuizItem => ({
  id,
  kind: 'order',
  prompt,
  steps: steps.map(([sid, t]) => ({ id: sid, text: t })),
  concepts,
  explain,
});
