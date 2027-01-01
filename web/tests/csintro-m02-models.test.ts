// The living models of csintro module 2 compute what they show: the lamps
// count combinations, the odometer carries like positional notation, the
// column addition loses the carry out of the eighth place, and the ring reads
// four-bit codes in two's complement.

import { describe, expect, it } from 'vitest';
import { columnRun, sum8 } from '../src/blocks/csintro/m02/models/column';
import { lampsRun } from '../src/blocks/csintro/m02/models/lamps';
import { digitsOf, odometerRun, WHEELS, written } from '../src/blocks/csintro/m02/models/odometer';
import { code4, ringRun, signed4 } from '../src/blocks/csintro/m02/models/ring';

describe('csintro module 2 models', () => {
  it('lamps: n lamps have 2^n combinations and the counter counts distinct ones', () => {
    for (let n = 1; n <= 16; n++) expect(lampsRun({ n })[0].state.total).toBe(2 ** n);
    expect(lampsRun({ n: 2, bits: 3, seen: '2:0,2:1,2:1,3:5' })[0].state.found).toBe(3);
    expect(lampsRun({ n: 2, bits: 2, seen: '2:0,2:1,2:3' })[0].caption.en).toContain('all 4 combinations');
    // The doubling table shows a row only once its combinations were found (past four lamps, once reached after the first four).
    expect(lampsRun({ n: 1, bits: 0 })[0].state.known).toEqual([]);
    expect(lampsRun({ n: 2, bits: 2, seen: '1:0,1:1,2:0,2:1,2:3' })[0].state.known).toEqual([1, 2]);
    expect(lampsRun({ n: 6, bits: 0 })[0].state.known).toEqual([]);
    expect(lampsRun({ n: 6, bits: 0, seen: '1:0,1:1,2:0,2:1,2:2,2:3,3:0,3:1,3:2,3:3,3:4,3:5,3:6,3:7,4:0,4:1,4:2,4:3,4:4,4:5,4:6,4:7,4:8,4:9,4:10,4:11,4:12,4:13,4:14,4:15' })[0].state.known).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('odometer: digits and notation agree with Python for every base and value', () => {
    for (const base of [2, 8, 10, 16])
      for (let v = 0; v <= 255; v++) {
        expect(digitsOf(v, base)).toHaveLength(WHEELS[base]);
        expect(parseInt(written(v, base), base)).toBe(v);
      }
    expect(written(200, 16)).toBe('C8');
    expect(written(11, 2)).toBe('00001011');
  });

  it('odometer: +1 on 0111 carries through three wheels', () => {
    const f = odometerRun({ base: 2, value: 8, prev: 7 });
    expect(f.map((x) => x.id)).toEqual(['show', 'wrap-0', 'wrap-1', 'wrap-2', 'turn-3', 'done']);
    expect(f.at(-1)!.state.shown.join('')).toBe('00001000');
  });

  it('column addition: the sum is (a + b) mod 256 and an overflow is flagged', () => {
    for (const [a, b] of [[200, 100], [127, 128], [255, 1], [0, 0], [130, 126]]) {
      const f = columnRun({ a, b });
      const last = f.at(-1)!;
      const bits = last.state.sum.map((x) => x ?? 0);
      expect(bits.reduce((s, x, i) => s + x * 2 ** i, 0)).toBe(sum8(a, b));
      expect(last.id).toBe(a + b > 255 ? 'drop' : 'result');
    }
    expect(sum8(200, 100)).toBe(44);
  });

  it('ring: codes read in two’s complement, subtraction is addition of 16 − k', () => {
    expect([0, 7, 8, 15].map(signed4)).toEqual([0, 7, -8, -1]);
    expect(code4(-3)).toBe('1101');
    const f = ringRun({ mode: 'signed', pos: 2, from: 5, op: 'sub', k: 3 });
    expect(f.at(-1)!.state.move).toMatchObject({ steps: 13 });
    expect(signed4(f.at(-1)!.state.pos)).toBe(2);
    expect(ringRun({ mode: 'signed', pos: 8, from: 7, op: 'inc' }).at(-1)!.caption.en).toContain('−8');
  });
});
