// Shared pieces of the proofreader lessons: the reference books and the shape
// of a topic lesson (theory in the course's own words, then trainers).

import { bi, type Bi } from '../../core/i18n';
import type { Exam, ExamTask, Lesson, QuizItem, Section } from '../../core/types';
import { shuffle } from '../../engine/quiz/shuffle';

const NB = '\u00A0';

/** Reference books of the profession; initials are tied to the surname so that a line never parts them. */
export const SOURCES = {
  ru: [
    { title: `Правила русской орфографии и пунктуации. Полный академический справочник / под ред. В.${NB}В.${NB}Лопатина. М., 2006. Институт русского языка им. В.${NB}В.${NB}Виноградова РАН`, url: 'https://orfo.ruslang.ru/' },
    { title: `Розенталь Д.${NB}Э. Справочник по правописанию и стилистике (раздел о пунктуации на портале «Грамота.ру»)`, url: 'https://gramota.ru/biblioteka/spravochniki/spravochnik-po-punktuatsii' },
    { title: `Мильчин А.${NB}Э., Чельцова Л.${NB}К. Справочник издателя и автора. Редакционно-издательское оформление издания. М., 2003 и позднейшие издания`, url: 'https://www.artlebedev.ru/izdal/spravochnik-izdatelya-i-avtora/' },
    { title: 'Орфографический академический ресурс «Академос», Институт русского языка РАН', url: 'https://orfo.ruslang.ru/' },
    { title: 'Викитека: тексты Толстого и Чехова для учебных образцов', url: 'https://ru.wikisource.org/' },
  ],
  en: [
    { title: `V.${NB}V.${NB}Lopatin (ed.), Rules of Russian spelling and punctuation: the full academic reference (Правила русской орфографии и пунктуации. Полный академический справочник), Moscow, 2006, Vinogradov Russian Language Institute of the Russian Academy of Sciences`, url: 'https://orfo.ruslang.ru/' },
    { title: `D.${NB}E.${NB}Rosenthal, A handbook of spelling and style (Справочник по правописанию и стилистике), the punctuation section on the Gramota.ru portal`, url: 'https://gramota.ru/biblioteka/spravochniki/spravochnik-po-punktuatsii' },
    { title: `A.${NB}E.${NB}Milchin, L.${NB}K.${NB}Cheltsova, The publisher’s and author’s handbook (Справочник издателя и автора), Moscow, 2003 and later editions`, url: 'https://www.artlebedev.ru/izdal/spravochnik-izdatelya-i-avtora/' },
    { title: 'The Chicago Manual of Style, 18th edition, for the comparisons with English typesetting', url: 'https://www.chicagomanualofstyle.org/' },
    { title: 'Academos, the academic spelling resource of the Russian Language Institute of the Russian Academy of Sciences', url: 'https://orfo.ruslang.ru/' },
    { title: 'Russian Wikisource: the Tolstoy and Chekhov texts used in the samples', url: 'https://ru.wikisource.org/' },
  ],
};

export interface TopicSpec {
  id: string;
  title: Bi;
  summary: Bi;
  minutes: number;
  /** Theory in Russian and in English. */
  body: [string, string];
  /** The trainers after the theory. */
  practice: Section[];
  /**
   * A second portion of theory with its own trainers, for lessons with many
   * rules: the learner practises the first half before reading the second.
   */
  more?: { body: [string, string]; practice: Section[] };
}

export const topicLesson = (spec: TopicSpec): Lesson => ({
  id: spec.id,
  block: 'proofreader',
  title: spec.title,
  summary: spec.summary,
  introduces: [],
  uses: [],
  tier: 'core',
  minutes: spec.minutes,
  sources: SOURCES,
  sections: [
    { id: 'theory', kind: 'text', step: 'explain', body: bi(spec.body[0], spec.body[1]) },
    ...spec.practice,
    ...(spec.more ? [{ id: 'theory-2', kind: 'text', step: 'explain', title: bi('Теория, вторая часть', 'Theory, part two'), body: bi(spec.more.body[0], spec.more.body[1]) } as Section, ...spec.more.practice] : []),
  ],
});

/** A trainer section with a name, so that the lesson can say which part is left. */
export const trainer = (id: string, widget: string, title: Bi, props: unknown, step: 'practice' | 'exit' = 'practice'): Section =>
  ({ id, kind: 'widget', widget, step, title, props }) as Section;

type Pair = [string, string];

/**
 * A maker of choice questions with Russian and English text. The quiz shows
 * options in a shuffle keyed by the item id, so the right option is placed in
 * the source order that puts it on screen in slot 1, 2, 3 in turn
 * (tests/quiz-position-balance.test.ts). Each module file makes its own.
 */
export function mcqMaker() {
  let count = 0;
  return function mcq(id: string, prompt: Pair, right: Pair, wrong: [Pair, Pair][], explain: Pair): QuizItem {
    const full = `proofreader.${id}`;
    const correct = { id: 'a', text: bi(...right), correct: true };
    const others = wrong.map(([w, why], i) => ({ id: String.fromCharCode(98 + i), text: bi(...w), why: bi(...why) }));
    const target = count++ % (others.length + 1);
    const orders = Array.from({ length: others.length + 1 }, (_, at) => [...others.slice(0, at), correct, ...others.slice(at)]);
    const options = orders.find((o) => shuffle(o, full).findIndex((x) => x === correct) === target) ?? orders[0];
    return { id: full, kind: 'mcq', prompt: bi(...prompt), explain: bi(...explain), options };
  };
}

/** Match left to right: every pair is [left, right, why]. */
export const match = (id: string, prompt: Pair, pairs: [Pair, Pair, Pair][], explain: Pair): QuizItem => ({
  id: `proofreader.${id}`,
  kind: 'match',
  prompt: bi(...prompt),
  explain: bi(...explain),
  pairs: pairs.map(([l, r, why], i) => ({ id: `p${i + 1}`, left: bi(...l), right: bi(...r), why: bi(...why) })),
});

/** Put the steps in order; `steps` are given in the right order. */
export const order = (id: string, prompt: Pair, steps: [Pair, Pair][], explain: Pair): QuizItem => ({
  id: `proofreader.${id}`,
  kind: 'order',
  prompt: bi(...prompt),
  explain: bi(...explain),
  steps: steps.map(([text, why], i) => ({ id: `s${i + 1}`, text: bi(...text), why: bi(...why) })),
});

export const quizSection = (id: string, title: Bi, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', title, items }) as Section;

/**
 * A module check without machines: questions and, optionally, proofreading
 * tasks. An experienced proofreader passes it instead of the module's lessons,
 * and the lessons count as done (app/status.ts, creditedByModuleCheck).
 *
 * `slots` are the questions: every slot lists at least three variants of one
 * question on the same point in different situations, and the attempt's seed
 * picks one of them (a pool), so a retake does not repeat the first attempt.
 * `practice` are widget tasks (see `proofTask`); they weigh more than a
 * question because a page holds several errors.
 */
export const moduleCheck = (id: string, title: Bi, intro: Bi, slots: QuizItem[][], practice: ExamTask[] = []): Exam => ({
  id,
  block: 'proofreader',
  title,
  intro,
  minutes: practice.length ? 30 : 20,
  pass: 0.8,
  allowedDocs: [],
  tasks: [
    ...slots.flatMap((variants, i) => variants.map((x) => ({ id: x.id.split('.').pop()!, weight: 1, kind: 'quiz' as const, item: x, ...(variants.length > 1 ? { pool: `slot-${i + 1}` } : {}) }))),
    ...practice,
  ],
});

/**
 * A proofreading page as a task of a module check: the widget gets the
 * attempt's seed, so every attempt plants other errors, and its score (0..1)
 * is the task's score. `weight` is in question points.
 */
export const proofTask = (id: string, prompt: Bi, props: Record<string, unknown>, widget = 'proof.page', weight = 3): ExamTask => ({ id, weight, kind: 'widget', widget, props, prompt });
