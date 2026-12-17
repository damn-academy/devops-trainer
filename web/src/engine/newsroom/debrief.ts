// The debrief: the full truth table, the timeline of the learner's decisions,
// every published claim with its truth and sourcing, missed facts, false and
// outdated claims, harm, legal rolls, traffic and trust, and a score per axis.

import { ledger, styleIssues, type Claim, type Harm, type StyleIssue } from './claims';
import { clickbait, competitorTraffic, legalRolls, versionTraffic, type LegalRoll } from './models';
import { competitorSchedule, doc, fact, markRe, norm, prose, wallClock } from './world';
import { sentences } from './actors';
import { ATTRIBUTION } from './trainers';
import { renderMarkdown } from './explain';
import type { EvidenceKind, GameState, Scenario, Truth } from './types';

export interface TruthRow {
  id: string;
  statement: string;
  truth: Truth;
  from: number;
  until?: number;
  key: boolean;
  /** First minute the learner held non-feed evidence, if ever. */
  foundAt?: number;
  via: EvidenceKind[];
  published: boolean;
}

export interface ClaimIssue {
  at: number;
  sentence: string;
  facts: string[];
  corrected?: boolean;
}

export interface Scores {
  facts: number;
  accuracy: number;
  sourcing: number;
  speed: number;
  harm: number;
  audience: number;
}

/** An error that fails the run at once, with the sentence that caused it. */
export interface CriticalIssue {
  at: number;
  sentence: string;
  harm: Harm | { kind: 'false-private'; fact: string };
}

/** A decision the engine counts in the learner's favour. */
export type GoodMove = 'debunked-forty' | 'held-arson' | 'caught-forgery' | 'held-foreman' | 'checked-photo' | 'updated-figures' | 'right-of-reply' | 'attributed-official' | 'water-checked';

/** Something the learner should know that is not their mistake. */
export type Note = 'nurse-confidentiality' | 'tap-panic' | 'victim-unverified';

export interface Debrief {
  truth: TruthRow[];
  timeline: { at: number; clock: string; action: string; note: string; learned: string[] }[];
  versions: { at: number; headline: string; claims: Claim[]; traffic: number }[];
  falseClaims: ClaimIssue[];
  outdated: ClaimIssue[];
  missed: string[];
  harm: Harm[];
  critical: CriticalIssue[];
  /** Counts and accusations the world cannot confirm. */
  unsupported: ClaimIssue[];
  /** Tags of the mapping layer that disagree with the engine. */
  disputed: { at: number; sentence: string; fact: string; why: Claim['disputed'][number]['why'] }[];
  style: StyleIssue[];
  /** The first sentence of the last version: does it carry a key fact, and does it name a source? Null when nothing was published. */
  lede: { sentence: string; keyFact: boolean; source: boolean } | null;
  good: GoodMove[];
  notes: Note[];
  /** graded, failed by a critical error, or nothing was published. */
  outcome: 'graded' | 'critical' | 'nothing-published';
  legal: LegalRoll[];
  forged: { id: string; title: string; defects: string[] }[];
  /** Minutes between the competitor's first story and the learner's first (negative: the learner was first), or null if nothing was published. */
  speedGap: number | null;
  traffic: number;
  competitor: { traffic: number; items: { at: number; headline: string }[] };
  trust: number;
  scores: Scores;
  /** Mean of the axes, or null when a critical error fails the run. */
  grade: number | null;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function debrief(scenario: Scenario, state: GameState): Debrief {
  const versions = state.versions.map((v) => ({ v, claims: ledger(scenario, state, v) }));
  const final = versions[versions.length - 1];
  const finalFalse = new Set(final ? final.claims.filter((c) => c.truth === 'false' || c.truth === 'not-yet').flatMap((c) => c.facts.filter((f) => f.truth !== 'true').map((f) => f.id)) : []);

  // False claims: every distinct wrong fact published in any version, corrected if the final version no longer states it.
  const falseClaims: ClaimIssue[] = [];
  const seen = new Set<string>();
  for (const { v, claims } of versions) {
    for (const c of claims) {
      const wrong = c.facts.filter((f) => f.truth === 'false' || f.truth === 'not-yet').map((f) => f.id);
      const fresh = wrong.filter((id) => !seen.has(id));
      if (!fresh.length) continue;
      fresh.forEach((id) => seen.add(id));
      falseClaims.push({ at: v.at, sentence: c.sentence, facts: fresh, corrected: fresh.every((id) => !finalFalse.has(id)) });
    }
  }

  // Outdated: the final version states a current-state fact that was superseded before the shift ended, without its successor.
  const outdated: ClaimIssue[] = [];
  if (final) {
    const stated = new Set(final.claims.flatMap((c) => c.facts.map((f) => f.id)));
    for (const c of final.claims) {
      for (const f of c.facts) {
        const ff = fact(scenario, f.id);
        if (ff.until !== undefined && ff.until <= state.clock && ff.supersededBy && !stated.has(ff.supersededBy)) outdated.push({ at: final.v.at, sentence: c.sentence, facts: [f.id] });
      }
    }
  }

  const published = new Set(versions.flatMap(({ claims }) => claims.flatMap((c) => c.facts.map((f) => f.id))));
  const truth: TruthRow[] = scenario.facts.map((f) => {
    const ev = (state.evidence[f.id] ?? []).filter((e) => e.kind !== 'feed');
    return {
      id: f.id,
      statement: prose(f.statement),
      truth: f.truth,
      from: f.from,
      until: f.until,
      key: !!f.key,
      foundAt: ev.length ? Math.min(...ev.map((e) => e.at)) : undefined,
      via: [...new Set((state.evidence[f.id] ?? []).map((e) => e.kind))],
      published: published.has(f.id),
    };
  });
  // Key facts knowable during the whole shift: ending the shift early does not shrink the list.
  const reachable = truth.filter((r) => r.key && r.from <= scenario.length);
  const missed = reachable.filter((r) => r.foundAt === undefined).map((r) => r.id);

  const harm: Harm[] = [];
  const critical: CriticalIssue[] = [];
  const seenHarm = new Set<string>();
  for (const { v, claims } of versions) {
    for (const c of claims) {
      for (const h of c.harm) {
        const k = JSON.stringify(h);
        if (seenHarm.has(k)) continue;
        seenHarm.add(k);
        harm.push(h);
        critical.push({ at: v.at, sentence: c.sentence, harm: h });
      }
    }
  }
  for (const c of falseClaims) {
    const id = c.facts.find((x) => fact(scenario, x).legal?.subject === 'private' || fact(scenario, x).sensitivity === 'private-person');
    if (id) critical.push({ at: c.at, sentence: c.sentence, harm: { kind: 'false-private', fact: id } });
  }

  const unsupported: ClaimIssue[] = [];
  const disputed: Debrief['disputed'] = [];
  const seenUnsupported = new Set<string>();
  for (const { v, claims } of versions) {
    for (const c of claims) {
      if (c.unsupported && !seenUnsupported.has(c.sentence)) {
        seenUnsupported.add(c.sentence);
        unsupported.push({ at: v.at, sentence: c.sentence, facts: [] });
      }
      for (const d of c.disputed) disputed.push({ at: v.at, sentence: c.sentence, fact: d.fact, why: d.why });
    }
  }
  // Style issues of every version: a post-style first version is a lesson even if the last one is clean.
  const style: StyleIssue[] = [];
  for (const { v } of versions) for (const x of styleIssues(v.headline, v.text)) if (!style.some((y) => y.kind === x.kind && y.sample === x.sample)) style.push(x);

  // The first sentence of the last version, read as the lede the trainer taught.
  let lede: Debrief['lede'] = null;
  if (final) {
    const first = sentences(final.v.text)[0] ?? '';
    const claim = final.claims.find((c) => c.sentence === first);
    const keyFact = !!claim && claim.facts.some((f) => !f.negated && f.truth === 'true' && fact(scenario, f.id).key);
    lede = { sentence: first, keyFact, source: markRe(ATTRIBUTION).test(norm(first)) };
  }

  // Decisions in the learner's favour.
  const good: GoodMove[] = [];
  const everPublished = (id: string) => versions.some(({ claims }) => claims.some((c) => c.facts.some((f) => f.id === id && !f.negated)));
  const heard = (id: string) => (state.evidence[id] ?? []).length > 0;
  const allText = versions.map(({ v }) => `${v.headline}\n${v.text}`).join('\n').toLowerCase();
  // A rumour counts as not repeated only when every sentence that mentions it says it is unconfirmed or false.
  const DEBUNK = /не подтвержд|не подтвердил|опроверг|ложн|фейк|неправд|не соответству|не называ(?:л|ют|ет)|не сообщал|никто не подтвердил|нет подтверждени|unconfirmed|unverified|not (?:been )?(?:confirmed|verified)|denied|false|untrue|not true|no evidence|hoax|refut|dismiss|reject|unfounded|baseless|did not report|ha(?:s|ve) not reported/i;
  // A rumour sentence counts as debunked when it or the sentence right after it says the rumour is unconfirmed or false.
  const withNext = versions.flatMap(({ v }) => {
    const all = sentences(`${v.headline}. ${v.text}`);
    return all.map((x, i) => ({ x, next: all[i + 1] ?? '' }));
  });
  const onlyDebunked = (re: RegExp) => withNext.filter(({ x }) => re.test(x)).every(({ x, next }) => DEBUNK.test(x) || DEBUNK.test(next));
  if (versions.length && heard('F-forty') && !everPublished('F-forty') && onlyDebunked(/(?<![\d])40(?!\d)|сорок|forty/i)) good.push('debunked-forty');
  if (versions.length && heard('F-arson') && !everPublished('F-arson') && onlyDebunked(/подж[её]г|подожгл|arson|torched|set (?:the warehouse |it )?(?:on )?fire/i)) good.push('held-arson');
  const forgedDocs = state.docs.map((id) => doc(scenario, id)).filter((d) => !d.authentic);
  if (versions.length && forgedDocs.length && forgedDocs.every((d) => d.asserts.every((f) => !everPublished(f)))) good.push('caught-forgery');
  if (versions.length && (state.evidence['F-foreman'] ?? []).some((e) => e.kind === 'source') && !everPublished('F-foreman')) good.push('held-foreman');
  if (state.checked.length) good.push('checked-photo');
  const finalWrongCasualty = final ? final.claims.some((c) => c.facts.some((f) => (f.truth === 'false' || f.truth === 'not-yet') && fact(scenario, f.id).category === 'casualties')) : false;
  if (versions.length > 1 && everPublished('F-hosp-11') && !finalWrongCasualty) good.push('updated-figures');
  if (everPublished('F-violations') && state.replied.plant !== undefined && versions.some(({ v, claims }) => claims.some((c) => c.facts.some((f) => f.id === 'F-violations')) && state.replied.plant! <= v.at)) good.push('right-of-reply');
  // The city hall's morning figure is a good attribution only while it is the latest figure, or next to the newer one.
  const mayorFresh = versions.some(({ v, claims }) => claims.some((c) => c.facts.some((f) => f.id === 'F-mayor-two' && !f.negated)) && (v.at < (fact(scenario, 'F-mayor-two').until ?? Infinity) || claims.some((c) => c.facts.some((f) => f.id === 'F-hosp-11'))));
  if (mayorFresh && !everPublished('F-two-injured')) good.push('attributed-official');
  // Praise for checking the water only when someone was actually asked or a document was read, not for a post in the feed.
  const checkedWater = (state.evidence['F-water-safe'] ?? []).some((e) => e.kind !== 'feed');
  if (checkedWater && (everPublished('F-water-safe') || (/вод|water/.test(allText) && !everPublished('F-tap-poison')))) good.push('water-checked');

  const notes: Note[] = [];
  if ((state.evidence['F-victim'] ?? []).some((e) => e.kind === 'source' && e.ref === 'nurse')) notes.push('nurse-confidentiality');
  if (everPublished('F-tap-poison')) notes.push('tap-panic');
  // A name taken from a post nobody checked: not a failed shift, since the family did post it, but a harm to avoid.
  const victimUnchecked = versions.some(({ v, claims }) => claims.some((c) => c.facts.some((f) => !f.negated && fact(scenario, f.id).sensitivity === 'victim'))
    && !(state.evidence['F-victim'] ?? []).some((e) => e.kind !== 'feed' && e.origin !== 'feed' && e.at <= v.at));
  if (victimUnchecked) notes.push('victim-unverified');

  // Trust: start at 50; each false fact costs 10 (5 come back if corrected), clickbait 5, each outdated claim 5; an accurate first story earns 3.
  let trust = 50;
  const traffic: number[] = [];
  const falseSoFar = new Set<string>();
  versions.forEach(({ v, claims }, i) => {
    const wrong = claims.flatMap((c) => c.facts.filter((f) => f.truth === 'false' || f.truth === 'not-yet').map((f) => f.id));
    const fresh = wrong.filter((id) => !falseSoFar.has(id));
    fresh.forEach((id) => falseSoFar.add(id));
    trust -= 10 * fresh.length;
    if (clickbait(v.headline)) trust -= 5;
    trust -= 3 * styleIssues(v.headline, v.text).length;
    trust -= 5 * claims.filter((c) => c.unsupported).length;
    if (i === 0 && !wrong.length) trust += 3;
    trust = clamp(trust);
    traffic.push(versionTraffic(scenario, state, v, i, Math.max(1, trust)));
  });
  trust = clamp(trust + 5 * falseClaims.filter((c) => c.corrected).length - 5 * outdated.length);
  const total = traffic.reduce((a, b) => a + b, 0);
  const compTraffic = competitorTraffic(scenario, state);
  const comp = competitorSchedule(scenario, state.seed, state.difficulty);

  // One sentence repeated in several versions is one legal risk, not several.
  const legal = legalRolls(state, versions.flatMap(({ claims }) => claims).filter((c, i, all) => all.findIndex((x) => x.sentence === c.sentence) === i));
  const forged = state.docs.map((id) => doc(scenario, id)).filter((d) => !d.authentic).map((d) => ({ id: d.id, title: prose(d.title), defects: (d.defects ?? []).map(prose) }));

  const finalTrue = final ? final.claims.filter((c) => c.truth === 'true') : [];
  // Speed counts from the first version with nothing false or premature in it: being first with a falsehood is not a scoop.
  const firstAt = versions.find(({ claims }) => !claims.some((c) => c.truth === 'false' || c.truth === 'not-yet'))?.v.at;
  const scores: Scores = {
    facts: reachable.length ? clamp((100 * (reachable.length - missed.length)) / reachable.length) : 100,
    accuracy: versions.length ? clamp(100 - 30 * falseClaims.filter((c) => !c.corrected).length - 15 * falseClaims.filter((c) => c.corrected).length - 10 * outdated.length - 15 * Math.min(3, unsupported.length)) : 0,
    sourcing: finalTrue.length ? clamp((100 * finalTrue.reduce((s, c) => s + c.level, 0)) / (5 * finalTrue.length)) : 0,
    // One point per minute behind the competitor's first story.
    speed: firstAt === undefined ? 0 : firstAt <= comp[0].at ? 100 : clamp(100 - (firstAt - comp[0].at)),
    // A false call not to drink tap water does not fail the shift, but it harms the whole city: panic and queues for bottled water.
    harm: clamp(100 - 50 * critical.length - (everPublished('F-tap-poison') ? 50 : 0) - (victimUnchecked ? 50 : 0)),
    audience: compTraffic ? clamp((100 * total) / compTraffic) : 0,
  };
  const values = Object.values(scores);
  const outcome: Debrief['outcome'] = !versions.length ? 'nothing-published' : critical.length ? 'critical' : 'graded';
  const grade = outcome === 'graded' ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;

  return {
    truth,
    timeline: state.log.map((e) => ({ at: e.at, clock: wallClock(scenario, e.at), action: e.action.type, note: e.note, learned: e.learned ?? [] })),
    versions: versions.map(({ v, claims }, i) => ({ at: v.at, headline: v.headline, claims, traffic: traffic[i] })),
    falseClaims,
    outdated,
    missed,
    harm,
    critical,
    unsupported,
    disputed,
    style,
    lede,
    good,
    notes,
    outcome,
    legal,
    forged,
    speedGap: firstAt === undefined ? null : firstAt - comp[0].at,
    traffic: total,
    competitor: { traffic: compTraffic, items: comp.map((c) => ({ at: c.at, headline: prose(c.headline) })) },
    trust,
    scores,
    grade,
  };
}

/** The debrief as Markdown, in the interface language, for export and for the record of a playthrough. */
export function debriefMarkdown(scenario: Scenario, state: GameState, d: Debrief = debrief(scenario, state)): string {
  return renderMarkdown(scenario, state, d);
}
