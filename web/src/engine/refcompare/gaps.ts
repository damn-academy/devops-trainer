// Scoring of the punctuation placement exercise and of any exercise with
// fixed choice slots (the typography trainer): every slot has an expected
// value and a list of accepted values, the learner's value is compared after
// normalisation. Recall is taken over slots where something must stand,
// precision over slots where the learner put something.

export type SlotStatus = 'correct' | 'missed' | 'extra' | 'wrong' | 'empty';

export interface SlotKey {
  id: string;
  /** The value that stood here; '' when nothing did. */
  expected: string;
  accept: string[];
  /** The original value shown before the learner's change (typography); '' for gaps. */
  original?: string;
}

export interface SlotResult {
  id: string;
  status: SlotStatus;
  learner: string;
}

export interface SlotScore {
  slots: SlotResult[];
  recall: number;
  precision: number;
  score: number;
  /** Changes where nothing had to change (extra marks, changed correct characters). */
  extra: number;
}

export function scoreSlots(keys: readonly SlotKey[], answers: Readonly<Record<string, string>>, norm: (s: string) => string = (s) => s): SlotScore {
  const slots: SlotResult[] = [];
  let need = 0;
  let got = 0;
  let put = 0;
  let right = 0;
  let extra = 0;
  for (const k of keys) {
    const base = k.original ?? '';
    const learner = norm(answers[k.id] ?? base);
    const ok = k.accept.map(norm).includes(learner);
    const mustChange = !k.accept.map(norm).includes(norm(base));
    const changed = learner !== norm(base);
    if (mustChange) need++;
    if (changed) put++;
    let status: SlotStatus;
    if (ok) status = mustChange || changed ? 'correct' : 'empty';
    else if (!changed) status = 'missed';
    else if (mustChange) status = 'wrong';
    else status = 'extra';
    if (status === 'correct' && mustChange) got++;
    if (status === 'correct' && changed) right++;
    if (status === 'extra') extra++;
    slots.push({ id: k.id, status, learner });
  }
  const recall = need ? got / need : 1;
  const precision = put ? right / put : 1;
  return { slots, recall, precision, score: Math.round(100 * recall * precision), extra };
}
