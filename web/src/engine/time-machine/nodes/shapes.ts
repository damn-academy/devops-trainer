// The wire shapes of pods and nodes across API versions, as pure functions:
// paths, reading an object of any version into one view, and building the
// objects a kubelet of that time sent. Field names follow pkg/api/<version>/types.go
// of the tags:
//   v1beta1, v1beta2  flat objects: id, namespace, desiredState.host, currentState.status,
//                     currentState.info (container name → status); nodes are "minions"
//                     with conditions of {kind, status: Full|True}
//   v1beta3, v1       metadata/spec/status; the pod's node is spec.host (v1beta3, early v1)
//                     or spec.nodeName (v1 from v0.18); conditions of {type, status: True}

// Kubernetes objects of every era are open-ended JSON.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Obj = Record<string, any>;

export type Phase = 'Pending' | 'Running' | 'Succeeded' | 'Failed' | 'Unknown';

export interface NodeSpec {
  name: string;
  ip: string;
  /** Cores. */
  cpu: number;
  /** MiB. */
  memoryMi: number;
  /** How many pods the node accepts. */
  pods: number;
  podCIDR: string;
}

export interface PodView {
  uid: string;
  namespace: string;
  name: string;
  /** The node the scheduler bound the pod to, if any. */
  node?: string;
  phase: Phase;
  /** Where this version keeps the binding: desiredState.host, spec.host or spec.nodeName. */
  bindingField: string;
  job: boolean;
  deleting: boolean;
  containers: { name: string; image: string }[];
  podIP?: string;
  /** Requested CPU in millicores and memory in MiB (requests, or limits in old versions). */
  cpuM: number;
  memMi: number;
}

export interface NodeView {
  name: string;
  ready: 'True' | 'False' | 'Unknown';
  ip?: string;
  cpu?: string;
  memory?: string;
  pods?: string;
}

export interface EventView {
  key: string;
  object: string;
  reason: string;
  message: string;
  time: string;
}

export const flat = (v: string): boolean => v === 'v1beta1' || v === 'v1beta2';

export function podsPath(v: string): string {
  return `/api/${v}/pods`;
}

export function podPath(v: string, ns: string, name: string, sub?: string): string {
  const s = sub ? `/${sub}` : '';
  return flat(v) ? `/api/${v}/pods/${name}${s}?namespace=${encodeURIComponent(ns)}` : `/api/${v}/namespaces/${ns}/pods/${name}${s}`;
}

export function nodesPath(v: string): string {
  return flat(v) ? `/api/${v}/minions` : `/api/${v}/nodes`;
}

export function nodePath(v: string, name: string, sub?: string): string {
  return `${nodesPath(v)}/${name}${sub ? `/${sub}` : ''}`;
}

export function eventsPath(v: string): string {
  return `/api/${v}/events`;
}

const PHASES: Record<string, Phase> = {
  Running: 'Running', Pending: 'Pending', Waiting: 'Pending', Succeeded: 'Succeeded', Failed: 'Failed',
  Terminated: 'Succeeded', Unknown: 'Unknown',
};

/** "500m", "1", 2 → millicores. */
export function milliCPU(q: unknown): number {
  if (typeof q === 'number') return q < 50 ? q * 1000 : q;
  if (typeof q !== 'string' || !q) return 0;
  if (q.endsWith('m')) return Number(q.slice(0, -1)) || 0;
  return Math.round((Number(q) || 0) * 1000);
}

/** "64Mi", "1Gi", 1048576 → MiB. */
export function mebibytes(q: unknown): number {
  if (typeof q === 'number') return q / (1 << 20);
  if (typeof q !== 'string' || !q) return 0;
  const m = /^([\d.]+)\s*([KMGT]i?|[kMGT])?$/.exec(q);
  if (!m) return 0;
  const n = Number(m[1]);
  const f: Record<string, number> = { Ki: 1 / 1024, Mi: 1, Gi: 1024, Ti: 1 << 20, k: 1e3 / (1 << 20), K: 1e3 / (1 << 20), M: 1e6 / (1 << 20), G: 1e9 / (1 << 20), T: 1e12 / (1 << 20) };
  return m[2] ? n * f[m[2]] : n / (1 << 20);
}

function isJob(labels: Obj | undefined, owners: Obj[] | undefined, annotations?: Obj): boolean {
  if ((owners ?? []).some((o) => o.kind === 'Job')) return true;
  if (labels && ('job-name' in labels || 'batch.kubernetes.io/job-name' in labels)) return true;
  return /"kind":"Job"/.test(annotations?.['kubernetes.io/created-by'] ?? '');
}

function requests(containers: Obj[]): { cpuM: number; memMi: number } {
  let cpuM = 0;
  let memMi = 0;
  for (const c of containers) {
    const r = c.resources?.requests ?? c.resources?.limits ?? {};
    // v1beta1 containers carried cpu (millicores) and memory (bytes) as top-level fields.
    cpuM += milliCPU(r.cpu ?? c.cpu ?? 0);
    memMi += mebibytes(r.memory ?? c.memory ?? 0);
  }
  return { cpuM, memMi };
}

/** Reads a pod of any API version. */
export function normalizePod(p: Obj, v: string): PodView {
  if (flat(v)) {
    const containers: Obj[] = p.desiredState?.manifest?.containers ?? [];
    const ns = p.namespace || 'default';
    return {
      uid: p.uid ?? p.desiredState?.manifest?.uuid ?? `${ns}/${p.id}`,
      namespace: ns,
      name: p.id,
      node: p.desiredState?.host || p.currentState?.host || undefined,
      phase: PHASES[p.currentState?.status ?? 'Pending'] ?? 'Unknown',
      bindingField: 'desiredState.host',
      job: isJob(p.labels, undefined),
      deleting: false,
      containers: containers.map((c) => ({ name: c.name, image: c.image })),
      podIP: p.currentState?.podIP || undefined,
      ...requests(containers),
    };
  }
  const m = p.metadata ?? {};
  const containers: Obj[] = p.spec?.containers ?? [];
  const nodeName = p.spec?.nodeName;
  return {
    uid: m.uid ?? `${m.namespace}/${m.name}`,
    namespace: m.namespace ?? 'default',
    name: m.name,
    node: nodeName || p.spec?.host || undefined,
    phase: PHASES[p.status?.phase ?? 'Pending'] ?? 'Unknown',
    bindingField: nodeName !== undefined || v === 'v1' ? 'spec.nodeName' : 'spec.host',
    job: isJob(m.labels, m.ownerReferences, m.annotations),
    deleting: !!m.deletionTimestamp,
    containers: containers.map((c) => ({ name: c.name, image: c.image })),
    podIP: p.status?.podIP || undefined,
    ...requests(containers),
  };
}

/** Reads a node (minion) of any API version. */
export function normalizeNode(n: Obj, v: string): NodeView {
  if (flat(v)) {
    const ready = (n.status?.conditions ?? []).find((c: Obj) => c.kind === 'Ready' || c.type === 'Ready');
    const cap = n.resources?.capacity ?? {};
    return {
      name: n.id,
      ready: !ready ? 'Unknown' : ready.status === 'Full' || ready.status === 'True' ? 'True' : ready.status === 'Unknown' ? 'Unknown' : 'False',
      ip: n.hostIP || undefined,
      cpu: cap.cpu !== undefined ? String(cap.cpu) : undefined,
      memory: cap.memory !== undefined ? String(cap.memory) : undefined,
    };
  }
  const ready = (n.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready' || c.kind === 'Ready');
  const cap = n.status?.capacity ?? n.spec?.capacity ?? {};
  return {
    name: n.metadata?.name,
    ready: !ready ? 'Unknown' : ready.status === 'True' || ready.status === 'Full' ? 'True' : ready.status === 'Unknown' ? 'Unknown' : 'False',
    ip: (n.status?.addresses ?? []).find((a: Obj) => a.type === 'InternalIP')?.address ?? n.status?.hostIP,
    cpu: cap.cpu !== undefined ? String(cap.cpu) : undefined,
    memory: cap.memory !== undefined ? String(cap.memory) : undefined,
    pods: cap.pods !== undefined ? String(cap.pods) : undefined,
  };
}

/** Reads an event of any API version. */
export function normalizeEvent(e: Obj, v: string): EventView {
  const io = e.involvedObject ?? {};
  const key = flat(v) ? `${e.id ?? ''}/${e.resourceVersion ?? ''}/${e.count ?? 1}` : `${e.metadata?.uid ?? e.metadata?.name}/${e.count ?? 1}/${e.series?.count ?? 0}`;
  return {
    key,
    object: `${(io.kind ?? '').toLowerCase()}/${io.name ?? ''}`,
    // v1beta1 events of v0.5–v0.8 carried "status" where later ones carry "reason".
    reason: e.reason ?? e.status ?? '',
    message: e.message ?? e.note ?? '',
    time: e.lastTimestamp ?? e.eventTime ?? e.timestamp ?? e.metadata?.creationTimestamp ?? '',
  };
}

// ── What the kubelet sent ─────────────────────────────────────────────────

export interface Clock {
  /** RFC 3339 without fractions, as Go's util.Time marshalled. */
  now(): string;
}
export const systemClock: Clock = { now: () => new Date().toISOString().replace(/\.\d+Z$/, 'Z') };

function containerID(version: string, seed: string): string {
  // The docker runtime until dockershim's removal in v1.24, containerd after.
  const rt = /^v1\.(2[4-9]|[3-9]\d)/.test(version) ? 'containerd' : 'docker';
  let h = 0;
  for (const ch of seed) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return `${rt}://${h.toString(16).padStart(8, '0').repeat(8)}`;
}

/** A PodInfo map: the status of every container, plus "net", the network container the apiserver read the pod IP from. */
export function podInfoMap(containers: { name: string; image: string }[], podIP: string, startedAt: string, exitedAt?: string): Obj {
  const st = (image: string, done?: string) => ({ state: done ? { termination: { exitCode: 0, startedAt, finishedAt: done } } : { running: { startedAt } }, restartCount: 0, podIP, image });
  const out: Obj = { net: st('kubernetes/pause:latest') };
  for (const c of containers) out[c.name] = st(c.image, exitedAt);
  return out;
}

/**
 * The PodInfo of v0.2 and v0.3: container name → docker.Container of
 * go-dockerclient. The apiserver counts a container as running by
 * State.Running and takes the pod IP from the "net" container.
 */
export function dockerPodInfoMap(containers: { name: string; image: string }[], podIP: string, startedAt: string, exitedAt?: string): Obj {
  const c = (name: string, image: string, done?: string) => ({
    ID: `${name}-emulated`, Name: name, Image: image, Config: { Image: image },
    State: done ? { Running: false, ExitCode: 0, StartedAt: startedAt, FinishedAt: done } : { Running: true, StartedAt: startedAt }, NetworkSettings: { IPAddress: podIP },
  });
  const out: Obj = { net: c('net', 'kubernetes/pause:latest') };
  for (const x of containers) out[x.name] = c(x.name, x.image, exitedAt);
  return out;
}

/** The body of a /podInfo answer in the shape the version's apiserver decodes. */
export function podInfoBody(shape: 'dockerMap' | 'map' | 'containerInfo' | 'statusResult', pod: { name: string; namespace: string; containers: { name: string; image: string }[] }, node: NodeSpec, podIP: string, startedAt: string, exitedAt?: string): Obj {
  if (shape === 'dockerMap') return dockerPodInfoMap(pod.containers, podIP, startedAt, exitedAt);
  const info = podInfoMap(pod.containers, podIP, startedAt, exitedAt);
  if (shape === 'map') return info;
  if (shape === 'containerInfo') return { kind: 'PodContainerInfo', apiVersion: 'v1beta1', containerInfo: info };
  return { kind: 'PodStatusResult', apiVersion: 'v1beta1', id: pod.name, namespace: pod.namespace, state: { status: exitedAt ? 'Terminated' : 'Running', host: node.name, hostIP: node.ip, podIP, info } };
}

export interface BoundPodLite {
  namespace: string;
  name: string;
  uid: string;
  containers: { name: string; image: string }[];
  /** restartPolicy never (v0.3+): the node runs the containers once, and they exit with code 0. */
  once?: boolean;
}

/** The pods of a node from its etcd key: a ContainerManifestList (v0.2–v0.4) or BoundPods (v0.5–v0.12). */
export function parseBoundPods(source: 'etcd-hosts' | 'etcd-boundpods', value: string | undefined): BoundPodLite[] {
  if (!value) return [];
  const o = JSON.parse(value) as Obj;
  if (source === 'etcd-hosts') {
    return (o.items ?? []).map((m: Obj, i: number) => ({
      namespace: 'default', name: m.id || String(i + 1), uid: m.uuid ?? m.id,
      containers: (m.containers ?? []).map((c: Obj) => ({ name: c.name, image: c.image })),
      once: m.restartPolicy?.never !== undefined,
    }));
  }
  return (o.items ?? []).map((b: Obj) => ({
    namespace: b.namespace || b.metadata?.namespace || 'default', name: b.id ?? b.metadata?.name, uid: b.uid ?? b.metadata?.uid ?? b.id,
    containers: (b.spec?.containers ?? b.desiredState?.manifest?.containers ?? []).map((c: Obj) => ({ name: c.name, image: c.image })),
    once: (b.spec?.restartPolicy ?? b.desiredState?.manifest?.restartPolicy)?.never !== undefined,
  }));
}

/** A new node object, as a kubelet that registers itself sends it (v0.18+), or the fallback minion of v1beta1. */
export function nodeObject(n: NodeSpec, v: string, version: string, clock: Clock = systemClock, bootID = '00000000-0000-0000-0000-000000000000'): Obj {
  if (flat(v)) {
    // pods: from v0.14 the scheduler's PodFitsResources compares the pods on a
    // node with capacity.pods, and a minion without it takes none.
    return { kind: 'Minion', apiVersion: v, id: n.name, hostIP: n.ip, resources: { capacity: { cpu: n.cpu * 1000, memory: n.memoryMi * (1 << 20), pods: n.pods } } };
  }
  return {
    kind: 'Node', apiVersion: v,
    metadata: { name: n.name, labels: { 'kubernetes.io/hostname': n.name, 'kubernetes.io/os': 'linux', 'kubernetes.io/arch': 'amd64', 'beta.kubernetes.io/os': 'linux', 'beta.kubernetes.io/arch': 'amd64' } },
    spec: { externalID: n.name, podCIDR: n.podCIDR },
    status: nodeStatus(n, v, version, 'True', clock, bootID),
  };
}

/** The status a kubelet posted for its node. */
export function nodeStatus(n: NodeSpec, v: string, version: string, conditionTrue: 'Full' | 'True', clock: Clock = systemClock, bootID = '00000000-0000-0000-0000-000000000000', prevTransition?: string): Obj {
  const t = clock.now();
  if (flat(v)) {
    return { hostIP: n.ip, conditions: [{ kind: 'Ready', status: conditionTrue, reason: 'kubelet is posting ready status', lastProbeTime: t, lastTransitionTime: prevTransition ?? t }] };
  }
  const cap = { cpu: String(n.cpu), memory: `${n.memoryMi}Mi`, pods: String(n.pods) };
  return {
    capacity: cap,
    allocatable: cap,
    addresses: [{ type: 'InternalIP', address: n.ip }, { type: 'Hostname', address: n.name }],
    conditions: [{
      type: 'Ready', status: 'True', reason: 'KubeletReady', message: 'kubelet is posting ready status',
      // lastProbeTime until v0.15, lastHeartbeatTime from v0.16; each version ignores the other field.
      lastProbeTime: t, lastHeartbeatTime: t, lastTransitionTime: prevTransition ?? t,
    }],
    daemonEndpoints: { kubeletEndpoint: { Port: 10250 } },
    nodeInfo: {
      machineID: `${n.name}`.padEnd(32, '0').slice(0, 32), systemUUID: bootID, bootID,
      kernelVersion: '6.1.0', osImage: 'damn.academy Time Machine node', containerRuntimeVersion: containerID(version, '').split(':')[0] + '://emulated',
      kubeletVersion: version, kubeProxyVersion: version, operatingSystem: 'linux', architecture: 'amd64',
    },
  };
}

/** The node object with a fresh status (what Nodes().Update / UpdateStatus sent). */
export function withNodeStatus(cur: Obj, n: NodeSpec, v: string, version: string, conditionTrue: 'Full' | 'True', clock: Clock = systemClock, bootID?: string): Obj {
  if (flat(v)) {
    const prev = (cur.status?.conditions ?? []).find((c: Obj) => c.kind === 'Ready');
    const keep = prev && (prev.status === conditionTrue) ? prev.lastTransitionTime : undefined;
    return { ...cur, hostIP: n.ip, status: { ...(cur.status ?? {}), ...nodeStatus(n, v, version, conditionTrue, clock, bootID, keep) } };
  }
  const prev = (cur.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
  const keep = prev && prev.status === 'True' ? prev.lastTransitionTime : undefined;
  const next = nodeStatus(n, v, version, conditionTrue, clock, bootID, keep);
  // Other conditions the controllers keep (NetworkUnavailable…) stay.
  const others = (cur.status?.conditions ?? []).filter((c: Obj) => c.type !== 'Ready');
  return { ...cur, status: { ...(cur.status ?? {}), ...next, conditions: [...others, ...next.conditions] } };
}

/** The pod with the status a kubelet posted once its containers ran (job pods: finished). */
export function withPodStatus(cur: Obj, v: string, version: string, n: NodeSpec, podIP: string, phase: 'Running' | 'Succeeded', clock: Clock = systemClock): Obj {
  const t = clock.now();
  const view = normalizePod(cur, v);
  if (flat(v)) {
    const info = podInfoMap(view.containers, podIP, t);
    if (phase === 'Succeeded') for (const k of Object.keys(info)) info[k].state = { termination: { exitCode: 0, reason: 'Completed', startedAt: t, finishedAt: t } };
    return { ...cur, currentState: { ...(cur.currentState ?? {}), status: phase, host: n.name, hostIP: n.ip, podIP, info } };
  }
  const started = cur.status?.startTime ?? t;
  const statuses = view.containers.map((c) => ({
    name: c.name, image: c.image, imageID: `docker-pullable://${c.image}`, containerID: containerID(version, `${view.uid}/${c.name}`),
    ready: phase === 'Running', restartCount: 0, started: phase === 'Running',
    state: phase === 'Running' ? { running: { startedAt: started } } : { terminated: { exitCode: 0, reason: 'Completed', startedAt: started, finishedAt: t } },
  }));
  const cond = (type: string, status: string, reason?: string) => ({ type, status, ...(reason ? { reason } : {}), lastProbeTime: null, lastTransitionTime: t });
  const ready = phase === 'Running' ? 'True' : 'False';
  return {
    ...cur,
    status: {
      ...(cur.status ?? {}),
      phase, hostIP: n.ip, podIP, startTime: started, qosClass: cur.status?.qosClass ?? 'BestEffort',
      ...(/^v1\.(1[6-9]|[2-9]\d)/.test(version) ? { podIPs: [{ ip: podIP }], hostIPs: [{ ip: n.ip }] } : {}),
      conditions: [
        cond('Initialized', 'True', phase === 'Succeeded' ? 'PodCompleted' : undefined),
        cond('Ready', ready, phase === 'Succeeded' ? 'PodCompleted' : undefined),
        cond('ContainersReady', ready, phase === 'Succeeded' ? 'PodCompleted' : undefined),
        cond('PodScheduled', 'True'),
      ],
      containerStatuses: statuses,
    },
  };
}

/** The node Lease of v1.14+ (coordination.k8s.io/v1). */
export function leaseObject(node: string, renewTime: string, durationSeconds = 40): Obj {
  return {
    apiVersion: 'coordination.k8s.io/v1', kind: 'Lease',
    metadata: { name: node, namespace: 'kube-node-lease' },
    spec: { holderIdentity: node, leaseDurationSeconds: durationSeconds, renewTime },
  };
}

/** MicroTime of a Lease: RFC 3339 with microseconds. */
export const microTime = (d = new Date()): string => d.toISOString().replace('Z', '000Z');
