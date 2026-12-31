// Helpers of the module-3 lessons of the origami course. The practice runs in
// the fold widgets of the course engine (engine/fold, contract
// arts/origami/FOLD-ENGINE.md): `fold.player` shows a model as a 2D diagram
// and as the 3D step-by-step fold «Смотреть сборку», `fold.assembly` puts
// modular units together, `fold.task` is a virtual fold checked by the state
// of the paper, `fold.predict` asks for the next state, `fold.photo` holds a
// reference silhouette over the camera picture of the learner's own model.
// Every widget gets its intro before it, a how-to panel and a caption after it.

import { bi, type Bi } from '../../../core/i18n';
import type { QuizOption, QuizItem, Section } from '../../../core/types';
import { shuffle } from '../../../engine/quiz/shuffle';

export const text = (id: string, ru: string, en: string, step: 'hook' | 'explain' | 'look' | 'review' | 'practice' = 'explain'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction for the learner (what to press, what to look at), in the UI type. */
export const howto = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** Secondary prose under «Подробнее». */
export const detail = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'explain', detail: true, body: bi(ru, en) });

/** A fold widget with its intro before it, its how-to panel and its caption after it. */
export function widget(key: string, widgetId: string, props: Record<string, unknown>, intro: Bi, how: Bi, caption: Bi, o: { step?: 'look' | 'try' | 'practice'; detail?: boolean } = {}): Section[] {
  const d = o.detail ? { detail: true } : {};
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro, ...d },
    { id: `${key}-how`, kind: 'text', step: 'try', role: 'howto', body: how, ...d },
    { id: key, kind: 'widget', step: o.step ?? 'look', widget: widgetId, props, ...d },
    { id: `${key}-after`, kind: 'text', step: 'explain', body: caption, ...d },
  ];
}

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

export function options(right: [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  return [{ id: 'a', text: right[0], correct: true, why: right[1] }, ...wrong.map(([t, w], i) => ({ id: String.fromCharCode(98 + i), text: t, why: w }))];
}

// The quiz shuffles options by the item id; the source order is arranged so
// that the correct option lands in a different on-screen slot from item to item.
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
