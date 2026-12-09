// The world of a run: scenario validation, seeded random streams per
// subsystem, the clock, and what is knowable when. Everything here is pure.

import { mulberry32 } from '../deptsim/model';
import type { Difficulty, Doc, Fact, LevelParams, Post, Scenario, Source } from './types';

/** Remove the placeholder marker from authored prose before it is shown. */
export function prose(s: string): string {
  return s.replace(/^RU-DRAFT:\s*/, '');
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
  return s.toLowerCase().replace(/ё/g, 'е');
}

const cache = new Map<string, RegExp>();
export function re(src: string): RegExp {
  let r = cache.get(src);
  if (!r) {
    r = new RegExp(src, 'iu');
    cache.set(src, r);
  }
  return r;
}

/** Does a sentence assert the fact (every mark matches, no `unless` matches)? */
export function expresses(fact: Fact, sentence: string): boolean {
  const s = norm(sentence);
  return fact.marks.every((m) => re(m).test(s)) && !(fact.unless ?? []).some((u) => re(u).test(s));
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
    for (const m of [...f.marks, ...(f.unless ?? []), ...(f.need ?? [])]) {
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
