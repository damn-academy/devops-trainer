// Volume snapshots of kube-lite: the snapshot-controller add-on (the six
// CRDs and the common controller of external-snapshotter v8.7.1) and the
// csi-snapshotter sidecar of the hostpath plugin (storage.ts).
//
//  VolumeSnapshot        → VolumeSnapshotContent snapcontent-<vs uid>; the
//                          PV's files are copied at that moment (snap:<content>)
//  VolumeGroupSnapshot   → VolumeGroupSnapshotContent groupsnapcontent-<uid>,
//                          one member VolumeSnapshot snapshot-<sha256> and
//                          content snapcontent-<sha256> per volume, all taken
//                          at the same instant
//  deletionPolicy Delete → the content (and its data) goes with the snapshot
//
// Names, events and errors follow external-snapshotter v8.7.1:
// pkg/common-controller/snapshot_controller.go and groupsnapshot_controller_helper.go.

import type { Cluster } from './cluster';
import { has, running } from './addons';
import { IMAGES } from './images';
import { driverRunning, quantity, snapDataKey, pvDataKey } from './storage';
import { bytes, clone, hex, iso, sha256, type Obj } from './util';

export const SNAPSHOT_CONTROLLER_IMAGE = 'registry.k8s.io/sig-storage/snapshot-controller:v8.7.1';
Object.assign(IMAGES, {
  [SNAPSHOT_CONTROLLER_IMAGE]: { size: 25_165_824, ports: [], memMiB: 16, logs: ['Version: v8.7.1', 'Starting snapshot controller'], tools: [] },
});

const SRC = 'snapshot-controller';
const SNAP_GROUP = 'snapshot.storage.k8s.io';
const GROUP_GROUP = 'groupsnapshot.storage.k8s.io';
const DEFAULT_CLASS = 'snapshot.storage.kubernetes.io/is-default-class';
const DEFAULT_GROUP_CLASS = 'groupsnapshot.storage.k8s.io/is-default-class';
const IN_GROUP_FINALIZER = 'snapshot.storage.kubernetes.io/volumesnapshot-in-group-protection';

// ── the CRDs (client/config/crd of external-snapshotter v8.7.1) ──

type Col = [name: string, jsonPath: string, type: string];
const AGE: Col = ['Age', '.metadata.creationTimestamp', 'date'];

function crd(group: string, kind: string, plural: string, short: string[], scope: 'Namespaced' | 'Cluster', cols: Col[], versions: string[], storage: string): Obj {
  return {
    apiVersion: 'apiextensions.k8s.io/v1',
    kind: 'CustomResourceDefinition',
    metadata: { name: `${plural}.${group}`, annotations: { 'api-approved.kubernetes.io': 'https://github.com/kubernetes-csi/external-snapshotter/pull/1150', 'controller-gen.kubebuilder.io/version': 'v0.19.0' } },
    spec: {
      group,
      names: { kind, listKind: `${kind}List`, plural, singular: kind.toLowerCase(), shortNames: short },
      scope,
      versions: versions.map((name) => ({
        name,
        served: true,
        storage: name === storage,
        ...(name.includes('beta') ? { deprecated: true } : {}),
        subresources: kind.endsWith('Class') ? undefined : { status: {} },
        additionalPrinterColumns: cols.map(([n, jsonPath, type]) => ({ name: n, jsonPath, type })),
        schema: { openAPIV3Schema: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } },
      })),
    },
  };
}

const GROUP_VERSIONS = ['v1', 'v1beta1', 'v1beta2'];

export function snapshotCrds(): Obj[] {
  return [
    crd(SNAP_GROUP, 'VolumeSnapshotClass', 'volumesnapshotclasses', ['vsclass', 'vsclasses'], 'Cluster', [['Driver', '.driver', 'string'], ['DeletionPolicy', '.deletionPolicy', 'string'], AGE], ['v1'], 'v1'),
    crd(
      SNAP_GROUP,
      'VolumeSnapshotContent',
      'volumesnapshotcontents',
      ['vsc', 'vscs'],
      'Cluster',
      [
        ['ReadyToUse', '.status.readyToUse', 'boolean'],
        ['RestoreSize', '.status.restoreSize', 'integer'],
        ['DeletionPolicy', '.spec.deletionPolicy', 'string'],
        ['Driver', '.spec.driver', 'string'],
        ['VolumeSnapshotClass', '.spec.volumeSnapshotClassName', 'string'],
        ['VolumeSnapshot', '.spec.volumeSnapshotRef.name', 'string'],
        ['VolumeSnapshotNamespace', '.spec.volumeSnapshotRef.namespace', 'string'],
        AGE,
      ],
      ['v1'],
      'v1',
    ),
    crd(
      SNAP_GROUP,
      'VolumeSnapshot',
      'volumesnapshots',
      ['vs'],
      'Namespaced',
      [
        ['ReadyToUse', '.status.readyToUse', 'boolean'],
        ['SourcePVC', '.spec.source.persistentVolumeClaimName', 'string'],
        ['SourceSnapshotContent', '.spec.source.volumeSnapshotContentName', 'string'],
        ['RestoreSize', '.status.restoreSize', 'string'],
        ['SnapshotClass', '.spec.volumeSnapshotClassName', 'string'],
        ['SnapshotContent', '.status.boundVolumeSnapshotContentName', 'string'],
        ['CreationTime', '.status.creationTime', 'date'],
        AGE,
      ],
      ['v1'],
      'v1',
    ),
    crd(GROUP_GROUP, 'VolumeGroupSnapshotClass', 'volumegroupsnapshotclasses', ['vgsclass', 'vgsclasses'], 'Cluster', [['Driver', '.driver', 'string'], ['DeletionPolicy', '.deletionPolicy', 'string'], AGE], GROUP_VERSIONS, 'v1beta2'),
    crd(
      GROUP_GROUP,
      'VolumeGroupSnapshotContent',
      'volumegroupsnapshotcontents',
      ['vgsc', 'vgscs'],
      'Cluster',
      [
        ['ReadyToUse', '.status.readyToUse', 'boolean'],
        ['DeletionPolicy', '.spec.deletionPolicy', 'string'],
        ['Driver', '.spec.driver', 'string'],
        ['VolumeGroupSnapshotClass', '.spec.volumeGroupSnapshotClassName', 'string'],
        ['VolumeGroupSnapshotNamespace', '.spec.volumeGroupSnapshotRef.namespace', 'string'],
        ['VolumeGroupSnapshot', '.spec.volumeGroupSnapshotRef.name', 'string'],
        AGE,
      ],
      GROUP_VERSIONS,
      'v1beta2',
    ),
    crd(
      GROUP_GROUP,
      'VolumeGroupSnapshot',
      'volumegroupsnapshots',
      ['vgs'],
      'Namespaced',
      [
        ['ReadyToUse', '.status.readyToUse', 'boolean'],
        ['VolumeGroupSnapshotClass', '.spec.volumeGroupSnapshotClassName', 'string'],
        ['VolumeGroupSnapshotContent', '.status.boundVolumeGroupSnapshotContentName', 'string'],
        ['CreationTime', '.status.creationTime', 'date'],
        AGE,
      ],
      GROUP_VERSIONS,
      'v1beta2',
    ),
  ];
}

/**
 * The snapshot-controller add-on: CRDs, the controller Deployment in
 * kube-system (deploy/kubernetes/snapshot-controller) and the hostpath
 * driver's VolumeSnapshotClass (csi-driver-host-path deploy/.../csi-snapshotclass.yaml).
 */
export function snapshotControllerManifests(): Obj[] {
  const labels = { 'app.kubernetes.io/name': 'snapshot-controller' };
  return [
    ...snapshotCrds(),
    { apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: 'snapshot-controller', namespace: 'kube-system' } },
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'snapshot-controller', namespace: 'kube-system', labels },
      spec: {
        replicas: 2,
        selector: { matchLabels: labels },
        strategy: { type: 'RollingUpdate', rollingUpdate: { maxUnavailable: 1, maxSurge: 0 } },
        template: {
          metadata: { labels },
          spec: {
            serviceAccountName: 'snapshot-controller',
            containers: [{ name: 'snapshot-controller', image: SNAPSHOT_CONTROLLER_IMAGE, args: ['--v=5', '--leader-election=true'], imagePullPolicy: 'IfNotPresent' }],
          },
        },
      },
    },
    {
      apiVersion: 'snapshot.storage.k8s.io/v1',
      kind: 'VolumeSnapshotClass',
      metadata: { name: 'csi-hostpath-snapclass', labels: { 'app.kubernetes.io/instance': 'hostpath.csi.k8s.io', 'app.kubernetes.io/part-of': 'csi-driver-host-path', 'app.kubernetes.io/name': 'csi-hostpath-snapclass', 'app.kubernetes.io/component': 'volumesnapshotclass' } },
      driver: 'hostpath.csi.k8s.io',
      deletionPolicy: 'Delete',
    },
  ];
}

// ── helpers ──

const nsName = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`;
const pvOfClaim = (c: Cluster, ns: string, claim: string): Obj | undefined => {
  const pvc = c.get('PersistentVolumeClaim', ns, claim);
  return pvc?.status?.phase === 'Bound' && pvc.spec.volumeName ? c.get('PersistentVolume', undefined, pvc.spec.volumeName) : undefined;
};
const pvByHandle = (c: Cluster, handle: string) => c.list('PersistentVolume').find((v) => v.spec?.csi?.volumeHandle === handle);

function once(c: Cluster, obj: Obj, type: 'Normal' | 'Warning', reason: string, message: string, every = 15_000): void {
  const last = c.eventsFor(obj).filter((e) => e.reason === reason && e.message === message).pop();
  if (last && (reason !== 'SnapshotContentCreationFailed' && reason !== 'SnapshotCreationFailed' && reason !== 'GroupSnapshotCreationFailed' || c.now - Date.parse(last.lastTimestamp) < every)) return;
  c.event(obj, type, reason, message, SRC);
}

function setError(c: Cluster, obj: Obj, message: string): void {
  const err = { message, time: iso(c.now) };
  if (obj.status?.error?.message === message && obj.status?.readyToUse === false) return;
  c.putStatus(obj, { ...(obj.status ?? {}), error: err, readyToUse: false });
}

/** A class by name or the default one of the driver (snapshot_controller.go SetDefaultSnapshotClass). */
function snapshotClass(c: Cluster, kind: 'VolumeSnapshotClass' | 'VolumeGroupSnapshotClass', name: string | undefined, driver: string): { cls?: Obj; error?: string } {
  if (name) {
    const cls = c.get(kind, undefined, name);
    return cls ? { cls } : { error: `failed to retrieve snapshot class ${name} from the informer: "${kind.toLowerCase()}.${kind === 'VolumeSnapshotClass' ? SNAP_GROUP : GROUP_GROUP} \\"${name}\\" not found"` };
  }
  const ann = kind === 'VolumeSnapshotClass' ? DEFAULT_CLASS : DEFAULT_GROUP_CLASS;
  const defaults = c.list(kind).filter((x) => x.driver === driver && x.metadata.annotations?.[ann] === 'true');
  if (defaults.length === 1) return { cls: defaults[0] };
  if (defaults.length > 1) return { error: `${defaults.length} default snapshot classes were found` };
  return { error: kind === 'VolumeSnapshotClass' ? 'cannot find default snapshot class' : 'cannot find default group snapshot class' };
}

/** csi-snapshotter CreateSnapshot: the hostpath driver copies the volume directory now. */
function takeSnapshot(c: Cluster, contentName: string, pv: Obj | undefined): void {
  c.volumeFiles[snapDataKey(contentName)] = clone(pv ? (c.volumeFiles[pvDataKey(pv)] ?? {}) : {});
}

let handleSeq = 0;
const snapshotHandle = (c: Cluster, name: string) => {
  const h = hex(sha256(name + String(c.now) + String(handleSeq++)));
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-11f0-${h.slice(12, 16)}-${h.slice(16, 28)}`;
};

// ── VolumeSnapshot (common controller) ──

function syncSnapshots(c: Cluster): void {
  for (const vs of c.list('VolumeSnapshot')) {
    if (vs.metadata.deletionTimestamp) continue;
    const ns = vs.metadata.namespace;
    const bound = vs.status?.boundVolumeSnapshotContentName;
    if (bound) {
      const content = c.get('VolumeSnapshotContent', undefined, bound);
      if (!content) continue;
      if (content.status?.readyToUse && !vs.status?.readyToUse) {
        const status = { boundVolumeSnapshotContentName: bound, creationTime: iso(content.status.creationTime / 1e6), readyToUse: true, restoreSize: quantity(content.status.restoreSize ?? 0) };
        c.putStatus(vs, status);
        once(c, vs, 'Normal', 'SnapshotCreated', `Snapshot ${nsName(vs)} was successfully created by the CSI driver.`);
        once(c, vs, 'Normal', 'SnapshotReady', `Snapshot ${nsName(vs)} is ready to use.`);
      }
      continue;
    }
    // A content prepared for this snapshot (pre-provisioned or a member of a group).
    const preset = vs.spec?.source?.volumeSnapshotContentName
      ? c.get('VolumeSnapshotContent', undefined, vs.spec.source.volumeSnapshotContentName)
      : c.list('VolumeSnapshotContent').find((x) => x.spec?.volumeSnapshotRef?.name === vs.metadata.name && x.spec?.volumeSnapshotRef?.namespace === ns);
    if (preset) {
      if (preset.spec.volumeSnapshotRef?.uid !== vs.metadata.uid) c.put({ ...preset, spec: { ...preset.spec, volumeSnapshotRef: { ...preset.spec.volumeSnapshotRef, apiVersion: 'snapshot.storage.k8s.io/v1', kind: 'VolumeSnapshot', uid: vs.metadata.uid, resourceVersion: vs.metadata.resourceVersion } } });
      c.putStatus(vs, { boundVolumeSnapshotContentName: preset.metadata.name, readyToUse: false });
      continue;
    }
    if (vs.spec?.source?.volumeSnapshotContentName) {
      setError(c, vs, `VolumeSnapshotContent is missing`);
      once(c, vs, 'Warning', 'SnapshotContentMissing', 'VolumeSnapshotContent is missing');
      continue;
    }
    const claim = vs.spec?.source?.persistentVolumeClaimName;
    if (!claim) continue;
    const pv = pvOfClaim(c, ns, claim);
    if (!pv) {
      // snapshot_controller.go getClaimFromVolumeSnapshot / checkandBindSnapshotContent
      const msg = c.get('PersistentVolumeClaim', ns, claim) ? `the PVC ${claim} is not yet bound to a PV, will not attempt to take a snapshot` : `failed to retrieve PVC ${claim} from the lister: "persistentvolumeclaim \\"${claim}\\" not found"`;
      setError(c, vs, `Failed to create snapshot content with error ${msg}`);
      once(c, c.get('VolumeSnapshot', ns, vs.metadata.name)!, 'Warning', 'SnapshotContentCreationFailed', `Failed to create snapshot content with error ${msg}`);
      continue;
    }
    const driver = pv.spec?.csi?.driver;
    const { cls, error } = snapshotClass(c, 'VolumeSnapshotClass', vs.spec.volumeSnapshotClassName, driver);
    if (!cls) {
      setError(c, vs, `Failed to set default snapshot class with error ${error}`);
      once(c, c.get('VolumeSnapshot', ns, vs.metadata.name)!, 'Warning', 'SnapshotCreationFailed', `Failed to set default snapshot class with error ${error}`);
      continue;
    }
    let cur = vs;
    if (!vs.spec.volumeSnapshotClassName) cur = c.put({ ...vs, spec: { ...vs.spec, volumeSnapshotClassName: cls.metadata.name } });
    if (!(cur.metadata.finalizers ?? []).includes(AS_SOURCE)) {
      cur = c.put({ ...cur, metadata: { ...cur.metadata, finalizers: [AS_SOURCE, BOUND] } });
    }
    const name = `snapcontent-${vs.metadata.uid}`;
    c.put({
      apiVersion: 'snapshot.storage.k8s.io/v1',
      kind: 'VolumeSnapshotContent',
      metadata: { name, finalizers: ['snapshot.storage.kubernetes.io/volumesnapshotcontent-bound-protection'] },
      spec: {
        deletionPolicy: cls.deletionPolicy ?? 'Delete',
        driver,
        source: { volumeHandle: pv.spec.csi.volumeHandle },
        sourceVolumeMode: pv.spec.volumeMode ?? 'Filesystem',
        volumeSnapshotClassName: cls.metadata.name,
        volumeSnapshotRef: { apiVersion: 'snapshot.storage.k8s.io/v1', kind: 'VolumeSnapshot', name: vs.metadata.name, namespace: ns, resourceVersion: cur.metadata.resourceVersion, uid: vs.metadata.uid },
      },
    });
    c.putStatus(cur, { boundVolumeSnapshotContentName: name, readyToUse: false });
    once(c, cur, 'Normal', 'CreatingSnapshot', `Waiting for a snapshot ${nsName(vs)} to be created by the CSI driver.`);
  }
}

/** csi-snapshotter: contents without a snapshot handle get one; the data is copied at that instant. */
function csiSnapshotter(c: Cluster): void {
  for (const content of c.list('VolumeSnapshotContent')) {
    if (content.spec?.driver !== 'hostpath.csi.k8s.io') continue;
    if (content.status?.readyToUse) continue;
    const handle = content.spec?.source?.volumeHandle;
    if (!content.status?.snapshotHandle) {
      if (!handle) continue; // pre-provisioned with a snapshotHandle: taken already
      const pv = pvByHandle(c, handle);
      takeSnapshot(c, content.metadata.name, pv);
      c.putStatus(content, { creationTime: c.now * 1e6, readyToUse: false, restoreSize: bytes(pv?.spec?.capacity?.storage ?? '0'), snapshotHandle: snapshotHandle(c, content.metadata.name) });
      continue;
    }
    if (c.now - content.status.creationTime / 1e6 >= 1000) c.putStatus(content, { ...content.status, readyToUse: true });
  }
}

// ── VolumeGroupSnapshot ──

function selectorText(sel: Obj | undefined): string {
  const parts = Object.entries(sel?.matchLabels ?? {}).map(([k, v]) => `${k}=${v}`);
  for (const e of sel?.matchExpressions ?? []) {
    const vals = (e.values ?? []).slice().sort().join(',');
    if (e.operator === 'In') parts.push(`${e.key} in (${vals})`);
    else if (e.operator === 'NotIn') parts.push(`${e.key} notin (${vals})`);
    else if (e.operator === 'Exists') parts.push(e.key);
    else if (e.operator === 'DoesNotExist') parts.push(`!${e.key}`);
  }
  return parts.join(',') || '<none>';
}

function selects(sel: Obj | undefined, labels: Obj): boolean {
  if (!sel) return false;
  if (!Object.entries(sel.matchLabels ?? {}).every(([k, v]) => labels[k] === v)) return false;
  return (sel.matchExpressions ?? []).every((e: Obj) => {
    const v = labels[e.key];
    if (e.operator === 'In') return (e.values ?? []).includes(v);
    if (e.operator === 'NotIn') return !(e.values ?? []).includes(v);
    if (e.operator === 'Exists') return v !== undefined;
    return v === undefined;
  });
}

const memberName = (vgsUid: string, handle: string) => hex(sha256(vgsUid + handle));

function syncGroupSnapshots(c: Cluster, driverUp: boolean): void {
  for (const vgs of c.list('VolumeGroupSnapshot')) {
    if (vgs.metadata.deletionTimestamp) continue;
    const ns = vgs.metadata.namespace;
    const bound = vgs.status?.boundVolumeGroupSnapshotContentName;
    if (bound) {
      const content = c.get('VolumeGroupSnapshotContent', undefined, bound);
      if (content?.status?.readyToUse && !vgs.status?.readyToUse) {
        const members = (content.status.volumeSnapshotHandlePairList ?? []) as Obj[];
        const ready = members.every((m) => c.get('VolumeSnapshotContent', undefined, `snapcontent-${memberName(vgs.metadata.uid, m.volumeHandle)}`)?.status?.readyToUse);
        if (!ready) continue;
        c.putStatus(vgs, { boundVolumeGroupSnapshotContentName: bound, creationTime: iso(content.status.creationTime / 1e6), readyToUse: true });
        once(c, vgs, 'Normal', 'GroupSnapshotCreated', `GroupSnapshot ${nsName(vgs)} was successfully created by the CSI driver.`);
        once(c, vgs, 'Normal', 'GroupSnapshotReady', `GroupSnapshot ${nsName(vgs)} is ready to use.`);
      }
      continue;
    }
    const sel = vgs.spec?.source?.selector;
    if (!sel) continue;
    const pvcs = c.list('PersistentVolumeClaim', ns).filter((p) => selects(sel, p.metadata.labels ?? {}));
    if (!pvcs.length) {
      const msg = `Failed to create group snapshot content with error label selector ${selectorText(sel)} for group snapshot not applied to any PVC`;
      setError(c, vgs, msg);
      once(c, c.get('VolumeGroupSnapshot', ns, vgs.metadata.name)!, 'Warning', 'GroupSnapshotContentCreationFailed', msg);
      continue;
    }
    const pvs = pvcs.map((p) => pvOfClaim(c, ns, p.metadata.name));
    const unbound = pvcs.find((_p, i) => !pvs[i]);
    if (unbound) {
      const msg = `Failed to create group snapshot content with error the PVC ${unbound.metadata.name} is not yet bound to a PV, will not attempt to take a group snapshot`;
      setError(c, vgs, msg);
      once(c, c.get('VolumeGroupSnapshot', ns, vgs.metadata.name)!, 'Warning', 'GroupSnapshotContentCreationFailed', msg);
      continue;
    }
    const driver = pvs[0]!.spec.csi?.driver;
    const { cls, error } = snapshotClass(c, 'VolumeGroupSnapshotClass', vgs.spec.volumeGroupSnapshotClassName, driver);
    if (!cls) {
      const msg = `Failed to set default group snapshot class with error ${error}`;
      setError(c, vgs, msg);
      once(c, c.get('VolumeGroupSnapshot', ns, vgs.metadata.name)!, 'Warning', 'SetDefaultGroupSnapshotClassFailed', msg);
      continue;
    }
    let cur = vgs;
    if (!vgs.spec.volumeGroupSnapshotClassName) cur = c.put({ ...vgs, spec: { ...vgs.spec, volumeGroupSnapshotClassName: cls.metadata.name } });
    const name = `groupsnapcontent-${vgs.metadata.uid}`;
    c.put({
      apiVersion: 'groupsnapshot.storage.k8s.io/v1',
      kind: 'VolumeGroupSnapshotContent',
      metadata: { name, finalizers: ['groupsnapshot.storage.kubernetes.io/volumegroupsnapshotcontent-bound-protection'] },
      spec: {
        deletionPolicy: cls.deletionPolicy ?? 'Delete',
        driver,
        source: { volumeHandles: pvs.map((v) => v!.spec.csi.volumeHandle) },
        volumeGroupSnapshotClassName: cls.metadata.name,
        volumeGroupSnapshotRef: { apiVersion: 'groupsnapshot.storage.k8s.io/v1', kind: 'VolumeGroupSnapshot', name: vgs.metadata.name, namespace: ns, resourceVersion: cur.metadata.resourceVersion, uid: vgs.metadata.uid },
      },
    });
    c.putStatus(cur, { boundVolumeGroupSnapshotContentName: name, readyToUse: false });
    once(c, cur, 'Normal', 'CreatingGroupSnapshot', `Waiting for a group snapshot ${nsName(vgs)} to be created by the CSI driver.`);
  }
  if (!driverUp) return;
  // csi-snapshotter CreateVolumeGroupSnapshot, then the common controller's member objects.
  for (const content of c.list('VolumeGroupSnapshotContent')) {
    if (content.spec?.driver !== 'hostpath.csi.k8s.io' || content.status?.volumeGroupSnapshotHandle) continue;
    const handles: string[] = content.spec?.source?.volumeHandles ?? [];
    const ref = content.spec.volumeGroupSnapshotRef ?? {};
    const vgs = c.get('VolumeGroupSnapshot', ref.namespace, ref.name);
    if (!vgs || vgs.metadata.uid !== ref.uid) continue;
    const groupHandle = snapshotHandle(c, content.metadata.name);
    const pairs: Obj[] = [];
    for (const handle of handles) {
      const hash = memberName(vgs.metadata.uid, handle);
      const pv = pvByHandle(c, handle);
      const contentName = `snapcontent-${hash}`;
      takeSnapshot(c, contentName, pv); // every member at the same instant
      const snapHandle = snapshotHandle(c, contentName);
      pairs.push({ snapshotHandle: snapHandle, volumeHandle: handle });
      const member = c.put({
        apiVersion: 'snapshot.storage.k8s.io/v1',
        kind: 'VolumeSnapshotContent',
        metadata: { name: contentName, annotations: { 'groupsnapshot.storage.k8s.io/volumeGroupSnapshotHandle': groupHandle }, finalizers: ['snapshot.storage.kubernetes.io/volumesnapshotcontent-bound-protection'] },
        spec: { deletionPolicy: content.spec.deletionPolicy, driver: content.spec.driver, source: { volumeHandle: handle }, sourceVolumeMode: pv?.spec?.volumeMode ?? 'Filesystem', volumeSnapshotRef: { kind: 'VolumeSnapshot', name: `snapshot-${hash}`, namespace: ref.namespace } },
      });
      c.putStatus(member, { creationTime: c.now * 1e6, readyToUse: true, restoreSize: bytes(pv?.spec?.capacity?.storage ?? '0'), snapshotHandle: snapHandle, volumeGroupSnapshotHandle: groupHandle });
      c.put({
        apiVersion: 'snapshot.storage.k8s.io/v1',
        kind: 'VolumeSnapshot',
        metadata: { name: `snapshot-${hash}`, namespace: ref.namespace, ownerReferences: [{ apiVersion: 'groupsnapshot.storage.k8s.io/v1', kind: 'VolumeGroupSnapshot', name: vgs.metadata.name, uid: vgs.metadata.uid }], finalizers: [IN_GROUP_FINALIZER] },
        spec: { source: { persistentVolumeClaimName: pv?.spec?.claimRef?.name ?? '' } },
      });
    }
    c.putStatus(content, { creationTime: c.now * 1e6, readyToUse: true, volumeGroupSnapshotHandle: groupHandle, volumeSnapshotHandlePairList: pairs });
  }
}

// ── deletion: a snapshot being deleted, a content whose snapshot is gone ──

const AS_SOURCE = 'snapshot.storage.kubernetes.io/volumesnapshot-as-source-protection';
const BOUND = 'snapshot.storage.kubernetes.io/volumesnapshot-bound-protection';

/**
 * A snapshot marked for deletion loses the controller's finalizers, so the
 * API server can remove it and its content goes after it: the bound
 * protection at once, the source protection when no claim is still being
 * restored from it.
 */
function releaseDeleted(c: Cluster): void {
  for (const vs of c.list('VolumeSnapshot')) {
    if (!vs.metadata.deletionTimestamp) continue;
    const fins: string[] = vs.metadata.finalizers ?? [];
    const restoring = c.list('PersistentVolumeClaim', vs.metadata.namespace).some((p) => p.spec?.dataSource?.kind === 'VolumeSnapshot' && p.spec.dataSource.name === vs.metadata.name && p.status?.phase !== 'Bound');
    const keep = fins.filter((f) => f !== BOUND && (f !== AS_SOURCE || restoring));
    if (keep.length !== fins.length) c.put({ ...vs, metadata: { ...vs.metadata, finalizers: keep.length ? keep : undefined } });
  }
}

function cleanup(c: Cluster): void {
  for (const content of c.list('VolumeSnapshotContent')) {
    const ref = content.spec?.volumeSnapshotRef;
    if (!ref?.uid) continue;
    const vs = c.get('VolumeSnapshot', ref.namespace, ref.name);
    if (vs && vs.metadata.uid === ref.uid) continue;
    if (content.spec.deletionPolicy === 'Delete') {
      c.remove('VolumeSnapshotContent', undefined, content.metadata.name);
      delete c.volumeFiles[snapDataKey(content.metadata.name)];
    } else if ((content.metadata.finalizers ?? []).length) c.put({ ...content, metadata: { ...content.metadata, finalizers: undefined } });
  }
  for (const content of c.list('VolumeGroupSnapshotContent')) {
    const ref = content.spec?.volumeGroupSnapshotRef;
    if (!ref?.uid) continue;
    const vgs = c.get('VolumeGroupSnapshot', ref.namespace, ref.name);
    if (vgs && vgs.metadata.uid === ref.uid) continue;
    // Member snapshots are owned by the group: they go with it (garbage collector).
    for (const vs of c.list('VolumeSnapshot', ref.namespace)) if ((vs.metadata.ownerReferences ?? []).some((o: Obj) => o.uid === ref.uid)) c.remove('VolumeSnapshot', ref.namespace, vs.metadata.name);
    if (content.spec.deletionPolicy === 'Delete') c.remove('VolumeGroupSnapshotContent', undefined, content.metadata.name);
  }
}

/** One tick of the snapshot controllers (runAddons calls it). */
export function snapshotControllers(c: Cluster): void {
  if (!c.kinds.byKind('VolumeSnapshot')) return;
  const common = has(c, 'snapshot-controller') && running(c, 'snapshot-controller');
  const driverUp = !!c.addons && has(c, 'csi-hostpath') && driverRunning(c);
  if (common) syncSnapshots(c);
  if (driverUp) csiSnapshotter(c);
  if (common) {
    syncSnapshots(c);
    if (c.kinds.byKind('VolumeGroupSnapshot')) syncGroupSnapshots(c, driverUp);
    syncSnapshots(c);
    releaseDeleted(c);
    cleanup(c);
  }
}
