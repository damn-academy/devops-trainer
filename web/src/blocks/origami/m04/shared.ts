// Helpers of the module-4 lessons «Новогодняя мастерская». The practice of
// the module runs in the fold widgets of the engine (FOLD-ENGINE.md §7–8):
// the player with «Смотреть сборку», virtual folding checked by the state of
// the paper, the choice of the next state, the modular assembly and the photo
// check of a real model. Every widget comes with the text before it, the
// how-to panel and the caption after it (STYLE-RU.md, «Интерактивные
// объяснения»).

import { bi, type Bi } from '../../../core/i18n';
import type { QuizItem, QuizOption, Section } from '../../../core/types';
import { shuffle } from '../../../engine/quiz/shuffle';

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' = 'explain'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });

/** How to use a widget: rendered as an instruction panel in the UI type. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** Secondary material under «Подробнее». */
export const more = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'explain', detail: true, body: bi(ru, en) });

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

export type FoldWidget = 'fold.player' | 'fold.assembly' | 'fold.task' | 'fold.predict' | 'fold.photo';

/**
 * A fold widget with its context: the text before it (what it shows and
 * why), the how-to panel (what to press and what to watch) and the caption
 * after it (from the model to the real paper).
 */
export function widget(key: string, w: FoldWidget, props: Record<string, unknown>, intro: Bi, how: Bi, caption: Bi, step: 'look' | 'try' | 'practice' = 'try'): Section[] {
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: `${key}-how`, kind: 'text', step: 'try', role: 'howto', body: how },
    { id: key, kind: 'widget', step, widget: w, props },
    { id: `${key}-after`, kind: 'text', step: 'explain', body: caption },
  ];
}

/** The model player in diagram mode with «Смотреть сборку»; `id` is the model slug. */
export const model = (slug: string, extra: Record<string, unknown> = {}) => ({ model: `origami.model.${slug}`, ...extra });

/** Options of a multiple-choice item: the first is correct, the rest carry the «почему нет». */
export function options(right: Bi | [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/** A single-answer item; the correct option is spread over the on-screen slots as in the deep course. */
let mcqCount = 0;
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts?: string[], explain?: Bi): QuizItem {
  const target = mcqCount++ % opts.length;
  const right = opts.find((o) => o.correct)!;
  const rest = opts.filter((o) => o !== right);
  let ordered = opts;
  for (let k = 0; k < opts.length; k++) {
    const order = [...rest.slice(0, k), right, ...rest.slice(k)];
    if (shuffle(order, id).indexOf(right) === target) {
      ordered = order;
      break;
    }
  }
  return { id, kind: 'mcq', prompt, options: ordered, ...(concepts ? { concepts } : {}), ...(explain ? { explain } : {}) };
}
