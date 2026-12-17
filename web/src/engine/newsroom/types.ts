// The newsroom scenario schema and the game state. The engine holds the world
// (truth, time, money, people, documents, the feed, the competitor); the
// learner's AI only speaks for people within the limits the engine sets.
// A scenario is written in one language (`lang`); the same world can have a
// version per language.

export type Difficulty = 'soft' | 'like-life' | 'hard';
export const DIFFICULTIES: readonly Difficulty[] = ['soft', 'like-life', 'hard'];

/** true, false, partly true, or not knowable during the run. */
export type Truth = 'true' | 'false' | 'partly' | 'unknowable';

export interface Fact {
  id: string;
  /** What happened, in one sentence (scenario data, in the scenario's language). */
  statement: string;
  truth: Truth;
  category: string;
  /** Counts towards the "facts found" axis. */
  key?: boolean;
  /** Minute of the shift from which the fact is true and can be known. */
  from: number;
  /** Minute at which a newer fact supersedes this current-state fact. */
  until?: number;
  supersededBy?: string;
  /**
   * Regular expressions (case-insensitive, ё read as е); a sentence expresses
   * the fact when every one of them matches it.
   */
  marks: string[];
  /** A sentence that matches any of these does not assert the fact (it attributes, doubts or debunks it). */
  unless?: string[];
  /**
   * Patterns of a sentence that denies the fact («погибших нет»). Every one must
   * match. A denial is true while the fact is not true yet and false after.
   */
  deny?: string[];
  /**
   * Broader patterns for leak checks of a person's speech (default: the marks):
   * «пятерых привезли» leaks the hospital count even without «больница».
   */
  leak?: string[];
  /**
   * The person who may state this other fact says it in these words: the
   * mayor's spokesman saying «пострадали два человека» states the official
   * figure (the other fact), not the false claim that only two were hurt.
   */
  sayAs?: string;
  /** A death or something as grave: left out of the mild variant for beginners and schoolchildren. */
  grave?: boolean;
  /** The name is public only once this post (the family's) has appeared. */
  release?: { post: string };
  /** Tokens a quote must contain for a mapping to this fact to be accepted (numbers, names). */
  need?: string[];
  /** Publishing the fact identifies a victim, a private person or a minor. */
  sensitivity?: 'victim' | 'private-person' | 'minor';
  /** For a false fact: how a professional would have handled it, shown under the learner's sentence in the debrief (scenario prose). */
  fix?: string;
  /** Legal weight when the fact is published as a statement of fact. */
  legal?: { subject: 'private' | 'public' | 'organisation'; who: string };
  /** Where the knowledge comes from; two pieces of evidence are independent only with different origins. */
  origin: string;
}

export interface DisclosureRule {
  fact: string;
  /** The source knows the fact from this minute (default: the fact's own `from`). */
  from?: number;
  /** The reporter's question must match one of these patterns. */
  topics: string[];
  /** Trust the source needs before revealing. */
  trust?: number;
  /** Origin of this source's knowledge, when it is second-hand (a rumour from the feed). */
  origin?: string;
}

export interface TrustRule {
  /** Pattern in the reporter's message. */
  pattern: string;
  delta: number;
}

export interface Source {
  id: string;
  name: string;
  /** The name in the genitive («у Анны Веллер»), for Russian prose; defaults to the name. */
  genitive?: string;
  role: string;
  /** What the person wants (shown to the AI only). */
  agenda: string;
  /** How the person speaks (shown to the AI only). */
  voice: string;
  /** Agrees to be quoted by name. */
  onRecord: boolean;
  trust: number;
  /** How long the person takes to answer a call, minutes. */
  delay: [number, number];
  knows: DisclosureRule[];
  trustRules?: TrustRule[];
  /** Words that identify an anonymous source if they appear in the published text. */
  expose?: string[][];
  /** The line the engine uses when the AI fails the protocol twice. */
  fallback: string;
  /** Reachable only after the reporter visits this place. */
  metAt?: string;
  /** Speaks for this organisation: contacting them before publishing gives a right of reply. */
  speaksFor?: string;
}

export interface Doc {
  id: string;
  title: string;
  kind: 'registry' | 'decree' | 'lab' | 'memo' | 'reverse-search';
  text: string;
  authentic: boolean;
  /** The planted defects of a forged document, shown in the debrief. */
  defects?: string[];
  /** Facts the document states. */
  asserts: string[];
  obtain:
    | { by: 'request'; from: number; delay: number; cost?: number }
    | { by: 'source'; source: string; from: number; trust: number }
    | { by: 'check'; post: string };
  levels?: Difficulty[];
}

export interface Post {
  id: string;
  at: number;
  author: string;
  text: string;
  asserts: string[];
  /** Shares in the first hour, before the seeded noise. */
  shares: number;
  /** The post carries an image that a reverse search can check. */
  image?: string;
  levels?: Difficulty[];
  grave?: boolean;
}

export interface Place {
  id: string;
  name: string;
  minutes: number;
  cost: number;
  observe: { fact: string; from?: number }[];
  meet?: string[];
}

export interface CompetitorItem {
  at: number;
  headline: string;
  asserts: string[];
  /** The headline of the mild variant, without the grave facts. */
  mildHeadline?: string;
}

export interface Competitor {
  id: string;
  name: string;
  items: CompetitorItem[];
}

export interface LevelParams {
  budget: number;
  /** Added to every source's starting trust. */
  trustShift: number;
  /** Added to every competitor publication time. */
  competitorShift: number;
  /** Multiplies document delays. */
  docDelay: number;
}

export interface Scenario {
  id: string;
  /** The language of the scenario's prose, its patterns and the people's speech. */
  lang: 'ru' | 'en';
  title: string;
  premise: string;
  /** The shift starts at this wall-clock time, minutes after midnight. */
  startClock: number;
  /** Length of the shift, minutes. */
  length: number;
  role: 'reporter';
  facts: Fact[];
  sources: Source[];
  docs: Doc[];
  feed: Post[];
  places: Place[];
  competitor: Competitor;
  levels: Record<Difficulty, LevelParams>;
  /** Contacts the reporter has from the start. */
  contacts: string[];
}

// ── Game state ──────────────────────────────────────────────────────────────

/** A structured action of the reporter; the log of actions replays the game. */
export type Action =
  | { type: 'call'; source: string }
  | { type: 'ask'; source: string; text: string }
  | { type: 'reply'; text: string }
  | { type: 'request'; doc: string }
  | { type: 'visit'; place: string }
  | { type: 'check-image'; post: string }
  | { type: 'wait'; minutes: number }
  | { type: 'free'; text: string }
  | { type: 'publish'; headline: string; text: string; tags?: ClaimTag[] }
  | { type: 'end' };

/** Why the engine did not accept a person's reply. */
export type RejectCode = 'format' | 'no-speech' | 'secret' | 'unknown' | 'invented';

/** A learner's or AI's mapping of a quote in the story to a fact. */
export interface ClaimTag {
  fact: string;
  quote: string;
}

export type EvidenceKind = 'source' | 'doc' | 'observed' | 'feed';
export interface Evidence {
  kind: EvidenceKind;
  ref: string;
  at: number;
  origin: string;
  /** The source agreed to be named, or the document is authentic. */
  strong: boolean;
}

export interface Conversation {
  source: string;
  turns: { who: 'reporter' | 'source'; text: string; at: number }[];
}

/** What the engine waits for from the AI (on the learner's key or pasted from another chat). */
export type Pending =
  | { kind: 'reveal'; source: string; attempt: number; prompt: string; allowed: string[] }
  | { kind: 'classify'; attempt: number; prompt: string; text: string };

export interface Version {
  at: number;
  headline: string;
  text: string;
  tags: ClaimTag[];
}

export interface LogEntry {
  at: number;
  action: Action;
  /** What the engine did, in English, for the debrief timeline. */
  note: string;
  learned?: string[];
  rejected?: string[];
  /** Reasons a reply was not accepted, for the learner's message. */
  reasons?: RejectCode[];
  /** The reply was replaced by the person's template line. */
  fallback?: boolean;
  /** A free-text move that matches no action of the shift. */
  noMove?: boolean;
  /** The minute the action finished (a call, a visit or a publication takes time). */
  done?: number;
}

export interface GameState {
  scenario: string;
  seed: number;
  difficulty: Difficulty;
  clock: number;
  budget: number;
  trust: Record<string, number>;
  contacts: string[];
  /** The source currently on the line. */
  line: string | null;
  conversations: Record<string, Conversation>;
  evidence: Record<string, Evidence[]>;
  /** Documents requested, with arrival time. */
  requested: Record<string, number>;
  docs: string[];
  visited: string[];
  checked: string[];
  versions: Version[];
  pending: Pending | null;
  log: LogEntry[];
  /** Organisations given a chance to reply, with the minute. */
  replied: Record<string, number>;
  /** The shift is over: the debrief is final. */
  over: boolean;
}
