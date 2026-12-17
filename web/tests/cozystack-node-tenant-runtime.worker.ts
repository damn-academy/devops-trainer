// The tenant cluster's kube.wasm in a Node worker thread, for the end-to-end
// tests of the Cozystack labs: the same protocol as
// src/engine/cozystack-kw/tenantk8s/runtime.worker.ts (a browser Worker),
// which Node does not have. A worker thread gives the second kube.wasm its
// own Go globals, filesystem and fake network.
import { parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadKubeWasm, type Loaded } from '../src/engine/kube-wasm/loader';
import { httpRequest } from '../src/engine/cozystack-kw/http';
import { guarded } from '../src/engine/cozystack-kw/gowasm';

const { dir } = workerData as { dir: string };
let loaded: Loaded;
let queue = Promise.resolve();
parentPort!.on('message', ({ id, method, args }: { id: number; method: string; args: unknown[] }) => {
  const run = async () => {
    try {
      let result: unknown;
      if (method === 'start') {
        vm.runInThisContext(readFileSync(`${dir}/wasm_exec.js`, 'utf8'));
        const env = args[0] as Record<string, string>;
        loaded = await loadKubeWasm({ wasmUrl: '', wasmExecUrl: '', wasmModule: await WebAssembly.compile(readFileSync(`${dir}/kube.wasm`)), env, onOutput: () => {} });
        await loaded.api.start({ apiserverArgs: ['--watch-cache=false'], restore: args[1] as never });
        await loaded.api.ready();
        result = { bytes: loaded.wasmMemoryBytes() };
      } else if (method === 'request') {
        const [path, init] = args as [string, Parameters<typeof httpRequest>[2]];
        const response = await httpRequest((data, close) => guarded(loaded.api.connect('127.0.0.1:8080', (b) => queueMicrotask(() => data(b)), (e) => queueMicrotask(() => close(e)))), path, init);
        result = { status: response.status, body: await response.text(), headers: [...response.headers] };
      } else if (method === 'kubectl') result = await loaded.api.kubectl(args[0] as string[], args[1] as string | undefined);
      else if (method === 'save') result = await loaded.api.saveState();
      else if (method === 'memory') result = { bytes: loaded.wasmMemoryBytes(), go: loaded.api.memStats() };
      else throw new Error(`unknown runtime method ${method}`);
      parentPort!.postMessage({ id, result });
    } catch (e) { parentPort!.postMessage({ id, error: String(e) }); }
  };
  if (method === 'kubectl' || method === 'start') queue = queue.then(run);
  else void run();
});
