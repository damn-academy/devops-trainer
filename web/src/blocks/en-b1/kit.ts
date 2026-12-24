// Shared building blocks of the B1 lessons: sections, rule boxes, quizzes
// and production tasks. Quiz prompts and options are English in both
// interfaces (`same`); their explanations follow the interface language up
// to and including B1, with the Russian ones in quiz-ru.ts.

import { bi, type Bi } from '../../core/i18n';
import type { ExamTask, Lesson, QuizItem, Section, Sources } from '../../core/types';
import { shuffle } from '../../engine/quiz/shuffle';
import type { QuizRu } from './quiz-ru';

export const BLOCK = 'en-b1';
/** Target-language text in a slot typed as Bi (quiz prompts and options). */
export const same = (s: string): Bi => ({ ru: s, en: s });

export const text = (id: string, ru: string, en: string, step: Section['step'] = 'hook'): Section => ({ id, kind: 'text', step, body: bi(ru, en) });
export const rule = (id: string, title: string, ruleMd: string, ru: string, examples: string[]): Section => ({ id, kind: 'widget', step: 'explain', widget: 'lang.rule', props: { cefr: 'B1', title, rule: ruleMd, ru, examples } });
export const widget = (id: string, name: string, props: unknown, step: Section['step'] = 'practice'): Section => ({ id, kind: 'widget', step, widget: name, props });
export const quiz = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });
/**
 * A written production task: the learner builds the forms in a text (lang.gaps
 * without a clip). The task line is an instruction step ('try'), not a
 * 'practice' text: in a standalone course a practice text is a self-review
 * writing task with its own field, which would ask for a second answer.
 */
export const forms = (id: string, task: Bi, textWithGaps: string, cued: Cued[] = []): Section[] => [
  { id: `${id}-task`, kind: 'text', step: 'try', body: task },
  { id, kind: 'widget', step: 'practice', widget: 'lang.gaps', props: { course: BLOCK, text: cued.length ? withCues(textWithGaps, cued) : textWithGaps } },
];

/**
 * A sentence to complete from a cue. The Russian interface gives a Russian
 * sentence to translate; the English interface is for learners of any first
 * language, so it describes the meaning in English instead of quoting one.
 */
export interface Cued { ru: string; en: string; gaps: string }
const withCues = (text: string, cued: Cued[]): Bi => ({
  ru: [text, ...cued.map((c) => `«${c.ru}» ${c.gaps}`)].filter(Boolean).join('\n\n'),
  en: [text, ...cued.map((c) => `(${c.en}) ${c.gaps}`)].filter(Boolean).join('\n\n'),
});

/**
 * A maker of choice questions. The quiz shows options in a shuffle keyed by
 * the item id, so the right option is placed in the source order that puts it
 * on screen in slot 1, 2, 3 in turn (tests/quiz-position-balance.test.ts).
 * Each lesson file makes its own, so adding a module does not move the
 * answers of another.
 */
/**
 * Up to and including B1 the explanations of a question are in the
 * interface language (the owner's decision of 17.12.2026): the Russian ones
 * come from `ru`, keyed by the question's short id. The prompt and the
 * options stay English in both interfaces: they are the language itself.
 */
export function mcqMaker(ru: QuizRu = {}) {
  return function mcq(id: string, prompt: string, right: string, wrong: [string, string][], explain: string): QuizItem {
    const full = `${BLOCK}.${id}`;
    const r = ru[id];
    const say = (en: string, k: number): Bi => ({ ru: r?.[k] ?? en, en });
    // Options as prose (a Bi), not as strings: the quiz sets a plain string in the code font.
    const correct = { id: 'a', text: same(right), correct: true };
    const others = wrong.map(([w, why], i) => ({ id: String.fromCharCode(98 + i), text: same(w), why: say(why, i) }));
    // The right option's place comes from the question's id, not its number: a place that cycles 1, 2, 3 can be guessed.
    let hash = 2166136261;
    for (const ch of `${full}:place`) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
    const target = hash % (others.length + 1);
    const orders = Array.from({ length: others.length + 1 }, (_, at) => [...others.slice(0, at), correct, ...others.slice(at)]);
    const options = orders.find((o) => shuffle(o, full).findIndex((x) => x === correct) === target) ?? orders[0];
    return { id: full, kind: 'mcq', prompt: same(prompt), explain: say(explain, wrong.length), options };
  };
}

export const CAMBRIDGE = 'https://dictionary.cambridge.org/grammar/british-grammar/';
export const src = (en: [string, string][], ru: [string, string][]): Sources => ({ en: en.map(([title, url]) => ({ title, url })), ru: ru.map(([title, url]) => ({ title, url })) });
export const KOKORO: [string, string] = ['Kokoro-82M: the speech model that voices the lessons', 'https://huggingface.co/hexgrad/Kokoro-82M'];

export const lesson = (id: string, title: Bi, summary: Bi, minutes: number, sections: Section[], sources: Sources): Lesson => ({ id: `${BLOCK}.${id}`, block: BLOCK, title, summary, minutes, introduces: [], uses: [], tier: 'core', sections, sources });

/** A listening question of a module check: the recording plays at most `plays` times, with no text on screen. */
export const listenTask = (item: QuizItem, clip: string, plays = 2): ExamTask => ({ id: item.id.split('.').pop()!, weight: 1, kind: 'quiz', item, listen: { course: BLOCK, clip, plays } });
