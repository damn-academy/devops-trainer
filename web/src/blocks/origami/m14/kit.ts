// Helpers for the lessons of modules 14–16 of the origami course (package
// P10): prose sections, quiz items, the living models of fold.design and the
// fold.player of a catalogue model. Modules 15 and 16 import them from here.

import { shuffle } from '../../../engine/quiz/shuffle';
import { bi, type Bi } from '../../../core/i18n';
import type { CalloutSection, LessonStep, QuizItem, QuizOption, Section, SourceLink, Sources, TextSection, WidgetSection } from '../../../core/types';
import type { DesignProps } from '../../../engine/fold/design/types';

export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });

export const text = (id: string, ru: string, en: string, step: LessonStep = 'explain'): TextSection => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction panel (how to use the model), in UI type. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

export const note = (id: string, ru: string, en: string, step: LessonStep = 'review'): CalloutSection => ({ id, kind: 'callout', tone: 'note', step, body: bi(ru, en) });

/** Secondary material under «Подробнее». */
export const more = (...parts: (Section | Section[])[]): Section[] => parts.flat().map((s) => ({ ...s, detail: true }));

/**
 * A living model of fold.design: the lead's text before it (what it shows,
 * where to start), the how-to panel, then the widget.
 */
export function design(id: string, props: DesignProps, intro: Bi, how: Bi, step: LessonStep = 'look'): Section[] {
  const w: WidgetSection = { id, kind: 'widget', step, widget: 'fold.design', props };
  return [
    { id: `${id}-intro`, kind: 'text', step, body: intro },
    { id: `${id}-how`, kind: 'text', step, role: 'howto', body: how },
    w,
  ];
}

/** The 2D diagram and «Смотреть сборку» of a catalogue model (fold.player of package P0). */
export const player = (id: string, model: string, mode: 'diagram' | 'build' | 'learn' = 'learn'): WidgetSection => ({ id, kind: 'widget', step: 'practice', widget: 'fold.player', props: { model, mode } });

/** Self-check of a real-paper practice step (fold.selfcheck of package P0). */
export const selfcheck = (id: string, model: string): WidgetSection => ({ id, kind: 'widget', step: 'practice', widget: 'fold.selfcheck', props: { model } });

/** A mini-quiz of bank items right after the portion they ask about. */
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** Options of a multiple-choice item: the first is correct, the rest carry «почему нет». */
export function options(right: [Bi, Bi?] | Bi, ...wrong: [Bi, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

export const mcq = (id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain?: Bi): QuizItem => ({ id, kind: 'mcq', prompt, options: opts, concepts, ...(explain ? { explain } : {}) });

export const multi = (id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain?: Bi): QuizItem => ({ id, kind: 'multi', prompt, options: opts, concepts, ...(explain ? { explain } : {}) });

export const order = (id: string, prompt: Bi, steps: [string, Bi][], concepts: string[], explain?: Bi): QuizItem => ({ id, kind: 'order', prompt, steps: steps.map(([sid, t]) => ({ id: sid, text: t })), concepts, ...(explain ? { explain } : {}) });

export const match = (id: string, prompt: Bi, pairs: [string, Bi, Bi][], concepts: string[], explain?: Bi): QuizItem => ({ id, kind: 'match', prompt, pairs: pairs.map(([pid, l, r]) => ({ id: pid, left: l, right: r })), concepts, ...(explain ? { explain } : {}) });

export { bi };

/**
 * Spreads the on-screen slot of the correct option: the quiz shows options
 * in a fixed shuffle seeded by the item id, so with the correct option always
 * written first it would land in the same few slots. This moves it to the
 * source position that the shuffle shows in a slot chosen by the id's hash.
 * Items with several correct options are left as they are.
 */
export function spreadCorrect(items: QuizItem[]): QuizItem[] {
  for (const q of items) {
    if (!('options' in q) || !Array.isArray(q.options) || q.options.filter((o) => o.correct).length !== 1) continue;
    const n = q.options.length;
    let h = 7;
    for (const ch of q.id) h = (h * 131 + ch.charCodeAt(0)) >>> 0;
    const slot = h % n;
    const src = shuffle([...Array(n).keys()], q.id)[slot];
    const c = q.options.findIndex((o) => o.correct);
    [q.options[c], q.options[src]] = [q.options[src], q.options[c]];
  }
  return items;
}
