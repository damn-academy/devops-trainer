// Helpers of the lessons of modules 1 and 2 of the origami course (package
// P1). The fold widgets are those of the engine contract
// (arts/origami/FOLD-ENGINE.md §7–§8): fold.player shows a model as a 2D
// diagram and «Смотреть сборку», fold.selfcheck asks «Ваша модель выглядит
// так?» after a step, fold.task is virtual folding checked by the state of
// the paper, fold.predict asks for the next state, fold.photo overlays the
// reference on the camera picture.

import { shuffle } from '../../../engine/quiz/shuffle';
import { bi, type Bi } from '../../../core/i18n';
import type { Level, QuizItem, QuizOption, Section, TextSection, WidgetSection } from '../../../core/types';

export const BLOCK = 'origami';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, body: bi(ru, en) });

export const titled = (id: string, title: Bi, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, title, body: bi(ru, en) });

/** The «Как пользоваться» panel of the widget that follows it: instruction, not theory. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

const widget = (id: string, name: string, props: unknown, step: WidgetSection['step'], levels?: Level[]): WidgetSection => ({ id, kind: 'widget', widget: name, step, props, ...(levels ? { levels } : {}) });

/**
 * A model in the player. Beginners get «Смотреть сборку» open (mode 'build'),
 * the other levels the 2D diagram with the button on top (plan §3).
 */
export function player(id: string, model: string, o: { start?: number; alternative?: string } = {}): Section[] {
  const p = { model, ...(o.start !== undefined ? { start: o.start } : {}), ...(o.alternative ? { alternative: o.alternative } : {}) };
  return [
    widget(id, 'fold.player', { ...p, mode: 'build' }, 'practice', ['beginner']),
    widget(`${id}-d`, 'fold.player', { ...p, mode: 'diagram' }, 'practice', ['intermediate', 'experienced']),
  ];
}

/** A player in learn mode: the lesson walks through the steps with the learner, self-check after each. */
export const learn = (id: string, model: string, start?: number): WidgetSection => widget(id, 'fold.player', { model, mode: 'learn', ...(start !== undefined ? { start } : {}) }, 'practice');

/** Virtual folding checked by the state of the paper (contract §8.1): any sequence that reaches the goal counts. */
export const task = (id: string, props: { start: 'square' | { model: string; step: number }; goal: { model: string; step: number } | { creases: string[] }; accept?: string; prompt: Bi; hints?: Bi[] }): WidgetSection =>
  widget(id, 'fold.task', props, 'try');

/** A free sheet for the first lesson: drag a corner, see valley or mountain and the crease it leaves. */
export const sheet = (id: string, props: { start: 'square'; free: true; show?: string[] }): WidgetSection => widget(id, 'fold.task', props, 'look');

/** Choose the next state of a model's step among engine renders (the step's mistakes are the wrong options). */
export const predict = (id: string, model: string, step: number, prompt: Bi): WidgetSection => widget(id, 'fold.predict', { model, step, prompt }, 'try');

/** The camera check of a finished model: the reference silhouette over the picture; never graded. */
export const photo = (id: string, model: string): WidgetSection => widget(id, 'fold.photo', { model }, 'practice');

/** Printable diagram sheet of a model. */
export const print = (id: string, model: string): WidgetSection => widget(id, 'fold.print', { model }, 'practice');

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

export const callout = (id: string, tone: 'note' | 'why' | 'warn', title: Bi, body: Bi): Section => ({ id, kind: 'callout', tone, title, body, step: 'explain' });

/** Non-breaking space between a number and its unit. */
export const NB = '\u00a0';
