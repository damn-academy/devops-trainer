// Typography: a typewriter version of a clean text (straight quotes, hyphens
// for dashes, three dots, ordinary spaces), and the reference version made by
// typograf (MIT) with the house rule set. The trainer lets the learner choose
// a character for every slot of the raw text and compares the choices with
// the reference slot by slot.

export type SlotKind = 'quote' | 'apostrophe' | 'dash' | 'space' | 'ellipsis';

export const SLOT_OPTIONS: Record<SlotKind, string[]> = {
  quote: ['"', '«', '»', '„', '“'],
  apostrophe: ["'", '’'],
  dash: ['-', '–', '—', '−'],
  space: [' ', ' '],
  ellipsis: ['...', '…'],
};

/** The typewriter version of a text: what an author types without a layout tool. */
export function degrade(text: string): string {
  return text
    .replace(/[«»„“”]/g, '"')
    .replace(/’/g, "'")
    .replace(/[—–−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[   ]/gu, ' ');
}

export interface SlotPiece {
  kind: SlotKind;
  /** The raw value. */
  raw: string;
}

export type TypoPiece = { t: 'text'; text: string } | ({ t: 'slot'; id: string } & SlotPiece) | { t: 'para' };

const SLOT_CHAR = /\.\.\.|…|["«»„“”'’\-–—−]| | /gu;

function kindOf(s: string): SlotKind {
  if (s === '...' || s === '…') return 'ellipsis';
  if (s === "'" || s === '’') return 'apostrophe';
  if (/[-–—−]/.test(s)) return 'dash';
  if (s === ' ' || s === ' ') return 'space';
  return 'quote';
}

/** Split into the runs between slots and the slot values: "a - b" → runs [a, b], slots [[' ', '-', ' ']]. */
function split(text: string): { runs: string[]; slots: string[][] } {
  const runs: string[] = [];
  const slots: string[][] = [[]];
  let last = 0;
  for (const m of text.matchAll(SLOT_CHAR)) {
    if (m.index! > last) {
      runs.push(text.slice(last, m.index));
      slots.push([]);
    }
    slots[slots.length - 1].push(m[0]);
    last = m.index! + m[0].length;
  }
  if (last < text.length) {
    runs.push(text.slice(last));
    slots.push([]);
  }
  return { runs, slots };
}

export interface TypoExercise {
  raw: string;
  reference: string;
  pieces: TypoPiece[];
  /** The reference value of every slot, by id. */
  expected: Record<string, string>;
  /** Places where typograf changed more than slot characters: the house style differs, the place is not scored. */
  disagreements: string[];
}

/**
 * Align the raw text and the reference by their non-slot runs and pair the
 * slots one by one. Paragraph breaks ("\n\n") are kept as pieces, not slots.
 */
export function buildTypoExercise(raw: string, reference: string): TypoExercise {
  const pieces: TypoPiece[] = [];
  const expected: Record<string, string> = {};
  const disagreements: string[] = [];
  const paras = raw.split(/\n{2,}/);
  const refParas = reference.split(/\n{2,}/);
  let n = 0;
  paras.forEach((para, pi) => {
    if (pi) pieces.push({ t: 'para' });
    const a = split(para);
    const b = split(refParas[pi] ?? '');
    const sameRuns = a.runs.length === b.runs.length && a.runs.every((r, i) => r === b.runs[i]);
    // Slot groups sit before every run and after the last one.
    a.slots.forEach((group, gi) => {
      const refGroup = sameRuns ? b.slots[gi] : undefined;
      const paired = refGroup && refGroup.length === group.length;
      if (!paired) disagreements.push(`${para.slice(0, 40)}… [${gi}]`);
      group.forEach((v, k) => {
        const id = `s${++n}`;
        pieces.push({ t: 'slot', id, kind: kindOf(v), raw: v });
        expected[id] = paired ? refGroup![k] : v;
      });
      if (gi < a.runs.length) pieces.push({ t: 'text', text: a.runs[gi] });
    });
  });
  return { raw, reference, pieces, expected, disagreements };
}

/**
 * The rule behind a typography slot, from its kind, its expected character and
 * the text around it; the trainer names it after a check.
 */
export function slotRule(kind: SlotKind, expected: string, before: string, after: string): string {
  if (kind === 'quote') return expected === '„' || expected === '“' ? 'typo.quotes-inner' : 'typo.quotes';
  if (kind === 'apostrophe') return 'typo.apostrophe';
  if (kind === 'ellipsis') return 'typo.ellipsis';
  if (kind === 'space') return expected === ' ' ? 'typo.nbsp' : 'typo.space';
  if (expected === '−') return 'typo.minus';
  if (expected === '–' || (expected === '—' && /\d$/.test(before) && /^\d/.test(after))) return 'typo.en-dash';
  if (expected === '-') return 'typo.hyphen';
  return 'typo.dash';
}

/** Other characters the norm accepts in a slot: an em dash without spaces between the figures of a range, either space after a two-letter word. */
export function slotAccept(expected: string, before: string, after: string): string[] {
  if (expected === '–' && /\d$/.test(before) && /^\d/.test(after)) return ['–', '—'];
  // After a two-letter word (на, по, до) a non-breaking space is good practice but not a rule: both spaces are right.
  if (expected === ' ' && /(^|[\s\u00A0])[а-яё]{2}$/iu.test(before)) return [' ', '\u00A0'];
  return [expected];
}

/** The house rule set: typograf with the Russian locale; non-breaking spaces only before dashes and in abbreviations, not after short words. */
export const HOUSE_DISABLED_RULES = [
  'common/nbsp/afterShortWord',
  'common/nbsp/afterShortWordByList',
  'common/nbsp/beforeShortLastWord',
  'common/nbsp/beforeShortLastNumber',
  'common/nbsp/afterNumber',
  'ru/nbsp/beforeParticle',
  'ru/nbsp/afterNumberSign',
];

type TypografCtor = new (opts: { locale: string[]; disableRule?: string[] }) => { execute(text: string): string };

let typograf: Promise<{ execute(text: string): string }> | null = null;

/**
 * The house rule for a dash inside a line: the non-breaking space goes before
 * the dash, so a line never starts with it («Порфирий!°— воскликнул»).
 * typograf puts it after a dash that follows the end of a remark; the dash
 * that opens a dialogue line (at the start of a paragraph) keeps its space after.
 */
export function houseDashes(s: string): string {
  return s.replace(/ —\u00A0/g, '\u00A0— ');
}

/** Lazily load typograf and run the house rules. */
export async function typografReference(raw: string): Promise<string> {
  typograf ??= import('typograf').then((m) => {
    const T = ((m as { default?: unknown }).default ?? m) as TypografCtor;
    return new T({ locale: ['ru', 'en-US'], disableRule: HOUSE_DISABLED_RULES });
  });
  const t = await typograf;
  return raw.split(/\n{2,}/).map((p) => houseDashes(t.execute(p))).join('\n\n');
}
