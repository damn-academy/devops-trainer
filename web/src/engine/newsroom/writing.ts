// The writing tasks of course 1 (journalist-1): the learner writes a news
// item, a paragraph, a set of ledes or a headline with its subhead from a set
// of materials, and the engine checks everything that has an exact answer.
// A task is made of parts (fields); each part declares the rules that apply
// to it, so one engine serves the press-release item, the rewrite without
// judgements, the story with five sources, the quotes, the ledes, the
// structure with its cut test, the numbers, the headlines and the update with
// a correction. The second stage of the final assignment (checkUpdate) reuses
// checkStory of the first stage on a world where new facts have arrived.
// Clarity, fairness and the choice of the main point are graded afterwards by
// the learner's AI with the task's rubric, whose quotes are verified.

import { matchQuote, type Rubric, words } from '../quiz/rubric';
import { styleIssues } from './claims';
import { markRe, norm } from './world';
import { ATTRIBUTION } from './trainers';
import {
  CLICKBAIT, REPORTED, checkStory, loadedIn, quotedFragments, sentencesOf, states, statesAsFact, unquoted,
  type StoryAssignment, type StoryCheck, type StoryMaterial, type TextFact,
} from './drills';

/** Words that report what someone said, thinks or promised: attribution in the wide sense. */
export const SAID = [
  ATTRIBUTION,
  'по (?:его|ее|их) (?:словам|данным|мнению)|сказал|говорит|считает|считают|полагает|по мнению|пообещал|обещает|обещал|отметил|добавил|подчеркнул|заметил|ответил|объяснил|пояснил|уверен|напомнил|предупредил|сообщил|уточнил|выступил',
  'said|says|believes|believe|thinks|think|promised|promises|pledged|added|noted|explained|argued|in (?:his|her|their) view|warned|told|stressed|replied|answered',
].join('|');

/** Words a writer uses to name an error in a correction note. */
export const ERROR_WORDS = 'ошиб|неверн|неправильн|неточн|исправлен|первой версии|первоначальной версии|предыдущей версии|ранее мы|ранее в материале|ранее сообщалось|было указано|по ошибке|error|mistake|incorrect|wrong|wrongly|inaccura|amended|corrected|correction|originally|misstated|correct figure|earlier version|previous version|first version|previously|we reported';

// ── Tasks ───────────────────────────────────────────────────────────────────

/** Words that must not stand in the writer's own voice (outside quotation marks). */
export interface Banned {
  pattern: string;
  /** Why the word does not belong, for feedback. */
  explain: string;
}

/** A condition: when the text says `if`, it must also say `then` ('' as `if` means always). */
export interface Needs {
  id: string;
  if: string;
  then: string;
  /** The rule in one line, shown in the list of checks. */
  label: string;
  /** Why, shown when the rule is broken. */
  explain: string;
}

/** A quote that uses the speaker's words but changes their meaning. */
export interface Distortion {
  marks: string[];
  /** Words that keep the meaning: inside the quote, in its sentence or the next one, or anywhere in the text (the default). */
  unless?: string[];
  scope?: 'quote' | 'sentence' | 'text';
  explain: string;
}

export interface WritingPart {
  id: string;
  /** The field's label. */
  label: string;
  /** What to write in the field, one or two sentences. */
  hint?: string;
  /** A one-line field (headline, subhead, notification); its length is counted in characters. */
  line?: boolean;
  min: number;
  max: number;
  facts?: TextFact[];
  /** Facts that must be in the first sentence. */
  lede?: string[];
  /** Alternatives to `lede`: the first sentence may give any one of these facts instead. */
  ledeAny?: string[];
  /** Patterns that name the part's source: the source counts as attribution. */
  sources?: string[];
  /** The first sentence (or the next one, «Об этом сообщила…») names where the news comes from. */
  ledeSource?: boolean;
  /** Facts whose sentence must say who reported them. */
  attributed?: string[];
  /** Opinions, promises and forecasts: they may appear only attributed to whoever made them. */
  opinions?: string[];
  /** The least number of direct quotes. */
  quotes?: number;
  distortions?: Distortion[];
  replies?: { accusation: string; reply: string }[];
  banned?: Banned[];
  /** The line under which the banned words are listed. */
  bannedLabel?: string;
  needs?: Needs[];
  /** Headline rules: no bait, no question. */
  headline?: boolean;
  /** No question to the reader (a lede). */
  noQuestion?: boolean;
  /** An update line at the top («Обновлено в 16:30»): the lede is read after it. */
  marker?: string;
  /** The least number of paragraphs (lines with text). */
  paragraphs?: number;
  /** Facts that must stand within the first `within` paragraphs. */
  top?: { facts: string[]; within: number }[];
  /** Facts that, when the text has them, belong in the last `within` paragraphs. */
  last?: { facts: string[]; within: number };
  /** A part whose words this part must not repeat (a subhead after its headline). */
  notSame?: string;
  /** Loaded speech verbs are checked unless this is false. */
  loaded?: boolean;
  /** The most words the first sentence (the lede) may have. */
  ledeMax?: number;
  /** The most words the first paragraph may have. */
  firstParaMax?: number;
  /** A list of interview questions, one per line: `min` to `max` real questions, at most `closed` yes-or-no ones, none double or leading. */
  questions?: { min: number; max?: number; closed?: number };
  /** A letter, not a story: a greeting may end with «!», and the checks are named for the addressee. */
  letter?: boolean;
}

export interface WritingTask {
  id: string;
  title: string;
  brief: string;
  materials: StoryMaterial[];
  parts: WritingPart[];
  rubric: Rubric;
  /** What the AI grades, for its prompt («a news item written from a press release»). */
  what: string;
  /** The task at the Experienced level: a new brief, more materials and stricter parts. */
  hard?: HardVariant;
  /** The Beginner variant: usually the same task with a tip in the brief. */
  easy?: HardVariant;
}

/** What changes in a task at the Experienced level. */
export interface HardVariant {
  /** The brief at this level (it names the new limits). */
  brief: string;
  /** Materials added after the task's own (a second piece of news, a source not to be trusted). */
  materials?: StoryMaterial[];
  /** Changes to parts by id: new limits and rules, plus facts and banned words added to the part's own. */
  parts?: { [id: string]: Partial<WritingPart> & { addFacts?: TextFact[]; addBanned?: Banned[]; addNeeds?: Needs[] } };
}

/** The task as the learner at this level sees it. */
export function forLevel(task: WritingTask, level: string): WritingTask {
  const hv = level === 'experienced' ? task.hard : level === 'beginner' ? task.easy : undefined;
  if (!hv) return task;
  return {
    ...task,
    brief: hv.brief,
    materials: [...task.materials, ...(hv.materials ?? [])],
    parts: task.parts.map((p) => {
      const c = hv.parts?.[p.id];
      if (!c) return p;
      const { addFacts, addBanned, addNeeds, ...rest } = c;
      return { ...p, ...rest, facts: [...(p.facts ?? []), ...(addFacts ?? [])], banned: [...(p.banned ?? []), ...(addBanned ?? [])], needs: [...(p.needs ?? []), ...(addNeeds ?? [])] };
    }),
  };
}

/** A question that leads the person to the answer the reporter wants. */
export const LEADING = [
  'не кажется ли|не считаете ли|не думаете ли|не правда ли|не так ли|согласитесь|признайте|разве|неужели|ведь|правда же|наверное, вы|вы же|правда ли,? что|верно ли,? что|не потому ли|не для того ли|для вида|для галочки|правда ли,? что вы сами',
  "is it true that|isn't it because|just for show|for appearances|isn't it|aren't you|don't you (?:think|agree)|wouldn't you (?:say|agree)|surely|admit|you must|isn't that|wasn't it|you would agree|didn't (?:the|you)|weren't you|wasn't the|shouldn't you|isn't it (?:true|fair)|is it fair to say|come on|you knew",
].join('|');
/** A yes-or-no question: «Были ли инженеры на мосту?», «Is the bridge safe?». */
export const CLOSED = [
  '\\p{L}+ ли(?![\\p{L}])|\\p{L}+ \\p{L}+ ли(?![\\p{L}])',
  '(?:is|are|was|were|do|does|did|can|could|will|would|have|has|had|should|shall)(?![\\p{L}])',
].join('|');
/** A line copied from the brief instead of a question: «Вопрос о документе?». */
const COPIED = /^(?:вопрос|question)(?![\p{L}])/iu;
/** Some verb-like word: a question made only of nouns («Документ акт копия скан?») is a list of keywords. */
const VERB = new RegExp([
  '[\\p{L}](?:ть|ти|чь|ться|тся|ет|ют|ут|ит|ят|ешь|ете|ите|ем|им|ал|ала|али|ало|ил|ила|или|ило|ел|ела|ели|ыл|ыла|ыли|ыло|лся|лась|лись|лось|ся|сь|ете|ите|йте|те)(?![\\p{L}])|(?:^|\\s)(?:ли|есть|нет|можно|нужно|надо|будет|был|была|было|были)(?![\\p{L}])',
  '(?:^|\\s)(?:is|are|was|were|do|does|did|can|could|will|would|have|has|had|should|shall|may|might|must|need|know|get|go|send|show|tell|say|see)(?![\\p{L}])|\\p{L}(?:ed|ing|s)(?![\\p{L}])',
].join('|'), 'u');
/** A question word at the start: «Какой гарантийный срок у ремонта?» asks without a verb. */
const ASKS = /^(?:как\p{L}*|когда|где|куда|откуда|почему|зачем|сколько|кто|кого|кому|кем|что|чем|чего|чей|чья|чьё|чьи|каков\p{L}*|(?:в|с|до|на|о|об|по|из-за) (?:как\p{L}*|ч[её]м|что|кого|чего|сколько)|what|when|where|why|how|who|whom|whose|which)(?![\p{L}])/iu;
/** Two questions in one: «Сколько стоит ремонт и почему его отложили?». */
export const DOUBLE = [
  '(?: и|, а| а также) (?:почему|зачем|как|когда|сколько|кто|где|каким|какие|какой|что)(?![\\p{L}])|, \\p{L}+ ли(?![\\p{L}])|, а (?:обследовани|акт|ремонт|документ)|(?:акт|смет|документ|отч[её]т|протокол)\\p{L}*[^?]{0,30} и (?:смет|акт|документ|отч[её]т|протокол|план)',
  '(?:,? and|,? as well as) (?:why|how|when|who|where|which|what|is|are|was|did|will|has|can|does)(?![\\p{L}])|, (?:is|are|was|were|did|do|does|will|can|has|have)(?![\\p{L}])|(?:report|estimate|document|minutes|plan)\\p{L}*[^?]{0,30} and (?:the )?(?:estimate|report|document|minutes|plan)',
].join('|');

// ── Checks ──────────────────────────────────────────────────────────────────

export type RuleCode =
  | 'length' | 'lede' | 'ledeSource' | 'facts' | 'wrong' | 'attributed' | 'opinions' | 'quotes' | 'exact' | 'meaning'
  | 'reply' | 'loaded' | 'banned' | 'needs' | 'bait' | 'question' | 'style' | 'paragraphs' | 'top' | 'last' | 'repeat'
  | 'ledeLength' | 'paraLength' | 'qcount' | 'qdouble' | 'qleading' | 'qclosed' | 'privacy';

/** One note under a rule: an explanation, optionally with the fragment of the learner's text it is about. */
export interface Note {
  sample?: string;
  text: string;
}

export interface RuleResult {
  rule: RuleCode;
  ok: boolean;
  notes: Note[];
  /** The rule's own label, for rules that carry one (needs, banned). */
  label?: string;
}

export interface PartCheck {
  part: string;
  /** Words, or characters for a one-line field. */
  size: number;
  results: RuleResult[];
  /** The cut test: for each length kept from the top, the essential facts that are lost. */
  cuts?: { keep: number; lost: string[] }[];
  passed: boolean;
}

export interface WritingCheck {
  parts: PartCheck[];
  passed: boolean;
}

/** Paragraphs: lines with text. */
export function paragraphsOf(text: string): string[] {
  return text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
}

const sizeOf = (part: WritingPart, text: string) => (part.line ? [...text.trim()].length : words(text).length);
const factById = (part: WritingPart, id: string) => (part.facts ?? []).find((f) => f.id === id);
/** A sentence that attributes: a speech verb, a source of the part, or a second sentence «Об этом сообщила…». */
const attributes = (part: WritingPart, s: string) => markRe(SAID).test(norm(s)) || (part.sources ?? []).some((x) => markRe(x).test(norm(s)));
const followUp = /^(?:об этом|это|так|такие|эти|этот|эту|об|this|that|these|the figures?|the data)(?![\p{L}])/iu;

/** Significant word stems, for comparing a subhead with its headline. */
const stems = (s: string) => words(s).filter((w) => w.length >= 5).map((w) => w.slice(0, 5));

export function checkPart(part: WritingPart, text: string, all: Readonly<Record<string, string>> = {}, quotable = ''): PartCheck {
  const results: RuleResult[] = [];
  const add = (rule: RuleCode, ok: boolean, notes: Note[] = [], label?: string) => results.push({ rule, ok, notes, label });
  const size = sizeOf(part, text);
  add('length', size >= part.min && size <= part.max);
  // An empty field has nothing else to check: green ticks on it would mislead.
  if (!text.trim()) return { part: part.id, size, results, passed: false };
  const sentences = sentencesOf(text);
  const plain = norm(unquoted(text));
  const paras0 = paragraphsOf(text);
  const body = part.marker && paras0.length > 1 && markRe(part.marker).test(norm(paras0[0])) ? paras0.slice(1).join('\n') : text;
  const bodySentences = sentencesOf(body);

  if (part.lede?.length) {
    const first = bodySentences[0] ?? '';
    const alt = (part.ledeAny ?? []).some((id) => states(factById(part, id)!, first));
    const missing = alt ? [] : part.lede.filter((id) => !states(factById(part, id)!, first));
    add('lede', !missing.length, missing.map((id) => ({ text: factById(part, id)!.text })));
  }
  if (part.ledeMax) {
    const n = words(bodySentences[0] ?? '').length;
    add('ledeLength', n <= part.ledeMax, n > part.ledeMax ? [{ sample: bodySentences[0], text: '' }] : []);
  }
  if (part.firstParaMax) {
    const first = paragraphsOf(body)[0] ?? '';
    add('paraLength', words(first).length <= part.firstParaMax);
  }
  if (part.questions) {
    const qs = paragraphsOf(text).map((l) => l.replace(/^\s*(?:\d+[.)]|[-–—•*])\s*/u, ''));
    const asked = qs.filter((l) => /\?\s*$/.test(l));
    // A real question has words, is not a heading copied from the brief («Вопрос о документе?»), has a verb,
    // and is not a repeat of an earlier one; anything else on a question line is listed back to the learner.
    const seen = new Set<string>();
    const rejected: Note[] = [];
    for (const l of asked) {
      const n = norm(l).replace(/[?\s]+$/u, '');
      const why = words(l).length < 2 ? 'short' : COPIED.test(n) ? 'copied' : !VERB.test(n) && !ASKS.test(n.trim()) ? 'noverb' : seen.has(n) ? 'repeat' : '';
      seen.add(n);
      if (why) rejected.push({ sample: l, text: why });
    }
    const real = asked.length - rejected.length;
    add('qcount', real >= part.questions.min && (!part.questions.max || asked.length <= part.questions.max), rejected);
    const double = qs.filter((l) => (l.match(/\?/g) ?? []).length > 1 || new RegExp(DOUBLE, 'u').test(norm(l)));
    add('qdouble', !double.length, double.map((x) => ({ sample: x, text: '' })));
    const leading = qs.filter((l) => markRe(LEADING).test(norm(l)));
    add('qleading', !leading.length, leading.map((x) => ({ sample: x, text: '' })));
    if (part.questions.closed !== undefined) {
      const closed = asked.filter((l) => new RegExp(`^(?:${CLOSED})`, 'iu').test(norm(l).trim()));
      add('qclosed', closed.length <= part.questions.closed, closed.length > part.questions.closed ? closed.map((x) => ({ sample: x, text: '' })) : []);
    }
  }
  if (part.ledeSource) {
    const [first = '', second = ''] = bodySentences;
    add('ledeSource', attributes(part, first) || (followUp.test(second.trim()) && attributes(part, second)));
  }
  const essential = (part.facts ?? []).filter((f) => f.essential && !states(f, text));
  if ((part.facts ?? []).some((f) => f.essential)) add('facts', !essential.length, essential.map((f) => ({ text: f.text })));
  const wrongOf = (privacy: boolean) => (part.facts ?? []).flatMap((f) => {
    if (!f.wrong || !!f.privacy !== privacy) return [];
    const s = statesAsFact(f, text, part.headline);
    return s ? [{ sample: s, text: f.explain ?? f.text }] : [];
  });
  const wrong = wrongOf(false);
  if ((part.facts ?? []).some((f) => f.wrong && !f.privacy)) add('wrong', !wrong.length, wrong);
  // Details that give away a person who must stay anonymous have a check of their own.
  const exposed = wrongOf(true);
  if ((part.facts ?? []).some((f) => f.wrong && f.privacy)) add('privacy', !exposed.length, exposed);

  if (part.attributed?.length) {
    const notes: Note[] = [];
    for (const id of part.attributed) {
      const f = factById(part, id)!;
      const idx = sentences.map((s, i) => (states(f, s) ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) continue;
      // An attribution carries over to the next sentence of the same paragraph, as newspaper style allows.
      const sameParagraph = (a: string, b: string) => paragraphsOf(text).some((p) => p.includes(a) && p.includes(b));
      const ok = idx.some((i) => attributes(part, sentences[i]) || (followUp.test((sentences[i + 1] ?? '').trim()) && attributes(part, sentences[i + 1])) || (i > 0 && attributes(part, sentences[i - 1]) && sameParagraph(sentences[i - 1], sentences[i])));
      if (!ok) notes.push({ sample: sentences[idx[0]], text: f.explain ?? f.text });
    }
    add('attributed', !notes.length, notes);
  }
  if (part.opinions?.length) {
    const notes: Note[] = [];
    for (const id of part.opinions) {
      const f = factById(part, id)!;
      const s = sentences.find((x) => states(f, unquoted(x)) && !attributes(part, x) && !markRe(REPORTED).test(norm(x)));
      if (s) notes.push({ sample: s, text: f.explain ?? f.text });
    }
    add('opinions', !notes.length, notes);
  }
  const quotes = quotedFragments(text);
  if (part.quotes) add('quotes', quotes.length >= part.quotes);
  if (quotable && quotes.length) {
    const invented = quotes.filter((x) => !matchQuote(x, quotable, 0).ok);
    add('exact', !invented.length, invented.map((x) => ({ sample: x, text: '' })));
  }
  if (part.distortions?.length && quotes.length) {
    // The words around a quote: its own sentence and the next one.
    const around = (x: string) => {
      const i = sentences.findIndex((s) => s.includes(x));
      return i < 0 ? x : `${sentences[i]} ${sentences[i + 1] ?? ''}`;
    };
    const scopeOf = (d: Distortion, x: string) => (d.scope === 'quote' ? x : d.scope === 'sentence' ? around(x) : text);
    const notes = part.distortions
      .filter((d) => quotes.some((x) => d.marks.every((m) => markRe(m).test(norm(x))) && !(d.unless ?? []).some((u) => markRe(u).test(norm(scopeOf(d, x))))))
      .map((d) => ({ text: d.explain }));
    add('meaning', !notes.length, notes);
  }
  if (part.replies?.length) {
    const notes = part.replies
      .filter((r) => states(factById(part, r.accusation)!, text) && !states(factById(part, r.reply)!, text))
      .map((r) => ({ text: factById(part, r.reply)!.text }));
    add('reply', !notes.length, notes);
  }
  if (part.loaded !== false && !part.line) {
    const loaded = loadedIn(text);
    add('loaded', !loaded.length, loaded.map((x) => ({ sample: x, text: '' })));
  }
  if (part.banned?.length) {
    const notes: Note[] = [];
    for (const b of part.banned) {
      const m = new RegExp(`(?<![\\p{L}\\p{N}])(?:${b.pattern})\\p{L}*`, 'iu').exec(plain);
      if (m) notes.push({ sample: m[0], text: b.explain });
    }
    add('banned', !notes.length, notes, part.bannedLabel);
  }
  for (const n of part.needs ?? []) {
    const applies = !n.if || markRe(n.if).test(norm(text));
    const ok = !applies || markRe(n.then).test(norm(text));
    add('needs', ok, ok ? [] : [{ text: n.explain }], n.label);
  }
  if (part.headline) {
    const bait = [...norm(text).matchAll(new RegExp(`(?<![\\p{L}])(?:${CLICKBAIT})`, 'gu'))].map((m) => ({ sample: m[0], text: '' }));
    add('bait', !bait.length, bait);
  }
  if (part.headline || part.noQuestion) add('question', !(/\?/.test(text) || /^\S+\s+ли(?![\p{L}])/iu.test(text.trim())));
  const letterBody = part.letter ? text.replace(/^\s*(?:здравствуйте|добрый (?:день|вечер)|доброе утро|уважаем\p{L}*|dear|hello|hi|good (?:morning|afternoon|evening))[^!.\n]{0,40}!/iu, '') : text;
  const style = part.line ? styleIssues(letterBody, '') : styleIssues('', unquoted(letterBody));
  add('style', !style.length, style.map((x) => ({ sample: x.sample, text: x.kind })));

  let cuts: PartCheck['cuts'];
  if (part.paragraphs || part.top || part.last) {
    const paras = paragraphsOf(text);
    if (part.paragraphs) add('paragraphs', paras.length >= part.paragraphs);
    const firstIn = (f: TextFact) => paras.findIndex((p) => states(f, p));
    for (const t of part.top ?? []) {
      const lost = t.facts.map((id) => factById(part, id)!).filter((f) => {
        const i = firstIn(f);
        return i < 0 || i >= t.within;
      });
      const names = t.facts.map((id) => factById(part, id)!.text).map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', ');
      add('top', !lost.length, lost.map((f) => ({ text: f.text })), `${t.within} (${names})`);
    }
    if (part.last) {
      const early = part.last.facts.map((id) => factById(part, id)!).filter((f) => {
        const i = firstIn(f);
        return i >= 0 && i < paras.length - part.last!.within;
      });
      add('last', !early.length, early.map((f) => ({ text: f.text })));
    }
    const ess = (part.facts ?? []).filter((f) => f.essential);
    cuts = [];
    for (let keep = paras.length - 1; keep >= 1; keep--) {
      const kept = paras.slice(0, keep).join('\n');
      cuts.push({ keep, lost: ess.filter((f) => states(f, text) && !states(f, kept)).map((f) => f.text) });
    }
  }
  if (part.notSame) {
    const other = new Set(stems(all[part.notSame] ?? ''));
    const mine = stems(text);
    const shared = mine.filter((w) => other.has(w)).length;
    add('repeat', !mine.length || shared / mine.length < 0.6);
  }
  return { part: part.id, size, results, cuts, passed: results.every((r) => r.ok) };
}

/** Everything the learner may quote in a task. */
export const quotableOf = (materials: readonly StoryMaterial[]): string => materials.filter((m) => m.quotable).map((m) => m.text).join('\n');

export function checkWriting(task: WritingTask, texts: Readonly<Record<string, string>>): WritingCheck {
  const quotable = quotableOf(task.materials);
  const parts = task.parts.map((p) => checkPart(p, texts[p.id] ?? '', texts, quotable));
  return { parts, passed: parts.every((p) => p.passed) };
}

/** The learner's text for the AI: every part under its label. */
export function writingText(task: WritingTask, texts: Readonly<Record<string, string>>): string {
  return task.parts.map((p) => (task.parts.length > 1 ? `${p.label}:\n${texts[p.id] ?? ''}` : texts[p.id] ?? '')).join('\n\n');
}

// ── The second stage of the final assignment: an update after new facts ────

export interface UpdateAssignment {
  id: string;
  brief: string;
  /** The new materials that arrived after publication. */
  materials: StoryMaterial[];
  /** The world after the new facts: the first stage's assignment with facts changed. */
  story: StoryAssignment;
  /** The update line at the top of the story. */
  line: WritingPart;
  /** The correction note at the bottom, checked when the published text had the error. */
  note: WritingPart;
  /** A mark of the error in the published text: when it is there, a correction is needed. */
  error: string;
  /** Clock times and other raw figures that are no longer right, with the words that make a mention of them correct. */
  stale: { re: string; unless: string; explain: string }[];
  /**
   * Wrong facts of the story that were true before the new facts arrived (the
   * old date, the old count): they are reported as outdated, in every sentence
   * of the headline and the text, rather than as a rumour stated as fact.
   */
  staleFacts?: string[];
  rubric: Rubric;
}

export interface UpdateCheck {
  story: StoryCheck;
  line: PartCheck;
  /** Sentences that still give an old time. */
  stale: Note[];
  correction: { needed: boolean; written: boolean; check: PartCheck | null; ok: boolean };
  passed: boolean;
}

export function checkUpdate(u: UpdateAssignment, published: string, line: string, headline: string, text: string, note: string): UpdateCheck {
  const outdated = new Set(u.staleFacts ?? []);
  const story = checkStory({ ...u.story, facts: u.story.facts.filter((f) => !outdated.has(f.id)) }, headline, text);
  const lineCheck = checkPart(u.line, line);
  const stale: Note[] = [];
  // Every sentence that still gives an outdated figure is listed, the headline first, so one check shows all the places to fix.
  const all = [...(headline.trim() ? [headline.trim()] : []), ...sentencesOf(text)];
  for (const s of all) {
    for (const x of u.stale) if (new RegExp(x.re, 'u').test(s) && !markRe(x.unless).test(norm(s))) stale.push({ sample: s, text: x.explain });
    for (const f of u.story.facts) if (outdated.has(f.id) && statesAsFact(f, s)) stale.push({ sample: s, text: f.explain ?? f.text });
  }
  const needed = markRe(u.error).test(norm(published));
  const written = !!note.trim();
  const check = written ? checkPart(u.note, note) : null;
  const ok = needed ? !!check?.passed : !written;
  return { story, line: lineCheck, stale, correction: { needed, written, check, ok }, passed: story.passed && lineCheck.passed && !stale.length && ok };
}
