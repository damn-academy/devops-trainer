// Small helpers of the module 8 lessons: text portions, instruction panels,
// widget portions and quiz items with their distractor explanations.

import { bi, type Bi } from '../../../core/i18n';
import type { QuizItem, QuizOption, Section, TextSection } from '../../../core/types';
import type { SolidsProps } from './solids/widget';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, body: bi(ru, en) });

/** An instruction panel (how to use the widget below), in interface type. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'look', role: 'howto', body: bi(ru, en) });

export const solids = (id: string, props: SolidsProps, step: Section['step'] = 'look'): Section => ({ id, kind: 'widget', widget: 'origami.m08.solids', step, props });

/** The 2D diagram and the step-by-step 3D fold of a model (P0's fold.player). */
export const player = (id: string, model: string, mode: 'diagram' | 'build' | 'learn' = 'learn'): Section => ({ id, kind: 'widget', widget: 'fold.player', step: 'practice', props: { model, mode } });

/** The assembly of a modular model, unit by unit (P0's fold.assembly). */
export const assembly = (id: string, model: string): Section => ({ id, kind: 'widget', widget: 'fold.assembly', step: 'practice', props: { model } });

export const more = (...parts: Section[]): Section[] => parts.map((s) => ({ ...s, detail: true }));

export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** Options of a single-answer item: the first is right, every other one carries why it is wrong. */
export function options(right: Bi, ...wrong: [Bi, Bi][]): QuizOption[] {
  return [{ id: 'a', text: right, correct: true }, ...wrong.map(([t, why], i) => ({ id: String.fromCharCode(98 + i), text: t, why }))];
}

export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts: string[], explain?: Bi): QuizItem {
  return { id, kind: 'mcq', prompt, options: opts, concepts, ...(explain ? { explain } : {}) };
}
