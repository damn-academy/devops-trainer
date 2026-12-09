// Russian tokenizer with stable offsets: words (letters, digits, inner
// hyphens and apostrophes: «по-своему», «флёр-д’оранжем»), punctuation marks
// one per token (an ellipsis «…» or «...» is one token), and whitespace runs,
// including non-breaking spaces. The concatenation of the tokens is the text.

export type TokenKind = 'word' | 'punct' | 'space';

export interface Token {
  kind: TokenKind;
  start: number;
  end: number;
  text: string;
}

const LETTER = /[\p{L}\p{N}]/u;
const INNER = /[-’'‑]/u; // hyphen, apostrophe, non-breaking hyphen
const SPACE = /[\s   ]/u;

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const push = (kind: TokenKind, start: number, end: number) => out.push({ kind, start, end, text: text.slice(start, end) });
  while (i < text.length) {
    const c = text[i];
    if (SPACE.test(c)) {
      let j = i + 1;
      while (j < text.length && SPACE.test(text[j])) j++;
      push('space', i, j);
      i = j;
    } else if (LETTER.test(c)) {
      let j = i + 1;
      while (j < text.length) {
        if (LETTER.test(text[j])) j++;
        else if (INNER.test(text[j]) && j + 1 < text.length && LETTER.test(text[j + 1])) j += 2;
        else break;
      }
      push('word', i, j);
      i = j;
    } else if (c === '.' && text.startsWith('...', i)) {
      push('punct', i, i + 3);
      i += 3;
    } else {
      push('punct', i, i + 1);
      i++;
    }
  }
  return out;
}

export const isWord = (t: Token) => t.kind === 'word';

/** Sentence-final marks. */
export const END_MARKS = new Set(['.', '!', '?', '…', '...']);

/** True when the offset starts a sentence: only spaces, dashes, quotes or brackets after a sentence end or a paragraph start. */
export function startsSentence(text: string, at: number): boolean {
  for (let i = at - 1; i >= 0; i--) {
    const c = text[i];
    if (c === '\n') return true;
    if (/[\s «„"(—–-]/u.test(c)) continue;
    return /[.!?…]/u.test(c);
  }
  return true;
}
