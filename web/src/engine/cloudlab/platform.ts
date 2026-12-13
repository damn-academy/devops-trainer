// The Cloud-90 lab in one tab: kube.wasm (the real kube-apiserver,
// kube-controller-manager, kube-scheduler and etcd) with three virtual nodes,
// and the Lab contract (types.ts) the modules build on: a command and fact
// registry, an in-tab service network that routes Service names, ClusterIPs
// and pod IPs to JavaScript handlers through the real EndpointSlices, and
// APIService backends written in JavaScript behind the real aggregator.
// No cozy.wasm and no RISC-V machine.

import { loadKubeWasm, type KubeWasm, type KubectlResult, type LoadOptions, type Loaded } from '../kube-wasm/loader';
import { guarded } from '../cozystack-kw/gowasm';
import { httpRequest, type RequestInitLite } from '../cozystack-kw/http';
import { ApiError, Kube, type Obj } from '../cozystack-kw/client';
import { NODES, startNodes, type NodeSim } from '../cozystack-kw/nodes';
import { makeIdentity, tlsServer, type ServerIdentity } from './tls';
import { httpServer } from './httpserve';
import type { Command, Lab, ServiceHandler } from './types';

export interface BootLabOptions {
  kube: Omit<LoadOptions, 'onOutput'>;
  onMark?: (name: string, ms: number) => void;
  /** Lines for the events/log pane (also gets lab.log). */
  onLog?: (line: string) => void;
  /** Size of each node; the lab's default is small (2 CPU, 4 GiB) so a load fills the cluster. */
  nodeCapacity?: { cpu: string; memory: string; pods?: string };
  /** Start the modules (cnpg, gitops, app) found next to this file. Default true. */
  modules?: boolean;
}

export interface HomeFs { list(): string[]; read(name: string): string | undefined; write(name: string, text: string): void; remove(name: string): void }

export interface CommandEntry { fn: Command; help: string }

export interface LabTab extends Lab {
  kubeWasm: KubeWasm;
  loaded: Loaded;
  marks: Record<string, number>;
  commands: Map<string, CommandEntry>;
  kubectl(args: string[], stdin?: string): Promise<KubectlResult>;
  /** All facts: the platform's own (kube objects) and every module's, by provider name. */
  allFacts(): Promise<Record<string, Record<string, unknown>>>;
  /** Subscribe to the log (lab.log and cluster events). */
  onLog(fn: (line: string) => void): () => void;
  /** Files of the learner's home directory, mirrored into kube.wasm's file system so kubectl -f finds them. */
  files: HomeFs;
  /** The learner's home file system when a module provides one (gitops: ls, cat, cd, git); paths resolve against its cwd. */
  homeFs?: HomeFs & { cwd(): string };
  /** Modules that started, and those that failed with their error. */
  modules: { started: string[]; failed: Record<string, string> };
  memory(): { goHeapMB: number; wasmMB: number; jsHeapMB?: number };
  stop(): void;
}

/** The home directory inside kube.wasm (kubectl's working directory is /). */
export const HOME = '/';

interface Route { match: { namespace: string; service?: string; podLabel?: Record<string, string> }; fn: ServiceHandler }

const matches = (labels: Record<string, string> | undefined, want: Record<string, string>) => Object.entries(want).every(([k, v]) => labels?.[k] === v);

export class NetError extends Error {
  constructor(readonly code: 'resolve' | 'refused' | 'timeout' | 'unreachable', message: string) {
    super(message);
  }
}

export async function bootLab(o: BootLabOptions): Promise<LabTab> {
  const t0 = performance.now();
  const marks: Record<string, number> = {};
  const mark = (name: string) => {
    marks[name] = Math.round(performance.now() - t0);
    o.onMark?.(name, marks[name]);
  };
  const listeners = new Set<(l: string) => void>();
  if (o.onLog) listeners.add(o.onLog);
  const log = (line: string) => { for (const f of listeners) f(line); };
  const goOut = (fd: number, text: string) => { if (fd === 2 && /^F\d{4}|panic|fatal|exited/.test(text)) log(`kube.wasm: ${text}`); };

  const loaded = await loadKubeWasm({ ...o.kube, onOutput: goOut });
  mark('kube.wasm loaded');
  const kw = loaded.api;
  await kw.start({
    // Node failures become visible within a minute, as the lab's timings expect.
    controllerManagerArgs: ['--node-monitor-grace-period=20s', '--horizontal-pod-autoscaler-sync-period=5s', '--horizontal-pod-autoscaler-downscale-stabilization=30s'],
  });
  await kw.ready();
  mark('kube-apiserver ready');

  const dialKube = (onData: (b: Uint8Array) => void, onClose: (e?: string) => void) => guarded(kw.connect('127.0.0.1:8080', (b) => queueMicrotask(() => onData(b)), (e) => queueMicrotask(() => onClose(e))));
  const fetchKube = (path: string, init: RequestInitLite = {}) => httpRequest(dialKube, path, init);
  const kube = new Kube((path, init) => fetchKube(path, init));
  const kubectl = (args: string[], stdin?: string) => kw.kubectl(args, stdin);

  await kube.ensure('/apis/storage.k8s.io/v1/storageclasses', { apiVersion: 'storage.k8s.io/v1', kind: 'StorageClass', metadata: { name: 'local', annotations: { 'storageclass.kubernetes.io/is-default-class': 'true' } }, provisioner: 'local.csi.lab', volumeBindingMode: 'WaitForFirstConsumer', allowVolumeExpansion: true });
  // Pods stay Pending and Terminating for a moment, so a learner's watch shows both states.
  const rawNodes = await startNodes(kube, log, { startMs: 1500, graceMs: 2000 });
  const cap = o.nodeCapacity ?? { cpu: '2', memory: '4Gi', pods: '110' };
  const size = async (name: string) => {
    const r = { cpu: cap.cpu, memory: cap.memory, pods: cap.pods ?? '110' };
    await kube.merge(`/api/v1/nodes/${name}/status`, { status: { capacity: r, allocatable: r } }).catch((e) => log(`node ${name}: ${String(e)}`));
  };
  for (const n of NODES) await size(n.name);
  // recover() reports the node's full status again; keep the lab's size.
  const nodes: NodeSim = { ...rawNodes, async recover(name) { await rawNodes.recover(name); await size(name); } };
  mark('three nodes registered');

  // ── Caches for the service network ─────────────────────────────────────
  const services = new Map<string, Obj>(); // ns/name
  const slices = new Map<string, Obj>(); // ns/sliceName
  const pods = new Map<string, Obj>(); // ns/name
  const deleted: { ns: string; name: string; owner: string; labels: Record<string, string>; at: number }[] = [];
  const key = (x: Obj) => `${x.metadata.namespace}/${x.metadata.name}`;
  const keep = (m: Map<string, Obj>) => (type: string, x: Obj) => { if (type === 'DELETED') m.delete(key(x)); else m.set(key(x), x); };
  const stops: (() => void)[] = [
    kube.informer('/api/v1/services', keep(services)),
    kube.informer('/apis/discovery.k8s.io/v1/endpointslices', keep(slices)),
    kube.informer('/api/v1/pods', (type, p) => {
      keep(pods)(type, p);
      if (type === 'DELETED') deleted.push({ ns: p.metadata.namespace, name: p.metadata.name, owner: p.metadata.ownerReferences?.[0]?.kind ?? '', labels: p.metadata.labels ?? {}, at: Date.now() });
    }),
  ];

  // Cluster events into the log pane, from boot on.
  const bootAt = Date.now() - 5000;
  const seenEvents = new Set<string>();
  stops.push(kube.informer('/api/v1/events', (type, e) => {
    if (type === 'DELETED') return;
    const at = Date.parse(e.lastTimestamp ?? e.eventTime ?? e.metadata?.creationTimestamp ?? '') || Date.now();
    const id = `${e.metadata.uid}/${e.count ?? 1}`;
    if (at < bootAt || seenEvents.has(id)) return;
    seenEvents.add(id);
    const obj = e.involvedObject ?? {};
    const color = e.type === 'Warning' ? '\x1b[33m' : '\x1b[36m';
    log(`${color}${e.reason}\x1b[0m ${(obj.kind ?? '').toLowerCase()}/${obj.name ?? ''}${obj.namespace ? ` -n ${obj.namespace}` : ''}: ${e.message ?? ''}`);
  }));

  const routes = new Set<Route>();
  const rr = new Map<string, number>();

  const resolveHost = (host: string): { svc?: Obj; pod?: Obj; ns?: string; name?: string } => {
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      for (const s of services.values()) if (s.spec?.clusterIP === host) return { svc: s };
      for (const p of pods.values()) if (p.status?.podIP === host && !p.metadata.deletionTimestamp) return { pod: p };
      return {};
    }
    const parts = host.replace(/\.$/, '').split('.');
    const short = parts.length >= 3 && parts[2] === 'svc' ? parts.slice(0, 2) : parts.length === 2 ? parts : parts.length === 1 ? [parts[0], 'default'] : null;
    if (!short) return {};
    const [name, ns] = short;
    return { svc: services.get(`${ns}/${name}`), ns, name };
  };

  const readyEndpoints = (svc: Obj): { ip: string; pod?: Obj; node?: string }[] => {
    const out: { ip: string; pod?: Obj; node?: string }[] = [];
    for (const s of slices.values()) {
      if (s.metadata.namespace !== svc.metadata.namespace || s.metadata.labels?.['kubernetes.io/service-name'] !== svc.metadata.name) continue;
      for (const ep of s.endpoints ?? []) {
        if (ep.conditions?.ready === false) continue;
        const pod = ep.targetRef?.kind === 'Pod' ? pods.get(`${svc.metadata.namespace}/${ep.targetRef.name}`) : undefined;
        out.push({ ip: ep.addresses?.[0], pod, node: ep.nodeName ?? pod?.spec?.nodeName });
      }
    }
    return out;
  };

  const handlerFor = (ns: string, svcName: string | undefined, pod: Obj | undefined): ServiceHandler | undefined => {
    let byService: ServiceHandler | undefined;
    for (const r of routes) {
      if (r.match.namespace !== ns) continue;
      if (r.match.podLabel) {
        if (pod && matches(pod.metadata.labels, r.match.podLabel) && (!r.match.service || r.match.service === svcName)) return r.fn;
      } else if (r.match.service && r.match.service === svcName) byService = r.fn;
    }
    return byService;
  };

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function labFetch(url: string, init?: RequestInit): Promise<Response> {
    const u = new URL(/^[a-z]+:\/\//.test(url) ? url : `http://${url}`);
    const host = u.hostname;
    const r = resolveHost(host);
    let pod = r.pod;
    let svcName = r.svc?.metadata.name ?? r.name;
    const ns = r.svc?.metadata.namespace ?? pod?.metadata.namespace ?? r.ns;
    if (!r.svc && !pod) {
      // A JS service without a Service object (for example the in-tab git server).
      const fn = ns && svcName ? handlerFor(ns, svcName, undefined) : undefined;
      if (!fn) throw new NetError('resolve', `Could not resolve host: ${host}`);
      return call(fn, u, init, {});
    }
    if (r.svc) {
      const selector = r.svc.spec?.selector;
      if (selector && Object.keys(selector).length) {
        const eps = readyEndpoints(r.svc);
        if (!eps.length) throw new NetError('refused', `Failed to connect to ${host} port ${u.port || 80}: Connection refused (service ${ns}/${svcName} has no ready endpoints)`);
        const k = key(r.svc);
        const i = (rr.get(k) ?? 0) % eps.length;
        rr.set(k, i + 1);
        const ep = eps[i];
        if (ep.node && nodes.failed().includes(ep.node)) {
          await sleep(800);
          throw new NetError('timeout', `Failed to connect to ${host} port ${u.port || 80}: Connection timed out (endpoint ${ep.ip} on ${ep.node} does not answer)`);
        }
        pod = ep.pod;
      }
    } else if (pod) {
      if (nodes.failed().includes(pod.spec?.nodeName)) {
        await sleep(800);
        throw new NetError('timeout', `Failed to connect to ${host} port ${u.port || 80}: Connection timed out`);
      }
      // Which service fronts this pod, for service-only handlers.
      for (const s of services.values()) {
        const sel = s.spec?.selector;
        if (s.metadata.namespace === pod.metadata.namespace && sel && Object.keys(sel).length && matches(pod.metadata.labels, sel)) { svcName = s.metadata.name; break; }
      }
    }
    const fn = handlerFor(ns!, svcName, pod);
    if (!fn) throw new NetError('refused', `Failed to connect to ${host} port ${u.port || 80}: Connection refused (nothing listens there)`);
    return call(fn, u, init, { pod: pod?.metadata.name, node: pod?.spec?.nodeName, ip: pod?.status?.podIP });
  }

  async function call(fn: ServiceHandler, u: URL, init: RequestInit | undefined, via: { pod?: string; node?: string; ip?: string }): Promise<Response> {
    const req = new Request(u.href, init);
    const headers = new Headers(req.headers);
    if (via.pod) headers.set('X-Lab-Pod', via.pod);
    if (via.node) headers.set('X-Lab-Node', via.node);
    if (via.ip) headers.set('X-Lab-Pod-IP', via.ip);
    return fn(new Request(req, { headers }));
  }

  // ── Aggregated APIs served by JavaScript ────────────────────────────────
  let identity: Promise<ServerIdentity> | null = null;
  async function apiService(group: string, version: string, fn: ServiceHandler): Promise<void> {
    identity ??= makeIdentity();
    const id = await identity;
    const name = `lab-${group.replace(/[^a-z0-9]+/g, '-')}`.slice(0, 63).replace(/-$/, '');
    const ns = 'kube-system';
    let svc = await kube.getOr(`/api/v1/namespaces/${ns}/services/${name}`);
    svc ??= await kube.create(`/api/v1/namespaces/${ns}/services`, { apiVersion: 'v1', kind: 'Service', metadata: { name, namespace: ns }, spec: { ports: [{ port: 443, protocol: 'TCP', targetPort: 443 }] } });
    const ip: string = svc.spec.clusterIP;
    await kube.ensure(`/api/v1/namespaces/${ns}/endpoints`, { apiVersion: 'v1', kind: 'Endpoints', metadata: { name, namespace: ns }, subsets: [{ addresses: [{ ip }], ports: [{ port: 443, protocol: 'TCP' }] }] });
    const err = kw.listen(`${ip}:443`, (raw) => {
      const conn = guarded(raw);
      let closed = false;
      const close = () => { if (!closed) { closed = true; queueMicrotask(() => conn.close()); } };
      const tls = tlsServer(id, (b) => queueMicrotask(() => { if (!closed) conn.write(b); }), (b) => http.push(b), () => close());
      const http = httpServer(fn, (b) => tls.write(b), () => { tls.close(); setTimeout(close, 50); });
      raw.start((b) => tls.push(b), () => close());
    });
    if (err) throw new Error(`listen ${ip}:443: ${err}`);
    const apiName = `${version}.${group}`;
    const spec = { group, version, groupPriorityMinimum: 100, versionPriority: 100, insecureSkipTLSVerify: true, service: { name, namespace: ns, port: 443 } };
    const cur = await kube.getOr(`/apis/apiregistration.k8s.io/v1/apiservices/${apiName}`);
    if (cur) await kube.merge(`/apis/apiregistration.k8s.io/v1/apiservices/${apiName}`, { spec });
    else await kube.create('/apis/apiregistration.k8s.io/v1/apiservices', { apiVersion: 'apiregistration.k8s.io/v1', kind: 'APIService', metadata: { name: apiName }, spec });
    for (let i = 0; ; i++) {
      const a = await kube.get(`/apis/apiregistration.k8s.io/v1/apiservices/${apiName}`);
      const c = (a.status?.conditions ?? []).find((x: Obj) => x.type === 'Available');
      if (c?.status === 'True') break;
      if (i > 300) throw new Error(`APIService ${apiName} is not available: ${c?.reason ?? ''} ${c?.message ?? ''}`);
      await sleep(100);
    }
    log(`APIService ${apiName} is available (served in this tab)`);
  }

  // ── Registries ─────────────────────────────────────────────────────────
  const commands = new Map<string, CommandEntry>();
  const factProviders = new Map<string, () => Promise<Record<string, unknown>>>();
  const homeFiles = new Map<string, string>();
  const norm = (n: string) => n.replace(/^(~\/|\.\/|\/)/, '');
  // Until a module brings a home file system (gitops), the files live here.
  const files: LabTab['files'] = {
    list: () => (tab.homeFs ? tab.homeFs.list() : [...homeFiles.keys()].sort()),
    read: (n) => (tab.homeFs ? tab.homeFs.read(n) : homeFiles.get(norm(n))),
    write(n, text) {
      if (tab.homeFs) return tab.homeFs.write(n, text);
      homeFiles.set(norm(n), text);
      loaded.memfs.writeFile(`${HOME}${norm(n)}`, text);
    },
    remove(n) {
      if (tab.homeFs) return tab.homeFs.remove(n);
      homeFiles.delete(norm(n));
      loaded.memfs.remove(`${HOME}${norm(n)}`);
    },
  };

  const tab: LabTab = {
    kube, nodes, kubeWasm: kw, loaded, marks, commands, kubectl, files,
    modules: { started: [], failed: {} },
    log,
    command(name, fn, help) { commands.set(name, { fn, help }); },
    facts(name, fn) { factProviders.set(name, fn); },
    serve(match, fn) {
      const r: Route = { match, fn };
      routes.add(r);
      return () => { routes.delete(r); };
    },
    fetch: labFetch,
    apiService,
    clock: () => Date.now(),
    async allFacts() {
      const out: Record<string, Record<string, unknown>> = {};
      await Promise.all([...factProviders].map(async ([n, f]) => {
        try {
          out[n] = await f();
        } catch (e) {
          out[n] = { error: String(e) };
        }
      }));
      return out;
    },
    onLog(fn) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    memory() {
      const m = kw.memStats();
      const perf = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      return { goHeapMB: Math.round(m.heapSys / 1048576), wasmMB: Math.round(loaded.wasmMemoryBytes() / 1048576), jsHeapMB: perf ? Math.round(perf.usedJSHeapSize / 1048576) : undefined };
    },
    stop() {
      for (const s of stops) s();
      nodes.stop();
    },
  };

  // The platform's own facts: what the step checks read from the cluster.
  tab.facts('cluster', async () => ({ ...(await clusterFacts(tab, pods)), deletedPods: deleted.slice(-50) }));
  const { registerPlatformCommands } = await import('./commands');
  registerPlatformCommands(tab);
  mark('platform ready');

  if (o.modules !== false) await startModules(tab);
  mark('modules started');
  return tab;
}

/** The modules next to this file; each is optional, so the platform builds and boots before they land. */
const MODULES = import.meta.glob<Record<string, unknown>>(['./cnpg/module.ts', './gitops/module.ts', './app/module.ts']);

export async function startModules(tab: LabTab): Promise<void> {
  const loadedMods: Record<string, Record<string, unknown>> = {};
  const want: [string, string][] = [['./cnpg/module.ts', 'startCnpgModule'], ['./gitops/module.ts', 'startGitopsModule'], ['./app/module.ts', 'startAppModule']];
  for (const [path, fnName] of want) {
    const load = MODULES[path];
    if (!load) continue;
    const name = path.split('/')[1];
    try {
      const m = await load();
      const exp = (m[fnName] ?? m.default) as unknown;
      const start = typeof exp === 'function' ? exp : (exp as { start?: unknown } | undefined)?.start;
      if (typeof start !== 'function') throw new Error(`${path} exports no ${fnName}`);
      await (start as (lab: Lab) => Promise<void> | void).call(exp, tab);
      tab.modules.started.push(name);
      loadedMods[name] = m;
      if (name === 'gitops') adoptGitopsFs(tab, m);
    } catch (e) {
      tab.modules.failed[name] = String(e);
      tab.log(`\x1b[31mmodule ${name} failed to start: ${String(e)}\x1b[0m`);
    }
  }
  wireAppToDatabase(tab, loadedMods);
}

type PgQuery = (lab: Lab, uri: string, sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;

/**
 * DuckEats reaches Postgres the way a real app does: through the -rw Service
 * of the CloudNativePG cluster named in its secret, so failover and restore
 * act on the app (cnpg's SQL-over-HTTP service, pgQuery).
 */
function wireAppToDatabase(tab: LabTab, mods: Record<string, Record<string, unknown>>): void {
  const setResolver = mods.app?.setDatabaseResolver as ((fn: (ns: string, cluster: string) => Promise<unknown>) => void) | undefined;
  const pgQuery = mods.cnpg?.pgQuery as PgQuery | undefined;
  if (!setResolver || !pgQuery) return;
  setResolver(async (ns, cluster) => {
    const sec = await tab.kube.getOr(`/api/v1/namespaces/${ns}/secrets/${cluster}-app`);
    const uri = sec?.data?.uri ? atob(sec.data.uri) : '';
    if (!uri) throw new Error(`secret ${ns}/${cluster}-app has no uri`);
    return {
      query: async (sql: string, params?: unknown[]) => ({ rows: (await pgQuery(tab, uri, sql, params ?? [])).rows }),
      exec: (sql: string) => pgQuery(tab, uri, sql),
    };
  });
}

/** The gitops module's in-memory home directory becomes the learner's home: the platform's files move there. */
function adoptGitopsFs(tab: LabTab, m: Record<string, unknown>): void {
  type GFs = { resolve(p: string): string; read(p: string): string | undefined; write(p: string, c: string): void; remove(p: string, r?: boolean): boolean; list(d: string): string[]; isFile(p: string): boolean; cwd: string; pretty(): string };
  const g = (m.gitops as (() => { fs: GFs } | undefined) | undefined)?.();
  if (!g) return;
  const fs = g.fs;
  const before = tab.files.list().map((n) => [n, tab.files.read(n) ?? ''] as const);
  tab.homeFs = {
    list: () => fs.list(fs.cwd),
    read: (n) => (fs.isFile(fs.resolve(n)) ? fs.read(fs.resolve(n)) : undefined),
    write: (n, t) => fs.write(fs.resolve(n.includes('/') ? n : `~/${n}`), t),
    remove: (n) => { fs.remove(fs.resolve(n)); },
    cwd: () => fs.pretty(),
  };
  for (const [n, t] of before) fs.write(fs.resolve(`~/${n}`), t);
}

/** Facts about the cluster the steps check: nodes, the workloads of the lab namespaces, deletions seen. */
async function clusterFacts(tab: LabTab, pods: Map<string, Obj>): Promise<Record<string, unknown>> {
  const k = tab.kube;
  const [nodes, deploys, hpas, clusters, backups] = await Promise.all([
    k.get('/api/v1/nodes'),
    k.get('/apis/apps/v1/deployments'),
    k.getOr('/apis/autoscaling/v2/horizontalpodautoscalers'),
    k.getOr('/apis/postgresql.cnpg.io/v1/clusters').catch(() => undefined),
    k.getOr('/apis/postgresql.cnpg.io/v1/backups').catch(() => undefined),
  ]);
  const podList = [...pods.values()];
  return {
    nodes: (nodes.items ?? []).map((n: Obj) => ({ name: n.metadata.name, ready: (n.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready')?.status === 'True' })),
    failedNodes: tab.nodes.failed(),
    deployments: (deploys.items ?? []).map((d: Obj) => ({ ns: d.metadata.namespace, name: d.metadata.name, replicas: d.spec?.replicas ?? 1, ready: d.status?.readyReplicas ?? 0, labels: d.metadata.labels ?? {}, annotations: d.metadata.annotations ?? {} })),
    pods: podList.map((p) => ({ ns: p.metadata.namespace, name: p.metadata.name, node: p.spec?.nodeName ?? '', phase: p.status?.phase ?? 'Pending', labels: p.metadata.labels ?? {}, deleting: !!p.metadata.deletionTimestamp })),
    hpas: (hpas?.items ?? []).map((h: Obj) => ({ ns: h.metadata.namespace, name: h.metadata.name, min: h.spec?.minReplicas ?? 1, max: h.spec?.maxReplicas, current: h.status?.currentReplicas ?? 0, desired: h.status?.desiredReplicas ?? 0 })),
    clusters: (clusters?.items ?? []).map((c: Obj) => ({ ns: c.metadata.namespace, name: c.metadata.name, instances: c.spec?.instances, ready: c.status?.readyInstances ?? 0, primary: c.status?.currentPrimary ?? '', phase: c.status?.phase ?? '', phaseReason: c.status?.phaseReason ?? '', recovery: !!c.spec?.bootstrap?.recovery, backup: !!(c.spec?.backup || c.spec?.plugins?.length) })),
    backups: (backups?.items ?? []).map((b: Obj) => ({ ns: b.metadata.namespace, name: b.metadata.name, cluster: b.spec?.cluster?.name ?? '', phase: b.status?.phase ?? '' })),
    namespaces: (await k.get('/api/v1/namespaces')).items.map((n: Obj) => n.metadata.name),
    // What the database operator created next to the cluster, for the lifecycle model.
    appSecrets: ((await k.getOr('/api/v1/namespaces/duckeats/secrets').catch(() => undefined))?.items ?? []).map((x: Obj) => x.metadata.name),
    appServices: ((await k.getOr('/api/v1/namespaces/duckeats/services').catch(() => undefined))?.items ?? []).map((x: Obj) => x.metadata.name),
  };
}

export { ApiError };
