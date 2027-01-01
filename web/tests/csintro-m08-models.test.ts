// Module 8 of csintro: the index ruler takes the same characters as Python
// for every index and slice it can show, the boxes model prints what Python
// prints for each of its programs, and the purity check of lab 8.L tells a
// forecast that copies its rows from one that changes or shares them.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { boxesRun } from '../src/blocks/csintro/m08/models/boxes';
import { rulerRun, slicePositions, WORD } from '../src/blocks/csintro/m08/models/ruler';
import type { Params } from '../src/blocks/deep/explainers/kit';
import { LAB } from '../src/blocks/csintro/m08/tasks';
import { taskOf } from '../src/blocks/csintro/shared';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

describe('models', () => {
  it('a mark past the end stops an index with IndexError but not a slice', () => {
    const idx = rulerRun({ mode: 'index', a: 0 }, new Set(['far']));
    expect(idx[idx.length - 1].stop?.tool).toContain('IndexError');
    const sl = rulerRun({ mode: 'slice', sa: 2, sb: 3 }, new Set(['far']));
    expect(sl.some((f) => f.stop)).toBe(false);
    expect(sl[sl.length - 1].state.result).toBe("'G-0042-K'");
  });
  it('every setting is one frame that already shows its result', () => {
    const settings: Params[] = [{ mode: 'index', a: 0 }, { mode: 'index', a: -1 }, { mode: 'slice', sa: 4, sb: 8 }, { mode: 'step', step: '2' }];
    for (const p of settings) {
      const f = rulerRun(p, new Set());
      expect(f.length).toBe(1);
      expect(f[0].state.result).not.toBeNull();
    }
    expect(rulerRun({ mode: 'index', a: 0 }, new Set())[0].state.result).toBe("'B'");
    expect(rulerRun({ mode: 'slice', sa: 4, sb: 8 }, new Set())[0].state.result).toBe("'0042'");
    // Switching to the slice mode opens on the item number, not on an empty slice.
    expect(rulerRun({ mode: 'slice' }, new Set())[0].state.result).toBe("'0042'");
  });
  it('s[::-1] reverses the code', () => {
    const f = rulerRun({ mode: 'step', step: '-1' }, new Set());
    expect(f[f.length - 1].state.result).toBe(`'${[...WORD].reverse().join('')}'`);
  });
});

describe('on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });

  it('the ruler takes the characters Python takes for every index and slice of its controls', async () => {
    const bounds: (number | null)[] = [null, ...Array.from({ length: 21 }, (_, i) => i - 10), 12];
    const cases: string[] = [];
    const ours: string[] = [];
    for (const step of [1, 2, -1])
      for (const a of bounds)
        for (const b of bounds) {
          cases.push(`s[${a ?? ''}:${b ?? ''}:${step}]`);
          ours.push(slicePositions(WORD.length, a, b, step).map((i) => WORD[i]).join(''));
        }
    const r = await R.run({ lang: 'python', src: `s = ${JSON.stringify(WORD)}\nfor e in ${JSON.stringify(cases)}:\n    print(repr(eval(e)))\n`, stdin: [] });
    expect(r.ok).toBe(true);
    const py = r.stdout.trim().split('\n').map((x) => x.slice(1, -1));
    expect(py.length).toBe(cases.length);
    const diff = cases.filter((_, i) => py[i] !== ours[i]);
    expect(diff).toEqual([]);
  }, 60_000);

  it('each boxes program prints in the model what it prints in Python', async () => {
    for (const kind of ['alias', 'copy', 'nested', 'equal'])
      for (const forget of [false, true]) {
        const fr = boxesRun(kind, forget);
        const st = fr[fr.length - 1].state;
        const r = await R.run({ lang: 'python', src: st.code.join('\n') + '\n', stdin: [] });
        expect(r.ok, `${kind} ${forget}`).toBe(true);
        expect(st.printed.join('\n'), `${kind} ${forget}`).toBe(r.stdout.trim());
      }
  }, 60_000);

  it('the purity check passes a forecast with copied rows and fails one that changes or shares them', async () => {
    const task = taskOf(LAB)!;
    const pure = async (src: string) => (await R.check(task, src, 'm08')).tests.find((t) => t.id === 'pure')!;
    expect((await pure(LAB.pass![0])).pass).toBe(true);
    const [changes, shallow, shares] = LAB.fail!;
    for (const src of [changes, shallow, shares]) expect((await pure(src)).pass).toBe(false);
  }, 120_000);
});
