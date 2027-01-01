// Helpers of the module 2 lessons: text sections, the «how to use» panel,
// living models of the deep kit registered as arch explainers, the
// breadboard widget and calculation items whose answer is a number with a
// tolerance (engine/mathcheck: a comma or a point, SI prefixes are not
// needed because the prompt names the unit).

import { bi, type Bi } from '../../../core/i18n';
import type { ExplainerReg, MathItem, QuizItem, QuizOption, Section, TextSection } from '../../../core/types';
import { shuffle } from '../../../engine/quiz/shuffle';
import { mountScene, type Scene } from '../../deep/explainers/kit';
import type { BreadboardProps } from '../../../engine/semi/breadboard';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: Bi): TextSection =>
  ({ id, kind: 'text', step, body: bi(ru, en), ...(step === 'practice' ? { lead: true } : {}), ...(title ? { title } : {}) });

export const howto = (id: string, ru: string, en: string): TextSection =>
  ({ id, kind: 'text', role: 'howto', title: bi('Как пользоваться', 'How to use it'), body: bi(ru, en) });

export const more = (...parts: Section[]): Section[] => parts.map((s) => ({ ...s, detail: true }));

export const ex = (id: string, explainer: string, o: { howto?: Bi; caption?: Bi; step?: Section['step'] } = {}): Section =>
  ({ id, kind: 'explainer', step: o.step ?? 'look', explainer, ...(o.howto ? { howto: o.howto } : {}), ...(o.caption ? { caption: o.caption } : {}) });

export const quiz = (id: string, items: string[], step: Section['step'] = 'try', title?: Bi): Section => ({ id, kind: 'quiz', step, items, ...(title ? { title } : {}) });

export const board = (id: string, props: BreadboardProps, step: Section['step'] = 'practice'): Section => ({ id, kind: 'widget', step, widget: 'semi.breadboard', props });

/** A living scene of the deep kit as an explainer of this course. */
export function scene<S>(sc: Scene<S>, concepts?: string[]): ExplainerReg {
  return { id: sc.id, title: sc.title, block: 'arch', summary: sc.summary, ...(concepts ? { concepts } : {}), mount: (el, ctx) => mountScene(sc, el, ctx) };
}

/** Options of a single-answer item: the first is correct, the rest carry why they are wrong. */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [txt, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: txt, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shows options in a deterministic shuffle keyed by the item id
 * (engine/quiz/shuffle.ts); `slot` puts the correct option on that place of the screen, so the
 * module spreads right answers over all places instead of leaving it to the shuffle.
 */
export function mcq(id: string, prompt: Bi, opts: QuizOption[], extra: { explain?: Bi; concepts?: string[]; key?: boolean; slot?: number } = {}): QuizItem {
  const { slot, ...rest } = extra;
  let options = opts;
  if (slot !== undefined) {
    const right = opts.find((o) => o.correct)!;
    const wrong = opts.filter((o) => !o.correct);
    for (let k = 0; k < opts.length; k++) {
      const order = [...wrong.slice(0, k), right, ...wrong.slice(k)];
      if (shuffle(order, id).findIndex((o) => o.correct) === slot) { options = order; break; }
    }
  }
  return { id, kind: 'mcq', prompt, options, ...rest };
}

/**
 * A calculation: the learner types a number in the unit the prompt names, with a comma or a point.
 * `value` is the reference, `rel` the relative tolerance (2 % by default).
 */
export function calc(id: string, prompt: Bi, value: number, o: { rel?: number; hints?: Bi[]; mistakes?: { answer: number; why: Bi }[]; explain?: Bi; concepts?: string[]; key?: boolean } = {}): MathItem {
  return {
    id,
    kind: 'math',
    prompt,
    spec: {
      type: 'number',
      value: String(Number(value.toPrecision(10))),
      tol: { rel: o.rel ?? 0.02 },
      ...(o.hints ? { hints: o.hints } : {}),
      ...(o.mistakes ? { mistakes: o.mistakes.map((m, k) => ({ id: `m${k}`, answer: String(Number(m.answer.toPrecision(10))), why: m.why })) } : {}),
    },
    ...(o.explain ? { explain: o.explain } : {}),
    ...(o.concepts ? { concepts: o.concepts } : {}),
    ...(o.key ? { key: true } : {}),
  };
}
