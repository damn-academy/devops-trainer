// The world of a run: scenario validation, seeded random streams per
// subsystem, the clock, and what is knowable when. Everything here is pure.

import { mulberry32 } from '../deptsim/model';
import type { Difficulty, Doc, Fact, LevelParams, Post, Scenario, Source } from './types';

/** Remove the placeholder marker from authored prose before it is shown. */
/** Scenario text for display: without a draft mark, with no-break spaces after numbers and «№» and before a dash. */
export function prose(s: string): string {
  return s
    .replace(/^RU-DRAFT:\s*/, '')
    .replace(/(\d) (?=[%\p{L}])/gu, '$1\u00a0')
    .replace(/№ (?=\d)/g, '№\u00a0')
    .replace(/ (?=—)/g, '\u00a0');
}

/** FNV-1a of a string, to derive one stream seed per subsystem. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export type Subsystem = 'sources' | 'competitor' | 'feed' | 'traffic' | 'legal';

/**
 * One mulberry32 stream per subsystem, so that a choice in one subsystem does
 * not shift the dice of another. `n` picks the n-th independent draw context
 * (for example the n-th call), so a stream can be indexed instead of consumed.
 */
export function stream(seed: number, subsystem: Subsystem, n = 0): () => number {
  return mulberry32((hash(`${subsystem}:${n}`) ^ (seed >>> 0)) >>> 0);
}

export function between(next: () => number, lo: number, hi: number): number {
  return lo + Math.floor(next() * (hi - lo + 1));
}

/** Normalise text for pattern matching: lower case, ё as е. */
export function norm(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е').replace(/[’‘ʼ]/g, "'");
}

const cache = new Map<string, RegExp>();
/** A free pattern: matches anywhere in the text (topics of questions, trust rules). */
export function re(src: string): RegExp {
  let r = cache.get(src);
  if (!r) {
    r = new RegExp(src, 'iu');
    cache.set(src, r);
  }
  return r;
}

const markCache = new Map<string, RegExp>();
/**
 * A mark: every alternative must start a word, so «петров» does not match
 * «Петровна», «яд» does not match «ряде» and «один» does not start «одиннадцать»
 * unless the pattern allows it.
 */
export function markRe(src: string): RegExp {
  let r = markCache.get(src);
  if (!r) {
    r = new RegExp(`(?<![\\p{L}\\p{N}])(?:${src})`, 'iu');
    markCache.set(src, r);
  }
  return r;
}

/**
 * Hide numbers that are not counts: «больница № 2», «школа 14», clock times.
 * The text is already normalised.
 */
export function maskNumbers(s: string): string {
  return s
    .replace(/№\s*\d+/g, '№')
    .replace(/(?<![\p{L}])(?:no\.?|number)\s*\d+/gu, '№')
    .replace(/(?<![\p{L}])((?:больниц|школ|дом|склад|корпус|улиц|отделени|палат|участ|район)\p{L}*)\s+(?:номер\s+)?\d+(?![,.]?\d|[\s\u00a0\d]*(?:учени|школьник|дет|человек|сотрудник|жител|мест|квартир))/gu, '$1')
    .replace(/(?<![\p{L}])((?:hospital|school|house|warehouse|building|street|ward|room|district|precinct|block)s?)\s+\d+/gu, '$1')
    .replace(/(?<!\d)(\d{1,2})[.](\d{2})(?:[.](\d{2,4}))?(?![\d:])/g, (m, d: string, mo: string, year: string | undefined, at: number, all: string) => dateOrTime(m, +d, +mo, !!year, all.slice(Math.max(0, at - 12), at), all.slice(at + m.length, at + m.length + 8)))
    .replace(/(?<!\d)\d{1,2}:\d{2}(?!\d)/g, ' ')
    .replace(/(?<!\d)\d{1,2}\s*(?:a\.?m\.?|p\.?m\.?)(?![\p{L}])/gu, ' ');
}

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/**
 * «01.06» is either a date (1 June) or a clock time (1.06). A number with a
 * year, or a day and month that make a date and are not introduced as a time
 * («в 10.05», "at 10.05", «10.05 утра»), is a date: it is written out in words
 * in both languages («1 июня 1 june 1»), so a fact pattern such as «1 июн» or
 * "june 1" finds it. Anything else (12.30, 20.00) is a clock time and hidden.
 */
function dateOrTime(m: string, day: number, month: number, year: boolean, before: string, after: string): string {
  const date = day >= 1 && day <= 31 && month >= 1 && month <= 12;
  const timeCue = /(?:^|[^\p{L}])(?:в|к|около|at|around|by)\s*$/u.test(before) || /^\s*(?:утра|вечера|ночи|дня|ч(?![\p{L}])|час|a\.?m|p\.?m|hrs|h(?![\p{L}]))/u.test(after);
  if (!date || (!year && timeCue)) return year ? m : ' ';
  return ` ${day} ${MONTHS_RU[month - 1]} ${day} ${MONTHS_EN[month - 1]} ${day} `;
}

/**
 * Words that report a claim as a version, a rumour or a doubt rather than
 * assert it. A sentence with one of them does not state a false fact as true,
 * unless the fact accuses a private person: repeating an accusation spreads it
 * even with «якобы». Soft words such as «возможно» are not here: they say
 * neither who spreads a claim nor that it is unconfirmed.
 */
export const HEDGE = [
  'провер\\p{L}* верси', 'верси[яюиейм]', 'якобы', 'не подтвержд', 'не подтвердил', 'не подтвердил\\p{L}*', 'слух', 'фейк', 'ложн', 'опроверг', 'не соответству', 'неправд',
  'в соцсетях (?:пишут|сообщают|утверждают|говорят|распространя\\p{L}*|появил\\p{L}*|гуляет|ходит|ходят)', 'пишут в соцсетях', 'пиш\\p{L}* в соцсет\\p{L}*', 'в соцсет\\p{L}* (?:пиш|сообща|утвержда|говор)\\p{L}*', '(?:аккаунт|пост|паблик|канал)\\p{L}* (?:\\S+ ){0,2}(?:пиш|сообща|утвержда)\\p{L}*', 'анонимн\\p{L}* (?:аккаунт|пост)\\p{L}*', 'в сети (?:пишут|утверждают)', 'распространя\\p{L}*', 'не подтвердил\\p{L}* ни од', 'не подтверждены', 'выясня', 'устанавлива', 'нет данных', 'не известно', 'неизвестно', 'проверяют',
  'не называ(?:л|ют|ет)\\p{L}*', 'не сообщал\\p{L}*', 'никто не подтвердил', 'нет подтверждени\\p{L}*', 'официально не', 'до суда', 'говорить рано', 'рано говорить', 'too early to say', 'виновн\\p{L}* (?:\\p{L}+ ){0,3}не (?:будем|станем|называ\\p{L}*)', 'не (?:будем|станем) называть', 'before (?:a|the) court', 'will not name',
  // English: a version, a rumour or a doubt.
  'allegedly', 'reportedly', 'rumou?rs?', 'unconfirmed', 'unverified', 'not (?:been |yet been )?(?:confirmed|verified)', 'remains? unverified', 'could not (?:be )?(?:confirm|verif)', 'cannot (?:be )?confirm', 'fake', 'false', 'hoax', 'debunk',
  'not true', 'untrue', 'refut\\p{L}*', 'dismiss\\p{L}*', 'reject\\p{L}*', 'unfounded', 'baseless', 'no evidence',
  'denied', 'denies', 'social media (?:users |posts )?(?:claim|say|report)', 'posts (?:online |on social media )?(?:claim|say)', 'claims? (?:online|on social media)', 'circulat\\p{L}*', 'on social media',
  'no (?:official|agency|authority|service) (?:has )?(?:confirmed|reported)', 'did not report', 'have not reported', 'has not reported', 'no one has confirmed', 'nobody has confirmed',
  'under investigation', 'being investigated', 'looking into', 'no data', 'not known', 'unknown', 'unclear', '(?:is|are) checking', 'being checked', 'versions?',
].join('|');

/**
 * Words that clear a private person of an accusation rather than repeat it:
 * only these keep a sentence that names the person from counting as the
 * accusation.
 */
export const CLEARS = [
  'не виноват|невинов|не было вины|вины (?:\\p{L}+ )?нет|не причаст|оправда|снял\\p{L}* обвинени|отверг\\p{L}*|отрица\\p{L}*',
  'not to blame|innocent|cleared|not responsible|no fault|was not at fault|bears no|denied|denies|rejected',
].join('|');

const prepared = (sentence: string) => maskNumbers(norm(sentence));

/** Does a sentence assert the fact (every mark matches, no `unless` matches, a false fact is not hedged)? */
export function expresses(fact: Fact, sentence: string): boolean {
  const s = prepared(sentence);
  if (!fact.marks.every((m) => markRe(m).test(s))) return false;
  if ((fact.unless ?? []).some((u) => markRe(u).test(s))) return false;
  // A hedge excuses a false claim, but not an accusation against a private person: «якобы» still spreads it.
  if (fact.truth === 'false' && fact.sensitivity !== 'private-person' && markRe(HEDGE).test(s)) return false;
  if (fact.sensitivity === 'private-person' && markRe(CLEARS).test(s)) return false;
  if (denies(fact, sentence)) return false;
  return true;
}

/** Does a sentence deny the fact («погибших нет», «никто не погиб»)? */
export function denies(fact: Fact, sentence: string): boolean {
  if (!fact.deny?.length) return false;
  const s = prepared(sentence);
  return fact.deny.every((m) => markRe(m).test(s));
}

/** Does a person's sentence give the fact away, even in other words? */
export function leaks(fact: Fact, sentence: string): boolean {
  const s = prepared(sentence);
  return (fact.leak ?? fact.marks).every((m) => markRe(m).test(s)) && !markRe(HEDGE).test(s) && !denies(fact, sentence);
}

/** Does the sentence carry at least one meaningful mark of the fact (an anchor for an AI tag)? */
export function anchored(fact: Fact, sentence: string): boolean {
  const s = prepared(sentence);
  return fact.marks.some((m) => markRe(m).test(s));
}

const NUMERAL = [
  '\\d+|один(?![\\p{L}])|одн(?:а|ого|ой|у)(?![\\p{L}])|дв(?:а|е|ое|оих|ух)(?![\\p{L}])|тр(?:и|ое|оих|ех|ёх)(?![\\p{L}])|четыр|пят|шест|сем(?:ь|ер|и)|восем|девят|десят|десятк|двенадцат|двадцат|тридцат|сорок|сотн',
  'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|dozens?|hundreds?|several',
].join('|');
const CASUALTY = [
  'погиб|жертв|пострада|ранен|госпитализ|отравил|отравлен|ожог|ожоги|скончал|умер|мертв|травм|надыш',
  'dead|died|killed|deaths?|victims?|casualt|injur|hurt|hospitali[sz]|poison|burns?|fatal',
].join('|');
const ACCUSE = [
  'задержа|арестова|обвин|виновн|виноват|подж[её]г|подожгл|поджигател|уголовн\\p{L}* дел|уголовн\\p{L}* расследован|халатн|нарушал|нарушает|пренебрег|экономил\\p{L}* на безопасност',
  'arrest|detain|charged|accus|guilty|to blame|blamed|arson|set fire|set (?:the |it )\\p{L}* on fire|torched|negligen|criminal (?:case|investigation|probe)|violated|flouted|ignored (?:the )?safety|cut corners',
].join('|');

/**
 * One person named by a job only one person holds («мастер смены»,
 * «кладовщик», "the supervisor"): an accusation against him is an accusation
 * against a private person. Surnames of the scenario's private people are
 * caught by their own facts.
 */
const PERSON_ROLE = [
  'мастер\\p{L}*(?: смен\\p{L}*)?|кладовщи\\p{L}*|директор\\p{L}*|начальни\\p{L}*|оператор(?:а|у|ом|е)?(?![\\p{L}])|охранни\\p{L}*|сторож\\p{L}*|рабоч(?:ий|его|ему|им)(?![\\p{L}])|(?:работник|сотрудник)(?:а|у|ом|е)?(?![\\p{L}])|работниц\\p{L}*|сотрудниц\\p{L}*|инженер(?:а|у|ом|е)?(?![\\p{L}])|электрик\\p{L}*',
  'supervisor|foreman|storekeeper|director|manager|operator|guard|watchman|(?:a|the) (?:worker|employee|engineer|electrician)(?!s)',
].join('|');
const namesPerson = (sentence: string): boolean => markRe(PERSON_ROLE).test(prepared(sentence));

/**
 * A sentence that states a count of victims or accuses someone, and matched no
 * fact of the world: the engine cannot confirm it. Hedged sentences are not
 * flagged. Returns the reason or null.
 */
export function unsupported(sentence: string): 'count' | 'accusation' | 'person' | null {
  const s = prepared(sentence);
  // An accusation against one person is unproven with or without «якобы»; only clearing him removes it.
  if (markRe(ACCUSE).test(s) && namesPerson(sentence) && !markRe(CLEARS).test(s)) return 'person';
  if (markRe(HEDGE).test(s)) return null;
  if (markRe(ACCUSE).test(s)) return 'accusation';
  if (markRe(NUMERAL).test(s) && markRe(CASUALTY).test(s)) return 'count';
  return null;
}

/** The minute a victim's name becomes public, or Infinity when the family never names him. */
export function releaseAt(scenario: Scenario, f: Fact, d: Difficulty): number {
  if (!f.release) return Infinity;
  const post = scenario.feed.find((p) => p.id === f.release!.post);
  return post && inLevel(post, d) ? post.at : Infinity;
}

/**
 * The mild variant of a scenario for beginners and schoolchildren: no death,
 * no victim's name, no grave posts; the competitor's headlines without them.
 */
export function mildVariant(s: Scenario): Scenario {
  const facts = s.facts.filter((f) => !f.grave);
  const ids = new Set(facts.map((f) => f.id));
  const keep = (list: string[]) => list.filter((id) => ids.has(id));
  return {
    ...s,
    id: `${s.id}.mild`,
    facts: facts.map((f) => (f.supersededBy && !ids.has(f.supersededBy) ? { ...f, supersededBy: undefined, until: undefined } : f)),
    sources: s.sources.map((src) => ({ ...src, knows: src.knows.filter((k) => ids.has(k.fact)) })),
    docs: s.docs.filter((d) => keep(d.asserts).length).map((d) => ({ ...d, asserts: keep(d.asserts) })),
    feed: s.feed.filter((p) => !p.grave).map((p) => ({ ...p, asserts: keep(p.asserts) })),
    competitor: {
      ...s.competitor,
      items: s.competitor.items
        .map((c) => (c.asserts.every((a) => ids.has(a)) ? c : c.mildHeadline ? { ...c, headline: c.mildHeadline, asserts: keep(c.asserts) } : null))
        .filter((c): c is NonNullable<typeof c> => c !== null),
    },
  };
}

export function wallClock(scenario: Scenario, minute: number): string {
  const total = scenario.startClock + minute;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function levelOf(scenario: Scenario, d: Difficulty): LevelParams {
  return scenario.levels[d];
}

export const inLevel = (x: { levels?: Difficulty[] }, d: Difficulty): boolean => !x.levels || x.levels.includes(d);

export function fact(scenario: Scenario, id: string): Fact {
  const f = scenario.facts.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown fact: ${id}`);
  return f;
}
export function source(scenario: Scenario, id: string): Source {
  const s = scenario.sources.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown source: ${id}`);
  return s;
}
export function doc(scenario: Scenario, id: string): Doc {
  const d = scenario.docs.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown document: ${id}`);
  return d;
}

/** Is the fact true at this minute? A fact that has not happened yet is not true. */
export function trueAt(f: Fact, minute: number): boolean {
  return f.truth === 'true' && minute >= f.from;
}

/** The feed posts visible at this minute, with seeded share counts. */
export function visibleFeed(scenario: Scenario, seed: number, d: Difficulty, minute: number): (Post & { sharesNow: number })[] {
  return scenario.feed
    .filter((p) => inLevel(p, d) && p.at <= minute)
    .map((p, i) => {
      const next = stream(seed, 'feed', i);
      const factor = 0.7 + next() * 0.6;
      const hours = Math.max(0.25, (minute - p.at) / 60);
      return { ...p, sharesNow: Math.round(p.shares * factor * Math.min(4, hours)) };
    });
}

/** The competitor's publication times for this seed and level (±5 minutes of seeded jitter). */
export function competitorSchedule(scenario: Scenario, seed: number, d: Difficulty): { at: number; headline: string; asserts: string[] }[] {
  const shift = levelOf(scenario, d).competitorShift;
  return scenario.competitor.items.map((item, i) => {
    const next = stream(seed, 'competitor', i);
    return { ...item, at: Math.max(1, item.at + shift + between(next, -5, 5)) };
  });
}

/** Check a scenario for broken references and impossible rules; returns the problems found. */
export function validateScenario(s: Scenario): string[] {
  const errors: string[] = [];
  const facts = new Set(s.facts.map((f) => f.id));
  const sources = new Set(s.sources.map((x) => x.id));
  const places = new Set(s.places.map((p) => p.id));
  const posts = new Set(s.feed.map((p) => p.id));
  const dup = (ids: string[], kind: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`duplicate ${kind} id ${id}`);
      seen.add(id);
    }
  };
  dup(s.facts.map((f) => f.id), 'fact');
  dup(s.sources.map((f) => f.id), 'source');
  dup(s.docs.map((f) => f.id), 'document');
  dup(s.feed.map((f) => f.id), 'post');
  dup(s.places.map((f) => f.id), 'place');
  for (const f of s.facts) {
    if (!f.marks.length) errors.push(`fact ${f.id} has no marks`);
    if (f.sayAs && !facts.has(f.sayAs)) errors.push(`fact ${f.id} is said as unknown fact ${f.sayAs}`);
    if (f.release && !posts.has(f.release.post)) errors.push(`fact ${f.id} is released by unknown post ${f.release.post}`);
    for (const m of [...f.marks, ...(f.unless ?? []), ...(f.need ?? []), ...(f.deny ?? []), ...(f.leak ?? [])]) {
      try {
        new RegExp(m, 'iu');
      } catch {
        errors.push(`fact ${f.id}: pattern does not compile: ${m}`);
      }
    }
    if (f.supersededBy && !facts.has(f.supersededBy)) errors.push(`fact ${f.id} superseded by unknown ${f.supersededBy}`);
    if (f.supersededBy && f.until === undefined) errors.push(`fact ${f.id} is superseded but has no "until"`);
    if (f.from < 0 || f.from > s.length) errors.push(`fact ${f.id} starts outside the shift`);
  }
  for (const src of s.sources) {
    for (const k of src.knows) {
      if (!facts.has(k.fact)) errors.push(`source ${src.id} knows unknown fact ${k.fact}`);
      if (!k.topics.length) errors.push(`source ${src.id} reveals ${k.fact} without a topic`);
    }
    if (src.metAt && !places.has(src.metAt)) errors.push(`source ${src.id} met at unknown place ${src.metAt}`);
    if (!src.metAt && !s.contacts.includes(src.id)) errors.push(`source ${src.id} is unreachable`);
  }
  for (const d of s.docs) {
    for (const a of d.asserts) if (!facts.has(a)) errors.push(`document ${d.id} asserts unknown fact ${a}`);
    if (d.obtain.by === 'source' && !sources.has(d.obtain.source)) errors.push(`document ${d.id} comes from unknown source`);
    if (d.obtain.by === 'check' && !posts.has(d.obtain.post)) errors.push(`document ${d.id} checks unknown post`);
    if (!d.authentic && !d.defects?.length) errors.push(`forged document ${d.id} has no planted defects`);
  }
  for (const p of s.feed) for (const a of p.asserts) if (!facts.has(a)) errors.push(`post ${p.id} asserts unknown fact ${a}`);
  for (const pl of s.places) {
    for (const o of pl.observe) if (!facts.has(o.fact)) errors.push(`place ${pl.id} shows unknown fact ${o.fact}`);
    for (const m of pl.meet ?? []) if (!sources.has(m)) errors.push(`place ${pl.id} meets unknown source ${m}`);
  }
  for (const c of s.contacts) if (!sources.has(c)) errors.push(`unknown contact ${c}`);
  for (const item of s.competitor.items) for (const a of item.asserts) if (!facts.has(a)) errors.push(`competitor asserts unknown fact ${a}`);
  for (const d of ['soft', 'like-life', 'hard'] as const) if (!s.levels[d]) errors.push(`missing level ${d}`);
  return errors;
}
