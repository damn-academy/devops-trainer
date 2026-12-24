// Graders of the language trainers. Pure functions, tested in
// tests/lang-grade.test.ts: dictation (word alignment with errors classified
// as spelling, wrong form, missing word, extra word and punctuation), listening
// gaps (exact with variants), short spoken-style replies checked by required
// meaning units, and typed answers with a typo tolerance.

import { deductionSlip, type DeductionSlip } from './deduction';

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

/**
 * Short English words, so a one-letter slip in a short word counts as a typo
 * only when it is unambiguous: "wil" and "bi" are no words, so they can only
 * be will and be misspelt, but "by" for be or "it" for is is another word.
 */
const SHORT_WORDS = new Set(('a an the be by bye buy me my we he she it its is as at am are art or our oar ore of off on one own no not now new nor so do does did done go goes got get gets to too two who why how hi his him her here hear has had have hat hit hot hut if in inn into up us use used was were wear where war way who whom whose will well wall till tell tall fill fell feel fall all ill old odd add aid and end any ant ask asked bad bed bid bud bag big bit but bus cat cut can cap car far for fur fit fat few fun for got gun had hay hey her hen key kid let lot law lay led leg lie lip low man men may mad mat met mix mud net nut oil out owe owl pay pen pet put ran ray red rid rod row run sad sat saw say sea see set sew sin sit six sky son sun tap tax tea ten tie tin tip toe ton top toy try van war was way web wet win won yes yet you yeah ago aim air arm art bar bat bin bow box boy cab cow cry cup day die dig dog dot dry due ear eat egg eye fan fee fix fly fog fox gap gas god gum guy hat hug ice ink jam jar job joy kit lab lap leg lid map mom mop nod oak odd ore pad pan pie pin pit pot pub rag rat raw rib rob rot rub rug saw sew shy sip sir sob sum tag tan toe tub vet wax wig wit wok yard than then them they that this what when with were very much such some same save fine five four nine send sent sold told made make take took came come gone went wish wise worse wood would could wool hold held shed wed').split(' ').filter(Boolean));

/** A typo, not another word: one edit in words of up to six letters, two in longer ones. */
export function isTypo(typed: string, expected: string): boolean {
  const a = bare(typed), b = bare(expected);
  if (!a || a === b) return false;
  // In a word of up to three letters one slip is a typo only when the typed form is no word itself (bi, ar, wil).
  const limit = b.length <= 3 ? (a.length === b.length && a.length >= 2 && !SHORT_WORDS.has(a) ? 1 : 0) : b.length <= 6 ? 1 : 2;
  const d = editDistance(a, b);
  if (d <= limit) return true;
  // Spelled by ear: "bin" for been, "sins" for since, "Ive" for I've. The consonants are the same
  // and only vowels or a silent letter differ, so it is a spelling slip, not another form.
  // A missing syllable is not a spelling slip: "neer" for nearer lost the ending the ear has to catch.
  return d <= 2 && a.length >= 3 && b.length >= 4 && Math.abs(a.length - b.length) <= 1 && sounds(a) === sounds(b);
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
  ['eat', 'eats', 'ate', 'eaten', 'eating'],
  ['give', 'gives', 'gave', 'given'],
  ['speak', 'speaks', 'spoke', 'spoken'],
  ['write', 'writes', 'wrote', 'written'],
  ['know', 'knows', 'knew', 'known'],
  ['make', 'makes', 'made'],
  ['lose', 'loses', 'lost'],
  ['win', 'wins', 'won'],
  ['think', 'thinks', 'thought'],
  ['can', 'could'],
  ['will', 'would'],
  ['near', 'nearer', 'nearest'],
  ['close', 'closer', 'closest'],
];

/** A crude stem: enough to tell `walk`/`walked`/`walking` apart from another word. */
function stem(w: string): string {
  return w.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1').replace(/e$/, '');
}

/** The inflectional ending a word carries, if any. */
const ending = (w: string) => /(ing|ed|es|s)$/.exec(w)?.[1] ?? '';

/**
 * Two different forms of one word: walk/walked, wait/waiting, go/went. The
 * endings must differ: "wil" and "will" share a stem and an empty ending, so
 * they are the same form with a spelling slip, not another form.
 */
export function sameLemma(a: string, b: string): boolean {
  const x = bare(a), y = bare(b);
  if (!x || !y || x === y) return false;
  if (IRREGULAR.some((set) => set.includes(x) && set.includes(y))) return true;
  const sx = stem(x), sy = stem(y);
  return sx.length >= 3 && sx === sy && ending(x) !== ending(y);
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
/** The full forms a contraction stands for: I'd is I would or I had, wouldn't is would not. */
const FULL: Record<string, string[]> = { d: ['would', 'had'], ll: ['will'], ve: ['have'], s: ['is', 'has'], re: ['are'], m: ['am'], "n't": ['not'] };

/**
 * The learner who writes the full form of a contraction ("I would" for "I'd",
 * "would not" for "wouldn't") heard it: the two words are joined into the
 * reference's contraction before the alignment, so they count as right.
 */
function joinFullForms(ref: string[], got: string[]): string[] {
  const shorts = new Map<string, string>();
  for (const r of ref) {
    const m = /^(.+?)('d|'ll|'ve|'s|'re|'m|n't)$/.exec(bare(r));
    if (m) shorts.set(`${m[1]}|${m[2].replace(/^'/, '')}`, r.replace(/[^\p{L}\p{N}'’]+$/u, ''));
  }
  if (!shorts.size) return got;
  // "If I had more time, I'd…": a pair the reference itself has in full is left as typed.
  const pairs = new Set(ref.slice(1).map((r, i) => `${bare(ref[i])} ${bare(r)}`));
  const out: string[] = [];
  for (let j = 0; j < got.length; j++) {
    const a = bare(got[j]), b = j + 1 < got.length ? bare(got[j + 1]) : '';
    const hit = [...shorts.entries()].find(([k]) => { const [stem, suf] = k.split('|'); return stem === a && (FULL[suf] ?? []).includes(b) && !pairs.has(`${a} ${b}`); });
    if (hit) { out.push(hit[1] + got[j + 1].replace(/^[\p{L}\p{N}'’]+/u, '')); j++; }
    else out.push(got[j]);
  }
  return out;
}

/**
 * The reverse case for the weak have of a guess: "must've left" for "must
 * have left" is the same words, written the way they sound. A typed
 * modal + 've is split into the two words when the reference has them.
 */
function splitModalHave(ref: string[], got: string[]): string[] {
  const pairs = new Set(ref.slice(1).map((r, i) => `${bare(ref[i])} ${bare(r)}`));
  return got.flatMap((g) => {
    const m = /^(must|might|could|should|would)'ve$/.exec(bare(g).replace(/’/g, "'"));
    if (!m || !pairs.has(`${m[1]} have`)) return [g];
    const head = g.slice(0, m[1].length);
    return [head, 'have' + g.replace(/^[\p{L}\p{N}'’]+/u, '')];
  });
}

export function gradeDictation(reference: string, typed: string): DictationResult {
  const ref = tokens(reference), got = splitModalHave(ref, joinFullForms(ref, tokens(typed)));
  const subCost = (r: string, g: string) => (bare(r) === bare(g) ? 0 : bare(r).replace(/'/g, '') === bare(g).replace(/'/g, '') || isTypo(g, r) || sameLemma(g, r) ? 0.6 : 1);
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
      // "Id" for "I'd": the short form is heard, only the apostrophe is missing; that is spelling.
      else if (bare(r).replace(/'/g, '') === bare(g).replace(/'/g, '')) ops.push({ kind: 'spelling', word: r, typed: g });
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
  // "cannot" and "can not" are the full forms of can't: the same words, written out.
  const cant = (w: string) => w.replace(/\bcan ?not\b/g, "can't");
  if ([answer, ...variants].some((a) => cant(x) === cant(normalise(a)))) return 'ok';
  // "Id" for "I'd": the short form is heard, only the apostrophe is missing, as in the dictation.
  if ([answer, ...variants].some((a) => normalise(a).includes("'") && x.replace(/'/g, '') === normalise(a).replace(/'/g, ''))) return 'typo';
  // Another form of the same verb ("is pour in" for "is poured in") is the grammar slip the task
  // is about, not a spelling slip, even when only a letter or two differ.
  const words = (w: string) => normalise(w).replace(/[.,!?;:]+$/, '').split(' ');
  const otherForm = (a: string) => {
    const wa = words(a), wx = x.split(' ');
    return wa.length === wx.length && wa.some((w, i) => w !== wx[i] && sameLemma(wx[i], w));
  };
  if ([answer, ...variants].some(otherForm)) return 'wrong';
  // A lost or added negation ("can be" for "can't be") or maybe for may be is the opposite meaning or
  // another word, not a spelling slip, even when only a letter or two differ.
  const negative = (w: string) => /\b(\w+n't|not|never|cannot|cant|couldnt|wouldnt|shouldnt|mustnt|mightnt|isnt|arent|wasnt|werent|dont|doesnt|didnt|wont|havent|hasnt|hadnt)\b/.test(normalise(w));
  const typoOf = (a: string) => isTypo(x, a) && negative(a) === negative(x) && /\bmaybe\b/.test(normalise(a)) === /\bmaybe\b/.test(x);
  return [answer, ...variants].some(typoOf) ? 'typo' : 'wrong';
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
  /** Accepted patterns over the reply with its contractions kept (I'd stays I'd), for would, whose 'd the expansion reads as had. */
  raw?: RegExp[];
  /** What the unit is for, shown when it is missing. */
  label: string | { ru: string; en: string };
}

export type ReplyVerdict =
  | { ok: true; missing: ReplyUnit[]; near?: false }
  | { ok: false; missing: ReplyUnit[]; bareVerb?: string; presentFor?: string; sinceLength?: string; perfectDated?: string; missingBe?: string; conditional?: ConditionalSlip; reported?: ReportedSlip; deduction?: DeductionSlip; near: boolean };

/**
 * Which tense slip a dialogue watches for: `past` (a story about the past,
 * the default) flags a bare present verb after a subject; `perfect` (life up
 * to now) flags the present simple with for or since ("I live here for two
 * years"), the commonest slip of Russian speakers with the present perfect;
 * `passive` (how things are made) flags a passive without be ("they made by
 * hand") or be with the bare verb ("it is make"); `conditional` (imagined
 * situations) flags would or will right after if ("if I would have") and the
 * present after if with would in the result ("if I have time, I would go");
 * `reported` (passing on what people said) flags said + a person without to
 * ("she said me"), told without a person ("he told that"), the question order
 * kept after asked ("she asked where is the office", "he asked do you") and
 * a request without to ("she asked me send it", "he told us don't wait");
 * `deduction` (guessing) flags the slips of deduction.ts: mustn't for
 * impossible, can for a guess about one case, a past form or to after the
 * modal, be with a past time, maybe for may be.
 */
export type TenseWatch = 'past' | 'perfect' | 'passive' | 'conditional' | 'reported' | 'deduction' | 'none';

/** Verbs a B1 story often needs in the past; after a subject their bare form is a tense slip. */
const STORY_VERBS = ['start', 'miss', 'take', 'find', 'arrive', 'walk', 'sit', 'get', 'go', 'come', 'see', 'give', 'leave', 'stay', 'decide', 'realise', 'realize', 'happen', 'begin', 'catch', 'lose', 'forget', 'book', 'wait'];

/** The reply as plain lowercase words, contractions written out. */
export function replyText(reply: string): string {
  const text = normalise(reply).replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  // Contractions typed without the apostrophe on a phone (didnt, ive) are read as the contraction.
  const fixed = text.replace(/\b(do|does|did|is|are|was|were|has|have|had|could|would|should|must|might)nt\b/g, "$1n't").replace(/\bcant\b/g, "can't").replace(/\bwont\b/g, "won't").replace(/\b(i|we|they|you|must|might|could|should|would)ve\b/g, "$1've");
  return fixed.replace(/won't\b/g, 'will not').replace(/can't\b/g, 'cannot').replace(/n't\b/g, ' not').replace(/\bcan not\b/g, 'cannot').replace(/'d\b/g, ' had').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/\s+/g, ' ');
}

/**
 * The reply with its contractions kept (I'd stays I'd, so 'd is not read as had),
 * but with the apostrophe put back where a phone keyboard left it out:
 * didnt, wouldnt, Id, youd. She'd and we'd are left alone without the
 * apostrophe, because shed and wed are words of their own.
 */
export function rawText(reply: string): string {
  const text = normalise(reply).replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return text.replace(/\b(do|does|did|is|are|was|were|has|have|had|could|would|should)nt\b/g, "$1n't").replace(/\bcant\b/g, "can't").replace(/\bwont\b/g, "won't").replace(/\b(i|you|they|he)d\b/g, "$1'd");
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
/** Participles of work processes beyond making things, for the pair check below (built and pushed, tested and deployed). */
const WORK_PP = [...MAKE_PP, 'pushed', 'deployed', 'merged', 'reviewed', 'released', 'installed', 'configured', 'updated', 'rolled out', 'cooked', 'mixed', 'cut', 'cleaned', 'written', 'signed', 'approved', 'stored', 'scanned', 'uploaded'];

export function passiveWithoutBe(reply: string): string | null {
  const text = ` ${replyText(reply)} `;
  // A noun followed by two participles joined with and, in a sentence with no be or have at all:
  // "the container image built and pushed to the registry". A relative clause would need a main verb, which such a sentence lacks.
  for (const sentence of reply.split(/[.!?;]+/)) {
    const st = ` ${replyText(sentence)} `;
    if (/\b(is|are|was|were|be|been|being|am|has|have|had|will|would|can|could|must|should|gets?|got)\b/.test(st)) continue;
    const pair = st.match(new RegExp(String.raw`\b(the|a|an|our|my|their|this|that|each|every|then|first|after that|finally)\s+(\w+\s+){0,3}?(${WORK_PP.join('|')})\s+and\s+(${WORK_PP.join('|')})\b`));
    if (pair) return pair[0].replace(/^(then|first|after that|finally)\s+/, '').trim();
    // "The dough left for an hour", "the carrots cut into small pieces": a thing, then a participle and how it is treated.
    const single = st.match(new RegExp(String.raw`\b(the|a|an|our|my|their|this|each|every)\s+(dough|bread|cake|carrots|potatoes|onions|meat|vegetables|water|mixture|flour|sauce|soup|code|image|container|build|release|tiles|clay|lamps|parts|order|request|ticket|form|report|data|file|files|package|box|letter|car|bike|machine)(\s+and\s+\w+)?\s+(left|cut|mixed|baked|boiled|fried|cooked|poured|added|put|kept|stored|sent|checked|tested|built|pushed|deployed|signed|approved|packed|painted|cleaned|washed|dried|fired|pressed|shaped)\s+(for|into|in|on|at|until|with|to|by)\b`));
    if (single) return single[0].replace(/\s+(for|into|in|on|at|until|with|to|by)$/, '').trim();
  }
  const noBe = text.match(new RegExp(String.raw`\b(it|they|everything|each one|all of them|most of them)\s+(${MAKE_PP.filter((w) => w !== 'sold').join('|')})\s+(by|in|from|at|here|there|on|to|for|last|yesterday)\b`));
  if (noBe) return noBe[0].trim();
  const noObject = text.match(new RegExp(String.raw`\b(it|they)\s+(make|build|produce|assemble|shape|press)(s|es)?\s+by hand\b`));
  if (noObject) return noObject[0].trim();
  // "All we do is make lamps": a clause with do before be takes the bare verb, and that is right.
  const bareAfterBe = text.match(new RegExp(String.raw`(?<!\bdo(\s+\w+){0,2}\s)\b(is|are|was|were|be|been|being)\s+(${MAKE_VERBS.join('|')})\b`));
  return bareAfterBe ? bareAfterBe[0].trim() : null;
}

/** A slip with if in an imagined situation: would or will after if, the present after if with would in the result, or a past form after if with will in the result. */
export interface ConditionalSlip { kind: 'wouldIf' | 'willIf' | 'presentWould' | 'pastWill'; phrase: string }

/** The subject of an if clause before would or will: a pronoun or a noun phrase of at most two words after its determiner (if my best friend would…), so that "if my manager agrees, I will" is not read as one subject. */
const SUBJ_WIDE = String.raw`(i|you|we|they|he|she|it|there|this|that|someone|somebody|anyone|anybody|everyone|everybody|people|(?:my|our|your|his|her|their|the|a) (?:\w+ )?\w+)`;
/** A pronoun subject: the word after it is the verb (or an adverb), so any verb can be read there. */
const SUBJ_PRON = String.raw`(i|you|we|they|he|she|it|there|someone|somebody|anyone|anybody|everyone|everybody|people)`;
/** A noun subject of one word after its determiner, read only with known verbs, so that "if my best friend lived" is not read as "my best" + "friend". */
const SUBJ = String.raw`(i|you|we|they|he|she|it|there|someone|somebody|anyone|anybody|everyone|everybody|people|my \w+|our \w+|your \w+|his \w+|her \w+|their \w+|the \w+)`;
/** Verbs a B1 learner puts after a noun subject of if in the present where the imagined world needs the past. */
const PRESENT_AFTER_IF = ['am', 'is', 'are', 'have', 'has', 'can', 'do not', 'does not', 'live', 'lives', 'know', 'knows', 'speak', 'speaks', 'win', 'wins', 'get', 'gets', 'find', 'finds', 'want', 'wants', 'need', 'needs', 'go', 'goes', 'work', 'works', 'move', 'moves', 'lose', 'loses', 'own', 'owns', 'travel', 'travels', 'choose', 'chooses', 'stay', 'stays', 'visit', 'visits', 'come', 'comes', 'like', 'likes', 'buy', 'buys', 'take', 'takes', 'make', 'makes', 'see', 'sees', 'study', 'studies', 'learn', 'learns', 'leave', 'leaves', 'ask', 'asks', 'offer', 'offers', 'decide', 'decides'];

/** Past forms a B1 learner puts after if or wish: the step back from reality. */
export const PAST_FORM = String.raw`(did not|didn't|was|were|had|could|knew|spoke|lived|went|got|won|took|made|found|came|saw|lost|left|spent|bought|sold|met|said|told|became|began|chose|drove|felt|gave|grew|heard|kept|paid|put|read|sat|slept|stood|swam|taught|thought|understood|wore|wrote|ran|(?!need\b|feed\b|speed\b|bleed\b)\w+ed)`;

/** Words that can follow the subject of an if clause without being its verb, or that are not a present form: if I really want, if I had. */
const NOT_PRESENT = String.raw`(?:${PAST_FORM}|would|wouldn't|will|won't|could|might|should|must|had|did|really|only|ever|just|still|also|never|always|even|already|sometimes|often|\w+ly|not|'d)\b`;

/** If meaning whether, after a verb of asking or knowing ("I don't know if she will come"): an indirect question, where will and would are right. */
// One object or adverb may stand between the verb and if (asked him if, don't know yet if); "as if" compares and is not a condition.
const NOT_WHETHER = String.raw`(?<!\b(?:know|knows|knew|sure|wonder|wonders|wondering|wondered|ask|asks|asked|asking|see|check|checked|find out|tell me|decide|idea|doubt)(?:\s+(?:me|him|her|us|them|you|yet|now|really|not))?\s)(?<!\bas\s)`;

/** Past participles after 'd, where 'd is had (if I'd chosen), not would. */
const HAD_PP = ['been', 'had', 'known', 'seen', 'done', 'gone', 'taken', 'told', 'met', 'got', 'left', 'won', 'lost', 'made', 'thought', 'come', 'heard', 'found', 'given', 'eaten', 'written', 'spoken', 'become', 'begun', 'bought', 'brought', 'felt', 'kept', 'paid', 'read', 'said', 'sent', 'spent', 'stood', 'understood', 'chosen', 'driven', 'forgotten', 'broken', 'flown', 'grown', 'caught', 'taught', 'sold', 'built', 'fallen', 'stolen', 'shown', 'ridden', 'drunk', 'worn', 'drawn', 'thrown', 'hidden', 'slept', 'sat', 'lent', 'swum'];

export function conditionalSlip(reply: string): ConditionalSlip | null {
  // Kept contractions (I'd) for would; the expansion would read 'd as had.
  const raw = ` ${rawText(reply)} `;
  // "If you'd like", "if you would just wait" are polite formulas, not a conditional slip; "if I'd known" is had.
  const would = raw.match(new RegExp(String.raw`${NOT_WHETHER}\bif\s+${SUBJ_WIDE}(?:\s+(?:would|wouldn't)|'d)\s+(?!like\b|prefer\b|mind\b|rather\b|better\b|just\b|kindly\b|please\b|be so kind\b|\w+ed\b|(?:${HAD_PP.join('|')})\b)\w+`));
  if (would) return { kind: 'wouldIf', phrase: would[0].trim() };
  const full = ` ${replyText(reply)} `;
  const will = full.match(new RegExp(String.raw`${NOT_WHETHER}\bif\s+${SUBJ_WIDE}\s+will\s+\w+`));
  if (will) return { kind: 'willIf', phrase: will[0].trim() };
  // The present after if, and would (or 'd before a bare verb) in the same sentence.
  for (const sentence of reply.split(/[.!?;]+/)) {
    const st = ` ${replyText(sentence)} `;
    const rawS = ` ${rawText(sentence)} `;
    // Any verb after the subject that is not a past form, a modal or an adverb: if I travel, if she lives, if I do not have.
    // An adverb may stand between the subject and its verb: if you suddenly had, if I really want.
    const present = rawS.match(new RegExp(String.raw`${NOT_WHETHER}\bif\s+${SUBJ_PRON}\s+(?:(?:\w+ly|really|only|ever|just|still|also|never|always|even|already|sometimes|often|ever)\s+)?(?!${NOT_PRESENT})(?:do not |does not |don't |doesn't )?[a-z]+\b`))
      ?? st.match(new RegExp(String.raw`${NOT_WHETHER}\bif\s+${SUBJ}\s+(${PRESENT_AFTER_IF.join('|')})\b`));
    // Would like, would be happy, would you…: polite phrases that go with if + present (If you need anything, I'd be happy to help).
    const polite = /\b(would|'d)\s+(like|love|prefer|be happy|be glad|be grateful)\b/.test(rawS) || /(^|\s)(would|could) you\b/.test(rawS);
    // A real plan joined to an imagined part (I would live in Rome, but if I have time, I'll visit my aunt) has will after its if.
    const realPlan = present && /\b(will|won't|'ll)\b/.test(rawS.slice(Math.max(0, rawS.indexOf(present[0]))));
    if (present && !polite && !realPlan && /\b(would|wouldn't|'d)\s+(not\s+)?[a-z]/.test(rawS) && !/\b'd\s+(been|had|\w+ed)\b/.test(rawS)) return { kind: 'presentWould', phrase: present[0].trim() };
    // The past after if and will in the result: "If I won the lottery, I will buy a house". Had-perfects and reported speech are left alone.
    const past = st.match(new RegExp(String.raw`${NOT_WHETHER}\bif\s+${SUBJ}\s+${PAST_FORM}\b`));
    if (past && !/\bif\s+\S+(\s+\S+)?\s+had\s+\w+(ed|en|ne|wn)\b/.test(st)) {
      const will = st.slice(st.indexOf(past[0]) + past[0].length).match(/\b(will|won't|can|cannot)\s+(not\s+)?[a-z]+/);
      if (will) return { kind: 'pastWill', phrase: `${past[0].trim()} … ${will[0].trim()}` };
    }
  }
  return null;
}

/** A slip in passing on what someone said. */
export interface ReportedSlip { kind: 'saidMe' | 'toldThat' | 'askedOrder' | 'askedNoTo'; phrase: string }

const OBJ = String.raw`(me|him|her|us|them|you)`;
const REP_SUBJ = String.raw`(i|you|we|they|he|she|it|the \w+|my \w+|our \w+|your \w+|his \w+|her \w+|their \w+)`;
const AUX = String.raw`(do|does|did|is|are|was|were|will|would|can|could|have|has|had|should)`;
/** Verbs a request is often passed on with; after asked me or told us they need to. */
const REQUEST_VERBS = ['send', 'call', 'ring', 'phone', 'bring', 'feed', 'come', 'wait', 'check', 'give', 'help', 'pay', 'book', 'keep', 'be', 'go', 'fix', 'meet', 'email', 'write', 'reply', 'answer', 'confirm', 'update', 'finish', 'stop', 'buy', 'take', 'leave', 'put', 'move', 'pick', 'fill', 'sign', 'order', 'cancel', 'change', 'remind', 'water', 'lock', 'turn', 'use'];

export function reportedSlip(reply: string): ReportedSlip | null {
  // Direct speech in quotes keeps its own order and words: only the report around it is checked.
  const full = ` ${replyText(reply.replace(/["“«][^"”»]*["”»]/g, ' '))} `;
  // "She said me…": say takes the person only with to (said to me); "said it", "said so" are fine.
  // "Said you were late" and "said her order was late" are right, so only me, him, us and them count (and her before that).
  const saidMe = full.match(/\b(said|say|says|saying)\s+((me|him|us|them)\b(?!\s+(to|and)\b)|her\s+that\b)/);
  if (saidMe) return { kind: 'saidMe', phrase: saidMe[0].trim() };
  // "He told that…", "she told the order was late": tell needs the person it is told to.
  // "I was told that…" is a passive and right.
  const toldThat = full.match(/(?<!\b(was|were|been|be|being|is|are|am|get|got)\s)\b(told|tell|tells)\s+(that|the \w+ (was|were|is|are|had|would|could)\b)/);
  if (toldThat) return { kind: 'toldThat', phrase: toldThat[0].trim() };
  // The question order kept after asked: "asked where is the office", "asked me do you", "asked if can I".
  // Who and what can be the subject (asked who was coming, what was wrong), so with them only do/does/did counts.
  const asker = String.raw`\b(asked|asks|ask|wondered|wanted to know)\s+(${OBJ}\s+)?`;
  const whOrder = full.match(new RegExp(String.raw`${asker}(where|when|why|how(\s+much|\s+many|\s+long|\s+often)?|if|whether)\s+${AUX}\s+${REP_SUBJ}\b`));
  const whatDo = full.match(new RegExp(String.raw`${asker}(what|who|which \w+)\s+(do|does|did)\s+${REP_SUBJ}\b`));
  const yesNo = full.match(new RegExp(String.raw`${asker}${AUX}\s+${REP_SUBJ}\s+[a-z]+`));
  const order = whOrder ?? whatDo ?? yesNo;
  // "asked me can I…" is caught; "asked me to…" never reaches here because to is not an auxiliary.
  if (order) return { kind: 'askedOrder', phrase: order[0].trim() };
  const noTo = full.match(new RegExp(String.raw`\b(asked|told|ask|tell|asks|tells)\s+${OBJ}\s+((do not|not)\s+)?(${REQUEST_VERBS.join('|')})\b(?!\s+(was|is|were|are|has|had|closes|opens|starts)\b)`));
  if (noTo) return { kind: 'askedNoTo', phrase: noTo[0].trim() };
  return null;
}

/**
 * The words of the learner's own reply that a slip phrase was found in. The
 * detectors read a normalised copy (lower case, contractions written out), so
 * their phrase is mapped back to the reply as typed: "if I'll see", not
 * "if i will see". Falls back to the phrase when no span matches.
 */
export function quoteFromReply(reply: string, phrase: string): string {
  const want = phrase.toLowerCase().split(/\s+/).filter(Boolean);
  const tokens = [...reply.matchAll(/[\p{L}\p{N}’'-]+/gu)].map((m) => ({ s: m.index!, e: m.index! + m[0].length, words: replyText(m[0]).split(/\s+/).filter(Boolean) }));
  for (let i = 0; i < tokens.length; i++) {
    let k = 0;
    for (let j = i; j < tokens.length && k < want.length; j++) {
      const ws = tokens[j].words;
      if (!ws.length) continue;
      const ok = ws.every((w, n) => k + n >= want.length || w === want[k + n]);
      if (!ok) break;
      k += ws.length;
      if (k >= want.length) return reply.slice(tokens[i].s, tokens[j].e);
    }
  }
  return phrase.replace(/\bi\b/g, 'I');
}

export function checkReply(reply: string, units: readonly ReplyUnit[], watch: TenseWatch = 'past'): ReplyVerdict {
  const full = ` ${replyText(reply)} `;
  const raw = ` ${rawText(reply)} `;
  const has = (u: ReplyUnit) =>
    (u.raw ?? []).some((r) => r.test(raw)) ||
    (u.re ?? []).some((r) => r.test(full)) ||
    (u.any ?? []).some((f) => { const x = replyText(f); return full.includes(` ${x} `) || raw.includes(` ${normalise(f)} `); });
  const missing = units.filter((u) => !has(u));
  const bareVerb = watch === 'past' ? bareStoryVerb(reply) : null;
  const presentFor = watch === 'perfect' ? presentWithFor(reply) : null;
  const sinceLength = watch === 'perfect' ? sinceWithLength(reply) : null;
  const perfectDated = watch === 'perfect' ? perfectWithFinishedTime(reply) : null;
  const missingBe = watch === 'passive' ? passiveWithoutBe(reply) : null;
  const conditional = watch === 'conditional' ? conditionalSlip(reply) : null;
  const reported = watch === 'reported' ? reportedSlip(reply) : null;
  const deduction = watch === 'deduction' ? deductionSlip(reply) : null;
  if (!missing.length && !bareVerb && !presentFor && !sinceLength && !perfectDated && !missingBe && !conditional && !reported && !deduction) return { ok: true, missing };
  // Near: every unit but one is there and nothing is broken; the drill then shows the model gently.
  const broken = Boolean(bareVerb || presentFor || sinceLength || perfectDated || missingBe || conditional || reported || deduction);
  const q = (x: string | null) => (x ? quoteFromReply(reply, x) : undefined);
  return { ok: false, missing, bareVerb: bareVerb ?? undefined, presentFor: q(presentFor), sinceLength: q(sinceLength), perfectDated: q(perfectDated), missingBe: q(missingBe), conditional: conditional ? { ...conditional, phrase: conditional.phrase.split(' … ').map((part) => quoteFromReply(reply, part)).join(' … ') } : undefined, reported: reported ? { ...reported, phrase: quoteFromReply(reply, reported.phrase) } : undefined, deduction: deduction ? { ...deduction, phrase: quoteFromReply(reply, deduction.phrase) } : undefined, near: !broken && missing.length === 1 && units.length > 1 };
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
  if (round === 1) return model.split(/\s+/).map((w) => w.replace(/^([^\p{L}]*\p{L})([’'](?=\p{L}))?[\p{L}'’-]*/u, (_m, a: string, ap?: string) => `${a}${ap ?? ''}…`)).join(' ');
  return '';
}
