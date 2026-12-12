// Graders of the language trainers. Pure functions, tested in
// tests/lang-grade.test.ts: dictation (word alignment with errors classified
// as spelling, wrong form, missing word, extra word and punctuation), listening
// gaps (exact with variants), short spoken-style replies checked by required
// meaning units, and typed answers with a typo tolerance.

/** Lowercase, curly quotes to straight ones, collapsed spaces. */
export function normalise(s: string): string {
  return s.normalize('NFC').replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Letters only (and the apostrophe inside a word), for comparing words without punctuation. */
export function bare(w: string): string {
  return normalise(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

/** Damerau–Levenshtein distance (optimal string alignment) between two strings. */
export function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

/** A typo, not another word: one edit in words of up to six letters, two in longer ones. */
export function isTypo(typed: string, expected: string): boolean {
  const a = bare(typed), b = bare(expected);
  if (!a || a === b) return false;
  const limit = b.length <= 3 ? 0 : b.length <= 6 ? 1 : 2;
  const d = editDistance(a, b);
  if (d <= limit) return true;
  // Spelled by ear: "bin" for been, "sins" for since, "Ive" for I've. The consonants are the same
  // and only vowels or a silent letter differ, so it is a spelling slip, not another form.
  return d <= 2 && a.length >= 3 && b.length >= 4 && sounds(a) === sounds(b);
}

/** The consonant outline of a word as it sounds: vowels, the apostrophe and a final silent e dropped, c before e/i as s. */
function sounds(w: string): string {
  return w.replace(/'/g, '').replace(/c(?=[eiy])/g, 's').replace(/ck/g, 'k').replace(/e$/, '').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
}

// Irregular verb forms the dictation may meet; a wrong form is a form of the same verb.
const IRREGULAR: string[][] = [
  ['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being'],
  ['have', 'has', 'had', 'having'],
  ['do', 'does', 'did', 'done'],
  ['go', 'goes', 'went', 'gone'],
  ['get', 'gets', 'got', 'gotten'],
  ['leave', 'leaves', 'left'],
  ['hear', 'hears', 'heard'],
  ['buy', 'buys', 'bought'],
  ['die', 'dies', 'died', 'dying'],
  ['fly', 'flies', 'flew', 'flown'],
  ['take', 'takes', 'took', 'taken'],
  ['find', 'finds', 'found'],
  ['see', 'sees', 'saw', 'seen'],
  ['run', 'runs', 'ran'],
  ['tell', 'tells', 'told'],
  ['say', 'says', 'said'],
  ['come', 'comes', 'came'],
  ['sit', 'sits', 'sat'],
  ['learn', 'learns', 'learnt', 'learned'],
  ['use', 'uses', 'used', 'using'],
];

/** A crude stem: enough to tell `walk`/`walked`/`walking` apart from another word. */
function stem(w: string): string {
  return w.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1').replace(/e$/, '');
}

/** Two different forms of one word: walk/walked, wait/waiting, go/went. */
export function sameLemma(a: string, b: string): boolean {
  const x = bare(a), y = bare(b);
  if (!x || !y || x === y) return false;
  if (IRREGULAR.some((set) => set.includes(x) && set.includes(y))) return true;
  const sx = stem(x), sy = stem(y);
  return sx.length >= 3 && sx === sy;
}

export type DictationOp =
  | { kind: 'ok'; word: string }
  | { kind: 'spelling'; word: string; typed: string }
  | { kind: 'form'; word: string; typed: string }
  | { kind: 'contraction'; word: string; typed: string }
  | { kind: 'wrong'; word: string; typed: string }
  | { kind: 'missing'; word: string }
  | { kind: 'extra'; typed: string }
  | { kind: 'punctuation'; word: string; typed: string };

export interface DictationResult {
  ops: DictationOp[];
  /** Counts of each kind of error. */
  counts: Record<'spelling' | 'form' | 'contraction' | 'wrong' | 'missing' | 'extra' | 'punctuation', number>;
  /** Share of reference words written correctly (punctuation ignored), 0…1. */
  accuracy: number;
  /** Passed: every word right, punctuation may differ. */
  passed: boolean;
}

const tokens = (s: string) => s.replace(/[“”"]/g, '').split(/\s+/).filter(Boolean);

/**
 * Align the typed text with the reference word by word (Levenshtein over
 * words, where a substitution of a typo or another form costs less than of an
 * unrelated word) and classify every difference.
 */
export function gradeDictation(reference: string, typed: string): DictationResult {
  const ref = tokens(reference), got = tokens(typed);
  const subCost = (r: string, g: string) => (bare(r) === bare(g) ? 0 : isTypo(g, r) || sameLemma(g, r) ? 0.6 : 1);
  const n = ref.length, m = got.length;
  const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + subCost(ref[i - 1], got[j - 1]));
  const ops: DictationOp[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + subCost(ref[i - 1], got[j - 1])) {
      const r = ref[i - 1], g = got[j - 1];
      if (bare(r) === bare(g)) ops.push(punct(r) === punct(g) && caseOk(r, g, i === 1) ? { kind: 'ok', word: r } : { kind: 'punctuation', word: r, typed: g });
      // "She" for "She's": the word is heard, its weak has or have is not; that is the point of the drill.
      else if (bare(r).replace(/'(s|ve|d|ll|re|m)$/, '') === bare(g) && bare(r) !== bare(g)) ops.push({ kind: 'contraction', word: r, typed: g });
      else if (sameLemma(g, r)) ops.push({ kind: 'form', word: r, typed: g });
      else if (isTypo(g, r)) ops.push({ kind: 'spelling', word: r, typed: g });
      else ops.push({ kind: 'wrong', word: r, typed: g });
      i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ops.push({ kind: 'missing', word: ref[i - 1] });
      i--;
    } else {
      ops.push({ kind: 'extra', typed: got[j - 1] });
      j--;
    }
  }
  ops.reverse();
  const counts = { spelling: 0, form: 0, contraction: 0, wrong: 0, missing: 0, extra: 0, punctuation: 0 };
  for (const o of ops) if (o.kind !== 'ok') counts[o.kind]++;
  const right = ops.filter((o) => o.kind === 'ok' || o.kind === 'punctuation').length;
  return { ops, counts, accuracy: n ? right / n : 0, passed: right === n && counts.extra === 0 };
}

/** The punctuation around a word, the apostrophe excluded. */
function punct(w: string): string {
  return w.replace(/[\p{L}\p{N}'’]/gu, '');
}

/** Capitals matter for proper nouns and the pronoun I, and at the start; elsewhere case is ignored. */
function caseOk(r: string, g: string, first: boolean): boolean {
  const cr = r.replace(/[^\p{L}]/gu, ''), cg = g.replace(/[^\p{L}]/gu, '');
  if (first) return cr[0] === cg[0];
  if (/^\p{Lu}/u.test(cr)) return /^\p{Lu}/u.test(cg);
  return true;
}

/** A listening gap: the typed word matches the answer or one of its variants (case and spaces ignored). */
export function checkGap(typed: string, answer: string, variants: readonly string[] = []): 'ok' | 'typo' | 'wrong' {
  const x = normalise(typed).replace(/[.,!?;:]+$/, '');
  for (const a of [answer, ...variants]) if (x === normalise(a)) return 'ok';
  // Another form of the same verb ("is pour in" for "is poured in") is the grammar slip the task
  // is about, not a spelling slip, even when only a letter or two differ.
  const words = (w: string) => normalise(w).replace(/[.,!?;:]+$/, '').split(' ');
  const otherForm = (a: string) => {
    const wa = words(a), wx = x.split(' ');
    return wa.length === wx.length && wa.some((w, i) => w !== wx[i] && sameLemma(wx[i], w));
  };
  if ([answer, ...variants].some(otherForm)) return 'wrong';
  return [answer, ...variants].some((a) => isTypo(x, a)) ? 'typo' : 'wrong';
}

/**
 * A short reply checked by meaning units. A unit is grammar, not a list of
 * exact words: it passes when one of its patterns matches the reply (regular
 * expressions over the normalised text, with contractions expanded) or, for
 * simple units, when one of its words or phrases occurs as whole words.
 * Before the units, the reply is checked for a bare present verb right after
 * a subject in a story about the past ("it start bad"), which no unit would
 * catch on its own.
 */
export interface ReplyUnit {
  /** Accepted words or short phrases, matched as whole words. */
  any?: string[];
  /** Accepted patterns over the normalised reply (contractions expanded: we'd → we had). */
  re?: RegExp[];
  /** What the unit is for, shown when it is missing. */
  label: string | { ru: string; en: string };
}

export type ReplyVerdict =
  | { ok: true; missing: ReplyUnit[]; near?: false }
  | { ok: false; missing: ReplyUnit[]; bareVerb?: string; presentFor?: string; sinceLength?: string; perfectDated?: string; missingBe?: string; near: boolean };

/**
 * Which tense slip a dialogue watches for: `past` (a story about the past,
 * the default) flags a bare present verb after a subject; `perfect` (life up
 * to now) flags the present simple with for or since ("I live here for two
 * years"), the commonest slip of Russian speakers with the present perfect;
 * `passive` (how things are made) flags a passive without be ("they made by
 * hand") or be with the bare verb ("it is make").
 */
export type TenseWatch = 'past' | 'perfect' | 'passive' | 'none';

/** Verbs a B1 story often needs in the past; after a subject their bare form is a tense slip. */
const STORY_VERBS = ['start', 'miss', 'take', 'find', 'arrive', 'walk', 'sit', 'get', 'go', 'come', 'see', 'give', 'leave', 'stay', 'decide', 'realise', 'realize', 'happen', 'begin', 'catch', 'lose', 'forget', 'book', 'wait'];

/** The reply as plain lowercase words, contractions written out. */
export function replyText(reply: string): string {
  const text = normalise(reply).replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  // Contractions typed without the apostrophe on a phone (didnt, ive) are read as the contraction.
  const fixed = text.replace(/\b(do|does|did|is|are|was|were|has|have|had|could|would|should)nt\b/g, "$1n't").replace(/\bcant\b/g, "can't").replace(/\bwont\b/g, "won't").replace(/\b(i|we|they|you)ve\b/g, "$1've");
  return fixed.replace(/won't\b/g, 'will not').replace(/can't\b/g, 'cannot').replace(/n't\b/g, ' not').replace(/\bcan not\b/g, 'cannot').replace(/'d\b/g, ' had').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/\s+/g, ' ');
}

/** A bare present verb right after a subject or a linking word (it start, but start), not after "did not", a modal or "to". */
export function bareStoryVerb(reply: string): string | null {
  const text = ` ${replyText(reply)} `;
  // After a subject (it start) or right after a linking word with no subject (but start).
  const m = text.match(new RegExp(`\\b(i|we|it|they|he|she|the trip|the flight|the plane|our flight|but|although|then)\\s+(${STORY_VERBS.join('|')})\\b`));
  return m ? m[2] : null;
}

/** The present simple with for + a length or since ("I live here for two years"), or null. */
export function presentWithFor(reply: string): string | null {
  const text = ` ${replyText(reply)} `;
  // "for a bank" is not a length: after a, an or about a unit of time must follow.
  const length = String.raw`(for\s+((a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+|several|many|a few|a couple of|about|almost|nearly|over|the last|the past|half a)\s+(\w+\s+)?(day|week|month|year)s?|ages|years|months|weeks|days)|since)\b`;
  const m = text.match(new RegExp(String.raw`\b(i'm|we're|they're|you're|i am|i|we are|we|they are|they|you are|you|he is|she is|it is|he|she)\s+(am\s+|are\s+|is\s+)?(live|lives|living|work|works|working|study|studies|studying|know|knows|learn|learns|learning|here|there|in \w+)\b(\s+\w+){0,4}?\s+${length}`));
  return m ? m[0].trim() : null;
}

const NUMBER = String.raw`(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+|several|a few|a couple of)`;
const MONTH = String.raw`(january|february|march|april|may|june|july|august|september|october|november|december)`;

/** Since with a length instead of a starting point ("since two months"), or null. */
export function sinceWithLength(reply: string): string | null {
  const m = ` ${replyText(reply)} `.match(new RegExp(String.raw`\bsince\s+${NUMBER}\s+(day|week|month|year)s?\b`));
  return m ? m[0].trim() : null;
}

/** The present perfect with a finished time ("I have moved here in September"), or null. */
export function perfectWithFinishedTime(reply: string): string | null {
  const text = ` ${replyText(reply)} `;
  const when = String.raw`(in\s+(19|20)\d\d|in\s+${MONTH}|last\s+(week|month|year|summer|spring|autumn|winter|night|${MONTH})|yesterday|${NUMBER}\s+(day|week|month|year)s?\s+ago)`;
  // "have/has" + participle, then the time within a few words, with no "since" or "for" between them.
  const m = text.match(new RegExp(String.raw`\b(have|has)\s+(\w+\s+)?(\w+(ed|en|t)|been|had|found|made|met|got|moved|came|come|done|seen|bought|taken)\b((?!\s(since|for)\b)\s+\w+){0,4}?\s+${when}\b`));
  return m ? m[0].trim() : null;
}

const MAKE_VERBS = ['make', 'design', 'paint', 'build', 'produce', 'send', 'check', 'test', 'fire', 'deliver', 'sell', 'pack', 'bake', 'repair', 'ship', 'print', 'assemble', 'press', 'shape', 'bend'];
const MAKE_PP = ['made', 'designed', 'painted', 'built', 'produced', 'sent', 'checked', 'tested', 'fired', 'delivered', 'sold', 'packed', 'baked', 'repaired', 'sorted', 'shipped', 'printed', 'assembled', 'pressed', 'shaped', 'bent'];

/**
 * A passive without be ("they made by hand", "it sent last week") or be with
 * the bare verb ("it is make"), or null. Only a pronoun counts as the subject
 * of the first kind: after a noun the same words can be a shortened relative
 * clause ("the lamps made here are expensive"), which is right; for the
 * same reason "these" and "those" do not count, and neither do verbs whose
 * past tense is their participle (cut, put) or that are also intransitive
 * (sell: "most of them sold in a day"). An active verb with no object right
 * before "by hand" ("they make by hand") is the other common slip.
 */
export function passiveWithoutBe(reply: string): string | null {
  const text = ` ${replyText(reply)} `;
  const noBe = text.match(new RegExp(String.raw`\b(it|they|everything|each one|all of them|most of them)\s+(${MAKE_PP.filter((w) => w !== 'sold').join('|')})\s+(by|in|from|at|here|there|on|to|for|last|yesterday)\b`));
  if (noBe) return noBe[0].trim();
  const noObject = text.match(new RegExp(String.raw`\b(it|they)\s+(make|build|produce|assemble|shape|press)(s|es)?\s+by hand\b`));
  if (noObject) return noObject[0].trim();
  // "All we do is make lamps": a clause with do before be takes the bare verb, and that is right.
  const bareAfterBe = text.match(new RegExp(String.raw`(?<!\bdo(\s+\w+){0,2}\s)\b(is|are|was|were|be|been|being)\s+(${MAKE_VERBS.join('|')})\b`));
  return bareAfterBe ? bareAfterBe[0].trim() : null;
}

export function checkReply(reply: string, units: readonly ReplyUnit[], watch: TenseWatch = 'past'): ReplyVerdict {
  const full = ` ${replyText(reply)} `;
  const raw = ` ${normalise(reply).replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ')} `;
  const has = (u: ReplyUnit) =>
    (u.re ?? []).some((r) => r.test(full)) ||
    (u.any ?? []).some((f) => { const x = replyText(f); return full.includes(` ${x} `) || raw.includes(` ${normalise(f)} `); });
  const missing = units.filter((u) => !has(u));
  const bareVerb = watch === 'past' ? bareStoryVerb(reply) : null;
  const presentFor = watch === 'perfect' ? presentWithFor(reply) : null;
  const sinceLength = watch === 'perfect' ? sinceWithLength(reply) : null;
  const perfectDated = watch === 'perfect' ? perfectWithFinishedTime(reply) : null;
  const missingBe = watch === 'passive' ? passiveWithoutBe(reply) : null;
  if (!missing.length && !bareVerb && !presentFor && !sinceLength && !perfectDated && !missingBe) return { ok: true, missing };
  // Near: every unit but one is there and nothing is broken; the drill then shows the model gently.
  const broken = Boolean(bareVerb || presentFor || sinceLength || perfectDated || missingBe);
  return { ok: false, missing, bareVerb: bareVerb ?? undefined, presentFor: presentFor ?? undefined, sinceLength: sinceLength ?? undefined, perfectDated: perfectDated ?? undefined, missingBe: missingBe ?? undefined, near: !broken && missing.length === 1 && units.length > 1 };
}

/** A typed answer with accepted variants: exact, a typo (counts, with a spelling note), or wrong. */
export function checkTyped(typed: string, accepted: readonly string[]): 'ok' | 'typo' | 'wrong' {
  const x = normalise(typed).replace(/[.!?]+$/, '');
  if (!x) return 'wrong';
  if (accepted.some((a) => normalise(a) === x)) return 'ok';
  // A typo is judged word by word, so one wrong word in a phrase is not excused.
  const close = (a: string) => {
    const wa = normalise(a).split(' '), wx = x.split(' ');
    return wa.length === wx.length && wa.every((w, i) => w === wx[i] || isTypo(wx[i], w)) && wa.some((w, i) => w !== wx[i]);
  };
  return accepted.some(close) ? 'typo' : 'wrong';
}

/**
 * The prompt of a fading drill: round 0 shows the key words of the model
 * line, round 1 the first letter of every word, round 2 nothing but the cue.
 */
export function fadePrompt(model: string, keys: readonly string[], round: number): string {
  if (round <= 0) return keys.join(' · ');
  if (round === 1) return model.split(/\s+/).map((w) => w.replace(/^([^\p{L}]*\p{L})[\p{L}'’-]*/u, '$1…')).join(' ');
  return '';
}
