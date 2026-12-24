// A dedicated realm isolates Go globals, filesystem, fake TCP and etcd.
// tools/kube-wasm/src/cluster.go uses process-global Kubernetes registries.
import { loadKubeWasm, type Loaded, type LoadOptions } from '../../kube-wasm/loader';
import { httpRequest } from '../http';
import { guarded } from '../gowasm';
import { TENANT_CONTROLLER_MANAGER_ARGS } from './kcm-args';

let loaded: Loaded;
let queue = Promise.resolve();
self.onmessage = (event: MessageEvent) => {
  const { id, method, args } = event.data;
  // kubectl has process-global flags; serialize calls, including startup.
  const run = async () => {
    try {
      let result: unknown;
      if (method === 'start') {
        const options = args[0] as LoadOptions;
        await import(/* @vite-ignore */ options.wasmExecUrl);
        loaded = await loadKubeWasm({ ...options, onOutput: () => {} });
        await loaded.api.start({ apiserverArgs: ['--watch-cache=false'], controllerManagerArgs: TENANT_CONTROLLER_MANAGER_ARGS, restore: args[1] });
        await loaded.api.ready();
        result = { bytes: loaded.wasmMemoryBytes(), go: loaded.api.memStats(), timings: loaded.api.timings() };
      } else if (method === 'request') {
        const response = await httpRequest((data, close) => guarded(loaded.api.connect('127.0.0.1:8080', (b) => queueMicrotask(() => data(b)), (e) => queueMicrotask(() => close(e)))), args[0], args[1]);
        result = { status: response.status, body: await response.text(), headers: [...response.headers] };
      } else if (method === 'kubectl') result = await loaded.api.kubectl(args[0], args[1]);
      else if (method === 'save') result = await loaded.api.saveState();
      else if (method === 'memory') result = { bytes: loaded.wasmMemoryBytes(), go: loaded.api.memStats() };
      else throw new Error(`unknown runtime method ${method}`);
      self.postMessage({ id, result });
    } catch (e) { self.postMessage({ id, error: String(e) }); }
  };
  if (method === 'kubectl' || method === 'start') queue = queue.then(run);
  else void run();
};
