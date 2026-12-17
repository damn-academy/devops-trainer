// Which kube.wasm the in-tab Cozystack loads: its own (shrunk with wasm-opt)
// when the site publishes it, otherwise the published RV64 node's.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ASSETS, kubeSource } from '../src/engine/cozystack-kw/widget';

const node = { objects: 'objects/', kubeWasm: { sha256: 'abc', bytes: 1 }, wasmExec: { sha256: 'def' }, encoding: 'zstd' };
function serve(own: boolean) {
  vi.stubGlobal('location', { href: 'https://damn.academy/' });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === `${ASSETS}kube.wasm`) return new Response(null, { status: own ? 200 : 404, headers: { 'Content-Type': own ? 'application/wasm' : 'text/html' } });
    if (url.endsWith('node.json')) return new Response(JSON.stringify(node), { headers: { 'Content-Type': 'application/json' } });
    return new Response('', { status: 404 });
  }));
}
afterEach(() => vi.unstubAllGlobals());

describe('kube.wasm of the in-tab Cozystack', () => {
  it('prefers the platform\'s own kube.wasm', async () => {
    serve(true);
    expect(await kubeSource()).toEqual({ wasmUrl: `${ASSETS}kube.wasm`, wasmExecUrl: `${ASSETS}wasm_exec.js` });
  });
  it('falls back to the published node when the platform has none', async () => {
    serve(false);
    const s = await kubeSource();
    expect(s.wasmObject).toEqual({ base: 'https://damn.academy/rv64/node/objects/', sha256: 'abc', bytes: 1, encoding: 'zstd' });
  });
});
