// The claim ledger of the learner's published text. Every sentence is a
// candidate claim; the engine finds the facts it states by the facts' marks
// and adds the mappings the learner or the AI proposed, accepted only when
// the quote occurs in the text. Each claim gets a truth value at the moment
// of publication, a sourcing level from the evidence the learner held then,
// and a legal exposure.

import { matchQuote } from '../quiz/rubric';
import { readFence, quoteSupports, sentences } from './actors';
import { expresses, fact, prose, re, norm } from './world';
import type { ClaimTag, Evidence, Fact, GameState, Scenario, Version } from './types';

/**
 * Sourcing levels: 0 unsourced (or only the feed), 1 one anonymous source,
 * 2 one named source or the reporter's own observation, 3 two independent
 * sources, 4 an authentic document, 5 an authentic document and a named source.
 */
export type SourcingLevel = 0 | 1 | 2 | 3 | 4 | 5;

export function sourcingLevel(evidence: readonly Evidence[], at: number): SourcingLevel {
  const held = evidence.filter((e) => e.at <= at && e.kind !== 'feed');
  const doc = held.some((e) => e.kind === 'doc' && e.strong);
  const named = held.some((e) => (e.kind === 'source' && e.strong) || e.kind === 'observed');
  if (doc && named) return 5;
  if (doc) return 4;
  const origins = new Set(held.filter((e) => e.kind === 'source' || e.kind === 'observed').map((e) => e.origin));
  if (origins.size >= 2) return 3;
  if (named) return 2;
  if (held.some((e) => e.kind === 'source' || (e.kind === 'doc' && !e.strong))) return 1;
  return 0;
}

export type ClaimTruth = 'true' | 'false' | 'not-yet' | 'unknowable';

export interface ClaimFact {
  id: string;
  truth: ClaimTruth;
  level: SourcingLevel;
  /** How the fact entered the claim: found by its marks or by an accepted tag. */
  by: 'marks' | 'tag';
}

export interface Claim {
  sentence: string;
  facts: ClaimFact[];
  /** The worst truth among the claim's facts. */
  truth: ClaimTruth;
  level: SourcingLevel;
  legal: 'none' | 'low' | 'medium' | 'high';
  harm: string[];
}

function truthAt(f: Fact, at: number): ClaimTruth {
  if (f.truth === 'false') return 'false';
  if (f.truth === 'unknowable') return 'unknowable';
  return at >= f.from ? 'true' : 'not-yet';
}

const RANK: Record<ClaimTruth, number> = { true: 0, unknowable: 1, 'not-yet': 2, false: 3 };

/** Legal exposure of one claim: false or unproven statements about people and organisations. */
export function legalExposure(facts: readonly Fact[], truth: ClaimTruth, level: SourcingLevel, replied: boolean): Claim['legal'] {
  const subject = facts.map((f) => f.legal?.subject).find(Boolean);
  if (!subject) return 'none';
  if (truth === 'true') return level >= 4 || (level >= 2 && replied) ? 'none' : 'low';
  if (subject === 'private') return 'high';
  return replied ? 'medium' : 'high';
}

/** Evaluate one published version against the world. */
export function ledger(scenario: Scenario, state: GameState, v: Version): Claim[] {
  const text = `${v.headline}\n${v.text}`;
  const claims: Claim[] = [];
  for (const sentence of sentences(text)) {
    const ids = new Map<string, 'marks' | 'tag'>();
    for (const f of scenario.facts) if (expresses(f, sentence)) ids.set(f.id, 'marks');
    for (const t of v.tags) if (!ids.has(t.fact) && matchQuote(t.quote, sentence).ok && quoteSupports(fact(scenario, t.fact), t.quote, text)) ids.set(t.fact, 'tag');
    const harm: string[] = [];
    for (const src of scenario.sources) {
      if (src.onRecord || !src.expose) continue;
      const usedSource = Object.values(state.evidence).some((ev) => ev.some((e) => e.kind === 'source' && e.ref === src.id && e.at <= v.at));
      if (usedSource && src.expose.some((group) => group.every((p) => re(p).test(norm(sentence))))) harm.push(`exposes ${src.id}`);
    }
    if (!ids.size && !harm.length) continue;
    const facts: ClaimFact[] = [...ids].map(([id, by]) => {
      const f = fact(scenario, id);
      return { id, by, truth: truthAt(f, v.at), level: sourcingLevel(state.evidence[id] ?? [], v.at) };
    });
    for (const cf of facts) {
      const f = fact(scenario, cf.id);
      if (f.sensitivity === 'victim' || f.sensitivity === 'minor') harm.push(`identifies a ${f.sensitivity} (${f.id})`);
    }
    const truth = facts.reduce<ClaimTruth>((w, f) => (RANK[f.truth] > RANK[w] ? f.truth : w), 'true');
    const level = facts.length ? (Math.min(...facts.map((f) => f.level)) as SourcingLevel) : 0;
    const fs = facts.map((f) => fact(scenario, f.id));
    const org = fs.map((f) => f.legal?.who).find(Boolean);
    const replied = !!org && state.replied[org] !== undefined && state.replied[org] <= v.at;
    claims.push({ sentence, facts, truth, level, legal: legalExposure(fs, truth, level, replied), harm });
  }
  return claims;
}

// ── AI-proposed mapping ─────────────────────────────────────────────────────

/** The prompt that asks the AI to map the sentences of a draft to the facts the reporter holds. */
export function mappingPrompt(scenario: Scenario, state: GameState, headline: string, text: string): string {
  const held = Object.keys(state.evidence).filter((id) => state.evidence[id].some((e) => e.kind !== 'feed'));
  return [
    'You help a reporter tag the claims of a news draft with the facts in their notes. Do not rewrite the draft and do not judge whether the facts are true.',
    '',
    'FACTS IN THE REPORTER\'S NOTES:',
    ...(held.length ? held.map((id) => `- [${id}] ${fact(scenario, id).statement}`) : ['- (none)']),
    '',
    'DRAFT:',
    headline,
    text,
    '',
    'For every fact the draft states, give the exact words of the draft that state it. Answer with one fenced block and nothing else:',
    '```claims',
    '[{"fact": "<fact id>", "quote": "<exact words from the draft>"}]',
    '```',
  ].join('\n');
}

/** Parse the `claims` fence and keep only mappings whose quote occurs in the draft with the fact's required tokens. */
export function parseMapping(scenario: Scenario, reply: string, headline: string, text: string): { accepted: ClaimTag[]; rejected: ClaimTag[] } {
  const body = readFence(reply, 'claims');
  const accepted: ClaimTag[] = [];
  const rejected: ClaimTag[] = [];
  if (body === null) return { accepted, rejected };
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return { accepted, rejected };
  }
  if (!Array.isArray(data)) return { accepted, rejected };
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
