// Helpers of the lessons of module 10 «Тесселяции» (package P8). The fold
// widgets are those of the engine contract (arts/origami/FOLD-ENGINE.md §7–§8):
// fold.player shows a model as a 2D diagram and «Смотреть сборку» (mode
// 'learn' walks through the steps with a self-check after each),
// fold.selfcheck asks «Ваша модель выглядит так?», fold.photo overlays the
// reference on the camera picture, fold.sim bends a whole crease pattern with
// the solver, fold.cp is a crease-pattern task. The module's own living models
// are registered in ./widgets.

import { shuffle } from '../../../engine/quiz/shuffle';
import { bi, type Bi } from '../../../core/i18n';
import type { CalloutSection, ConceptId, LessonStep, QuizItem, QuizOption, Section, TextSection, WidgetSection } from '../../../core/types';

export const BLOCK = 'origami';

/** Non-breaking space between a number and its unit. */
export const NB = '\u00a0';

/** Model id from its slug. */
export const model = (slug: string): string => `origami.model.${slug}`;

export const text = (id: string, step: LessonStep, ru: string, en: string, title?: Bi): TextSection => ({ id, kind: 'text', step, body: bi(ru, en), ...(title ? { title } : {}) });

/** The «Как пользоваться» panel of the widget that follows it: instruction, not theory. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

export const widget = (id: string, step: LessonStep, name: string, props: unknown, detail?: boolean): WidgetSection => ({ id, kind: 'widget', step, widget: name, props, ...(detail ? { detail } : {}) });

/** A model in the player in learn mode: steps one by one, with the self-check after each step. */
export const learn = (id: string, slug: string, detail?: boolean): WidgetSection => widget(id, 'practice', 'fold.player', { model: model(slug), mode: 'learn' }, detail);

/** «Ваша модель выглядит так?» on the finished model. Stored as an event, never graded. */
export const selfcheck = (id: string, slug: string, detail?: boolean): WidgetSection => widget(id, 'practice', 'fold.selfcheck', { model: model(slug) }, detail);

/** The camera check of a finished model: the reference silhouette over the picture; never graded. */
export const photo = (id: string, slug: string, detail?: boolean): WidgetSection => widget(id, 'practice', 'fold.photo', { model: model(slug) }, detail);

/** The full set for one real-paper model: player, self-check of the result, photo. */
export const paperModel = (id: string, slug: string, detail?: boolean): Section[] => [learn(`${id}-player`, slug, detail), selfcheck(`${id}-check`, slug, detail), photo(`${id}-photo`, slug, detail)];

export const quiz = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'exit', items: items.map((q) => q.id) });

export const callout = (id: string, tone: CalloutSection['tone'], title: Bi, body: Bi, step: LessonStep = 'explain'): CalloutSection => ({ id, kind: 'callout', tone, title, body, step });

/** Options of a single-choice item: the first is correct (with its why), the rest carry why they are wrong. */
export function options(right: [Bi, Bi], ...wrong: [Bi, Bi][]): QuizOption[] {
  return [{ id: 'a', text: right[0], correct: true, why: right[1] }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shuffles options by item id, so the correct
 * option is moved to the source position that lands it on slot n % options of
 * the n-th item of this module, which spreads the answers over every slot.
 */
let mcqCount = 0;
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts: ConceptId[], explain: Bi): QuizItem {
  const target = mcqCount++ % opts.length;
  const right = opts.find((o) => o.correct);
  if (!right) throw new Error(`${id}: no correct option`);
  const rest = opts.filter((o) => o !== right);
  let list = opts;
  for (let k = 0; k < opts.length; k++) {
    const order = [...rest.slice(0, k), right, ...rest.slice(k)];
    if (shuffle(order, id).indexOf(right) === target) {
      list = order;
      break;
    }
  }
  return { id, kind: 'mcq', prompt, options: list, concepts, explain };
}

/** A several-answer item: options marked correct must all be chosen; every option explains itself. */
export function multi(id: string, prompt: Bi, opts: { text: Bi; correct?: boolean; why: Bi }[], concepts: ConceptId[], explain: Bi): QuizItem {
  return {
    id,
    kind: 'multi',
    prompt,
    options: opts.map((o, i) => ({ id: String.fromCharCode(97 + i), text: o.text, why: o.why, ...(o.correct ? { correct: true } : {}) })),
    concepts,
    explain,
  };
}

export const order = (id: string, prompt: Bi, steps: Bi[], concepts: ConceptId[], explain: Bi): QuizItem => ({
  id,
  kind: 'order',
  prompt,
  steps: steps.map((t, i) => ({ id: `s${i + 1}`, text: t })),
  concepts,
  explain,
});

export const match = (id: string, prompt: Bi, pairs: [Bi, Bi][], concepts: ConceptId[], explain: Bi): QuizItem => ({
  id,
  kind: 'match',
  prompt,
  pairs: pairs.map(([l, r], i) => ({ id: `p${i + 1}`, left: l, right: r })),
  concepts,
  explain,
});
