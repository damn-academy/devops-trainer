// Builders shared by the exams and the level checks: the exam models' roles,
// fold tasks over them and quiz items in the platform's shape.

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId, McqItem, QuizOption } from '../../../core/types';
import { EXAM_ROLES } from '../models/exam/roles';
import type { FoldTask } from './types';

export const M = (slug: string) => `origami.model.exam-${slug}`;

function roles(slug: string) {
  const r = EXAM_ROLES[M(slug)];
  if (!r) throw new Error(`exam model ${M(slug)} has no roles`);
  return r;
}

/** The first state of the «three steps in a row» stretch of an exam model. */
export function predictFrom(slug: string): number {
  const k = roles(slug).predict3;
  if (k === undefined) throw new Error(`exam model ${M(slug)} has no predict3 role`);
  return k;
}

/** The start and goal states of a model's key composite step (inside reverse, petal, squash …). */
export function technique(slug: string, op: string): { start: number; goal: number } {
  const t = roles(slug).technique?.find((x) => x.op === op);
  if (!t) throw new Error(`exam model ${M(slug)} has no ${op} technique role`);
  return t;
}

/** A virtual folding exercise of a model (its n-th `task` role). */
export function exercise(slug: string, n = 0): { start: number; goal: number } {
  const t = roles(slug).task?.[n];
  if (!t) throw new Error(`exam model ${M(slug)} has no task role ${n}`);
  return t;
}

type Base = Pick<FoldTask, 'id' | 'weight' | 'critical' | 'beyond' | 'pool'>;

/** «Predict three steps in a row» on an exam model. */
export function predictTask(base: Base, slug: string, name: Bi, concepts: ConceptId[]): FoldTask {
  return {
    ...base,
    title: bi(`Три шага схемы: ${name.ru}`, `Three steps of a diagram: ${name.en}`),
    prompt: bi(
      `Перед вами схема модели «${name.ru}», которой нет в курсе. Посмотрите на состояние бумаги и на значки следующего шага, затем выберите, как будет выглядеть бумага после этого шага. Так нужно предсказать три шага подряд; засчитывается первый выбранный ответ на каждом шаге, а задание считается выполненным, когда верны все три.`,
      `This is the diagram of a model the course does not teach, “${name.en}”. Look at the state of the paper and the symbols of the next step, then choose how the paper will look after that step. Predict three steps in a row this way; the first answer chosen at each step counts, and the task is done when all three are right.`,
    ),
    goal: bi('Все три шага предсказаны верно с первого ответа', 'All three steps predicted right at the first answer'),
    concepts,
    fold: { widget: 'fold.predict', model: M(slug), step: predictFrom(slug), count: 3 },
  };
}

/** «Fold this state into that one» on an exam model: a technique step or a short exercise. */
export function foldTask(base: Base, slug: string, at: { start: number; goal: number }, title: Bi, prompt: Bi, concepts: ConceptId[]): FoldTask {
  return {
    ...base,
    title,
    prompt,
    goal: bi('Бумага на листе пришла в то же состояние, что и на образце', 'The paper on the sheet is in the same state as the reference'),
    concepts,
    fold: { widget: 'fold.task', start: at.start === 0 ? 'square' : { model: M(slug), step: at.start }, goal: { model: M(slug), step: at.goal }, reference: `${M(slug)} steps ${at.start + 1}–${at.goal}` },
  };
}

/** A single-answer question; the first option given is the right one (the page shuffles them). */
export function mcq(id: string, prompt: Bi, right: [Bi | string, Bi], wrong: [Bi | string, Bi][], concepts: ConceptId[], explain?: Bi): McqItem {
  const options: QuizOption[] = [{ id: 'a', text: right[0], correct: true, why: right[1] }, ...wrong.map(([text, why], i) => ({ id: String.fromCharCode(98 + i), text, why }))];
  return { id, kind: 'mcq', prompt, options, concepts, ...(explain ? { explain } : {}) };
}
