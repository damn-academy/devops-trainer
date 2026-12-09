// The mark model of textmark: a learner's corrections as range annotations
// over a fixed text, independent of how the text is drawn. A mark replaces
// the text in [start, end) with `text`: a deletion has empty `text`, an
// insertion has start === end. Proofreading, the journalism copy desk and
// any later track-changes view store the same objects.

export type MarkKind = 'replace' | 'delete' | 'insert' | 'case';

export interface Mark {
  id: string;
  kind: MarkKind;
  start: number;
  end: number;
  /** The text that stands in [start, end) after the correction. */
  text: string;
  /** A free note on the margin (a comment, a query to the author). */
  note?: string;
}

/** Marks may not overlap; an insertion may sit at the edge of a span. */
export function overlaps(a: Pick<Mark, 'start' | 'end'>, b: Pick<Mark, 'start' | 'end'>): boolean {
  if (a.start === a.end && b.start === b.end) return a.start === b.start;
  if (a.start === a.end) return b.start < a.start && a.start < b.end;
  if (b.start === b.end) return a.start < b.start && b.start < a.end;
  return a.start < b.end && b.start < a.end;
}

/** The text with the marks applied. Marks are applied from the end, so offsets stay valid. */
export function applyMarks(text: string, marks: readonly Pick<Mark, 'start' | 'end' | 'text'>[], from = 0, to = text.length): string {
  let out = text.slice(from, to);
  const inside = marks.filter((m) => m.start >= from && m.end <= to).sort((a, b) => b.start - a.start || b.end - a.end);
  for (const m of inside) out = out.slice(0, m.start - from) + m.text + out.slice(m.end - from);
  return out;
}

/** Change the case of the first letter: the proofreader's "capital" and "lower case" marks. */
export function toggleCase(s: string): string {
  const i = s.search(/\p{L}/u);
  if (i < 0) return s;
  const c = s[i];
  const flipped = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
  return s.slice(0, i) + flipped + s.slice(i + 1);
}

/** Add a mark, replacing the marks it overlaps (a new correction of the same place wins). */
export function putMark(marks: readonly Mark[], m: Mark): Mark[] {
  return [...marks.filter((x) => !overlaps(x, m)), m].sort((a, b) => a.start - b.start || a.end - b.end);
}
