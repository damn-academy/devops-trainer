// Loads one version's control plane into the page and adapts it to
// TimeMachineRuntime. A Go program installs its API as a global
// (kubeTM or kubeWasm) and keeps package state in it, so a page (or an
// iframe) holds one runtime: loading a second version needs a new page.
// The wasm is fetched only when the learner starts the sandbox, and the
// object store keeps it in Cache Storage (rv64/objects.ts).

import { createMemFs, type MemFs } from '../kube-wasm/memfs';
import { fetchObject } from '../rv64/objects';
import { eraOf, servedApiVersions, versionById } from '../../blocks/time-machine/data/versions';
import type { KubeWasm } from '../kube-wasm/loader';
import type { KubeTMGlobal, RuntimeInfo, StartOptions, TimeMachineRuntime } from './types';
import type { WasmSource } from './manifest';

/** The learner's kubeconfig for the v1.37 engine (kube.wasm reads no default). */
export const KUBECONFIG = '/root/.kube/config';
const KUBECONFIG_TEXT = `apiVersion: v1
kind: Config
clusters:
- name: tm
  cluster:
    server: http://127.0.0.1:8080
users:
- name: admin
  user: {}
contexts:
- name: tm
  context:
    cluster: tm
    user: admin
current-context: tm
`;

interface GoRuntime {
  argv: string[];
  env: Record<string, string>;
  importObject: WebAssembly.Imports;
  run(instance: WebAssembly.Instance): Promise<void>;
}

type Globals = typeof globalThis & {
  Go?: new () => GoRuntime;
  fs?: unknown;
  kubeTM?: KubeTMGlobal;
  kubeWasm?: KubeWasm;
  __kubeTMLoaded?: () => void;
  __kubeWasmLoaded?: () => void;
  __tmRuntime?: TimeMachineRuntime;
};

/** The version whose control plane this page already holds, if any. */
export function loadedVersion(): string | undefined {
  const g = globalThis as Globals;
  if (g.__tmRuntime) return g.__tmRuntime.version;
  if (g.kubeWasm || g.kubeTM) return 'other';
  return undefined;
}

/** What the version data says about a version, for fields a build does not report. */
export function defaultInfo(version: string): RuntimeInfo {
  const v = versionById(version);
  const era = v?.era ?? eraOf(version);
  const clis = v?.clis ?? (era === 'A' ? ['kubecfg'] : ['kubectl']);
  return {
    cli: clis[0],
    clis,
    storage: era === 'D' ? 'etcd3' : 'etcd2',
    apiVersions: v ? servedApiVersions(v.id) : [],
    era,
    apiserver: '127.0.0.1:8080',
    etcd: era === 'D' ? undefined : '127.0.0.1:4001',
    kubeletPort: 10250,
  };
}

/** Wraps an installed kubeTM as a TimeMachineRuntime. */
export function adaptKubeTM(version: string, k: KubeTMGlobal, memfs: MemFs, timings: TimeMachineRuntime['timings']): TimeMachineRuntime {
  let started: Promise<void> | undefined;
  return {
    version,
    api: 'kubeTM',
    info: () => ({ ...defaultInfo(version), ...(k.info?.() ?? {}) }),
    // A page that comes back to the sandbox finds the control plane already running.
    start: (o) => (started ??= k.start(o)),
    ready: () => k.ready(),
    cli: (args, stdin, tool) => k.cli(args, stdin, tool ?? defaultInfo(version).cli),
    connect: (a, d, c) => k.connect(a, d, c),
    listen: (a, c) => k.listen(a, c),
    memfs,
    timings,
  };
}

/** Wraps kube.wasm (the v1.37 engine of tools/kube-wasm) as a TimeMachineRuntime. */
export function adaptKubeWasm(version: string, k: KubeWasm, memfs: MemFs, timings: TimeMachineRuntime['timings']): TimeMachineRuntime {
  let started: Promise<void> | undefined;
  return {
    version,
    api: 'kubeWasm',
    info: () => ({ ...defaultInfo(version), cli: 'kubectl', clis: ['kubectl'], storage: 'etcd3', era: 'D', etcd: undefined }),
    start(o: StartOptions = {}) {
      memfs.writeFile(KUBECONFIG, KUBECONFIG_TEXT);
      return (started ??= k.start({ controllers: o.controllers ?? true, scheduler: o.scheduler ?? true }));
    },
    ready: () => k.ready(),
    cli(args, stdin) {
      const has = args.some((a) => a === '--kubeconfig' || a.startsWith('--kubeconfig='));
      return k.kubectl(has ? args : [`--kubeconfig=${KUBECONFIG}`, ...args], stdin);
    },
    connect: (a, d, c) => k.connect(a, d, c),
    listen: (a, c) => k.listen(a, c),
    memfs,
    timings,
  };
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`cannot load ${src}`));
    document.head.appendChild(s);
  });
}

export interface LoadOptions {
  source: WasmSource;
  /** Go process output (fd 1, 2), line by line. */
  onOutput?: (fd: number, text: string) => void;
  /** Extra Go environment, e.g. GOGC. */
  env?: Record<string, string>;
  /** The loading phase now: 'wasm_exec', 'download', 'init'. */
  onProgress?: (part: string) => void;
  /** An already compiled module (tests under Node). */
  module?: WebAssembly.Module;
}

async function compile(o: LoadOptions): Promise<WebAssembly.Module> {
  if (o.module) return o.module;
  const s = o.source;
  if (s.kind === 'url') return WebAssembly.compileStreaming(fetch(s.wasmUrl));
  const bytes = await fetchObject(s.base, s.wasm, { encoding: s.encoding, cache: true });
  return WebAssembly.compile(bytes as Uint8Array<ArrayBuffer>);
}

/** Loads `version` into this page; rejects when the page already holds a control plane. */
export async function loadRuntime(version: string, o: LoadOptions): Promise<TimeMachineRuntime> {
  const g = globalThis as Globals;
  if (g.__tmRuntime?.version === version) return g.__tmRuntime;
  if (loadedVersion()) throw new Error('this page already runs a control plane; open the version in a new page');
  const out = o.onOutput ?? ((fd: number, text: string) => (fd === 2 ? console.warn : console.log)(text));
  const memfs = createMemFs(out);
  g.fs = memfs.fs;
  const isNode = typeof process !== 'undefined' && !!process.versions?.node;
  if (!isNode) (g as unknown as { process: unknown }).process = {
    getuid: () => 0, getgid: () => 0, geteuid: () => 0, getegid: () => 0,
    getgroups: () => [0], pid: 1, ppid: 0, umask: () => 0o022,
    cwd: () => '/',
    chdir: () => { throw Object.assign(new Error('ENOSYS'), { code: 'ENOSYS' }); },
  };
  o.onProgress?.('wasm_exec');
  if (!g.Go) await loadScript(o.source.wasmExecUrl);
  const go = new g.Go!();
  go.argv = [`tm-${version}`];
  go.env = { HOME: '/root', USER: 'root', PATH: '/usr/bin', ...o.env };
  const t0 = performance.now();
  o.onProgress?.('download');
  const module = await compile(o);
  const t1 = performance.now();
  o.onProgress?.('init');
  const instance = await WebAssembly.instantiate(module, go.importObject);
  const installed = new Promise<void>((resolve) => {
    g.__kubeTMLoaded = resolve;
    g.__kubeWasmLoaded = resolve;
    // A build that installs its global without calling a hook is found by polling.
    const poll = setInterval(() => { if (g.kubeTM || g.kubeWasm) { clearInterval(poll); resolve(); } }, 20);
  });
  go.run(instance).then(
    () => out(2, `tm-${version}: Go program exited`),
    (e: unknown) => out(2, `tm-${version}: Go program failed: ${String(e)}`),
  );
  await installed;
  const timings = { compileMs: t1 - t0, initMs: performance.now() - t1 };
  const rt = g.kubeTM ? adaptKubeTM(version, g.kubeTM, memfs, timings) : adaptKubeWasm(version, g.kubeWasm!, memfs, timings);
  g.__tmRuntime = rt;
  return rt;
}

