// The tenant clusters' kube.wasm under Node for the lab end-to-end tests. In
// the browser each tenant API server runs in a dedicated Worker
// (tenantk8s/runtime.ts) because kube.wasm keeps Go globals per realm; here
// the same worker module (runtime.worker.ts), bundled with rolldown, runs in
// a node:worker_threads Worker with a `self` that forwards to parentPort.

import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { Kube } from '../src/engine/cozystack-kw/client';
import type { RuntimeFactory, TenantRuntime } from '../src/engine/cozystack-kw/tenantk8s/runtime';
import type { ClusterState } from '../src/engine/kube-wasm/loader';

let bundled: string | undefined;

async function workerFile(): Promise<string> {
  if (bundled) return bundled;
  const { rolldown } = await import('rolldown');
  const input = fileURLToPath(new URL('../src/engine/cozystack-kw/tenantk8s/runtime.worker.ts', import.meta.url));
  const bundle = await rolldown({ input, platform: 'node', logLevel: 'silent' });
  const { output } = await bundle.generate({ format: 'esm' });
  const banner = "import { parentPort as __port } from 'node:worker_threads';\nglobalThis.self = globalThis;\nglobalThis.postMessage = (m) => __port.postMessage(m);\n__port.on('message', (data) => globalThis.onmessage({ data }));\n";
  bundled = join(tmpdir(), `cozystack-tenant-worker-${process.pid}.mjs`);
  writeFileSync(bundled, banner + output[0].code);
  return bundled;
}

/** A RuntimeFactory for configureTenantRuntime: one worker thread per tenant cluster. */
export async function nodeTenantRuntime(dir: string, module: WebAssembly.Module): Promise<RuntimeFactory> {
  const file = await workerFile();
  const wasmExecUrl = pathToFileURL(join(dir, 'wasm_exec.js')).href;
  return async (state?: ClusterState): Promise<TenantRuntime> => {
    const worker = new Worker(file, { resourceLimits: { maxOldGenerationSizeMb: 1024 } });
    let sequence = 0;
    let stopped = false;
    const pending = new Map<number, { resolve(v: any): void; reject(e: Error): void }>();
    const fail = (e: Error) => { for (const p of pending.values()) p.reject(e); pending.clear(); };
    worker.on('error', (e) => fail(e instanceof Error ? e : new Error(String(e))));
    worker.on('message', (data: { id: number; result?: unknown; error?: string }) => {
      const p = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) p?.reject(new Error(data.error)); else p?.resolve(data.result);
    });
    worker.unref();
    const call = (method: string, ...args: unknown[]): Promise<any> => new Promise((resolve, reject) => {
      if (stopped) { reject(new Error('tenant runtime stopped')); return; }
      const id = ++sequence; pending.set(id, { resolve, reject }); worker.postMessage({ id, method, args });
    });
    const stop = () => { stopped = true; void worker.terminate(); fail(new Error('tenant runtime stopped')); };
    try {
      await call('start', { wasmUrl: '', wasmModule: module, wasmExecUrl, env: { GOGC: '50', GOMEMLIMIT: '256MiB' } }, state);
      return {
        client: new Kube(async (path, init) => {
          const r = await call('request', path, init);
          return new Response(r.body, { status: r.status, headers: r.headers });
        }),
        kubectl: (args, stdin) => call('kubectl', args, stdin),
        save: () => call('save'), memory: () => call('memory'), stop,
      };
    } catch (e) { stop(); throw e; }
  };
}
