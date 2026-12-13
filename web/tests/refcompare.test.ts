// @vitest-environment jsdom
// engine/refcompare and engine/textmark: the mark model, normalisation,
// scoring of marks against the key (equivalent fixes, optional marks,
// over-correction, traps, typography strictness), slot scoring and the
// dispute log.

import { beforeEach, describe, expect, it } from 'vitest';
import { addDispute, exportDisputes, listDisputes, removeDispute } from '../src/engine/refcompare/disputes';
import { scoreSlots } from '../src/engine/refcompare/gaps';
import { normalize } from '../src/engine/refcompare/normalize';
import { scoreMarks } from '../src/engine/refcompare/score';
import { normalizeMarks } from '../src/engine/textkit/gaps';
import type { KeyItem } from '../src/engine/textkit/types';
import { applyMarks, overlaps, putMark, toggleCase, type Mark } from '../src/engine/textmark/model';

let n = 0;
const m = (start: number, end: number, text: string, kind: Mark['kind'] = 'replace'): Mark => ({ id: `m${++n}`, kind, start, end, text });
const at = (s: string, sub: string, from = 0) => {
  const i = s.indexOf(sub, from);
  if (i < 0) throw new Error(`${sub} not in ${s}`);
  return i;
};

describe('textmark model', () => {
  it('applies marks from the end and replaces overlapping ones', () => {
    const text = 'abc def ghi';
    expect(applyMarks(text, [m(0, 3, 'ABC'), m(8, 11, ''), m(7, 7, ',')])).toBe('ABC def, ');
    const a = m(4, 7, 'x');
    const b = m(5, 6, 'y');
    expect(putMark([a], b)).toEqual([b]);
    expect(overlaps(m(3, 3, ','), m(0, 3, 'x'))).toBe(false); // an insertion at the edge of a span
    expect(overlaps(m(2, 2, ','), m(0, 3, 'x'))).toBe(true);
    expect(toggleCase('гуров')).toBe('Гуров');
    expect(toggleCase('«Ялта')).toBe('«ялта');
  });
});

describe('normalisation', () => {
  it('treats ё and е, spaces, quote and dash styles as the same in loose mode only', () => {
    expect(normalize('всё — «да»')).toBe(normalize('все - "да"'));
    expect(normalize('слово ,другое')).toBe(normalize('слово, другое'));
    expect(normalize('всё — «да»', 'strict')).not.toBe(normalize('все - "да"', 'strict'));
    expect(normalizeMarks(', —')).toBe(',—');
    expect(normalizeMarks('...')).toBe('…');
  });
});

describe('scoring marks', () => {
  const shown = 'Повар ушёл в течении обеда, и кухарка ушла домой Мы ждали.';
  const errSpan: [number, number] = [at(shown, 'течении'), at(shown, 'течении') + 'течении'.length];
  const key: KeyItem[] = [
    { id: 'e1', kind: 'error', span: errSpan, rule: 'orth.derived-prep', shown: 'течении', accept: ['течение'], severity: 'critical' },
    { id: 'e2', kind: 'error', span: [at(shown, ' Мы'), at(shown, ' Мы')], rule: 'punct.end', shown: '', accept: ['.'], severity: 'normal' },
    { id: 'o1', kind: 'optional', span: [at(shown, ','), at(shown, ',') + 1], rule: 'punct.author', shown: ',', accept: [',', ''], severity: 'minor' },
    { id: 't1', kind: 'trap', span: [at(shown, 'кухарка'), at(shown, 'кухарка') + 7], rule: 'orth.nn', shown: 'кухарка', accept: ['кухарка'], severity: 'normal' },
  ];
  const e2at = key[1].span[0];

  it('accepts equivalent fixes: the whole word, one letter, a wider span, ё for е', () => {
    const variants: Mark[][] = [
      [m(errSpan[0], errSpan[1], 'течение')],
      [m(errSpan[1] - 1, errSpan[1], 'е')],
      [m(at(shown, 'в течении'), errSpan[1] + ' обеда'.length, 'в течение обеда')],
      [m(at(shown, 'ушёл'), errSpan[1], 'ушел в течение')],
    ];
    for (const marks of variants) {
      const r = scoreMarks(shown, key, [...marks, m(e2at, e2at, '.', 'insert')]);
      expect(r.items.map((i) => i.status)).toEqual(['found', 'found']);
      expect(r.recall).toBe(1);
      expect(r.precision).toBe(1);
      expect(r.score).toBe(100);
    }
  });

  it('accepts a mark inserted with or without the space, or by replacing the word before it', () => {
    for (const mk of [m(e2at, e2at, '. ', 'insert'), m(e2at, e2at, '.', 'insert'), m(at(shown, 'домой'), e2at, 'домой.')]) {
      expect(scoreMarks(shown, key, [mk]).items.find((i) => i.item.id === 'e2')!.status).toBe('found');
    }
  });

  it('accepts a comma typed into the next word, not only into the gap', () => {
    const s = 'Вход бесплатный однако места нужно занять.';
    const g = at(s, ' однако');
    const k: KeyItem[] = [{ id: 'c1', kind: 'error', span: [g, g], rule: 'punct.compound', shown: '', accept: [','], severity: 'normal' }];
    const w = at(s, 'однако');
    const r = scoreMarks(s, k, [m(w, w + 'однако'.length, ', однако')]);
    expect(r.items[0].status).toBe('found');
    expect(r.extra).toEqual([]);
    expect(r.score).toBe(100);
    // A spelling fix of the next word alone does not join the comma item.
    const r2 = scoreMarks(s, k, [m(w, w + 'однако'.length, 'аднако')]);
    expect(r2.items[0].status).toBe('missed');
    expect(r2.extra).toHaveLength(1);
  });

  it('gives half credit for a found error with a wrong correction and counts misses', () => {
    const r = scoreMarks(shown, key, [m(errSpan[0], errSpan[1], 'теченье')]);
    expect(r.items.find((i) => i.item.id === 'e1')!.status).toBe('wrong');
    expect(r.items.find((i) => i.item.id === 'e2')!.status).toBe('missed');
    // critical weighs 2, normal 1: (0.5 × 2) / 3
    expect(r.recall).toBeCloseTo(1 / 3);
    expect(r.precision).toBe(0.5);
    expect(r.byRule['orth.derived-prep']).toEqual({ total: 1, found: 0 });
  });

  it('lets an optional mark stay or go without penalty', () => {
    const o = key[2].span;
    const r = scoreMarks(shown, key, [m(o[0], o[1], '', 'delete')]);
    expect(r.extra).toEqual([]);
    expect(r.neutral).toHaveLength(1);
    expect(r.precision).toBe(1);
  });

  it('penalises changes of correct text and names the trap', () => {
    const tr = key[3].span;
    const r = scoreMarks(shown, key, [m(tr[0], tr[1], 'кухарька'), m(at(shown, 'ждали'), at(shown, 'ждали') + 5, 'ждём')]);
    expect(r.extra).toHaveLength(2);
    expect(r.extra[0].trap?.id).toBe('t1');
    expect(r.extra[1].trap).toBeUndefined();
    expect(r.precision).toBe(0);
    expect(r.score).toBe(0);
  });

  it('does not penalise a mark that changes nothing the key cares about', () => {
    const w = at(shown, 'ушёл');
    const r = scoreMarks(shown, key, [m(w, w + 4, 'ушел')]);
    expect(r.extra).toEqual([]);
    expect(r.neutral).toHaveLength(1);
  });

  it('compares typography items strictly', () => {
    const t = 'Он сказал "да".';
    const q = at(t, '"');
    const k: KeyItem[] = [{ id: 'e1', kind: 'error', span: [q, q + 1], rule: 'typo.quotes', shown: '"', accept: ['«'], severity: 'minor' }];
    expect(scoreMarks(t, k, [m(q, q + 1, '«')]).items[0].status).toBe('found');
    expect(scoreMarks(t, k, [m(q, q + 1, '“')]).items[0].status).toBe('wrong');
  });

  it('judges a mark that covers two errors by its whole result', () => {
    const t = 'в течении дня ,мы шли';
    const a = at(t, 'течении');
    const c = at(t, ' ,');
    const k: KeyItem[] = [
      { id: 'e1', kind: 'error', span: [a, a + 7], rule: 'orth.derived-prep', shown: 'течении', accept: ['течение'], severity: 'critical' },
      { id: 'e2', kind: 'error', span: [c, c + 2], rule: 'punct.extra.subject-predicate', shown: ' ,', accept: [' '], severity: 'normal' },
    ];
    const r = scoreMarks(t, k, [m(0, t.length, 'в течение дня мы шли')]);
    expect(r.items.map((i) => i.status)).toEqual(['found', 'found']);
  });
});

describe('scoring slots', () => {
  it('scores gaps: correct, missed, wrong, extra, optional and empty', () => {
    const keys = [
      { id: 'g1', expected: ',', accept: [','], original: '' },
      { id: 'g2', expected: ',—', accept: [',—'], original: '' },
      { id: 'g3', expected: '', accept: [''], original: '' },
      { id: 'g4', expected: ',', accept: [',', ''], original: '' },
      { id: 'g5', expected: ':', accept: [':'], original: '' },
      { id: 'g6', expected: '', accept: [''], original: '' },
    ];
    const r = scoreSlots(keys, { g1: ',', g2: ', —', g3: ',', g4: '', g5: ';' }, normalizeMarks);
    expect(Object.fromEntries(r.slots.map((s) => [s.id, s.status]))).toEqual({ g1: 'correct', g2: 'correct', g3: 'extra', g4: 'empty', g5: 'wrong', g6: 'empty' });
    expect(r.recall).toBeCloseTo(2 / 3);
    expect(r.precision).toBeCloseTo(2 / 4);
    expect(r.extra).toBe(1);
    expect(scoreSlots(keys, {}, normalizeMarks).slots.filter((s) => s.status === 'missed').map((s) => s.id)).toEqual(['g1', 'g2', 'g5']);
  });
  it('scores typography slots against their original character', () => {
    const r = scoreSlots([{ id: 's1', expected: '«', accept: ['«'], original: '"' }, { id: 's2', expected: ' ', accept: [' '], original: ' ' }], { s2: ' ' });
    expect(r.slots.map((s) => s.status)).toEqual(['missed', 'extra']);
    expect(r.score).toBe(0);
  });
});

describe('dispute log', () => {
  beforeEach(() => localStorage.clear());
  it('keeps entries in the browser and exports them', () => {
    const d = addDispute({ exercise: 'proof.page:x', textId: 'x', seed: 1, itemId: 'e1', rule: 'orth.nn', shown: 'длиным', learner: 'длинным', expected: 'длинным', comment: 'Я считаю, что верно…' });
    expect(listDisputes()).toHaveLength(1);
    expect(JSON.parse(exportDisputes())).toEqual({ format: 'refcompare-disputes/1', disputes: [d] });
    removeDispute(d.id);
    expect(listDisputes()).toEqual([]);
  });
});
