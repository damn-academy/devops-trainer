// Module 7 of csintro: the living models count what they show (25 and 11
// calls of fib(6), 2ⁿ − 1 legal Hanoi moves, the recursion limit), the
// numbers the lessons quote agree with real Python, and the turtle canvas
// layer hands its drawing to the panel and judges drawings by their shape.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CanvasDrawing } from '../src/blocks/csintro/m07/layer';
import { fibCalls, treeRun } from '../src/blocks/csintro/m07/models/calltree';
import { depthRun, LIMIT } from '../src/blocks/csintro/m07/models/depth';
import { hanoiMoves, hanoiRun, type Peg } from '../src/blocks/csintro/m07/models/hanoi';
import { matryoshkaRun } from '../src/blocks/csintro/m07/models/matryoshka';
import { KOCH, LAB, PYTHAGORAS } from '../src/blocks/csintro/m07/tasks';
import { taskOf } from '../src/blocks/csintro/shared';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

describe('models', () => {
  it('the call tree of fib(6) has 25 calls, and 11 with remembered answers (7 computing, 4 from memory)', () => {
    expect(fibCalls(6, false).length).toBe(25);
    const memo = fibCalls(6, true);
    expect(memo.length).toBe(11);
    expect(memo.filter((n) => n.memo).length).toBe(4);
    expect(memo.filter((n) => !n.memo).length).toBe(7);
    expect(fibCalls(6, false)[0].value).toBe(8);
    expect(fibCalls(6, false).filter((n) => n.n === 2).length).toBe(5);
    expect(fibCalls(6, false).filter((n) => n.n === 1).length).toBe(8);
    const fr = treeRun(6, false);
    expect(fr[fr.length - 1].state.shown).toBe(25);
  });
  it('the recursive Hanoi solution makes 2ⁿ − 1 legal moves and ends with every disc on C', () => {
    for (let n = 1; n <= 6; n++) {
      const moves = hanoiMoves(n);
      expect(moves.length).toBe(2 ** n - 1);
      const pegs: Record<Peg, number[]> = { A: Array.from({ length: n }, (_, i) => n - i), B: [], C: [] };
      for (const m of moves) {
        const d = pegs[m.from].pop();
        expect(d).toBeDefined();
        const top = pegs[m.to][pegs[m.to].length - 1];
        expect(top === undefined || top > d!).toBe(true);
        pegs[m.to].push(d!);
      }
      expect(pegs.C.length).toBe(n);
      // the call tree numbers its nodes in order: one node per move, each used once
      expect(new Set(moves.map((m) => m.node)).size).toBe(moves.length);
      const fr = hanoiRun({ n, auto: true });
      expect(fr[fr.length - 1].state.done).toBe(true);
    }
  });
  it('a hand move onto a smaller disc is refused and not counted', () => {
    const fr = hanoiRun({ n: 3, auto: false, moves: 'AC,AC' });
    expect(fr[fr.length - 1].state.moves).toBe(1);
    expect(fr[fr.length - 1].state.illegal).toEqual({ from: 'A', to: 'C' });
  });
  it('the dolls answer n with a base case and stop at the limit without one', () => {
    const ok = matryoshkaRun(5, false);
    expect(ok[ok.length - 1].state.answer?.value).toBe(5);
    // The biggest doll has answered you, so its question has left the pile as well.
    expect(ok[ok.length - 1].state.pile.length).toBe(0);
    const broken = matryoshkaRun(5, true);
    expect(broken[broken.length - 1].stop).toBeDefined();
  });
  it('the depth model ends normally from 5 and 500 and stops at the limit from 2000 or without a base case', () => {
    expect(depthRun(5, true).some((f) => f.stop)).toBe(false);
    expect(depthRun(500, true).some((f) => f.stop)).toBe(false);
    expect(depthRun(2000, true).some((f) => f.stop)).toBe(true);
    expect(depthRun(5, false).some((f) => f.stop)).toBe(true);
    expect(LIMIT).toBe(1000);
  });
});

describe('facts on real Python and the canvas layer', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  it('the recursion limit is 1000, fib(6) makes 25 calls, memoized 11, and an endless recursion stops near 1000 levels', async () => {
    const r = await R.run({ lang: 'python', src: 'import sys\nprint(sys.getrecursionlimit())\nc = 0\ndef fib(n):\n    global c\n    c += 1\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\nfib(6)\nprint(c)\nk = {}\nc = 0\ndef mf(n):\n    global c\n    c += 1\n    if n in k:\n        return k[n]\n    v = n if n < 2 else mf(n - 1) + mf(n - 2)\n    k[n] = v\n    return v\nmf(6)\nprint(c)\nd = 0\ndef down():\n    global d\n    d += 1\n    down()\ntry:\n    down()\nexcept RecursionError:\n    print(d)\n', stdin: [] });
    expect(r.ok).toBe(true);
    const [limit, calls, memo, depth] = r.stdout.trim().split('\n').map(Number);
    expect([limit, calls, memo]).toEqual([1000, 25, 11]);
    expect(depth).toBeGreaterThan(950);
    expect(depth).toBeLessThan(1000);
  }, 60_000);

  it('the canvas layer collects the turtle’s segments of a run', async () => {
    const r = await R.run({ lang: 'python', src: KOCH.pass![0], layers: ['csintro.canvas'], stdin: [] });
    expect(r.ok).toBe(true);
    const d = r.extra?.['csintro.canvas'] as CanvasDrawing;
    expect(d.segs.length).toBe(3 * 4 ** 2);
    const tree = await R.run({ lang: 'python', src: PYTHAGORAS.pass![0], layers: ['csintro.canvas'], stdin: [] });
    expect((tree.extra?.['csintro.canvas'] as CanvasDrawing).segs.length).toBeGreaterThan(50);
  }, 60_000);

  it('the lab accepts an explicit stack only when my_way says so', async () => {
    const task = taskOf(LAB)!;
    const [rec, stack] = LAB.pass!;
    for (const src of [rec, stack]) expect((await R.check(task, src, 'm07')).pass).toBe(true);
    const lying = (await R.check(task, stack.replace('my_way = "stack"', 'my_way = "recursion"'), 'm07')).tests.find((t) => t.id === 'way');
    expect(lying?.pass).toBe(false);
  }, 120_000);
});
