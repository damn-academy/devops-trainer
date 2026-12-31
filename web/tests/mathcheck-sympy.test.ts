// The references of every problem generator, on 1000 seeds each, recomputed
// independently with SymPy. Python runs in Pyodide through the shared code
// runner (engine/code/node.ts), which loads the sympy package from the
// Pyodide CDN, so the check needs network access in CI.

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from '../src/engine/code/node';
import { generate } from '../src/engine/mathcheck/gen';
import { ALL_GENERATORS } from './mathcheck-generators';

const SEEDS = 1000;
const runner = createNodeRunner({ packages: ['sympy'], packageCacheDir: mkdtempSync(join(tmpdir(), 'dt-sympy-')) });
afterAll(() => runner.close());

const HARNESS = `
import json, sympy as sp
cases = json.load(open('cases.json'))
bad = []
for c in cases:
    ns = {'sp': sp}
    exec(c['python'], ns)
    for i, v in enumerate(c['variants']):
        try:
            ok = bool(ns['verify'](v['params'], v['ref']))
        except Exception as e:
            ok = False
            v['error'] = repr(e)
        if not ok:
            bad.append({'id': c['id'], 'seed': i, 'params': v['params'], 'ref': v['ref'], 'error': v.get('error')})
print(json.dumps({'checked': sum(len(c['variants']) for c in cases), 'bad': bad[:10]}))
`;

describe('generators against SymPy', () => {
  it(`agree with SymPy on ${SEEDS} seeds of every generator`, async () => {
    const cases = ALL_GENERATORS.map((g) => ({ id: g.id, python: g.python, variants: Array.from({ length: SEEDS }, (_, s) => generate(g, s).sympy) }));
    const r = await runner.run({ lang: 'python', src: HARNESS, files: { 'cases.json': JSON.stringify(cases) }, limits: { timeMs: 900_000, memoryMb: 1024, outputChars: 1_000_000 } });
    expect(r.error, r.stderr).toBeUndefined();
    const out = JSON.parse(r.stdout.trim().split('\n').pop()!) as { checked: number; bad: unknown[] };
    expect(out.bad).toEqual([]);
    expect(out.checked).toBe(SEEDS * ALL_GENERATORS.length);
  }, 1_200_000);
});
