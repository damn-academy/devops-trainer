// The pure logic of the living models of module 4 (blocks/csmath/m04/
// logic.ts), the runs of the models and the facts the lessons state about
// them: what a model shows has to be true, because the predictions and the
// lesson text rest on it.

import { describe, expect, it } from 'vitest';
import { blankRow, change, fallen, inversions, LOYD, movable, parity15, reachable, recurrence, robotMove, searchTrace, slide, SOLVED, tile, validTiling } from '../src/blocks/csmath/m04/logic';
import { dominoRun, GAP, N_DOMINOES } from '../src/blocks/csmath/m04/dominoes';
import { trominoRun } from '../src/blocks/csmath/m04/tromino';
import { robotRun, SIZE } from '../src/blocks/csmath/m04/robot';
import { fifteenRun, tileFor } from '../src/blocks/csmath/m04/fifteen';
import { ARRAY, holds, traceRun } from '../src/blocks/csmath/m04/loop-trace';
import { LAB_SEARCH_BEGINNER, SEARCH_MUTANTS, SEARCH_REF } from '../src/blocks/csmath/m04/tasks';

describe('dominoes', () => {
  it('none fall without the base, one without the step, all with both, and the gap stops the chain at 17', () => {
    expect(fallen(30, false, true, null)).toBe(0);
    expect(fallen(30, true, false, null)).toBe(1);
    expect(fallen(30, true, true, null)).toBe(30);
    expect(fallen(30, true, true, 17)).toBe(17);
  });
  it('the run ends with the count the asks expect', () => {
    const last = (p: Record<string, unknown>, broken: string[] = []) => dominoRun(p as never, new Set(broken)).at(-1)!.state;
    expect(last({ base: false, step: true }).total).toBe(0);
    expect(last({ base: true, step: true }).total).toBe(N_DOMINOES);
    expect(last({ base: true, step: true }, ['gap']).total).toBe(GAP);
  });
});

describe('tromino tiling', () => {
  it('tiles every 2ⁿ × 2ⁿ board with any hole, with (4ⁿ − 1)/3 pieces', () => {
    for (let n = 1; n <= 5; n++) {
      const size = 2 ** n;
      for (const hole of [[0, 0], [size - 1, 0], [size >> 1, (size >> 1) - 1], [0, size - 1]] as [number, number][]) {
        const ts = tile(n, hole);
        expect(validTiling(n, hole, ts)).toBe(true);
        expect(ts.length).toBe((4 ** n - 1) / 3);
      }
    }
  });
  it('an 8 × 8 board takes 21 pieces, as the ask says', () => {
    expect(tile(3, [0, 0]).length).toBe(21);
    const last = trominoRun({ n: '3', hole: 'corner' } as never).at(-1)!.state;
    expect(last.total).toBe(21);
    expect(last.placed).toBe(21);
  });
});

describe('diagonal robot', () => {
  it('reaches exactly the squares with an even coordinate sum, never (1, 0)', () => {
    const r = reachable(SIZE);
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) expect(r.has(`${x},${y}`)).toBe((x + y) % 2 === 0);
    expect(r.has('1,0')).toBe(false);
  });
  it('does not step off the board, and the run keeps the sum even', () => {
    expect(robotMove([0, 0], 'sw', SIZE)).toBeNull();
    const frames = robotRun({ path: 'ne,ne,se,nw,sw,sw,sw' } as never);
    for (const f of frames) expect((f.state.pos[0] + f.state.pos[1]) % 2).toBe(0);
    expect(frames.at(-1)!.state.blocked).toBe(true);
  });
});

describe('15 puzzle', () => {
  it('the solved board and the swapped 14–15 board have different parity', () => {
    expect(inversions(SOLVED)).toBe(0);
    expect(inversions(LOYD)).toBe(1);
    expect(blankRow(SOLVED)).toBe(4);
    expect(parity15(SOLVED)).toBe(0);
    expect(parity15(LOYD)).toBe(1);
  });
  it('every move keeps the parity on 2000 random moves, and a vertical move changes inversions by an odd number', () => {
    let b = LOYD.slice();
    let seed = 7;
    for (let i = 0; i < 2000; i++) {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      const ms = movable(b);
      const t = ms[seed % ms.length];
      const before = inversions(b), row = blankRow(b);
      b = slide(b, t);
      if (blankRow(b) !== row) expect(Math.abs(inversions(b) - before) % 2).toBe(1);
      else expect(inversions(b)).toBe(before);
      expect(parity15(b)).toBe(1);
    }
  });
  it('the model moves the right tile and its counter keeps the parity', () => {
    expect(tileFor(SOLVED, 'down')).toBe(12);
    expect(tileFor(SOLVED, 'up')).toBeNull();
    const frames = fifteenRun({ start: 'loyd', path: 'down,right,up,left,down' } as never);
    for (const f of frames) expect(f.state.parity).toBe(1);
  });
});

describe('coins of 3 and 5', () => {
  it('pays every amount from 8 on and not 7', () => {
    expect(change(7)).toBeNull();
    for (let n = 8; n <= 200; n++) {
      const c = change(n)!;
      expect(3 * c.threes + 5 * c.fives).toBe(n);
    }
  });
});

describe('binary search trace', () => {
  it('finds every element, reports −1 for absent ones, and the measure always decreases', () => {
    for (const x of [...ARRAY, 0, 4, 36, 40]) {
      const { steps, result } = searchTrace(ARRAY, x);
      expect(result).toBe(ARRAY.indexOf(x));
      for (let i = 1; i < steps.length; i++) if (steps[i].note !== 'found' && steps[i].note !== 'empty') expect(steps[i].measure).toBeLessThan(steps[i - 1].measure);
      for (const s of steps) expect(s.inv).toBe(true);
    }
  });
  it('the broken lo = mid gets stuck with the invariant still true', () => {
    const { steps, result } = searchTrace(ARRAY, 36, true);
    expect(result).toBe(-2);
    expect(steps.at(-1)!.note).toBe('stuck');
    expect(steps.every((s) => s.inv)).toBe(true);
    const frames = traceRun({ x: '36', inv: 'range' } as never, new Set(['lo-mid']));
    expect(frames.at(-1)!.id).toBe('stuck');
  });
  it('the weak statement holds and the wrong one fails', () => {
    const { steps } = searchTrace(ARRAY, 36);
    expect(steps.every((s) => holds('order', ARRAY, 36, s))).toBe(true);
    expect(steps.some((s) => !holds('mid', ARRAY, 36, s))).toBe(true);
  });
});

describe('sequences and the lab', () => {
  it('recurrence gives the terms the lessons quote', () => {
    expect(recurrence([1], 2, 0, 1, 4)).toEqual([1, 3, 7, 15, 31]);
    expect(recurrence([2], 3, 0, -1, 4).at(-1)).toBe(122);
    expect(recurrence([0, 1], 1, 2, 0, 6).at(-1)).toBe(21);
  });
  it('every mutant of the lab differs from the reference and every wrong solution differs from the passing one', () => {
    expect(new Set(SEARCH_MUTANTS).size).toBe(SEARCH_MUTANTS.length);
    for (const m of SEARCH_MUTANTS) expect(m).not.toBe(SEARCH_REF);
    for (const f of LAB_SEARCH_BEGINNER.fail ?? []) for (const ok of LAB_SEARCH_BEGINNER.pass ?? []) expect(f).not.toBe(ok);
  });
});
