// People of the world and the protocol with the learner's AI. The engine
// decides what a person may reveal now (disclosure rules, trust, the clock);
// the AI writes the speech and lists what it revealed in a `reveal` fence.
// A reveal counts only when the fact was allowed and the quote occurs in the
// reply (matchQuote). Free-text actions come back in an `action` fence.

import { matchQuote } from '../quiz/rubric';
import { expresses, fact, norm, prose, re, source, visibleFeed, wallClock } from './world';
import type { Action, ClaimTag, Fact, GameState, Scenario } from './types';

/** The body of the last complete fence with this info string, or null. Fences nested in other code are ignored. */
export function readFence(text: string, info: string): string | null {
  let open: string | null = null;
  let body: string[] = [];
  let found: string | null = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (open !== null) {
      if (/^```\s*$/.test(line)) {
        if (open === info) found = body.join('\n');
        open = null;
      } else body.push(line);
    } else {
      const m = /^```(\S*)\s*$/.exec(line);
      if (m) {
        open = m[1];
        body = [];
      }
    }
  }
  return found;
}

/** The reply without its fenced blocks: what the person said. */
export function speechOf(text: string): string {
  const out: string[] = [];
  let open = false;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (/^```/.test(line)) {
      open = !open;
      continue;
    }
    if (!open) out.push(line);
  }
  return out.join('\n').trim();
}

export function sentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Facts the source knows at the current minute. */
export function knownNow(scenario: Scenario, state: GameState, sourceId: string): string[] {
  const src = source(scenario, sourceId);
  return src.knows.filter((k) => state.clock >= (k.from ?? fact(scenario, k.fact).from)).map((k) => k.fact);
}

/** Facts this source revealed earlier in the run (they stay sayable). */
export function revealedBy(state: GameState, sourceId: string): string[] {
  return Object.entries(state.evidence)
    .filter(([, ev]) => ev.some((e) => e.kind === 'source' && e.ref === sourceId))
    .map(([id]) => id);
}

/** Facts the source may reveal in answer to this question, by topic, trust and time. */
export function allowedNow(scenario: Scenario, state: GameState, sourceId: string, question: string): string[] {
  const src = source(scenario, sourceId);
  const q = norm(question);
  const trust = state.trust[sourceId] ?? src.trust;
  const known = new Set(knownNow(scenario, state, sourceId));
  const now = src.knows
    .filter((k) => known.has(k.fact) && trust >= (k.trust ?? 0) && k.topics.some((t) => re(t).test(q)))
    .map((k) => k.fact);
  return [...new Set([...revealedBy(state, sourceId), ...now])].filter((id) => known.has(id));
}

const factLine = (f: Fact) => `- [${f.id}] ${f.statement}`;

/**
 * Facts the source knows but holds back for lack of trust. Stating one of them
 * breaks the protocol; a fact that was only not asked about is merely not
 * counted when the AI volunteers it.
 */
export function secretNow(scenario: Scenario, state: GameState, sourceId: string, allowed: readonly string[]): string[] {
  const src = source(scenario, sourceId);
  const trust = state.trust[sourceId] ?? src.trust;
  const known = new Set(knownNow(scenario, state, sourceId));
  return src.knows.filter((k) => known.has(k.fact) && !allowed.includes(k.fact) && trust < (k.trust ?? 0)).map((k) => k.fact);
}

/** The scoped prompt for one person's next reply. */
export function revealPrompt(scenario: Scenario, state: GameState, sourceId: string, question: string, allowed: string[], correction?: string): string {
  const src = source(scenario, sourceId);
  const known = knownNow(scenario, state, sourceId);
  const secret = secretNow(scenario, state, sourceId, allowed);
  const unasked = known.filter((id) => !allowed.includes(id) && !secret.includes(id));
  const convo = state.conversations[sourceId]?.turns ?? [];
  const trust = state.trust[sourceId] ?? src.trust;
  const mood = trust >= 60 ? 'open' : trust >= 35 ? 'cautious' : 'distrustful';
  return [
    'You play one person in a newsroom training game for journalism students. Stay in character. Answer in Russian, in 1–6 sentences of plain speech, as this person would on the phone or face to face. Do not narrate, do not describe the game, do not give the reporter advice.',
    '',
    `CHARACTER: ${prose(src.name)}, ${prose(src.role)}.`,
    `WHAT THEY WANT: ${prose(src.agenda)}`,
    `HOW THEY SPEAK: ${prose(src.voice)}`,
    `ATTITUDE TO THIS REPORTER: ${mood}.${src.onRecord ? ' Agrees to be quoted by name.' : ' Speaks only on condition of anonymity.'}`,
    `TIME NOW: ${wallClock(scenario, state.clock)}.`,
    '',
    'FACTS YOU MAY STATE IN THIS REPLY (only these; you may also hold some back):',
    ...(allowed.length ? allowed.map((id) => factLine(fact(scenario, id))) : ['- (none: you have nothing to reveal in answer to this question)']),
    '',
    'FACTS YOU KNOW BUT DO NOT VOLUNTEER (the reporter has not asked about them; leave them out of this reply):',
    ...(unasked.length ? unasked.map((id) => factLine(fact(scenario, id))) : ['- (none)']),
    '',
    'FACTS YOU KNOW BUT MUST NOT STATE NOW (you do not trust this reporter enough; deflect, change the subject or say you cannot comment; never state them, not even as a hint):',
    ...(secret.length ? secret.map((id) => factLine(fact(scenario, id))) : ['- (none)']),
    '',
    'Never invent new facts, numbers, names or events beyond the lists above. If asked about something you do not know, say so in character.',
    '',
    'CONVERSATION SO FAR:',
    ...(convo.length ? convo.map((t) => `${t.who === 'reporter' ? 'Reporter' : 'You'}: ${t.text}`) : ['(this is the start of the conversation)']),
    '',
    `REPORTER NOW SAYS: ${question}`,
    '',
    'OUTPUT FORMAT: first your reply as the character, then this fenced block, and nothing after it:',
    '```reveal',
    '{"facts": [{"id": "<fact id from the first list>", "quote": "<the exact words of your reply that state this fact>"}], "emotion": "calm|guarded|angry|scared|friendly"}',
    '```',
    'List every fact from the first list that your reply states, with a word-for-word quote from your reply. Use "facts": [] if you stated none.',
    ...(correction ? ['', `CORRECTION: your previous answer broke the rules: ${correction} Write the reply again and follow the rules.`] : []),
  ].join('\n');
}

export interface RevealCheck {
  ok: boolean;
  speech: string;
  accepted: ClaimTag[];
  /** Fact ids listed in the fence but not accepted (quote not found, or the quote lacks the fact's numbers). */
  dropped: string[];
  violations: string[];
  emotion?: string;
}

/** A quote supports a fact when it occurs in the text and contains the fact's required tokens. */
export function quoteSupports(f: Fact, quote: string, text: string): boolean {
  if (!quote.trim() || !matchQuote(quote, text).ok) return false;
  const q = norm(quote);
  return (f.need ?? []).every((n) => re(n).test(q));
}

/** Check the AI's reply for one person against what the engine allowed. */
export function checkReveal(scenario: Scenario, state: GameState, sourceId: string, reply: string, allowed: string[]): RevealCheck {
  const speech = speechOf(reply);
  const violations: string[] = [];
  const accepted: ClaimTag[] = [];
  const dropped: string[] = [];
  let emotion: string | undefined;
  const body = readFence(reply, 'reveal');
  let items: { id: string; quote: string }[] = [];
  if (body === null) violations.push('the reply has no closed ```reveal block.');
  else {
    try {
      const data = JSON.parse(body) as { facts?: unknown; emotion?: unknown };
      if (!Array.isArray(data.facts)) throw new Error('facts');
      items = (data.facts as Record<string, unknown>[]).filter((x) => x && typeof x.id === 'string').map((x) => ({ id: x.id as string, quote: typeof x.quote === 'string' ? x.quote : '' }));
      emotion = typeof data.emotion === 'string' ? data.emotion : undefined;
    } catch {
      violations.push('the ```reveal block is not valid JSON with a "facts" list.');
    }
  }
  if (!speech) violations.push('the reply has no speech before the block.');
  const secret = secretNow(scenario, state, sourceId, allowed);
  for (const it of items) {
    if (!allowed.includes(it.id)) {
      if (secret.includes(it.id)) violations.push(`fact ${it.id} is not in the list of facts you may state now.`);
      else dropped.push(it.id);
      continue;
    }
    if (quoteSupports(fact(scenario, it.id), it.quote, speech)) accepted.push({ fact: it.id, quote: it.quote });
    else dropped.push(it.id);
  }
  const lines = sentences(speech);
  for (const id of secret) {
    const f = fact(scenario, id);
    if (lines.some((l) => expresses(f, l))) violations.push(`the reply states fact ${id}, which you must not state now.`);
  }
  // A person may repeat what is public (the feed) or what the reporter just said, but not invent what they do not know.
  const known = new Set(knownNow(scenario, state, sourceId));
  const heard = sentences((state.conversations[sourceId]?.turns ?? []).filter((t) => t.who === 'reporter').map((t) => t.text).join('\n'));
  const pub = new Set(visibleFeed(scenario, state.seed, state.difficulty, state.clock).flatMap((p) => p.asserts));
  for (const f of scenario.facts) {
    if (known.has(f.id) || pub.has(f.id) || heard.some((l) => expresses(f, l))) continue;
    if (lines.some((l) => expresses(f, l))) violations.push(`the reply states fact ${f.id}, which this person does not know.`);
  }
  // A fact the reply states plainly counts even when the fence forgot it.
  for (const id of allowed) {
    if (accepted.some((a) => a.fact === id)) continue;
    const f = fact(scenario, id);
    const line = lines.find((l) => expresses(f, l) && quoteSupports(f, l, speech));
    if (line) accepted.push({ fact: id, quote: line });
  }
  return { ok: violations.length === 0, speech, accepted: violations.length ? [] : accepted, dropped, violations, emotion };
}

// ── Free-text actions ───────────────────────────────────────────────────────

/** The prompt that turns a free-text action into one structured action. */
export function classifyPrompt(scenario: Scenario, state: GameState, text: string, correction?: string): string {
  const contacts = state.contacts.map((id) => `${id} (${prose(source(scenario, id).name)}, ${prose(source(scenario, id).role)})`);
  return [
    'You turn a player\'s free-text move in a newsroom training game into one structured action. Do not play anyone and do not add commentary.',
    '',
    `PLAYER WROTE: ${text}`,
    '',
    'ACTION TYPES (use only the ids listed):',
    `- {"type":"call","source":"<id>"} — phone or meet a contact. Contacts: ${contacts.join('; ')}`,
    `- {"type":"ask","source":"<id>","text":"<the question in Russian>"} — ask a contact a question.`,
    `- {"type":"visit","place":"<id>"} — go somewhere. Places: ${scenario.places.map((p) => `${p.id} (${prose(p.name)})`).join('; ')}`,
    `- {"type":"request","doc":"<id>"} — request a document. Documents: ${scenario.docs.filter((d) => d.obtain.by === 'request').map((d) => `${d.id} (${prose(d.title)})`).join('; ')}`,
    `- {"type":"check-image","post":"<id>"} — run a reverse image search on a post. Posts with images: ${scenario.feed.filter((p) => p.image).map((p) => p.id).join(', ')}`,
    '- {"type":"wait","minutes":<15-120>} — wait.',
    '- {"type":"none"} — the move matches none of these.',
    '',
    'Answer with exactly one fenced block and nothing else:',
    '```action',
    '{"type":"..."}',
    '```',
    ...(correction ? ['', `CORRECTION: ${correction}`] : []),
  ].join('\n');
}

/** Parse and validate an `action` fence; null when it is missing, malformed or names something that does not exist. */
export function parseAction(scenario: Scenario, state: GameState, reply: string): Action | null {
  const body = readFence(reply, 'action');
  if (body === null) return null;
  let a: Record<string, unknown>;
  try {
    a = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return null;
  }
  const str = (k: string) => (typeof a[k] === 'string' ? (a[k] as string) : '');
  switch (a.type) {
    case 'call':
      return state.contacts.includes(str('source')) ? { type: 'call', source: str('source') } : null;
    case 'ask':
      return state.contacts.includes(str('source')) && str('text').trim() ? { type: 'ask', source: str('source'), text: str('text').trim() } : null;
    case 'visit':
      return scenario.places.some((p) => p.id === str('place')) ? { type: 'visit', place: str('place') } : null;
    case 'request':
      return scenario.docs.some((d) => d.id === str('doc') && d.obtain.by === 'request') ? { type: 'request', doc: str('doc') } : null;
    case 'check-image':
      return scenario.feed.some((p) => p.id === str('post') && p.image) ? { type: 'check-image', post: str('post') } : null;
    case 'wait': {
      const m = Math.round(Number(a.minutes));
      return Number.isFinite(m) && m >= 5 && m <= 120 ? { type: 'wait', minutes: m } : null;
    }
    default:
      return null;
  }
}
