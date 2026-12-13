// The annotated clean text (format `textkit/1`) and the shapes the injector
// produces from it. Pure data: the files load in Node and in the browser
// without the morphology dictionaries. README.md, "The annotation format",
// documents every field.

/** Offsets are UTF-16 code units into `AnnotatedText.text`, end exclusive. */
export type Span = [start: number, end: number];

export interface TextSource {
  author: string;
  work: string;
  year?: number;
  /** Where the clean text was taken from. */
  url?: string;
  license: 'public-domain' | 'own' | string;
  /** Edition notes: modern spelling restored, ё added, a passage shortened. */
  note?: string;
}

/** Morphology of one word, from Az.js with the OpenCorpora dictionaries. */
export interface WordAnn {
  s: number;
  e: number;
  lemma: string;
  /** Part of speech in OpenCorpora notation: NOUN, ADJF, VERB, PRTF, GRND, PREP… */
  pos: string;
  /** Other grammemes: case, number, gender, tense, animacy and so on. */
  gr: string[];
  /** The word was not found in the dictionary (the analyser guessed by the suffix). */
  guess?: true;
}

/** A punctuation mark with the rule that requires it. */
export interface PunctAnn {
  s: number;
  e: number;
  /** The mark as written: `,` `—` `«` `…` and so on. */
  mark: string;
  /** Rule code from `rules.ts`, for example `punct.participial`. */
  rule: string;
  /** The rule allows the mark to be left out (a factual or author's mark). */
  optional?: true;
  /** Other marks the norm accepts in this place (a dash where the author put a comma). */
  alt?: string[];
  /**
   * Paired marks (the two commas or dashes around an apposition) share a group
   * id: a choice in one place must match the choice in the other, `alt[i]` of
   * every mark of the group forming one consistent variant.
   */
  pair?: string;
}

/**
 * A word that can carry a spelling or grammar error of a known class: the
 * wrong forms are prepared by the pipeline and checked against the
 * dictionary, so the runtime injector needs no dictionary.
 */
export interface Candidate {
  s: number;
  e: number;
  /** Rule code: `orth.nn`, `orth.ne-verb`, `gram.agreement`… */
  rule: string;
  /** Wrong forms of the text in [s, e): each is not a dictionary word, or is a form the context forbids. */
  wrong: string[];
  /** Other right forms the norm accepts here («50» as well as «пятидесяти»). */
  accept?: string[];
}

/** A place where a mark is wrong to insert: the injector may add one there. */
export interface InsertSite {
  /** The offset where the mark goes (right after the previous word). */
  at: number;
  mark: string;
  /** Rule code of the fault: `punct.extra.subject-predicate`, `punct.extra.single-and`. */
  rule: string;
}

/** A span the injector must not touch: variants are acceptable or the case is disputed. */
export interface Fragile {
  s: number;
  e: number;
  why: string;
  /** Other spellings a proofreader may put here (today's norm for an old spelling); the key accepts them. */
  accept?: string[];
}

export interface AnnotatedText {
  format: 'textkit/1';
  id: string;
  /** Marked true for placeholder texts that will be replaced by the course's own. */
  sample?: boolean;
  /** The text keeps its own typography (non-breaking spaces, dashes, quotes): the typography trainer takes it as the reference instead of typograf. */
  typography?: 'own';
  title: string;
  lang: 'ru';
  source: TextSource;
  /** The clean text, NFC, paragraphs separated by "\n\n". */
  text: string;
  words: WordAnn[];
  punct: PunctAnn[];
  candidates: Candidate[];
  inserts: InsertSite[];
  fragile: Fragile[];
}

// ── What the injector produces ─────────────────────────────────────────────

export type Severity = 'critical' | 'normal' | 'minor';

/**
 * One item of the answer key, in offsets of the shown text. `accept` lists the
 * texts that may stand in [span) after the correction; an insertion has an
 * empty span.
 */
export interface KeyItem {
  id: string;
  /** error: a planted fault; optional: either way is right; trap: correct text that looks suspicious. */
  kind: 'error' | 'optional' | 'trap';
  span: Span;
  /** The rule code; for traps the rule that makes the text correct. */
  rule: string;
  /** What the shown text has in the span. */
  shown: string;
  accept: string[];
  severity: Severity;
}

export interface Variant {
  textId: string;
  seed: number;
  /** The text the learner sees. */
  text: string;
  key: KeyItem[];
}

/** `proc`: faults of typesetting that proofreading marks fix (transposed letters, run-together words, a split word, a doubled word, a missing letter, a wrong case, a merged or split paragraph). */
export type FaultGroup = 'orth' | 'punct-remove' | 'punct-insert' | 'gram' | 'typo' | 'proc';

export interface InjectOptions {
  seed: number;
  /** Number of planted errors; when absent, `density` per 1000 characters (default 6). */
  count?: number;
  density?: number;
  /** Relative weights of the fault groups; absent groups are not used. */
  mix?: Partial<Record<FaultGroup, number>>;
  /** Only rules with these codes or prefixes (`orth.`, `punct.participial`). */
  rules?: string[];
  /** Plant one fault of every rule in `rules` first, then the rest at random. */
  spread?: boolean;
  /** Number of correct spans marked as traps for over-correction (default 3). */
  traps?: number;
  /**
   * The trainer can show invisible characters: only then may the injector
   * plant faults the eye cannot see (an ordinary space for a non-breaking one).
   */
  invisible?: boolean;
}

// ── Punctuation placement ──────────────────────────────────────────────────

/** A piece of the placement exercise: shown text, or a gap the learner fills. */
export type GapPiece = { t: 'text'; text: string } | { t: 'gap'; id: string } | { t: 'para' };

export interface Gap {
  id: string;
  /** The marks that stood here, spaces removed (`,` or `,—` or `»,`); empty when nothing did. */
  expected: string;
  /** Every accepted filling, `expected` first. */
  accept: string[];
  /** Rule codes of the removed marks, in order. */
  rules: string[];
  optional: boolean;
  /** Group id of paired marks: accepted fillings of the group's gaps must come from one variant. */
  pair?: string;
  /** For a paired gap: its filling in every variant of the group, by variant index. */
  variants?: string[];
}

export interface GapExercise {
  textId: string;
  pieces: GapPiece[];
  gaps: Gap[];
}
