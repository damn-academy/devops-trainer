// metrics.k8s.io/v1beta1, the Resource Metrics API that metrics-server serves
// on a real cluster: PodMetrics and NodeMetrics. kube-apiserver proxies the
// group to this handler through an APIService, so `kubectl top` and the HPA
// controller read it the way they read metrics-server.
//
// DuckEats pods report the usage of the load model (model.ts); the other
// pods of the cluster report a small steady usage, and the primary of the
// orders database works harder while orders come in.

import type { Obj } from '../../cozystack-kw/client';

export const METRICS_WINDOW_S = 15;

export interface Usage { cpu: number; memory: number }

export interface MetricsSource {
  now(): number;
  /** Pods of the cluster as the informer sees them. */
  pods(): Obj[];
  nodes(): string[];
  /** Nodes that are powered off: no kubelet, no metrics. */
  downNodes(): string[];
  /** Usage of one container of a pod, or undefined for the default model. */
  usage(pod: Obj, container: Obj): Usage | undefined;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** A steady small usage for pods outside the load model. */
export function backgroundUsage(pod: Obj, container: Obj): Usage {
  const r = hash(`${pod.metadata.namespace}/${pod.metadata.name}/${container.name}`);
  return { cpu: 2 + Math.round(r * 12), memory: 24 + Math.round(r * 90) };
}

const cpuQ = (m: number) => `${Math.max(0, Math.round(m * 1e6))}n`;
const memQ = (mib: number) => `${Math.max(0, Math.round(mib * 1024))}Ki`;

function running(src: MetricsSource): Obj[] {
  const down = new Set(src.downNodes());
  return src.pods().filter((p) => p.status?.phase === 'Running' && p.spec?.nodeName && !down.has(p.spec.nodeName) && !p.metadata.deletionTimestamp);
}

function podMetrics(src: MetricsSource, p: Obj, stamp: string): Obj {
  return {
    kind: 'PodMetrics', apiVersion: 'metrics.k8s.io/v1beta1',
    metadata: { name: p.metadata.name, namespace: p.metadata.namespace, labels: p.metadata.labels ?? {}, creationTimestamp: stamp },
    timestamp: stamp, window: `${METRICS_WINDOW_S}s`,
    containers: (p.spec.containers ?? []).map((c: Obj) => {
      const u = src.usage(p, c) ?? backgroundUsage(p, c);
      return { name: c.name, usage: { cpu: cpuQ(u.cpu), memory: memQ(u.memory) } };
    }),
  };
}

/** Sum of the pods on a node plus what the system itself uses. */
export function nodeUsage(src: MetricsSource, node: string): Usage {
  let cpu = 180;
  let memory = 700;
  for (const p of running(src)) {
    if (p.spec.nodeName !== node) continue;
    for (const c of p.spec.containers ?? []) {
      const u = src.usage(p, c) ?? backgroundUsage(p, c);
      cpu += u.cpu;
      memory += u.memory;
    }
  }
  return { cpu, memory };
}

export function matchesSelector(labels: Record<string, string> | undefined, selector: string | null): boolean {
  if (!selector) return true;
  return selector.split(',').every((term) => {
    const t = term.trim();
    if (!t) return true;
    const ne = /^([^!=\s]+)\s*!=\s*(.*)$/.exec(t);
    if (ne) return (labels?.[ne[1]] ?? '') !== ne[2];
    const eq = /^([^!=\s]+)\s*==?\s*(.*)$/.exec(t);
    if (eq) return labels?.[eq[1]] === eq[2];
    const inq = /^([^\s]+)\s+in\s+\((.*)\)$/.exec(t);
    if (inq) return inq[2].split(',').map((x) => x.trim()).includes(labels?.[inq[1]] ?? '\0');
    if (t.startsWith('!')) return !(labels && t.slice(1) in labels);
    return !!labels && t in labels;
  });
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const notFound = (what: string, name: string) => json(404, { kind: 'Status', apiVersion: 'v1', status: 'Failure', message: `${what} "${name}" not found`, reason: 'NotFound', code: 404, details: { name, group: 'metrics.k8s.io', kind: what } });

export const RESOURCE_LIST = {
  kind: 'APIResourceList', apiVersion: 'v1', groupVersion: 'metrics.k8s.io/v1beta1',
  resources: [
    { name: 'nodes', singularName: '', namespaced: false, kind: 'NodeMetrics', verbs: ['get', 'list'] },
    { name: 'pods', singularName: '', namespaced: true, kind: 'PodMetrics', verbs: ['get', 'list'] },
  ],
};

/** The APIService backend: answers the paths of metrics.k8s.io/v1beta1. */
export function metricsHandler(src: MetricsSource): (req: Request) => Promise<Response> {
  return async (req) => {
    const url = new URL(req.url, 'https://metrics.local');
    const path = url.pathname.replace(/^.*?\/apis\/metrics\.k8s\.io\/v1beta1/, '').replace(/\/$/, '');
    const sel = url.searchParams.get('labelSelector');
    const stamp = new Date(src.now()).toISOString().replace(/\.\d+Z$/, 'Z');
    if (req.method !== 'GET') return json(405, { kind: 'Status', apiVersion: 'v1', status: 'Failure', message: 'the server does not allow this method on the requested resource', reason: 'MethodNotAllowed', code: 405 });
    if (path === '') return json(200, RESOURCE_LIST);
    let m: RegExpExecArray | null;
    if ((m = /^\/nodes(?:\/([^/]+))?$/.exec(path))) {
      const down = new Set(src.downNodes());
      const nodes = src.nodes().filter((n) => !down.has(n));
      const item = (n: string) => {
        const u = nodeUsage(src, n);
        return { kind: 'NodeMetrics', apiVersion: 'metrics.k8s.io/v1beta1', metadata: { name: n, labels: { 'kubernetes.io/hostname': n }, creationTimestamp: stamp }, timestamp: stamp, window: `${METRICS_WINDOW_S}s`, usage: { cpu: cpuQ(u.cpu), memory: memQ(u.memory) } };
      };
      if (m[1]) return nodes.includes(m[1]) ? json(200, item(m[1])) : notFound('nodemetrics', m[1]);
      return json(200, { kind: 'NodeMetricsList', apiVersion: 'metrics.k8s.io/v1beta1', metadata: {}, items: nodes.filter((n) => matchesSelector({ 'kubernetes.io/hostname': n }, sel)).map(item) });
    }
    if ((m = /^(?:\/namespaces\/([^/]+))?\/pods(?:\/([^/]+))?$/.exec(path))) {
      const [, ns, name] = m;
      const pods = running(src).filter((p) => (!ns || p.metadata.namespace === ns) && matchesSelector(p.metadata.labels, sel));
      if (name) {
        const p = pods.find((x) => x.metadata.name === name);
        return p ? json(200, podMetrics(src, p, stamp)) : notFound('podmetrics', name);
      }
      return json(200, { kind: 'PodMetricsList', apiVersion: 'metrics.k8s.io/v1beta1', metadata: {}, items: pods.map((p) => podMetrics(src, p, stamp)) });
    }
    return json(404, { kind: 'Status', apiVersion: 'v1', status: 'Failure', message: 'the server could not find the requested resource', reason: 'NotFound', code: 404 });
  };
}
