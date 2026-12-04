// Storage of kube-lite (Kubernetes Deep Dive, module 6): the parts of a
// real cluster that look after persistent volumes, modelled after the pinned
// upstream versions — kube-controller-manager v1.37 (persistentvolume,
// attachdetach and volume_expand controllers), kube-scheduler v1.37
// (VolumeBinding plugin), the kubelet's NodeExpandVolume, and the CSI
// hostpath driver v1.19.0 with its sidecars (external-provisioner v6.4,
// external-attacher v4.13, external-resizer v2.3).
//
//  pvController     — binds claims to volumes, Released / Available / Lost,
//                     WaitForFirstConsumer, ExternalProvisioning
//  csiProvisioner   — PVs for claims of the hostpath class, from snapshots and
//                     clones, with nodeAffinity when the driver reports topology
//  attachDetach     — VolumeAttachment csi-<sha256> per (volume, node), the
//                     csi-attacher marks it attached, the kubelet waits for it
//  expansion        — volume_expand, csi-resizer and the kubelet's file system resize
//  scheduler hooks  — volume node affinity, delayed binding (selected-node)
//
// Event texts and reasons are copied from the upstream sources named next to
// them. Snapshots live in snapshots.ts, Velero in velero.ts.

import { ApiError, type Cluster } from './cluster';
import { has, running } from './addons';
import { IMAGES } from './images';
import { BUILTIN_KINDS, type KindInfo } from './kinds';
import type { FilterResult } from './scheduler';
import type { Table } from './kubectl/printers';
import { age, bytes, canonicalQuantity, clone, deepEqual, goDiff, hex, iso, sha256, type Obj } from './util';

export const HOSTPATH_DRIVER = 'hostpath.csi.k8s.io';
export const TOPOLOGY_KEY = 'topology.hostpath.csi/node';
const PROVISIONER_SRC = 'hostpath.csi.k8s.io_csi-hostpathplugin-0_3f1d2c7a-5b8e-4d61-9a0c-7e2b4f6d8c10';
const PV_CONTROLLER = 'persistentvolume-controller';
const SELECTED_NODE = 'volume.kubernetes.io/selected-node';

// ── resource types (storage.k8s.io, served by every cluster) ──

const kind = (k: string, plural: string, short: string[] = []): KindInfo => ({ kind: k, group: 'storage.k8s.io', version: 'v1', plural, singular: k.toLowerCase(), short, namespaced: false });
for (const info of [kind('VolumeAttachment', 'volumeattachments'), kind('CSINode', 'csinodes'), kind('VolumeAttributesClass', 'volumeattributesclasses', ['vac'])]) {
  if (!BUILTIN_KINDS.some((x) => x.kind === info.kind)) BUILTIN_KINDS.push(info);
}

// ── images of the driver and its sidecars (csi-driver-host-path v1.19.0 deploy/kubernetes-1.35/hostpath/csi-hostpath-plugin.yaml) ──

export const CSI_IMAGES = {
  hostpath: 'registry.k8s.io/sig-storage/hostpathplugin:v1.19.0',
  registrar: 'registry.k8s.io/sig-storage/csi-node-driver-registrar:v2.18.0',
  liveness: 'registry.k8s.io/sig-storage/livenessprobe:v2.20.0',
  attacher: 'registry.k8s.io/sig-storage/csi-attacher:v4.13.0',
  provisioner: 'registry.k8s.io/sig-storage/csi-provisioner:v6.4.0',
  resizer: 'registry.k8s.io/sig-storage/csi-resizer:v2.3.0',
  snapshotter: 'registry.k8s.io/sig-storage/csi-snapshotter:v8.7.0',
};
// A sidecar serves the CSI socket, not a TCP port: memMiB keeps its process running (kubelet.ts).
const sidecar = (size: number, line: string) => ({ size, ports: [], memMiB: 12, logs: [line], tools: [] });
Object.assign(IMAGES, {
  [CSI_IMAGES.hostpath]: { size: 32_505_856, ports: [9898], http: ['/healthz'], logs: ['Driver: hostpath.csi.k8s.io', 'Version: v1.19.0'], tools: [] },
  [CSI_IMAGES.registrar]: sidecar(10_485_760, 'Version: v2.18.0'),
  [CSI_IMAGES.liveness]: sidecar(9_437_184, 'Version: v2.20.0'),
  [CSI_IMAGES.attacher]: sidecar(29_360_128, 'Version: v4.13.0'),
  [CSI_IMAGES.provisioner]: sidecar(30_408_704, 'Version: v6.4.0'),
  [CSI_IMAGES.resizer]: sidecar(28_311_552, 'Version: v2.3.0'),
  [CSI_IMAGES.snapshotter]: sidecar(27_262_976, 'Version: v8.7.0'),
});

/**
 * The objects of the csi-hostpath add-on, as upstream deploys them
 * (csi-driver-host-path v1.19.0 deploy/kubernetes-1.35/hostpath/
 * csi-hostpath-driverinfo.yaml and csi-hostpath-plugin.yaml): the CSIDriver,
 * the ServiceAccount and the StatefulSet csi-hostpathplugin in namespace
 * default. Its one pod csi-hostpathplugin-0 runs the driver with all its
 * sidecars: the sample driver keeps the controller part and the node plugin
 * in the same pod.
 */
export function csiHostpathManifests(): Obj[] {
  const common = { 'app.kubernetes.io/instance': HOSTPATH_DRIVER, 'app.kubernetes.io/part-of': 'csi-driver-host-path' };
  const labels = { ...common, 'app.kubernetes.io/name': 'csi-hostpathplugin', 'app.kubernetes.io/component': 'plugin' };
  const ct = (name: string, image: string, args: string[], extra: Obj = {}) => ({ name, image, args, volumeMounts: [{ name: 'socket-dir', mountPath: '/csi' }], ...extra });
  return [
    {
      apiVersion: 'storage.k8s.io/v1',
      kind: 'CSIDriver',
      metadata: { name: HOSTPATH_DRIVER, labels: { ...common, 'app.kubernetes.io/name': HOSTPATH_DRIVER, 'app.kubernetes.io/component': 'csi-driver' } },
      // attachRequired, storageCapacity, requiresRepublish and seLinuxMount are the API server's defaults.
      spec: { attachRequired: true, fsGroupPolicy: 'File', podInfoOnMount: true, requiresRepublish: false, seLinuxMount: false, storageCapacity: false, volumeLifecycleModes: ['Persistent', 'Ephemeral'] },
    },
    { apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: 'csi-hostpathplugin-sa', namespace: 'default', labels: { ...common, 'app.kubernetes.io/name': 'csi-hostpathplugin', 'app.kubernetes.io/component': 'serviceaccount' } } },
    {
      apiVersion: 'apps/v1',
      kind: 'StatefulSet',
      metadata: { name: 'csi-hostpathplugin', namespace: 'default', labels },
      spec: {
        serviceName: 'csi-hostpathplugin',
        replicas: 1,
        selector: { matchLabels: labels },
        template: {
          metadata: { labels },
          spec: {
            serviceAccountName: 'csi-hostpathplugin-sa',
            containers: [
              ct('hostpath', CSI_IMAGES.hostpath, ['--drivername=hostpath.csi.k8s.io', '--v=5', '--endpoint=$(CSI_ENDPOINT)', '--nodeid=$(KUBE_NODE_NAME)'], { ports: [{ containerPort: 9898, name: 'healthz', protocol: 'TCP' }] }),
              ct('node-driver-registrar', CSI_IMAGES.registrar, ['--v=5', '--csi-address=/csi/csi.sock', '--kubelet-registration-path=/var/lib/kubelet/plugins/csi-hostpath/csi.sock', '--http-endpoint=:9809'], { ports: [{ containerPort: 9809, name: 'healthz', protocol: 'TCP' }] }),
              ct('liveness-probe', CSI_IMAGES.liveness, ['--csi-address=/csi/csi.sock', '--health-port=9898']),
              ct('csi-attacher', CSI_IMAGES.attacher, ['--v=5', '--csi-address=/csi/csi.sock']),
              ct('csi-provisioner', CSI_IMAGES.provisioner, ['-v=5', '--csi-address=/csi/csi.sock', '--feature-gates=Topology=true']),
              ct('csi-resizer', CSI_IMAGES.resizer, ['-v=5', '-csi-address=/csi/csi.sock']),
              ct('csi-snapshotter', CSI_IMAGES.snapshotter, ['-v=5', '--csi-address=/csi/csi.sock']),
            ],
            volumes: [{ name: 'socket-dir', hostPath: { path: '/var/lib/kubelet/plugins/csi-hostpath', type: 'DirectoryOrCreate' } }],
          },
        },
      },
    },
    {
      apiVersion: 'storage.k8s.io/v1',
      kind: 'StorageClass',
      metadata: { name: 'csi-hostpath-sc', annotations: { 'storageclass.kubernetes.io/is-default-class': 'true' } },
      provisioner: HOSTPATH_DRIVER,
      reclaimPolicy: 'Delete',
      volumeBindingMode: 'Immediate',
      allowVolumeExpansion: true,
    },
  ];
}

/** The driver's sidecars work while the plugin pod runs. */
export const driverRunning = (c: Cluster) => running(c, 'csi-hostpath');

// ── topology (K8sSetup.storageTopology) ──

/**
 * The hostpath node plugin registered on every node: a CSINode with the
 * driver, its node ID and topology key, and the node label the kubelet adds
 * for that key (NodeGetInfo → AccessibleTopology). From then on the
 * provisioner pins every PV it creates to a node.
 */
export function enableStorageTopology(c: Cluster): void {
  for (const n of c.list('Node')) {
    const name = n.metadata.name;
    if (n.metadata.labels?.[TOPOLOGY_KEY] !== name) c.put({ ...n, metadata: { ...n.metadata, labels: { ...n.metadata.labels, [TOPOLOGY_KEY]: name } } });
    const sim = c.node(name);
    if (sim) sim.labels = { ...sim.labels, [TOPOLOGY_KEY]: name };
    if (c.get('CSINode', undefined, name)) continue;
    const node = c.get('Node', undefined, name)!;
    c.put({
      apiVersion: 'storage.k8s.io/v1',
      kind: 'CSINode',
      metadata: { name, annotations: { 'storage.alpha.kubernetes.io/migrated-plugins': 'kubernetes.io/aws-ebs,kubernetes.io/azure-disk,kubernetes.io/azure-file,kubernetes.io/cinder,kubernetes.io/gce-pd,kubernetes.io/portworx-volume,kubernetes.io/vsphere-volume' }, ownerReferences: [{ apiVersion: 'v1', kind: 'Node', name, uid: node.metadata.uid }] },
      spec: { drivers: [{ name: HOSTPATH_DRIVER, nodeID: name, topologyKeys: [TOPOLOGY_KEY] }] },
    });
  }
}

/** Nodes whose CSINode lists the driver with a topology key: the provisioner's candidates. */
function topologyNodes(c: Cluster, driver: string): string[] {
  return c
    .list('CSINode')
    .filter((n) => (n.spec?.drivers ?? []).some((d: Obj) => d.name === driver && (d.topologyKeys ?? []).length))
    .map((n) => n.metadata.name);
}

// ── node selector terms ──

function termMatches(term: Obj, labels: Obj, name: string): boolean {
  for (const e of term.matchExpressions ?? []) {
    const v = labels[e.key];
    if (e.operator === 'In' && !(e.values ?? []).includes(v)) return false;
    if (e.operator === 'NotIn' && (e.values ?? []).includes(v)) return false;
    if (e.operator === 'Exists' && v === undefined) return false;
    if (e.operator === 'DoesNotExist' && v !== undefined) return false;
  }
  for (const f of term.matchFields ?? []) if (f.key === 'metadata.name' && f.operator === 'In' && !(f.values ?? []).includes(name)) return false;
  return true;
}

/** PV spec.nodeAffinity against a node (nil affinity matches every node). */
export function pvFitsNode(pv: Obj, node: Obj): boolean {
  const terms: Obj[] | undefined = pv.spec?.nodeAffinity?.required?.nodeSelectorTerms;
  if (!terms?.length) return true;
  return terms.some((t) => termMatches(t, node.metadata.labels ?? {}, node.metadata.name));
}

/** StorageClass allowedTopologies against a node's labels. */
function classAllows(sc: Obj | undefined, node: Obj): boolean {
  const terms: Obj[] = sc?.allowedTopologies ?? [];
  if (!terms.length) return true;
  return terms.some((t) => (t.matchLabelExpressions ?? []).every((e: Obj) => (e.values ?? []).includes(node.metadata.labels?.[e.key])));
}

// ── helpers ──

const claimKey = (pvc: Obj) => `${pvc.metadata.namespace}/${pvc.metadata.name}`;
const defaultClass = (c: Cluster) => c.list('StorageClass').find((s) => s.metadata.annotations?.['storageclass.kubernetes.io/is-default-class'] === 'true');
const classOf = (c: Cluster, pvc: Obj) => (pvc.spec?.storageClassName ? c.get('StorageClass', undefined, pvc.spec.storageClassName) : undefined);

/** storagehelpers.IsDelayBindingMode: the claim's class binds when a pod is scheduled. */
export function delayedBinding(c: Cluster, pvc: Obj): boolean {
  return classOf(c, pvc)?.volumeBindingMode === 'WaitForFirstConsumer';
}

function throttled(c: Cluster, obj: Obj, type: 'Normal' | 'Warning', reason: string, message: string, source: string, every = 15_000, host?: string): void {
  const last = c.eventsFor(obj).filter((e) => e.reason === reason && e.message === message).pop();
  if (last && c.now - Date.parse(last.lastTimestamp) < every) return;
  c.event(obj, type, reason, message, source, host);
}

/** Quantity of bytes as the API server prints it (resource.Quantity, BinarySI). */
export function quantity(n: number): string {
  for (const [s, f] of [['Ti', 2 ** 40], ['Gi', 2 ** 30], ['Mi', 2 ** 20], ['Ki', 2 ** 10]] as [string, number][]) if (n >= f && n % f === 0) return `${n / f}${s}`;
  return String(n);
}

/** Pods (not finished) that mount a claim. */
function podsUsing(c: Cluster, pvc: Obj): Obj[] {
  return c
    .list('Pod', pvc.metadata.namespace)
    .filter((p) => p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed' && (p.spec.volumes ?? []).some((v: Obj) => v.persistentVolumeClaim?.claimName === pvc.metadata.name));
}

/** A PV statically matching a claim (findBestMatchForClaim: the smallest that fits). */
function staticMatch(c: Cluster, pvc: Obj, node?: Obj): Obj | undefined {
  const want = bytes(pvc.spec.resources?.requests?.storage ?? '0');
  const fits = c.list('PersistentVolume').filter(
    (v) =>
      !v.spec?.claimRef &&
      (!v.status?.phase || v.status.phase === 'Available') &&
      !v.metadata.deletionTimestamp &&
      (!pvc.spec.volumeName || pvc.spec.volumeName === v.metadata.name) &&
      (v.spec.storageClassName ?? '') === (pvc.spec.storageClassName ?? '') &&
      bytes(v.spec.capacity?.storage ?? '0') >= want &&
      (pvc.spec.accessModes ?? []).every((mode: string) => (v.spec.accessModes ?? []).includes(mode)) &&
      (v.spec.volumeMode ?? 'Filesystem') === (pvc.spec.volumeMode ?? 'Filesystem') &&
      Object.entries(pvc.spec.selector?.matchLabels ?? {}).every(([key, value]) => v.metadata.labels?.[key] === value) &&
      (!node || pvFitsNode(v, node)),
  );
  return fits.sort((a, b) => bytes(a.spec.capacity?.storage) - bytes(b.spec.capacity?.storage))[0];
}

function setPvPhase(c: Cluster, pv: Obj, phase: string): void {
  if (pv.status?.phase === phase) return;
  c.putStatus(pv, { ...pv.status, phase, lastPhaseTransitionTime: iso(c.now) });
}

// ── the PV controller (kube-controller-manager, pkg/controller/volume/persistentvolume/pv_controller.go) ──

function pvController(c: Cluster): void {
  for (let pvc of c.list('PersistentVolumeClaim')) {
    if (pvc.metadata.deletionTimestamp) continue;
    if (pvc.status?.phase === 'Bound') {
      // pv_controller.go syncBoundClaim (a claim marked Bound by hand, without a volume name, is left alone)
      if (pvc.spec.volumeName && !c.get('PersistentVolume', undefined, pvc.spec.volumeName)) c.putStatus(pvc, { ...pvc.status, phase: 'Lost' }), throttled(c, c.get('PersistentVolumeClaim', pvc.metadata.namespace, pvc.metadata.name)!, 'Warning', 'ClaimLost', 'Bound claim has lost its PersistentVolume. Data on the volume is lost!', PV_CONTROLLER, 3_600_000);
      continue;
    }
    if (pvc.status?.phase === 'Lost') continue;
    // Retroactive default StorageClass assignment (on since v1.28).
    if (pvc.spec.storageClassName === undefined) {
      const d = defaultClass(c);
      if (d) pvc = c.put({ ...pvc, spec: { ...pvc.spec, storageClassName: d.metadata.name } });
    }
    const delay = delayedBinding(c, pvc);
    const prebound = c.list('PersistentVolume').find((v) => v.spec?.claimRef?.uid === pvc.metadata.uid || (v.spec?.claimRef && `${v.spec.claimRef.namespace}/${v.spec.claimRef.name}` === claimKey(pvc) && !v.spec.claimRef.uid));
    // findBestMatchForClaim(claim, delayBinding): in delayed mode the scheduler picks the volume.
    const pv = prebound ?? (delay ? undefined : staticMatch(c, pvc));
    if (pv) {
      if (pv.spec.claimRef?.uid !== pvc.metadata.uid) c.put({ ...pv, spec: { ...pv.spec, claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', name: pvc.metadata.name, namespace: pvc.metadata.namespace, uid: pvc.metadata.uid, resourceVersion: pvc.metadata.resourceVersion } } });
      const fresh = c.get('PersistentVolume', undefined, pv.metadata.name)!;
      c.put({
        ...pvc,
        metadata: { ...pvc.metadata, annotations: { ...(pvc.metadata.annotations ?? {}), 'pv.kubernetes.io/bind-completed': 'yes', ...(prebound && !prebound.spec.claimRef?.uid ? {} : { 'pv.kubernetes.io/bound-by-controller': 'yes' }) } },
        spec: { ...pvc.spec, volumeName: pv.metadata.name },
        status: { phase: 'Bound', accessModes: fresh.spec.accessModes, capacity: fresh.spec.capacity },
      });
      setPvPhase(c, c.get('PersistentVolume', undefined, pv.metadata.name)!, 'Bound');
      continue;
    }
    const cls: string | undefined = pvc.spec.storageClassName;
    const selected = pvc.metadata.annotations?.[SELECTED_NODE];
    // syncUnboundClaim: the order of the switch there.
    if (delay && !selected) {
      // emitEventForUnboundDelayBindingClaim
      const waiting = c.list('Pod', pvc.metadata.namespace).filter((p) => !p.spec.nodeName && (p.spec.volumes ?? []).some((v: Obj) => v.persistentVolumeClaim?.claimName === pvc.metadata.name));
      const msg = waiting.length > 1 ? `waiting for pods ${waiting.map((p) => p.metadata.name).join(',')} to be scheduled` : waiting.length ? `waiting for pod ${waiting[0].metadata.name} to be scheduled` : 'waiting for first consumer to be created before binding';
      throttled(c, pvc, 'Normal', waiting.length ? 'WaitForPodScheduled' : 'WaitForFirstConsumer', msg, PV_CONTROLLER);
      continue;
    }
    if (cls === undefined || cls === '') {
      throttled(c, pvc, 'Normal', 'FailedBinding', 'no persistent volumes available for this claim and no storage class is set', PV_CONTROLLER);
      continue;
    }
    const sc = c.get('StorageClass', undefined, cls);
    if (!sc) {
      // findProvisionablePlugin: the class lister's NotFound error.
      throttled(c, pvc, 'Warning', 'ProvisioningFailed', `storageclass.storage.k8s.io "${cls}" not found`, PV_CONTROLLER);
      continue;
    }
    if (pvc.metadata.annotations?.['volume.kubernetes.io/storage-provisioner'] !== sc.provisioner) {
      pvc = c.put({ ...pvc, metadata: { ...pvc.metadata, annotations: { ...(pvc.metadata.annotations ?? {}), 'volume.beta.kubernetes.io/storage-provisioner': sc.provisioner, 'volume.kubernetes.io/storage-provisioner': sc.provisioner } } });
    }
    throttled(
      c,
      pvc,
      'Normal',
      'ExternalProvisioning',
      `Waiting for a volume to be created either by the external provisioner '${sc.provisioner}' or manually by the system administrator. If volume creation is delayed, please verify that the provisioner is running and correctly registered.`,
      PV_CONTROLLER,
    );
  }
  // syncVolume: Available without a claim; Released (Retain) or deleted (Delete) once the claim is gone.
  for (const pv of c.list('PersistentVolume')) {
    const ref = pv.spec?.claimRef;
    if (!ref) {
      setPvPhase(c, pv, 'Available');
      continue;
    }
    if (!ref.uid) continue; // pre-bound by the user: waits for its claim
    const claim = c.get('PersistentVolumeClaim', ref.namespace, ref.name);
    if (claim && claim.metadata.uid === ref.uid) continue;
    if (pv.status?.phase === 'Released' || pv.status?.phase === 'Failed') continue;
    if (pv.status?.phase !== 'Bound') continue; // a fresh dynamic PV waits for the binder
    if (pv.spec.persistentVolumeReclaimPolicy === 'Delete') {
      // A volume of an external provisioner goes Released, then its provisioner deletes it.
      if (pv.spec.csi && pv.metadata.annotations?.['pv.kubernetes.io/provisioned-by']) setPvPhase(c, pv, 'Released');
      else c.remove('PersistentVolume', undefined, pv.metadata.name);
    } else setPvPhase(c, pv, 'Released');
  }
}

// ── the hostpath provisioner (external-provisioner v6.4.0 + sig-storage-lib-external-provisioner v13.1.0) ──

/** Volume data keys (kubectl/podshell.ts): a PV's files live under pv:<uid>, a snapshot's under snap:<content>. */
export const pvDataKey = (pv: Obj) => `pv:${pv.metadata.uid}`;
export const snapDataKey = (content: string) => `snap:${content}`;

function dataSourceFiles(c: Cluster, pvc: Obj): { files?: Record<string, string>; error?: string } {
  const ds = pvc.spec.dataSourceRef ?? pvc.spec.dataSource;
  if (!ds) return {};
  const ns = pvc.metadata.namespace;
  const wrap = (m: string) => ({ error: `error getting handle for DataSource Type ${ds.kind} by Name ${ds.name}: ${m}` }); // controller.go:701
  if (ds.kind === 'VolumeSnapshot') {
    const vs = c.kinds.byKind('VolumeSnapshot') ? c.get('VolumeSnapshot', ns, ds.name) : undefined;
    if (!vs) return wrap(`error getting snapshot ${ds.name} from api server: volumesnapshots.snapshot.storage.k8s.io "${ds.name}" not found`); // controller.go:1292
    if (vs.metadata.deletionTimestamp) return wrap(`snapshot ${ds.name} is being deleted`);
    const content = vs.status?.boundVolumeSnapshotContentName;
    if (!content || !vs.status?.readyToUse) return wrap(`snapshot ${ds.name} is not Ready`); // controller.go:1329
    const size = bytes(vs.status.restoreSize ?? '0');
    const want = bytes(pvc.spec.resources?.requests?.storage ?? '0');
    if (want < size) return wrap(`requested volume size ${want} is less than the size ${size} for the source snapshot ${ds.name}`); // controller.go:1355
    return { files: clone(c.volumeFiles[snapDataKey(content)] ?? {}) };
  }
  if (ds.kind === 'PersistentVolumeClaim') {
    const src = c.get('PersistentVolumeClaim', ns, ds.name);
    const srcPv = src?.status?.phase === 'Bound' ? c.get('PersistentVolume', undefined, src.spec.volumeName) : undefined;
    if (!srcPv) return wrap('claim in dataSource not bound or invalid'); // controller.go:1234
    return { files: clone(c.volumeFiles[pvDataKey(srcPv)] ?? {}) };
  }
  return {};
}

function csiProvisioner(c: Cluster): void {
  for (const pvc of c.list('PersistentVolumeClaim')) {
    if (pvc.status?.phase === 'Bound' || pvc.metadata.deletionTimestamp) continue;
    const sc = classOf(c, pvc);
    if (!sc || sc.provisioner !== HOSTPATH_DRIVER) continue;
    const selected = pvc.metadata.annotations?.[SELECTED_NODE];
    if (sc.volumeBindingMode === 'WaitForFirstConsumer' && !selected) continue;
    const name = `pvc-${pvc.metadata.uid}`;
    if (c.get('PersistentVolume', undefined, name)) continue;
    if (c.list('PersistentVolume').some((v) => v.spec?.claimRef?.uid === pvc.metadata.uid)) continue;
    c.event(pvc, 'Normal', 'Provisioning', `External provisioner is provisioning volume for claim "${claimKey(pvc)}"`, PROVISIONER_SRC); // controller.go:1496
    const source = dataSourceFiles(c, pvc);
    if (source.error) {
      throttled(c, pvc, 'Warning', 'ProvisioningFailed', source.error, PROVISIONER_SRC);
      continue;
    }
    // Topology: the hostpath driver answers CreateVolume with the node it put the volume on.
    let node: string | undefined;
    const candidates = topologyNodes(c, HOSTPATH_DRIVER);
    if (candidates.length) {
      // The sample driver's controller part creates the volume on the node it runs on
      // (hostpath controllerserver.go: AccessibleTopology is its own --nodeid).
      const own = c.get('Pod', 'default', 'csi-hostpathplugin-0')?.spec?.nodeName;
      if (selected) node = selected;
      else if (own && candidates.includes(own)) node = own;
      else {
        const allowed = candidates.filter((n) => {
          const obj = c.get('Node', undefined, n);
          return obj && classAllows(sc, obj);
        });
        const pick = allowed.length ? allowed : candidates;
        node = pick[parseInt(hex(sha256(pvc.metadata.uid)).slice(0, 8), 16) % pick.length];
      }
    }
    const uid = pvc.metadata.uid as string;
    const pv = c.put({
      apiVersion: 'v1',
      kind: 'PersistentVolume',
      metadata: { name, annotations: { 'pv.kubernetes.io/provisioned-by': HOSTPATH_DRIVER, 'volume.kubernetes.io/provisioner-deletion-secret-name': '', 'volume.kubernetes.io/provisioner-deletion-secret-namespace': '' }, finalizers: ['external-provisioner.volume.kubernetes.io/finalizer', 'kubernetes.io/pv-protection'] },
      spec: {
        accessModes: pvc.spec.accessModes ?? ['ReadWriteOnce'],
        capacity: { storage: pvc.spec.resources?.requests?.storage ?? '1Gi' },
        claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', name: pvc.metadata.name, namespace: pvc.metadata.namespace, uid, resourceVersion: pvc.metadata.resourceVersion },
        csi: { driver: HOSTPATH_DRIVER, volumeHandle: uid.replace(/-/g, '').slice(0, 8) + '-' + uid.slice(9, 13) + '-11f0-a1b2-0242ac120002', volumeAttributes: { kind: 'file', 'storage.kubernetes.io/csiProvisionerIdentity': '1763456400000-7351-hostpath.csi.k8s.io' } },
        ...(node ? { nodeAffinity: { required: { nodeSelectorTerms: [{ matchExpressions: [{ key: TOPOLOGY_KEY, operator: 'In', values: [node] }] }] } } } : {}),
        persistentVolumeReclaimPolicy: sc.reclaimPolicy ?? 'Delete',
        storageClassName: sc.metadata.name,
        volumeMode: pvc.spec.volumeMode ?? 'Filesystem',
      },
      status: { phase: 'Pending' },
    });
    if (source.files) c.volumeFiles[pvDataKey(pv)] = source.files;
    c.event(pvc, 'Normal', 'ProvisioningSucceeded', `Successfully provisioned volume ${name}`, PROVISIONER_SRC); // volume_store.go:171
  }
  // Released volumes of the driver with reclaimPolicy Delete: DeleteVolume, then the PV goes.
  for (const pv of c.list('PersistentVolume')) {
    if (pv.status?.phase === 'Released' && pv.spec?.persistentVolumeReclaimPolicy === 'Delete' && pv.spec?.csi?.driver === HOSTPATH_DRIVER && pv.metadata.annotations?.['pv.kubernetes.io/provisioned-by'] === HOSTPATH_DRIVER) {
      c.remove('PersistentVolume', undefined, pv.metadata.name);
    }
  }
}

// ── the scheduler's VolumeBinding plugin (pkg/scheduler/framework/plugins/volumebinding/binder.go) ──

const ERR_NODE_CONFLICT = "node(s) didn't match PersistentVolume's node affinity"; // binder.go:66
const ERR_BIND_CONFLICT = "node(s) didn't find available persistent volumes to bind"; // binder.go:64

function claimsOf(c: Cluster, pod: Obj): Obj[] {
  return (pod.spec.volumes ?? [])
    .map((v: Obj) => v.persistentVolumeClaim?.claimName)
    .filter(Boolean)
    .map((n: string) => c.get('PersistentVolumeClaim', pod.metadata.namespace, n))
    .filter(Boolean) as Obj[];
}

/** Filter: bound volumes must be reachable from the node; delayed claims need a volume or a provisioner there. */
export function volumeBindingFilter(c: Cluster, pod: Obj, results: FilterResult[]): void {
  const claims = claimsOf(c, pod);
  if (!claims.length) return;
  for (const r of results) {
    if (!r.ok) continue;
    const node = c.get('Node', undefined, r.node);
    if (!node) continue;
    const reasons: string[] = [];
    for (const pvc of claims) {
      if (pvc.status?.phase === 'Bound') {
        const pv = c.get('PersistentVolume', undefined, pvc.spec.volumeName);
        if (pv && !pvFitsNode(pv, node) && !reasons.includes(ERR_NODE_CONFLICT)) reasons.push(ERR_NODE_CONFLICT);
      } else if (delayedBinding(c, pvc)) {
        if (staticMatch(c, pvc, node)) continue;
        const sc = classOf(c, pvc)!;
        const provisionable = sc.provisioner !== 'kubernetes.io/no-provisioner' && classAllows(sc, node);
        if (!provisionable && !reasons.includes(ERR_BIND_CONFLICT)) reasons.push(ERR_BIND_CONFLICT);
      }
    }
    if (reasons.length) Object.assign(r, { ok: false, plugin: 'VolumeBinding', reason: reasons.join(', ') });
  }
}

/**
 * PreBind: delayed claims get their volume for the chosen node — a matching
 * static PV is pre-bound (claimRef), otherwise the claim is annotated with
 * volume.kubernetes.io/selected-node for the provisioner. The pod is bound
 * to the node only when all its claims are Bound.
 */
export function volumesPreBound(c: Cluster, pod: Obj, nodeName: string): boolean {
  const node = c.get('Node', undefined, nodeName);
  let ready = true;
  for (const pvc of claimsOf(c, pod)) {
    if (pvc.status?.phase === 'Bound' || !delayedBinding(c, pvc)) continue;
    ready = false;
    if (c.list('PersistentVolume').some((v) => v.spec?.claimRef?.uid === pvc.metadata.uid)) continue;
    const pv = node && staticMatch(c, pvc, node);
    if (pv) {
      c.put({ ...pv, spec: { ...pv.spec, claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', name: pvc.metadata.name, namespace: pvc.metadata.namespace, uid: pvc.metadata.uid, resourceVersion: pvc.metadata.resourceVersion } } });
      continue;
    }
    if (pvc.metadata.annotations?.[SELECTED_NODE] !== nodeName) c.put({ ...pvc, metadata: { ...pvc.metadata, annotations: { ...(pvc.metadata.annotations ?? {}), [SELECTED_NODE]: nodeName } } });
  }
  return ready;
}

// ── attach / detach (pkg/controller/volume/attachdetach, external-attacher v4.13.0) ──

const attachRequired = (c: Cluster, driver: string) => c.get('CSIDriver', undefined, driver)?.spec?.attachRequired !== false;
/** csi_attacher.go getAttachmentName: "csi-" + sha256(volumeHandle + driver + nodeName). */
export const attachmentName = (handle: string, driver: string, node: string) => `csi-${hex(sha256(handle + driver + node))}`;

/** The VolumeAttachments a running pod needs on its node. */
function wantedAttachments(c: Cluster, pod: Obj): { name: string; pv: Obj }[] {
  if (!pod.spec.nodeName) return [];
  const out: { name: string; pv: Obj }[] = [];
  for (const pvc of claimsOf(c, pod)) {
    if (pvc.status?.phase !== 'Bound') continue;
    const pv = c.get('PersistentVolume', undefined, pvc.spec.volumeName);
    const csi = pv?.spec?.csi;
    if (!csi || !attachRequired(c, csi.driver)) continue;
    out.push({ name: attachmentName(csi.volumeHandle, csi.driver, pod.spec.nodeName), pv: pv! });
  }
  return out;
}

/** Kubelet hook: containers start only once every CSI volume of the pod is attached to its node. */
export function volumesAttached(c: Cluster, pod: Obj): boolean {
  return wantedAttachments(c, pod).every((w) => c.get('VolumeAttachment', undefined, w.name)?.status?.attached === true);
}

function attachDetach(c: Cluster): void {
  const wanted = new Map<string, { pv: Obj; node: string; pods: Obj[] }>();
  for (const pod of c.list('Pod')) {
    if (pod.status?.phase === 'Succeeded' || pod.status?.phase === 'Failed') continue;
    for (const w of wantedAttachments(c, pod)) {
      const e = wanted.get(w.name) ?? { pv: w.pv, node: pod.spec.nodeName as string, pods: [] as Obj[] };
      e.pods.push(pod);
      wanted.set(w.name, e);
    }
  }
  for (const [name, w] of wanted) {
    const va = c.get('VolumeAttachment', undefined, name);
    if (!va) {
      c.put({ apiVersion: 'storage.k8s.io/v1', kind: 'VolumeAttachment', metadata: { name }, spec: { attacher: w.pv.spec.csi.driver, nodeName: w.node, source: { persistentVolumeName: w.pv.metadata.name } }, status: { attached: false } });
      continue;
    }
    for (const pod of w.pods) {
      if (va.status?.attached) {
        // operation_generator.go:305 GenerateMsg("AttachVolume.Attach succeeded", "")
        const msg = `AttachVolume.Attach succeeded for volume "${w.pv.metadata.name}"`;
        if (!c.eventsFor(pod).some((e) => e.reason === 'SuccessfulAttachVolume' && e.message === msg)) c.event(pod, 'Normal', 'SuccessfulAttachVolume', msg, 'attachdetach-controller');
      } else if (c.now - Date.parse(va.metadata.creationTimestamp) >= 120_000) {
        throttled(c, pod, 'Warning', 'FailedAttachVolume', `AttachVolume.Attach failed for volume "${w.pv.metadata.name}" : timed out waiting for external-attacher of ${w.pv.spec.csi.driver} CSI driver to attach volume ${w.pv.spec.csi.volumeHandle}`, 'attachdetach-controller', 120_000);
      }
    }
  }
  for (const va of c.list('VolumeAttachment')) if (!wanted.has(va.metadata.name)) c.remove('VolumeAttachment', undefined, va.metadata.name);
}

function csiAttacher(c: Cluster): void {
  for (const va of c.list('VolumeAttachment')) {
    if (va.spec?.attacher !== HOSTPATH_DRIVER || va.status?.attached) continue;
    const marked = c.put({ ...va, metadata: { ...va.metadata, annotations: { ...(va.metadata.annotations ?? {}), 'csi.alpha.kubernetes.io/node-id': va.spec.nodeName }, finalizers: ['external-attacher/hostpath-csi-k8s-io'] } });
    c.putStatus(marked, { attached: true });
  }
}

// ── expansion (volume_expand, external-resizer v2.3.0, kubelet NodeExpandVolume) ──

const RESIZE_PENDING_MSG = 'Waiting for user to (re-)start a pod to finish file system resize of volume on node.'; // resize_status.go:71

const BETA_CLASS = 'volume.beta.kubernetes.io/storage-class';

const sortedMap = (m: Obj | undefined | null, f: (v: unknown) => unknown = (v) => v): Obj | null =>
  m == null ? null : Object.fromEntries(Object.keys(m).sort().map((k) => [k, f(m[k])]));

/**
 * core.PersistentVolumeClaimSpec, the internal type the API server validates:
 * its fields have no json tags, so json.MarshalIndent prints the Go field
 * names in declaration order (pkg/apis/core/types.go); nil is null.
 */
function internalPvcSpec(s: Obj | undefined): Obj {
  const spec = s ?? {};
  const sel = spec.selector;
  const ref = (r: Obj | undefined, ns: boolean) => (r ? { APIGroup: r.apiGroup ?? null, Kind: r.kind ?? '', Name: r.name ?? '', ...(ns ? { Namespace: r.namespace ?? null } : {}) } : null);
  return {
    AccessModes: spec.accessModes ?? null,
    Selector: sel
      ? {
          ...(sel.matchLabels && Object.keys(sel.matchLabels).length ? { matchLabels: sortedMap(sel.matchLabels) } : {}),
          ...(sel.matchExpressions?.length ? { matchExpressions: sel.matchExpressions.map((e: Obj) => ({ key: e.key, operator: e.operator, ...(e.values?.length ? { values: e.values } : {}) })) } : {}),
        }
      : null,
    Resources: { Limits: sortedMap(spec.resources?.limits, canonicalQuantity), Requests: sortedMap(spec.resources?.requests, canonicalQuantity) },
    VolumeName: spec.volumeName ?? '',
    StorageClassName: spec.storageClassName ?? null,
    VolumeMode: spec.volumeMode ?? null,
    DataSource: ref(spec.dataSource, false),
    DataSourceRef: ref(spec.dataSourceRef, true),
    VolumeAttributesClassName: spec.volumeAttributesClassName ?? null,
  };
}

/** apiequality.Semantic.DeepEqual: empty and nil slices and maps are equal. */
function semantic(v: unknown): unknown {
  if (Array.isArray(v)) return v.length ? v.map(semantic) : null;
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    return keys.length ? Object.fromEntries(keys.map((k) => [k, semantic((v as Obj)[k])])) : null;
  }
  return v;
}

/** Validation and the PersistentVolumeClaimResize admission plugin for an update of a claim. */
export function pvcUpdateErrors(c: Cluster, o: Obj, prev: Obj | undefined, errs: string[]): void {
  if (!prev) return;
  const oldSize = bytes(prev.spec?.resources?.requests?.storage ?? '0');
  const newSize = bytes(o.spec?.resources?.requests?.storage ?? '0');
  const statusSize = bytes(prev.status?.capacity?.storage ?? '0');
  const bound = prev.status?.phase === 'Bound';
  // validation.go ValidatePersistentVolumeClaimUpdate (release-1.37, RecoverVolumeExpansionFailure is GA)
  const oldAnn: Obj = prev.metadata?.annotations ?? {};
  const newAnn: Obj = o.metadata?.annotations ?? {};
  const oldSpec = internalPvcSpec(prev.spec);
  const newSpec = internalPvcSpec(o.spec);
  // The volume controller may set volumeName once.
  if (!oldSpec.VolumeName) oldSpec.VolumeName = newSpec.VolumeName;
  if (BETA_CLASS in oldAnn && oldSpec.StorageClassName === null && newSpec.StorageClassName === oldAnn[BETA_CLASS] && (!(BETA_CLASS in newAnn) || newAnn[BETA_CLASS] === oldAnn[BETA_CLASS])) {
    newSpec.StorageClassName = null; // validateStorageClassUpgradeFromAnnotation
  } else {
    if ((newAnn[BETA_CLASS] ?? '') !== (oldAnn[BETA_CLASS] ?? '')) errs.push(`metadata.annotations.${BETA_CLASS}: Invalid value: "${newAnn[BETA_CLASS] ?? ''}": field is immutable`);
    // validateStorageClassUpgradeFromNil: a claim without a class may get one (the retroactive default class).
    if (newSpec.StorageClassName !== null && oldSpec.StorageClassName === null && (!(BETA_CLASS in oldAnn) || newSpec.StorageClassName === oldAnn[BETA_CLASS])) newSpec.StorageClassName = oldSpec.StorageClassName;
  }
  if (bound && newSpec.Resources.Requests) newSpec.Resources.Requests = { ...newSpec.Resources.Requests, storage: oldSpec.Resources.Requests?.storage };
  if (bound) newSpec.VolumeAttributesClassName = oldSpec.VolumeAttributesClassName;
  if (!deepEqual(semantic(oldSpec), semantic(newSpec))) {
    errs.push(`spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims\n${goDiff(oldSpec, newSpec)}`);
  }
  if (newSize < oldSize && newSize <= statusSize) errs.push('spec.resources.requests.storage: Forbidden: field can not be less than status.capacity');
  // ValidateImmutableField(newPvc.Spec.VolumeMode, …, field.NewPath("volumeMode")): the path has no "spec." upstream.
  if ((prev.spec?.volumeMode ?? null) !== (o.spec?.volumeMode ?? null)) errs.push(`volumeMode: Invalid value: ${o.spec?.volumeMode === undefined ? 'null' : JSON.stringify(o.spec.volumeMode)}: field is immutable`);
  if (errs.length || newSize <= oldSize || !bound) return;
  // resize/admission.go:108
  const sc = classOf(c, prev);
  const pv = c.get('PersistentVolume', undefined, prev.spec.volumeName ?? '');
  if (!sc?.allowVolumeExpansion || !pv || (pv.spec.storageClassName ?? '') !== sc.metadata.name) {
    throw new ApiError(403, 'Forbidden', `persistentvolumeclaims "${o.metadata.name}" is forbidden: only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize`);
  }
}


const setCond = (conds: Obj[] | undefined, type: string, now: number, message?: string): Obj[] => [
  ...(conds ?? []).filter((x) => x.type !== 'Resizing' && x.type !== 'FileSystemResizePending'),
  { type, status: 'True', lastProbeTime: null, lastTransitionTime: iso(now), ...(message ? { message } : {}) },
];

function expansion(c: Cluster, kcm: boolean, driver: boolean): void {
  for (const pvc of c.list('PersistentVolumeClaim')) {
    if (pvc.status?.phase !== 'Bound') continue;
    const want = bytes(pvc.spec.resources?.requests?.storage ?? '0');
    const cap = bytes(pvc.status?.capacity?.storage ?? '0');
    if (want <= cap) continue;
    const pv = c.get('PersistentVolume', undefined, pvc.spec.volumeName);
    if (!pv?.spec?.csi) continue;
    const resizer = pv.spec.csi.driver;
    // expand_controller.go:277 — the in-tree controller hands CSI volumes to the external resizer.
    if (kcm && pvc.metadata.annotations?.['volume.kubernetes.io/storage-resizer'] !== resizer) {
      c.event(pvc, 'Normal', 'ExternalExpanding', 'waiting for an external controller to expand this PVC', 'volume_expand');
      c.put({ ...pvc, metadata: { ...pvc.metadata, annotations: { ...(pvc.metadata.annotations ?? {}), 'volume.kubernetes.io/storage-resizer': resizer } } });
      continue;
    }
    if (!driver || resizer !== HOSTPATH_DRIVER) continue;
    const cur = c.get('PersistentVolumeClaim', pvc.metadata.namespace, pvc.metadata.name)!;
    const status = cur.status ?? {};
    const step = status.allocatedResourceStatuses?.storage;
    const src = `external-resizer ${HOSTPATH_DRIVER}`;
    if (!step || (step !== 'ControllerResizeInProgress' && step !== 'NodeResizePending' && bytes(status.allocatedResources?.storage) !== want)) {
      // markControllerResizeInProgress (resize_status.go:29) + the Resizing event (expand_and_recover.go:183)
      c.putStatus(cur, { ...status, allocatedResources: { storage: cur.spec.resources.requests.storage }, allocatedResourceStatuses: { storage: 'ControllerResizeInProgress' }, conditions: setCond(status.conditions, 'Resizing', c.now) });
      c.event(cur, 'Normal', 'Resizing', `External resizer is resizing volume ${pv.metadata.name}`, src);
      continue;
    }
    if (step === 'ControllerResizeInProgress') {
      const since = Date.parse((status.conditions ?? []).find((x: Obj) => x.type === 'Resizing')?.lastTransitionTime ?? iso(c.now));
      if (c.now - since < 1000) continue;
      // ControllerExpandVolume: the hostpath driver needs a node expansion for a mounted file system.
      c.put({ ...pv, spec: { ...pv.spec, capacity: { ...pv.spec.capacity, storage: cur.spec.resources.requests.storage } } });
      c.putStatus(cur, { ...status, allocatedResourceStatuses: { storage: 'NodeResizePending' }, conditions: setCond(status.conditions, 'FileSystemResizePending', c.now, RESIZE_PENDING_MSG) });
      c.event(cur, 'Normal', 'FileSystemResizeRequired', 'Require file system resize of volume on node', src); // resize_status.go:98
    }
  }
}

/** The kubelet of a node with a running pod that mounts a claim waiting for its file system resize. */
function nodeExpansion(c: Cluster): void {
  for (const pvc of c.list('PersistentVolumeClaim')) {
    if (pvc.status?.allocatedResourceStatuses?.storage !== 'NodeResizePending') continue;
    const pod = podsUsing(c, pvc).find((p) => p.spec.nodeName && p.status?.phase === 'Running' && c.node(p.spec.nodeName) && c.nodeAlive(c.node(p.spec.nodeName)!));
    if (!pod) continue;
    const pv = c.get('PersistentVolume', undefined, pvc.spec.volumeName);
    if (!pv) continue;
    const { allocatedResourceStatuses: _done, conditions, ...rest } = pvc.status;
    void _done;
    const left = (conditions ?? []).filter((x: Obj) => x.type !== 'Resizing' && x.type !== 'FileSystemResizePending');
    const fresh = c.putStatus(pvc, { ...rest, capacity: { ...pvc.status.capacity, storage: pv.spec.capacity.storage }, ...(left.length ? { conditions: left } : {}) });
    // node_expander.go:211 — GenerateMsg("MountVolume.NodeExpandVolume succeeded", nodeName)
    const msg = `MountVolume.NodeExpandVolume succeeded for volume "${pv.metadata.name}" ${pod.spec.nodeName}`;
    c.event(pod, 'Normal', 'FileSystemResizeSuccessful', msg, 'kubelet', pod.spec.nodeName);
    c.event(fresh, 'Normal', 'FileSystemResizeSuccessful', msg, 'kubelet', pod.spec.nodeName);
  }
}

// ── the loop ──

/** Storage controllers of one tick (runAddons calls this while the API works). */
export function storageControllers(c: Cluster): void {
  const kcm = c.components['controller-manager'];
  const driver = !!c.addons && has(c, 'csi-hostpath') && driverRunning(c);
  if (kcm) pvController(c);
  if (driver) csiProvisioner(c);
  if (kcm) pvController(c);
  if (kcm) attachDetach(c);
  if (driver) csiAttacher(c);
  expansion(c, kcm, driver);
  nodeExpansion(c);
}

// ── kubectl: tables and describe ──

const ago = (c: Cluster, ts: string | undefined) => (ts ? age(c.now - Date.parse(ts)) : '<unknown>');

/** Columns of the storage kinds, and of any custom resource with additionalPrinterColumns. */
export function storageTable(c: Cluster, k: string): Table | undefined {
  switch (k) {
    case 'CSINode':
      return { head: ['NAME', 'DRIVERS', 'AGE'], rows: (o) => [o.metadata.name, String((o.spec?.drivers ?? []).length), ago(c, o.metadata.creationTimestamp)] };
    case 'VolumeAttachment':
      return { head: ['NAME', 'ATTACHER', 'PV', 'NODE', 'ATTACHED', 'AGE'], rows: (o) => [o.metadata.name, o.spec?.attacher ?? '', o.spec?.source?.persistentVolumeName ?? '', o.spec?.nodeName ?? '', String(!!o.status?.attached), ago(c, o.metadata.creationTimestamp)] };
    case 'CSIDriver':
      return {
        head: ['NAME', 'ATTACHREQUIRED', 'PODINFOONMOUNT', 'STORAGECAPACITY', 'TOKENREQUESTS', 'REQUIRESREPUBLISH', 'MODES', 'AGE'],
        rows: (o) => [o.metadata.name, String(o.spec?.attachRequired !== false), String(!!o.spec?.podInfoOnMount), String(!!o.spec?.storageCapacity), (o.spec?.tokenRequests ?? []).map((t: Obj) => t.audience).join(',') || '<unset>', String(!!o.spec?.requiresRepublish), (o.spec?.volumeLifecycleModes ?? ['Persistent']).join(','), ago(c, o.metadata.creationTimestamp)],
      };
    case 'VolumeAttributesClass':
      return { head: ['NAME', 'DRIVERNAME', 'AGE'], rows: (o) => [o.metadata.name, o.driverName ?? '', ago(c, o.metadata.creationTimestamp)] };
  }
  return crdTable(c, k);
}

function jsonPathValue(o: Obj, path: string): unknown {
  let cur: unknown = o;
  for (const part of path.replace(/^\./, '').split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Obj)[part];
  }
  return cur;
}

/** kubectl's server-side table of a custom resource: its CRD's additionalPrinterColumns. */
function crdTable(c: Cluster, k: string): Table | undefined {
  const info = c.kinds.byKind(k);
  if (!info?.custom) return undefined;
  const crd = c.get('CustomResourceDefinition', undefined, `${info.plural}.${info.group}`);
  const cols: Obj[] | undefined = (crd?.spec?.versions ?? []).find((v: Obj) => v.name === info.version)?.additionalPrinterColumns;
  if (!cols?.length) return undefined;
  const cell = (o: Obj, col: Obj): string => {
    const v = jsonPathValue(o, col.jsonPath);
    if (v === undefined || v === null) return col.type === 'date' ? '' : '';
    if (col.type === 'date') return ago(c, String(v));
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  };
  const main = cols.filter((x) => !x.priority);
  const wide = cols.filter((x) => x.priority);
  return {
    head: ['NAME', ...main.map((x) => x.name.toUpperCase())],
    rows: (o) => [o.metadata.name, ...main.map((x) => cell(o, x))],
    ...(wide.length ? { wideHead: wide.map((x) => x.name.toUpperCase()), wide: (o: Obj) => wide.map((x) => cell(o, x)) } : {}),
  };
}

/**
 * Go's text/tabwriter (minwidth 0, padding 2, padchar ' ', no flags), as
 * kubectl describe and the velero describers use it: tab-terminated cells of
 * contiguous lines form a column whose width is its widest cell plus the
 * padding; a column of empty cells is the padding wide. A port of
 * text/tabwriter Writer.format and writeLines.
 */
export function tabwrite(text: string, padding = 2): string {
  const lines = text.split('\n').map((l) => l.split('\t'));
  const widths: number[] = [];
  const out: string[] = [];
  const writeLines = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const cells = lines[i];
      let s = '';
      cells.forEach((cell, j) => {
        s += cell;
        if (j < cells.length - 1 && j < widths.length) s += ' '.repeat(Math.max(0, widths[j] - cell.length));
      });
      out.push(s);
    }
  };
  const format = (line0: number, line1: number) => {
    const column = widths.length;
    for (let i = line0; i < line1; i++) {
      if (column >= lines[i].length - 1) continue;
      writeLines(line0, i);
      line0 = i;
      let width = 0;
      for (; i < line1; i++) {
        if (column >= lines[i].length - 1) break;
        width = Math.max(width, lines[i][column].length + padding);
      }
      widths.push(width);
      format(line0, i);
      widths.pop();
      line0 = i;
      i--;
    }
    writeLines(line0, line1);
  };
  format(0, lines.length);
  return out.join('\n');
}

const RFC1123Z = (ts: string | null | undefined): string => {
  const d = new Date(ts ? ts : '0001-01-01T00:00:00Z');
  const p = (n: number) => String(n).padStart(2, '0');
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!ts) return 'Mon, 01 Jan 0001 00:00:00 +0000';
  return `${DAYS[d.getUTCDay()]}, ${p(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} +0000`;
};

const MODES: Record<string, string> = { ReadWriteOnce: 'RWO', ReadOnlyMany: 'ROX', ReadWriteMany: 'RWX', ReadWriteOncePod: 'RWOP' };
const modes = (m: string[] | undefined) => (m ?? []).map((x) => MODES[x] ?? x).join(',');

function multiline(title: string, entries: string[]): string {
  if (!entries.length) return `${title}:\t<none>\n`;
  return entries.map((e, i) => `${i ? '' : title + ':'}\t${e}`).join('\n') + '\n';
}
const labelLines = (l: Obj | undefined) => Object.entries(l ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`);
const annLines = (l: Obj | undefined) => Object.entries(l ?? {}).filter(([k]) => k !== 'kubectl.kubernetes.io/last-applied-configuration').sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}: ${v}`);

function eventsText(c: Cluster, o: Obj): string {
  const evs = c.eventsFor(o);
  if (!evs.length) return 'Events:\t<none>\n';
  let s = 'Events:\n  Type\tReason\tAge\tFrom\tMessage\n  ----\t------\t----\t----\t-------\n';
  for (const e of evs) {
    const first = c.now - Date.parse(e.firstTimestamp);
    const last = c.now - Date.parse(e.lastTimestamp);
    const when = (e.count ?? 1) > 1 ? `${age(last)} (x${e.count} over ${age(first)})` : age(first);
    s += `  ${e.type}\t${e.reason}\t${when}\t${[e.source?.component, e.source?.host].filter(Boolean).join(', ')}\t${e.message}\n`;
  }
  return s;
}

/** kubectl describe pvc (pkg/describe/describe.go describePersistentVolumeClaim). */
function describePvc(c: Cluster, pvc: Obj): string {
  const st = pvc.status ?? {};
  let s = `Name:\t${pvc.metadata.name}\nNamespace:\t${pvc.metadata.namespace}\nStorageClass:\t${pvc.spec?.storageClassName ?? ''}\n`;
  s += `Status:\t${pvc.metadata.deletionTimestamp ? `Terminating (lasts ${ago(c, pvc.metadata.deletionTimestamp)})` : (st.phase ?? 'Pending')}\n`;
  s += `Volume:\t${pvc.spec?.volumeName ?? ''}\n`;
  s += multiline('Labels', labelLines(pvc.metadata.labels));
  s += multiline('Annotations', annLines(pvc.metadata.annotations));
  s += `Finalizers:\t[${(pvc.metadata.finalizers ?? ['kubernetes.io/pvc-protection']).join(' ')}]\n`;
  const bound = !!pvc.spec?.volumeName;
  s += `Capacity:\t${bound ? (st.capacity?.storage ?? '') : ''}\n`;
  s += `Access Modes:\t${bound ? modes(st.accessModes) : ''}\n`;
  s += `VolumeMode:\t${pvc.spec?.volumeMode ?? 'Filesystem'}\n`;
  const ds = pvc.spec?.dataSource;
  if (ds) s += `DataSource:\n${ds.apiGroup ? `  APIGroup:\t${ds.apiGroup}\n` : ''}  Kind:\t${ds.kind}\n  Name:\t${ds.name}\n`;
  s += multiline('Used By', podsUsing(c, pvc).map((p) => p.metadata.name));
  if ((st.conditions ?? []).length) {
    s += 'Conditions:\n  Type\tStatus\tLastProbeTime\tLastTransitionTime\tReason\tMessage\n  ----\t------\t-----------------\t------------------\t------\t-------\n';
    for (const x of st.conditions) s += `  ${x.type} \tTrue \t${RFC1123Z(x.lastProbeTime)} \t${RFC1123Z(x.lastTransitionTime)} \t${x.reason ?? ''} \t${x.message ?? ''}\n`;
  }
  s += eventsText(c, pvc);
  return tabwrite(s);
}

function nodeAffinityText(pv: Obj): string {
  const terms: Obj[] | undefined = pv.spec?.nodeAffinity?.required?.nodeSelectorTerms;
  if (!pv.spec?.nodeAffinity) return 'Node Affinity:\t<none>\n';
  let s = 'Node Affinity:\t\n  Required Terms:\t\n';
  if (!terms?.length) return s + '    <none>\n';
  terms.forEach((t, i) => {
    const exprs = (t.matchExpressions ?? []).map((e: Obj) => `${e.key} ${e.operator.toLowerCase()} [${(e.values ?? []).join(' ')}]`);
    s += `    Term ${i}:\t${exprs.join('\n\t')}\n`;
  });
  return s;
}

/** kubectl describe pv (describe.go describePersistentVolume). */
function describePv(c: Cluster, pv: Obj): string {
  const sp = pv.spec ?? {};
  let s = `Name:\t${pv.metadata.name}\n`;
  s += multiline('Labels', labelLines(pv.metadata.labels));
  s += multiline('Annotations', annLines(pv.metadata.annotations));
  s += `Finalizers:\t[${(pv.metadata.finalizers ?? ['kubernetes.io/pv-protection']).join(' ')}]\n`;
  s += `StorageClass:\t${sp.storageClassName ?? ''}\n`;
  s += `Status:\t${pv.metadata.deletionTimestamp ? 'Terminating' : (pv.status?.phase ?? 'Available')}\n`;
  s += `Claim:\t${sp.claimRef ? `${sp.claimRef.namespace}/${sp.claimRef.name}` : ''}\n`;
  s += `Reclaim Policy:\t${sp.persistentVolumeReclaimPolicy ?? 'Retain'}\n`;
  s += `Access Modes:\t${modes(sp.accessModes)}\n`;
  s += `VolumeMode:\t${sp.volumeMode ?? 'Filesystem'}\n`;
  s += `Capacity:\t${sp.capacity?.storage ?? ''}\n`;
  s += nodeAffinityText(pv);
  s += `Message:\t${pv.status?.message ?? ''}\n`;
  s += 'Source:\n';
  if (sp.csi) {
    const attrs = Object.entries(sp.csi.volumeAttributes ?? {}).map(([k, v]) => `${k}=${v}`);
    s += `    Type:\tCSI (a Container Storage Interface (CSI) volume source)\n    Driver:\t${sp.csi.driver}\n    FSType:\t${sp.csi.fsType ?? ''}\n    VolumeHandle:\t${sp.csi.volumeHandle}\n    ReadOnly:\t${!!sp.csi.readOnly}\n`;
    s += attrs.length ? attrs.map((a, i) => `${i ? '' : '    VolumeAttributes:'}\t    ${a}`).join('\n') + '\n' : '';
  } else if (sp.hostPath) s += `    Type:\tHostPath (bare host directory volume)\n    Path:\t${sp.hostPath.path}\n    HostPathType:\t${sp.hostPath.type ?? ''}\n`;
  else if (sp.local) s += `    Type:\tLocalVolume (a persistent volume backed by local storage on a node)\n    Path:\t${sp.local.path}\n`;
  else if (sp.nfs) s += `    Type:\tNFS (an NFS mount that lasts the lifetime of a pod)\n    Server:\t${sp.nfs.server}\n    Path:\t${sp.nfs.path}\n    ReadOnly:\t${!!sp.nfs.readOnly}\n`;
  s += eventsText(c, pv);
  return tabwrite(s);
}

/** describe for the storage kinds; undefined: the generic describer. */
export function storageDescribe(c: Cluster, o: Obj): string | undefined {
  if (o.kind === 'PersistentVolumeClaim') return describePvc(c, o);
  if (o.kind === 'PersistentVolume') return describePv(c, o);
  return undefined;
}

/** Served versions of a CRD other than the preferred one resolve to it (the API server converts). */
export function servedVersionOf(c: Cluster, obj: Obj): KindInfo | undefined {
  const [group, version] = String(obj.apiVersion ?? '').split('/');
  if (!version) return undefined;
  const info = c.kinds.all().find((x) => x.custom && x.kind === obj.kind && x.group === group);
  if (!info) return undefined;
  const crd = c.get('CustomResourceDefinition', undefined, `${info.plural}.${info.group}`);
  return (crd?.spec?.versions ?? []).some((v: Obj) => v.name === version && v.served !== false) ? info : undefined;
}
