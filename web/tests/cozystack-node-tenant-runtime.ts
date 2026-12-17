// Under Node the tab's tenant-cluster runtime (a browser Worker) is replaced
// by a worker thread running cozystack-node-tenant-runtime.worker.ts, bundled
// once with rolldown (Node cannot load the TypeScript sources in a thread).
// Call after bootCozystack: it overrides the factory the platform configured.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { Kube } from '../src/engine/cozystack-kw/client';
import { configureTenantRuntime, type TenantRuntime } from '../src/engine/cozystack-kw/tenantk8s/runtime';

export async function useNodeTenantRuntime(dir: string): Promise<void> {
  const { build } = await import('rolldown');
  const out = mkdtempSync(join(tmpdir(), 'tenant-runtime-'));
  const result = await build({ input: new URL('./cozystack-node-tenant-runtime.worker.ts', import.meta.url).pathname, platform: 'node', write: false, output: { format: 'esm' } });
  const file = join(out, 'worker.mjs');
  writeFileSync(file, result.output[0].code);
  configureTenantRuntime(async (state) => {
    const worker = new Worker(file, { workerData: { dir }, resourceLimits: { maxOldGenerationSizeMb: 1024 } });
    let sequence = 0;
    let stopped = false;
    const pending = new Map<number, { resolve(v: unknown): void; reject(e: Error): void }>();
    const fail = (e: Error) => { for (const p of pending.values()) p.reject(e); pending.clear(); };
    worker.on('error', (e: Error) => fail(e));
    worker.on('message', (data: { id: number; result?: unknown; error?: string }) => {
      const p = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) p?.reject(new Error(data.error)); else p?.resolve(data.result);
    });
    const call = <T>(method: string, ...args: unknown[]): Promise<T> => new Promise((resolve, reject) => {
      if (stopped) { reject(new Error('tenant runtime stopped')); return; }
      const id = ++sequence;
      pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      worker.postMessage({ id, method, args });
    });
    const stop = () => { stopped = true; void worker.terminate(); fail(new Error('tenant runtime stopped')); };
    await call('start', { GOGC: '50', GOMEMLIMIT: '256MiB' }, state);
    const runtime: TenantRuntime = {
      client: new Kube(async (path, init) => {
        const r = await call<{ body: string; status: number; headers: [string, string][] }>('request', path, init && { method: init.method, body: init.body, headers: init.headers instanceof Headers ? Object.fromEntries(init.headers) : init.headers });
        return new Response(r.status === 204 || r.status === 304 ? null : r.body, { status: r.status, headers: r.headers });
      }),
      kubectl: (args, stdin) => call('kubectl', args, stdin),
      save: () => call('save'), memory: () => call('memory'), stop,
    };
    return runtime;
  });
}
