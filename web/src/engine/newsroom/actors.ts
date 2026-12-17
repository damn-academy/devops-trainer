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

/** Abbreviations whose full stop does not end a sentence: «No. 2», «Dr. Ek», «p.m.», «ул. Кленовая». */
const ABBREV = /(?:^|[\s(«“"])(?:no|nos|dr|mr|mrs|ms|st|mt|prof|gen|col|capt|lt|sgt|approx|vs|etc|e\.g|i\.e|a\.m|p\.m|ул|д|г|им|т\.е|т\.д|т\.п|см|стр|рис|тыс|млн|млрд|руб|коп|ок|прим)\.$/iu;

export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const line of text.replace(/\r\n/g, '\n').split(/\n+/)) {
    let cur = '';
    for (const part of line.split(/(?<=[.!?…])\s+/)) {
      cur = cur ? `${cur} ${part}` : part;
      // A full stop after an abbreviation or an initial («Р. Хейл») does not end the sentence.
      if (ABBREV.test(cur) || /(?:^|\s)\p{Lu}\.$/u.test(cur)) continue;
      out.push(cur);
      cur = '';
    }
    if (cur) out.push(cur);
  }
  return out.map((s) => s.trim()).filter(Boolean);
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

/**
 * The words of the prompts for the people of the world, in the scenario's
 * language, which is the language of the page. The fence names, JSON keys,
 * emotion values and fact ids stay the same in both languages: the engine
 * reads them.
 */
const REVEAL_TEXT = {
  ru: {
    intro: 'Вы играете одного человека в учебной игре для тех, кто учится журналистике. Оставайтесь в роли. Отвечайте по-русски, от одного до шести предложений простой речи, как этот человек говорил бы по телефону или при встрече. Не пересказывайте события со стороны, не описывайте игру и не давайте репортёру советов.',
    character: 'ПЕРСОНАЖ',
    wants: 'ЧЕГО ХОЧЕТ ПЕРСОНАЖ',
    speaks: 'КАК ГОВОРИТ ПЕРСОНАЖ',
    attitude: 'ОТНОШЕНИЕ К ЭТОМУ РЕПОРТЁРУ',
    open: 'открытое',
    cautious: 'осторожное',
    distrustful: 'недоверчивое',
    onRecord: ' Персонаж согласен на то, чтобы его слова приводили с именем.',
    anonymous: ' Говорит только на условиях анонимности.',
    time: 'СЕЙЧАС',
    facts: 'ФАКТЫ, КОТОРЫЕ МОЖНО НАЗВАТЬ В ЭТОМ ОТВЕТЕ (только эти; часть можно придержать):',
    noFacts: '- (нет: в ответ на этот вопрос вам нечего сообщить)',
    rest: 'Всё остальное сейчас называть нельзя: если репортёр об этом спросит, вы не знаете, не можете сказать или не комментируете, оставаясь в роли. Никогда не выдумывайте факты, числа, имена и события и не намекайте на них.',
    convo: 'РАЗГОВОР ДО СИХ ПОР:',
    reporter: 'Репортёр',
    you: 'Вы',
    start: '(разговор только начинается)',
    now: 'РЕПОРТЁР СЕЙЧАС ГОВОРИТ',
    format: 'ФОРМАТ ОТВЕТА: сначала ваша реплика от лица персонажа, затем этот блок в ограждении, и после него ничего:',
    quote: 'точные слова вашей реплики, в которых назван этот факт',
    list: 'Перечислите все факты из списка, которые названы в реплике, с дословной цитатой из реплики. Если не назвали ни одного, напишите "facts": [].',
    correction: (c: string) => `ПОПРАВКА: предыдущий ответ нарушил правила: ${c} Напишите реплику заново по правилам.`,
  },
  en: {
    intro: 'You play one person in a newsroom training game for people learning journalism. Stay in character. Answer in English, in 1–6 sentences of plain speech, as this person would on the phone or face to face. Do not narrate, do not describe the game, do not give the reporter advice.',
    character: 'CHARACTER',
    wants: 'WHAT THEY WANT',
    speaks: 'HOW THEY SPEAK',
    attitude: 'ATTITUDE TO THIS REPORTER',
    open: 'open',
    cautious: 'cautious',
    distrustful: 'distrustful',
    onRecord: ' Agrees to be quoted by name.',
    anonymous: ' Speaks only on condition of anonymity.',
    time: 'TIME NOW',
    facts: 'FACTS YOU MAY STATE IN THIS REPLY (only these; you may also hold some back):',
    noFacts: '- (none: you have nothing to reveal in answer to this question)',
    rest: 'Everything else is outside what you can say now: if the reporter asks about it, you do not know, cannot say or will not comment, in character. Never invent facts, numbers, names or events, and never hint at any.',
    convo: 'CONVERSATION SO FAR:',
    reporter: 'Reporter',
    you: 'You',
    start: '(this is the start of the conversation)',
    now: 'REPORTER NOW SAYS',
    format: 'OUTPUT FORMAT: first your reply as the character, then this fenced block, and nothing after it:',
    quote: 'the exact words of your reply that state this fact',
    list: 'List every fact from the list that your reply states, with a word-for-word quote from your reply. Use "facts": [] if you stated none.',
    correction: (c: string) => `CORRECTION: your previous answer broke the rules: ${c} Write the reply again and follow the rules.`,
  },
} as const;

/** Why a reply was rejected, in the scenario's language: the text goes into the next prompt. */
const VIOLATION = {
  ru: {
    noBlock: 'В ответе нет блока ```reveal со списком "facts".',
    noSpeech: 'Перед блоком нет реплики.',
    notAllowed: (id: string) => `Факта ${id} нет в списке фактов, которые можно назвать сейчас.`,
    gives: (id: string) => `Реплика выдаёт факт ${id}, который сейчас называть нельзя.`,
    unknown: (id: string) => `Реплика называет факт ${id}, которого этот человек не знает.`,
    invents: (l: string) => `Реплика выдумывает число или обвинение, которого нет в вашем списке: «${l}».`,
    action: 'Предыдущий ответ не был одним правильным блоком ```action с существующими id.',
  },
  en: {
    noBlock: 'The reply has no ```reveal block with a "facts" list.',
    noSpeech: 'The reply has no speech before the block.',
    notAllowed: (id: string) => `Fact ${id} is not in the list of facts you may state now.`,
    gives: (id: string) => `The reply gives away fact ${id}, which you must not state now.`,
    unknown: (id: string) => `The reply states fact ${id}, which this person does not know.`,
    invents: (l: string) => `The reply invents a number or an accusation that is not in your list: «${l}».`,
    action: 'The previous answer was not one valid ```action block with existing ids.',
  },
} as const;

/** The correction for a free-text move the AI could not turn into an action. */
export const actionCorrection = (scenario: Scenario): string => VIOLATION[scenario.lang].action;

/** A false fact is something the person believes or repeats, not a fact: the prompt says so, and the learner who reads it is not misled. */
const factLine = (f: Fact, lang: 'ru' | 'en') => `- [${f.id}] ${f.statement}${f.truth === 'false' ? (lang === 'ru' ? ' (персонаж в это верит, но это не подтверждено)' : ' (the character believes this, but it is unconfirmed)') : ''}`;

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
  const R = REVEAL_TEXT[scenario.lang];
  const mood = trust >= 60 ? R.open : trust >= 35 ? R.cautious : R.distrustful;
  return [
    R.intro,
    '',
    `${R.character}: ${prose(src.name)}, ${prose(src.role)}.`,
    `${R.wants}: ${prose(src.agenda)}`,
    `${R.speaks}: ${prose(src.voice)}`,
    `${R.attitude}: ${mood}.${src.onRecord ? R.onRecord : R.anonymous}`,
    `${R.time}: ${wallClock(scenario, state.clock)}.`,
    '',
    R.facts,
    ...(allowed.length ? allowed.map((id) => factLine(fact(scenario, id), scenario.lang)) : [R.noFacts]),
    '',
    R.rest,
    '',
    R.convo,
    ...(convo.length ? convo.map((t) => `${t.who === 'reporter' ? R.reporter : R.you}: ${t.text}`) : [R.start]),
    '',
    `${R.now}: ${question}`,
    '',
    R.format,
    '```reveal',
    '{"facts": [{"id": "<fact id>", "quote": "<' + R.quote + '>"}], "emotion": "calm|guarded|angry|scared|friendly"}',
    '```',
    R.list,
    ...(correction ? ['', R.correction(correction)] : []),
  ].join('\n');
}

export interface RevealCheck {
  ok: boolean;
  speech: string;
  accepted: ClaimTag[];
  /** Fact ids listed in the block but not accepted (quote not found, or the quote lacks the fact's numbers). */
  dropped: string[];
  /** In the scenario's language, for the correction in the next prompt. */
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
  const V = VIOLATION[scenario.lang];
  const accepted: ClaimTag[] = [];
  const dropped: string[] = [];
  let emotion: string | undefined;
  let items: { id: string; quote: string }[] = [];
  if (!block) {
    violations.push(V.noBlock);
    codes.add('format');
  } else {
    const data = block.value as { facts: unknown[]; emotion?: unknown };
    items = (data.facts as Record<string, unknown>[]).filter((x) => x && typeof x.id === 'string').map((x) => ({ id: x.id as string, quote: typeof x.quote === 'string' ? x.quote : '' }));
    emotion = typeof data.emotion === 'string' ? data.emotion : undefined;
  }
  if (!speech) {
    violations.push(V.noSpeech);
    codes.add('no-speech');
  }
  // A false fact said in the person's own words of an allowed fact counts as that fact.
  const asSaid = (id: string): string => {
    // An id the scenario does not have (a chat model may invent one) is simply not counted.
    const f = scenario.facts.find((x) => x.id === id);
    if (!f) return id;
    return f.sayAs && (allowed.includes(f.sayAs) || knownNow(scenario, state, sourceId).includes(f.sayAs)) ? f.sayAs : id;
  };
  const secret = secretNow(scenario, state, sourceId, allowed);
  for (const it of items) {
    const id = asSaid(it.id);
    if (!scenario.facts.some((x) => x.id === id)) {
      dropped.push(it.id);
      continue;
    }
    if (!allowed.includes(id)) {
      if (secret.includes(id)) {
        violations.push(V.notAllowed(it.id));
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
      violations.push(V.gives(id));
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
      violations.push(V.unknown(f.id));
      codes.add('unknown');
    }
  }
  // A count of victims or an accusation that matches nothing this person may say is invented.
  for (const l of lines) {
    if (!unsupported(l)) continue;
    if (scenario.facts.some((f) => (expresses(f, l) || leaks(f, l)) && sayable(f))) continue;
    if (heard.some((h) => norm(h).includes(norm(l)))) continue;
    violations.push(V.invents(l));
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
  const C = CLASSIFY_TEXT[scenario.lang];
  return [
    C.intro,
    '',
    `${C.wrote}: ${text}`,
    '',
    C.types,
    `- {"type":"call","source":"<id>"} — ${C.call}: ${contacts.join('; ')}`,
    `- {"type":"ask","source":"<id>","text":"<${C.question}>"} — ${C.ask}`,
    `- {"type":"visit","place":"<id>"} — ${C.visit}: ${scenario.places.map((p) => `${p.id} (${prose(p.name)})`).join('; ')}`,
    `- {"type":"request","doc":"<id>"} — ${C.request}: ${scenario.docs.filter((d) => d.obtain.by === 'request' && state.clock >= d.obtain.from).map((d) => `${d.id} (${prose(d.title)})`).join('; ')}`,
    `- {"type":"check-image","post":"<id>"} — ${C.image}: ${scenario.feed.filter((p) => p.image).map((p) => p.id).join(', ')}`,
    `- {"type":"wait","minutes":<15-120>} — ${C.wait}`,
    `- {"type":"none"} — ${C.none}`,
    '',
    C.answer,
    '```action',
    '{"type":"..."}',
    '```',
    ...(correction ? ['', `${C.correction}: ${correction}`] : []),
  ].join('\n');
}

const CLASSIFY_TEXT = {
  ru: {
    intro: 'Превратите свободную запись хода игрока в учебной игре редакции в одно действие из списка. Никого не играйте и ничего не комментируйте.',
    wrote: 'ИГРОК НАПИСАЛ',
    types: 'ВИДЫ ДЕЙСТВИЙ (используйте только перечисленные id):',
    call: 'позвонить или встретиться с контактом. Контакты',
    question: 'вопрос по-русски',
    ask: 'задать контакту вопрос.',
    visit: 'поехать куда-то. Места',
    request: 'запросить документ. Документы',
    image: 'поискать картинку из поста по изображению. Посты с картинками',
    wait: 'подождать.',
    none: 'ход не подходит ни под одно действие.',
    answer: 'Ответьте ровно одним блоком в ограждении и больше ничего не пишите:',
    correction: 'ПОПРАВКА',
  },
  en: {
    intro: 'You turn a player\'s free-text move in a newsroom training game into one structured action. Do not play anyone and do not add commentary.',
    wrote: 'PLAYER WROTE',
    types: 'ACTION TYPES (use only the ids listed):',
    call: 'phone or meet a contact. Contacts',
    question: 'the question in English',
    ask: 'ask a contact a question.',
    visit: 'go somewhere. Places',
    request: 'request a document. Documents',
    image: 'run a reverse image search on a post. Posts with images',
    wait: 'wait.',
    none: 'the move matches none of these.',
    answer: 'Answer with exactly one fenced block and nothing else:',
    correction: 'CORRECTION',
  },
} as const;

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
