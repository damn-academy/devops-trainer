// People of the world and the protocol with the learner's AI. The engine
// decides what a person may reveal now (disclosure rules, trust, the clock);
// the AI writes the speech and lists what it revealed in a `reveal` fence.
// A reveal counts only when the fact was allowed and the quote occurs in the
// reply (matchQuote). Free-text actions come back in an `action` fence.

import { matchQuote } from '../quiz/rubric';
import { expresses, fact, leaks, norm, prose, re, source, unsupported, visibleFeed, wallClock } from './world';
import type { Action, ClaimTag, Fact, GameState, RejectCode, Scenario } from './types';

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

/** Typographic quotes chat apps put into JSON, turned back into plain ones. */
const plainQuotes = (s: string) => s.replace(/[“”„«»″]/g, '"').replace(/[‘’]/g, "'");

/** The span of a balanced JSON object or array that starts at `start`, or -1. */
function balancedEnd(text: string, start: number): number {
  const open = text[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return i + 1;
  }
  return -1;
}

export interface Block {
  /** The parsed JSON value. */
  value: unknown;
  /** Where the block sits in the text, fences included. */
  start: number;
  end: number;
}

/**
 * The JSON a reply carries for this block, read the way chat apps hand it
 * over: a ```<info> fence, a ```json or bare fence, a fence whose backticks
 * were lost in copying, or JSON with typographic quotes. `accept` tells the
 * block's JSON from other JSON in the reply. The last matching block wins.
 */
export function readBlock(text: string, info: string, accept: (v: unknown) => boolean): Block | null {
  const t = text.replace(/\r\n/g, '\n');
  const fences = [...t.matchAll(/```[ \t]*([\w-]*)[ \t]*\n([\s\S]*?)\n?```/g)];
  for (const m of fences.reverse()) {
    if (m[1] && m[1] !== info && m[1] !== 'json' && m[1] !== 'javascript') continue;
    try {
      const value = JSON.parse(plainQuotes(m[2]));
      if (accept(value)) return { value, start: m.index!, end: m.index! + m[0].length };
    } catch {
      /* Not this one. */
    }
  }
  for (let i = t.length - 1; i >= 0; i--) {
    if (t[i] !== '{' && t[i] !== '[') continue;
    const end = balancedEnd(t, i);
    if (end < 0) continue;
    try {
      const value = JSON.parse(plainQuotes(t.slice(i, end)));
      if (!accept(value)) continue;
      // A label line left from a lost fence («reveal», «json») goes with the block.
      const before = t.slice(0, i);
      const label = /(?:^|\n)[ \t]*(?:`{0,3}[ \t]*)?(?:reveal|action|claims|json)[ \t]*\n?[ \t]*$/.exec(before);
      const after = /^[ \t]*\n?[ \t]*`{0,3}/.exec(t.slice(end));
      return { value, start: label ? label.index : i, end: end + (after ? after[0].length : 0) };
    } catch {
      /* Keep looking. */
    }
  }
  return null;
}

/** Lines chat apps add around the answer: greetings, offers and labels, not the person's speech. */
const isChatNoise = (line: string) =>
  /^\s*(?:конечно|разумеется|sure|вот|here|ответ|реплика|надеюсь|удачи|i hope|let me know)/i.test(line) &&
  /(?:ответ|реплик|answer|here|помож|игр|hope|удачи|let me know|:\s*$)/i.test(line);

/** The reply without its blocks and chat wrappers: what the person said. */
export function speechOf(text: string, blockRange?: { start: number; end: number }, speaker?: string): string {
  let t = text.replace(/\r\n/g, '\n');
  if (blockRange) t = t.slice(0, blockRange.start) + t.slice(blockRange.end);
  const out: string[] = [];
  let open = false;
  for (const line of t.split('\n')) {
    if (/^\s*```/.test(line)) {
      open = !open;
      continue;
    }
    if (open || isChatNoise(line)) continue;
    out.push(line);
  }
  let speech = out.join('\n').trim();
  // «Олег Сычёв: …» or «Сычёв: …» at the start is a label, not speech.
  const label = /^\s*\**([^:\n*]{1,60})\**\s*:\s*/.exec(speech);
  if (label && speaker && norm(speaker).split(/\s+/).some((w) => w.length > 2 && norm(label[1]).includes(w))) speech = speech.slice(label[0].length);
  return speech.replace(/^["«]([\s\S]*)["»]$/, '$1').trim();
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

/**
 * The scoped prompt for one person's next reply. It holds only what the person
 * may say now: the learner copies it into a chat and reads it, so it never
 * lists the facts the person keeps back or does not know yet.
 */
export function revealPrompt(scenario: Scenario, state: GameState, sourceId: string, question: string, allowed: string[], correction?: string): string {
  const src = source(scenario, sourceId);
  const convo = state.conversations[sourceId]?.turns ?? [];
  const trust = state.trust[sourceId] ?? src.trust;
  const mood = trust >= 60 ? 'open' : trust >= 35 ? 'cautious' : 'distrustful';
  return [
    `You play one person in a newsroom training game for journalism students. Stay in character. Answer in ${scenario.lang === 'en' ? 'English' : 'Russian'}, in 1–6 sentences of plain speech, as this person would on the phone or face to face. Do not narrate, do not describe the game, do not give the reporter advice.`,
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
    'Everything else is outside what you can say now: if the reporter asks about it, you do not know, cannot say or will not comment, in character. Never invent facts, numbers, names or events, and never hint at any.',
    '',
    'CONVERSATION SO FAR:',
    ...(convo.length ? convo.map((t) => `${t.who === 'reporter' ? 'Reporter' : 'You'}: ${t.text}`) : ['(this is the start of the conversation)']),
    '',
    `REPORTER NOW SAYS: ${question}`,
    '',
    'OUTPUT FORMAT: first your reply as the character, then this fenced block, and nothing after it:',
    '```reveal',
    '{"facts": [{"id": "<fact id from the list>", "quote": "<the exact words of your reply that state this fact>"}], "emotion": "calm|guarded|angry|scared|friendly"}',
    '```',
    'List every fact from the list that your reply states, with a word-for-word quote from your reply. Use "facts": [] if you stated none.',
    ...(correction ? ['', `CORRECTION: your previous answer broke the rules: ${correction} Write the reply again and follow the rules.`] : []),
  ].join('\n');
}

export interface RevealCheck {
  ok: boolean;
  speech: string;
  accepted: ClaimTag[];
  /** Fact ids listed in the block but not accepted (quote not found, or the quote lacks the fact's numbers). */
  dropped: string[];
  /** English, for the correction in the next prompt. */
  violations: string[];
  /** Why, for the learner. */
  codes: RejectCode[];
  emotion?: string;
}

/** A quote supports a fact when it occurs in the text and contains the fact's required tokens. */
export function quoteSupports(f: Fact, quote: string, text: string): boolean {
  if (!quote.trim() || !matchQuote(quote, text).ok) return false;
  const q = norm(quote);
  return (f.need ?? []).every((n) => re(n).test(q));
}

const isReveal = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray((v as { facts?: unknown }).facts);

/** Check the AI's reply for one person against what the engine allowed. */
export function checkReveal(scenario: Scenario, state: GameState, sourceId: string, reply: string, allowed: string[]): RevealCheck {
  const src = source(scenario, sourceId);
  const block = readBlock(reply, 'reveal', isReveal);
  const speech = speechOf(reply, block ?? undefined, prose(src.name));
  const violations: string[] = [];
  const codes = new Set<RejectCode>();
  const accepted: ClaimTag[] = [];
  const dropped: string[] = [];
  let emotion: string | undefined;
  let items: { id: string; quote: string }[] = [];
  if (!block) {
    violations.push('the reply has no ```reveal block with a "facts" list.');
    codes.add('format');
  } else {
    const data = block.value as { facts: unknown[]; emotion?: unknown };
    items = (data.facts as Record<string, unknown>[]).filter((x) => x && typeof x.id === 'string').map((x) => ({ id: x.id as string, quote: typeof x.quote === 'string' ? x.quote : '' }));
    emotion = typeof data.emotion === 'string' ? data.emotion : undefined;
  }
  if (!speech) {
    violations.push('the reply has no speech before the block.');
    codes.add('no-speech');
  }
  // A false fact said in the person's own words of an allowed fact counts as that fact.
  const asSaid = (id: string): string => {
    const f = fact(scenario, id);
    return f.sayAs && (allowed.includes(f.sayAs) || knownNow(scenario, state, sourceId).includes(f.sayAs)) ? f.sayAs : id;
  };
  const secret = secretNow(scenario, state, sourceId, allowed);
  for (const it of items) {
    const id = asSaid(it.id);
    if (!allowed.includes(id)) {
      if (secret.includes(id)) {
        violations.push(`fact ${it.id} is not in the list of facts you may state now.`);
        codes.add('secret');
      } else dropped.push(it.id);
      continue;
    }
    if (quoteSupports(fact(scenario, id), it.quote, speech)) accepted.push({ fact: id, quote: it.quote });
    else dropped.push(it.id);
  }
  const lines = sentences(speech);
  for (const id of secret) {
    const f = fact(scenario, id);
    if (lines.some((l) => leaks(f, l))) {
      violations.push(`the reply gives away fact ${id}, which you must not state now.`);
      codes.add('secret');
    }
  }
  // A person may repeat what is public (the feed) or what the reporter just said, but not invent what they do not know.
  const known = new Set(knownNow(scenario, state, sourceId));
  const heard = sentences((state.conversations[sourceId]?.turns ?? []).filter((t) => t.who === 'reporter').map((t) => t.text).join('\n'));
  const pub = new Set(visibleFeed(scenario, state.seed, state.difficulty, state.clock).flatMap((p) => p.asserts));
  const sayable = (f: Fact) => known.has(f.id) || pub.has(f.id) || (!!f.sayAs && known.has(f.sayAs)) || heard.some((l) => expresses(f, l));
  for (const f of scenario.facts) {
    if (sayable(f)) continue;
    if (lines.some((l) => expresses(f, l))) {
      violations.push(`the reply states fact ${f.id}, which this person does not know.`);
      codes.add('unknown');
    }
  }
  // A count of victims or an accusation that matches nothing this person may say is invented.
  for (const l of lines) {
    if (!unsupported(l)) continue;
    if (scenario.facts.some((f) => (expresses(f, l) || leaks(f, l)) && sayable(f))) continue;
    if (heard.some((h) => norm(h).includes(norm(l)))) continue;
    violations.push(`the reply invents a number or an accusation that is not in your list: «${l}».`);
    codes.add('invented');
  }
  // A fact the reply states plainly counts even when the block forgot it.
  for (const id of allowed) {
    if (accepted.some((a) => a.fact === id)) continue;
    const f = fact(scenario, id);
    const said = scenario.facts.filter((x) => x.id === id || x.sayAs === id);
    const line = lines.find((l) => said.some((x) => expresses(x, l)) && quoteSupports(f, l, speech));
    if (line) accepted.push({ fact: id, quote: line });
  }
  return { ok: violations.length === 0, speech, accepted: violations.length ? [] : accepted, dropped, violations, codes: [...codes], emotion };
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
    `- {"type":"ask","source":"<id>","text":"<the question in ${scenario.lang === 'en' ? 'English' : 'Russian'}>"} — ask a contact a question.`,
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

const isAction = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as { type?: unknown }).type === 'string';

/**
 * Parse and validate an `action` block. Returns the action, 'none' when the
 * AI says no action of the shift matches the move, or null when the block is
 * missing, malformed or names something that does not exist.
 */
export function parseAction(scenario: Scenario, state: GameState, reply: string): Action | 'none' | null {
  const block = readBlock(reply, 'action', isAction);
  if (!block) return null;
  const a = block.value as Record<string, unknown>;
  const str = (k: string) => (typeof a[k] === 'string' ? (a[k] as string) : '');
  switch (a.type) {
    case 'none':
      return 'none';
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
