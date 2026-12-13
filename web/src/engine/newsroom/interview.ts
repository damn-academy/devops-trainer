// The interview trainer of course 2 (news.interview): a scripted conversation
// with an evasive or hostile person. The learner picks each next question
// from a set (open, closed, leading, double, a repeat, a narrower question, a
// request for a document, a pause, a recap, an offer to go off the record, the
// right of reply); the person answers by the script, depending on how far they
// trust the reporter and how much patience they have left. Each answer may
// give a fact on the record, without a name, off the record, or as a refusal
// that the story can report. Everything is deterministic: the same choices
// give the same conversation, so the grade depends only on the learner's
// questions. The debrief lists what can go into the story and what cannot.

export type QuestionKind = 'open' | 'closed' | 'leading' | 'double' | 'accusing' | 'repeat' | 'narrow' | 'document' | 'silence' | 'recap' | 'offrecord' | 'reply' | 'explain' | 'argue' | 'check' | 'close';

/** How a fact was obtained: on the record, without a name, off the record, or the person refused to answer. */
export type Usage = 'on' | 'background' | 'off' | 'refused';
const RANK: Readonly<{ [k in Usage]: number }> = { refused: 0, off: 1, background: 2, on: 3 };

export interface InterviewFact {
  id: string;
  /** What the fact says, for the debrief. */
  text: string;
}

export interface Outcome {
  /** The outcome applies when trust is at least `trust`, or below `below`, or the options in `asked` were asked. */
  when?: { trust?: number; below?: number; asked?: string[]; got?: string[] };
  /** What the person says. */
  say: string;
  reveals?: { fact: string; record: Usage }[];
  trust?: number;
  patience?: number;
  /** The person ends the conversation. */
  end?: boolean;
  /** What the question did, shown after the answer. */
  note: string;
  /** The move was a mistake, counted in the debrief. */
  mistake?: boolean;
}

export interface Question {
  id: string;
  kind: QuestionKind;
  text: string;
  /** The question appears only after these were asked. */
  after?: string[];
  /** The question appears only after these facts were obtained (in any form). */
  afterFacts?: string[];
  /** Hidden once these facts are obtained on the record. */
  until?: string[];
  outcomes: Outcome[];
}

export interface Interview {
  id: string;
  title: string;
  /** The person's name as it stands before their lines. */
  name: string;
  /** Who the person is, one or two sentences. */
  person: string;
  /** What the reporter knows and needs, shown before the first question. */
  brief: string;
  opening: string;
  trust: number;
  patience: number;
  /** How many questions the reporter has time for. */
  turns: number;
  facts: InterviewFact[];
  questions: Question[];
  /** Facts the story needs in a publishable form (on the record or without a name). */
  need: string[];
  /** Starting trust and patience at the Experienced level. */
  hard: { trust: number; patience: number; turns: number };
  /** What the learner should take away, shown in the debrief. */
  moral: string;
}

export interface Turn {
  question: string;
  say: string;
  note: string;
  mistake: boolean;
}

export interface InterviewState {
  trust: number;
  patience: number;
  turnsLeft: number;
  asked: string[];
  got: { [fact: string]: Usage };
  log: Turn[];
  over: boolean;
  /** The person ended the conversation before the reporter did. */
  walkedOut: boolean;
}

/** How hard the interviewee is: `true` or 'experienced' is the hard script, 'beginner' a gentler one (more trust, patience and time). */
export type InterviewMode = boolean | 'beginner' | 'intermediate' | 'experienced';

export function startInterview(iv: Interview, mode: InterviewMode = false): InterviewState {
  const p = mode === true || mode === 'experienced'
    ? iv.hard
    : mode === 'beginner'
      ? { trust: iv.trust + 10, patience: iv.patience + 1, turns: iv.turns + 1 }
      : { trust: iv.trust, patience: iv.patience, turns: iv.turns };
  return { trust: p.trust, patience: p.patience, turnsLeft: p.turns, asked: [], got: {}, log: [], over: false, walkedOut: false };
}

/** The questions the reporter can ask now. */
export function available(iv: Interview, s: InterviewState): Question[] {
  if (s.over) return [];
  return iv.questions.filter((q) =>
    !s.asked.includes(q.id) &&
    (q.after ?? []).every((a) => s.asked.includes(a)) &&
    (q.afterFacts ?? []).every((f) => f in s.got) &&
    (!q.until?.length || !q.until.every((f) => s.got[f] === 'on')));
}

function matches(o: Outcome, s: InterviewState): boolean {
  const w = o.when;
  if (!w) return true;
  if (w.trust !== undefined && s.trust < w.trust) return false;
  if (w.below !== undefined && s.trust >= w.below) return false;
  if (w.asked && !w.asked.every((a) => s.asked.includes(a))) return false;
  if (w.got && !w.got.every((f) => f in s.got)) return false;
  return true;
}

/** Ask a question: returns the new state. */
export function ask(iv: Interview, s0: InterviewState, questionId: string): InterviewState {
  const q = iv.questions.find((x) => x.id === questionId);
  if (!q || s0.over || !available(iv, s0).some((x) => x.id === q.id)) return s0;
  const s: InterviewState = { ...s0, asked: [...s0.asked, q.id], got: { ...s0.got }, log: [...s0.log] };
  const o = q.outcomes.find((x) => matches(x, s0)) ?? q.outcomes[q.outcomes.length - 1];
  s.trust = Math.max(0, Math.min(100, s.trust + (o.trust ?? 0)));
  s.patience += o.patience ?? 0;
  for (const r of o.reveals ?? []) {
    const had = s.got[r.fact];
    if (had === undefined || RANK[r.record] > RANK[had]) s.got[r.fact] = r.record;
  }
  s.turnsLeft -= 1;
  s.log.push({ question: q.text, say: o.say, note: o.note, mistake: !!o.mistake });
  if (o.end || q.kind === 'close') s.over = true;
  if (s.patience <= 0) { s.over = true; s.walkedOut = true; }
  if (s.turnsLeft <= 0) s.over = true;
  return s;
}

/** Replay a saved list of question ids. */
export function replayInterview(iv: Interview, ids: readonly string[], mode: InterviewMode = false): InterviewState {
  return ids.reduce((s, id) => ask(iv, s, id), startInterview(iv, mode));
}

export interface InterviewDebrief {
  /** Facts by how they can be used. */
  onRecord: string[];
  background: string[];
  off: string[];
  refused: string[];
  /** Needed facts not obtained in a publishable form. */
  missing: string[];
  mistakes: number;
  passed: boolean;
}

/** An interview with more bad questions than this does not count, even if it got every fact. */
export const MAX_MISTAKES = 2;

export function debriefInterview(iv: Interview, s: InterviewState): InterviewDebrief {
  const by = (r: Usage) => iv.facts.filter((f) => s.got[f.id] === r).map((f) => f.id);
  const publishable = (f: string) => s.got[f] === 'on' || s.got[f] === 'background';
  const missing = iv.need.filter((f) => !publishable(f));
  const mistakes = s.log.filter((t) => t.mistake).length;
  return { onRecord: by('on'), background: by('background'), off: by('off'), refused: by('refused'), missing, mistakes, passed: s.over && !missing.length && mistakes <= MAX_MISTAKES };
}

/** Problems in an interview script: references to unknown facts or questions. */
export function validateInterview(iv: Interview): string[] {
  const out: string[] = [];
  const facts = new Set(iv.facts.map((f) => f.id));
  const qs = new Set(iv.questions.map((q) => q.id));
  for (const f of iv.need) if (!facts.has(f)) out.push(`need: unknown fact ${f}`);
  for (const q of iv.questions) {
    for (const a of q.after ?? []) if (!qs.has(a)) out.push(`${q.id}: unknown question ${a}`);
    for (const f of [...(q.afterFacts ?? []), ...(q.until ?? [])]) if (!facts.has(f)) out.push(`${q.id}: unknown fact ${f}`);
    if (!q.outcomes.length) out.push(`${q.id}: no outcomes`);
    for (const o of q.outcomes) {
      for (const r of o.reveals ?? []) if (!facts.has(r.fact)) out.push(`${q.id}: reveals unknown fact ${r.fact}`);
      for (const f of o.when?.got ?? []) if (!facts.has(f)) out.push(`${q.id}: when unknown fact ${f}`);
      for (const a of o.when?.asked ?? []) if (!qs.has(a)) out.push(`${q.id}: when unknown question ${a}`);
    }
  }
  return out;
}
