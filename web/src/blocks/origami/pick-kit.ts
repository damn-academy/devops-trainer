// Picture questions of the origami course: helpers that build `fold.pick`
// sections for lessons and `fold.pick` tasks for module exams. A question
// shows pictures drawn by the fold engine (a step of a model's diagram, the
// paper after N steps, the result of a few ops), so what the learner chooses
// among is the same drawing the course folds with, never a description of
// one. The questions come after the learner has done the thing they ask
// about: in a lesson they sit at the `exit` step, after the guided task, the
// player and the practice on real paper.

import type { Bi } from '../../core/i18n';
import type { ConceptId, WidgetSection } from '../../core/types';
import { shuffle } from '../../engine/quiz/shuffle';
import type { Op } from '../../engine/fold/types';
import type { Pic, PickOption, PickProps } from '../../engine/fold/widgets/pick';
import type { FoldTask } from './exams/types';

export type { Pic, PickOption };

/** The diagram of step `step` (1-based) of a model, as the course draws it. */
export const dia = (model: string, step: number | 'last'): Pic => ({ model, step, as: 'diagram' });
/** The paper after `step` steps of a model (0 the flat sheet, 'last' the finished model). */
export const after = (model: string, step: number | 'last'): Pic => ({ model, step, as: 'state' });
/** The paper after a list of ops (white side up by default), folded, opened out, seen from behind, or the last op as a diagram. */
export const ops = (list: Op[], as: 'diagram' | 'state' | 'unfolded' | 'behind' = 'state', paper?: { front?: string; back?: string }): Pic =>
  ({ ops: list, as, ...(paper ? { paper } : {}) }) as Pic;

/** A right option. */
export const yes = (o: { pic?: Pic; text?: Bi }, why: Bi): PickOption => ({ ...o, correct: true, why });
/** A wrong option; `why` says what the picture or sentence gets wrong. */
export const no = (o: { pic?: Pic; text?: Bi }, why: Bi): PickOption => ({ ...o, why });

/**
 * The options in the order that lands the right one on slot n % k of the n-th
 * question once the widget shuffles them by id, so the answers spread over
 * every slot (the same rule as `mcq` in m01/kit.ts).
 */
let count = 0;
function balanced(id: string, options: PickOption[]): PickOption[] {
  const target = count++ % options.length;
  const right = options.find((o) => o.correct);
  if (!right) throw new Error(`fold.pick ${id}: no right option`);
  const rest = options.filter((o) => o !== right);
  for (let k = 0; k < options.length; k++) {
    const list: PickOption[] = [...rest.slice(0, k), right, ...rest.slice(k)];
    const slots: number[] = shuffle<number>(list.map((_o: PickOption, i: number) => i), id);
    if (list[slots[target]!] === right) return list;
  }
  return options;
}

export interface PickSpec {
  prompt: Bi;
  figure?: Pic;
  options: PickOption[];
  explain?: Bi;
}

export const pickProps = (id: string, s: PickSpec): PickProps => ({
  id,
  prompt: s.prompt,
  ...(s.figure ? { figure: s.figure } : {}),
  options: balanced(id, s.options),
  ...(s.explain ? { explain: s.explain } : {}),
});

/** A picture question in a lesson; it stands at the exit step unless told otherwise. */
export const pick = (id: string, s: PickSpec, step: 'try' | 'exit' = 'exit'): WidgetSection => ({
  id,
  kind: 'widget',
  widget: 'fold.pick',
  step,
  props: pickProps(id, s),
});

const ANSWER_ONCE: Bi = { ru: 'Выберите ответ: засчитывается первый выбранный вариант.', en: 'Choose your answer: the first option you pick counts.' };

/** A picture question as a module exam task (mounted by the exam board, exams/board.ts). */
export const pickTask = (
  id: string,
  t: { weight: number; pool?: string; critical?: boolean; title: Bi; goal: Bi; concepts: ConceptId[] } & PickSpec,
): FoldTask => {
  const { weight, pool, critical, title, goal, concepts, ...spec } = t;
  // The card on the board shows the question; the widget under it only asks for the answer.
  const { id: _id, ...props } = pickProps(`${id}.pick`, { ...spec, prompt: ANSWER_ONCE });
  return {
    id,
    weight,
    ...(pool ? { pool } : {}),
    ...(critical ? { critical } : {}),
    title,
    prompt: spec.prompt,
    goal,
    concepts,
    fold: { widget: 'fold.widget', mount: 'fold.pick', props: { ...props, mode: 'exam' } as unknown as Record<string, unknown> },
  };
};
