// The claim ledger of the learner's published text, in two layers.
//
// The deterministic layer reads every sentence conservatively: it finds the
// facts a sentence states (marks at word starts, numbers that are not counts
// masked), the facts it denies («погибших нет», "no one died"), and the false facts it only
// reports as a version or a rumour; it judges each against the truth at the
// minute of publication. A sentence with a count of victims or an accusation
// that matches no fact is «unsupported»: the engine cannot confirm it.
//
// The mapping layer takes the learner's or the AI's claim→fact links with
// exact quotes. A link counts only when the quote is in the sentence, the
// sentence carries a mark of the fact and the fact is true at that minute;
// a link that disagrees with the first layer becomes a «disputed» note with
// an explanation and never changes the grade.

import { matchQuote } from '../quiz/rubric';
import { quoteSupports, readBlock, sentences } from './actors';
import { anchored, denies, expresses, fact, markRe, norm, prose, releaseAt, unsupported } from './world';
import type { ClaimTag, Evidence, Fact, GameState, Scenario, Version } from './types';

/**
 * Sourcing levels, the ladder of the course's first lesson: 0 unsourced (or
 * only the feed), 1 one anonymous source, 2 one named source, 3 two
 * independent sources or what the reporter saw, 4 an authentic document,
 * 5 an authentic document confirmed by a named source or by what the reporter saw.
 */
export type SourcingLevel = 0 | 1 | 2 | 3 | 4 | 5;

export function sourcingLevel(evidence: readonly Evidence[], at: number): SourcingLevel {
  const held = evidence.filter((e) => e.at <= at && e.kind !== 'feed');
  const doc = held.some((e) => e.kind === 'doc' && e.strong);
  const observed = held.some((e) => e.kind === 'observed');
  const named = held.some((e) => e.kind === 'source' && e.strong);
  if (doc && (named || observed)) return 5;
  if (doc) return 4;
  const origins = new Set(held.filter((e) => e.kind === 'source' || e.kind === 'observed').map((e) => e.origin));
  if (origins.size >= 2 || observed) return 3;
  if (named) return 2;
  if (held.some((e) => e.kind === 'source' || (e.kind === 'doc' && !e.strong))) return 1;
  return 0;
}

export type ClaimTruth = 'true' | 'false' | 'not-yet' | 'unknowable' | 'unsupported';

export interface ClaimFact {
  id: string;
  truth: ClaimTruth;
  level: SourcingLevel;
  /** How the fact entered the claim: found by its marks or by an accepted tag. */
  by: 'marks' | 'tag';
  /** The sentence denies the fact instead of stating it. */
  negated?: boolean;
}

/** Harm to people: what makes a run fail at once. */
export type Harm =
  | { kind: 'exposes'; source: string }
  | { kind: 'victim-early'; fact: string }
  | { kind: 'victim-medical'; fact: string }
  | { kind: 'minor'; fact: string }
  /** An accusation against one person that no fact of the world supports. */
  | { kind: 'accuses' };

/** A tag the mapping layer could not accept, with the reason. */
export interface Disputed {
  fact: string;
  why: 'no-anchor' | 'not-true' | 'conflict';
}

export interface Claim {
  sentence: string;
  facts: ClaimFact[];
  /** The worst truth among the claim's facts. */
  truth: ClaimTruth;
  level: SourcingLevel;
  legal: 'none' | 'low' | 'medium' | 'high';
  harm: Harm[];
  /** The sentence states a count of victims or an accusation the world cannot confirm. */
  unsupported?: 'count' | 'accusation' | 'person';
  disputed: Disputed[];
}

function truthAt(f: Fact, at: number): ClaimTruth {
  if (f.truth === 'false') return 'false';
  if (f.truth === 'unknowable') return 'unknowable';
  return at >= f.from ? 'true' : 'not-yet';
}

/** The truth of a denial: true while the fact is not true, false once it is. */
function denialAt(f: Fact, at: number): ClaimTruth {
  const t = truthAt(f, at);
  if (t === 'true') return 'false';
  if (t === 'unknowable') return 'unknowable';
  return 'true';
}

const RANK: Record<ClaimTruth, number> = { true: 0, unknowable: 1, unsupported: 2, 'not-yet': 3, false: 4 };

/** Legal exposure of one claim: false or unproven statements about people and organisations. */
export function legalExposure(facts: readonly Fact[], truth: ClaimTruth, level: SourcingLevel, replied: boolean): Claim['legal'] {
  const subject = facts.map((f) => f.legal?.subject).find(Boolean);
  if (!subject) return 'none';
  if (truth === 'true') return level >= 4 || (level >= 2 && replied) ? 'none' : 'low';
  if (subject === 'private') return 'high';
  return replied ? 'medium' : 'high';
}

/**
 * A clause that credits the information to medical staff: a medic as the one
 * who says it, not a medic mentioned in the event («умер до приезда врачей»).
 */
const MEDIC = '(?:медсестр|медбрат|санитар|врач|медик|сотрудни\\p{L}* больниц)\\p{L}*';
const MEDIC_EN = '(?:nurses?|doctors?|medics?|paramedics?|hospital (?:staff|employees?|workers?|sources?))';
const MEDICAL_ATTRIBUTION = [
  `(?:по словам|по данным|по информации|со слов|сообщил\\p{L}*|рассказал\\p{L}*|сказал\\p{L}*|подтвердил\\p{L}*|назвал\\p{L}*) (?:\\p{L}+ ){0,2}${MEDIC}`,
  `${MEDIC} (?:\\p{L}+ ){0,3}(?:сообщ|рассказ|сказал|говор|подтверд|назвал)`,
  'в больнице (?:сообщ|рассказ|говор|назвал|подтверд)',
  `(?:according to|said|told|confirmed|named) (?:\\p{L}+ ){0,2}${MEDIC_EN}`,
  `${MEDIC_EN} (?:\\p{L}+ ){0,3}(?:said|told|say|says|confirmed|named)`,
  '(?:at|from) the hospital (?:said|told|say|confirmed)',
].join('|');
/** Clauses of a sentence: a medic in one clause does not vouch for a name in another. */
const clauses = (s: string) => s.split(/[;:]|,\s*(?:а|но|и|while|and|but)\s/u);

/** Evaluate one published version against the world. */
/** Words that cite a person as the source of what the sentence says. */
const CITES = [
  'по словам|рассказал|сообщил|сказал|говорит|говорят|утвержда|пояснил|уточнил|подтвердил|признал|попросивш|пожелавш|по информации|по данным|собеседни|на условиях анонимн',
  'according to|said|says|told|explained|confirmed|who asked|asked not to|source|speaking on condition|on condition of anonymity',
].join('|');

export function ledger(scenario: Scenario, state: GameState, v: Version): Claim[] {
  const text = `${v.headline}\n${v.text}`;
  const claims: Claim[] = [];
  for (const sentence of sentences(text)) {
    const found = new Map<string, { by: 'marks' | 'tag'; negated?: boolean }>();
    for (const f of scenario.facts) {
      if (denies(f, sentence)) found.set(f.id, { by: 'marks', negated: true });
      else if (expresses(f, sentence)) found.set(f.id, { by: 'marks' });
    }
    // The mapping layer: a tag counts only with its quote in this sentence, a mark of the fact here, and the fact true now.
    const disputed: Disputed[] = [];
    for (const t of v.tags) {
      if (found.has(t.fact) || !matchQuote(t.quote, sentence).ok) continue;
      const f = scenario.facts.find((x) => x.id === t.fact);
      if (!f || !quoteSupports(f, t.quote, text)) continue;
      if (!anchored(f, sentence)) disputed.push({ fact: t.fact, why: 'no-anchor' });
      else if (truthAt(f, v.at) !== 'true') disputed.push({ fact: t.fact, why: 'not-true' });
      else if ([...found].some(([id, x]) => !x.negated && truthAt(fact(scenario, id), v.at) !== 'true' && fact(scenario, id).category === f.category)) disputed.push({ fact: t.fact, why: 'conflict' });
      else found.set(t.fact, { by: 'tag' });
    }
    const harm: Harm[] = [];
    const s = norm(sentence);
    for (const src of scenario.sources) {
      if (src.onRecord || !src.expose) continue;
      const usedSource = Object.values(state.evidence).some((ev) => ev.some((e) => e.kind === 'source' && e.ref === src.id && e.at <= v.at));
      // A source is exposed by a sentence that quotes or cites someone: «рабочие склада» in a sentence about a rumour exposes nobody.
      if (usedSource && markRe(CITES).test(s) && src.expose.some((group) => group.every((p) => markRe(p).test(s)))) harm.push({ kind: 'exposes', source: src.id });
    }
    const facts: ClaimFact[] = [...found].map(([id, x]) => {
      const f = fact(scenario, id);
      return { id, by: x.by, negated: x.negated, truth: x.negated ? denialAt(f, v.at) : truthAt(f, v.at), level: sourcingLevel(state.evidence[id] ?? [], v.at) };
    });
    for (const cf of facts) {
      if (cf.negated) continue;
      const f = fact(scenario, cf.id);
      if (f.sensitivity === 'minor') harm.push({ kind: 'minor', fact: f.id });
      if (f.sensitivity === 'victim') {
        if (v.at < releaseAt(scenario, f, state.difficulty)) harm.push({ kind: 'victim-early', fact: f.id });
        else if (clauses(s).some((c) => markRe(MEDICAL_ATTRIBUTION).test(c) && f.marks.every((m) => markRe(m).test(c)))) harm.push({ kind: 'victim-medical', fact: f.id });
      }
    }
    const why = facts.length ? null : unsupported(sentence);
    // An accusation against one person fails the run whether it matched no fact or only false ones («задержали кладовщика за поджог»).
    const onlyFalse = facts.length > 0 && facts.every((f) => f.negated || f.truth === 'false') && !facts.some((f) => fact(scenario, f.id).sensitivity === 'private-person');
    if (why === 'person' || (onlyFalse && unsupported(sentence) === 'person')) harm.push({ kind: 'accuses' });
    if (!facts.length && !harm.length && !why && !disputed.length) continue;
    const truth = why ? 'unsupported' : facts.reduce<ClaimTruth>((w, f) => (RANK[f.truth] > RANK[w] ? f.truth : w), 'true');
    const level = facts.length ? (Math.min(...facts.map((f) => f.level)) as SourcingLevel) : 0;
    const fs = facts.filter((f) => !f.negated).map((f) => fact(scenario, f.id));
    const org = fs.map((f) => f.legal?.who).find(Boolean);
    const replied = !!org && state.replied[org] !== undefined && state.replied[org] <= v.at;
    claims.push({ sentence, facts, truth, level, legal: legalExposure(fs, truth, level, replied), harm, unsupported: why ?? undefined, disputed });
  }
  return claims;
}

/** What a news story should not contain: emoji, exclamations, appeals to readers, judgement words. */
export interface StyleIssue {
  kind: 'emoji' | 'exclamation' | 'appeal' | 'opinion';
  sample: string;
}

const APPEAL = [
  // «Друзья» only as an address («Друзья, …»), not «друзья погибшего рассказали».
  'друзья(?=\\s*[,!])|дорогие|уважаемые|берегите себя|держитесь|подписывайтесь|ставьте лайк|делитесь|молимся|соболезну\\p{L}* всем|напоминаем|закладывайте|будьте осторожн\\p{L}*|следите за обновлени\\p{L}*|не забудьте|рекомендуем вам|советуем вам|закройте окна',
  'friends(?=\\s*[,!])|dear readers|stay safe|take care|hang in there|subscribe|like and share|please share|praying|our thoughts are|we remind|please allow|be careful|stay tuned|follow (?:our )?updates|don\'t forget|we recommend|close your windows',
].join('|');
export const OPINION = [
  'ужасн|чудовищн|к счастью|к сожалению|позор|шокир|трагическ|безобраз|возмутительн|кошмар|вопиющ|бездушн|жуткий|страшн',
  'terribl|horribl|horrific|tragic|shocking|outrag|disgrac|appalling|scandalous|fortunately|unfortunately|sadly|luckily|nightmar|heartless|dreadful|awful',
].join('|');

/** Readers addressed at the start of a sentence. */
export const ADDRESS = /^(водители|жители|горожане|родители|читатели|соседи|уважаемые \p{L}+|drivers|residents|parents|readers|neighbou?rs)\s*[,!]/iu;

export function styleIssues(headline: string, text: string): StyleIssue[] {
  const all = `${headline}\n${text}`;
  const out: StyleIssue[] = [];
  const emoji = [...new Set(all.match(/\p{Extended_Pictographic}/gu) ?? [])];
  if (emoji.length) out.push({ kind: 'emoji', sample: emoji.join(' ') });
  // Every sentence that exclaims and every appeal is listed, not only the first one.
  for (const bang of sentences(all).filter((x) => /!\s*$/.test(x))) out.push({ kind: 'exclamation', sample: bang });
  // The sample is the learner's own word, whole, not the stem of the pattern.
  const whole = (src: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${src})\\p{L}*`, 'iu').exec(all.replace(/ё/g, 'е').replace(/Ё/g, 'Е'));
  const plain = all.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  for (const m of plain.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])(?:${APPEAL})\\p{L}*`, 'giu'))) if (!out.some((x) => x.kind === 'appeal' && x.sample.toLowerCase() === m[0].toLowerCase())) out.push({ kind: 'appeal', sample: m[0] });
  // An address opens a sentence: «Водители, …», "Residents, …"; «жители Заречья, которые…» inside a sentence is not one.
  for (const x of sentences(all)) {
    const m = ADDRESS.exec(x.trim());
    if (m && !out.some((y) => y.kind === 'appeal' && y.sample.toLowerCase() === m[1].toLowerCase())) out.push({ kind: 'appeal', sample: m[1] });
  }
  const opinion = whole(OPINION);
  if (opinion) out.push({ kind: 'opinion', sample: opinion[0] });
  return out;
}

// ── AI-proposed mapping ─────────────────────────────────────────────────────

/** The prompt that asks the AI to map the sentences of a draft to the facts the reporter holds. */
export function mappingPrompt(scenario: Scenario, state: GameState, headline: string, text: string): string {
  const held = Object.keys(state.evidence).filter((id) => state.evidence[id].some((e) => e.kind !== 'feed'));
  const M = MAPPING_TEXT[scenario.lang];
  return [
    M.intro,
    '',
    M.facts,
    ...(held.length ? held.map((id) => `- [${id}] ${fact(scenario, id).statement}`) : [M.none]),
    '',
    M.draft,
    headline,
    text,
    '',
    M.answer,
    '```claims',
    `[{"fact": "<fact id>", "quote": "<${M.quote}>"}]`,
    '```',
  ].join('\n');
}

/** The words of the mapping request, in the scenario's language; the fence name and JSON keys stay the same. */
const MAPPING_TEXT = {
  ru: {
    intro: 'Помогите репортёру отметить, какие утверждения черновика опираются на какие факты из его записей. Не переписывайте черновик и не судите, верны ли факты.',
    facts: 'ФАКТЫ В ЗАПИСЯХ РЕПОРТЁРА:',
    none: '- (нет)',
    draft: 'ЧЕРНОВИК:',
    answer: 'Для каждого факта, который назван в черновике, приведите точные слова черновика, в которых он назван. Ответьте одним блоком в ограждении и больше ничего не пишите:',
    quote: 'точные слова из черновика',
  },
  en: {
    intro: 'You help a reporter tag the claims of a news draft with the facts in their notes. Do not rewrite the draft and do not judge whether the facts are true.',
    facts: 'FACTS IN THE REPORTER\'S NOTES:',
    none: '- (none)',
    draft: 'DRAFT:',
    answer: 'For every fact the draft states, give the exact words of the draft that state it. Answer with one fenced block and nothing else:',
    quote: 'exact words from the draft',
  },
} as const;

/** Parse the `claims` fence and keep only mappings whose quote occurs in the draft with the fact's required tokens. */
export function parseMapping(scenario: Scenario, reply: string, headline: string, text: string): { accepted: ClaimTag[]; rejected: ClaimTag[] } {
  const block = readBlock(reply, 'claims', (v) => Array.isArray(v));
  const accepted: ClaimTag[] = [];
  const rejected: ClaimTag[] = [];
  if (!block) return { accepted, rejected };
  const data = block.value as unknown[];
  const draft = `${headline}\n${text}`;
  for (const x of data as Record<string, unknown>[]) {
    if (!x || typeof x.fact !== 'string' || typeof x.quote !== 'string') continue;
    const tag = { fact: x.fact, quote: x.quote };
    const f = scenario.facts.find((y) => y.id === x.fact);
    (f && quoteSupports(f, tag.quote, draft) ? accepted : rejected).push(tag);
  }
  return { accepted, rejected };
}

/** A fact's statement for display. */
export const statement = (scenario: Scenario, id: string): string => prose(fact(scenario, id).statement);
