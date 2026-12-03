// Helpers of the theory lessons of the Kubernetes Deep Dive course.

import { shuffle } from '../../engine/quiz/shuffle';
import { bi, type Bi } from '../../core/i18n';
import type { ExplainerSection, Level, QuizItem, QuizOption, Section, TextSection } from '../../core/types';
import type { DeepLabProps } from '../training/lab';
import { diagrams } from './diagrams';
import { explainers } from './explainers';

const KNOWN = new Set([...explainers, ...diagrams].map((e) => e.id));

/**
 * The look step of a lesson: the lead's text before the diagram and the
 * explainer with its "how to use" panel. Both appear only once the explainer
 * is registered (branch feat/deep-explainers), so the course works before the
 * explainers land and picks them up without a change here.
 */
export function look(id: string, intro: Bi | null, howto: Bi | null, params?: ExplainerSection['params'], key = 'look'): Section[] {
  if (!KNOWN.has(id)) return [];
  return [
    ...(intro ? [{ id: `${key}-intro`, kind: 'text' as const, step: 'look' as const, body: intro }] : []),
    { id: key, kind: 'explainer', step: 'look', explainer: id, ...(howto ? { howto } : {}), ...(params ? { params } : {}) },
  ];
}

/**
 * A structural diagram of the module (deep.d.*) as its own portion, for
 * discussing in class; hidden until registered. Like look(), a diagram in the
 * main flow of a lesson gets the lead's text before it (what it shows, where
 * to start, what to look at: section `d-<name>-intro`) and a "how to use"
 * panel; a test holds every diagram outside «Подробнее» to that.
 */
export function diagram(id: string, intro: Bi | null = null, howto: Bi | null = null): Section[] {
  if (!KNOWN.has(id)) return [];
  const key = `d-${id.slice(7)}`;
  return [
    ...(intro ? [{ id: `${key}-intro`, kind: 'text' as const, step: 'look' as const, body: intro }] : []),
    { id: key, kind: 'explainer', step: 'look', explainer: id, ...(howto ? { howto } : {}) },
  ];
}

/**
 * Secondary material of a lesson: the sections render collapsed under
 * «Подробнее» / «More detail» and are not needed to complete the lesson.
 */
export function more(...parts: (Section | Section[])[]): Section[] {
  return parts.flat().map((s) => ({ ...s, detail: true }));
}

/** An exact text diagram (a fenced block, the same in both languages): an illustration slot beside the step-by-step text. */
export function figure(id: string, ru: string, en: string): TextSection {
  const fence = (art: string) => '```\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) } };
}

/** The last section of a theory lesson: the way to its tasks in the trainer. */
export function practice(slug: string): Section {
  return {
    id: 'practice',
    kind: 'callout',
    tone: 'note',
    step: 'review',
    title: bi('Практика в тренажёре', 'Practice in the trainer'),
    body: bi(
      `Задания к этому уроку выполняются на настоящей машине Linux в тренажёре курса: [открыть задания](#/lesson/training.${slug}).`,
      `The tasks for this lesson run on a real Linux machine in the course trainer: [open the tasks](#/lesson/training.${slug}).`,
    ),
  };
}

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain'): TextSection => ({ id, kind: 'text', step, body: bi(ru, en) });

/** Options of a multiple-choice item: the first is correct, the rest carry the lead's "почему нет". */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [text, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([t, w], i) => ({ id: String.fromCharCode(98 + i), text: t, why: w }))];
}

/**
 * A hands-on step of a theory lesson: the goals `tasks` of the lesson's lab on
 * the lesson's shared machine (widget deep.step). Every step of one lesson
 * passes the same `lab` object, so they all work on one machine.
 */
export function step(id: string, lab: DeepLabProps, tasks: string[], o: { intro?: Bi; levels?: Level[] } = {}): Section {
  for (const x of tasks) if (!lab.tasks.some((g) => g.id === x)) throw new Error(`step ${id}: lab ${lab.id} has no goal ${x}`);
  return { id, kind: 'widget', step: 'try', widget: 'deep.step', props: { lab, tasks, ...(o.intro ? { intro: o.intro } : {}) }, ...(o.levels ? { levels: o.levels } : {}) };
}

/** A mini-quiz of one or two bank items right after the portion they ask about. */
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/**
 * A single-answer item. The quiz shows options in a shuffle keyed by the item
 * id, so the source order decides the on-screen slot: the correct option (the
 * first one given) is moved to the source position that puts it on the slot
 * `n % options` of the n-th item, which spreads the answer over every slot.
 */
let mcqCount = 0;
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts?: string[]): QuizItem {
  const target = mcqCount++ % opts.length;
  const right = opts.find((o) => o.correct)!;
  const rest = opts.filter((o) => o !== right);
  let options = opts;
  for (let k = 0; k < opts.length; k++) {
    const order = [...rest.slice(0, k), right, ...rest.slice(k)];
    if (shuffle(order, id).indexOf(right) === target) {
      options = order;
      break;
    }
  }
  return { id, kind: 'mcq', prompt, options, ...(concepts ? { concepts } : {}) };
}

/**
 * The "how to use" panel of a structural diagram: how its cards open, plus
 * one sentence of its own (what its layer button shows).
 */
export function dHowto(extra?: Bi): Bi {
  return bi(
    `Щёлкните по любому блоку или связи на схеме, и откроется карточка: что это, что это создаёт и какой командой посмотреть на настоящей машине.${extra ? ` ${extra.ru}` : ''}`,
    `Click any box or link in the diagram to open its card: what it is, what creates it and which command shows it on a real machine.${extra ? ` ${extra.en}` : ''}`,
  );
}
