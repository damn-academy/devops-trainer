// The size budget of the learner's view (README, «The learner's view»): the
// view, the program task and the course's print library together stay within
// 14 KB after gzip on top of the engine, which has its own budget of 50 KB
// (../size.test.ts). The engine's own files are left out of this count, and
// the engine's entry (../index.ts) does not import the view, so the view
// never grows the engine's budget.

import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { describe, expect, it } from 'vitest';

const LIMIT = 14 * 1024;

describe('rvlab view size', () => {
  it(`keeps the view and the task within ${LIMIT / 1024} KB after gzip, engine excluded`, async () => {
    const bundle = await rolldown({
      input: [fileURLToPath(new URL('./view.ts', import.meta.url)), fileURLToPath(new URL('./task.ts', import.meta.url))],
      // The engine (files of rvlab outside ui/), the platform and CSS are counted elsewhere.
      external: (id, from) => /\.css$/.test(id) || (/^\.\.\//.test(id) && !!from && from.includes('/rvlab/ui/')) || /\/(core|code|quiz)\//.test(id),
    });
    const { output } = await bundle.generate({ format: 'esm', minify: true });
    const code = output.map((o) => ('code' in o ? o.code : '')).join('');
    const gz = gzipSync(code, { level: 9 }).length;
    console.log(`rvlab view: ${code.length} bytes minified, ${gz} bytes gzip`);
    expect(gz).toBeLessThanOrEqual(LIMIT);
  }, 60_000);

  it('the engine entry does not import the view', () => {
    const src = readFileSync(fileURLToPath(new URL('../index.ts', import.meta.url)), 'utf8');
    expect(src).not.toMatch(/\.\/ui\b/);
  });
});
