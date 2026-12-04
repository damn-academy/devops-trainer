// Velero v1.19.0 in kube-lite: the velero add-on (namespace velero, the
// server Deployment, the node-agent DaemonSet, the velero.io CRDs, the
// BackupStorageLocation "default" on MinIO), its controllers and the velero CLI.
//
//  Backup   New → InProgress → (WaitingForPluginOperations → Finalizing) → Completed | PartiallyFailed
//           copies the objects of the included namespaces and the PVs bound to
//           their claims. Volume data is kept only by a file system backup
//           (PodVolumeBackup, node-agent/kopia) or a CSI snapshot: kept in the
//           cluster, or moved to the bucket (DataUpload) with --snapshot-move-data.
//           Without either the bucket holds the manifests and no data.
//  Restore  recreates what is missing (existing objects are skipped, with a
//           warning when they differ), maps namespaces, re-provisions claims
//           and writes the backed-up data into the new volumes (PodVolumeRestore,
//           DataDownload)
//  Schedule a cron that creates <schedule>-<yyyymmddhhmmss> backups
//
// Output texts follow pkg/cmd/cli/{backup,restore,schedule}/*.go and
// pkg/cmd/util/output/*.go of velero v1.19.0.

import YAML from 'yaml';
import type { ShellCommand } from '../../core/types';
import { bi } from '../../core/i18n';
import type { Cluster } from './cluster';
import { has, running } from './addons';
import { IMAGES } from './images';
import { clusterOf } from './state';
import { pvDataKey, snapDataKey, tabwrite } from './storage';
import { clone, deepEqual, iso, pad, type Obj } from './util';
import { parseArgs, str, bool, list, type FlagDef } from './kubectl/args';

export const VELERO_IMAGES = {
  velero: 'velero/velero:v1.19.0',
  aws: 'velero/velero-plugin-for-aws:v1.15.0',
  minio: 'quay.io/minio/minio:RELEASE.2025-09-07T16-13-09Z',
};
Object.assign(IMAGES, {
  [VELERO_IMAGES.velero]: { size: 78_643_200, ports: [8085], http: ['/metrics'], logs: ['level=info msg="setting log-level to INFO"', 'level=info msg="Starting Velero server v1.19.0 (2d5c2a1)"'], tools: [] },
  // The plugin image copies its binary into /plugins and exits (an init container).
  [VELERO_IMAGES.aws]: { size: 31_457_280, ports: [], logs: [], tools: [] },
  [VELERO_IMAGES.minio]: { size: 62_914_560, ports: [9000, 9001], http: ['/minio/health/live', '/minio/health/ready'], logs: ['MinIO Object Storage Server', 'API: http://minio.minio.svc:9000'], tools: ['sh', 'cat', 'ls'] },
});

const NS = 'velero';
const CSI_CLASS_LABEL = 'velero.io/csi-volumesnapshot-class';
const FORMAT_VERSION = '1.1.0';
const DEFAULT_TTL = 720 * 3_600_000;

// ── manifests ──

function crd(kind: string, plural: string, short: string[] = [], cols: [string, string, string][] = [], version = 'v1', group = 'velero.io'): Obj {
  return {
    apiVersion: 'apiextensions.k8s.io/v1',
    kind: 'CustomResourceDefinition',
    metadata: { name: `${plural}.${group}`, labels: { component: 'velero' }, annotations: { 'controller-gen.kubebuilder.io/version': 'v0.16.5' } },
    spec: {
      group,
      names: { kind, listKind: `${kind}List`, plural, singular: kind.toLowerCase(), ...(short.length ? { shortNames: short } : {}) },
      scope: 'Namespaced',
      versions: [{ name: version, served: true, storage: true, subresources: { status: {} }, ...(cols.length ? { additionalPrinterColumns: cols.map(([name, jsonPath, type]) => ({ name, jsonPath, type })) } : {}), schema: { openAPIV3Schema: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } } }],
    },
  };
}

export function veleroCrds(): Obj[] {
  return [
    crd('Backup', 'backups'),
    crd('BackupRepository', 'backuprepositories', [], [['Age', '.metadata.creationTimestamp', 'date'], ['Repository Type', '.spec.repositoryType', 'string']]),
    crd('BackupStorageLocation', 'backupstoragelocations', ['bsl'], [['Phase', '.status.phase', 'string'], ['Last Validated', '.status.lastValidationTime', 'date'], ['Age', '.metadata.creationTimestamp', 'date'], ['Default', '.spec.default', 'boolean']]),
    crd('DeleteBackupRequest', 'deletebackuprequests', [], [['BackupName', '.spec.backupName', 'string'], ['Status', '.status.phase', 'string']]),
    crd('DownloadRequest', 'downloadrequests'),
    crd('PodVolumeBackup', 'podvolumebackups', [], [
      ['Status', '.status.phase', 'string'],
      ['Started', '.status.startTimestamp', 'date'],
      ['Bytes Done', '.status.progress.bytesDone', 'integer'],
      ['Total Bytes', '.status.progress.totalBytes', 'integer'],
      ['Storage Location', '.spec.backupStorageLocation', 'string'],
      ['Age', '.metadata.creationTimestamp', 'date'],
      ['Node', '.spec.node', 'string'],
      ['Uploader', '.spec.uploaderType', 'string'],
    ]),
    crd('PodVolumeRestore', 'podvolumerestores', [], [
      ['Namespace', '.spec.pod.namespace', 'string'],
      ['Pod', '.spec.pod.name', 'string'],
      ['Uploader Type', '.spec.uploaderType', 'string'],
      ['Volume', '.spec.volume', 'string'],
      ['Status', '.status.phase', 'string'],
      ['TotalBytes', '.status.progress.totalBytes', 'integer'],
      ['BytesDone', '.status.progress.bytesDone', 'integer'],
      ['Age', '.metadata.creationTimestamp', 'date'],
    ]),
    crd('Restore', 'restores'),
    crd('Schedule', 'schedules', [], [['Status', '.status.phase', 'string'], ['Schedule', '.spec.schedule', 'string'], ['LastBackup', '.status.lastBackup', 'date'], ['Age', '.metadata.creationTimestamp', 'date'], ['Paused', '.spec.paused', 'boolean']]),
    crd('ServerStatusRequest', 'serverstatusrequests', ['ssr']),
    crd('VolumeSnapshotLocation', 'volumesnapshotlocations', ['vsl']),
    crd('DataUpload', 'datauploads', [], [
      ['Status', '.status.phase', 'string'],
      ['Started', '.status.startTimestamp', 'date'],
      ['Bytes Done', '.status.progress.bytesDone', 'integer'],
      ['Total Bytes', '.status.progress.totalBytes', 'integer'],
      ['Storage Location', '.spec.backupStorageLocation', 'string'],
      ['Age', '.metadata.creationTimestamp', 'date'],
      ['Node', '.status.node', 'string'],
    ], 'v2alpha1'),
    crd('DataDownload', 'datadownloads', [], [
      ['Status', '.status.phase', 'string'],
      ['Started', '.status.startTimestamp', 'date'],
      ['Bytes Done', '.status.progress.bytesDone', 'integer'],
      ['Total Bytes', '.status.progress.totalBytes', 'integer'],
      ['Storage Location', '.spec.backupStorageLocation', 'string'],
      ['Age', '.metadata.creationTimestamp', 'date'],
      ['Node', '.status.node', 'string'],
    ], 'v2alpha1'),
  ];
}

/** What `velero install --provider aws --bucket velero --use-node-agent … s3Url=http://minio.minio.svc:9000` creates, plus MinIO. */
export function veleroManifests(): Obj[] {
  const minioLabels = { app: 'minio' };
  const plugin = { name: 'velero-velero-plugin-for-aws', image: VELERO_IMAGES.aws, imagePullPolicy: 'IfNotPresent', volumeMounts: [{ mountPath: '/target', name: 'plugins' }] };
  const env = [
    { name: 'VELERO_SCRATCH_DIR', value: '/scratch' },
    { name: 'VELERO_NAMESPACE', valueFrom: { fieldRef: { apiVersion: 'v1', fieldPath: 'metadata.namespace' } } },
    { name: 'LD_LIBRARY_PATH', value: '/plugins' },
    { name: 'AWS_SHARED_CREDENTIALS_FILE', value: '/credentials/cloud' },
  ];
  return [
    { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'minio' } },
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'minio', namespace: 'minio', labels: minioLabels },
      spec: {
        replicas: 1,
        selector: { matchLabels: minioLabels },
        template: { metadata: { labels: minioLabels }, spec: { containers: [{ name: 'minio', image: VELERO_IMAGES.minio, args: ['server', '/data', '--console-address', ':9001'], ports: [{ containerPort: 9000 }, { containerPort: 9001 }] }] } },
      },
    },
    { apiVersion: 'v1', kind: 'Service', metadata: { name: 'minio', namespace: 'minio' }, spec: { selector: minioLabels, ports: [{ name: 'api', port: 9000, targetPort: 9000 }, { name: 'console', port: 9001, targetPort: 9001 }] } },
    ...veleroCrds(),
    { apiVersion: 'v1', kind: 'Namespace', metadata: { name: NS, labels: { component: 'velero' } } },
    { apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: 'velero', namespace: NS, labels: { component: 'velero' } } },
    { apiVersion: 'v1', kind: 'Secret', metadata: { name: 'cloud-credentials', namespace: NS, labels: { component: 'velero' } }, type: 'Opaque', data: { cloud: 'W2RlZmF1bHRdCmF3c19hY2Nlc3Nfa2V5X2lkID0gbWluaW8KYXdzX3NlY3JldF9hY2Nlc3Nfa2V5ID0gbWluaW8xMjMK' } },
    {
      apiVersion: 'velero.io/v1',
      kind: 'BackupStorageLocation',
      metadata: { name: 'default', namespace: NS, labels: { component: 'velero' } },
      spec: { default: true, provider: 'aws', objectStorage: { bucket: 'velero' }, config: { region: 'minio', s3ForcePathStyle: 'true', s3Url: 'http://minio.minio.svc:9000' } },
    },
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'velero', namespace: NS, labels: { component: 'velero' } },
      spec: {
        replicas: 1,
        selector: { matchLabels: { deploy: 'velero' } },
        template: {
          metadata: { labels: { component: 'velero', deploy: 'velero' }, annotations: { 'prometheus.io/path': '/metrics', 'prometheus.io/port': '8085', 'prometheus.io/scrape': 'true' } },
          spec: {
            serviceAccountName: 'velero',
            restartPolicy: 'Always',
            initContainers: [plugin],
            containers: [{ name: 'velero', image: VELERO_IMAGES.velero, imagePullPolicy: 'IfNotPresent', command: ['/velero'], args: ['server', '--features=EnableCSI', '--uploader-type=kopia'], ports: [{ containerPort: 8085, name: 'metrics' }], env, volumeMounts: [{ mountPath: '/plugins', name: 'plugins' }, { mountPath: '/scratch', name: 'scratch' }, { mountPath: '/credentials', name: 'cloud-credentials' }] }],
            volumes: [{ name: 'plugins', emptyDir: {} }, { name: 'scratch', emptyDir: {} }, { name: 'cloud-credentials', secret: { secretName: 'cloud-credentials' } }],
          },
        },
      },
    },
    {
      apiVersion: 'apps/v1',
      kind: 'DaemonSet',
      metadata: { name: 'node-agent', namespace: NS, labels: { component: 'velero' } },
      spec: {
        selector: { matchLabels: { name: 'node-agent' } },
        template: {
          metadata: { labels: { component: 'velero', name: 'node-agent', role: 'node-agent' } },
          spec: {
            serviceAccountName: 'velero',
            containers: [{ name: 'node-agent', image: VELERO_IMAGES.velero, imagePullPolicy: 'IfNotPresent', command: ['/velero'], args: ['node-agent', 'server', '--features=EnableCSI'], ports: [{ containerPort: 8085, name: 'metrics' }], env: env.slice(0, 2), volumeMounts: [{ mountPath: '/host_pods', mountPropagation: 'HostToContainer', name: 'host-pods' }, { mountPath: '/scratch', name: 'scratch' }] }],
            volumes: [{ name: 'host-pods', hostPath: { path: '/var/lib/kubelet/pods' } }, { name: 'scratch', emptyDir: {} }],
          },
        },
      },
    },
  ];
}

// ── time and text helpers (Go formatting) ──

/** time.Time.String() / metav1.Time in UTC: 2026-11-18 09:00:00 +0000 UTC. */
export const goTime = (ms: number | string): string => {
  const d = new Date(typeof ms === 'string' ? Date.parse(ms) : ms);
  return d.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' +0000 UTC');
};
/** time.Duration.String(): 720h0m0s, 10m0s, 1h30m0s, 5s. */
export function goDuration(ms: number): string {
  if (ms === 0) return '0s';
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}h${m}m${s}s`;
  if (m) return `${m}m${s}s`;
  return `${s}s`;
}
/** k8s.io/apimachinery duration.ShortHumanDuration. */
function shortHuman(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < -1) return '<invalid>';
  if (s < 0) return '0s';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h`;
  if (h < 24 * 365) return `${Math.floor(h / 24)}d`;
  return `${Math.floor(h / 24 / 365)}y`;
}
const fromNow = (c: Cluster, when: number | undefined) => (!when ? 'n/a' : when >= c.now ? shortHuman(when - c.now) : `${shortHuman(c.now - when)} ago`);
const ts = (v: string | undefined) => (v ? goTime(v) : 'n/a');
/** metav1.FormatLabelSelector */
function formatSelector(sel: Obj | undefined): string {
  if (!sel) return '<none>';
  const parts = Object.entries(sel.matchLabels ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`);
  for (const e of sel.matchExpressions ?? []) parts.push(`${e.key} ${String(e.operator).toLowerCase()} (${(e.values ?? []).join(',')})`);
  return parts.join(',') || '<none>';
}
const ttlOf = (o: Obj): number => (o.spec?.ttl && o.spec.ttl !== '0s' ? parseGoDuration(o.spec.ttl) : DEFAULT_TTL);
function parseGoDuration(s: string): number {
  let total = 0;
  for (const m of s.matchAll(/(\d+(?:\.\d+)?)(h|m|s|ms)/g)) total += Number(m[1]) * (m[2] === 'h' ? 3_600_000 : m[2] === 'm' ? 60_000 : m[2] === 's' ? 1000 : 1);
  return total;
}

/** The API server drops status on create (status subresource): set it right after, as a controller does. */
function createWithStatus(c: Cluster, obj: Obj): Obj {
  const { status, ...rest } = obj;
  const o = c.create(rest);
  return status ? c.putStatus(o, status) : o;
}

// ── the backup store (the bucket "velero" on MinIO) ──

interface VolumeRecord {
  /** Namespace and claim the data belongs to. */
  namespace: string;
  pvc: string;
  pv: string;
  pod?: string;
  volume?: string;
  method: 'fs' | 'csi' | 'datamover' | 'none';
  /** fs and datamover: the files in the bucket. */
  files?: Record<string, string>;
  /** csi: the snapshot content kept in the cluster. */
  content?: string;
}
interface BackupData {
  resources: Obj[];
  volumes: VolumeRecord[];
  log: string[];
  /** Per-namespace errors of the backup (velero backup describe). */
  errors?: string[];
}

const storeKey = (backup: string) => `velero:backup:${backup}`;
function readStore(c: Cluster, backup: string): BackupData | undefined {
  const raw = c.volumeFiles[storeKey(backup)]?.['backup.json'];
  return raw ? (JSON.parse(raw) as BackupData) : undefined;
}
function writeStore(c: Cluster, backup: string, data: BackupData): void {
  c.volumeFiles[storeKey(backup)] = { 'backup.json': JSON.stringify(data) };
}

// ── the backup controller ──

/** Resources Velero never restores (pkg/restore/restore.go nonRestorableResources) and that it leaves to their controllers. */
const SKIP_KINDS = new Set(['Event', 'Node', 'Backup', 'Restore', 'CSINode', 'VolumeAttachment', 'BackupRepository', 'EndpointSlice', 'Endpoints', 'PodVolumeBackup', 'PodVolumeRestore', 'DataUpload', 'DataDownload', 'ControllerRevision']);

const strip = (o: Obj): Obj => {
  const x = clone(o);
  const md = x.metadata ?? {};
  x.metadata = { name: md.name, ...(md.namespace ? { namespace: md.namespace } : {}), ...(md.labels ? { labels: md.labels } : {}), ...(md.annotations ? { annotations: md.annotations } : {}), ...(md.ownerReferences ? { ownerReferences: md.ownerReferences } : {}) };
  return x;
};

function includedNamespaces(c: Cluster, b: Obj): string[] {
  const inc: string[] = b.spec?.includedNamespaces ?? ['*'];
  const exc: string[] = b.spec?.excludedNamespaces ?? [];
  const all = c.list('Namespace').map((n) => n.metadata.name as string);
  return (inc.includes('*') ? all : all.filter((n) => inc.includes(n))).filter((n) => !exc.includes(n));
}

function resourceExcluded(c: Cluster, b: Obj, o: Obj): boolean {
  const info = c.kinds.byKind(o.kind);
  const names = [o.kind.toLowerCase(), info?.plural, info?.group ? `${info.plural}.${info.group}` : info?.plural, ...(info?.short ?? [])].filter(Boolean) as string[];
  const exc: string[] = b.spec?.excludedResources ?? [];
  const inc: string[] = b.spec?.includedResources ?? ['*'];
  if (exc.some((e) => names.includes(e))) return true;
  return !inc.includes('*') && !inc.some((e) => names.includes(e));
}

/** The volumes of a pod Velero backs up with fs-backup (opt-in annotation or --default-volumes-to-fs-backup minus opt-out). */
function fsVolumes(b: Obj, pod: Obj): string[] {
  const vols: Obj[] = (pod.spec.volumes ?? []).filter((v: Obj) => v.persistentVolumeClaim || v.emptyDir);
  const optIn = String(pod.metadata.annotations?.['backup.velero.io/backup-volumes'] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const optOut = String(pod.metadata.annotations?.['backup.velero.io/backup-volumes-excludes'] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (b.spec?.defaultVolumesToFsBackup) return vols.map((v) => v.name).filter((n) => !optOut.includes(n));
  return vols.map((v) => v.name).filter((n) => optIn.includes(n));
}

/**
 * The server's feature flags (`velero server --features=EnableCSI`, set by
 * `velero install --features=EnableCSI`), read from the running server pod,
 * or from its Deployment while no pod runs.
 */
export function veleroFeatures(c: Cluster): string[] {
  const pod = c.list('Pod', NS).find((p) => p.metadata.labels?.deploy === 'velero' && !p.metadata.deletionTimestamp);
  const spec = pod?.spec ?? c.get('Deployment', NS, 'velero')?.spec?.template?.spec;
  const args: string[] = (spec?.containers ?? []).find((x: Obj) => x.name === 'velero')?.args ?? [];
  const flags: string[] = [];
  args.forEach((a, i) => {
    if (a.startsWith('--features=')) flags.push(...a.slice('--features='.length).split(','));
    else if (a === '--features' && args[i + 1]) flags.push(...args[i + 1].split(','));
  });
  return flags.map((f) => f.trim()).filter(Boolean);
}

function veleroClassFor(c: Cluster, driver: string): Obj | undefined {
  if (!c.kinds.byKind('VolumeSnapshotClass')) return undefined;
  return c.list('VolumeSnapshotClass').find((x) => x.driver === driver && x.metadata.labels?.[CSI_CLASS_LABEL] === 'true');
}

function startBackup(c: Cluster, b: Obj): void {
  const ttl = ttlOf(b);
  const spec = { ...b.spec, ttl: goDuration(ttl), storageLocation: b.spec?.storageLocation || 'default', csiSnapshotTimeout: b.spec?.csiSnapshotTimeout ?? '10m0s', itemOperationTimeout: b.spec?.itemOperationTimeout ?? '4h0m0s', hooks: b.spec?.hooks ?? {}, volumeSnapshotLocations: b.spec?.volumeSnapshotLocations ?? [] };
  const labeled = c.put({ ...b, metadata: { ...b.metadata, labels: { ...(b.metadata.labels ?? {}), 'velero.io/storage-location': spec.storageLocation } }, spec });
  const namespaces = includedNamespaces(c, labeled);
  const resources: Obj[] = [];
  for (const o of c.all()) {
    if (SKIP_KINDS.has(o.kind)) continue;
    const ns = o.metadata.namespace;
    if (o.kind === 'Namespace' ? !namespaces.includes(o.metadata.name) : !ns || !namespaces.includes(ns)) continue;
    if (o.metadata.deletionTimestamp && o.kind !== 'Namespace') continue;
    if (resourceExcluded(c, labeled, o)) continue;
    resources.push(clone(o));
  }
  // PVs bound to the claims (cluster-scoped, taken with their claims).
  for (const pvc of resources.filter((o) => o.kind === 'PersistentVolumeClaim')) {
    const pv = pvc.spec?.volumeName && c.get('PersistentVolume', undefined, pvc.spec.volumeName);
    if (pv && !resourceExcluded(c, labeled, pv)) resources.push(clone(pv));
  }
  const volumes: VolumeRecord[] = [];
  const log: string[] = [`level=info msg="Setting up backup log" backup=${NS}/${b.metadata.name}`, `level=info msg="Starting backup" backup=${NS}/${b.metadata.name}`];
  const errors: string[] = [];
  const handled = new Set<string>();
  // fs-backup: PodVolumeBackup per pod volume (node-agent, kopia).
  for (const pod of resources.filter((o) => o.kind === 'Pod' && o.status?.phase === 'Running')) {
    for (const volName of fsVolumes(labeled, pod)) {
      const v = (pod.spec.volumes ?? []).find((x: Obj) => x.name === volName);
      const pvcName = v?.persistentVolumeClaim?.claimName;
      const pvc = pvcName ? c.get('PersistentVolumeClaim', pod.metadata.namespace, pvcName) : undefined;
      const pv = pvc?.spec?.volumeName ? c.get('PersistentVolume', undefined, pvc.spec.volumeName) : undefined;
      const files = clone((pv ? c.volumeFiles[pvDataKey(pv)] : c.volumeFiles[`pod:${pod.metadata.uid}:volume:${volName}`]) ?? {});
      if (pvc) handled.add(`${pod.metadata.namespace}/${pvcName}`);
      const total = Object.values(files).reduce((n, s) => n + s.length, 0);
      createWithStatus(c, {
        apiVersion: 'velero.io/v1',
        kind: 'PodVolumeBackup',
        metadata: {
          generateName: `${b.metadata.name}-`,
          namespace: NS,
          labels: { 'velero.io/backup-name': b.metadata.name, 'velero.io/backup-uid': b.metadata.uid, ...(pvc ? { 'velero.io/pvc-uid': pvc.metadata.uid } : {}) },
          annotations: { 'velero.io/pvc-name': pvcName ?? '' },
          ownerReferences: [{ apiVersion: 'velero.io/v1', controller: true, kind: 'Backup', name: b.metadata.name, uid: b.metadata.uid }],
        },
        spec: { backupStorageLocation: spec.storageLocation, node: pod.spec.nodeName, pod: { kind: 'Pod', name: pod.metadata.name, namespace: pod.metadata.namespace, uid: pod.metadata.uid }, repoIdentifier: '', tags: { backup: b.metadata.name, 'backup-uid': b.metadata.uid, ns: pod.metadata.namespace, pod: pod.metadata.name, 'pod-uid': pod.metadata.uid, pvc: pvcName ?? '', volume: volName }, uploaderType: 'kopia', volume: volName },
        status: { phase: 'InProgress', startTimestamp: iso(c.now), progress: { totalBytes: total } },
      });
      if (pvc && pv) volumes.push({ namespace: pod.metadata.namespace, pvc: pvcName, pv: pv.metadata.name, pod: pod.metadata.name, volume: volName, method: 'fs', files });
    }
  }
  // The other claims: CSI snapshots (kept, or moved with the data mover), or nothing.
  // Without EnableCSI the server skips the CSI plugin's actions
  // (pkg/util/csi/util.go ShouldSkipAction, pkg/backup/item_backupper.go:426):
  // the claim and its PV are saved as objects only, without errors.
  const features = veleroFeatures(c);
  const csiEnabled = features.includes('EnableCSI');
  for (const pvc of resources.filter((o) => o.kind === 'PersistentVolumeClaim')) {
    const key = `${pvc.metadata.namespace}/${pvc.metadata.name}`;
    if (handled.has(key) || pvc.status?.phase !== 'Bound') continue;
    const pv = c.get('PersistentVolume', undefined, pvc.spec.volumeName);
    if (!pv) continue;
    if (labeled.spec.snapshotVolumes === false || !pv.spec?.csi) {
      log.push(`level=info msg="Skipping snapshot of persistent volume because volume is being backed up with file system backup or snapshotVolumes is false" backup=${NS}/${b.metadata.name} persistentVolume=${pv.metadata.name}`);
      volumes.push({ namespace: pvc.metadata.namespace, pvc: pvc.metadata.name, pv: pv.metadata.name, method: 'none' });
      continue;
    }
    if (!csiEnabled) {
      log.push(`level=info msg="Skip action velero.io/csi-pvc-backupper for resource persistentvolumeclaims:${pvc.metadata.namespace}/${pvc.metadata.name}, because the CSI feature is not enabled. Feature setting is ${features.join(',')}." backup=${NS}/${b.metadata.name} logSource="pkg/backup/item_backupper.go:427"`);
      // takePVSnapshot: no VolumeSnapshotLocation, so no Velero-native snapshot either.
      log.push(`level=info msg="Persistent volume is not a supported volume type for Velero-native volumeSnapshotter snapshot, skipping." backup=${NS}/${b.metadata.name} persistentVolume=${pv.metadata.name} logSource="pkg/backup/item_backupper.go:732"`);
      volumes.push({ namespace: pvc.metadata.namespace, pvc: pvc.metadata.name, pv: pv.metadata.name, method: 'none' });
      continue;
    }
    const cls = veleroClassFor(c, pv.spec.csi.driver);
    if (!cls || !has(c, 'snapshot-controller')) {
      // pkg/util/csi/volume_snapshot.go GetVolumeSnapshotClassForStorageClass
      const msg = `error executing custom action (groupResource=persistentvolumeclaims, namespace=${pvc.metadata.namespace}, name=${pvc.metadata.name}): rpc error: code = Unknown desc = failed to get VolumeSnapshotClass for StorageClass ${pvc.spec.storageClassName}: error getting VolumeSnapshotClass: failed to get VolumeSnapshotClass for provisioner ${pv.spec.csi.driver}, ensure that the desired VolumeSnapshot class has the ${CSI_CLASS_LABEL} label`;
      errors.push(msg);
      log.push(`level=error msg="${msg}" backup=${NS}/${b.metadata.name} logSource="pkg/backup/backup.go:574"`);
      volumes.push({ namespace: pvc.metadata.namespace, pvc: pvc.metadata.name, pv: pv.metadata.name, method: 'none' });
      continue;
    }
    // The CSI plugin creates a VolumeSnapshot velero-<pvc>-<suffix> in the claim's namespace.
    const vsName = `velero-${pvc.metadata.name}-${c.rand.suffix()}`;
    c.create({ apiVersion: 'snapshot.storage.k8s.io/v1', kind: 'VolumeSnapshot', metadata: { name: vsName, namespace: pvc.metadata.namespace, labels: { 'velero.io/backup-name': b.metadata.name } }, spec: { source: { persistentVolumeClaimName: pvc.metadata.name }, volumeSnapshotClassName: cls.metadata.name } });
    const rec: VolumeRecord & { vs: string } = { namespace: pvc.metadata.namespace, pvc: pvc.metadata.name, pv: pv.metadata.name, method: labeled.spec.snapshotMoveData ? 'datamover' : 'csi', vs: vsName };
    volumes.push(rec);
    if (labeled.spec.snapshotMoveData) {
      createWithStatus(c, {
        apiVersion: 'velero.io/v2alpha1',
        kind: 'DataUpload',
        metadata: { generateName: `${b.metadata.name}-`, namespace: NS, labels: { 'velero.io/backup-name': b.metadata.name, 'velero.io/backup-uid': b.metadata.uid, 'velero.io/pvc-uid': pvc.metadata.uid, 'velero.io/async-operation-id': `du-${b.metadata.uid}.${pvc.metadata.uid.slice(0, 8)}` }, ownerReferences: [{ apiVersion: 'velero.io/v1', controller: true, kind: 'Backup', name: b.metadata.name, uid: b.metadata.uid }] },
        spec: { backupStorageLocation: spec.storageLocation, csiSnapshot: { snapshotClass: cls.metadata.name, storageClass: pvc.spec.storageClassName, volumeSnapshot: vsName }, operationTimeout: '10m0s', snapshotType: 'CSI', sourceNamespace: pvc.metadata.namespace, sourcePVC: pvc.metadata.name },
        status: { phase: 'New' },
      });
    }
  }
  const fresh = c.get('Backup', NS, b.metadata.name)!;
  writeStore(c, b.metadata.name, { resources, volumes, log });
  const ops = volumes.filter((v) => v.method === 'datamover' || v.method === 'csi').length;
  c.putStatus(fresh, {
    phase: 'InProgress',
    formatVersion: FORMAT_VERSION,
    version: 1,
    startTimestamp: iso(c.now),
    expiration: iso(c.now + ttl),
    progress: { totalItems: resources.length, itemsBackedUp: 0 },
    ...(errors.length ? { errors: errors.length } : {}),
    ...(ops ? { backupItemOperationsAttempted: ops } : {}),
    ...(volumes.some((v) => v.method === 'csi' || v.method === 'datamover') ? { csiVolumeSnapshotsAttempted: volumes.filter((v) => v.method === 'csi' || v.method === 'datamover').length } : {}),
  });
  if (errors.length) writeStore(c, b.metadata.name, { resources, volumes, log, errors });
}

function progressBackup(c: Cluster, b: Obj): void {
  const started = Date.parse(b.status.startTimestamp);
  const elapsed = c.now - started;
  const name = b.metadata.name;
  const data = readStore(c, name);
  if (!data) return;
  // node-agent: PodVolumeBackups finish after a second.
  const pvbs = c.list('PodVolumeBackup', NS).filter((p) => p.metadata.labels?.['velero.io/backup-name'] === name);
  for (const p of pvbs) {
    if ((p.status?.phase ?? 'InProgress') !== 'InProgress' || elapsed < 1000) continue;
    const total = p.status?.progress?.totalBytes ?? 0;
    c.putStatus(p, { ...p.status, phase: 'Completed', completionTimestamp: iso(c.now), path: `/host_pods/${p.spec.pod.uid}/volumes/kubernetes.io~csi/${p.spec.volume}/mount`, snapshotID: hexId(c, p.metadata.name), progress: { bytesDone: total, totalBytes: total } });
  }
  if (pvbs.some((p) => c.get('PodVolumeBackup', NS, p.metadata.name)?.status?.phase !== 'Completed')) return;
  // CSI snapshots: wait until ready; the data mover then uploads the files.
  for (const v of data.volumes as (VolumeRecord & { vs?: string })[]) {
    if (!v.vs || v.content) continue;
    const vs = c.get('VolumeSnapshot', v.namespace, v.vs);
    if (!vs?.status?.readyToUse) return;
    v.content = vs.status.boundVolumeSnapshotContentName;
    if (v.method === 'csi') {
      // The CSI plugin keeps the snapshot as a retained content and deletes the VolumeSnapshot (pkg/backup/actions/csi/volumesnapshot_action.go).
      const content = c.get('VolumeSnapshotContent', undefined, v.content!);
      if (content) c.put({ ...content, spec: { ...content.spec, deletionPolicy: 'Retain' } });
      c.remove('VolumeSnapshot', v.namespace, v.vs);
    }
  }
  if (b.status.phase === 'InProgress' && (data.volumes.some((v) => v.method === 'datamover' || v.method === 'csi'))) {
    c.putStatus(b, { ...b.status, phase: 'WaitingForPluginOperations', progress: { totalItems: data.resources.length, itemsBackedUp: data.resources.length } });
    writeStore(c, name, data);
    return;
  }
  if (b.status.phase === 'WaitingForPluginOperations') {
    for (const du of c.list('DataUpload', NS).filter((d) => d.metadata.labels?.['velero.io/backup-name'] === name)) {
      if (du.status?.phase === 'Completed') continue;
      const rec = data.volumes.find((v) => v.namespace === du.spec.sourceNamespace && v.pvc === du.spec.sourcePVC);
      if (!rec?.content) return;
      rec.files = clone(c.volumeFiles[snapDataKey(rec.content)] ?? {});
      const total = Object.values(rec.files).reduce((n, s) => n + s.length, 0);
      c.putStatus(du, { phase: 'Completed', startTimestamp: iso(c.now), completionTimestamp: iso(c.now), node: c.list('Node').find((n) => !n.spec?.taints?.length)?.metadata.name ?? '', path: '/', snapshotID: hexId(c, du.metadata.name), progress: { bytesDone: total, totalBytes: total }, dataMoverResult: undefined });
      // The data is in the bucket: the local snapshot goes (snapshot-move-data does not keep it).
      const vsName = (rec as VolumeRecord & { vs?: string }).vs;
      if (vsName) c.remove('VolumeSnapshot', rec.namespace, vsName);
    }
    writeStore(c, name, data);
    c.putStatus(b, { ...b.status, phase: 'Finalizing', backupItemOperationsCompleted: b.status.backupItemOperationsAttempted });
    return;
  }
  const errors = b.status.errors ?? 0;
  c.putStatus(b, { ...b.status, phase: errors ? 'PartiallyFailed' : 'Completed', completionTimestamp: iso(c.now), progress: { totalItems: data.resources.length, itemsBackedUp: data.resources.length }, ...(b.status.backupItemOperationsAttempted ? { backupItemOperationsCompleted: b.status.backupItemOperationsAttempted } : {}) });
  data.log.push(`level=info msg="Backup completed" backup=${NS}/${name}`);
  writeStore(c, name, data);
}

const hexId = (_c: Cluster, s: string) => {
  let h = 0x811c9dc5;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return (h.toString(16).padStart(8, '0') + 'a3f1c2d4e5b60718293a4b5c6d7e8f90').slice(0, 32);
};

// ── the restore controller ──

function mapNs(r: Obj, ns: string | undefined): string | undefined {
  if (!ns) return ns;
  return r.spec?.namespaceMapping?.[ns] ?? ns;
}

function startRestore(c: Cluster, r: Obj): void {
  const backup = c.get('Backup', NS, r.spec?.backupName ?? '');
  const data = backup && readStore(c, backup.metadata.name);
  if (!backup || !data || backup.status?.phase !== 'Completed' && backup.status?.phase !== 'PartiallyFailed') {
    c.putStatus(r, { phase: 'FailedValidation', validationErrors: [`Backup ${r.spec?.backupName ?? ''} not found`] });
    return;
  }
  const inc: string[] = r.spec?.includedNamespaces ?? ['*'];
  const exc: string[] = r.spec?.excludedNamespaces ?? [];
  const nsOk = (ns: string) => (inc.includes('*') || inc.includes(ns)) && !exc.includes(ns);
  const warnings: Record<string, string[]> = {};
  const warn = (ns: string, msg: string) => (warnings[ns] ??= []).push(msg);
  const errors: Record<string, string[]> = {};
  let restored = 0;
  const items = data.resources.filter((o) => (o.kind === 'Namespace' ? nsOk(o.metadata.name) : o.kind === 'PersistentVolume' || nsOk(o.metadata.namespace)));
  // Order of pkg/restore: namespaces, then the rest, priority resources first.
  const PRIORITY = ['Namespace', 'CustomResourceDefinition', 'StorageClass', 'VolumeSnapshotClass', 'PersistentVolume', 'PersistentVolumeClaim', 'Secret', 'ConfigMap', 'ServiceAccount', 'LimitRange', 'Pod', 'ReplicaSet'];
  const rank = (k: string) => (PRIORITY.includes(k) ? PRIORITY.indexOf(k) : PRIORITY.length);
  items.sort((a, b) => rank(a.kind) - rank(b.kind));
  const pvMap = new Map<string, string>(); // backed-up PV → restored claim key
  for (const item of items) {
    if (SKIP_KINDS.has(item.kind)) continue;
    const vol = item.kind === 'PersistentVolume' ? data.volumes.find((v) => v.pv === item.metadata.name) : undefined;
    if (item.kind === 'PersistentVolume') {
      // A PV of a dynamic claim is re-provisioned (no snapshot of it is restored as a PV): skip it, its claim is reset.
      if (vol || item.spec?.persistentVolumeReclaimPolicy === 'Delete') continue;
      if (c.get('PersistentVolume', undefined, item.metadata.name)) continue;
    }
    const o = strip(item);
    if (item.kind === 'Namespace') o.metadata.name = mapNs(r, item.metadata.name);
    else if (o.metadata.namespace) o.metadata.namespace = mapNs(r, o.metadata.namespace);
    o.metadata.labels = { ...(o.metadata.labels ?? {}), 'velero.io/backup-name': backup.metadata.name, 'velero.io/restore-name': r.metadata.name };
    delete o.metadata.ownerReferences;
    if (item.kind === 'Pod') {
      // Pods of controllers come back through their controllers.
      if ((item.metadata.ownerReferences ?? []).some((x: Obj) => x.controller)) continue;
      delete o.spec.nodeName;
    }
    if (item.kind === 'ReplicaSet' && (item.metadata.ownerReferences ?? []).some((x: Obj) => x.controller)) continue;
    if (item.kind === 'Service') {
      if (o.spec?.clusterIP && o.spec.clusterIP !== 'None') delete o.spec.clusterIP;
      delete o.spec?.clusterIPs;
    }
    if (item.kind === 'PersistentVolumeClaim') {
      const v = data.volumes.find((x) => x.namespace === item.metadata.namespace && x.pvc === item.metadata.name);
      const pvGone = !c.get('PersistentVolume', undefined, item.spec?.volumeName ?? '');
      if (v || pvGone) {
        delete o.spec.volumeName;
        for (const a of ['pv.kubernetes.io/bind-completed', 'pv.kubernetes.io/bound-by-controller', 'volume.kubernetes.io/selected-node']) delete o.metadata.annotations?.[a];
        if (v) pvMap.set(`${mapNs(r, v.namespace)}/${v.pvc}`, item.metadata.name);
      }
    }
    // The namespace controller makes these in a new namespace; Velero merges into them.
    if (item.kind === 'ServiceAccount' && item.metadata.name === 'default' && c.get('ServiceAccount', o.metadata.namespace, 'default')) continue;
    if (item.kind === 'ConfigMap' && item.metadata.name === 'kube-root-ca.crt') continue;
    delete o.status;
    const existing = c.get(item.kind, o.metadata.namespace, o.metadata.name);
    if (existing) {
      const a = strip(existing);
      const comparable = (x: Obj) => {
        const y = clone(x);
        delete y.metadata;
        delete y.status;
        return y;
      };
      // Compared as backed up (before the restore item actions reset clusterIP, volumeName…).
      if (!deepEqual(comparable(a), comparable(strip(item)))) warn(o.metadata.namespace ?? '', `could not restore, ${item.kind} "${o.metadata.name}" already exists. Warning: the in-cluster version is different than the backed-up version`);
      continue;
    }
    try {
      if (item.kind === 'Namespace') o.metadata.labels = { ...item.metadata.labels, 'velero.io/backup-name': backup.metadata.name, 'velero.io/restore-name': r.metadata.name };
      c.create(o);
      restored++;
    } catch (e) {
      (errors[o.metadata.namespace ?? ''] ??= []).push(`error restoring ${c.kinds.byKind(item.kind)?.plural ?? item.kind.toLowerCase() + 's'}/${o.metadata.namespace}/${o.metadata.name}: ${(e as Error).message}`);
    }
  }
  const warningCount = Object.values(warnings).reduce((n, l) => n + l.length, 0);
  const errorCount = Object.values(errors).reduce((n, l) => n + l.length, 0);
  // Volume data: PodVolumeRestore (fs) or DataDownload (data mover); a kept CSI snapshot becomes the claim's data source.
  let pvrs = 0;
  for (const v of data.volumes) {
    if (!nsOk(v.namespace) || v.method === 'none') continue;
    const ns = mapNs(r, v.namespace)!;
    if (v.method === 'fs') {
      createWithStatus(c, {
        apiVersion: 'velero.io/v1',
        kind: 'PodVolumeRestore',
        metadata: { generateName: `${r.metadata.name}-`, namespace: NS, labels: { 'velero.io/restore-name': r.metadata.name, 'velero.io/restore-uid': r.metadata.uid, 'velero.io/pod-uid': '' }, annotations: { 'kube-lite/pvc': v.pvc }, ownerReferences: [{ apiVersion: 'velero.io/v1', controller: true, kind: 'Restore', name: r.metadata.name, uid: r.metadata.uid }] },
        spec: { backupStorageLocation: 'default', pod: { kind: 'Pod', name: v.pod, namespace: ns }, repoIdentifier: '', snapshotID: hexId(c, `${backup.metadata.name}/${v.pod}/${v.volume}`), sourceNamespace: v.namespace, uploaderType: 'kopia', volume: v.volume },
        status: { phase: 'New' },
      });
      pvrs++;
    } else if (v.method === 'datamover') {
      createWithStatus(c, {
        apiVersion: 'velero.io/v2alpha1',
        kind: 'DataDownload',
        metadata: { generateName: `${r.metadata.name}-`, namespace: NS, labels: { 'velero.io/restore-name': r.metadata.name, 'velero.io/restore-uid': r.metadata.uid }, ownerReferences: [{ apiVersion: 'velero.io/v1', controller: true, kind: 'Restore', name: r.metadata.name, uid: r.metadata.uid }] },
        spec: { backupStorageLocation: 'default', operationTimeout: '10m0s', snapshotID: hexId(c, v.pvc), sourceNamespace: v.namespace, targetVolume: { namespace: ns, pv: '', pvc: v.pvc } },
        status: { phase: 'New' },
      });
    }
  }
  const ops = data.volumes.filter((v) => nsOk(v.namespace) && v.method === 'datamover').length;
  c.putStatus(r, {
    phase: 'InProgress',
    startTimestamp: iso(c.now),
    progress: { totalItems: items.length, itemsRestored: restored },
    ...(warningCount ? { warnings: warningCount } : {}),
    ...(errorCount ? { errors: errorCount } : {}),
    ...(ops ? { restoreItemOperationsAttempted: ops } : {}),
  });
  writeResults(c, r.metadata.name, warnings, errors);
  void pvrs;
}

const resultsKey = (restore: string) => `velero:restore:${restore}`;
function writeResults(c: Cluster, restore: string, warnings: Record<string, string[]>, errors: Record<string, string[]>): void {
  c.volumeFiles[resultsKey(restore)] = { 'results.json': JSON.stringify({ warnings, errors }) };
}
function readResults(c: Cluster, restore: string, which: 'warnings' | 'errors' = 'warnings'): Record<string, string[]> {
  const raw = c.volumeFiles[resultsKey(restore)]?.['results.json'];
  return raw ? ((JSON.parse(raw)[which] ?? {}) as Record<string, string[]>) : {};
}

/** Writes the backed-up files into the restored claim's new volume once it is bound. */
function fillClaim(c: Cluster, ns: string, pvc: string, files: Record<string, string>): boolean {
  const claim = c.get('PersistentVolumeClaim', ns, pvc);
  if (claim?.status?.phase !== 'Bound') return false;
  const pv = c.get('PersistentVolume', undefined, claim.spec.volumeName);
  if (!pv) return false;
  c.volumeFiles[pvDataKey(pv)] = { ...(c.volumeFiles[pvDataKey(pv)] ?? {}), ...clone(files) };
  return true;
}

function progressRestore(c: Cluster, r: Obj): void {
  const backup = c.get('Backup', NS, r.spec.backupName);
  const data = backup && readStore(c, backup.metadata.name);
  if (!data) return;
  let pending = false;
  for (const p of c.list('PodVolumeRestore', NS).filter((x) => x.metadata.labels?.['velero.io/restore-name'] === r.metadata.name)) {
    if (p.status?.phase === 'Completed') continue;
    const rec = data.volumes.find((v) => v.method === 'fs' && v.pod === p.spec.pod.name && v.volume === p.spec.volume && v.namespace === p.spec.sourceNamespace);
    // The pod is restored with a restore-wait init container: the node-agent fills its volume first.
    const ns = p.spec.pod.namespace;
    if (!rec || !fillClaim(c, ns, rec.pvc, rec.files ?? {})) {
      pending = true;
      continue;
    }
    const total = Object.values(rec.files ?? {}).reduce((n, s) => n + s.length, 0);
    const pod = c.get('Pod', ns, p.spec.pod.name);
    const withPod = pod ? c.put({ ...p, metadata: { ...p.metadata, labels: { ...p.metadata.labels, 'velero.io/pod-uid': pod.metadata.uid } }, spec: { ...p.spec, pod: { ...p.spec.pod, uid: pod.metadata.uid } } }) : p;
    c.putStatus(withPod, { phase: 'Completed', startTimestamp: iso(c.now), completionTimestamp: iso(c.now), progress: { bytesDone: total, totalBytes: total } });
  }
  for (const d of c.list('DataDownload', NS).filter((x) => x.metadata.labels?.['velero.io/restore-name'] === r.metadata.name)) {
    if (d.status?.phase === 'Completed') continue;
    const rec = data.volumes.find((v) => v.method === 'datamover' && v.pvc === d.spec.targetVolume.pvc && v.namespace === d.spec.sourceNamespace);
    if (!rec || !fillClaim(c, d.spec.targetVolume.namespace, rec.pvc, rec.files ?? {})) {
      pending = true;
      continue;
    }
    const total = Object.values(rec.files ?? {}).reduce((n, s) => n + s.length, 0);
    c.putStatus(d, { phase: 'Completed', startTimestamp: iso(c.now), completionTimestamp: iso(c.now), progress: { bytesDone: total, totalBytes: total } });
  }
  // A kept CSI snapshot: the claim's new volume gets the snapshot's data.
  for (const v of data.volumes.filter((x) => x.method === 'csi')) {
    const key = `velero:restored:${r.metadata.name}:${v.namespace}/${v.pvc}`;
    if (c.volumeFiles[key]) continue;
    const files = v.content ? c.volumeFiles[snapDataKey(v.content)] : undefined;
    if (!files) {
      c.volumeFiles[key] = {};
      continue;
    }
    if (!fillClaim(c, mapNs(r, v.namespace)!, v.pvc, files)) pending = true;
    else c.volumeFiles[key] = {};
  }
  if (pending && c.now - Date.parse(r.status.startTimestamp) < 600_000) return;
  const restored = c.list('PodVolumeRestore', NS).filter((x) => x.metadata.labels?.['velero.io/restore-name'] === r.metadata.name);
  const failed = restored.filter((x) => x.status?.phase !== 'Completed').length;
  c.putStatus(r, {
    ...r.status,
    phase: failed || r.status.errors ? 'PartiallyFailed' : 'Completed',
    completionTimestamp: iso(c.now),
    progress: { totalItems: r.status.progress?.totalItems ?? 0, itemsRestored: r.status.progress?.totalItems ?? 0 },
    ...(failed || r.status.errors ? { errors: failed + (r.status.errors ?? 0) } : {}),
    ...(r.status.restoreItemOperationsAttempted ? { restoreItemOperationsCompleted: r.status.restoreItemOperationsAttempted } : {}),
  });
}

// ── schedules (a five-field cron, UTC) ──

function cronField(f: string, v: number, min: number): boolean {
  return f.split(',').some((part) => {
    const [range, stepS] = part.split('/');
    const step = Number(stepS ?? 1);
    let lo = min;
    let hi = 99;
    if (range !== '*') {
      const [a, b] = range.split('-').map(Number);
      lo = a;
      hi = b ?? (stepS ? 99 : a);
    }
    return v >= lo && v <= hi && (v - lo) % step === 0;
  });
}
export function cronMatches(expr: string, t: number): boolean {
  const e = expr.trim();
  const macro: Record<string, string> = { '@hourly': '0 * * * *', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@weekly': '0 0 * * 0', '@monthly': '0 0 1 * *', '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *' };
  const every = /^@every\s+(\S+)$/.exec(e);
  if (every) return false;
  const f = (macro[e] ?? e).split(/\s+/);
  if (f.length !== 5) return false;
  const d = new Date(t);
  return cronField(f[0], d.getUTCMinutes(), 0) && cronField(f[1], d.getUTCHours(), 0) && cronField(f[2], d.getUTCDate(), 1) && cronField(f[3], d.getUTCMonth() + 1, 1) && cronField(f[4], d.getUTCDay(), 0);
}
export function validCron(expr: string): boolean {
  const e = expr.trim();
  if (/^@(hourly|daily|midnight|weekly|monthly|yearly|annually)$/.test(e) || /^@every\s+\S+$/.test(e)) return true;
  const f = e.split(/\s+/);
  return f.length === 5 && f.every((x) => /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/.test(x));
}
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:T]/g, '').slice(0, 14);

function runSchedules(c: Cluster): void {
  for (const s of c.list('Schedule', NS)) {
    if (!s.status?.phase) {
      c.putStatus(s, validCron(s.spec?.schedule ?? '') ? { phase: 'Enabled' } : { phase: 'FailedValidation', validationErrors: [`invalid schedule: expected exactly 5 fields, found ${String(s.spec?.schedule ?? '').trim().split(/\s+/).length}: [${s.spec?.schedule ?? ''}]`] });
      continue;
    }
    if (s.status.phase !== 'Enabled' || s.spec?.paused) continue;
    const minute = Math.floor(c.now / 60_000) * 60_000;
    const last = s.status.lastBackup ? Date.parse(s.status.lastBackup) : Date.parse(s.metadata.creationTimestamp);
    if (minute <= last || !cronMatches(s.spec.schedule, minute)) continue;
    const name = `${s.metadata.name}-${stamp(minute)}`;
    if (!c.get('Backup', NS, name)) {
      c.create({ apiVersion: 'velero.io/v1', kind: 'Backup', metadata: { name, namespace: NS, labels: { 'velero.io/schedule-name': s.metadata.name, 'velero.io/storage-location': 'default' }, annotations: { 'velero.io/source-cluster-k8s-gitversion': 'v1.37.0', 'velero.io/source-cluster-k8s-major-version': '1', 'velero.io/source-cluster-k8s-minor-version': '37' } }, spec: clone(s.spec.template ?? {}) });
    }
    c.putStatus(s, { ...s.status, lastBackup: iso(minute) });
  }
}

// ── TTL: expired backups go with their data ──

function garbageCollect(c: Cluster): void {
  for (const b of c.list('Backup', NS)) {
    const exp = b.status?.expiration ? Date.parse(b.status.expiration) : 0;
    if (exp && c.now >= exp && ['Completed', 'PartiallyFailed', 'Failed'].includes(b.status.phase)) deleteBackup(c, b);
  }
  for (const req of c.list('DeleteBackupRequest', NS)) {
    if (req.status?.phase === 'Processed') continue;
    const b = c.get('Backup', NS, req.spec?.backupName ?? '');
    if (b) deleteBackup(c, b);
    c.remove('DeleteBackupRequest', NS, req.metadata.name);
  }
}

function deleteBackup(c: Cluster, b: Obj): void {
  const name = b.metadata.name;
  const data = readStore(c, name);
  for (const v of data?.volumes ?? []) {
    const vs = (v as VolumeRecord & { vs?: string }).vs;
    if (vs) c.remove('VolumeSnapshot', v.namespace, vs);
    if (v.method === 'csi' && v.content) {
      c.remove('VolumeSnapshotContent', undefined, v.content);
      delete c.volumeFiles[snapDataKey(v.content)];
    }
  }
  for (const kind of ['PodVolumeBackup', 'DataUpload']) for (const o of c.list(kind, NS)) if (o.metadata.labels?.['velero.io/backup-name'] === name) c.remove(kind, NS, o.metadata.name);
  for (const r of c.list('Restore', NS)) if (r.spec?.backupName === name) c.remove('Restore', NS, r.metadata.name);
  delete c.volumeFiles[storeKey(name)];
  c.remove('Backup', NS, name);
}

/** One tick of the velero server and node-agent. */
export function veleroControllers(c: Cluster): void {
  if (!c.addons || !has(c, 'velero') || !running(c, 'velero')) return;
  if (!c.kinds.byKind('Backup')) return;
  const bsl = c.get('BackupStorageLocation', NS, 'default');
  if (bsl && bsl.status?.phase !== 'Available') c.putStatus(bsl, { phase: 'Available', lastValidationTime: iso(c.now) });
  else if (bsl && c.now - Date.parse(bsl.status.lastValidationTime) >= 60_000) c.putStatus(bsl, { ...bsl.status, lastValidationTime: iso(c.now) });
  runSchedules(c);
  for (const b of c.list('Backup', NS)) {
    const phase = b.status?.phase ?? 'New';
    if (phase === 'New') startBackup(c, b);
    else if (['InProgress', 'WaitingForPluginOperations', 'Finalizing'].includes(phase)) progressBackup(c, b);
  }
  for (const r of c.list('Restore', NS)) {
    const phase = r.status?.phase ?? 'New';
    if (phase === 'New') startRestore(c, r);
    else if (phase === 'InProgress') progressRestore(c, r);
  }
  garbageCollect(c);
}

// ── the CLI ──

const FLAGS: FlagDef[] = [
  { long: 'namespace', short: 'n', value: true },
  { long: 'kubeconfig', value: true },
  { long: 'kubecontext', value: true },
  { long: 'include-namespaces', value: true, multi: true },
  { long: 'exclude-namespaces', value: true, multi: true },
  { long: 'include-resources', value: true, multi: true },
  { long: 'exclude-resources', value: true, multi: true },
  { long: 'default-volumes-to-fs-backup', value: 'optional' },
  { long: 'snapshot-move-data', value: 'optional' },
  { long: 'snapshot-volumes', value: 'optional' },
  { long: 'ttl', value: true },
  { long: 'wait' },
  { long: 'from-backup', value: true },
  { long: 'from-schedule', value: true },
  { long: 'namespace-mappings', value: true, multi: true },
  { long: 'confirm' },
  { long: 'details' },
  { long: 'schedule', value: true },
  { long: 'selector', short: 'l', value: true },
  { long: 'output', short: 'o', value: true },
  { long: 'storage-location', value: true },
  { long: 'all' },
  { long: 'help', short: 'h' },
];

const csv = (p: ReturnType<typeof parseArgs>, k: string): string[] => list(p, k).flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean);
/** pflag's optional boolean: --flag, --flag=true, --flag=false; undefined when absent. */
function optBool(p: ReturnType<typeof parseArgs>, k: string): boolean | undefined {
  const v = p.flags[k];
  if (v === undefined) return undefined;
  if (v === true || v === '' || v === 'true') return true;
  if (v === 'false') return false;
  return Boolean(v);
}

export interface VeleroIO {
  out: string;
  err: string;
  code: number;
}

function table(head: string[], rows: string[][]): string {
  return pad([head.map((h) => h.toUpperCase()), ...rows]);
}

function selectorFlag(s: string | undefined): Obj | undefined {
  if (!s) return undefined;
  const matchLabels: Record<string, string> = {};
  for (const part of s.split(',')) {
    const [k, v] = part.split('=');
    if (k) matchLabels[k.trim()] = (v ?? '').trim();
  }
  return { matchLabels };
}

function backupSpec(p: ReturnType<typeof parseArgs>): Obj {
  const spec: Obj = {};
  const inc = csv(p, 'include-namespaces');
  const exc = csv(p, 'exclude-namespaces');
  if (inc.length) spec.includedNamespaces = inc;
  if (exc.length) spec.excludedNamespaces = exc;
  const incR = csv(p, 'include-resources');
  const excR = csv(p, 'exclude-resources');
  if (incR.length) spec.includedResources = incR;
  if (excR.length) spec.excludedResources = excR;
  const sel = selectorFlag(str(p, 'selector'));
  if (sel) spec.labelSelector = sel;
  const fs = optBool(p, 'default-volumes-to-fs-backup');
  if (fs !== undefined) spec.defaultVolumesToFsBackup = fs;
  const move = optBool(p, 'snapshot-move-data');
  if (move !== undefined) spec.snapshotMoveData = move;
  const snap = optBool(p, 'snapshot-volumes');
  if (snap !== undefined) spec.snapshotVolumes = snap;
  const ttl = str(p, 'ttl');
  spec.ttl = ttl ? goDuration(parseGoDuration(ttl)) : '0s';
  spec.storageLocation = str(p, 'storage-location') ?? '';
  spec.csiSnapshotTimeout = '0s';
  spec.itemOperationTimeout = '0s';
  spec.hooks = {};
  spec.metadata = {};
  return spec;
}

/** Advance virtual time second by second until the object reaches a final phase; one dot per second. */
function waitFor(c: Cluster, kind: string, name: string, done: string[]): { dots: string; phase: string } {
  let dots = '';
  for (let i = 0; i < 600; i++) {
    c.advance(1000);
    dots += '.';
    const phase = c.get(kind, NS, name)?.status?.phase;
    if (phase && done.includes(phase)) return { dots, phase };
  }
  return { dots, phase: c.get(kind, NS, name)?.status?.phase ?? 'New' };
}

const notFound = (kind: string, name: string) => `An error occurred: ${kind}.velero.io "${name}" not found\n`;

function backupGetRows(c: Cluster, backups: Obj[]): string[][] {
  const sorted = backups.slice().sort((a, b) => {
    const re = /-\d{14}$/;
    const ma = re.exec(a.metadata.name);
    const mb = re.exec(b.metadata.name);
    if (!ma || !mb || a.metadata.name.slice(0, ma.index) !== b.metadata.name.slice(0, mb.index)) return a.metadata.name.localeCompare(b.metadata.name);
    return mb[0].localeCompare(ma[0]);
  });
  return sorted.map((b) => {
    const st = b.status ?? {};
    let exp = st.expiration ? Date.parse(st.expiration) : 0;
    if (!exp && st.startTimestamp) exp = Date.parse(st.startTimestamp) + ttlOf(b);
    return [b.metadata.name, b.metadata.deletionTimestamp ? 'Deleting' : (st.phase ?? 'New'), String(st.errors ?? 0), String(st.warnings ?? 0), ts(st.startTimestamp), fromNow(c, exp), b.spec?.storageLocation ?? '', st.queuePosition ? String(st.queuePosition) : '', formatSelector(b.spec?.labelSelector)];
  });
}

/** velero backup describe (pkg/cmd/util/output/backup_describer.go). */
export function describeBackup(c: Cluster, b: Obj, details: boolean): string {
  const st = b.status ?? {};
  const sp = b.spec ?? {};
  const lines: string[] = [];
  const p = (s: string) => lines.push(s);
  p(`Name:\t${b.metadata.name}`);
  p(`Namespace:\t${b.metadata.namespace}`);
  mapLines('Labels', b.metadata.labels, p);
  mapLines('Annotations', b.metadata.annotations, p);
  p('');
  const phase = st.phase ?? 'New';
  p(`Phase:\t${phase}${phase === 'Failed' || phase === 'PartiallyFailed' ? ` (run \`velero backup logs ${b.metadata.name}\` for more information)` : ''}`);
  p('');
  if (st.warnings || st.errors) {
    const errs = readStore(c, b.metadata.name)?.errors ?? [];
    if (st.warnings) p(`Warnings:\t${st.warnings}`);
    if (st.errors) {
      p('');
      p('Errors:');
      p('\tVelero:\t<none>');
      p('\tCluster:\t<none>');
      if (errs.length) {
        p('\tNamespaces:');
        const byNs = new Map<string, string[]>();
        for (const e of errs) {
          const ns = /namespace=([^,)]+)/.exec(e)?.[1] ?? '';
          byNs.set(ns, [...(byNs.get(ns) ?? []), e]);
        }
        for (const [ns, l] of byNs) l.forEach((e, i) => p(`${i ? '\t\t\t' : `\t\t${ns}:\t`}${e}`));
      } else p('\tNamespaces: <none>');
    }
    p('');
  }
  p('Namespaces:');
  p(`\tIncluded:\t${(sp.includedNamespaces ?? []).join(', ') || '*'}`);
  p(`\tExcluded:\t${(sp.excludedNamespaces ?? []).join(', ') || '<none>'}`);
  p('');
  p('Resources:');
  p(`\tIncluded:\t${(sp.includedResources ?? []).join(', ') || '*'}`);
  p(`\tExcluded:\t${(sp.excludedResources ?? []).join(', ') || '<none>'}`);
  p(`\tCluster-scoped:\t${sp.includeClusterResources === undefined ? 'auto' : sp.includeClusterResources ? 'included' : 'excluded'}`);
  p('');
  p(`Label selector:\t${sp.labelSelector ? formatSelector(sp.labelSelector) : '<none>'}`);
  p('');
  p('Or label selector:\t<none>');
  p('');
  p(`Storage Location:\t${sp.storageLocation ?? ''}`);
  p('');
  p(`Velero-Native Snapshot PVs:\t${sp.snapshotVolumes === undefined ? 'auto' : String(sp.snapshotVolumes)}`);
  if (sp.defaultVolumesToFsBackup !== undefined) p(`File System Backup (Default):\t${String(sp.defaultVolumesToFsBackup)}`);
  p(`Snapshot Move Data:\t${sp.snapshotMoveData === undefined ? 'auto' : String(sp.snapshotMoveData)}`);
  p(`Data Mover:\t${sp.datamover || 'velero'}`);
  p('');
  p(`TTL:\t${sp.ttl ?? '0s'}`);
  p('');
  p(`CSISnapshotTimeout:\t${sp.csiSnapshotTimeout ?? '0s'}`);
  p(`ItemOperationTimeout:\t${sp.itemOperationTimeout ?? '0s'}`);
  p('');
  p('Hooks:\t<none>');
  p('');
  p(`Backup Format Version:\t${st.formatVersion ?? ''}`);
  p('');
  p(`Started:\t${st.startTimestamp ? goTime(st.startTimestamp) : '<n/a>'}`);
  p(`Completed:\t${st.completionTimestamp ? goTime(st.completionTimestamp) : '<n/a>'}`);
  p('');
  p(`Expiration:\t${st.expiration ? goTime(st.expiration) : '<nil>'}`);
  p('');
  if (st.progress) {
    if (phase === 'InProgress') {
      p(`Estimated total items to be backed up:\t${st.progress.totalItems ?? 0}`);
      p(`Items backed up so far:\t${st.progress.itemsBackedUp ?? 0}`);
    } else {
      p(`Total items to be backed up:\t${st.progress.totalItems ?? 0}`);
      p(`Items backed up:\t${st.progress.itemsBackedUp ?? 0}`);
    }
    p('');
  }
  if (st.backupItemOperationsAttempted) p(`Backup Item Operations:\t${st.backupItemOperationsCompleted ?? 0} of ${st.backupItemOperationsAttempted} completed successfully, ${st.backupItemOperationsFailed ?? 0} failed (specify --details for more information)`);
  const data = readStore(c, b.metadata.name);
  if (details) {
    if (data && phase !== 'InProgress' && phase !== 'New') {
      p('Resource List:');
      const groups = new Map<string, string[]>();
      for (const o of data.resources) {
        const info = c.kinds.byKind(o.kind);
        const gvk = `${o.apiVersion}/${o.kind}`;
        void info;
        groups.set(gvk, [...(groups.get(gvk) ?? []), o.metadata.namespace ? `${o.metadata.namespace}/${o.metadata.name}` : o.metadata.name]);
      }
      for (const gvk of [...groups.keys()].sort()) p(`\t${gvk}:\n\t\t- ${groups.get(gvk)!.sort().join('\n\t\t- ')}`);
    } else p('Resource List:\t<backup resource list not found>');
    p('');
  }
  p('Backup Volumes:');
  p('\tVelero-Native Snapshots: <none included>');
  p('');
  const csi = (data?.volumes ?? []).filter((v) => v.method === 'csi' || v.method === 'datamover');
  if (!csi.length) p('\tCSI Snapshots: <none included>');
  else {
    p('\tCSI Snapshots:');
    for (const v of csi) {
      p(`\t\t${v.namespace}/${v.pvc}:`);
      if (v.method === 'csi') {
        if (details) {
          const content = v.content ? c.get('VolumeSnapshotContent', undefined, v.content) : undefined;
          p('\t\t\tSnapshot:');
          p(`\t\t\t\tOperation ID: ${v.namespace}/${(v as VolumeRecord & { vs?: string }).vs}/${content?.metadata?.creationTimestamp ?? ''}`);
          p(`\t\t\t\tSnapshot Content Name: ${v.content ?? ''}`);
          p(`\t\t\t\tStorage Snapshot ID: ${content?.status?.snapshotHandle ?? ''}`);
          p(`\t\t\t\tSnapshot Size (bytes): ${content?.status?.restoreSize ?? 0}`);
          p(`\t\t\t\tCSI Driver: ${content?.spec?.driver ?? 'hostpath.csi.k8s.io'}`);
          p('\t\t\t\tResult: succeeded');
        } else p('\t\t\tSnapshot: included, specify --details for more information');
      } else if (details) {
        const du = c.list('DataUpload', NS).find((d) => d.metadata.labels?.['velero.io/backup-name'] === b.metadata.name && d.spec.sourcePVC === v.pvc);
        p('\t\t\tData Movement:');
        p(`\t\t\t\tOperation ID: ${du?.metadata?.labels?.['velero.io/async-operation-id'] ?? ''}`);
        p('\t\t\t\tData Mover: velero');
        p('\t\t\t\tUploader Type: kopia');
        p(`\t\t\t\tMoved data Size (bytes): ${du?.status?.progress?.totalBytes ?? 0}`);
        p('\t\t\t\tResult: succeeded');
      } else p('\t\t\tData Movement: included, specify --details for more information');
    }
  }
  p('');
  const pvbs = c.list('PodVolumeBackup', NS).filter((x) => x.metadata.labels?.['velero.io/backup-name'] === b.metadata.name);
  if (!pvbs.length) p('\tPod Volume Backups: <none included>');
  else {
    p(details ? '\tPod Volume Backups - kopia:' : '\tPod Volume Backups - kopia (specify --details for more information):');
    const phases: [string, string][] = [['Completed', 'Completed'], ['Failed', 'Failed'], ['Canceled', 'Canceled'], ['InProgress', 'In Progress'], ['Canceling', 'Canceling'], ['Prepared', 'Prepared'], ['Accepted', 'Accepted'], ['New', 'New']];
    for (const [ph, label] of phases) {
      const group = pvbs.filter((x) => (x.status?.phase || 'New') === ph);
      if (!group.length) continue;
      if (!details) {
        p(`\t\t${label}:\t${group.length}`);
        continue;
      }
      p(`\t\t${label}:`);
      const byPod = new Map<string, string[]>();
      for (const x of group) {
        const key = `${x.spec.pod.namespace}/${x.spec.pod.name}`;
        const total = x.status?.progress?.totalBytes ?? 0;
        byPod.set(key, [...(byPod.get(key) ?? []), ph === 'Completed' && total > 0 ? `${x.spec.volume} (size: ${total})` : x.spec.volume]);
      }
      for (const key of [...byPod.keys()].sort()) p(`\t\t\t${key}: ${byPod.get(key)!.sort().join(', ')}`);
    }
  }
  return tabwrite(lines.join('\n') + '\n');
}

function mapLines(title: string, m: Obj | undefined, p: (s: string) => void): void {
  const keys = Object.keys(m ?? {}).sort();
  if (!keys.length) return p(`${title}:\t<none>`);
  keys.forEach((k, i) => p(`${i ? '\t' : `${title}:\t`}${k}=${m![k]}`));
}

/** velero restore describe (pkg/cmd/util/output/restore_describer.go). */
export function describeRestore(c: Cluster, r: Obj, details: boolean): string {
  const st = r.status ?? {};
  const sp = r.spec ?? {};
  const lines: string[] = [];
  const p = (s: string) => lines.push(s);
  p(`Name:\t${r.metadata.name}`);
  p(`Namespace:\t${r.metadata.namespace}`);
  mapLines('Labels', r.metadata.labels, p);
  mapLines('Annotations', r.metadata.annotations, p);
  p('');
  const phase = st.phase ?? 'New';
  p(`Phase:\t${phase}${phase === 'Failed' || phase === 'PartiallyFailed' ? ` (run 'velero restore logs ${r.metadata.name}' for more information)` : ''}`);
  if (st.progress) {
    if (phase === 'InProgress') {
      p(`Estimated total items to be restored:\t${st.progress.totalItems ?? 0}`);
      p(`Items restored so far:\t${st.progress.itemsRestored ?? 0}`);
    } else {
      p(`Total items to be restored:\t${st.progress.totalItems ?? 0}`);
      p(`Items restored:\t${st.progress.itemsRestored ?? 0}`);
    }
  }
  p('');
  p(`Started:\t${st.startTimestamp ? goTime(st.startTimestamp) : '<n/a>'}`);
  p(`Completed:\t${st.completionTimestamp ? goTime(st.completionTimestamp) : '<n/a>'}`);
  if ((st.validationErrors ?? []).length) {
    p('');
    lines.push(`Validation errors:${st.validationErrors.map((e: string) => `\t${e}`).join('\n')}`);
  }
  if (st.warnings || st.errors) {
    const w = readResults(c, r.metadata.name);
    if (st.warnings) {
      p('');
      p('Warnings:');
      p('\tVelero:\t<none>');
      p('\tCluster:\t<none>');
      const nss = Object.keys(w).filter((k) => k && w[k].length);
      if (!nss.length) p('\tNamespaces: <none>');
      else {
        p('\tNamespaces:');
        for (const ns of nss) w[ns].forEach((m, i) => p(`${i ? '\t\t\t' : `\t\t${ns}:\t`}${m}`));
      }
    }
    if (st.errors) {
      p('');
      p('Errors:');
      p('\tVelero:\t<none>');
      p('\tCluster:\t<none>');
      const e = readResults(c, r.metadata.name, 'errors');
      const nss = Object.keys(e).filter((k) => e[k].length);
      if (!nss.length) p('\tNamespaces: <none>');
      else {
        p('\tNamespaces:');
        for (const ns of nss) e[ns].forEach((m, i) => p(`${i ? '\t\t\t' : `\t\t${ns}:\t`}${m}`));
      }
    }
  }
  p('');
  p(`Backup:\t${sp.backupName ?? ''}`);
  p('');
  p('Namespaces:');
  const inc = (sp.includedNamespaces ?? []).join(', ');
  p(`\tIncluded:\t${!inc || inc === '*' ? 'all namespaces found in the backup' : inc}`);
  p(`\tExcluded:\t${(sp.excludedNamespaces ?? []).join(', ') || '<none>'}`);
  p('');
  p('Resources:');
  p(`\tIncluded:\t${(sp.includedResources ?? []).join(', ') || '*'}`);
  p(`\tExcluded:\t${(sp.excludedResources ?? []).join(', ') || '<none>'}`);
  p(`\tCluster-scoped:\t${sp.includeClusterResources === undefined ? 'auto' : sp.includeClusterResources ? 'included' : 'excluded'}`);
  p('');
  mapLines('Namespace mappings', sp.namespaceMapping, p);
  p('');
  p(`Label selector:\t${sp.labelSelector ? formatSelector(sp.labelSelector) : '<none>'}`);
  p('');
  p('Or label selector:\t<none>');
  p('');
  p(`Restore PVs:\t${sp.restorePVs === undefined ? 'auto' : String(sp.restorePVs)}`);
  const pvrs = c.list('PodVolumeRestore', NS).filter((x) => x.metadata.labels?.['velero.io/restore-name'] === r.metadata.name);
  if (pvrs.length) {
    p('');
    p(details ? 'kopia Restores:' : 'kopia Restores (specify --details for more information):');
    const phases: [string, string][] = [['Completed', 'Completed'], ['Canceled', 'Canceled'], ['Failed', 'Failed'], ['InProgress', 'In Progress'], ['Prepared', 'Prepared'], ['Accepted', 'Accepted'], ['New', 'New']];
    for (const [ph, label] of phases) {
      const group = pvrs.filter((x) => (x.status?.phase || 'New') === ph);
      if (!group.length) continue;
      if (!details) {
        p(`\t${label}:\t${group.length}`);
        continue;
      }
      p(`\t${label}:`);
      for (const x of group) {
        const total = x.status?.progress?.totalBytes ?? 0;
        p(`\t\t${x.spec.pod.namespace}/${x.spec.pod.name}: ${ph === 'Completed' && total > 0 ? `${x.spec.volume} (size: ${total})` : x.spec.volume}`);
      }
    }
  }
  p('');
  p('Existing Resource Policy: \t<none>');
  p('Existing Volume Data Policy: \t<none>');
  p(`ItemOperationTimeout:\t${sp.itemOperationTimeout ?? '4h0m0s'}`);
  p('');
  p('Preserve Service NodePorts:\tauto');
  p('');
  if (st.restoreItemOperationsAttempted) p(`Restore Item Operations:\t${st.restoreItemOperationsCompleted ?? 0} of ${st.restoreItemOperationsAttempted} completed successfully, ${st.restoreItemOperationsFailed ?? 0} failed (specify --details for more information)`);
  if (details) {
    p('');
    const backup = c.get('Backup', NS, sp.backupName ?? '');
    const data = backup && readStore(c, backup.metadata.name);
    if (data && (phase === 'Completed' || phase === 'PartiallyFailed')) {
      p('Resource List:');
      const groups = new Map<string, string[]>();
      for (const o of data.resources) {
        if (SKIP_KINDS.has(o.kind)) continue;
        const gvk = `${o.apiVersion}/${o.kind}`;
        const ns = mapNs(r, o.metadata.namespace);
        const exists = c.get(o.kind, o.kind === 'Namespace' ? undefined : ns, o.kind === 'Namespace' ? mapNs(r, o.metadata.name)! : o.metadata.name);
        groups.set(gvk, [...(groups.get(gvk) ?? []), `${ns ? `${ns}/` : ''}${o.metadata.name}(${exists && exists.metadata.labels?.['velero.io/restore-name'] === r.metadata.name ? 'created' : exists ? 'skipped' : 'skipped'})`]);
      }
      for (const gvk of [...groups.keys()].sort()) p(`\t${gvk}:\n\t\t- ${groups.get(gvk)!.sort().join('\n\t\t- ')}`);
    } else p('Resource List:\t<restore resource list not found>');
  }
  return tabwrite(lines.join('\n') + '\n');
}

function createBackup(c: Cluster, name: string, spec: Obj, labels: Obj = {}): void {
  c.create({ apiVersion: 'velero.io/v1', kind: 'Backup', metadata: { name, namespace: NS, labels, annotations: { 'velero.io/resource-timeout': '10m0s', 'velero.io/source-cluster-k8s-gitversion': 'v1.37.0', 'velero.io/source-cluster-k8s-major-version': '1', 'velero.io/source-cluster-k8s-minor-version': '37' } }, spec });
}

/** Runs one velero command line (argv without "velero") against the cluster. */
export function runVelero(c: Cluster, argv: string[]): VeleroIO {
  let out = '';
  let err = '';
  const p = parseArgs(argv, FLAGS);
  const [noun, verb, ...names] = p.args;
  const fail = (msg: string, code = 1): VeleroIO => ({ out, err: err + msg, code });
  if (p.error) return fail(`Error: ${p.error}\n`);
  if (!noun) return { out: 'Velero is a tool for managing disaster recovery, specifically for Kubernetes\ncluster resources. It provides a simple, configurable, and operationally robust\nway to back up your application state and associated data.\n\nUsage:\n  velero [command]\n', err: '', code: 0 };
  try {
    c.reachable();
  } catch (e) {
    return fail(`An error occurred: ${(e as Error).message}\n`);
  }
  if (!c.kinds.byKind('Backup')) return fail('An error occurred: no matches for kind "Backup" in version "velero.io/v1"\n');
  const wait = bool(p, 'wait');
  switch (`${noun} ${verb ?? ''}`.trim()) {
    case 'backup create': {
      const name = names[0];
      if (!name && !str(p, 'from-schedule')) return fail('Error: accepts 1 arg(s), received 0\n');
      if (str(p, 'from-schedule')) {
        const s = c.get('Schedule', NS, str(p, 'from-schedule')!);
        if (!s) return fail(notFound('schedules', str(p, 'from-schedule')!));
        out += 'Creating backup from schedule, all other filters are ignored.\n';
        const bn = name ?? `${s.metadata.name}-${stamp(c.now)}`;
        createBackup(c, bn, clone(s.spec.template ?? {}), { 'velero.io/schedule-name': s.metadata.name });
        return finishCreate(c, bn, wait, out);
      }
      if (c.get('Backup', NS, name)) return fail(`An error occurred: backups.velero.io "${name}" already exists\n`);
      createBackup(c, name, backupSpec(p));
      return finishCreate(c, name, wait, out);
    }
    case 'backup get': {
      const list = c.list('Backup', NS).filter((b) => !names.length || names.includes(b.metadata.name));
      for (const n of names) if (!list.some((b) => b.metadata.name === n)) return fail(notFound('backups', n));
      if (!list.length) return { out: '', err: '', code: 0 };
      return { out: table(['Name', 'Status', 'Errors', 'Warnings', 'Created', 'Expires', 'Storage Location', 'Queue Position', 'Selector'], backupGetRows(c, list)), err: '', code: 0 };
    }
    case 'backup describe': {
      const list = names.length ? names.map((n) => c.get('Backup', NS, n)) : c.list('Backup', NS);
      const missing = names.find((_n, i) => !list[i]);
      if (missing) return fail(notFound('backups', missing));
      return { out: (list as Obj[]).map((b) => describeBackup(c, b, bool(p, 'details'))).join('\n\n'), err: '', code: 0 };
    }
    case 'backup logs': {
      const b = c.get('Backup', NS, names[0] ?? '');
      if (!b) return fail(notFound('backups', names[0] ?? ''));
      if (!['Completed', 'PartiallyFailed', 'Failed'].includes(b.status?.phase)) return fail(`Logs for backup "${b.metadata.name}" are not available until it's finished processing. Please wait until the backup has a phase of Completed or Failed and try again.\n`);
      const data = readStore(c, b.metadata.name);
      const t = b.status.startTimestamp;
      return { out: (data?.log ?? []).map((l) => `time="${t}" ${l}`).join('\n') + '\n', err: '', code: 0 };
    }
    case 'backup delete': {
      if (!names.length && !bool(p, 'all')) return fail('Error: at least one of --all, a name, or --selector must be specified\n');
      if (!bool(p, 'confirm')) return fail('Are you sure you want to continue (Y/N)? Cancelled.\n');
      const list = bool(p, 'all') ? c.list('Backup', NS) : names.map((n) => c.get('Backup', NS, n)).filter(Boolean) as Obj[];
      const missing = names.filter((n) => !c.get('Backup', NS, n));
      if (!list.length && !missing.length) return { out: 'No backups found\n', err: '', code: 0 };
      for (const b of list) {
        c.create({ apiVersion: 'velero.io/v1', kind: 'DeleteBackupRequest', metadata: { generateName: `${b.metadata.name}-`, namespace: NS, labels: { 'velero.io/backup-name': b.metadata.name, 'velero.io/backup-uid': b.metadata.uid } }, spec: { backupName: b.metadata.name } });
        out += `Request to delete backup "${b.metadata.name}" submitted successfully.\nThe backup will be fully deleted after all associated data (disk snapshots, backup files, restores) are removed.\n`;
      }
      if (missing.length) err += `An error occurred: ${missing.map((n) => `backups.velero.io "${n}" not found`).join('; ')}\n`;
      return { out, err, code: missing.length ? 1 : 0 };
    }
    case 'restore create': {
      const from = str(p, 'from-backup');
      const fromSchedule = str(p, 'from-schedule');
      if (!from && !fromSchedule) return fail('An error occurred: either a backup or schedule must be specified, but not both\n');
      let backupName = from;
      if (fromSchedule) {
        const latest = c.list('Backup', NS).filter((b) => b.metadata.labels?.['velero.io/schedule-name'] === fromSchedule && b.status?.phase === 'Completed').sort((a, b) => Date.parse(b.status.startTimestamp) - Date.parse(a.status.startTimestamp))[0];
        if (!latest) return fail(`An error occurred: No backups found for the schedule ${fromSchedule}\n`);
        backupName = latest.metadata.name;
      }
      if (!c.get('Backup', NS, backupName!)) return fail(notFound('backups', backupName!));
      const name = names[0] ?? `${fromSchedule ?? from}-${stamp(c.now)}`;
      if (c.get('Restore', NS, name)) return fail(`An error occurred: restores.velero.io "${name}" already exists\n`);
      const mapping: Record<string, string> = {};
      for (const pair of csv(p, 'namespace-mappings')) {
        const [a, b] = pair.split(':');
        if (!a || !b) return fail(`Error: invalid argument "${pair}" for "--namespace-mappings" flag: syntax error: expected <key>:<value>\n`);
        mapping[a] = b;
      }
      const spec: Obj = { backupName, excludedResources: ['nodes', 'events', 'events.events.k8s.io', 'backups.velero.io', 'restores.velero.io', 'resticrepositories.velero.io', 'csinodes.storage.k8s.io', 'volumeattachments.storage.k8s.io', 'backuprepositories.velero.io'], hooks: {}, itemOperationTimeout: '4h0m0s', uploaderConfig: {} };
      const inc = csv(p, 'include-namespaces');
      if (inc.length) spec.includedNamespaces = inc;
      const exc = csv(p, 'exclude-namespaces');
      if (exc.length) spec.excludedNamespaces = exc;
      if (Object.keys(mapping).length) spec.namespaceMapping = mapping;
      if (fromSchedule) spec.scheduleName = fromSchedule;
      c.create({ apiVersion: 'velero.io/v1', kind: 'Restore', metadata: { name, namespace: NS }, spec });
      out += `Restore request "${name}" submitted successfully.\n`;
      if (wait) {
        out += 'Waiting for restore to complete. You may safely press ctrl-c to stop waiting - your restore will continue in the background.\n';
        const r = waitFor(c, 'Restore', name, ['Completed', 'PartiallyFailed', 'Failed', 'FailedValidation']);
        out += `${r.dots}\nRestore completed with status: ${r.phase}. You may check for more information using the commands \`velero restore describe ${name}\` and \`velero restore logs ${name}\`.\n`;
        return { out, err, code: 0 };
      }
      out += `Run \`velero restore describe ${name}\` or \`velero restore logs ${name}\` for more details.\n`;
      return { out, err, code: 0 };
    }
    case 'restore get': {
      const list = c.list('Restore', NS).filter((r) => !names.length || names.includes(r.metadata.name));
      if (!list.length) return { out: '', err: '', code: 0 };
      const rows = list.map((r) => [r.metadata.name, r.spec?.backupName ?? '', r.status?.phase ?? 'New', ts(r.status?.startTimestamp), ts(r.status?.completionTimestamp), String(r.status?.errors ?? 0), String(r.status?.warnings ?? 0), goTime(r.metadata.creationTimestamp), formatSelector(r.spec?.labelSelector)]);
      return { out: table(['Name', 'Backup', 'Status', 'Started', 'Completed', 'Errors', 'Warnings', 'Created', 'Selector'], rows), err: '', code: 0 };
    }
    case 'restore describe': {
      const list = names.length ? names.map((n) => c.get('Restore', NS, n)) : c.list('Restore', NS);
      const missing = names.find((_n, i) => !list[i]);
      if (missing) return fail(notFound('restores', missing));
      return { out: (list as Obj[]).map((r) => describeRestore(c, r, bool(p, 'details'))).join('\n\n'), err: '', code: 0 };
    }
    case 'schedule create': {
      const name = names[0];
      if (!name) return fail('Error: accepts 1 arg(s), received 0\n');
      const cron = str(p, 'schedule');
      if (!cron) return fail('Error: required flag(s) "schedule" not set\n');
      if (c.get('Schedule', NS, name)) return fail(`An error occurred: schedules.velero.io "${name}" already exists\n`);
      const template = backupSpec(p);
      c.create({ apiVersion: 'velero.io/v1', kind: 'Schedule', metadata: { name, namespace: NS }, spec: { schedule: cron, template, useOwnerReferencesInBackup: false } });
      return { out: `Schedule "${name}" created successfully.\n`, err: '', code: 0 };
    }
    case 'schedule get': {
      const list = c.list('Schedule', NS).filter((s) => !names.length || names.includes(s.metadata.name));
      if (!list.length) return { out: '', err: '', code: 0 };
      const rows = list.map((s) => [s.metadata.name, s.status?.phase ?? 'New', goTime(s.metadata.creationTimestamp), s.spec?.schedule ?? '', goDuration(parseGoDuration(s.spec?.template?.ttl ?? '0s')), fromNow(c, s.status?.lastBackup ? Date.parse(s.status.lastBackup) : 0), formatSelector(s.spec?.template?.labelSelector), String(!!s.spec?.paused)]);
      return { out: table(['Name', 'Status', 'Created', 'Schedule', 'Backup TTL', 'Last Backup', 'Selector', 'Paused'], rows), err: '', code: 0 };
    }
    case 'schedule delete': {
      if (!bool(p, 'confirm')) return fail('Are you sure you want to continue (Y/N)? Cancelled.\n');
      for (const n of names) {
        if (!c.get('Schedule', NS, n)) return fail(notFound('schedules', n));
        c.remove('Schedule', NS, n);
        out += `Schedule deleted: ${n}\n`;
      }
      return { out, err: '', code: 0 };
    }
    case 'backup-location get': {
      const list = c.list('BackupStorageLocation', NS).filter((x) => !names.length || names.includes(x.metadata.name));
      const rows = list.map((l) => [l.metadata.name, l.spec?.provider ?? '', l.spec?.objectStorage?.bucket + (l.spec?.objectStorage?.prefix ? `/${l.spec.objectStorage.prefix}` : ''), l.status?.phase ?? 'Unknown', l.status?.lastValidationTime ? goTime(l.status.lastValidationTime) : 'Unknown', l.spec?.accessMode ?? 'ReadWrite', l.spec?.default ? 'true' : '']);
      return { out: table(['Name', 'Provider', 'Bucket/Prefix', 'Phase', 'Last Validated', 'Access Mode', 'Default'], rows), err: '', code: 0 };
    }
  }
  return fail(`Error: unknown command "${[noun, verb].filter(Boolean).join(' ')}" for "velero"\nRun 'velero --help' for usage.\n`);
}

function finishCreate(c: Cluster, name: string, wait: boolean, out: string): VeleroIO {
  out += `Backup request "${name}" submitted successfully.\n`;
  if (wait) {
    out += 'Waiting for backup to complete. You may safely press ctrl-c to stop waiting - your backup will continue in the background.\n';
    const r = waitFor(c, 'Backup', name, ['Completed', 'PartiallyFailed', 'Failed', 'FailedValidation']);
    out += `${r.dots}\nBackup completed with status: ${r.phase}. You may check for more information using the commands \`velero backup describe ${name}\` and \`velero backup logs ${name}\`.\n`;
    return { out, err: '', code: 0 };
  }
  out += `Run \`velero backup describe ${name}\` or \`velero backup logs ${name}\` for more details.\n`;
  return { out, err: '', code: 0 };
}

export function veleroCommand(): ShellCommand {
  return {
    name: 'velero',
    summary: bi('Резервные копии и восстановление ресурсов и томов Kubernetes', 'Backs up and restores Kubernetes resources and volumes'),
    async run(ctx) {
      const r = runVelero(clusterOf(ctx.machine), ctx.argv.slice(1));
      if (r.out) ctx.out(r.out);
      if (r.err) ctx.err(r.err);
      return r.code;
    },
    complete(args) {
      if (args.length <= 1) return ['backup', 'restore', 'schedule', 'backup-location'];
      if (args.length === 2) return args[0] === 'backup' ? ['create', 'get', 'describe', 'logs', 'delete'] : args[0] === 'restore' ? ['create', 'get', 'describe'] : args[0] === 'schedule' ? ['create', 'get', 'delete'] : ['get'];
      return [];
    },
  };
}

/** YAML of a backup's stored resources (for tests and the bucket view). */
export const backupContents = (c: Cluster, backup: string): string => YAML.stringify(readStore(c, backup)?.resources ?? []);
