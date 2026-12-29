// Loads cozy.wasm (the real cozystack-api built for GOOS=js, see
// tools/cozy-wasm) as a second Go program in the tab, after kube.wasm: it
// shares kube.wasm's wasm_exec.js runtime class (globalThis.Go), the
// in-memory file system (globalThis.fs) and the process stub, and installs
// globalThis.cozyWasm.

import type { BridgeConn } from '../kube-wasm/loader';

export interface CozyWasm {
  /** Helm loader/chartutil/engine; lookup reads the tab's API through port 6080. */
  renderChart(request: string): Promise<string>;
  /** Writes the front-proxy CA and client and the cozystack-api serving certificate into dir. */
  writePKI(dir: string): Promise<void>;
  /** Starts cozystack-api with these flags (in the background). */
  start(args: string[]): Promise<void>;
  /** Resolves when cozystack-api answers /readyz; phase timings in ms. */
  ready(): Promise<Record<string, number>>;
  exitCode(): number | null;
  connect(addr: string, onData: (b: Uint8Array) => void, onClose: (err?: string) => void): BridgeConn;
  listen(addr: string, onConn: (c: BridgeConn & { start(onData: (b: Uint8Array) => void, onClose: (err?: string) => void): void }) => void): string | null;
  memStats(): { heapAlloc: number; heapSys: number; sys: number; numGC: number; goroutines: number };
}

interface GoRuntime {
  argv: string[];
  env: Record<string, string>;
  importObject: WebAssembly.Imports;
  run(instance: WebAssembly.Instance): Promise<void>;
}

type G = typeof globalThis & { Go?: new () => GoRuntime; cozyWasm?: CozyWasm; __cozyWasmLoaded?: () => void };

export interface LoadedCozy {
  api: CozyWasm;
  /**
   * Ends this Go program the way its process would end: no timer of its
   * runtime fires again and no call reaches it any more. Close every byte
   * pipe to it first; a late call into it throws "Go program has already
   * exited".
   */
  kill(): void;
  wasmMemoryBytes(): number;
  timings: { compileMs: number; initMs: number };
}

/** source: a compiled module, or a URL to fetch and compile while it downloads. */
export async function loadCozyWasm(source: WebAssembly.Module | string, o: { env?: Record<string, string>; onOutput?: (fd: number, text: string) => void; replace?: boolean } = {}): Promise<LoadedCozy> {
  const g = globalThis as G;
  if (!g.Go) throw new Error('load kube.wasm first: cozy.wasm uses its wasm_exec.js runtime');
  // replace: a new cozystack-api process next to the running one (a rollout of its Deployment, platform.ts).
  if (g.cozyWasm && !o.replace) throw new Error('cozy.wasm is already loaded in this tab');
  const go = new g.Go();
  go.argv = ['cozystack-api'];
  go.env = { HOME: '/root', USER: 'root', PATH: '/usr/bin', KUBECONFIG: '/etc/cozy/kubeconfig', ...o.env };
  const t0 = performance.now();
  const module = typeof source === 'string' ? await WebAssembly.compileStreaming(fetch(source)) : source;
  const t1 = performance.now();
  const instance = await WebAssembly.instantiate(module, go.importObject);
  const loaded = new Promise<void>((resolve) => { g.__cozyWasmLoaded = resolve; });
  const out = o.onOutput ?? ((fd: number, text: string) => (fd === 2 ? console.warn : console.log)(text));
  let killed = false;
  go.run(instance).then(() => { if (!killed) out(2, 'cozy.wasm: Go program exited'); }, (e: unknown) => out(2, `cozy.wasm: Go program failed: ${String(e)}`));
  await loaded;
  const mem = instance.exports.mem as WebAssembly.Memory;
  const api = g.cozyWasm!;
  const runtime = go as GoRuntime & { exited?: boolean; _scheduledTimeouts?: Map<number, ReturnType<typeof setTimeout>>; _resolveExitPromise?: () => void };
  return {
    api, wasmMemoryBytes: () => mem.buffer.byteLength, timings: { compileMs: t1 - t0, initMs: performance.now() - t1 },
    kill() {
      killed = true;
      // wasm_exec.js: an exited program schedules nothing and resumes never; its exit promise settles.
      runtime.exited = true;
      for (const id of runtime._scheduledTimeouts?.values() ?? []) clearTimeout(id);
      runtime._scheduledTimeouts?.clear();
      runtime._resolveExitPromise?.();
    },
  };
}

/**
 * A bridge whose methods may be called again after close: the Go side
 * releases its functions on close, and a late write or a second close from a
 * stream that ends twice would otherwise throw "call to released function".
 */
export function guarded<T extends BridgeConn>(c: T): T {
  let open = true;
  return Object.assign(Object.create(c) as T, {
    write: (b: Uint8Array) => { if (open) c.write(b); },
    end: () => { if (open) c.end(); },
    close: () => { if (open) { open = false; c.close(); } },
  });
}

type Accepted = BridgeConn & { start(onData: (b: Uint8Array) => void, onClose: (err?: string) => void): void };
type Connect = (addr: string, onData: (b: Uint8Array) => void, onClose: (err?: string) => void) => BridgeConn;

/**
 * Serves `listenAddr` inside one Go program and forwards each connection to
 * `targetAddr` inside another. Bytes are handed over in a microtask, never
 * synchronously from inside the other program's callback.
 */
export interface Pipe {
  /** Closes every connection open through the pipe now (new ones are still accepted). */
  closeAll(): void;
  /**
   * Closes every open connection and every one accepted from now on. Used
   * before the program behind the pipe is killed: a connection it opens in
   * its last moments would otherwise receive bytes after it exited, and
   * wasm_exec.js throws "Go program has already exited" on such a write.
   */
  stop(): void;
}

export function pipeListener(listen: (addr: string, onConn: (c: Accepted) => void) => string | null, listenAddr: string, connect: Connect, targetAddr: string): Pipe {
  const open = new Set<() => void>();
  let stopped = false;
  const err = listen(listenAddr, (raw) => {
    const accepted = guarded(raw);
    if (stopped) { queueMicrotask(() => accepted.close()); return; }
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      open.delete(close);
      queueMicrotask(() => { accepted.close(); far.close(); });
    };
    open.add(close);
    const far = guarded(connect(targetAddr, (b) => queueMicrotask(() => { if (!closed) accepted.write(b); }), () => close()));
    raw.start((b) => queueMicrotask(() => { if (!closed) far.write(b); }), () => close());
  });
  if (err) throw new Error(`listen ${listenAddr}: ${err}`);
  const closeAll = () => { for (const close of [...open]) close(); };
  return { closeAll, stop() { stopped = true; closeAll(); } };
}
