// The lesson terminal grows with the window and keeps the height the learner
// chose (engine/terminal/resize.ts).
import { describe, expect, it } from 'vitest';
import { clampTermHeight, defaultTermHeight, keyTermHeight, maxTermHeight, savedTermHeight, saveTermHeight, TERM_DEFAULT_MAX, TERM_HEIGHT_KEY, TERM_MIN } from '../src/engine/terminal/resize';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};

describe('terminal height', () => {
  it('takes about half of a tall window and never less than the old fourteen rows', () => {
    expect(defaultTermHeight(1429)).toBe(786);
    expect(defaultTermHeight(800)).toBe(440);
    expect(defaultTermHeight(400)).toBe(TERM_MIN);
    expect(defaultTermHeight(2400)).toBe(TERM_DEFAULT_MAX);
  });

  it('keeps a dragged height between the minimum and nine tenths of the window', () => {
    expect(clampTermHeight(100, 1429)).toBe(TERM_MIN);
    expect(clampTermHeight(5000, 1429)).toBe(maxTermHeight(1429));
    expect(maxTermHeight(1429)).toBe(1286);
    expect(clampTermHeight(612.4, 1429)).toBe(612);
    expect(clampTermHeight(Number.NaN, 1429)).toBe(786);
  });

  it('changes the height from the keyboard and ignores other keys', () => {
    expect(keyTermHeight(500, 'ArrowDown', 1000)).toBe(540);
    expect(keyTermHeight(500, 'ArrowUp', 1000)).toBe(460);
    expect(keyTermHeight(500, 'PageDown', 1000)).toBe(660);
    expect(keyTermHeight(280, 'PageUp', 1000)).toBe(TERM_MIN);
    expect(keyTermHeight(500, 'Home', 1000)).toBe(TERM_MIN);
    expect(keyTermHeight(500, 'End', 1000)).toBe(900);
    expect(keyTermHeight(500, 'Enter', 1000)).toBeNull();
  });

  it('remembers the chosen height and forgets it on reset', () => {
    const s = memory();
    expect(savedTermHeight(s)).toBeNull();
    saveTermHeight(s, 640.6);
    expect(s.m.get(TERM_HEIGHT_KEY)).toBe('641');
    expect(savedTermHeight(s)).toBe(641);
    saveTermHeight(s, null);
    expect(savedTermHeight(s)).toBeNull();
  });

  it('works without storage', () => {
    expect(savedTermHeight(undefined)).toBeNull();
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => {} };
    expect(savedTermHeight(broken)).toBeNull();
    expect(() => saveTermHeight(broken, 500)).not.toThrow();
  });
});
