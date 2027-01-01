// Module 11 of csintro: the counts the street, hash cabinet, tree and heap
// models show, checked on their logic without the DOM.
import { describe, expect, it } from 'vitest';
import { insertCost, streetRun } from '../src/blocks/csintro/m11/models/street';
import { articleCodes, avgProbes, find, hashOf, loadFactor, makeTable, put } from '../src/blocks/csintro/m11/models/hash-core';
import { BST_KEYS, bstHeight } from '../src/blocks/csintro/m11/models/bst';
import { HEAP_IN, heapPop, heapPush } from '../src/blocks/csintro/m11/models/heap';

describe('csintro m11 models', () => {
  it('an insertion moves the tail of an array and walks the head of a list', () => {
    expect(insertCost(8, 3)).toEqual({ arrayMoves: 5, listWalk: 3, listNotes: 2 });
    expect(insertCost(8, 0)).toEqual({ arrayMoves: 8, listWalk: 0, listNotes: 1 });
  });

  it('the polynomial hash matches Python and a constant hash puts every key in one slot', () => {
    let h = 0;
    for (const ch of 'tea') h = (h * 31 + ch.charCodeAt(0)) % 16;
    expect(hashOf('good', 'tea', 16)).toBe(h);
    const t = makeTable(8, 'const');
    for (const k of articleCodes(20)) put(t, k);
    expect(t.slots[0].length).toBe(20);
    expect(find(t, 'nope').compared.length).toBe(20);
  });

  it('growth keeps the load factor under the threshold and lookups short', () => {
    const t = makeTable(4, 'good', 1);
    const keys = articleCodes(200);
    for (const k of keys) put(t, k);
    expect(t.count).toBe(keys.length);
    expect(loadFactor(t)).toBeLessThanOrEqual(1);
    expect(t.grown).toBeGreaterThan(0);
    expect(avgProbes(t)).toBeLessThan(2);
    for (const k of keys) expect(find(t, k).found).toBe(true);
  });

  it('the tree of the lesson has height 4 and sorted keys give a chain', () => {
    expect(bstHeight(BST_KEYS)).toBe(4);
    expect(bstHeight([...BST_KEYS].sort((a, b) => a - b))).toBe(9);
  });

  it('the heap keeps the smallest at the top', () => {
    const h: number[] = [];
    for (const x of HEAP_IN) heapPush(h, x);
    expect(h[0]).toBe(1);
    expect([heapPop(h), heapPop(h), heapPop(h)]).toEqual([1, 2, 3]);
  });
});

describe('the walk of the memory street', () => {
  it('shows one frame per house visited, and the counter agrees with the caption', () => {
    for (const k of [0, 3, 7]) {
      const frames = streetRun({ at: String(k) });
      const walk = frames.filter((f) => f.id.startsWith('walk'));
      expect(walk.length).toBe(Math.max(k, 1));
      expect(walk.map((f) => f.state.walked)).toEqual(k === 0 ? [0] : Array.from({ length: k }, (_, i) => i + 1));
      expect(frames.at(-1)!.state.walked).toBe(insertCost(8, k).listWalk);
    }
  });
});
