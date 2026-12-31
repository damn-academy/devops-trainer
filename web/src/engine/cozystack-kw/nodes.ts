// Three nodes of the in-tab Cozystack, as a JavaScript virtual kubelet: real
// Node objects with the capacity and identity of Talos servers, kept alive
// with node Leases like a kubelet does; pods the real kube-scheduler binds to
// them are reported Running (Job pods Succeeded) without containers. The same
// file emulates the storage layer: a PersistentVolumeClaim of a LINSTOR class
// gets a PersistentVolume with its replicas placed on two of the nodes.
//
// A node can be failed (it stops renewing its Lease, so the real node
// lifecycle controller marks it NotReady and taints it) and drained with
// kubectl as on a real cluster.

import { apiPath, Kube, now, type Obj } from './client';
import { quantityBytes } from './tenant';
import { registerState } from './ext';

export interface NodeSpec {
  name: string;
  ip: string;
  podCIDR: string;
}

/** Three servers of the size the Cozystack docs call "recommended" (16–32 cores, 64 GB and more). */
export const NODES: NodeSpec[] = [
  { name: 'srv1', ip: '192.168.100.11', podCIDR: '10.244.0.0/24' },
  { name: 'srv2', ip: '192.168.100.12', podCIDR: '10.244.1.0/24' },
  { name: 'srv3', ip: '192.168.100.13', podCIDR: '10.244.2.0/24' },
];

const TALOS = 'v1.14.4';
/** The Kubernetes of the lab platform: kube.wasm is built from tag v1.37.2 (THIRD-PARTY.md), kubectl and the API server alike. */
export const KUBELET = 'v1.37.2';
const LEASE_SECONDS = 40;

function nodeObject(n: NodeSpec): Obj {
  return {
    apiVersion: 'v1',
    kind: 'Node',
    metadata: {
      name: n.name,
      labels: {
        'kubernetes.io/hostname': n.name,
        'kubernetes.io/os': 'linux',
        'kubernetes.io/arch': 'amd64',
        'beta.kubernetes.io/os': 'linux',
        'beta.kubernetes.io/arch': 'amd64',
        'node-role.kubernetes.io/control-plane': '',
        'node.kubernetes.io/exclude-from-external-load-balancers': '',
        'topology.kubernetes.io/zone': n.name,
      },
      annotations: { 'talos.dev/owned-labels': '["node-role.kubernetes.io/control-plane"]', 'node.alpha.kubernetes.io/ttl': '0' },
    },
    spec: { podCIDR: n.podCIDR, podCIDRs: [n.podCIDR] },
  };
}

function nodeStatus(n: NodeSpec): Obj {
  const t = now();
  const cond = (type: string, status: string, reason: string, message: string) => ({ type, status, reason, message, lastHeartbeatTime: t, lastTransitionTime: t });
  return {
    capacity: { cpu: '32', memory: '131899788Ki', pods: '250', 'ephemeral-storage': '488245288Ki', 'hugepages-1Gi': '0', 'hugepages-2Mi': '0', 'devices.kubevirt.io/kvm': '1k', 'devices.kubevirt.io/tun': '1k' },
    allocatable: { cpu: '31800m', memory: '130851212Ki', pods: '250', 'ephemeral-storage': '449960184Ki', 'hugepages-1Gi': '0', 'hugepages-2Mi': '0', 'devices.kubevirt.io/kvm': '1k', 'devices.kubevirt.io/tun': '1k' },
    conditions: [
      cond('MemoryPressure', 'False', 'KubeletHasSufficientMemory', 'kubelet has sufficient memory available'),
      cond('DiskPressure', 'False', 'KubeletHasNoDiskPressure', 'kubelet has no disk pressure'),
      cond('PIDPressure', 'False', 'KubeletHasSufficientPID', 'kubelet has sufficient PID available'),
      cond('Ready', 'True', 'KubeletReady', 'kubelet is posting ready status'),
    ],
    addresses: [{ type: 'InternalIP', address: n.ip }, { type: 'Hostname', address: n.name }],
    daemonEndpoints: { kubeletEndpoint: { Port: 10250 } },
    nodeInfo: {
      machineID: `${n.name}00000000000000000000000000`.slice(0, 32), systemUUID: `4c4c4544-0000-1000-8000-00000000000${n.name.slice(-1)}`, bootID: crypto.randomUUID(),
      kernelVersion: '6.18.12-talos', osImage: `Talos (${TALOS})`, containerRuntimeVersion: 'containerd://2.1.6',
      kubeletVersion: KUBELET, kubeProxyVersion: '', operatingSystem: 'linux', architecture: 'amd64',
    },
  };
}

export interface NodeSim {
  /** The node stops renewing its Lease, like a server that lost power. */
  fail(name: string): void;
  /** The node comes back: it renews its Lease and reports Ready again. */
  recover(name: string): Promise<void>;
  failed(): string[];
  stop(): void;
}

// E3: restore before startNodes so a powered-off server never renews a lease.
const down = new Set<string>();
const ipNext = new Map(NODES.map((n) => [n.name, 10]));
let volumes = 0;
registerState('nodes', {
  async save() { return { down: [...down], ipNext: [...ipNext], volumes }; },
  async load(data) {
    const saved = data as { down?: string[]; ipNext?: [string, number][]; volumes?: number };
    down.clear();
    for (const name of saved?.down ?? []) down.add(name);
    ipNext.clear();
    for (const [name, ip] of saved?.ipNext ?? NODES.map((n): [string, number] => [n.name, 10])) ipNext.set(name, ip);
    volumes = saved?.volumes ?? 0;
  },
});

/**
 * Namespaces whose pods the virtual kubelet mounts volumes for: a ConfigMap or
 * Secret volume whose object or item key is missing keeps the pod in
 * ContainerCreating with the kubelet's FailedMount event, until the object
 * appears. Only cozy-keycloak: the Keycloak chart is the one component of the
 * tab whose values add such volumes (truststores, packages/system/keycloak
 * v1.8.0 templates/sts.yaml:256–275); the charts of the catalog mount objects
 * their operators create, which the tab does not all model.
 */
export const VOLUME_CHECKED_NAMESPACES = new Set(['cozy-keycloak']);

/**
 * The first volume of `pod` the kubelet cannot set up, as its FailedMount
 * message (pkg/volume/configmap and secret, kubelet 1.3x): «MountVolume.SetUp
 * failed for volume "<v>" : configmap "<name>" not found», or «…: configmap
 * references non-existent config key: <key>»; undefined when all mount.
 */
export async function missingVolume(kube: Kube, pod: Obj): Promise<string | undefined> {
  const ns = pod.metadata.namespace;
  for (const v of (pod.spec?.volumes ?? []) as Obj[]) {
    const src = v.configMap ? { kind: 'configmap', plural: 'configmaps', name: v.configMap.name, items: v.configMap.items, optional: v.configMap.optional }
      : v.secret ? { kind: 'secret', plural: 'secrets', name: v.secret.secretName, items: v.secret.items, optional: v.secret.optional } : undefined;
    if (!src || src.optional) continue;
    const obj = await kube.getOr(apiPath('v1', src.plural, ns, src.name));
    const fail = `MountVolume.SetUp failed for volume "${v.name}" : `;
    if (!obj) return `${fail}${src.kind} "${src.name}" not found`;
    const keys = new Set([...Object.keys(obj.data ?? {}), ...Object.keys(obj.binaryData ?? {}), ...Object.keys(obj.stringData ?? {})]);
    for (const it of (src.items ?? []) as Obj[]) if (!keys.has(it.key)) return `${fail}${src.kind} references non-existent ${src.kind === 'configmap' ? 'config' : 'secret'} key: ${it.key}`;
  }
  return undefined;
}

/** How long a pod stays Pending before it runs, and Terminating before it goes; zero by default. */
export interface PodTiming { startMs?: number; graceMs?: number }

export async function startNodes(kube: Kube, onLog: (s: string) => void = () => {}, timing: PodTiming = {}): Promise<NodeSim> {
  const byName = new Map(NODES.map((n) => [n.name, n]));
  for (const n of NODES) {
    const created = await kube.ensure('/api/v1/nodes', nodeObject(n));
    // Preserve restored capacity, boot ID, taints and conditions.
    if (created) await kube.merge(`/api/v1/nodes/${n.name}/status`, { status: nodeStatus(n) });
  }
  const renew = async (n: NodeSpec) => {
    const path = `/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases/${n.name}`;
    const spec = { holderIdentity: n.name, leaseDurationSeconds: LEASE_SECONDS, renewTime: new Date().toISOString().replace('Z', '000Z') };
    const cur = await kube.getOr(path);
    if (cur) await kube.merge(path, { spec });
    else await kube.ensure('/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases', { apiVersion: 'coordination.k8s.io/v1', kind: 'Lease', metadata: { name: n.name, namespace: 'kube-node-lease' }, spec });
  };
  // The kubelet reports its pods again: the node lifecycle controller set them Ready=False while the node was away.
  const readyPods = async (n: NodeSpec) => {
    const pods = await kube.get(`/api/v1/pods?fieldSelector=${encodeURIComponent(`spec.nodeName=${n.name}`)}`).catch(() => ({ items: [] as Obj[] }));
    const t = now();
    for (const p of pods.items ?? []) {
      if (p.metadata.deletionTimestamp || p.status?.phase !== 'Running') continue;
      const conds = (p.status?.conditions ?? []).map((c: Obj) => (c.type === 'Ready' || c.type === 'ContainersReady') && c.status !== 'True' ? { ...c, status: 'True', reason: undefined, message: undefined, lastTransitionTime: t } : c);
      const cs = (p.status?.containerStatuses ?? []).map((c: Obj) => ({ ...c, ready: true }));
      await kube.merge(apiPath('v1', 'pods', p.metadata.namespace, p.metadata.name, 'status'), { status: { conditions: conds, containerStatuses: cs } }).catch((e) => onLog(`pod ${p.metadata.name}: ${String(e)}`));
    }
  };
  // Like a real kubelet, a live node posts Ready again if the controller marked it
  // NotReady while the tab was throttled (a background tab runs timers rarely).
  // Only the conditions are posted, so a lab's own node size stays as it was set.
  const heal = async (n: NodeSpec) => {
    const node = await kube.getOr(`/api/v1/nodes/${n.name}`);
    const ready = (node?.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
    if (!node || ready?.status === 'True') return;
    await kube.merge(`/api/v1/nodes/${n.name}/status`, { status: { conditions: nodeStatus(n).conditions } });
    await readyPods(n);
  };
  // The leases are renewed on a timer of their own, all three at once, as each kubelet renews its own:
  // when the renewal waited behind the slower heal pass (a pod list and a status write per pod) on a
  // platform busy with earlier labs' applications, the leases expired and the servers went NotReady
  // in turn with nothing wrong (personas C1 round 2, 18.12.2026).
  let renewing = false;
  const renewAll = async () => {
    if (renewing) return;
    renewing = true;
    try { await Promise.all(NODES.filter((n) => !down.has(n.name)).map((n) => renew(n).catch((e) => onLog(`lease ${n.name}: ${String(e)}`)))); }
    finally { renewing = false; }
  };
  let healing = false;
  const healAll = async () => {
    if (healing) return;
    healing = true;
    try { for (const n of NODES) if (!down.has(n.name)) await heal(n).catch((e) => onLog(`node ${n.name}: ${String(e)}`)); }
    finally { healing = false; }
  };
  const beat = async () => { await renewAll(); await healAll(); };
  await beat();
  const timer = setInterval(() => void renewAll(), 5_000);
  const healTimer = setInterval(() => void healAll(), 5_000);
  const onVisible = () => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') void beat(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);

  // A pod whose volume cannot be set up waits in ContainerCreating; the kubelet repeats the
  // FailedMount event while it retries (the event's count grows), and the recheck below runs the pod again.
  const mountFailed = async (pod: Obj, message: string) => {
    const ns = pod.metadata.namespace;
    const path = apiPath('v1', 'pods', ns, pod.metadata.name);
    const t = now();
    const waiting = (pod.status?.containerStatuses ?? []).every((c: Obj) => c.state?.waiting?.reason === 'ContainerCreating') && (pod.status?.containerStatuses ?? []).length > 0;
    if (!waiting) {
      await kube.merge(`${path}/status`, {
        status: {
          phase: 'Pending', hostIP: byName.get(pod.spec.nodeName)?.ip, startTime: pod.status?.startTime ?? t,
          conditions: [
            { type: 'PodReadyToStartContainers', status: 'False', lastTransitionTime: t },
            { type: 'Initialized', status: 'True', lastTransitionTime: t },
            { type: 'Ready', status: 'False', reason: 'ContainersNotReady', message: `containers with unready status: [${(pod.spec.containers ?? []).map((c: Obj) => c.name).join(' ')}]`, lastTransitionTime: t },
            { type: 'ContainersReady', status: 'False', reason: 'ContainersNotReady', message: `containers with unready status: [${(pod.spec.containers ?? []).map((c: Obj) => c.name).join(' ')}]`, lastTransitionTime: t },
            { type: 'PodScheduled', status: 'True', lastTransitionTime: t },
          ],
          containerStatuses: (pod.spec.containers ?? []).map((c: Obj) => ({ name: c.name, image: c.image, imageID: '', ready: false, started: false, restartCount: 0, state: { waiting: { reason: 'ContainerCreating' } } })),
        },
      }).catch((e) => onLog(`pod ${pod.metadata.name}: ${String(e)}`));
    }
    const name = `${pod.metadata.name}.failedmount`;
    const ev = apiPath('v1', 'events', ns, name);
    const cur = await kube.getOr(ev);
    if (cur && cur.involvedObject?.uid === pod.metadata.uid) {
      if (Date.now() - Date.parse(cur.lastTimestamp ?? t) >= 20_000) await kube.merge(ev, { count: (cur.count ?? 1) + 1, lastTimestamp: t, message }).catch(() => {});
      return;
    }
    if (cur) await kube.del(ev).catch(() => {});
    await kube.create(apiPath('v1', 'events', ns), { apiVersion: 'v1', kind: 'Event', metadata: { name, namespace: ns }, involvedObject: { apiVersion: 'v1', kind: 'Pod', name: pod.metadata.name, namespace: ns, uid: pod.metadata.uid }, type: 'Warning', reason: 'FailedMount', message, source: { component: 'kubelet', host: pod.spec?.nodeName }, reportingComponent: 'kubelet', firstTimestamp: t, lastTimestamp: t, count: 1 }).catch(() => {});
  };
  const mountTimer = setInterval(() => void (async () => {
    for (const ns of VOLUME_CHECKED_NAMESPACES) {
      const pods: Obj[] = (await kube.get(`/api/v1/namespaces/${ns}/pods`).catch(() => ({ items: [] }))).items ?? [];
      for (const p of pods) if (p.status?.phase === 'Pending' && !p.status?.podIP && p.spec?.nodeName && !p.metadata.deletionTimestamp) await onPod('MODIFIED', p).catch(() => {});
    }
  })(), 5_000);

  // Pods bound to our nodes: Running (Job pods: Succeeded after a moment); deleted ones confirmed.
  const podAddresses = new Map<string, string>();
  const dying = new Set<string>();
  const starting = new Map<string, number>();
  const onPod = async (type: string, pod: Obj) => {
    if (type === 'DELETED') { podAddresses.delete(pod.metadata.uid); return; }
    if (pod.status?.podIP) podAddresses.set(pod.metadata.uid, pod.status.podIP);
    const node = byName.get(pod.spec?.nodeName ?? '');
    if (!node || down.has(node.name)) return;
    const path = apiPath('v1', 'pods', pod.metadata.namespace, pod.metadata.name);
    if (pod.metadata.deletionTimestamp) {
      const kill = () => kube.del(path, { apiVersion: 'v1', kind: 'DeleteOptions', gracePeriodSeconds: 0 }).catch(() => {});
      // A short grace period lets a watch show the pod as Terminating, as a real kubelet would.
      if (!timing.graceMs) await kill();
      else if (!dying.has(pod.metadata.uid)) {
        dying.add(pod.metadata.uid);
        setTimeout(() => { dying.delete(pod.metadata.uid); void kill(); }, timing.graceMs);
      }
      return;
    }
    const phase = pod.status?.phase ?? 'Pending';
    const isJob = (pod.metadata.ownerReferences ?? []).some((o: Obj) => o.kind === 'Job');
    if (phase === 'Pending' && !pod.status?.podIP && timing.startMs) {
      // Stay Pending for a moment, so a watch shows the pod before it runs; a status touch calls the informer again.
      const uid: string = pod.metadata.uid;
      if (!starting.has(uid)) {
        starting.set(uid, Date.now() + timing.startMs);
        setTimeout(() => void kube.merge(`${path}/status`, { status: { conditions: [{ type: 'PodScheduled', status: 'True', lastTransitionTime: now() }] } }).catch(() => {}), timing.startMs);
        return;
      }
      if (Date.now() < starting.get(uid)! - 200) return;
      starting.delete(uid);
    }
    if (phase === 'Pending' && !pod.status?.podIP && VOLUME_CHECKED_NAMESPACES.has(pod.metadata.namespace)) {
      const missing = await missingVolume(kube, pod);
      if (missing) {
        await mountFailed(pod, missing);
        return;
      }
    }
    if (phase === 'Pending' && !pod.status?.podIP) {
      // Kube-OVN gives the address a pod asks for (a VM keeps its own across nodes); otherwise the next one of the node's range.
      const asked: string | undefined = pod.metadata.annotations?.['ovn.kubernetes.io/ip_address'];
      const prefix = node.podCIDR.split('.').slice(0, 3).join('.');
      const used = new Set(podAddresses.values());
      const ip = asked ?? podAddresses.get(pod.metadata.uid) ?? Array.from({ length: 245 }, (_, i) => `${prefix}.${i + 10}`).find((candidate) => !used.has(candidate));
      if (!ip) { onLog(`pod ${pod.metadata.name}: pod CIDR ${node.podCIDR} exhausted`); return; }
      podAddresses.set(pod.metadata.uid, ip);
      const t = now();
      const running = (pod.spec.containers ?? []).map((c: Obj) => ({
        name: c.name, image: c.image, imageID: `${c.image}@sha256:${'0'.repeat(64)}`, containerID: `containerd://${crypto.randomUUID().replace(/-/g, '')}`,
        ready: !isJob, started: true, restartCount: 0, state: { running: { startedAt: t } },
      }));
      await kube.merge(`${path}/status`, {
        status: {
          phase: 'Running', hostIP: node.ip, hostIPs: [{ ip: node.ip }], podIP: ip, podIPs: [{ ip }], startTime: t, qosClass: pod.status?.qosClass ?? 'Burstable',
          conditions: [
            { type: 'PodReadyToStartContainers', status: 'True', lastTransitionTime: t },
            { type: 'Initialized', status: 'True', lastTransitionTime: t },
            { type: 'Ready', status: isJob ? 'False' : 'True', lastTransitionTime: t },
            { type: 'ContainersReady', status: isJob ? 'False' : 'True', lastTransitionTime: t },
            { type: 'PodScheduled', status: 'True', lastTransitionTime: t },
          ],
          containerStatuses: running,
        },
      }).catch((e) => onLog(`pod ${pod.metadata.name}: ${String(e)}`));
      if (isJob) {
        setTimeout(() => {
          const t2 = now();
          const done = running.map((c: Obj) => ({ ...c, ready: false, started: false, state: { terminated: { exitCode: 0, reason: 'Completed', startedAt: t, finishedAt: t2, containerID: c.containerID } } }));
          void kube.merge(`${path}/status`, { status: { phase: 'Succeeded', containerStatuses: done, conditions: [{ type: 'Ready', status: 'False', reason: 'PodCompleted', lastTransitionTime: t2 }, { type: 'Initialized', status: 'True', reason: 'PodCompleted', lastTransitionTime: t }, { type: 'PodScheduled', status: 'True', lastTransitionTime: t }] } }).catch(() => {});
        }, 2000);
      }
    }
  };
  const stopPods = kube.informer('/api/v1/pods', onPod);

  // Storage: LINSTOR provisions a volume for every claim of its classes; two replicas on two nodes.
  const refusedClaims = new Set<string>();
  const stopPvc = kube.informer('/api/v1/persistentvolumeclaims', async (type, pvc) => {
    // The claim is gone: its volume's reclaim policy is Delete, so the CSI provisioner deletes the volume and LINSTOR frees its replicas.
    if (type === 'DELETED') {
      const pv = await kube.getOr(`/api/v1/persistentvolumes/pvc-${pvc.metadata.uid}`);
      if (pv && pv.spec?.persistentVolumeReclaimPolicy === 'Delete') await kube.del(`/api/v1/persistentvolumes/${pv.metadata.name}`).catch((e) => onLog(`pv ${pv.metadata.name}: ${String(e)}`));
      return;
    }
    if (pvc.spec?.volumeName) {
      // CSI expansion grows the existing volume; Kubernetes never shrinks PVCs.
      const storage = pvc.spec.resources?.requests?.storage;
      const volume = await kube.getOr(apiPath('v1', 'persistentvolumes', undefined, pvc.spec.volumeName));
      if (volume && storage && quantityBytes(storage) > quantityBytes(volume.spec?.capacity?.storage ?? '0')) {
        await kube.merge(apiPath('v1', 'persistentvolumes', undefined, pvc.spec.volumeName), { spec: { capacity: { storage } } });
        await kube.merge(apiPath('v1', 'persistentvolumeclaims', pvc.metadata.namespace, pvc.metadata.name, 'status'), { status: { capacity: { storage } } });
      }
      return;
    }
    // A claim without a class waits: with no default class the API server's admission left it empty, and
    // the PV controller of kube.wasm reports «no persistent volumes available for this claim and no storage
    // class is set» until a default class appears and is assigned to it (golden 06, keycloak-db-1).
    const sc: string | undefined = pvc.spec?.storageClassName;
    if (!sc || !/^(replicated|local)$/.test(sc)) return;
    const pvName = `pvc-${pvc.metadata.uid}`;
    // `local` is LINSTOR with the storage layer only and allowRemoteVolumeAccess false: the driver refuses a
    // ReadWriteMany claim, which is what CDI asks for a VMDisk (stand-c2-2026-12-30/12-vm-local-disk.txt).
    // On the stand the refusal came once the importer pod had a node; here it comes at once, since the
    // in-tab CDI creates its importer only after the claim is bound.
    if (sc === 'local' && (pvc.spec?.accessModes ?? []).includes('ReadWriteMany')) {
      if (refusedClaims.has(pvc.metadata.uid)) return;
      refusedClaims.add(pvc.metadata.uid);
      const t = now();
      await kube.create(apiPath('v1', 'events', pvc.metadata.namespace), {
        apiVersion: 'v1', kind: 'Event', metadata: { name: `${pvc.metadata.name}.${pvc.metadata.uid.slice(0, 8)}`, namespace: pvc.metadata.namespace },
        involvedObject: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', name: pvc.metadata.name, namespace: pvc.metadata.namespace, uid: pvc.metadata.uid },
        type: 'Warning', reason: 'ProvisioningFailed', source: { component: 'linstor.csi.linbit.com_linstor-csi-controller' },
        message: 'Volume provisioning failed with infeasible error. Retries will be delayed. rpc error: code = InvalidArgument desc = ReadWriteMany volumes require a DRBD layer or shared storage',
        firstTimestamp: t, lastTimestamp: t, count: 1,
      }).catch((e) => onLog(`event ${pvc.metadata.name}: ${String(e)}`));
      return;
    }
    const nodes = NODES.map((n) => n.name);
    // `local` binds when the first pod is scheduled (WaitForFirstConsumer): the
    // scheduler names the node in this annotation and the volume lives there.
    const selected: string | undefined = pvc.metadata.annotations?.['volume.kubernetes.io/selected-node'];
    if (sc === 'local' && !selected) return;
    const first = sc === 'local' ? nodes.indexOf(selected!) : volumes++ % nodes.length;
    // replicated: autoPlace "3" of the v1.8 docs (getting-started/install-cozystack), one copy on each of the three nodes.
    const replicas = sc === 'replicated' ? nodes.slice(0, 3) : [nodes[first]];
    await kube.ensure('/api/v1/persistentvolumes', {
      apiVersion: 'v1', kind: 'PersistentVolume',
      metadata: { name: pvName, annotations: { 'pv.kubernetes.io/provisioned-by': 'linstor.csi.linbit.com', 'dt.cozystack-kw/replicas': replicas.join(',') } },
      spec: {
        capacity: { storage: pvc.spec.resources?.requests?.storage ?? '1Gi' },
        accessModes: pvc.spec.accessModes ?? ['ReadWriteOnce'],
        persistentVolumeReclaimPolicy: 'Delete', storageClassName: sc, volumeMode: pvc.spec.volumeMode ?? 'Filesystem',
        claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', namespace: pvc.metadata.namespace, name: pvc.metadata.name, uid: pvc.metadata.uid },
        csi: { driver: 'linstor.csi.linbit.com', volumeHandle: pvName, fsType: 'ext4', volumeAttributes: { 'linstor.csi.linbit.com/storagePool': 'data' } },
        nodeAffinity: { required: { nodeSelectorTerms: [{ matchExpressions: [{ key: 'kubernetes.io/hostname', operator: 'In', values: sc === 'replicated' ? nodes : replicas }] }] } },
      },
    }).catch((e) => onLog(`pv ${pvName}: ${String(e)}`));
  });

  return {
    fail(name) {
      if (byName.has(name)) down.add(name);
    },
    async recover(name) {
      const n = byName.get(name);
      if (!n) return;
      down.delete(name);
      await renew(n);
      await kube.merge(`/api/v1/nodes/${n.name}/status`, { status: nodeStatus(n) });
      // The kubelet starts again after the power loss: pods deleted meanwhile are confirmed,
      // a virt-launcher (restartPolicy Never, its guest lost with the power) ends as Failed,
      // other containers are started again.
      const pods = await kube.get(`/api/v1/pods?fieldSelector=${encodeURIComponent(`spec.nodeName=${n.name}`)}`).catch(() => ({ items: [] as Obj[] }));
      const t = now();
      for (const p of (pods.items ?? []) as Obj[]) {
        const path = apiPath('v1', 'pods', p.metadata.namespace, p.metadata.name);
        if (p.metadata.deletionTimestamp) {
          await kube.del(path, { apiVersion: 'v1', kind: 'DeleteOptions', gracePeriodSeconds: 0 }).catch(() => {});
          continue;
        }
        if (p.status?.phase !== 'Running') continue;
        if (p.metadata.labels?.['kubevirt.io'] === 'virt-launcher') {
          await kube.merge(`${path}/status`, { status: { phase: 'Failed', reason: 'NodeRestart', conditions: [{ type: 'Ready', status: 'False', reason: 'PodFailed', lastTransitionTime: t }], containerStatuses: (p.status?.containerStatuses ?? []).map((c: Obj) => ({ ...c, ready: false, started: false, state: { terminated: { exitCode: 137, reason: 'Error', finishedAt: t } } })) } }).catch(() => {});
          continue;
        }
        const cs = (p.status?.containerStatuses ?? []).map((c: Obj) => ({ ...c, restartCount: (c.restartCount ?? 0) + 1, lastState: { terminated: { exitCode: 255, reason: 'Unknown', finishedAt: t } }, state: { running: { startedAt: t } } }));
        await kube.merge(`${path}/status`, { status: { containerStatuses: cs } }).catch(() => {});
      }
      await readyPods(n);
    },
    failed: () => [...down],
    stop() {
      clearInterval(timer); clearInterval(healTimer); clearInterval(mountTimer);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
      stopPods();
      stopPvc();
    },
  };
}
