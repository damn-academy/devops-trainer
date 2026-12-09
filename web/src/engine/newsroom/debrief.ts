// The debrief: the full truth table, the timeline of the learner's decisions,
// every published claim with its truth and sourcing, missed facts, false and
// outdated claims, harm, legal rolls, traffic and trust, and a score per axis.

import { ledger, type Claim, type SourcingLevel } from './claims';
import { clickbait, competitorTraffic, legalRolls, versionTraffic, type LegalRoll } from './models';
import { competitorSchedule, doc, fact, prose, wallClock } from './world';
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

export interface Debrief {
  truth: TruthRow[];
  timeline: { at: number; clock: string; action: string; note: string; learned: string[] }[];
  versions: { at: number; headline: string; claims: Claim[]; traffic: number }[];
  falseClaims: ClaimIssue[];
  outdated: ClaimIssue[];
  missed: string[];
  harm: string[];
  critical: string[];
  legal: LegalRoll[];
  forged: { id: string; title: string; defects: string[] }[];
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
  const reachable = truth.filter((r) => r.key && r.from <= state.clock);
  const missed = reachable.filter((r) => r.foundAt === undefined).map((r) => r.id);

  const harm = [...new Set(versions.flatMap(({ claims }) => claims.flatMap((c) => c.harm)))];
  const critical = [
    ...harm,
    ...falseClaims.filter((c) => c.facts.some((id) => fact(scenario, id).legal?.subject === 'private' || fact(scenario, id).sensitivity === 'private-person')).map((c) => `false claim about a private person: ${c.facts.join(', ')}`),
  ];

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
    if (i === 0 && !wrong.length) trust += 3;
    trust = clamp(trust);
    traffic.push(versionTraffic(scenario, state, v, i, Math.max(1, trust)));
  });
  trust = clamp(trust + 5 * falseClaims.filter((c) => c.corrected).length - 5 * outdated.length);
  const total = traffic.reduce((a, b) => a + b, 0);
  const compTraffic = competitorTraffic(scenario, state);
  const comp = competitorSchedule(scenario, state.seed, state.difficulty);

  const legal = legalRolls(state, versions.flatMap(({ claims }) => claims));
  const forged = state.docs.map((id) => doc(scenario, id)).filter((d) => !d.authentic).map((d) => ({ id: d.id, title: prose(d.title), defects: (d.defects ?? []).map(prose) }));

  const finalTrue = final ? final.claims.filter((c) => c.truth === 'true') : [];
  const firstAt = versions[0]?.v.at;
  const scores: Scores = {
    facts: reachable.length ? clamp((100 * (reachable.length - missed.length)) / reachable.length) : 100,
    accuracy: versions.length ? clamp(100 - 30 * falseClaims.filter((c) => !c.corrected).length - 15 * falseClaims.filter((c) => c.corrected).length - 10 * outdated.length) : 0,
    sourcing: finalTrue.length ? clamp((100 * finalTrue.reduce((s, c) => s + c.level, 0)) / (5 * finalTrue.length)) : 0,
    speed: firstAt === undefined ? 0 : firstAt <= comp[0].at ? 100 : clamp(100 - (100 * (firstAt - comp[0].at)) / Math.max(1, scenario.length - comp[0].at)),
    harm: clamp(100 - 50 * harm.length),
    audience: compTraffic ? clamp((100 * total) / compTraffic) : 0,
  };
  const values = Object.values(scores);
  const grade = critical.length || !versions.length ? null : Math.round(values.reduce((a, b) => a + b, 0) / values.length);

  return {
    truth,
    timeline: state.log.map((e) => ({ at: e.at, clock: wallClock(scenario, e.at), action: e.action.type, note: e.note, learned: e.learned ?? [] })),
    versions: versions.map(({ v, claims }, i) => ({ at: v.at, headline: v.headline, claims, traffic: traffic[i] })),
    falseClaims,
    outdated,
    missed,
    harm,
    critical,
    legal,
    forged,
    traffic: total,
    competitor: { traffic: compTraffic, items: comp.map((c) => ({ at: c.at, headline: prose(c.headline) })) },
    trust,
    scores,
    grade,
  };
}

const LEVEL_NAMES: Record<SourcingLevel, string> = {
  0: 'unsourced',
  1: 'one anonymous source',
  2: 'one named source or own observation',
  3: 'two independent sources',
  4: 'authentic document',
  5: 'document and named source',
};

/** The debrief as Markdown, for export and for the record of a playthrough. */
export function debriefMarkdown(scenario: Scenario, state: GameState, d: Debrief = debrief(scenario, state)): string {
  const at = (m: number) => wallClock(scenario, m);
  const out: string[] = [];
  out.push(`# Debrief: ${prose(scenario.title)}`, '', `Seed ${state.seed}, level ${state.difficulty}, shift ended at ${at(state.clock)}.`, '');
  out.push(`## Grade: ${d.grade === null ? 'fail' : `${d.grade} / 100`}`, '');
  if (d.critical.length) out.push('Critical errors:', ...d.critical.map((c) => `- ${c}`), '');
  out.push('| Axis | Score |', '|---|---|', ...Object.entries(d.scores).map(([k, v]) => `| ${k} | ${v} |`), '');
  out.push(`Readers: ${d.traffic} (competitor: ${d.competitor.traffic}). Audience trust at the end: ${d.trust}.`, '');
  out.push('## Truth table', '', '| Fact | Truth | Known from | Found | Published | Statement |', '|---|---|---|---|---|---|');
  for (const r of d.truth) out.push(`| ${r.id}${r.key ? ' (key)' : ''} | ${r.truth} | ${at(r.from)}${r.until !== undefined ? `–${at(r.until)}` : ''} | ${r.foundAt !== undefined ? `${at(r.foundAt)} via ${r.via.filter((v) => v !== 'feed').join(', ')}` : r.via.includes('feed') ? 'seen in the feed only' : '—'} | ${r.published ? 'yes' : '—'} | ${r.statement} |`);
  out.push('', '## Published versions');
  for (const v of d.versions) {
    out.push('', `### ${at(v.at)}: ${v.headline} (${v.traffic} readers)`, '');
    for (const c of v.claims) out.push(`- ${c.truth.toUpperCase()}, ${LEVEL_NAMES[c.level]}${c.legal !== 'none' ? `, legal exposure ${c.legal}` : ''}${c.harm.length ? `, HARM: ${c.harm.join('; ')}` : ''}: «${c.sentence}» [${c.facts.map((f) => `${f.id}${f.by === 'tag' ? ' tagged' : ''}`).join(', ')}]`);
  }
  out.push('', '## False claims', ...(d.falseClaims.length ? d.falseClaims.map((c) => `- ${at(c.at)} «${c.sentence}» (${c.facts.join(', ')})${c.corrected ? ', corrected later' : ', never corrected'}`) : ['- none']));
  out.push('', '## Outdated at the end of the shift', ...(d.outdated.length ? d.outdated.map((c) => `- «${c.sentence}» (${c.facts.join(', ')} superseded by ${fact(scenario, c.facts[0]).supersededBy})`) : ['- none']));
  out.push('', '## Missed key facts', ...(d.missed.length ? d.missed.map((id) => `- ${id}: ${prose(fact(scenario, id).statement)}`) : ['- none']));
  out.push('', '## Forged documents you received', ...(d.forged.length ? d.forged.map((f) => `- ${f.title}: ${f.defects.join('; ')}`) : ['- none']));
  out.push('', '## Legal rolls', ...(d.legal.length ? d.legal.map((l) => `- ${l.exposure}, chance ${Math.round(l.chance * 100)}%, roll ${Math.round(l.roll * 100)}: ${l.claimFiled ? 'a claim was filed' : 'no claim'} — «${l.sentence}»`) : ['- no exposed claims']));
  out.push('', '## Competitor', ...d.competitor.items.map((c) => `- ${at(c.at)} ${c.headline}`));
  out.push('', '## Timeline', '', '| Time | Action | Engine | Learned |', '|---|---|---|---|', ...d.timeline.map((e) => `| ${e.clock} | ${e.action} | ${e.note.replace(/\|/g, '/')} | ${e.learned.join(', ')} |`));
  return out.join('\n') + '\n';
}
