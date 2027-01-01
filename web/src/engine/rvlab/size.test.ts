// The size budget of the plan: the engine with its assembler is at most
// 50 KB after gzip. The bundle is built and minified by rolldown (the bundler
// of vite); imports of the platform's shared modules stay outside the count.

import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { describe, expect, it } from 'vitest';

async function gzipped(entry: string): Promise<{ raw: number; gz: number }> {
  const bundle = await rolldown({ input: fileURLToPath(new URL(entry, import.meta.url)), external: (id) => /\/(core|code)\//.test(id) && !id.includes('/rvlab/') });
  const { output } = await bundle.generate({ format: 'esm', minify: true });
  const code = output.map((o) => ('code' in o ? o.code : '')).join('');
  return { raw: code.length, gz: gzipSync(code, { level: 9 }).length };
}

describe('rvlab size', () => {
  it('keeps the engine with the assembler within 50 KB after gzip', async () => {
    const all = await gzipped('./index.ts');
    console.log(`rvlab bundle: ${all.raw} bytes minified, ${all.gz} bytes gzip`);
    expect(all.gz).toBeLessThanOrEqual(50 * 1024);
  }, 60_000);
});
