// PGlite in the tab with a smaller buffer cache. PGlite 0.3 starts Postgres
// with `shared_buffers=128MB` from a string compiled into pglite.wasm, so
// every database of the lab (each Postgres application, the MariaDB and
// ClickHouse clients, every restored copy) took a 182 MB WebAssembly memory
// and about 215 MB of the tab. The labs hold a few thousand rows; 16 MB of
// shared buffers serve them, and an instance then takes a 53 MB memory and
// about 100 MB of the tab (C1-STATUS.md, memory). The module is compiled
// once and shared by every instance.
//
// The patch replaces the bytes of that one setting with a value of the same
// length: `04000` is octal, as Postgres's parse_int (strtol base 0) reads it,
// 2048 buffers of 8 kB. A PGlite whose wasm lacks the string starts
// unchanged.

import type { PGliteOptions } from '@electric-sql/pglite';

const FROM = 'shared_buffers=128MB';
const TO = 'shared_buffers=04000';

/** pglite.wasm with 16 MB of shared buffers, or undefined if this PGlite has no such setting. */
export function patchSharedBuffers(wasm: Uint8Array): Uint8Array<ArrayBuffer> | undefined {
  const from = new TextEncoder().encode(FROM);
  const to = new TextEncoder().encode(TO);
  outer: for (let i = 0; i <= wasm.length - from.length; i++) {
    for (let j = 0; j < from.length; j++) if (wasm[i + j] !== from[j]) continue outer;
    const out = new Uint8Array(wasm);
    out.set(to, i);
    return out;
  }
  return undefined;
}

let shared: Promise<Pick<PGliteOptions, 'wasmModule' | 'fsBundle'>> | undefined;

/** Options for PGlite.create: the patched module and the file system bundle, fetched once. */
export function pgliteOptions(): Promise<Pick<PGliteOptions, 'wasmModule' | 'fsBundle'>> {
  shared ??= (async () => {
    if (typeof window === 'undefined') return {};
    const [wasmUrl, dataUrl] = [new URL('../../../node_modules/@electric-sql/pglite/dist/pglite.wasm', import.meta.url), new URL('../../../node_modules/@electric-sql/pglite/dist/pglite.data', import.meta.url)];
    const [wasm, data] = await Promise.all([fetch(wasmUrl).then((r) => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`pglite.wasm: HTTP ${r.status}`))), fetch(dataUrl).then((r) => r.ok ? r.blob() : Promise.reject(new Error(`pglite.data: HTTP ${r.status}`)))]);
    const patched = patchSharedBuffers(new Uint8Array(wasm));
    if (!patched) return {};
    return { wasmModule: await WebAssembly.compile(patched), fsBundle: data };
  })().catch((e) => {
    console.warn(`[cozystack-kw] PGlite with its own buffer settings: ${String(e)}`);
    return {};
  });
  return shared;
}
