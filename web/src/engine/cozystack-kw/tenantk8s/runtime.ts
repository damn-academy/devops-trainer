import { Kube } from '../client';
import type { ClusterState, KubectlResult, LoadOptions } from '../../kube-wasm/loader';
export interface TenantRuntime {
  client: Kube;
  kubectl(args: string[], stdin?: string): Promise<KubectlResult>;
  save(): Promise<ClusterState>;
  memory(): Promise<unknown>;
  stop(): void;
}
export type RuntimeFactory = (state?: ClusterState) => Promise<TenantRuntime>;
let factory: RuntimeFactory | undefined;
export function configureTenantRuntime(next: RuntimeFactory): void { factory = next; }
export function createTenantRuntime(state?: ClusterState): Promise<TenantRuntime> {
  if (!factory) throw new Error('tenant Kubernetes runtime is not configured');
  return factory(state);
}
export async function workerRuntime(options: LoadOptions, state?: ClusterState): Promise<TenantRuntime> {
  const worker = new Worker(new URL('./runtime.worker.ts', import.meta.url), { type: 'module' });
  let sequence = 0;
  let stopped = false;
  const pending = new Map<number, { resolve(v: any): void; reject(e: Error): void }>();
  const fail = (e: Error) => { for (const p of pending.values()) p.reject(e); pending.clear(); };
  worker.onerror = (e) => fail(new Error(e.message));
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) p?.reject(new Error(data.error)); else p?.resolve(data.result);
  };
  const call = (method: string, ...args: unknown[]): Promise<any> => new Promise((resolve, reject) => {
    if (stopped) { reject(new Error('tenant runtime stopped')); return; }
    const id = ++sequence; pending.set(id, { resolve, reject }); worker.postMessage({ id, method, args });
  });
  const stop = () => { stopped = true; worker.terminate(); fail(new Error('tenant runtime stopped')); };
  try {
    // Functions (wasmObject.read) cannot cross a worker boundary.
    const transferable = { ...options, wasmUrl: new URL(options.wasmUrl, location.href).href, wasmExecUrl: new URL(options.wasmExecUrl, location.href).href, wasmObject: options.wasmObject ? { ...options.wasmObject, read: undefined } : undefined };
    await call('start', transferable, state);
    return {
      client: new Kube(async (path, init) => {
        const r = await call('request', path, init);
        return new Response(r.body, { status: r.status, headers: r.headers });
      }),
      kubectl: (args, stdin) => call('kubectl', args, stdin),
      save: () => call('save'), memory: () => call('memory'), stop,
    };
  } catch (e) { stop(); throw e; }
}
