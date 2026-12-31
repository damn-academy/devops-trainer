// Helpers of the lessons of module 9 (package P5). They follow the helpers of
// module 1 (m01/kit.ts, package P1) so that every module builds its sections
// the same way; module 9 keeps its own copy until the shared kit is merged.

import { shuffle } from '../../../engine/quiz/shuffle';
import { bi, type Bi } from '../../../core/i18n';
import type { ExplainerSection, Level, QuizItem, QuizOption, Section, TextSection, WidgetSection } from '../../../core/types';

export const BLOCK = 'origami';

/** Non-breaking space between a number and its unit. */
export const NB = '\u00a0';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, body: bi(ru, en) });

export const titled = (id: string, title: Bi, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, title, body: bi(ru, en) });

/** The «Как пользоваться» panel of the widget that follows it: instruction, not theory. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

export const callout = (id: string, tone: 'note' | 'why' | 'warn', title: Bi, body: Bi): Section => ({ id, kind: 'callout', tone, title, body, step: 'explain' });

export const explainer = (id: string, name: string, how: Bi, params?: ExplainerSection['params']): ExplainerSection => ({ id, kind: 'explainer', explainer: name, howto: how, step: 'look', ...(params ? { params } : {}) });

const widget = (id: string, name: string, props: unknown, step: WidgetSection['step'], levels?: Level[]): WidgetSection => ({ id, kind: 'widget', widget: name, step, props, ...(levels ? { levels } : {}) });

/** A model in the player: beginners get «Смотреть сборку» open, the other levels the 2D diagram with the button on top. */
export function player(id: string, model: string): Section[] {
  return [
    widget(id, 'fold.player', { model, mode: 'build' }, 'practice', ['beginner']),
    widget(`${id}-d`, 'fold.player', { model, mode: 'diagram' }, 'practice', ['intermediate', 'experienced']),
  ];
}

/** The camera check of a finished model: the reference silhouette over the picture; never graded. */
export const photo = (id: string, model: string): WidgetSection => widget(id, 'fold.photo', { model }, 'practice');

/** Printable diagram sheet of a model. */
export const print = (id: string, model: string): WidgetSection => widget(id, 'fold.print', { model }, 'practice');

/** The 3D view of a model's final shaping: the learner moves the shaped regions by hand (contract §7, shaping). */
export const shape = (id: string, model: string): WidgetSection => widget(id, 'fold.sim', { model, shaping: true }, 'try');

/** Options of a multiple-choice item: the first is correct, the rest carry why they are wrong. */
export function options(right: Bi | [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shuffles options by item id, so the correct
 * option is moved to the source position that lands it on slot n % options
 * of the n-th item, which spreads the answers over every slot.
 */
let mcqCount = 0;
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain?: Bi): QuizItem {
  const target = mcqCount++ % opts.length;
  const right = opts.find((o) => o.correct)!;
  const rest = opts.filter((o) => o !== right);
  let list = opts;
  for (let k = 0; k < opts.length; k++) {
    const order = [...rest.slice(0, k), right, ...rest.slice(k)];
    if (shuffle(order, id).indexOf(right) === target) {
      list = order;
      break;
    }
  }
  return { id, kind: 'mcq', prompt, options: list, concepts, ...(explain ? { explain } : {}) };
}

export const order = (id: string, prompt: Bi, steps: Bi[], concepts: string[], explain?: Bi): QuizItem => ({
  id,
  kind: 'order',
  prompt,
  steps: steps.map((t, i) => ({ id: `s${i + 1}`, text: t })),
  concepts,
  ...(explain ? { explain } : {}),
});

export const match = (id: string, prompt: Bi, pairs: [Bi, Bi][], concepts: string[], explain?: Bi): QuizItem => ({
  id,
  kind: 'match',
  prompt,
  pairs: pairs.map(([l, r], i) => ({ id: `p${i + 1}`, left: l, right: r })),
  concepts,
  ...(explain ? { explain } : {}),
});

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });
