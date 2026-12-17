// engine/cozystack-kw/pglite-options.ts: the tab's PGlite starts with 16 MB
// of shared buffers instead of the 128 MB compiled into pglite.wasm, and
// still runs the labs' SQL and restores a dumped data directory.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { patchSharedBuffers } from '../src/engine/cozystack-kw/pglite-options';

const dist = path.dirname(createRequire(import.meta.url).resolve('@electric-sql/pglite'));

describe('PGlite with a smaller buffer cache', () => {
  it('patches the one startup setting and leaves other wasm alone', () => {
    const wasm = new Uint8Array(readFileSync(path.join(dist, 'pglite.wasm')));
    const patched = patchSharedBuffers(wasm)!;
    expect(patched.length).toBe(wasm.length);
    const text = (b: Uint8Array) => Buffer.from(b).toString('latin1');
    expect(text(patched)).toContain('shared_buffers=04000');
    expect(text(patched)).not.toContain('shared_buffers=128MB');
    expect(text(wasm)).toContain('shared_buffers=128MB');
    expect(patchSharedBuffers(new TextEncoder().encode('no such setting'))).toBeUndefined();
  });

  it('runs SQL with 16 MB of shared buffers and a smaller memory, and restores a dump', async () => {
    const wasmModule = await WebAssembly.compile(patchSharedBuffers(new Uint8Array(readFileSync(path.join(dist, 'pglite.wasm'))))!);
    const fsBundle = new Blob([readFileSync(path.join(dist, 'pglite.data'))]);
    const pg = await PGlite.create({ wasmModule, fsBundle });
    expect((await pg.query<{ shared_buffers: string }>('SHOW shared_buffers')).rows[0].shared_buffers).toBe('16MB');
    expect((pg as unknown as { mod: { HEAP8: Uint8Array } }).mod.HEAP8.length).toBeLessThan(100 * 2 ** 20);
    await pg.exec("CREATE TABLE orders AS SELECT g AS id, md5(g::text) AS body FROM generate_series(1, 20000) g; CREATE INDEX ON orders (body);");
    const dump = await pg.dumpDataDir('gzip');
    await pg.close();
    const restored = await PGlite.create({ wasmModule, fsBundle, loadDataDir: dump });
    expect((await restored.query<{ n: number }>('SELECT count(*)::int AS n FROM orders')).rows[0].n).toBe(20000);
    await restored.close();
  }, 60_000);
});
