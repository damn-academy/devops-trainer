// Helpers for the lessons of module 18. The rule of the module is that every
// claim has a link, so lesson prose is built the same way as a history card:
// a paragraph is a list of facts, each fact names its sources, and the text
// prints the links after the sentence. A builder collects every source a
// lesson uses, so the lesson's `sources` can never miss one.

import { bi, type Bi } from '../../../core/i18n';
import type { QuizItem, QuizOption, Section, Sources } from '../../../core/types';
import { historyCard } from '../history';
import { cardSection, cardSourceKeys, factText, sourcesOf } from '../history/render';
import { HISTORY_SOURCES } from '../history/sources';
import { shuffle } from '../../../engine/quiz/shuffle';
import type { HistoryFact } from '../history/types';

/** A sentence that needs no source: a transition, an instruction, a question to the learner. */
export interface Plain { plain: Bi }
export type Piece = HistoryFact | Plain;

const isPlain = (p: Piece): p is Plain => 'plain' in p;

export class LessonText {
  private keys: string[] = [];

  /** A fact with its sources. */
  f(ru: string, en: string, ...src: string[]): HistoryFact {
    for (const k of src) if (!HISTORY_SOURCES[k]) throw new Error(`m18: unknown source ${k}`);
    if (!src.length) throw new Error(`m18: a fact without a source: ${en}`);
    this.keys.push(...src);
    return { text: bi(ru, en), src };
  }

  /** A sentence without a factual claim. */
  p(ru: string, en: string): Plain {
    return { plain: bi(ru, en) };
  }

  /** Paragraphs from pieces; `null` starts a new paragraph. */
  prose(...pieces: (Piece | null)[]): Bi {
    const out = { ru: [[]] as string[][], en: [[]] as string[][] };
    for (const p of pieces) {
      if (p === null) { out.ru.push([]); out.en.push([]); continue; }
      for (const l of ['ru', 'en'] as const) out[l][out[l].length - 1].push(siteLinks(isPlain(p) ? p.plain[l] : factText(p, l), l));
    }
    const join = (ps: string[][]) => ps.filter((x) => x.length).map((x) => x.join(' ')).join('\n\n');
    return { ru: join(out.ru), en: join(out.en) };
  }

  text(id: string, title: Bi | null, step: Section['step'], ...pieces: (Piece | null)[]): Section {
    return { kind: 'text', id, ...(title ? { title } : {}), step, body: this.prose(...pieces) };
  }

  /** A history card as a section; with `detail` it folds under «Подробнее». */
  card(cardId: string, detail = false): Section {
    const c = historyCard(cardId);
    this.keys.push(...cardSourceKeys(c));
    return { ...cardSection(c), ...(detail ? { detail: true } : {}) };
  }

  /** A public-domain image with its caption and the link to its collection. */
  image(id: string, file: string, alt: Bi, caption: Bi, src: string, title?: Bi): Section {
    this.keys.push(src);
    const s = HISTORY_SOURCES[src];
    const line = (l: 'ru' | 'en') => `![${alt[l]}](${file} "${caption[l].replace(/"/g, '«')}")\n\n${l === 'ru' ? 'Это изображение находится в общественном достоянии, а его источник указан в скобках' : 'This image is in the public domain, and its source is given in brackets'} ([${s.short[l]}](${s.url})).`;
    return { kind: 'text', id, ...(title ? { title } : {}), step: 'look', body: { ru: line('ru'), en: line('en') } };
  }

  use(...keys: string[]): void {
    this.keys.push(...keys);
  }

  sources(): Sources {
    return sourcesOf(this.keys);
  }
}

/**
 * Site links are per language (/ru/… and /en/…). Lesson text is written once
 * for both languages, so a link is a token that `prose` resolves for the
 * language of the text it stands in.
 */
export const model = (slug: string) => `@@origami/model/${slug}@@`;
export const lessonLink = (id: string) => `@@lesson/${id}@@`;
export const examLink = (id: string) => `@@exam/${id}@@`;
export const siteLinks = (text: string, l: 'ru' | 'en') => text.replace(/@@([a-z0-9/._-]+)@@/g, (_, path: string) => `/${l}/${path}`);

/** A multiple-choice item: the first option is right; every wrong one says why. */
let mcqCount = 0;

export function mcq(id: string, prompt: Bi, right: Bi, wrong: [Bi, Bi][], explain: Bi, concepts: string[] = []): QuizItem {
  const options: QuizOption[] = [
    { id: 'a', text: right, correct: true },
    ...wrong.map(([text, why], i) => ({ id: String.fromCharCode(98 + i), text, why })),
  ];
  // The quiz shuffles options by question id; put the right answer where the
  // shuffle shows it in the next slot in turn, so no slot holds it too often.
  const target = mcqCount++ % options.length;
  const order = shuffle(options.map((_, i) => i), id);
  const at = order[target]!;
  if (at !== 0) [options[0], options[at]] = [options[at]!, options[0]!];
  return { id, kind: 'mcq', prompt, options, explain, concepts };
}
