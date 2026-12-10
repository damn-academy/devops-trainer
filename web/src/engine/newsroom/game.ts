// The game reducer: a pure function from (scenario, state, action) to the next
// state. The log of actions is the whole game: replaying it with the same seed
// gives the same world, which is what saving, tests and the debrief rely on.

import { allowedNow, checkReveal, classifyPrompt, parseAction, quoteSupports, revealPrompt } from './actors';
import { between, doc, fact, inLevel, levelOf, source, stream, visibleFeed } from './world';
import type { Action, Difficulty, Evidence, GameState, LogEntry, Scenario } from './types';

/** Minutes each kind of action takes. */
export const COST = { call: 5, ask: 5, request: 10, checkImage: 15, publish: 20, update: 10 } as const;
/** Failed protocol replies before the engine falls back to the source's template line. */
export const MAX_ATTEMPTS = 3;

export function newGame(scenario: Scenario, seed: number, difficulty: Difficulty): GameState {
  const level = levelOf(scenario, difficulty);
  const state: GameState = {
    scenario: scenario.id,
    seed: seed >>> 0,
    difficulty,
    clock: 0,
    budget: level.budget,
    trust: Object.fromEntries(scenario.sources.map((s) => [s.id, Math.max(0, Math.min(100, s.trust + level.trustShift))])),
    contacts: [...scenario.contacts],
    line: null,
    conversations: {},
    evidence: {},
    requested: {},
    docs: [],
    visited: [],
    checked: [],
    versions: [],
    pending: null,
    log: [],
    replied: {},
    over: false,
  };
  observeFeed(scenario, state);
  return state;
}

function addEvidence(state: GameState, factId: string, e: Evidence): boolean {
  const list = (state.evidence[factId] ??= []);
  if (list.some((x) => x.kind === e.kind && x.ref === e.ref)) return false;
  list.push(e);
  return true;
}

function observeFeed(scenario: Scenario, state: GameState): void {
  for (const p of visibleFeed(scenario, state.seed, state.difficulty, state.clock)) {
    for (const f of p.asserts) addEvidence(state, f, { kind: 'feed', ref: p.id, at: p.at, origin: 'feed', strong: false });
  }
}

function receiveDoc(scenario: Scenario, state: GameState, id: string): string[] {
  if (state.docs.includes(id)) return [];
  state.docs.push(id);
  const d = doc(scenario, id);
  return d.asserts.filter((f) => addEvidence(state, f, { kind: 'doc', ref: id, at: state.clock, origin: `doc:${id}`, strong: d.authentic }));
}

/** Move the clock, deliver documents that have arrived, show new posts, end the shift at its length. */
function advance(scenario: Scenario, state: GameState, minutes: number): string[] {
  state.clock = Math.min(scenario.length, state.clock + Math.max(0, minutes));
  const learned: string[] = [];
  for (const [id, at] of Object.entries(state.requested)) if (at <= state.clock) learned.push(...receiveDoc(scenario, state, id));
  observeFeed(scenario, state);
  if (state.clock >= scenario.length) state.over = true;
  return learned;
}

function call(scenario: Scenario, state: GameState, id: string, entry: LogEntry): void {
  const src = source(scenario, id);
  const n = state.log.filter((l) => l.action.type === 'call').length;
  const delay = between(stream(state.seed, 'sources', n), src.delay[0], src.delay[1]);
  entry.learned = advance(scenario, state, COST.call + delay);
  state.line = id;
  state.conversations[id] ??= { source: id, turns: [] };
  if (src.speaksFor) state.replied[src.speaksFor] ??= state.clock;
  entry.note = `called ${id}, answered after ${delay} min`;
}

function handOver(scenario: Scenario, state: GameState, sourceId: string): string[] {
  const out: string[] = [];
  for (const d of scenario.docs) {
    if (d.obtain.by !== 'source' || d.obtain.source !== sourceId || !inLevel(d, state.difficulty)) continue;
    if (state.clock >= d.obtain.from && (state.trust[sourceId] ?? 0) >= d.obtain.trust) out.push(...receiveDoc(scenario, state, d.id));
  }
  return out;
}

/** Apply one action. Returns a new state; the input is not changed. */
export function apply(scenario: Scenario, prev: GameState, action: Action): GameState {
  const state = structuredClone(prev);
  if (state.over) return state;
  const entry: LogEntry = { at: state.clock, action, note: '' };
  state.log.push(entry);
  if (action.type !== 'reply' && state.pending) {
    entry.note = 'cancelled the pending AI request; ';
    state.pending = null;
  }
  switch (action.type) {
    case 'call': {
      if (!state.contacts.includes(action.source)) {
        entry.note += `no contact ${action.source}`;
        break;
      }
      call(scenario, state, action.source, entry);
      break;
    }
    case 'ask': {
      if (!state.contacts.includes(action.source)) {
        entry.note += `no contact ${action.source}`;
        break;
      }
      if (state.line !== action.source) call(scenario, state, action.source, entry);
      const src = source(scenario, action.source);
      let delta = 0;
      for (const r of src.trustRules ?? []) if (new RegExp(r.pattern, 'iu').test(action.text.toLowerCase().replace(/ё/g, 'е'))) delta += r.delta;
      state.trust[action.source] = Math.max(0, Math.min(100, (state.trust[action.source] ?? src.trust) + delta));
      const allowed = allowedNow(scenario, state, action.source, action.text);
      const prompt = revealPrompt(scenario, state, action.source, action.text, allowed);
      state.conversations[action.source].turns.push({ who: 'reporter', text: action.text, at: state.clock });
      state.pending = { kind: 'reveal', source: action.source, attempt: 1, prompt, allowed };
      entry.learned = [...(entry.learned ?? []), ...advance(scenario, state, COST.ask)];
      entry.note += `${entry.note ? '; ' : ''}asked ${action.source} (trust ${delta >= 0 ? '+' : ''}${delta}); allowed now: ${allowed.join(', ') || 'none'}`;
      break;
    }
    case 'reply': {
      const p = state.pending;
      if (!p) {
        entry.note = 'reply without a pending request, ignored';
        break;
      }
      if (p.kind === 'reveal') {
        const convo = state.conversations[p.source];
        // The question is the last reporter turn; checkReveal must see the state before the answer.
        const question = convo.turns[convo.turns.length - 1]?.text ?? '';
        const r = checkReveal(scenario, state, p.source, action.text, p.allowed);
        if (r.ok) {
          const src = source(scenario, p.source);
          convo.turns.push({ who: 'source', text: r.speech, at: state.clock });
          entry.learned = r.accepted
            .filter((a) => {
              const rule = src.knows.find((k) => k.fact === a.fact)!;
              return addEvidence(state, a.fact, { kind: 'source', ref: p.source, at: state.clock, origin: rule.origin ?? p.source, strong: src.onRecord });
            })
            .map((a) => a.fact);
          entry.learned.push(...handOver(scenario, state, p.source));
          entry.rejected = r.dropped;
          entry.note = `accepted reply of ${p.source}${r.emotion ? ` (${r.emotion})` : ''}`;
          state.pending = null;
        } else if (p.attempt < MAX_ATTEMPTS) {
          state.pending = { ...p, attempt: p.attempt + 1, prompt: revealPrompt(scenario, state, p.source, question, p.allowed, r.violations.join(' ')) };
          entry.note = `rejected reply: ${r.violations.join(' ')}`;
          entry.reasons = r.codes;
        } else {
          const src = source(scenario, p.source);
          convo.turns.push({ who: 'source', text: src.fallback, at: state.clock });
          entry.note = `rejected reply ${MAX_ATTEMPTS} times, used the template line: ${r.violations.join(' ')}`;
          entry.reasons = r.codes;
          entry.fallback = true;
          state.pending = null;
        }
      } else {
        const a = parseAction(scenario, state, action.text);
        if (a === 'none') {
          state.pending = null;
          entry.note = 'the move matches no action of the shift';
          entry.noMove = true;
          break;
        }
        if (a) {
          state.pending = null;
          const next = apply(scenario, state, a);
          next.log[next.log.length - 2].note = `classified as ${a.type}`;
          return next;
        }
        if (p.attempt < MAX_ATTEMPTS) {
          state.pending = { ...p, attempt: p.attempt + 1, prompt: classifyPrompt(scenario, state, p.text, 'the previous answer was not one valid ```action block with existing ids.') };
          entry.note = 'could not read the action block';
        } else {
          state.pending = null;
          entry.note = 'could not classify the move; the learner chooses from the buttons';
        }
      }
      break;
    }
    case 'free': {
      state.pending = { kind: 'classify', attempt: 1, prompt: classifyPrompt(scenario, state, action.text), text: action.text };
      entry.note += 'free-text move sent for classification';
      break;
    }
    case 'request': {
      const d = scenario.docs.find((x) => x.id === action.doc);
      if (!d || d.obtain.by !== 'request' || !inLevel(d, state.difficulty)) {
        entry.note += `no such request ${action.doc}`;
        break;
      }
      if (state.requested[d.id] !== undefined || state.docs.includes(d.id)) {
        entry.note += `already requested ${d.id}`;
        break;
      }
      if (state.clock < d.obtain.from) {
        entry.note += `${d.id} cannot be requested yet`;
        entry.learned = advance(scenario, state, COST.request);
        break;
      }
      const cost = d.obtain.cost ?? 0;
      if (cost > state.budget) {
        entry.note += `not enough budget for ${d.id}`;
        break;
      }
      state.budget -= cost;
      const delay = Math.round(d.obtain.delay * levelOf(scenario, state.difficulty).docDelay);
      state.requested[d.id] = state.clock + COST.request + delay;
      entry.learned = advance(scenario, state, COST.request);
      entry.note += `requested ${d.id}, due at minute ${state.requested[d.id]}`;
      break;
    }
    case 'visit': {
      const pl = scenario.places.find((x) => x.id === action.place);
      if (!pl) {
        entry.note += `no place ${action.place}`;
        break;
      }
      if (pl.cost > state.budget) {
        entry.note += `not enough budget to go to ${pl.id}`;
        break;
      }
      state.budget -= pl.cost;
      state.line = null;
      const learned = advance(scenario, state, pl.minutes);
      if (!state.visited.includes(pl.id)) state.visited.push(pl.id);
      for (const o of pl.observe) {
        if (state.clock >= (o.from ?? fact(scenario, o.fact).from) && addEvidence(state, o.fact, { kind: 'observed', ref: pl.id, at: state.clock, origin: `place:${pl.id}`, strong: true })) learned.push(o.fact);
      }
      for (const m of pl.meet ?? []) if (!state.contacts.includes(m)) state.contacts.push(m);
      entry.learned = learned;
      entry.note += `visited ${pl.id}`;
      break;
    }
    case 'check-image': {
      const post = visibleFeed(scenario, state.seed, state.difficulty, state.clock).find((p) => p.id === action.post && p.image);
      const d = scenario.docs.find((x) => x.obtain.by === 'check' && x.obtain.post === action.post);
      if (!post || !d) {
        entry.note += `no image to check in ${action.post}`;
        break;
      }
      if (!state.checked.includes(post.id)) state.checked.push(post.id);
      const learned = advance(scenario, state, COST.checkImage);
      learned.push(...receiveDoc(scenario, state, d.id));
      entry.learned = learned;
      entry.note += `reverse image search on ${post.id}`;
      break;
    }
    case 'wait': {
      entry.learned = advance(scenario, state, Math.max(5, Math.min(120, Math.round(action.minutes))));
      entry.note += `waited ${action.minutes} min`;
      break;
    }
    case 'publish': {
      const text = action.text.trim();
      if (!text) {
        entry.note += 'empty story, not published';
        break;
      }
      // The engine reads Russian: a story without Russian text cannot be checked.
      if (!/[а-яё]/i.test(`${action.headline} ${text}`)) {
        entry.note += 'not published: the story has no Russian text';
        entry.notRussian = true;
        break;
      }
      const tags = (action.tags ?? []).filter((t) => scenario.facts.some((f) => f.id === t.fact) && quoteSupports(fact(scenario, t.fact), t.quote, text));
      const first = state.versions.length === 0;
      entry.learned = advance(scenario, state, first ? COST.publish : COST.update);
      state.versions.push({ at: state.clock, headline: action.headline.trim(), text, tags });
      entry.note += `${first ? 'published' : 'updated'} the story at minute ${state.clock}; ${tags.length} of ${(action.tags ?? []).length} tags accepted`;
      break;
    }
    case 'end': {
      state.over = true;
      entry.note += 'ended the shift';
      break;
    }
  }
  return state;
}

/** Replay a log of actions from the start. */
export function replay(scenario: Scenario, seed: number, difficulty: Difficulty, actions: readonly Action[]): GameState {
  return actions.reduce((s, a) => apply(scenario, s, a), newGame(scenario, seed, difficulty));
}

/** The actions a log replays from: classified moves are kept as the free text and the reply, not as the result. */
export function actionsOf(state: GameState): Action[] {
  const out: Action[] = [];
  for (let i = 0; i < state.log.length; i++) {
    const e = state.log[i];
    out.push(e.action);
    // A classified reply is followed by the action it produced; that one replays from the reply.
    if (e.action.type === 'reply' && e.note.startsWith('classified as')) i++;
  }
  return out;
}
