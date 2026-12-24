import { appendLog } from '../obs/logs';
import { apiPath, now, type Kube, type Obj } from '../client';

/** Virtual kubelet for worker VMs; scheduling and workload controllers are real. */
export const workerReady = (vm: Obj): boolean => vm.status?.phase === 'Running' && vm.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True');

/**
 * The worker nodes of each tenant cluster whose virtual machine runs: their kubelets
 * renew a node Lease, key `<namespace>/<cluster>` (the `cluster` of reconcileWorkers).
 */
export const leaseHolders = new Map<string, Set<string>>();

/** Lease duration a kubelet sets (kubelet nodeLeaseDurationSeconds, 40 s). */
const LEASE_SECONDS = 40;

/** Renews the node Lease of each name in kube-node-lease, as a kubelet does every 10 s. */
export async function renewNodeLeases(kube: Kube, names: Iterable<string>): Promise<void> {
  for (const name of names) {
    const path = `/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases/${name}`;
    const spec = { holderIdentity: name, leaseDurationSeconds: LEASE_SECONDS, renewTime: new Date().toISOString().replace('Z', '000Z') };
    if (await kube.getOr(path)) await kube.merge(path, { spec });
    else await kube.ensure('/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases', { apiVersion: 'coordination.k8s.io/v1', kind: 'Lease', metadata: { name, namespace: 'kube-node-lease' }, spec });
  }
}

/**
 * The tenant kubelets renew their node Leases on a timer of their own, every 5 s, apart
 * from the tenant-cluster controller's tick: that tick also creates machines, volumes,
 * load balancers and the ingress of every cluster, and on a busy tab it ran for longer
 * than the node lifecycle controller's grace period, so the nodes went NotReady with
 * nothing wrong (review round 24.12.2026, r05-c ПРА-6/3; the same was done for the
 * platform's servers in nodes.ts). The node lifecycle controller takes a renewed Lease
 * as the node's heartbeat. Returns the function that stops the timer.
 */
export function startNodeLeases(clusters: () => Iterable<{ key: string; client: Kube }>, everyMs = 5_000, onError: (e: unknown) => void = () => {}): () => void {
  let renewing = false;
  const renewAll = async () => {
    if (renewing) return;
    renewing = true;
    try {
      await Promise.all([...clusters()].map(({ key, client }) => renewNodeLeases(client, leaseHolders.get(key) ?? []).catch(onError)));
    } finally { renewing = false; }
  };
  const timer = setInterval(() => void renewAll(), everyMs);
  return () => clearInterval(timer);
}

/** A readiness check of a pod beyond "its container started" (undefined: the pod has none). */
export type ReadinessProbe = (pod: Obj) => Promise<boolean | undefined>;

/**
 * `version` gives each worker's Kubernetes version: the MachineDeployment's
 * spec.template.spec.version, which the kubernetes-nodes chart renders from
 * files/versions.yaml (v1.35 → v1.35.6 in v1.8.0), and the kubelet reports it.
 */
export async function reconcileWorkers(kube: Kube, workers: Obj[], cluster = 'tenant', probe?: ReadinessProbe, version: (vm: Obj) => string | undefined = () => undefined): Promise<void> {
  const liveNames = new Set(workers.map((w) => w.metadata.name));
  leaseHolders.set(cluster, new Set(workers.filter(workerReady).map((w) => w.metadata.name)));
  const nodes = await kube.get('/api/v1/nodes');
  for (const n of nodes.items ?? []) if (!liveNames.has(n.metadata.name)) await kube.del(`/api/v1/nodes/${n.metadata.name}`);
  for (const [index, vm] of workers.entries()) {
    const name = vm.metadata.name;
    const ready = workerReady(vm);
    const cpu = String(vm.spec?.domain?.cpu?.cores ?? 2);
    const memory = vm.spec?.domain?.memory?.guest ?? '4Gi';
    await kube.ensure('/api/v1/nodes', { apiVersion: 'v1', kind: 'Node', metadata: { name, labels: { 'kubernetes.io/hostname': name, 'kubernetes.io/os': 'linux', 'kubernetes.io/arch': 'amd64', ...(vm.metadata.labels ?? {}) } }, spec: { podCIDR: `10.244.${index}.0/24` } });
    // Kubernetes kubelet node status and Ready condition, as nodes.ts in C0.
    await kube.merge(`/api/v1/nodes/${name}/status`, { status: {
      capacity: { cpu, memory, pods: '110' }, allocatable: { cpu, memory, pods: '110' },
      addresses: [{ type: 'InternalIP', address: vm.status?.interfaces?.[0]?.ipAddress ?? `10.0.0.${index + 10}` }],
      conditions: [{ type: 'Ready', status: ready ? 'True' : 'False', reason: ready ? 'KubeletReady' : 'KubeletNotReady', message: ready ? 'kubelet is posting ready status' : 'container runtime is down', lastHeartbeatTime: now(), lastTransitionTime: now() }],
      nodeInfo: { kubeletVersion: version(vm) ?? 'v1.37.2', operatingSystem: 'linux', architecture: 'amd64', containerRuntimeVersion: 'containerd://2.1.6', osImage: 'Talos', kernelVersion: '6.18.12-talos', machineID: name, systemUUID: name, bootID: name },
    } });
  }
  await renewNodeLeases(kube, leaseHolders.get(cluster) ?? []).catch(() => {});
  const pods = await kube.get('/api/v1/pods');
  let ip = 10;
  const usedIPs = new Set((pods.items ?? []).map((p: Obj) => p.status?.podIP));
  for (const p of pods.items ?? []) {
    const worker = workers.find((w) => w.metadata.name === p.spec?.nodeName);
    if (!worker || !workerReady(worker)) continue;
    const path = apiPath('v1', 'pods', p.metadata.namespace, p.metadata.name);
    if (p.metadata.deletionTimestamp) { await kube.del(path, { gracePeriodSeconds: 0 }); continue; }
    const probed = probe ? await probe(p).catch(() => undefined) : undefined;
    const isReady = p.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True');
    if (p.status?.phase === 'Running' && probed !== undefined) {
      // Kubernetes readiness: a failing probe keeps the container running and the pod out of its Service's endpoints.
      if (probed !== isReady) {
        const at = now();
        await kube.merge(`${path}/status`, { status: {
          conditions: ['Initialized', 'PodScheduled', 'ContainersReady', 'Ready'].map((type) => ({ type, status: type === 'Ready' || type === 'ContainersReady' ? String(probed === true ? 'True' : 'False') : 'True', lastTransitionTime: at })),
          containerStatuses: (p.status?.containerStatuses ?? []).map((c: Obj) => ({ ...c, ready: probed })),
        } });
      }
      continue;
    }
    if (p.status?.phase === 'Running' && isReady) continue;
    const startedAt = p.status?.startTime ?? now();
    for (const c of p.spec.containers ?? []) if (!p.status?.startTime && /(^|\/)nginx(?=:|@|$)/.test(c.image)) {
      // nginxinc/docker-nginx docker-entrypoint.sh startup message.
      appendLog(`${cluster}/${p.metadata.namespace}`, p.metadata.name, c.name, '/docker-entrypoint.sh: Configuration complete; ready for start up');
    }
    const node = (nodes.items ?? []).find((n: Obj) => n.metadata.name === worker.metadata.name);
    const prefix = (node?.spec?.podCIDR ?? `10.244.${workers.indexOf(worker)}.0/24`).split('.').slice(0, 3).join('.');
    ip = 10;
    while (usedIPs.has(`${prefix}.${ip}`)) ip++;
    const podIP = p.status?.podIP ?? `${prefix}.${ip}`;
    usedIPs.add(podIP);
    await kube.merge(`${path}/status`, { status: {
      phase: 'Running', startTime: startedAt, podIP, podIPs: [{ ip: podIP }],
      // Kubernetes API PodStatus, emulated containers as in nodes.ts.
      conditions: ['Initialized', 'PodScheduled', 'ContainersReady', 'Ready'].map((type) => ({ type, status: 'True', lastTransitionTime: startedAt })),
      containerStatuses: p.spec.containers.map((c: Obj) => ({ name: c.name, image: c.image, imageID: c.image, ready: true, started: true, restartCount: 0, state: { running: { startedAt } } })),
    } });
  }
}
