// The Velero strategy of Cozystack v1.8.0 for VMInstance and VMDisk, and the
// part of Velero v1.18.4 it drives. Sources, all at those tags:
//   cozystack internal/backupcontroller/velerostrategy_controller.go
//     (reconcileVelero, createVeleroBackup, createBackupResource,
//     reconcileVeleroRestore, prepareForRestore, renamePVC, createVeleroRestore,
//     createResourceModifiersConfigMap, preparedRestoreLeftovers),
//   backupjob_controller.go and restorejob_controller.go (markBackupJobFailed,
//     markRestoreJobFailed, the StrategyNotReady condition, the finalizer),
//   cmd/backupstrategy-controller/main.go (event sources backup-controller and
//     restore-controller),
//   packages/system/backupstrategy-controller/templates/strategy-velero-*.yaml
//     and velero-bsl.yaml (the default strategies and BackupStorageLocation);
//   velero pkg/controller/backup_controller.go (validation messages),
//   restore_controller.go and pkg/restore/restore.go (resetMetadata,
//     restore labels, the update policy, additional items bypassing label
//     selectors, a damaged archive ending PartiallyFailed), and
//   kubevirt-velero-plugin (a VirtualMachine brings its DataVolumes and PVCs
//     as additional items; launcher pods and VMIs owned by a VM are skipped).
// Velero's data mover is not emulated byte for byte: the CirrOS guest has no
// writable disk, so a restored PVC is a new claim, and guest state registered
// through registerVMBackupData travels with the backup.
import { parse, stringify } from 'yaml';
import { apiPath, now, setCondition, type Kube, type Obj } from '../client';
import { s3store } from '../apps/s3store';
import { readArchive, resourceArchive } from './backup-archive';

export const VELERO_NS = 'cozy-velero';
const GROUP = 'backups.cozystack.io/v1alpha1';
const STRATEGY = 'strategy.backups.cozystack.io/v1alpha1';
const VELERO = 'velero.io/v1';
const HR = 'helm.toolkit.fluxcd.io/v2';
const KV = 'kubevirt.io/v1';
const CDI = 'cdi.kubevirt.io/v1beta1';
const APPS = 'apps.cozystack.io/v1alpha1';
const OWNED_NAME = 'backups.cozystack.io/owned-by.BackupJobName';
const OWNED_NS = 'backups.cozystack.io/owned-by.BackupJobNamespace';
const UNDERLYING = 'backups.cozystack.io/underlying-resources';
const BACKUP_NAME_KEY = 'velero.io/backup-name';
const BACKUP_NS_KEY = 'velero.io/backup-namespace';
const RECLAIM = 'backups.cozystack.io/original-reclaim-policy';
const ORIG_UID = 'backups.cozystack.io/restore-job-uid';
const PREPARATION = 'PreparationStarted';
const APP_KIND = 'apps.cozystack.io/application.kind';
const APP_NAME = 'apps.cozystack.io/application.name';
const PLURALS: Record<string, string> = { VMInstance: 'vminstances', VMDisk: 'vmdisks' };

/** The resources the default VM strategies name, in Velero's restore priority (PVCs, Secrets and ConfigMaps first). */
const RESOURCES: [string, string, string][] = [
  ['persistentvolumeclaims', 'v1', 'persistentvolumeclaims'],
  ['secrets', 'v1', 'secrets'],
  ['configmaps', 'v1', 'configmaps'],
  ['pods', 'v1', 'pods'],
  ['controllerrevisions.apps', 'apps/v1', 'controllerrevisions'],
  ['datavolumes.cdi.kubevirt.io', CDI, 'datavolumes'],
  ['helmreleases.helm.toolkit.fluxcd.io', HR, 'helmreleases'],
  ['virtualmachines.kubevirt.io', KV, 'virtualmachines'],
  ['virtualmachineinstances.kubevirt.io', KV, 'virtualmachineinstances'],
];
const resource = (gr: string) => RESOURCES.find(([name]) => name === gr);

export interface VMGuestData {
  save(namespace: string, application: Obj): Promise<unknown>;
  load(namespace: string, target: Obj, data: unknown): Promise<void>;
  matches(namespace: string, target: Obj, data: unknown): Promise<boolean>;
}

/** Bookkeeping kept with the platform snapshot: what the data mover carries besides the archive. */
export interface VeleroState {
  /** Velero Backup name → the application, its spec at backup time and the guest state. */
  copies: Map<string, { kind: string; namespace: string; name: string; spec: Obj; guestData?: unknown }>;
  /** RestoreJob namespace/name → provenance for facts. */
  restores: Map<string, { source: string; target: string; dataMatched: boolean }>;
}
export const veleroState: VeleroState = { copies: new Map(), restores: new Map() };

// ── helpers ──

/** text/template over JSON, as cozystack's template.Template does for strategy specs: `{{ .Application.metadata.name }}`. */
export function goTemplate<T>(value: T, data: Obj): T {
  const text = JSON.stringify(value).replace(/{{\s*\.([A-Za-z0-9_.]+)\s*}}/g, (_, path: string) => {
    let v: unknown = data;
    for (const key of path.split('.')) v = (v as Obj | undefined)?.[key];
    return v === undefined || v === null ? '<no value>' : String(v);
  });
  return JSON.parse(text);
}

export function selects(selector: Obj | undefined, labels: Record<string, string> = {}): boolean {
  if (!selector) return true;
  for (const [k, v] of Object.entries(selector.matchLabels ?? {})) if (labels[k] !== v) return false;
  for (const e of selector.matchExpressions ?? []) {
    const has = Object.prototype.hasOwnProperty.call(labels, e.key);
    if (e.operator === 'In' && !(has && e.values.includes(labels[e.key]))) return false;
    if (e.operator === 'NotIn' && has && e.values.includes(labels[e.key])) return false;
    if (e.operator === 'Exists' && !has) return false;
    if (e.operator === 'DoesNotExist' && has) return false;
  }
  return true;
}
const labelScope = (spec: Obj, labels?: Record<string, string>) => spec.labelSelector ? selects(spec.labelSelector, labels) : spec.orLabelSelectors?.length ? spec.orLabelSelectors.some((s: Obj) => selects(s, labels)) : true;
const resourceScope = (spec: Obj, gr: string) => {
  const included: string[] = spec.includedResources ?? [];
  return (!included.length || included.includes('*') || included.includes(gr)) && !(spec.excludedResources ?? []).includes(gr);
};
const sha4 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 4);
const isTerminal = (phase?: string) => phase === 'Succeeded' || phase === 'Failed';
/** JSON merge patch that turns `from` into `to` (RFC 7386), as Velero's update policy computes it. */
function mergeDiff(from: Obj | undefined, to: Obj | undefined): Obj | null | undefined {
  if (JSON.stringify(from) === JSON.stringify(to)) return undefined;
  if (!to || typeof to !== 'object' || Array.isArray(to) || !from || typeof from !== 'object' || Array.isArray(from)) return to ?? null;
  const patch: Obj = {};
  for (const k of new Set([...Object.keys(from), ...Object.keys(to)])) {
    if (!(k in to)) patch[k] = null;
    else {
      const d = mergeDiff(from[k], to[k]);
      if (d !== undefined) patch[k] = d;
    }
  }
  return patch;
}
function applyMerge(target: Obj, patch: Obj): Obj {
  const out: Obj = { ...target };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete out[k];
    else if (typeof v === 'object' && !Array.isArray(v) && typeof out[k] === 'object' && out[k] && !Array.isArray(out[k])) out[k] = applyMerge(out[k], v);
    else out[k] = v;
  }
  return out;
}

export interface VeleroDriver {
  backupJob(j: Obj, strategyRef: Obj, parameters: Obj): Promise<void>;
  restoreJob(j: Obj, backup: Obj): Promise<void>;
  /** The Velero server and its BackupStorageLocation controller: one pass over cozy-velero. */
  server(): Promise<void>;
  /** The RestoreJob finalizer's cleanup: resource modifier ConfigMaps owned by the job. */
  cleanup(j: Obj): Promise<void>;
  /**
   * backup_controller.go cleanupVeleroBackup: a Backup going away takes its Velero
   * backup with it. The controller files a DeleteBackupRequest, and Velero deletes
   * the archive in the bucket and the velero.io Backup (golden 12: after the tenant
   * acme was deleted, «no velero backups of acme left»).
   */
  deleteBackup(ns: string, name: string): Promise<void>;
}

export function veleroDriver(kube: Kube, log: (s: string) => void, guest: () => VMGuestData | undefined): VeleroDriver {
  const list = async (version: string, plural: string, ns?: string, selector?: string): Promise<Obj[]> =>
    (await kube.getOr(`${apiPath(version, plural, ns)}${selector ? `?labelSelector=${encodeURIComponent(selector)}` : ''}`))?.items ?? [];
  const owned = (j: Obj) => `${OWNED_NAME}=${j.metadata.name},${OWNED_NS}=${j.metadata.namespace}`;
  const status = (version: string, plural: string, o: Obj, patch: Obj) =>
    // Velero 1.18's Backup and Restore CRDs have no status subresource.
    kube.merge(apiPath(version, plural, o.metadata.namespace, o.metadata.name, version === VELERO ? undefined : 'status'), { status: patch });

  /** client-go's EventRecorder: a repeated event bumps the count of the one already recorded. */
  const event = async (o: Obj, type: 'Normal' | 'Warning', reason: string, message: string, component: string) => {
    const ns = o.metadata.namespace;
    const at = now();
    const same = (await list('v1', 'events', ns)).find((e) => e.involvedObject?.uid === o.metadata.uid && e.reason === reason && e.message === message && e.type === type);
    if (same) {
      await kube.merge(apiPath('v1', 'events', ns, same.metadata.name), { count: (same.count ?? 1) + 1, lastTimestamp: at }).catch(() => {});
      return;
    }
    await kube.create(apiPath('v1', 'events', ns), {
      apiVersion: 'v1', kind: 'Event',
      metadata: { name: `${o.metadata.name}.${(Date.now() * 1_000_000 + Math.floor(Math.random() * 1_000_000)).toString(16)}`, namespace: ns },
      involvedObject: { apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, namespace: ns, uid: o.metadata.uid, resourceVersion: o.metadata.resourceVersion },
      type, reason, message, source: { component }, reportingComponent: component, reportingInstance: '', firstTimestamp: at, lastTimestamp: at, count: 1,
    }).catch(() => {});
  };
  const backupEvent = (j: Obj, type: 'Normal' | 'Warning', reason: string, message: string) => event(j, type, reason, message, 'backup-controller');
  const restoreEvent = (j: Obj, type: 'Normal' | 'Warning', reason: string, message: string) => event(j, type, reason, message, 'restore-controller');

  // ── BackupJob (reconcileVelero) ──

  const failBackupJob = async (j: Obj, message: string) => {
    await status(GROUP, 'backupjobs', j, { phase: 'Failed', completedAt: now(), message, conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'BackupFailed', message }) });
  };

  /** collectUnderlyingResources: a VMDisk is its own disk; a VMInstance lists spec.disks and the launcher pod's OVN address. */
  const underlying = async (app: Obj, kind: string, ns: string): Promise<Obj | undefined> => {
    if (kind === 'VMDisk') return { dataVolumes: [{ dataVolumeName: `vm-disk-${app.metadata.name}`, applicationName: app.metadata.name }] };
    if (kind !== 'VMInstance') return undefined;
    const dataVolumes = (app.spec?.disks ?? []).filter((d: Obj) => typeof d?.name === 'string' && d.name).map((d: Obj) => ({ dataVolumeName: `vm-disk-${d.name}`, applicationName: d.name }));
    const pod = (await list('v1', 'pods', ns, `vm.kubevirt.io/name=vm-instance-${app.metadata.name}`))[0];
    const ip = pod?.metadata?.annotations?.['ovn.kubernetes.io/ip_address'] ?? '';
    const mac = pod?.metadata?.annotations?.['ovn.kubernetes.io/mac_address'] ?? '';
    if (!dataVolumes.length && !ip && !mac) return undefined;
    return { ...(dataVolumes.length ? { dataVolumes } : {}), ...(ip ? { ip } : {}), ...(mac ? { mac } : {}) };
  };

  const createVeleroBackup = async (j: Obj, strategy: Obj, parameters: Obj) => {
    const ref = j.spec.applicationRef;
    const plural = PLURALS[ref.kind];
    const app = await kube.getOr(apiPath(APPS, plural, j.metadata.namespace, ref.name));
    if (!app) throw new Error(`${plural}.apps.cozystack.io "${ref.name}" not found`);
    const ur = await underlying(app, ref.kind, j.metadata.namespace);
    const spec = goTemplate(strategy.spec?.template?.spec ?? {}, { Application: app, Parameters: parameters });
    // A VMInstance's VMDisk HelmReleases join through extra OR selectors.
    if (ref.kind === 'VMInstance') for (const dv of ur?.dataVolumes ?? []) spec.orLabelSelectors = [...(spec.orLabelSelectors ?? []), { matchLabels: { [APP_KIND]: 'VMDisk', [APP_NAME]: dv.applicationName } }];
    const generateName = `${j.metadata.namespace}.${j.metadata.name}-`;
    await kube.ensure(apiPath('v1', 'namespaces'), { apiVersion: 'v1', kind: 'Namespace', metadata: { name: VELERO_NS } });
    try {
      await kube.create(apiPath(VELERO, 'backups', VELERO_NS), { apiVersion: VELERO, kind: 'Backup', metadata: { generateName, namespace: VELERO_NS, labels: { [OWNED_NAME]: j.metadata.name, [OWNED_NS]: j.metadata.namespace }, annotations: ur ? { [UNDERLYING]: JSON.stringify(ur) } : {} }, spec });
    } catch (e) {
      await backupEvent(j, 'Warning', 'VeleroBackupCreationFailed', `Failed to create Velero Backup ${VELERO_NS}/${generateName}: ${(e as Error).message}`);
      throw e;
    }
    // The controller prints GenerateName here, not the name the API server gave.
    await backupEvent(j, 'Normal', 'VeleroBackupCreated', `Created Velero Backup ${VELERO_NS}/${generateName}`);
  };

  const backupFailure = (vb: Obj) => {
    let message = `Velero Backup failed with phase ${vb.status?.phase}`;
    if (vb.status?.failureReason?.trim()) message += `: ${vb.status.failureReason.trim()}`;
    if (vb.status?.validationErrors?.length) message += `; validation: [${vb.status.validationErrors.join(' ')}]`;
    return message;
  };

  const backupJob = async (j: Obj, strategyRef: Obj, parameters: Obj) => {
    if (isTerminal(j.status?.phase)) return;
    if (!j.status?.startedAt) j = await status(GROUP, 'backupjobs', j, { startedAt: now() });
    const strategy = await kube.getOr(apiPath(STRATEGY, 'veleroes', undefined, strategyRef.name));
    if (!strategy) {
      const message = `Strategy "${strategyRef.name}" referenced by BackupClass "${j.spec.backupClassName}" is not yet provisioned; the platform may still be initialising backup storage`;
      if (j.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.message !== message) await status(GROUP, 'backupjobs', j, { conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'StrategyNotReady', message }) });
      return;
    }
    const backups = await list(VELERO, 'backups', VELERO_NS, owned(j));
    if (!backups.length) {
      try { await createVeleroBackup(j, strategy, parameters); }
      catch (e) { await failBackupJob(j, `failed to create Velero Backup: ${(e as Error).message}`); return; }
      if (j.status?.phase !== 'Running') await status(GROUP, 'backupjobs', j, { phase: 'Running' });
      return;
    }
    if (backups.length > 1) { await failBackupJob(j, `more than one Velero Backup references this BackupJob: ${backups.map((b) => b.metadata.name).sort().join(', ')}`); return; }
    const vb = backups[0];
    if (j.status?.phase !== 'Running') j = await status(GROUP, 'backupjobs', j, { phase: 'Running' });
    const phase = vb.status?.phase ?? '';
    if (phase === 'Completed') {
      if (j.status?.backupRef) return;
      const ref = { ...j.spec.applicationRef, apiGroup: j.spec.applicationRef.apiGroup ?? 'apps.cozystack.io' };
      const ur = vb.metadata.annotations?.[UNDERLYING];
      try {
        await kube.create(apiPath(GROUP, 'backups', j.metadata.namespace), {
          apiVersion: GROUP, kind: 'Backup', metadata: { name: j.metadata.name, namespace: j.metadata.namespace },
          spec: { applicationRef: ref, strategyRef, takenAt: vb.status?.startTimestamp ?? vb.metadata.creationTimestamp ?? now(), driverMetadata: { [BACKUP_NAME_KEY]: vb.metadata.name, [BACKUP_NS_KEY]: VELERO_NS }, ...(j.spec.planRef ? { planRef: j.spec.planRef } : {}) },
          status: { phase: 'Ready', artifact: { uri: `velero://${VELERO_NS}/${vb.metadata.name}` }, ...(ur ? { underlyingResources: JSON.parse(ur) } : {}) },
        });
      } catch (e) { await failBackupJob(j, `failed to create Backup resource: ${(e as Error).message}`); return; }
      await status(GROUP, 'backupjobs', j, { backupRef: { name: j.metadata.name }, completedAt: now(), phase: 'Succeeded' });
      return;
    }
    if (['Failed', 'PartiallyFailed', 'FailedValidation'].includes(phase)) await failBackupJob(j, backupFailure(vb));
  };

  // ── RestoreJob (reconcileVeleroRestore) ──

  const failRestoreJob = async (j: Obj, message: string, reason = 'RestoreFailed') => {
    await status(GROUP, 'restorejobs', j, { phase: 'Failed', completedAt: now(), message, conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason, message }) });
  };
  const failPreparedRestoreJob = async (j: Obj, message: string) => {
    await restoreEvent(j, 'Warning', 'RestoreFailed', message);
    await failRestoreJob(j, message);
  };
  const cleanup = async (j: Obj) => {
    for (const cm of await list('v1', 'configmaps', VELERO_NS, owned(j))) await kube.del(apiPath('v1', 'configmaps', VELERO_NS, cm.metadata.name));
  };

  interface Target { namespace: string; appName: string; appKind: string; isCopy: boolean; isRenamed: boolean }
  interface Options { targetNamespace?: string; failIfTargetExists?: boolean; keepOriginalPVC?: boolean; keepOriginalIpAndMac?: boolean }
  const disksOf = (b: Obj, ur: Obj | undefined): { dataVolumeName: string; applicationName: string }[] | undefined => {
    const own = ur && (ur.dataVolumes?.length || ur.ip || ur.mac) ? ur : undefined;
    if (own) return own.dataVolumes ?? [];
    if (b.spec.applicationRef.kind !== 'VMDisk') return undefined;
    return [{ dataVolumeName: `vm-disk-${b.spec.applicationRef.name}`, applicationName: b.spec.applicationRef.name }];
  };

  const leftovers = async (j: Obj, b: Obj, ur: Obj | undefined, target: Target, opts: Options) => {
    if (target.isCopy) return '';
    const disks = disksOf(b, ur);
    let hrs: string[] = b.spec.applicationRef.kind === 'VMInstance' ? [`vm-instance-${b.spec.applicationRef.name}`] : [];
    let kept: string[] = [];
    const hash = await sha4(j.metadata.name);
    for (const dv of disks ?? []) {
      hrs.push(dv.dataVolumeName);
      if (opts.keepOriginalPVC !== false) kept.push(`${dv.dataVolumeName}-orig-${hash}`);
    }
    const suspended = await Promise.all(hrs.map(async (n) => (await kube.getOr(apiPath(HR, 'helmreleases', target.namespace, n)))?.spec?.suspend === true));
    hrs = hrs.filter((_, i) => suspended[i]);
    const exists = await Promise.all(kept.map(async (n) => !!await kube.getOr(apiPath('v1', 'persistentvolumeclaims', target.namespace, n))));
    kept = kept.filter((_, i) => exists[i]);
    if (!hrs.length && !kept.length) return '';
    const parts = [...(hrs.length ? [`suspended HelmRelease ${hrs.join(', ')}`] : []), ...(kept.length ? [`kept the original data in PVC ${kept.join(', ')}`] : [])];
    return `; preparation ${parts.join(' and ')}; if Velero restored the HelmRelease it is resumed and the disk may have been recreated, so check what the disk holds before relying on it`;
  };

  /** pod/<pod> (PVC <claim>) for running pods and for pods being deleted that mount one of the claims. */
  const podsMounting = async (ns: string, claims: string[]) => {
    const inUse: string[] = [], leaving: string[] = [];
    for (const pod of await list('v1', 'pods', ns)) {
      if (pod.status?.phase === 'Succeeded' || pod.status?.phase === 'Failed') continue;
      for (const v of pod.spec?.volumes ?? []) {
        const claim = v.persistentVolumeClaim?.claimName;
        if (!claim || !claims.includes(claim)) continue;
        (pod.metadata.deletionTimestamp ? leaving : inUse).push(`pod/${pod.metadata.name} (PVC ${claim})`);
      }
    }
    return { inUse: inUse.sort(), leaving: leaving.sort() };
  };
  const foreignOrig = (pvc: Obj | undefined, j: Obj) => !pvc || pvc.metadata.annotations?.[ORIG_UID] === j.metadata.uid ? undefined
    : `PVC ${pvc.metadata.namespace}/${pvc.metadata.name} already exists and was not created by this RestoreJob, so the current disk cannot be kept under that name: remove that PVC or create the RestoreJob under another name`;

  /** renamePVC: keep the bound volume under <name>-orig-<hash> (Retain, a new claim, the PV's claimRef moved). */
  const renamePVC = async (j: Obj, ns: string, oldName: string, newName: string) => {
    let kept = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, newName));
    const foreign = foreignOrig(kept, j);
    if (foreign) throw new Error(foreign);
    const old = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, oldName));
    let pvName: string;
    if (kept) pvName = kept.spec.volumeName;
    else if (!old) return;
    else if (!old.spec?.volumeName) { await kube.del(apiPath('v1', 'persistentvolumeclaims', ns, oldName)); return; }
    else {
      pvName = old.spec.volumeName;
      const pv = await kube.get(apiPath('v1', 'persistentvolumes', undefined, pvName));
      const recorded = pv.metadata.annotations?.[RECLAIM];
      const policy = recorded ?? pv.spec.persistentVolumeReclaimPolicy;
      if (!recorded || pv.spec.persistentVolumeReclaimPolicy !== 'Retain') await kube.merge(apiPath('v1', 'persistentvolumes', undefined, pvName), { metadata: { annotations: { [RECLAIM]: policy } }, spec: { persistentVolumeReclaimPolicy: 'Retain' } });
      kept = await kube.create(apiPath('v1', 'persistentvolumeclaims', ns), {
        apiVersion: 'v1', kind: 'PersistentVolumeClaim',
        metadata: { name: newName, namespace: ns, annotations: { [RECLAIM]: policy, [ORIG_UID]: j.metadata.uid } },
        spec: { accessModes: old.spec.accessModes, resources: old.spec.resources, storageClassName: old.spec.storageClassName, volumeMode: old.spec.volumeMode, volumeName: pvName },
      });
    }
    if (old && old.spec?.volumeName === pvName) await kube.del(apiPath('v1', 'persistentvolumeclaims', ns, oldName));
    const pv = await kube.get(apiPath('v1', 'persistentvolumes', undefined, pvName));
    const ref = pv.spec?.claimRef;
    if (ref && ref.namespace === ns && ref.name === newName && ref.uid === kept!.metadata.uid) return;
    await kube.merge(apiPath('v1', 'persistentvolumes', undefined, pvName), { spec: { claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', namespace: ns, name: newName, uid: kept!.metadata.uid, resourceVersion: null } } });
    await restoreEvent(j, 'Normal', 'PrepareForRestore', `Keep old PVC ${oldName} as ${newName} (PV: ${pvName})`);
  };

  /** prepareForRestore: true once the Velero Restore may be created; a string is a refusal. */
  const prepare = async (j: Obj, b: Obj, ur: Obj | undefined, target: Target, opts: Options): Promise<boolean | string> => {
    if (target.isCopy) {
      await restoreEvent(j, 'Normal', 'PrepareForRestore', 'Restore to copy: skipping source application preparation');
      return true;
    }
    const ns = j.metadata.namespace;
    const appName = b.spec.applicationRef.name;
    const appKind = b.spec.applicationRef.kind;
    const suffix = `-orig-${await sha4(j.metadata.name)}`;
    const disks = disksOf(b, ur);
    const claims = (disks ?? []).map((d) => d.dataVolumeName);
    if (appKind !== 'VMInstance' && disks) {
      const { inUse, leaving } = await podsMounting(ns, claims);
      if (inUse.length) return `the disk is in use by ${inUse.join(', ')}; stop the VM that uses it, or restore that VMInstance instead, then create a new RestoreJob`;
      if (leaving.length) { await restoreEvent(j, 'Normal', 'PrepareForRestore', `Waiting for ${leaving.join(', ')} to release the disk`); return false; }
    }
    if (opts.keepOriginalPVC !== false) for (const c of claims) {
      const foreign = foreignOrig(await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, c + suffix)), j);
      if (foreign) return foreign;
    }
    if (!j.status?.conditions?.some((c: Obj) => c.type === PREPARATION && c.status === 'True')) {
      j.status = (await status(GROUP, 'restorejobs', j, { conditions: setCondition(j.status?.conditions, { type: PREPARATION, status: 'True', reason: 'Preparing', message: "suspending the target's HelmReleases and keeping its disks aside" }) })).status;
    }
    const hrs = [...(appKind === 'VMInstance' ? [`vm-instance-${appName}`] : []), ...claims];
    for (const name of hrs) {
      const hr = await kube.getOr(apiPath(HR, 'helmreleases', ns, name));
      if (hr && hr.spec?.suspend !== true) await kube.merge(apiPath(HR, 'helmreleases', ns, name), { spec: { suspend: true } });
      await restoreEvent(j, 'Normal', 'PrepareForRestore', `Suspended HelmRelease ${name}`);
    }
    if (appKind === 'VMInstance') {
      const vmName = `vm-instance-${appName}`;
      const vm = await kube.getOr(apiPath(KV, 'virtualmachines', ns, vmName));
      if (vm && vm.spec?.runStrategy !== 'Halted') await kube.merge(apiPath(KV, 'virtualmachines', ns, vmName), { spec: { runStrategy: 'Halted', running: null } });
      if (vm && await kube.getOr(apiPath(KV, 'virtualmachineinstances', ns, vmName))) {
        await restoreEvent(j, 'Normal', 'PrepareForRestore', `Waiting for VM ${vmName} to shut down`);
        return false;
      }
      await restoreEvent(j, 'Normal', 'PrepareForRestore', `VM ${vmName} is halted`);
      if (disks) {
        const { inUse, leaving } = await podsMounting(ns, claims);
        const holders = [...inUse, ...leaving];
        if (holders.length) { await restoreEvent(j, 'Normal', 'PrepareForRestore', `Waiting for ${holders.join(', ')} to release the disks`); return false; }
      }
    }
    if (opts.keepOriginalPVC !== false) for (const c of claims) {
      try { await renamePVC(j, ns, c, c + suffix); }
      catch (e) {
        await restoreEvent(j, 'Warning', 'PrepareForRestore', `Failed to keep old PVC ${c}: ${(e as Error).message}`);
        return false;
      }
    }
    const terminating: string[] = [];
    for (const c of claims) {
      const path = apiPath(CDI, 'datavolumes', ns, c);
      const dv = await kube.getOr(path);
      if (dv && !dv.metadata.deletionTimestamp) await kube.del(path, { apiVersion: 'v1', kind: 'DeleteOptions', propagationPolicy: 'Orphan' });
      if (await kube.getOr(path)) { terminating.push(c); continue; }
      await restoreEvent(j, 'Normal', 'PrepareForRestore', `Deleted DataVolume ${c}`);
    }
    if (terminating.length) { await restoreEvent(j, 'Normal', 'PrepareForRestore', `Waiting for DataVolumes ${terminating.join(', ')} to be deleted`); return false; }
    if (opts.keepOriginalPVC === false) {
      const left: string[] = [];
      for (const c of claims) {
        const path = apiPath('v1', 'persistentvolumeclaims', ns, c);
        const pvc = await kube.getOr(path);
        if (pvc && !pvc.metadata.deletionTimestamp) await kube.del(path);
        if (await kube.getOr(path)) left.push(c);
      }
      if (left.length) { await restoreEvent(j, 'Normal', 'PrepareForRestore', `Waiting for PVCs ${left.join(', ')} to be deleted`); return false; }
    } else {
      for (const c of claims) {
        const path = apiPath('v1', 'persistentvolumeclaims', ns, c);
        const pvc = await kube.getOr(path);
        if (!pvc) continue;
        if (!pvc.metadata.deletionTimestamp) {
          await kube.del(path);
          await restoreEvent(j, 'Normal', 'PrepareForRestore', `Deleted PVC ${c} that CDI recreated after the original was kept aside`);
        }
        return false;
      }
    }
    await restoreEvent(j, 'Normal', 'PrepareForRestore', 'Pre-restore preparation complete');
    return true;
  };

  const createVeleroRestore = async (j: Obj, b: Obj, strategy: Obj, veleroBackupName: string, ur: Obj | undefined, target: Target, opts: Options) => {
    const spec: Obj = strategy.spec?.template?.restoreSpec
      ? goTemplate(strategy.spec.template.restoreSpec, { Application: { metadata: { name: b.spec.applicationRef.name, namespace: b.metadata.namespace }, kind: b.spec.applicationRef.kind }, Parameters: {} })
      : {};
    spec.backupName = veleroBackupName;
    if (target.isCopy) spec.namespaceMapping = { ...(spec.namespaceMapping ?? {}), [b.metadata.namespace]: target.namespace };
    if (b.spec.applicationRef.kind === 'VMInstance') for (const dv of ur?.dataVolumes ?? []) spec.orLabelSelectors = [...(spec.orLabelSelectors ?? []), { matchLabels: { [APP_KIND]: 'VMDisk', [APP_NAME]: dv.applicationName } }];
    // createResourceModifiersConfigMap: strip the PVC binding for a copy; keep the OVN address (keepOriginalIpAndMac
    // defaults to true). The rules name the target namespace; for a copy they change nothing (see restoreItems).
    const rules: Obj[] = [];
    if (target.isCopy) rules.push({ conditions: { groupResource: 'persistentvolumeclaims', resourceNameRegex: '.*', namespaces: [target.namespace] }, mergePatches: [{ patchData: stringify({ spec: { selector: null, volumeName: null } }) }] });
    if (opts.keepOriginalIpAndMac !== false && (ur?.ip || ur?.mac)) {
      const annotations = { ...(ur.ip ? { 'ovn.kubernetes.io/ip_address': ur.ip } : {}), ...(ur.mac ? { 'ovn.kubernetes.io/mac_address': ur.mac } : {}) };
      rules.push({ conditions: { groupResource: 'virtualmachines.kubevirt.io', resourceNameRegex: '.*', namespaces: [target.namespace] }, mergePatches: [{ patchData: stringify({ spec: { template: { metadata: { annotations } } } }) }] });
    }
    if (rules.length) {
      const name = `restore-modifiers-${j.metadata.namespace}-${j.metadata.name}`.slice(0, 253);
      const data = { 'resource-modifier-rules.yaml': stringify({ version: 'v1', resourceModifierRules: rules }, { version: '1.1' }) };
      const existing = await kube.getOr(apiPath('v1', 'configmaps', VELERO_NS, name));
      if (existing) await kube.merge(apiPath('v1', 'configmaps', VELERO_NS, name), { data });
      else await kube.create(apiPath('v1', 'configmaps', VELERO_NS), { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name, namespace: VELERO_NS, labels: { [OWNED_NAME]: j.metadata.name, [OWNED_NS]: j.metadata.namespace } }, data });
      spec.resourceModifier = { apiGroup: '', kind: 'ConfigMap', name };
    }
    const generateName = `${j.metadata.namespace}.${j.metadata.name}-`;
    let created: Obj;
    try {
      created = await kube.create(apiPath(VELERO, 'restores', VELERO_NS), { apiVersion: VELERO, kind: 'Restore', metadata: { generateName, namespace: VELERO_NS, labels: { [OWNED_NAME]: j.metadata.name, [OWNED_NS]: j.metadata.namespace } }, spec });
    } catch (e) {
      await restoreEvent(j, 'Warning', 'VeleroRestoreCreationFailed', `Failed to create Velero Restore ${VELERO_NS}/${generateName}: ${(e as Error).message}`);
      throw e;
    }
    await restoreEvent(j, 'Normal', 'VeleroRestoreCreated', `Created Velero Restore ${VELERO_NS}/${created.metadata.name}`);
  };

  const restoreJob = async (j: Obj, b: Obj) => {
    if (isTerminal(j.status?.phase)) return;
    const opts: Options = j.spec.options && typeof j.spec.options === 'object' ? j.spec.options : {};
    // json.Unmarshal into RestoreOptions refuses a value of the wrong type.
    const wrong = (['targetNamespace', 'failIfTargetExists', 'keepOriginalPVC', 'keepOriginalIpAndMac'] as const).find((k) => opts[k] !== undefined && opts[k] !== null && typeof opts[k] !== (k === 'targetNamespace' ? 'string' : 'boolean'));
    if (wrong) {
      const v = opts[wrong];
      const jsonType = Array.isArray(v) ? 'array' : typeof v === 'object' ? 'object' : typeof v === 'boolean' ? 'bool' : typeof v;
      await failRestoreJob(j, `invalid restore options: failed to parse restore options: json: cannot unmarshal ${jsonType} into Go struct field RestoreOptions.${wrong} of type ${wrong === 'targetNamespace' ? 'string' : 'bool'}`);
      return;
    }
    const source = b.spec.applicationRef;
    const isCopy = !!opts.targetNamespace && opts.targetNamespace !== b.metadata.namespace;
    const appName = j.spec.targetApplicationRef?.name || source.name;
    const target: Target = { namespace: isCopy ? opts.targetNamespace! : b.metadata.namespace, appName, appKind: j.spec.targetApplicationRef?.kind || source.kind, isCopy, isRenamed: appName !== source.name };
    if (isCopy) {
      const ns = await kube.getOr(apiPath('v1', 'namespaces', undefined, target.namespace));
      if (!ns) { await failRestoreJob(j, `target namespace "${target.namespace}" does not exist; create it before requesting a cross-namespace restore`); return; }
      if (!Object.prototype.hasOwnProperty.call(ns.metadata.labels ?? {}, `tenant.cozystack.io/${j.metadata.namespace}`)) {
        await failRestoreJob(j, `target namespace "${target.namespace}" is not within tenant "${j.metadata.namespace}"; a cross-tenant restore is not allowed`);
        return;
      }
    }
    if (!isCopy && target.isRenamed) {
      await failRestoreJob(j, 'restoring to the same namespace with a different application name is not supported due to Velero DataUpload limitations: data is always uploaded to PVCs with the original name. Use options.targetNamespace to restore into a different namespace');
      return;
    }
    if (target.isRenamed && source.kind !== 'VMInstance') {
      let msg = `restoring ${source.kind} "${source.name}" under a different name ("${target.appName}") is not supported by the Velero strategy: Velero DataUpload always restores volumes under their original names and only a VMInstance can adopt them. Omit targetApplicationRef.name to keep the source name`;
      if (source.kind !== 'VMDisk') msg += ", or use the application's engine-native strategy to restore into a new application";
      if (j.status?.startedAt) { await cleanup(j); msg += `. This RestoreJob was already running, so "${source.name}" may have been restored into namespace "${target.namespace}" under its source name`; }
      await failRestoreJob(j, msg);
      return;
    }
    if (!j.status?.startedAt) { await status(GROUP, 'restorejobs', j, { startedAt: now(), phase: 'Running' }); return; }
    const strategy = await kube.getOr(apiPath(STRATEGY, 'veleroes', undefined, b.spec.strategyRef.name));
    if (!strategy) {
      const message = `Strategy "${b.spec.strategyRef.name}" referenced by Backup is not yet provisioned; the platform may still be initialising backup storage`;
      if (j.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.message !== message) await status(GROUP, 'restorejobs', j, { conditions: setCondition(j.status?.conditions, { type: 'Ready', status: 'False', reason: 'StrategyNotReady', message }) });
      return;
    }
    const veleroBackupName = b.spec.driverMetadata?.[BACKUP_NAME_KEY];
    if (!veleroBackupName) { await failRestoreJob(j, `Backup missing Velero backup name in driverMetadata (key: ${BACKUP_NAME_KEY})`); return; }
    const restores = await list(VELERO, 'restores', VELERO_NS, owned(j));
    if (!restores.length) {
      if (isCopy && opts.failIfTargetExists !== false) {
        const hrName = target.appKind === 'VMInstance' ? `vm-instance-${target.appName}` : target.appKind === 'VMDisk' ? `vm-disk-${target.appName}` : '';
        if (hrName && await kube.getOr(apiPath(HR, 'helmreleases', target.namespace, hrName))) {
          await failRestoreJob(j, `target application "${target.appName}" already exists in namespace "${target.namespace}"; set options.failIfTargetExists=false to overwrite`);
          return;
        }
      }
      const vb = await kube.getOr(apiPath(VELERO, 'backups', VELERO_NS, veleroBackupName));
      const ur = b.status?.underlyingResources ?? (vb?.metadata?.annotations?.[UNDERLYING] ? JSON.parse(vb.metadata.annotations[UNDERLYING]) : undefined);
      const before = async (msg: string) => j.status?.conditions?.some((c: Obj) => c.type === PREPARATION && c.status === 'True')
        ? failPreparedRestoreJob(j, msg + await leftovers(j, b, ur, target, opts))
        : failRestoreJob(j, `${msg}; nothing was changed`);
      if (!vb) { await before(`Velero Backup ${VELERO_NS}/${veleroBackupName} not found; it may have expired`); return; }
      if (vb.status?.phase !== 'Completed') { await before(`Velero Backup ${VELERO_NS}/${veleroBackupName} is "${vb.status?.phase ?? ''}", not "Completed"`); return; }
      let ready: boolean | string;
      try { ready = await prepare(j, b, ur, target, opts); }
      catch (e) { ready = (e as Error).message; }
      if (typeof ready === 'string') { await before(`pre-restore preparation failed: ${ready}`); return; }
      if (!ready) return;
      try { await createVeleroRestore(j, b, strategy, veleroBackupName, ur, target, opts); }
      catch (e) { await failPreparedRestoreJob(j, `failed to create Velero Restore: ${(e as Error).message}${await leftovers(j, b, ur, target, opts)}`); }
      return;
    }
    const ur = b.status?.underlyingResources;
    if (restores.length > 1) { await failPreparedRestoreJob(j, `found multiple Velero Restores for this RestoreJob${await leftovers(j, b, ur, target, opts)}`); return; }
    const vr = restores[0];
    const phase = vr.status?.phase ?? '';
    if (phase === 'Completed') {
      // Velero cannot rename: a VMInstance restored under a new name gets its HelmRelease renamed afterwards (postRestoreRename).
      if (target.isRenamed) {
        const hrs = apiPath(HR, 'helmreleases', target.namespace);
        const from = `vm-instance-${source.name}`, to = `vm-instance-${target.appName}`;
        const old = await kube.getOr(`${hrs}/${from}`);
        if (old) {
          const { uid, resourceVersion, creationTimestamp, managedFields, generation, ...meta } = old.metadata;
          void uid; void resourceVersion; void creationTimestamp; void managedFields; void generation;
          const annotations = { ...(meta.annotations ?? {}) };
          delete annotations['velero.io/restore-name'];
          const renamed = { apiVersion: HR, kind: 'HelmRelease', metadata: { ...meta, name: to, annotations, labels: { ...(meta.labels ?? {}), [APP_NAME]: target.appName, 'app.kubernetes.io/instance': to, 'helm.toolkit.fluxcd.io/name': to } }, spec: old.spec };
          if (await kube.ensure(hrs, renamed)) await restoreEvent(j, 'Normal', 'PostRestoreRename', `Created renamed HelmRelease ${to} (from ${from})`);
          await kube.del(`${hrs}/${from}`);
          await restoreEvent(j, 'Normal', 'PostRestoreRename', `Deleted old HelmRelease ${from}`);
        }
      }
      await cleanup(j);
      await status(GROUP, 'restorejobs', j, { completedAt: now(), phase: 'Succeeded' });
      const copy = veleroState.copies.get(b.spec.driverMetadata[BACKUP_NAME_KEY]);
      const app = await kube.getOr(apiPath(APPS, PLURALS[target.appKind], target.namespace, target.appName));
      const data = guest();
      const dataMatched = !!app && !!copy && JSON.stringify(app.spec) === JSON.stringify(copy.spec) && (copy.guestData === undefined || !!data && await data.matches(target.namespace, app, copy.guestData));
      veleroState.restores.set(`${j.metadata.namespace}/${j.metadata.name}`, { source: `${b.metadata.namespace}/${source.name}`, target: `${target.namespace}/${target.appName}`, dataMatched });
      return;
    }
    if (['Failed', 'PartiallyFailed', 'FailedValidation'].includes(phase)) {
      await cleanup(j);
      let message = `Velero Restore failed with phase: ${phase}`;
      if (vr.status?.failureReason) message += `: ${vr.status.failureReason}`;
      if (vr.status?.validationErrors?.length) message += `: ${vr.status.validationErrors.join('; ')}`;
      await failPreparedRestoreJob(j, message + await leftovers(j, b, ur, target, opts));
    }
  };

  // ── Velero server ──

  const locations = async () => {
    for (const bsl of await list(VELERO, 'backupstoragelocations', VELERO_NS)) {
      // The BSL controller validates the location: the bucket must answer.
      const phase = s3store.hasBucket(bsl.spec?.objectStorage?.bucket ?? '') ? 'Available' : 'Unavailable';
      if (bsl.status?.phase !== phase) await status(VELERO, 'backupstoragelocations', bsl, { phase, lastValidationTime: now() });
    }
  };
  const archivePath = (bsl: Obj, name: string) => `${bsl.spec.objectStorage.prefix ? `${bsl.spec.objectStorage.prefix}/` : ''}backups/${name}/${name}.tar.gz`;

  /** Items of a backup: label-selected objects plus the additional items Velero's actions and kubevirt-velero-plugin add. */
  const collect = async (spec: Obj): Promise<{ gr: string; obj: Obj }[]> => {
    const found = new Map<string, { gr: string; obj: Obj }>();
    const add = (gr: string, obj: Obj) => { found.set(`${gr}/${obj.metadata.namespace}/${obj.metadata.name}`, { gr, obj }); };
    // No includedNamespaces (or '*') means every namespace but the excluded ones.
    const namespaces: string[] = spec.includedNamespaces ?? [];
    const every = !namespaces.length || namespaces.includes('*');
    for (const [gr, version, plural] of RESOURCES) {
      if (!resourceScope(spec, gr)) continue;
      for (const o of every ? await list(version, plural) : (await Promise.all(namespaces.map((ns) => list(version, plural, ns)))).flat()) {
        if ((spec.excludedNamespaces ?? []).includes(o.metadata.namespace) || !labelScope(spec, o.metadata.labels)) continue;
        add(gr, o);
      }
    }
    const extra = async (gr: string, ns: string, name: string) => {
      const r = resource(gr);
      if (!r || !resourceScope(spec, gr) || found.has(`${gr}/${ns}/${name}`)) return;
      const o = await kube.getOr(apiPath(r[1], r[2], ns, name));
      if (o) add(gr, o);
    };
    for (const { gr, obj } of [...found.values()]) {
      const ns = obj.metadata.namespace;
      if (gr === 'virtualmachines.kubevirt.io') for (const v of obj.spec?.template?.spec?.volumes ?? []) {
        if (v.dataVolume?.name) { await extra('datavolumes.cdi.kubevirt.io', ns, v.dataVolume.name); await extra('persistentvolumeclaims', ns, v.dataVolume.name); }
        if (v.persistentVolumeClaim?.claimName) await extra('persistentvolumeclaims', ns, v.persistentVolumeClaim.claimName);
      }
      if (gr === 'datavolumes.cdi.kubevirt.io') await extra('persistentvolumeclaims', ns, obj.metadata.name);
      if (gr === 'pods') for (const v of obj.spec?.volumes ?? []) if (v.persistentVolumeClaim?.claimName) await extra('persistentvolumeclaims', ns, v.persistentVolumeClaim.claimName);
    }
    return [...found.values()];
  };

  const runBackup = async (vb: Obj) => {
    const phase = vb.status?.phase ?? '';
    if (phase === '' || phase === 'New') {
      const errors: string[] = [];
      const bslName = vb.spec?.storageLocation || 'default';
      const bsl = await kube.getOr(apiPath(VELERO, 'backupstoragelocations', VELERO_NS, bslName));
      if (!bsl) errors.push(`an existing backup storage location was not specified at backup creation time and the default ${bslName} was not found. Please address this issue (see \`velero backup-location -h\` for options) and create a new backup. Error: backupstoragelocations.velero.io "${bslName}" not found`);
      else if (bsl.status?.phase !== 'Available') errors.push(`backup can't be created because BackupStorageLocation ${bslName} is in Unavailable status.`);
      if (vb.spec?.labelSelector && vb.spec?.orLabelSelectors?.length) errors.push('encountered labelSelector as well as orLabelSelectors in backup spec, only one can be specified');
      if (errors.length) { await status(VELERO, 'backups', vb, { phase: 'FailedValidation', validationErrors: errors, version: 1, formatVersion: '1.1.0' }); return; }
      const ttl = /^(\d+)h/.exec(vb.spec?.ttl ?? '720h')?.[1] ?? '720';
      await status(VELERO, 'backups', vb, { phase: 'InProgress', version: 1, formatVersion: '1.1.0', startTimestamp: now(), expiration: new Date(Date.now() + Number(ttl) * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z') });
      return;
    }
    if (phase !== 'InProgress') return;
    const bsl = await kube.get(apiPath(VELERO, 'backupstoragelocations', VELERO_NS, vb.spec.storageLocation || 'default'));
    const items = await collect(vb.spec ?? {});
    const files: Record<string, string> = { 'metadata/version': '1' };
    for (const { gr, obj } of items) {
      const { managedFields, ...metadata } = obj.metadata;
      void managedFields;
      files[`resources/${gr}/namespaces/${obj.metadata.namespace}/${obj.metadata.name}.json`] = JSON.stringify({ ...obj, metadata });
    }
    s3store.putBinary(bsl.spec.objectStorage.bucket, archivePath(bsl, vb.metadata.name), await resourceArchive(files), 'application/gzip');
    // The data mover's state: the application spec for facts and the guest engine's disks.
    const jobName = vb.metadata.labels?.[OWNED_NAME], jobNs = vb.metadata.labels?.[OWNED_NS];
    const job = jobName && jobNs ? await kube.getOr(apiPath(GROUP, 'backupjobs', jobNs, jobName)) : undefined;
    const ref = job?.spec?.applicationRef;
    const app = ref && PLURALS[ref.kind] ? await kube.getOr(apiPath(APPS, PLURALS[ref.kind], jobNs, ref.name)) : undefined;
    if (app) veleroState.copies.set(vb.metadata.name, { kind: ref.kind, namespace: jobNs!, name: ref.name, spec: structuredClone(app.spec ?? {}), guestData: await guest()?.save(jobNs!, app) });
    const volumes = items.filter((i) => i.gr === 'persistentvolumeclaims').length;
    await status(VELERO, 'backups', vb, { phase: 'Completed', completionTimestamp: now(), progress: { totalItems: items.length, itemsBackedUp: items.length }, backupItemOperationsAttempted: volumes, backupItemOperationsCompleted: volumes, hookStatus: {} });
  };

  const runRestore = async (vr: Obj) => {
    const phase = vr.status?.phase ?? '';
    if (phase === '' || phase === 'New') {
      const vb = await kube.getOr(apiPath(VELERO, 'backups', VELERO_NS, vr.spec?.backupName ?? ''));
      if (!vb) { await status(VELERO, 'restores', vr, { phase: 'FailedValidation', validationErrors: [`Error retrieving backup: backups.velero.io "${vr.spec?.backupName}" not found`] }); return; }
      await status(VELERO, 'restores', vr, { phase: 'InProgress', startTimestamp: now() });
      return;
    }
    if (phase !== 'InProgress') return;
    const vb = await kube.get(apiPath(VELERO, 'backups', VELERO_NS, vr.spec.backupName));
    const bsl = await kube.getOr(apiPath(VELERO, 'backupstoragelocations', VELERO_NS, vb.spec.storageLocation || 'default'));
    const object = bsl && s3store.get(bsl.spec.objectStorage.bucket, archivePath(bsl, vb.metadata.name));
    if (!object?.data) {
      await status(VELERO, 'restores', vr, { phase: 'Failed', failureReason: `restore execution failed: error downloading backup: backup ${vb.metadata.name} not found in the object store`, completionTimestamp: now() });
      return;
    }
    let files: Record<string, string>;
    try { files = await readArchive(object.data); }
    catch (e) {
      log(`velero restore ${vr.metadata.name}: error unzipping and extracting: ${(e as Error).message}`);
      await status(VELERO, 'restores', vr, { phase: 'PartiallyFailed', errors: 1, warnings: 0, completionTimestamp: now() });
      return;
    }
    const spec = vr.spec;
    const items: { gr: string; obj: Obj }[] = [];
    for (const [path, body] of Object.entries(files)) {
      const m = /^resources\/([^/]+)\/namespaces\/([^/]+)\/([^/]+)\.json$/.exec(path);
      if (m) items.push({ gr: m[1], obj: JSON.parse(body) });
    }
    const archived = (gr: string, ns: string, name: string) => items.find((i) => i.gr === gr && i.obj.metadata.namespace === ns && i.obj.metadata.name === name);
    const chosen = new Map<string, { gr: string; obj: Obj }>();
    const pick = (i: { gr: string; obj: Obj }) => chosen.set(`${i.gr}/${i.obj.metadata.namespace}/${i.obj.metadata.name}`, i);
    for (const i of items) {
      if ((spec.includedNamespaces?.length && !spec.includedNamespaces.includes('*') && !spec.includedNamespaces.includes(i.obj.metadata.namespace)) || (spec.excludedNamespaces ?? []).includes(i.obj.metadata.namespace) || !resourceScope(spec, i.gr) || !labelScope(spec, i.obj.metadata.labels)) continue;
      // kubevirt-velero-plugin: launcher pods and VMIs owned by a VM are not restored; the VM brings them back.
      if (i.gr === 'pods' && i.obj.metadata.labels?.['kubevirt.io'] === 'virt-launcher') continue;
      if (i.gr === 'virtualmachineinstances.kubevirt.io' && i.obj.metadata.ownerReferences?.some((o: Obj) => o.kind === 'VirtualMachine')) continue;
      if (i.gr === 'pods' && ['Succeeded', 'Failed'].includes(i.obj.status?.phase)) continue;
      pick(i);
    }
    // Additional items bypass the label selectors but not the resource filter.
    for (const i of [...chosen.values()]) {
      if (i.gr !== 'virtualmachines.kubevirt.io') continue;
      for (const v of i.obj.spec?.template?.spec?.volumes ?? []) {
        const claim = v.dataVolume?.name ?? v.persistentVolumeClaim?.claimName;
        if (!claim) continue;
        for (const gr of ['datavolumes.cdi.kubevirt.io', 'persistentvolumeclaims']) {
          const a = archived(gr, i.obj.metadata.namespace, claim);
          if (a && resourceScope(spec, gr)) pick(a);
        }
      }
    }
    const cm = spec.resourceModifier?.name ? await kube.getOr(apiPath('v1', 'configmaps', VELERO_NS, spec.resourceModifier.name)) : undefined;
    const rules: Obj[] = cm ? (parse(Object.values(cm.data ?? {})[0] as string ?? '') as Obj)?.resourceModifierRules ?? [] : [];
    let restoredCount = 0, warnings = 0;
    const order = (gr: string) => { const i = RESOURCES.findIndex(([n]) => n === gr); return i < 0 ? RESOURCES.length : i; };
    for (const { gr, obj } of [...chosen.values()].sort((a, b) => order(a.gr) - order(b.gr))) {
      const r = resource(gr)!;
      const ns = spec.namespaceMapping?.[obj.metadata.namespace] ?? obj.metadata.namespace;
      const meta: Obj = { ...obj.metadata, namespace: ns };
      for (const k of ['generateName', 'selfLink', 'uid', 'resourceVersion', 'generation', 'creationTimestamp', 'deletionTimestamp', 'deletionGracePeriodSeconds', 'ownerReferences', 'managedFields']) delete meta[k];
      meta.labels = { ...(meta.labels ?? {}), 'velero.io/backup-name': vb.metadata.name, 'velero.io/restore-name': vr.metadata.name };
      let item: Obj = { ...obj, metadata: meta };
      delete item.status;
      if (gr === 'persistentvolumeclaims') {
        // The data mover provisions a new volume for the claim (Velero's PVC action resets the binding).
        const annotations = { ...(meta.annotations ?? {}) };
        for (const k of ['pv.kubernetes.io/bind-completed', 'pv.kubernetes.io/bound-by-controller', 'volume.kubernetes.io/selected-node']) delete annotations[k];
        meta.annotations = annotations;
        item = { ...item, spec: { ...item.spec } };
        delete item.spec.volumeName;
      }
      // On a live Cozystack 1.8.0 stand (goldens/1.8.0/live-2026-12-17/claim3-velero-copy-ip-mac.txt) the modifiers
      // of a copy into another namespace changed nothing there: the PVC kept its selector, the VirtualMachine got no
      // OVN address, and the copy came up with a new IP and MAC whatever keepOriginalIpAndMac said (default and
      // false were both run). Matching the conditions against the namespace the backup holds reproduces that: an
      // in-place restore, where the two namespaces are the same, still gets the source machine's address.
      for (const rule of rules) {
        const c = rule.conditions ?? {};
        if (c.groupResource !== gr || (c.namespaces?.length && !c.namespaces.includes(obj.metadata.namespace)) || (c.resourceNameRegex && !new RegExp(c.resourceNameRegex).test(meta.name))) continue;
        for (const p of rule.mergePatches ?? []) item = applyMerge(item, parse(p.patchData) ?? {});
      }
      const path = apiPath(r[1], r[2], ns, meta.name);
      const live = await kube.getOr(path);
      try {
        if (!live) { await kube.create(apiPath(r[1], r[2], ns), item); restoredCount++; continue; }
        // A PVC that exists is skipped (its spec cannot change); with the update policy the rest are patched to the backup.
        if (gr === 'persistentvolumeclaims' || spec.existingResourcePolicy !== 'update') { warnings++; continue; }
        const patch: Obj = {};
        const specDiff = mergeDiff(live.spec, item.spec);
        if (specDiff !== undefined) patch.spec = specDiff;
        const labels = mergeDiff(live.metadata.labels, meta.labels), annotations = mergeDiff(live.metadata.annotations, meta.annotations);
        if (labels !== undefined || annotations !== undefined) patch.metadata = { ...(labels !== undefined ? { labels } : {}), ...(annotations !== undefined ? { annotations } : {}) };
        if (gr === 'secrets' || gr === 'configmaps') { const d = mergeDiff(live.data, item.data); if (d !== undefined) patch.data = d; }
        if (Object.keys(patch).length) await kube.merge(path, patch);
        restoredCount++;
      } catch (e) { log(`velero restore ${vr.metadata.name}: ${gr} ${ns}/${meta.name}: ${(e as Error).message}`); warnings++; }
    }
    const copy = veleroState.copies.get(vb.metadata.name);
    const data = guest();
    if (copy?.guestData !== undefined && data) {
      const ns = spec.namespaceMapping?.[copy.namespace] ?? copy.namespace;
      await data.load(ns, { apiVersion: APPS, kind: copy.kind, metadata: { name: copy.name, namespace: ns } }, copy.guestData);
    }
    await status(VELERO, 'restores', vr, { phase: 'Completed', completionTimestamp: now(), progress: { totalItems: chosen.size, itemsRestored: restoredCount }, warnings });
  };

  const server = async () => {
    await locations();
    for (const vb of await list(VELERO, 'backups', VELERO_NS)) {
      try { await runBackup(vb); } catch (e) { log(`velero backup ${vb.metadata.name}: ${(e as Error).message}`); }
    }
    for (const vr of await list(VELERO, 'restores', VELERO_NS)) {
      try { await runRestore(vr); } catch (e) { log(`velero restore ${vr.metadata.name}: ${(e as Error).message}`); }
    }
  };

  const deleteBackup = async (ns: string, name: string) => {
    const vb = await kube.getOr(apiPath(VELERO, 'backups', ns, name));
    if (!vb) return;
    const bsl = await kube.getOr(apiPath(VELERO, 'backupstoragelocations', ns, vb.spec?.storageLocation || 'default'));
    if (bsl) s3store.delete(bsl.spec.objectStorage.bucket, archivePath(bsl, name));
    await kube.del(apiPath(VELERO, 'backups', ns, name)).catch(() => {});
    log(`velero: backup ${ns}/${name} deleted with its archive`);
  };
  return { backupJob, restoreJob, server, cleanup, deleteBackup };
}
