// Scoring a learner's corrections against the answer key.
//
// Key items and learner marks that touch each other form a component; the
// component is judged by its result, not by the shape of the marks: the
// learner's text in the component window is compared with every text the key
// accepts there. So replacing the whole word «течении» and replacing only the
// last letter are the same fix, and ё against е, a non-breaking space against
// an ordinary one or another quote style do not matter (typography items
// excepted). A component with planted errors is found (all fixed as the key
// accepts), wrong (touched, but the result differs: half credit) or missed. A
// component without errors whose text the learner changed is an
// over-correction; on a trap it names the trap.

import { applyMarks, type Mark } from '../textmark/model';
import type { KeyItem, Severity } from '../textkit/types';
import { normalize, type Level } from './normalize';

export const WEIGHT: Record<Severity, number> = { critical: 2, normal: 1, minor: 0.5 };

export type ItemStatus = 'found' | 'wrong' | 'missed';

export interface ItemResult {
  item: KeyItem;
  status: ItemStatus;
  /** The learner's text in the component window, when the learner touched it. */
  learner?: string;
  window?: [number, number];
}

export interface ExtraResult {
  marks: Mark[];
  /** The trap the learner changed, if any. */
  trap?: KeyItem;
  original: string;
  learner: string;
  window: [number, number];
}

export interface MarkScore {
  items: ItemResult[];
  /** Changes of correct text (over-corrections). */
  extra: ExtraResult[];
  /** Marks that change nothing the key cares about (ё for е, a deleted optional comma). */
  neutral: Mark[];
  /** Weighted recall over planted errors: found 1, wrong 0.5. */
  recall: number;
  /** Share of the learner's corrections that were right: found 1, wrong 0.5, over-correction 0. */
  precision: number;
  /** 0–100: recall times precision. */
  score: number;
  /** Misses and wrong fixes by rule code. */
  byRule: Record<string, { total: number; found: number }>;
}

const touches = (a: [number, number], m: Mark) => m.start <= a[1] && a[0] <= m.end;

/** Typography items and the letter ё are compared strictly: there the character itself is the point. */
function levelOf(items: KeyItem[]): Level {
  return items.some((i) => i.rule.startsWith('typo.') || i.rule === 'orth.yo') ? 'strict' : 'loose';
}

/** Every text the key accepts in the window: one choice per item, at most `cap` combinations. */
function acceptedTexts(shown: string, items: KeyItem[], win: [number, number], cap = 256): string[] {
  let outs = [shown.slice(win[0], win[1])];
  // Apply from the end so that earlier offsets stay valid.
  for (const it of [...items].sort((a, b) => b.span[0] - a.span[0])) {
    const s = it.span[0] - win[0];
    const e = it.span[1] - win[0];
    outs = outs.flatMap((o) => it.accept.map((a) => o.slice(0, s) + a + o.slice(e))).slice(0, cap);
  }
  return outs;
}

export function scoreMarks(shown: string, key: readonly KeyItem[], marks: readonly Mark[]): MarkScore {
  // Union-find over items (0..n-1) and marks (n..n+m-1).
  const n = key.length;
  const parent = Array.from({ length: n + marks.length }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const join = (a: number, b: number) => { parent[find(a)] = find(b); };
  // A mark inserted into the gap may also be typed into the next word («однако»
  // → «, однако»), which is easier on a phone than hitting the space: such a
  // mark joins the gap item across the blank between them.
  const blank = (a: number, b: number) => a <= b && /^\s*$/.test(shown.slice(a, b));
  const punctInto = (it: KeyItem, m: Mark) => it.span[0] === it.span[1] && (
    (m.start > it.span[1] && blank(it.span[1], m.start) && /^[,;:—–-]/.test(m.text.trimStart())) ||
    (m.end < it.span[0] && blank(m.end, it.span[0]) && /[,;:—–-]$/.test(m.text.trimEnd())));
  key.forEach((it, i) => marks.forEach((m, j) => { if (touches(it.span, m) || punctInto(it, m)) join(i, n + j); }));
  const comps = new Map<number, { items: KeyItem[]; marks: Mark[] }>();
  for (let i = 0; i < n + marks.length; i++) {
    const r = find(i);
    const c = comps.get(r) ?? { items: [], marks: [] };
    if (i < n) c.items.push(key[i]);
    else c.marks.push(marks[i - n]);
    comps.set(r, c);
  }

  const items: ItemResult[] = [];
  const extra: ExtraResult[] = [];
  const neutral: Mark[] = [];
  let good = 0;
  let half = 0;
  let bad = 0;
  for (const { items: its, marks: ms } of comps.values()) {
    const errors = its.filter((i) => i.kind === 'error');
    if (!ms.length) {
      for (const e of errors) items.push({ item: e, status: 'missed' });
      continue;
    }
    const spans = [...its.map((i) => i.span), ...ms.map((m) => [m.start, m.end] as [number, number])];
    const win: [number, number] = [Math.min(...spans.map((s) => s[0])), Math.max(...spans.map((s) => s[1]))];
    const level = levelOf(its);
    const learnerRaw = applyMarks(shown, ms, win[0], win[1]);
    const learner = normalize(learnerRaw, level);
    const original = shown.slice(win[0], win[1]);
    const accepted = new Set(acceptedTexts(shown, its, win).map((x) => normalize(x, level)));
    if (accepted.has(learner)) {
      if (errors.length) {
        good++;
        for (const e of errors) items.push({ item: e, status: 'found', learner: learnerRaw, window: win });
      } else neutral.push(...ms);
      continue;
    }
    if (learner === normalize(original, level)) {
      // The marks change nothing that matters: as if the learner had not touched the place.
      neutral.push(...ms);
      for (const e of errors) items.push({ item: e, status: 'missed' });
      continue;
    }
    if (errors.length) {
      half++;
      for (const e of errors) items.push({ item: e, status: 'wrong', learner: learnerRaw, window: win });
    } else {
      bad++;
      extra.push({ marks: ms, trap: its.find((i) => i.kind === 'trap'), original, learner: learnerRaw, window: win });
    }
  }

  const errorItems = key.filter((i) => i.kind === 'error');
  const total = errorItems.reduce((s, i) => s + WEIGHT[i.severity], 0);
  const got = items.reduce((s, r) => s + (r.status === 'found' ? 1 : r.status === 'wrong' ? 0.5 : 0) * WEIGHT[r.item.severity], 0);
  const recall = total ? got / total : 1;
  const judged = good + half + bad;
  const precision = judged ? (good + 0.5 * half) / judged : 1;
  const byRule: MarkScore['byRule'] = {};
  for (const r of items) {
    const b = (byRule[r.item.rule] ??= { total: 0, found: 0 });
    b.total++;
    if (r.status === 'found') b.found++;
  }
  items.sort((a, b) => a.item.span[0] - b.item.span[0]);
  extra.sort((a, b) => a.window[0] - b.window[0]);
  return { items, extra, neutral, recall, precision, score: Math.round(100 * recall * precision), byRule };
}
