// "Find the error": a wrong proof; the learner marks the first wrong step and
// names the reason, by choosing it from a list or writing it. A written reason
// is matched with the key by stems of words: it passes when it contains every
// stem of at least one of the key's variants.

import type { Bi } from '../../core/i18n';

export interface FindErrorProblem {
  id: string;
  claim: Bi;
  steps: (Bi | string)[];
  /** The index (0-based) of the first wrong step. */
  wrong: number;
  /** Reasons to choose from; one is right. */
  reasons: { id: string; text: Bi; correct?: boolean; why?: Bi }[];
  /** Variants of a written reason, as lists of word stems in each language. */
  keys?: { ru: string[][]; en: string[][] };
  /** The explanation shown after a right answer. */
  explain: Bi;
}

export interface FindErrorAnswer {
  step: number;
  reason?: string;
  text?: string;
}

export interface FindErrorReport {
  pass: boolean;
  stepOk: boolean;
  reasonOk: boolean;
  /** Why the chosen reason is wrong, when the author gave it. */
  why?: Bi;
}

const words = (s: string) => s.toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean);

/** Whether a written reason matches one of the key's variants (every stem starts some word). */
export function matchesKey(text: string, variants: string[][]): boolean {
  // A programmer's notation counts as words: 2**x and 2^x name a power, 2*x names a product.
  const ws = words(text.replace(/\*\*|\^/g, ' степень power ').replace(/\*/g, ' умножить multiply '));
  return variants.some((v) => v.length > 0 && v.every((stem) => ws.some((w) => w.startsWith(stem.toLowerCase().replace(/ё/g, 'е')))));
}

export function checkFindError(pb: FindErrorProblem, a: FindErrorAnswer): FindErrorReport {
  const stepOk = a.step === pb.wrong;
  let reasonOk = false;
  let why: Bi | undefined;
  if (a.reason) {
    const r = pb.reasons.find((x) => x.id === a.reason);
    reasonOk = !!r?.correct;
    if (!reasonOk) why = r?.why;
  } else if (a.text && pb.keys) {
    reasonOk = matchesKey(a.text, pb.keys.ru) || matchesKey(a.text, pb.keys.en);
  }
  return { pass: stepOk && reasonOk, stepOk, reasonOk, why };
}
