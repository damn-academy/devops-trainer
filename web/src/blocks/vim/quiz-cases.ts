// Key sequences behind the quiz items that ask what a few keys leave in the
// buffer. The right option of each item is the `target.text` here, and
// scripts/vim-course-traces.mjs replays the same keys in the real Vim and
// Neovim, so an answer key never disagrees with the editors.

export interface KeyCase {
  id: string;
  start: { text: string; cursor: { line: number; ch: number } };
  keys: string;
  target: { text: string; cursor?: { line: number; ch: number } };
}

export const KEY_CASES: KeyCase[] = [
  { id: 'q.dw-de', start: { text: 'deploy staging now', cursor: { line: 0, ch: 0 } }, keys: 'de', target: { text: ' staging now' } },
  { id: 'q.f-semicolon', start: { text: 'key=a,b,c', cursor: { line: 0, ch: 0 } }, keys: 'f,;x', target: { text: 'key=a,bc' } },
  { id: 'q.dw-dot', start: { text: 'alpha beta gamma delta', cursor: { line: 0, ch: 0 } }, keys: 'dw.', target: { text: 'gamma delta' } },
  { id: 'q.counts', start: { text: 'one two three four five', cursor: { line: 0, ch: 0 } }, keys: '2d2w', target: { text: 'five' } },
  { id: 'q.visual-dot', start: { text: 'a\nb\nc\nd\ne\nf', cursor: { line: 0, ch: 0 } }, keys: 'Vjdj.', target: { text: 'c\nf' } },
  { id: 'q.undo-branch', start: { text: 'abc', cursor: { line: 0, ch: 0 } }, keys: 'xu$xg-', target: { text: 'bc' } },
];

export const keyCase = (id: string): KeyCase => {
  const c = KEY_CASES.find((x) => x.id === id);
  if (!c) throw new Error(`no key case ${id}`);
  return c;
};
