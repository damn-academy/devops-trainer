// Reading structured answers: sets, tuples, vectors, matrices, intervals,
// lists of vectors and systems. The text is split at the top level only, so
// brackets inside an element stay with it. When the text contains a
// semicolon, the semicolon separates the elements and a comma is a decimal
// comma (1,5; 2,5), as in a Russian textbook; otherwise the comma separates.

const OPEN = '([{';
const CLOSE = ')]}';

/** Split at separators that are outside every bracket. */
export function splitTop(s: string, seps: string[]): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (OPEN.includes(c)) depth++;
    else if (CLOSE.includes(c)) depth--;
    const sep = depth === 0 ? seps.find((x) => s.startsWith(x, i)) : undefined;
    if (sep) {
      out.push(cur);
      cur = '';
      i += sep.length - 1;
      continue;
    }
    cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

/** Does the outer pair of brackets enclose the whole text? */
function enclosed(s: string): boolean {
  if (s.length < 2 || !OPEN.includes(s[0]) || !CLOSE.includes(s[s.length - 1])) return false;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (OPEN.includes(s[i])) depth++;
    else if (CLOSE.includes(s[i])) depth--;
    if (depth === 0 && i < s.length - 1) return false;
  }
  return true;
}

/** Remove one pair of outer brackets of any kind (also \left( \right) already converted). */
export function stripOuter(s: string): { inner: string; open: string; close: string } {
  const t = s.trim();
  if (enclosed(t)) return { inner: t.slice(1, -1).trim(), open: t[0], close: t[t.length - 1] };
  return { inner: t, open: '', close: '' };
}

/** The elements of a flat list. */
export function listElements(s: string): string[] {
  const { inner } = stripOuter(s);
  if (!inner) return [];
  const sep = splitTop(inner, [';']).length > 1 ? [';'] : [','];
  return splitTop(inner, sep).filter((x) => x.length);
}

/** Rows of a matrix: [[1,2],[3,4]], [1 2; 3 4], or rows on separate lines. */
export function matrixRows(s: string): string[][] {
  const t = s.trim();
  const { inner } = stripOuter(t);
  const parts = splitTop(inner, [',', ';']);
  if (parts.length && parts.every((p) => enclosed(p))) return parts.map((p) => listElements(p));
  // MATLAB style: rows by ; or newlines, columns by commas or spaces.
  const rows = inner.split(/;|\n/).map((r) => r.trim()).filter(Boolean);
  return rows.map((r) => (r.includes(',') ? r.split(',') : r.split(/\s+/)).map((x) => x.trim()).filter(Boolean));
}

/** A list of vectors: (1, 2), (3, 4) or {(1,2),(3,4)} or [[1,2],[3,4]]. */
export function vectorList(s: string): string[][] {
  let t = s.trim();
  const outer = stripOuter(t);
  // A single vector or a list wrapped in braces/brackets.
  if (outer.open && splitTop(outer.inner, [',', ';']).every((p) => enclosed(p))) t = outer.inner;
  const parts = splitTop(t, [',', ';']).filter(Boolean);
  if (parts.every((p) => enclosed(p))) return parts.map((p) => listElements(p));
  return [listElements(s)];
}

export interface IntervalPart {
  lo: string;
  hi: string;
  loClosed: boolean;
  hiClosed: boolean;
}

/** A union of intervals; a single point is written {a}. Returns null when the notation is wrong. */
export function intervals(s: string): IntervalPart[] | null {
  const t = s.trim().replace(/\\cup/g, '∪');
  if (/^(∅|\{\s*\}|empty)$/i.test(t)) return [];
  if (/^(R|ℝ|\(-?inf(inity)?\s*[,;]\s*\+?inf(inity)?\))$/i.test(t)) return [{ lo: '-inf', hi: 'inf', loClosed: false, hiClosed: false }];
  const parts = splitTop(t, ['∪', ' U ', ' u ', ' or ', ' или ']);
  const out: IntervalPart[] = [];
  for (const p of parts) {
    const x = p.trim();
    if (/^\{.*\}$/.test(x)) {
      for (const v of listElements(x)) out.push({ lo: v, hi: v, loClosed: true, hiClosed: true });
      continue;
    }
    const m = /^([([])(.*)([)\]])$/.exec(x);
    if (!m) return null;
    const inner = m[2];
    const pair = splitTop(inner, [';']).length === 2 ? splitTop(inner, [';']) : splitTop(inner, [',']);
    if (pair.length !== 2) return null;
    out.push({ lo: pair[0], hi: pair[1], loClosed: m[1] === '[', hiClosed: m[3] === ']' });
  }
  return out;
}

/** Equations of a system: one per line or separated by semicolons (or commas when each part has a relation). */
export function equations(s: string): string[] {
  const bySemi = s.split(/;|\n|\\\\/).map((x) => x.trim()).filter(Boolean);
  if (bySemi.length > 1) return bySemi;
  const byComma = splitTop(s, [',']);
  if (byComma.length > 1 && byComma.every((x) => x.includes('='))) return byComma;
  return bySemi;
}
