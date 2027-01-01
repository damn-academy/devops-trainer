// The pure logic of the living models of csmath module 3: the set-expression
// parser and evaluator of the Venn model, relation properties and classes,
// function kinds, the hotel rules and the diagonal construction, plus the
// frames each scene produces for its default and broken settings.

import { describe, expect, it } from 'vitest';
import {
  antiDiagonal, bitList, bitsToPairs, checkHotel, classesOf, diagGuest, diagRoom, firstDifference, fnKind, hasseEdges, hasseLevels,
  inSet, pairsToBits, parseSetExpr, reachClosure, regionsOf, relProps, reverseArrows, setSteps, showSetExpr, type Pair,
} from '../src/blocks/csmath/m03/logic';
import { membersOf, VENN_START, vennRun } from '../src/blocks/csmath/m03/venn';
import { DEPS, N, presetPairs, relationRun } from '../src/blocks/csmath/m03/relation';
import { arrowsOuts, arrowsRun } from '../src/blocks/csmath/m03/arrows';
import { hotelRun } from '../src/blocks/csmath/m03/hotel';
import { diagonalRows, diagonalRun } from '../src/blocks/csmath/m03/diagonal';

const parse = (s: string, sets: 2 | 3 = 3) => {
  const r = parseSetExpr(s, sets);
  if (!r.ok) throw new Error(`${s}: ${r.why}`);
  return r.e;
};

describe('set expressions', () => {
  it('parses the keyboard forms of the signs and evaluates by regions', () => {
    const e = parse('(A | B) - C');
    expect(showSetExpr(e)).toBe(showSetExpr(parse('(A ∪ B) \\ C')));
    // Region masks: bit 0 = A, bit 1 = B, bit 2 = C.
    expect(regionsOf(e, 3).sort()).toEqual([1, 2, 3]);
    expect(inSet(parse("A'", 2), 0)).toBe(true);
    expect(inSet(parse("A'", 2), 1)).toBe(false);
  });
  it('rejects mixed operations without brackets, stray letters and unbalanced brackets', () => {
    expect(parseSetExpr('A ∪ B ∩ C', 3)).toMatchObject({ ok: false, why: 'mixed' });
    expect(parseSetExpr('A ∪ C', 2)).toMatchObject({ ok: false });
    expect(parseSetExpr('(A ∪ B', 3)).toMatchObject({ ok: false });
  });
  it('De Morgan holds on every region, and the wrong law does not', () => {
    for (const sets of [2, 3] as const) {
      expect(regionsOf(parse("(A ∪ B)'", sets), sets).sort()).toEqual(regionsOf(parse("A' ∩ B'", sets), sets).sort());
      expect(regionsOf(parse("(A ∩ B)'", sets), sets).sort()).toEqual(regionsOf(parse("A' ∪ B'", sets), sets).sort());
      expect(regionsOf(parse("(A ∩ B)'", sets), sets).sort()).not.toEqual(regionsOf(parse("A' ∩ B'", sets), sets).sort());
    }
  });
  it('steps through sub-expressions innermost first and ends with the whole', () => {
    const steps = setSteps(parse('(A ∪ B) \\ C'));
    expect(steps.length).toBe(2);
    expect(showSetExpr(steps[1])).toBe(showSetExpr(parse('(A ∪ B) \\ C')));
  });
  it('the Venn model counts the right users and stops on a parse error', () => {
    // Masks of VENN_START: users in A ∪ B minus C, numbered from 1.
    const want = VENN_START.flatMap((m, i) => ((m & 3) && !(m & 4) ? [i + 1] : []));
    expect(membersOf(parse('(A ∪ B) \\ C'), VENN_START, 3)).toEqual(want);
    const ok = vennRun({ sets: '3', expr: '(A ∪ B) \\ C' });
    expect(ok[0].id).toBe('start');
    expect(ok.at(-1)!.id).toBe('count');
    const bad = vennRun({ sets: '3', expr: 'A ∪ B ∩ C' });
    // A wrong expression keeps the drawing: one frame whose caption names the place, no stop plate.
    expect(bad.map((f) => f.id)).toEqual(['error']);
    expect(bad[0].stop).toBeUndefined();
    expect(bad[0].caption.ru).toContain('начиная с «∩C»');
    // The prefix «не» of the logic lessons reads as the complement.
    expect(vennRun({ sets: '2', expr: '!A & ~B' }).at(-1)!.id).toBe('count');
    expect(membersOf(parse('!A & !B'), VENN_START, 2)).toEqual(membersOf(parse("A' ∩ B'"), VENN_START, 2));
  });
});

describe('relations', () => {
  it('finds the witness of each broken property', () => {
    const r = relProps(3, [[0, 0], [1, 1], [2, 2], [0, 1], [1, 0], [1, 2]]);
    expect(r).toMatchObject({ reflexive: true, symmetric: false, antisymmetric: false, transitive: false });
    expect(r.why.symmetric).toEqual([1, 2]);
    expect(r.why.transitive).toEqual([0, 1, 2]);
  });
  it('same remainder on division by 3 is an equivalence with three classes', () => {
    const pairs = presetPairs('rem3', new Set());
    const p = relProps(N, pairs);
    expect(p.reflexive && p.symmetric && p.transitive).toBe(true);
    expect(classesOf(N, pairs).length).toBe(3);
    expect(relationRun({ kind: 'rem3' }, new Set()).at(-1)!.id).toBe('classes');
  });
  it('package dependencies form a partial order, and the cycle breaks antisymmetry and glues all packages into one class', () => {
    const order = reachClosure(N, DEPS);
    const p = relProps(N, order);
    expect(p).toMatchObject({ reflexive: true, antisymmetric: true, transitive: true, symmetric: false });
    expect(hasseEdges(N, order).sort()).toEqual([...DEPS].sort());
    expect(hasseLevels(N, order)).toEqual([0, 1, 1, 1, 2, 3]);
    const broken = relProps(N, presetPairs('packages', new Set(['cycle'])));
    expect(broken).toMatchObject({ reflexive: true, antisymmetric: false, transitive: true });
    expect(relationRun({ kind: 'packages' }, new Set()).at(-1)!.id).toBe('hasse');
    expect(relationRun({ kind: 'packages' }, new Set(['cycle'])).at(-1)!.id).toBe('classes');
    expect(relationRun({ kind: 'custom', rel: pairsToBits(N, [[0, 1], [1, 0]]) }, new Set()).at(-1)!.id).toBe('neither');
  });
  it('bits and pairs convert both ways', () => {
    const pairs: Pair[] = [[0, 1], [2, 2], [5, 0]];
    expect(bitsToPairs(N, pairsToBits(N, pairs))).toEqual(pairs);
  });
});

describe('functions', () => {
  it('tells functions, injections, surjections and bijections apart', () => {
    expect(fnKind(4, [[1], [3], [0], [2]])).toMatchObject({ isFunction: true, bijective: true });
    expect(fnKind(3, [[1], [2], [0], [2]])).toMatchObject({ injective: false, surjective: true, clash: [1, 3, 2] });
    expect(fnKind(5, [[1], [3], [0], [2]])).toMatchObject({ injective: true, surjective: false, missed: 4 });
    expect(fnKind(4, [[1], [], [0], [2]])).toMatchObject({ isFunction: false, noArrow: 1 });
    expect(fnKind(4, [[1], [0, 2], [3], [2]])).toMatchObject({ isFunction: false, twoArrows: 1 });
  });
  it('reversed arrows form a function exactly for a bijection', () => {
    for (const [m, f] of [[4, [1, 3, 0, 2]], [4, [1, 1, 0, 2]], [5, [1, 3, 0, 2]]] as [number, number[]][]) {
      const back = reverseArrows(m, f);
      expect(back.every((o) => o.length === 1), JSON.stringify(f)).toBe(fnKind(m, f.map((y) => [y])).bijective);
    }
  });
  it('the arrows scene stops on a broken picture and turns round a bijection', () => {
    expect(arrowsOuts({ size: '4', f: '1,3,0,2' }, new Set()).outs).toEqual([[1], [3], [0], [2]]);
    expect(arrowsRun({ size: '4', f: '1,3,0,2' }, new Set(['lost'])).some((x) => x.id === 'not-function' && x.stop)).toBe(true);
    expect(arrowsRun({ size: '4', f: '1,3,0,2', rev: true }, new Set()).at(-1)!.id).toBe('reversed');
  });
});

describe('Hilbert’s hotel', () => {
  it('the diagonal walk is a bijection between pairs and rooms', () => {
    const seen = new Set<number>();
    for (let b = 0; b < 30; b++) for (let s = 1; s <= 30; s++) {
      const r = diagRoom(b, s);
      expect(seen.has(r)).toBe(false);
      seen.add(r);
      expect(diagGuest(r)).toEqual({ bus: b, seat: s });
    }
    // Every room up to the end of the 30th diagonal is taken.
    for (let r = 1; r <= (30 * 31) / 2; r++) expect(seen.has(r), String(r)).toBe(true);
    expect(diagRoom(2, 3)).toBe(13);
    expect(diagGuest(20)).toEqual({ bus: 4, seat: 2 });
  });
  it('n → n + 1 fits one guest but not a bus; n → 2n fits a bus but not a column; the diagonals fit a column', () => {
    expect(checkHotel('one', 'shift')).not.toHaveProperty('homeless');
    expect(checkHotel('bus', 'shift').homeless).toBeDefined();
    const bus = checkHotel('bus', 'double');
    expect(bus.homeless).toBeUndefined();
    expect(bus.shared).toBeUndefined();
    expect(checkHotel('buses', 'double').homeless).toBeDefined();
    const col = checkHotel('buses', 'diag');
    expect(col.homeless).toBeUndefined();
    expect(col.shared).toBeUndefined();
    expect(col.plan.filter((g) => g !== null).length).toBeGreaterThan(20);
  });
  it('the hotel scene ends with the verdict', () => {
    expect(hotelRun({ arrival: 'buses', rule: 'diag' }).at(-1)!.id).toBe('verdict');
    expect(hotelRun({ arrival: 'bus', rule: 'shift' }).at(-1)!.stop).toBeTruthy();
  });
});

describe('the diagonal', () => {
  it('the anti-diagonal differs from every row at its own place, for both lists', () => {
    for (const kind of ['mixed', 'counting'] as const) {
      const rows = bitList(kind, 12);
      const d = antiDiagonal(rows);
      rows.forEach((r, k) => expect(r[k]).not.toBe(d[k]));
      expect(firstDifference(rows, d).every((i) => i >= 0)).toBe(true);
    }
  });
  it('putting the new string at the head gives a list whose diagonal is again new', () => {
    const rows = diagonalRows({ list: 'mixed', added: 1 });
    expect(rows[0]).toBe(antiDiagonal(bitList('mixed', 12)));
    const d2 = antiDiagonal(rows);
    expect(rows.includes(d2)).toBe(false);
    const frames = diagonalRun({ list: 'mixed', added: 0 });
    expect(frames[0].id).toBe('list');
    expect(frames.at(-1)!.id).toBe('compare');
    expect(frames.filter((f) => f.id.startsWith('flip-')).length).toBe(12);
  });
});
