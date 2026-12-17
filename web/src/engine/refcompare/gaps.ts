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
  /** Paired slots (the two commas around an apposition) share a group id. */
  pair?: string;
  /** For a paired slot: its value in every variant of the group, by index. */
  variants?: string[];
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
  /** Slots the learner changed: precision means nothing when this is 0. */
  put: number;
}

export function scoreSlots(keys: readonly SlotKey[], answers: Readonly<Record<string, string>>, norm: (s: string) => string = (s) => s): SlotScore {
  const rows = keys.map((k) => {
    const base = k.original ?? '';
    const learner = norm(answers[k.id] ?? base);
    const accepted = k.accept.map(norm);
    return { k, learner, ok: accepted.includes(learner), mustChange: !accepted.includes(norm(base)), changed: learner !== norm(base) };
  });
  // Paired marks: each value may be accepted on its own, but the pair must be
  // one variant (two commas or two dashes, not a comma and a dash).
  const groups = new Map<string, typeof rows>();
  for (const r of rows) if (r.k.pair && r.k.variants) groups.set(r.k.pair, [...(groups.get(r.k.pair) ?? []), r]);
  for (const members of groups.values()) {
    if (!members.every((m) => m.ok)) continue;
    const n = Math.max(...members.map((m) => m.k.variants!.length));
    // Every member must give the same variant: an opening quote without its closing one is not a pair,
    // even when the closing place could be left empty in another variant.
    const consistent = Array.from({ length: n }, (_, i) => i).some((i) => members.every((m) => norm(m.k.variants![i] ?? '') === m.learner));
    if (!consistent) for (const m of members) if (m.changed) m.ok = false;
  }
  const slots: SlotResult[] = [];
  let need = 0;
  let got = 0;
  let put = 0;
  let right = 0;
  let extra = 0;
  for (const { k, learner, ok, mustChange, changed } of rows) {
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
  return { slots, recall, precision, score: Math.round(100 * recall * precision), extra, put };
}
