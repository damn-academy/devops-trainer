// The final project of csintro (module 24, plan §7.1) on real Python: the
// reference solution of each project reaches every goal, and each typical
// wrong solution fails exactly the goal it is meant to fail (a router that
// sorts every crossing at each step is right but too slow, an archiver
// without a checksum misses the damage, a scan of the whole catalogue is
// right but not 20 times faster). The look editors run with the map file
// and the library module. The random machines of the interpreter check come
// from the engine's TM class, so the reference interpreter agreeing with
// them shows that the check and the engine agree.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/code/layers';
import { taskOf } from '../src/blocks/csintro/shared';
import { randomMachines } from '../src/blocks/csintro/m24/project-layer';
import { ARCHIVE, ARCHIVE_LOOK, CITY_FILES, ROUTER, ROUTER_LOOK, SEARCH, SEARCH_LOOK, TURING, TURING_LOOK } from '../src/blocks/csintro/m24/tasks';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import type { CsTask } from '../src/blocks/csintro/shared';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
}, 60_000);
afterAll(async () => {
  await R.close();
});

async function results(t: CsTask, src: string): Promise<Record<string, boolean>> {
  const r = await R.check(taskOf(t)!, src, 'csintro-seed');
  return Object.fromEntries(r.tests.map((x) => [x.id, x.pass]));
}

const only = (t: CsTask, failing: string[]) => Object.fromEntries(t.tests!.map((x) => [x.id, !failing.includes(x.id)]));

describe('final project', () => {
  it('the random machines of the interpreter check halt or stop at the limit and differ', () => {
    const ms = randomMachines(1936, 20);
    expect(ms).toHaveLength(20);
    expect(new Set(ms.map((m) => JSON.stringify(m.rules))).size).toBe(20);
    expect(ms.some((m) => m.expect.length === m.limit + 1)).toBe(true);
    expect(ms.some((m) => m.expect.length < m.limit + 1)).toBe(true);
    expect(ms.some((m) => m.expect.some(([, head]) => head < 0))).toBe(true);
  });

  const cases: [string, CsTask, number, string[]][] = [
    ['router', ROUTER, 0, []],
    ['router', ROUTER, 1, ['fast']],
    ['router', ROUTER, 2, ['right', 'fast']],
    ['archive', ARCHIVE, 0, []],
    ['archive', ARCHIVE, 1, ['damage']],
    ['archive', ARCHIVE, 2, ['ratio']],
    ['archive', ARCHIVE, 3, ['own']],
    ['turing', TURING, 0, []],
    ['turing', TURING, 1, ['interp']],
    ['turing', TURING, 2, ['add']],
    ['search', SEARCH, 0, []],
    ['search', SEARCH, 1, ['speed']],
    ['search', SEARCH, 2, ['suggest']],
  ];
  for (const [name, t, k, failing] of cases)
    it(`${name}: ${k === 0 ? 'the reference reaches every goal' : `wrong solution ${k} fails only ${failing.join(', ')}`}`, async () => {
      const src = k === 0 ? t.pass![0] : t.fail![k - 1];
      expect(await results(t, src)).toEqual(only(t, failing));
    }, 300_000);

  it('every look editor runs without an error in both languages, with the map file and the library module', async () => {
    for (const t of [ROUTER_LOOK, ARCHIVE_LOOK, TURING_LOOK, SEARCH_LOOK]) {
      const langs = typeof t.starter === 'string' ? [t.starter] : [t.starter.ru, t.starter.en];
      for (const src of langs) {
        const r = await R.run({ lang: 'python', src, stdin: [], files: CITY_FILES, layers: ['csintro.project'] });
        expect(r.ok, `${t.id}: ${r.error?.message}`).toBe(true);
        expect(r.stdout.length, t.id).toBeGreaterThan(20);
      }
    }
  }, 120_000);

  it('the starters fail the checks and their trial runs work with the reference functions', async () => {
    for (const t of [ROUTER, ARCHIVE, TURING, SEARCH]) {
      const st = typeof t.starter === 'string' ? t.starter : t.starter.ru;
      const r = await R.check(taskOf(t)!, st, 'csintro-seed');
      expect(r.pass, t.id).toBe(false);
      // The reference functions with the starter's trial run under __main__ run as a whole program.
      const trial = st.slice(st.indexOf("if __name__ == '__main__':"));
      const run = await R.run({ lang: 'python', src: `${t.pass![0]}\n\n${trial}`, stdin: [], files: CITY_FILES, layers: ['csintro.project'] });
      expect(run.ok, `${t.id}: ${run.error?.message}`).toBe(true);
    }
  }, 300_000);
});
