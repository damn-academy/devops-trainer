// Normalisation before comparison. Two corrections that differ only in
// things the key does not care about are the same correction: ё and е,
// a non-breaking and an ordinary space, quote and dash styles, spaces around
// marks. Typography items are compared strictly, because there the style is
// the point.

export type Level = 'loose' | 'strict';

export function normalize(s: string, level: Level = 'loose'): string {
  let x = s.normalize('NFC');
  if (level === 'strict') return x.replace(/[ \t\n]+/g, ' ').trim();
  x = x
    .replace(/ё/g, 'е')
    .replace(/Ё/g, 'Е')
    .replace(/[   ]/gu, ' ')
    .replace(/[«»„“”"]/g, '"')
    .replace(/’/g, "'")
    .replace(/–/g, '—')
    .replace(/(^|\s)-(?=\s|$)/g, '$1—')
    .replace(/\.\.\./g, '…')
    .replace(/\s*—\s*/g, ' — ')
    .replace(/\s+([,.;:!?…)])/g, '$1')
    .replace(/([,;:])(?=\S)/g, '$1 ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+/g, ' ');
  return x.trim();
}
