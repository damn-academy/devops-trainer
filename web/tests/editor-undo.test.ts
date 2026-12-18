// The labs' terminal editor (`nano`/`edit`) undoes and redoes changes:
// Ctrl-Z steps back, Ctrl-Y (and Ctrl-Shift-Z, which a terminal sends as
// Ctrl-Z) steps forward; typing a run of characters on one line is one step,
// and a cut line comes back (personas C1, 17.12.2026: Ctrl-K lost a line for good).
import { describe, expect, it } from 'vitest';
import { Editor } from '../src/engine/cloudlab/gitops/editor';

const UNDO = '\x1a';
const REDO = '\x19';

describe('editor undo', () => {
  it('brings back a cut line and a typed word, and redoes them', () => {
    const ed = new Editor('a: 1\nb: 2\n', 'f.yaml');
    const saved: string[] = [];
    const feed = (d: string) => ed.feed(d, (t) => saved.push(t));
    feed('\x0b');
    expect(ed.text()).toBe('b: 2\n');
    feed('\x1b[F');
    feed('34');
    expect(ed.text()).toBe('b: 234\n');
    feed(UNDO);
    expect(ed.text()).toBe('b: 2\n');
    feed(UNDO);
    expect(ed.text()).toBe('a: 1\nb: 2\n');
    expect(ed.modified).toBe(false);
    feed(UNDO);
    expect(ed.text()).toBe('a: 1\nb: 2\n');
    expect(ed.render()).toContain('Nothing to undo');
    feed(REDO);
    expect(ed.text()).toBe('b: 2\n');
    feed(REDO);
    expect(ed.text()).toBe('b: 234\n');
    expect(ed.modified).toBe(true);
    // A new change after an undo drops what could be redone.
    feed(UNDO);
    feed('\x7f');
    feed(REDO);
    expect(ed.text()).toBe('b: \n');
    expect(ed.render()).toContain('^Z');
    feed('\x13');
    expect(saved.at(-1)).toBe('b: \n');
  });
});
