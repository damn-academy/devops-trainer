// The references of every problem generator, on 1000 seeds each, recomputed
// independently with SymPy. Python runs in Pyodide through the shared code
// runner (engine/code/node.ts), which loads the sympy package from the
// Pyodide CDN, so the check needs network access in CI.
//
// The generators are split into PARTS files (mathcheck-sympy.test.ts is part
// 1, mathcheck-sympy-2…4.test.ts the others), round-robin by id, so the CI shards share the work: one file with every
// generator ran about nine minutes and pushed its shard to the job limit.

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from '../src/engine/code/node';
import { generate } from '../src/engine/mathcheck/gen';
import { ALL_GENERATORS } from './mathcheck-generators';

const SEEDS = 1000;
/** The number of files the generators are split into. */
export const PARTS = 4;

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

/** Registers the SymPy check of part `part` (1…PARTS) of the generators. */
export function sympyPart(part: number): void {
  const gens = [...ALL_GENERATORS].sort((a, b) => a.id.localeCompare(b.id)).filter((_, i) => i % PARTS === part - 1);
  const runner = createNodeRunner({ packages: ['sympy'], packageCacheDir: mkdtempSync(join(tmpdir(), 'dt-sympy-')) });
  afterAll(() => runner.close());
  describe(`generators against SymPy, part ${part} of ${PARTS}`, () => {
    it(`agree with SymPy on ${SEEDS} seeds of every generator of the part`, async () => {
      const cases = gens.map((g) => ({ id: g.id, python: g.python, variants: Array.from({ length: SEEDS }, (_, s) => generate(g, s).sympy) }));
      const r = await runner.run({ lang: 'python', src: HARNESS, files: { 'cases.json': JSON.stringify(cases) }, limits: { timeMs: 900_000, memoryMb: 1024, outputChars: 1_000_000 } });
      expect(r.error, r.stderr).toBeUndefined();
      const out = JSON.parse(r.stdout.trim().split('\n').pop()!) as { checked: number; bad: unknown[] };
      expect(out.bad).toEqual([]);
      expect(out.checked).toBe(SEEDS * gens.length);
    }, 1_200_000);
  });
}
