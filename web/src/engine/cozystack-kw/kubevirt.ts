// KubeVirt and CDI, emulated for the VMDisk and VMInstance applications.
//
// CDI: a DataVolume gets its PersistentVolumeClaim (RWX Block on the
// `replicated` class, as CDI's storage profile for LINSTOR gives it), an
// importer pod while the image downloads, and the phases and progress CDI
// reports, up to `Succeeded 100.0%` (goldens/1.8.0 transcript 07).
//
// KubeVirt: a VirtualMachine with a running strategy gets its
// VirtualMachineInstance, sized by the cluster instance type it names
// (u1.small: 1 core, 2Gi); the VMI runs in a virt-launcher pod that the real
// kube-scheduler places, with the requests KubeVirt computes (CPU divided by
// the allocation ratio 10, the guest memory plus the launcher's overhead,
// limits equal to requests under `alpha.kubevirt.io/auto-memory-limits-ratio`).
// KubeVirt v1.9.0 creates no PodDisruptionBudget for a VMI: its eviction
// webhook refuses to evict the launcher of a live-migratable VMI and marks the
// VMI for evacuation instead (launcherEvictionRefusal below, stand recording
// goldens/1.8.0/stand-luks-2026-12-24/05-drain-quota-migration.txt); the
// emulator then live-migrates it: a
// VirtualMachineInstanceMigration, a target launcher pod on another node,
// the VMI moving there, the source launcher completing. The VM keeps running.
// When the VMI's node stops answering, the VMI fails and the VM controller
// starts a new one elsewhere (runStrategy Always), as KubeVirt does.
//
// Real KubeVirt starts the evacuation when the eviction of the launcher is
// requested (its eviction webhook) or the node carries the drain taint. The
// tab has no admission webhooks: the tab's kubectl drain asks
// launcherEvictionRefusal before each eviction. A cordon alone moves nothing:
// KubeVirt v1.9.0 evacuates a node only for the taint `kubevirt.io/drain`
// with the effect NoSchedule (pkg/virt-controller/watch/drain/evacuation/
// evacuation.go:358–423, NodeDrainTaintDefaultKey in pkg/virt-config/
// configuration.go:41), and Cozystack 1.8.0 leaves that key at its default
// (packages/system/kubevirt values.yaml `migrations: {}`); a cordon puts
// `node.kubernetes.io/unschedulable` (review round 31.12.2026, p35 Рафаэль).

import { ApiError, apiPath, Kube, now, setCondition, type Obj } from './client';
import { registerState } from './ext';
import { withStateMutation } from './state/barrier';

/** The node taint KubeVirt v1.9.0 evacuates a node for (virt-config NodeDrainTaintDefaultKey). */
export const DRAIN_TAINT = 'kubevirt.io/drain';

const KV = 'kubevirt.io/v1';
const CDI = 'cdi.kubevirt.io/v1beta1';
const IT = 'instancetype.kubevirt.io/v1beta1';
const LAUNCHER_IMAGE = 'quay.io/kubevirt/virt-launcher:v1.9.0';
/** cozystack's KubeVirt CR: one vCPU requests a tenth of a core. */
const CPU_ALLOCATION_RATIO = 10;
/** What KubeVirt adds to the guest memory for the launcher (virt-launcher, QEMU, page tables) for a small guest. */
const MEMORY_OVERHEAD_MI = 246;
/** KubeVirt's default maxHotplugRatio: maxGuest is four times the memory a VMI boots with. */
const MAX_HOTPLUG_RATIO = 4;

const rand = (n = 5) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'bcdfghjklmnpqrstvwxz2456789'[b % 27]).join('');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** CRDs of KubeVirt, CDI and the instance types that the platform serves: hand-written with the printer columns of KubeVirt v1.9 and CDI v1.66.1 (virt-operator and cdi-operator generate the real ones at runtime). */
export const KUBEVIRT_CRDS = [
  crd('cdi.kubevirt.io', 'DataVolume', 'datavolumes', ['dv', 'dvs'], 'v1beta1', true, [
    { name: 'Phase', type: 'string', jsonPath: '.status.phase', description: 'The phase the data volume is in' },
    { name: 'Progress', type: 'string', jsonPath: '.status.progress', description: 'Transfer progress in percentage if known, N/A otherwise' },
    { name: 'Restarts', type: 'integer', jsonPath: '.status.restartCount', description: 'The number of times the transfer has been restarted.' },
    { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
  ]),
  crd('kubevirt.io', 'VirtualMachine', 'virtualmachines', ['vm', 'vms'], 'v1', true, [
    { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
    { name: 'Status', type: 'string', jsonPath: '.status.printableStatus', description: 'Human Readable Status' },
    { name: 'Ready', type: 'string', jsonPath: ".status.conditions[?(@.type=='Ready')].status" },
  ]),
  crd('kubevirt.io', 'VirtualMachineInstance', 'virtualmachineinstances', ['vmi', 'vmis'], 'v1', true, [
    { name: 'Age', type: 'date', jsonPath: '.metadata.creationTimestamp' },
    { name: 'Phase', type: 'string', jsonPath: '.status.phase' },
    { name: 'IP', type: 'string', jsonPath: '.status.interfaces[0].ipAddress' },
    { name: 'NodeName', type: 'string', jsonPath: '.status.nodeName' },
    { name: 'Ready', type: 'string', jsonPath: ".status.conditions[?(@.type=='Ready')].status" },
    { name: 'Live-Migratable', type: 'string', jsonPath: ".status.conditions[?(@.type=='LiveMigratable')].status", priority: 1 },
    { name: 'Paused', type: 'string', jsonPath: ".status.conditions[?(@.type=='Paused')].status", priority: 1 },
  ]),
  crd('kubevirt.io', 'VirtualMachineInstanceMigration', 'virtualmachineinstancemigrations', ['vmim', 'vmims'], 'v1', true, [
    { name: 'Phase', type: 'string', jsonPath: '.status.phase' },
    { name: 'VMI', type: 'string', jsonPath: '.spec.vmiName' },
  ]),
  crd('instancetype.kubevirt.io', 'VirtualMachineClusterInstancetype', 'virtualmachineclusterinstancetypes', ['vmclusterinstancetype', 'vmclusterinstancetypes', 'vmcf', 'vmcfs'], 'v1beta1', false, []),
  crd('instancetype.kubevirt.io', 'VirtualMachineClusterPreference', 'virtualmachineclusterpreferences', ['vmcp', 'vmcps'], 'v1beta1', false, []),
].join('\n---\n');

function crd(group: string, kind: string, plural: string, short: string[], version: string, namespaced: boolean, columns: Obj[]): string {
  return JSON.stringify({
    apiVersion: 'apiextensions.k8s.io/v1', kind: 'CustomResourceDefinition',
    metadata: { name: `${plural}.${group}` },
    spec: {
      group, scope: namespaced ? 'Namespaced' : 'Cluster',
      names: { kind, listKind: `${kind}List`, plural, singular: kind.toLowerCase(), shortNames: short, categories: ['all'].filter(() => namespaced && group === 'kubevirt.io') },
      versions: [{
        name: version, served: true, storage: true,
        schema: { openAPIV3Schema: { type: 'object', 'x-kubernetes-preserve-unknown-fields': true } },
        subresources: namespaced ? { status: {} } : undefined,
        additionalPrinterColumns: columns.length ? columns : undefined,
      }],
    },
  });
}

export interface VmHistory {
  /** Nodes the VMI ran on, in order. */
  nodes: string[];
  migrations: number;
  /** The VMI stopped running at some point after it first ran. */
  interrupted: boolean;
  /**
   * Live migrations of the VirtualMachine over all its VMIs: a VMI that restarts after its node
   * failed starts its own count from zero, while a lab that asks for «a second move» means the
   * machine's (persona round 24.12.2026). Filled in by history().
   */
  vmMigrations?: number;
}

export interface KubevirtEmulator {
  /** History of a VMI by uid. */
  history(uid: string): VmHistory | undefined;
  stop(): void;
}

const ready = (o: Obj | undefined, type = 'Ready') => (o?.status?.conditions ?? []).some((c: Obj) => c.type === type && c.status === 'True');

function parseMi(q: string): number {
  const m = /^([0-9.]+)(Ki|Mi|Gi|Ti)?$/.exec(String(q));
  if (!m) return 0;
  return Number(m[1]) * ({ Ki: 1 / 1024, Mi: 1, Gi: 1024, Ti: 1024 * 1024 }[m[2] ?? 'Mi'] ?? 1);
}

/** A quantity in the largest whole unit, as KubeVirt prints it: 4096 → 4Gi, 1536 → 1536Mi. */
export function miQ(mi: number): string {
  return mi % 1024 === 0 ? `${mi / 1024}Gi` : `${Math.round(mi)}Mi`;
}

// E3: keep migration history keyed by the original VMI UID after reload.
const histories = new Map<string, VmHistory>();
const addresses = new Map<string, string>();
/** Live migrations by the uid of the VirtualMachine (the VMI's controller owner). */
const vmTotals = new Map<string, number>();
/** VMI uid → the uid of its VirtualMachine. */
const vmOf = new Map<string, string>();
registerState('kubevirt-vm-migrations', {
  async save() { return { totals: [...vmTotals], owners: [...vmOf] }; },
  async load(data) {
    vmTotals.clear();
    vmOf.clear();
    const d = (data ?? {}) as { totals?: [string, number][]; owners?: [string, string][] };
    for (const [k, v] of d.totals ?? []) vmTotals.set(k, v);
    for (const [k, v] of d.owners ?? []) vmOf.set(k, v);
  },
});
const ownerVm = (vmi: Obj): string | undefined => (vmi.metadata?.ownerReferences ?? []).find((o: Obj) => o.kind === 'VirtualMachine')?.uid;
/** The message of an API error (the Status body), as client-go puts it into events. */
const apiMessage = (e: unknown): string => {
  const body = e instanceof ApiError ? e.body : String(e);
  try { return String(JSON.parse(body).message ?? body); } catch { return body; }
};
const quotaRefused = (e: unknown) => /exceeded quota/.test(apiMessage(e));
registerState('kubevirt-addresses', {
  async save() { return [...addresses]; },
  async load(data) {
    addresses.clear();
    for (const [key, value] of (data ?? []) as [string, string][]) addresses.set(key, value);
  },
});
registerState('kubevirt', {
  async save() { return [...histories]; },
  async load(data) {
    histories.clear();
    for (const [uid, history] of (data ?? []) as [string, VmHistory][]) histories.set(uid, history);
  },
});

// KubeVirt v1.9.0 pkg/virt-launcher/virtwrap/converter: disk bus sets the
// Linux target prefix; indices are counted independently for each prefix.
export function volumeStatuses(vmi: Obj): Obj[] {
  const next: Record<string, number> = {};
  return (vmi.spec?.volumes ?? []).map((v: Obj) => {
    const d = (vmi.spec?.domain?.devices?.disks ?? []).find((d: Obj) => d.name === v.name) ?? {};
    const bus = d.disk?.bus ?? d.cdrom?.bus ?? (d.cdrom ? 'sata' : 'virtio');
    const prefix = bus === 'virtio' ? 'vd' : 'sd';
    const index = next[prefix] ?? 0;
    next[prefix] = index + 1;
    return { name: v.name, target: `${prefix}${String.fromCharCode(97 + index)}`, ...(v.dataVolume ? { persistentVolumeClaimInfo: { claimName: v.dataVolume.name } } : {}) };
  });
}

export function startKubevirt(kube: Kube, onLog: (s: string) => void = () => {}, stepMs = 1500): KubevirtEmulator {
  const busy = new Set<string>();
  let stopped = false;
  // Look before creating (Kube.ensure): a create that ends in 409 still charges the tenant quota.
  const ensure = (path: string, obj: Obj) => kube.ensure(path, obj);
  const once = async (key: string, fn: () => Promise<void>) => {
    if (busy.has(key)) return;
    busy.add(key);
    try {
      await fn();
    } catch (e) {
      onLog(`${key}: ${String(e)}`);
    } finally {
      busy.delete(key);
    }
  };

  // ── CDI ──
  // CDI marks a claim it populated for a DataVolume with storage.populatedFor;
  // a Velero copy of the claim carries the mark, and CDI then adopts the
  // restored claim for the recreated DataVolume (Cozystack v1.8.0
  // velerostrategy_controller.go prepareForRestore, step 5).
  const markPopulated = (ns: string, name: string) => kube.merge(apiPath('v1', 'persistentvolumeclaims', ns, name), { metadata: { annotations: { 'cdi.kubevirt.io/storage.populatedFor': name } } }).catch(() => {});
  const importDv = async (dv: Obj) => {
    const ns = dv.metadata.namespace;
    const name = dv.metadata.name;
    const dvPath = apiPath(CDI, 'datavolumes', ns, name);
    const st = (s: Obj) => kube.merge(`${dvPath}/status`, { status: s });
    const sc: string = dv.spec?.storage?.storageClassName ?? dv.spec?.pvc?.storageClassName ?? 'replicated';
    const size: string = dv.spec?.storage?.resources?.requests?.storage ?? dv.spec?.pvc?.resources?.requests?.storage ?? '1Gi';
    // The vm-disk chart sets no access mode, so CDI takes the first claim property set of the class's
    // StorageProfile, which for the LINSTOR driver is ReadWriteMany/Block in every class, `local` included
    // (stand-c2-2026-12-30/12-vm-local-disk.txt: «prime-… local [ReadWriteMany] Block Pending»).
    const rwx = true;
    const source = dv.spec?.source ?? {};
    // CDI permits prepopulated claims (vm-default-images are already imported
    // at platform boot). Keep image bytes out of the in-tab Kubernetes store.
    const populated = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, name));
    if (populated?.metadata?.annotations?.['cdi.kubevirt.io/storage.populatedFor'] === name) {
      await st({ phase: 'Succeeded', progress: '100.0%', claimName: name, conditions: setCondition([], { type: 'Ready', status: 'True', reason: '', message: '' }) });
      return;
    }
    // CDI v1.66.1 clone-controller-base.go: absent/unpopulated sources wait.
    if (source.pvc) {
      const src = await kube.getOr(apiPath('v1', 'persistentvolumeclaims', source.pvc.namespace ?? ns, source.pvc.name));
      const srcDv = await kube.getOr(apiPath(CDI, 'datavolumes', source.pvc.namespace ?? ns, source.pvc.name));
      if (!src || (srcDv && srcDv.status?.phase !== 'Succeeded') || src.status?.phase !== 'Bound') {
        await st({ phase: 'CloneScheduled', progress: 'N/A', conditions: setCondition([], { type: 'Ready', status: 'False', reason: 'CloneWithoutSource', message: `The source pvc ${source.pvc.name} doesn't exist` }) });
        return;
      }
      if (parseMi(size) < parseMi(src.spec?.resources?.requests?.storage ?? '0')) {
        await st({ phase: 'Pending', progress: 'N/A' });
        return;
      }
    }

    let conds = setCondition([], { type: 'Bound', status: 'False', reason: 'Pending', message: 'PVC vm-disk is Pending' });
    conds = setCondition(conds, { type: 'Ready', status: 'False', reason: '', message: '' });
    conds = setCondition(conds, { type: 'Running', status: 'False', reason: '', message: '' });
    // A disk in `local` never gets a volume (nodes.ts), and its DataVolume shows no phase (golden 12).
    if (!dv.status?.phase) await st({ ...(sc === 'local' ? {} : { phase: 'Pending' }), progress: 'N/A', claimName: name, conditions: conds });
    const owner = [{ apiVersion: CDI, kind: 'DataVolume', name, uid: dv.metadata.uid, controller: true, blockOwnerDeletion: true }];
    await ensure(`/api/v1/namespaces/${ns}/persistentvolumeclaims`, {
      apiVersion: 'v1', kind: 'PersistentVolumeClaim',
      metadata: {
        name, namespace: ns, ownerReferences: owner,
        labels: { app: 'containerized-data-importer', 'app.kubernetes.io/component': 'storage', 'app.kubernetes.io/managed-by': 'cdi-controller', ...(dv.metadata.labels ?? {}) },
        annotations: { 'cdi.kubevirt.io/storage.contentType': 'kubevirt', 'cdi.kubevirt.io/storage.import.endpoint': dv.spec?.source?.http?.url ?? '', 'cdi.kubevirt.io/storage.import.source': source.blank ? 'none' : source.pvc ? 'pvc' : 'http', 'cdi.kubevirt.io/createdForDataVolume': dv.metadata.uid },
      },
      spec: { accessModes: [rwx ? 'ReadWriteMany' : 'ReadWriteOnce'], volumeMode: rwx ? 'Block' : 'Filesystem', resources: { requests: { storage: size } }, storageClassName: sc },
    });
    // A DataVolume deleted while its claim waits (a disk ordered on the wrong class, deleted and
    // ordered again under the same name) ends this handler: the handler of the new object, keyed
    // by its uid, does the work. Without a Bound claim nothing goes on either (review round
    // 23.12.2026, ПРА-11/1: the old handler held the name for five minutes and then went on with
    // a deleted object).
    const alive = async () => (await kube.getOr(dvPath))?.metadata?.uid === dv.metadata.uid;
    let bound = false;
    for (let i = 0; i < 600 && !stopped; i++) {
      const pvc = await kube.getOr(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${name}`);
      if (pvc?.status?.phase === 'Bound') { bound = true; break; }
      if (i % 4 === 3 && !(await alive())) return;
      await sleep(500);
    }
    if (!bound) return;
    conds = setCondition(conds, { type: 'Bound', status: 'True', reason: 'Bound', message: `PVC ${name} Bound` });
    if (source.pvc || source.blank) {
      // CDI v1.66.1 clone-controller-base.go and import-controller.go.
      await st({ phase: source.pvc ? 'CloneScheduled' : 'ImportScheduled', conditions: conds });
      await sleep(stepMs);
      await st({ phase: source.pvc ? 'CloneInProgress' : 'ImportInProgress', progress: '50.00%', conditions: conds });
      await sleep(stepMs);
      conds = setCondition(conds, { type: 'Ready', status: 'True', reason: '', message: '' });
      await st({ phase: 'Succeeded', progress: '100.0%', conditions: conds });
      await markPopulated(ns, name);
      return;
    }
    if (source.upload) { await st({ phase: 'UploadReady', progress: 'N/A', conditions: conds }); return; }
    if (dv.status?.phase !== 'ImportInProgress') await st({ phase: 'ImportScheduled', conditions: conds });
    const pod = `importer-${name}`;
    const pvcPath = `/api/v1/namespaces/${ns}/persistentvolumeclaims/${name}`;
    // CDI v1.66.1 import-controller: a refused importer pod goes through HandleFailedPod
    // (pkg/controller/common/util.go): a Warning event on the claim, reason ErrExceededQuota when the
    // quota refused it, the claim's running-condition annotations, which the DataVolume controller
    // turns into its Running condition and a Warning event of its own; the reconcile is requeued until
    // the pod can be created. A tenant administrator reads the claim's events in the namespace
    // (persona round 24.12.2026: the disk waited in ImportScheduled with no word about the quota).
    // The requeue backs off: on the stand 15 attempts came within 14 s, then minutes apart, and the
    // importer started 1 min 42 s after the quota had room (06-datavolume-import-quota.txt); here the
    // pause doubles from 1 s up to 60 s.
    for (let refused = false, pause = 1000; !stopped; ) {
      try {
        await ensure(`/api/v1/namespaces/${ns}/pods`, {
          apiVersion: 'v1', kind: 'Pod',
          metadata: { name: pod, namespace: ns, labels: { app: 'containerized-data-importer', 'app.kubernetes.io/component': 'storage', 'cdi.kubevirt.io': 'importer' }, ownerReferences: [{ apiVersion: 'v1', kind: 'PersistentVolumeClaim', name, uid: (await kube.get(pvcPath)).metadata.uid, controller: true, blockOwnerDeletion: true }] },
          spec: {
            restartPolicy: 'OnFailure',
            containers: [{ name: 'importer', image: 'quay.io/kubevirt/cdi-importer:v1.66.1', args: ['-v=1'], resources: { requests: { cpu: '100m', memory: '60M' }, limits: { cpu: '750m', memory: '600M' } } }], // v1.8.0 packages/system/kubevirt-cdi/values.yaml:28–34
            volumes: [{ name: 'cdi-data-vol', persistentVolumeClaim: { claimName: name } }],
          },
        });
        if (refused) {
          await kube.merge(pvcPath, { metadata: { annotations: { 'cdi.kubevirt.io/storage.condition.running': null, 'cdi.kubevirt.io/storage.condition.running.reason': null, 'cdi.kubevirt.io/storage.condition.running.message': null, 'cdi.kubevirt.io/storage.pod.phase': 'Pending' } } }).catch(() => {});
        }
        break;
      } catch (e) {
        if (!(await alive())) return;
        const reason = quotaRefused(e) ? 'ErrExceededQuota' : 'ErrStartingPod';
        const message = `Error starting pod '${pod}': For more information, request access to cdi-deploy logs from your sysadmin`;
        onLog(`${ns}/${pod}: ${apiMessage(e)}`);
        const claim = await kube.getOr(pvcPath);
        if (claim) {
          await recordEvent({ ...claim, apiVersion: 'v1', kind: 'PersistentVolumeClaim' }, 'Warning', reason, message, 'import-controller');
          await kube.merge(pvcPath, { metadata: { annotations: { 'cdi.kubevirt.io/storage.condition.running': 'false', 'cdi.kubevirt.io/storage.condition.running.reason': reason, 'cdi.kubevirt.io/storage.condition.running.message': message, 'cdi.kubevirt.io/storage.pod.phase': 'Failed' } } }).catch(() => {});
        }
        if (!refused) {
          refused = true;
          conds = setCondition(conds, { type: 'Running', status: 'False', reason, message });
          await st({ phase: 'ImportScheduled', conditions: conds });
        }
        await recordEvent({ ...dv, apiVersion: CDI, kind: 'DataVolume' }, 'Warning', reason, message, 'datavolume-import-controller');
        await sleep(pause);
        pause = Math.min(pause * 2, 60_000);
      }
    }
    if (stopped) return;
    for (let i = 0; i < 600; i++) {
      const p = await kube.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
      if (p?.status?.phase === 'Running') break;
      if (i % 8 === 7 && !(await alive())) return;
      await sleep(250);
    }
    conds = setCondition(conds, { type: 'Running', status: 'True', reason: 'Pod is running', message: '' });
    // The download: CDI reports the progress with two decimals while it streams the image.
    const steps = 8;
    for (let s = Math.max(1, Math.ceil((parseFloat(dv.status?.progress) || 0) * steps / 100)); s < steps; s++) {
      const pct = Math.min(99.99, (100 * s) / steps + Math.random() * 3);
      await st({ phase: 'ImportInProgress', progress: `${pct.toFixed(2)}%`, conditions: conds });
      await sleep(stepMs);
    }
    conds = setCondition(conds, { type: 'Running', status: 'False', reason: 'Completed', message: 'Import Complete' });
    conds = setCondition(conds, { type: 'Ready', status: 'True', reason: '', message: '' });
    await st({ phase: 'Succeeded', progress: '100.0%', conditions: conds });
    await markPopulated(ns, name);
    await kube.del(`/api/v1/namespaces/${ns}/pods/${pod}`);
    onLog(`${ns}/${name}: import Succeeded`);
  };

  // ── KubeVirt ──
  const instanceSize = async (vm: Obj): Promise<{ cores: number; sockets: number; memory: string }> => {
    const name = vm.spec?.instancetype?.name;
    if (name) {
      const it = await kube.getOr(apiPath(IT, 'virtualmachineclusterinstancetypes', undefined, name));
      if (it) return { cores: 1, sockets: Number(it.spec?.cpu?.guest ?? 1), memory: String(it.spec?.memory?.guest ?? '1Gi') };
    }
    const d = vm.spec?.template?.spec?.domain ?? {};
    return { cores: Number(d.cpu?.cores ?? 1), sockets: Number(d.cpu?.sockets ?? 1), memory: String(d.memory?.guest ?? d.resources?.requests?.memory ?? '1Gi') };
  };

  // Kube-OVN keeps a VM's address across migrations and restarts: the address
  // is bound to the VM's name, and every launcher pod of the VM asks for it
  // with the ovn.kubernetes.io/ip_address annotation (nodes.ts honours it).
  const addressOf = (vmi: Obj): string | undefined => vmi.status?.interfaces?.[0]?.ipAddress ?? addresses.get(`${vmi.metadata.namespace}/${vmi.metadata.name}`);

  const launcherPod = (vmi: Obj, target?: { migration: string; avoid: string }): Obj => {
    const ip = addressOf(vmi);
    const cores = Number(vmi.spec?.domain?.cpu?.cores ?? 1) * Number(vmi.spec?.domain?.cpu?.sockets ?? 1);
    const memMi = Math.ceil(parseMi(vmi.spec?.domain?.memory?.guest ?? '1Gi')) + MEMORY_OVERHEAD_MI;
    const res = { cpu: `${Math.round((cores * 1000) / CPU_ALLOCATION_RATIO)}m`, memory: `${memMi}Mi` };
    const volumes = (vmi.spec?.volumes ?? []).filter((v: Obj) => v.dataVolume || v.persistentVolumeClaim).map((v: Obj) => ({ name: v.name, persistentVolumeClaim: { claimName: v.dataVolume?.name ?? v.persistentVolumeClaim?.claimName } }));
    return {
      apiVersion: 'v1', kind: 'Pod',
      metadata: {
        name: `virt-launcher-${vmi.metadata.name}-${rand()}`, namespace: vmi.metadata.namespace,
        labels: { ...(vmi.metadata.labels ?? {}), kubevirt: 'virt-launcher', 'kubevirt.io': 'virt-launcher', 'kubevirt.io/created-by': vmi.metadata.uid, 'vm.kubevirt.io/name': vmi.metadata.name, ...(target ? { 'kubevirt.io/migrationJobUID': target.migration } : {}) },
        annotations: { 'kubevirt.io/domain': vmi.metadata.name, 'kubevirt.io/migrationTransportUnix': 'true', 'kubectl.kubernetes.io/default-container': 'compute', 'ovn.kubernetes.io/virtualmachine': vmi.metadata.name, ...(ip ? { 'ovn.kubernetes.io/ip_address': ip } : {}) },
        ownerReferences: [{ apiVersion: KV, kind: 'VirtualMachineInstance', name: vmi.metadata.name, uid: vmi.metadata.uid, controller: true, blockOwnerDeletion: true }],
      },
      spec: {
        hostname: vmi.metadata.name,
        readinessGates: [{ conditionType: 'kubevirt.io/virtual-machine-unpaused' }],
        terminationGracePeriodSeconds: 210,
        containers: [{ name: 'compute', image: LAUNCHER_IMAGE, command: ['/usr/bin/virt-launcher-monitor'], resources: { requests: res, limits: { cpu: String(cores), memory: res.memory, 'devices.kubevirt.io/kvm': '1', 'devices.kubevirt.io/tun': '1' } } }],
        volumes,
        ...(target ? { affinity: { nodeAffinity: { requiredDuringSchedulingIgnoredDuringExecution: { nodeSelectorTerms: [{ matchExpressions: [{ key: 'kubernetes.io/hostname', operator: 'NotIn', values: [target.avoid] }] }] } } } } : {}),
      },
    };
  };

  const waitPod = async (ns: string, name: string, ms = 120_000): Promise<Obj | undefined> => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const p = await kube.getOr(`/api/v1/namespaces/${ns}/pods/${name}`);
      if (!p) return undefined;
      if (p.status?.phase === 'Running' && p.spec?.nodeName) return p;
      await sleep(300);
    }
    return undefined;
  };

  const unpause = async (p: Obj) => {
    const conds = [...(p.status?.conditions ?? []).filter((c: Obj) => c.type !== 'kubevirt.io/virtual-machine-unpaused'), { type: 'kubevirt.io/virtual-machine-unpaused', status: 'True', lastProbeTime: null, lastTransitionTime: now() }];
    await kube.merge(apiPath('v1', 'pods', p.metadata.namespace, p.metadata.name, 'status'), { status: { conditions: conds } }).catch(() => {});
  };

  const vmiStatus = (vmi: Obj, s: Obj) => kube.merge(apiPath(KV, 'virtualmachineinstances', vmi.metadata.namespace, vmi.metadata.name, 'status'), { status: s });

  /** Starts a VMI: the launcher pod, then Scheduling → Scheduled → Running. */
  const startVmi = async (vmi: Obj) => {
    const ns = vmi.metadata.namespace;
    const existing = ((await kube.get(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(`kubevirt.io/created-by=${vmi.metadata.uid}`)}`)).items ?? []) as Obj[];
    const pod = existing.find((p) => !p.metadata.deletionTimestamp && !p.metadata.labels?.['kubevirt.io/migrationJobUID']) ?? launcherPod(vmi);
    await vmiStatus(vmi, { phase: 'Scheduling', phaseTransitionTimestamps: [{ phase: 'Pending', phaseTransitionTimestamp: vmi.metadata.creationTimestamp }, { phase: 'Scheduling', phaseTransitionTimestamp: now() }], conditions: [{ type: 'Ready', status: 'False', reason: 'GuestNotRunning', message: 'Guest VM is not reported as running', lastProbeTime: null, lastTransitionTime: now() }], guestOSInfo: {}, qosClass: 'Burstable', launcherContainerImageVersion: LAUNCHER_IMAGE });
    if (!pod.metadata.uid) await kube.create(`/api/v1/namespaces/${ns}/pods`, pod);
    const running = await waitPod(ns, pod.metadata.name, 600_000);
    if (!running) return;
    const node: string = running.spec.nodeName;
    addresses.set(`${ns}/${vmi.metadata.name}`, running.status.podIP);
    await vmiStatus(vmi, { phase: 'Scheduled', nodeName: node });
    await sleep(stepMs);
    await unpause(running);
    const unshared = await unsharedClaim(vmi);
    const migratable = !unshared;
    let conds = setCondition([], { type: 'Ready', status: 'True', reason: '', message: '' });
    // KubeVirt v1.9.0 pkg/virt-handler/vm.go:1882 (the condition's message) and types.go:746 (its reason).
    conds = setCondition(conds, migratable ? { type: 'LiveMigratable', status: 'True', reason: '', message: '' } : { type: 'LiveMigratable', status: 'False', reason: 'DisksNotLiveMigratable', message: `cannot migrate VMI: PVC ${unshared} is not shared, live migration requires that all PVCs must be shared (using ReadWriteMany access mode)` });
    // StorageLiveMigratable is computed apart and a ReadWriteOnce claim does not lower it: storage migration is meant for such
    // volumes (KubeVirt v1.9.0 pkg/virt-handler/vm.go:1367–1400, calculateLiveStorageMigrationCondition; r04 m8-10/13).
    conds = setCondition(conds, { type: 'StorageLiveMigratable', status: 'True', reason: '', message: '' });
    await kube.merge(apiPath(KV, 'virtualmachineinstances', ns, vmi.metadata.name), { metadata: { labels: { 'kubevirt.io/nodeName': node } } });
    await vmiStatus(vmi, {
      phase: 'Running', nodeName: node, conditions: conds, activePods: { [running.metadata.uid]: node },
      interfaces: [{ name: 'default', interfaceName: 'eth0', ipAddress: running.status.podIP, ipAddresses: [running.status.podIP], mac: '02:00:00:' + [0, 0, 0].map(() => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':'), infoSource: 'domain, guest-agent', queueCount: 1, linkState: 'up' }],
      guestOSInfo: { id: 'cirros', name: 'CirrOS' }, migrationMethod: migratable ? 'LiveMigration' : undefined, selinuxContext: 'none', volumeStatus: volumeStatuses(vmi),
    });
    const h = histories.get(vmi.metadata.uid) ?? { nodes: [], migrations: 0, interrupted: false };
    if (h.nodes.at(-1) !== node) h.nodes.push(node);
    histories.set(vmi.metadata.uid, h);
    const owner = ownerVm(vmi);
    if (owner) vmOf.set(vmi.metadata.uid, owner);
    onLog(`${ns}/${vmi.metadata.name}: Running on ${node}`);
  };

  /** The first claim of the VMI that is not shared (ReadWriteMany), which keeps KubeVirt from live-migrating it. */
  const unsharedClaim = async (vmi: Obj): Promise<string | undefined> => {
    for (const v of vmi.spec?.volumes ?? []) {
      const claim = v.dataVolume?.name ?? v.persistentVolumeClaim?.claimName;
      if (!claim) continue;
      const pvc = await kube.getOr(`/api/v1/namespaces/${vmi.metadata.namespace}/persistentvolumeclaims/${claim}`);
      if (!(pvc?.spec?.accessModes ?? []).includes('ReadWriteMany')) return claim;
    }
    return undefined;
  };
  /** All the VMI's volumes are shared (ReadWriteMany), so KubeVirt can live-migrate it. */
  const liveMigratable = async (vmi: Obj) => !(await unsharedClaim(vmi));


  /** Live migration off the VMI's node: VMIM phases, a target pod, the switch, the source pod completing. */
  const migrate = async (vmi: Obj, reason: 'evacuation' | 'workload-update' | 'manual') => {
    const ns = vmi.metadata.namespace;
    const migrations = ((await kube.get(apiPath(KV, 'virtualmachineinstancemigrations', ns))).items ?? []) as Obj[];
    const unfinished = migrations.find((m) => m.spec?.vmiName === vmi.metadata.name && !['Succeeded', 'Failed'].includes(m.status?.phase));
    const source: string = unfinished ? vmi.status.migrationState?.sourceNode ?? vmi.status.nodeName : vmi.status.nodeName;
    const vmim = unfinished ?? await kube.create(apiPath(KV, 'virtualmachineinstancemigrations', ns), {
      apiVersion: KV, kind: 'VirtualMachineInstanceMigration',
      metadata: { name: `kubevirt-${reason}-${rand()}`, namespace: ns, labels: { 'kubevirt.io/vmi-name': vmi.metadata.name }, ...(reason === 'evacuation' ? { annotations: { 'kubevirt.io/evacuationMigration': vmi.status.nodeName } } : {}) },
      spec: { vmiName: vmi.metadata.name, ...(reason === 'evacuation' ? { priority: 'system-critical' } : {}) },
    });
    const mPath = apiPath(KV, 'virtualmachineinstancemigrations', ns, vmim.metadata.name);
    const phase = (p: string, extra: Obj = {}) => kube.merge(`${mPath}/status`, { status: { phase: p, phaseTransitionTimestamps: [{ phase: p, phaseTransitionTimestamp: now() }], ...extra } });
    if (!unfinished?.status?.phase) await phase('Pending');
    await vmiStatus(vmi, { evacuationNodeName: reason === 'evacuation' ? source : undefined });
    const pods = ((await kube.get(`/api/v1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(`kubevirt.io/created-by=${vmi.metadata.uid}`)}`)).items ?? []) as Obj[];
    const sourcePod = pods.find((p) => p.spec?.nodeName === source && p.status?.phase === 'Running');
    const target = pods.find((p) => p.metadata.labels?.['kubevirt.io/migrationJobUID'] === vmim.metadata.uid && !p.metadata.deletionTimestamp) ?? launcherPod(vmi, { migration: vmim.metadata.uid, avoid: source });
    // KubeVirt v1.9.0 migration.go: the migration stays Pending until its target pod exists. A pod the
    // ResourceQuota refuses gets a FailedCreate event on the VMI («Error creating pod: …exceeded
    // quota…») and the migration the condition RejectedByResourceQuota; the controller tries again
    // until the pod fits, and only then the migration goes to Scheduling (persona round 24.12.2026:
    // a drain in a full tenant waited with no word about why). On the stand the migration object
    // outlived the drain's timeout and the uncordon, and went on as soon as the quota had room.
    for (let refused = false; !target.metadata.uid; ) {
      try {
        Object.assign(target, await kube.create(`/api/v1/namespaces/${ns}/pods`, target));
      } catch (e) {
        if (!quotaRefused(e)) throw e;
        if (!refused) {
          refused = true;
          await kube.merge(`${mPath}/status`, { status: { phase: 'Pending', conditions: [{ type: 'migrationRejectedByResourceQuota', status: 'True', lastProbeTime: now(), lastTransitionTime: null }] } }).catch(() => {});
          onLog(`${ns}/${vmi.metadata.name}: migration ${vmim.metadata.name} waits, the target pod exceeds the quota`);
        }
        await recordEvent({ ...vmi, apiVersion: KV, kind: 'VirtualMachineInstance' }, 'Warning', 'FailedCreate', `Error creating pod: ${apiMessage(e)}`, 'virtualmachine-controller');
        await sleep(5000);
        const cur = await kube.getOr(apiPath(KV, 'virtualmachineinstances', ns, vmi.metadata.name));
        // The VMI is gone: nothing to move any more.
        if (stopped || !cur || cur.metadata.uid !== vmi.metadata.uid) {
          await phase('Failed', { conditions: [] });
          return;
        }
      }
    }
    await phase('Scheduling', { conditions: [] });
    // A workload update waits in Scheduling while no node has room for the target pod, and the VMI keeps running
    // with its old memory (claim2-vm-memory-growth.txt, part 3: event migrationTargetPodUnschedulable).
    const running = reason === 'workload-update' ? await waitTarget(vmim, target.metadata.name) : await waitPod(ns, target.metadata.name, 60_000);
    if (!running) {
      await phase('Failed');
      await kube.del(`/api/v1/namespaces/${ns}/pods/${target.metadata.name}`);
      await vmiStatus(vmi, { evacuationNodeName: null });
      onLog(`${ns}/${vmi.metadata.name}: migration failed, no node for the target pod`);
      return;
    }
    const targetNode: string = running.spec.nodeName;
    await phase('Scheduled');
    await sleep(stepMs / 2);
    await phase('PreparingTarget');
    await sleep(stepMs / 2);
    // The events KubeVirt v1.9.0 writes on the VMI during a live migration, in this order
    // (goldens/1.8.0/stand-c2-2026-12-24/05-vm-live-migration.txt): virt-handler on the target
    // cannot reach the new launcher's socket at first, prepares the target and listens.
    const kvmi = { ...vmi, apiVersion: KV, kind: 'VirtualMachineInstance' };
    await recordEvent(kvmi, 'Warning', 'SyncFailed', `unable to create virt-launcher client connection: No command socket found for vmi ${vmi.metadata.uid}`, 'virt-handler');
    await recordEvent(kvmi, 'Normal', 'PreparingTarget', 'VirtualMachineInstance Migration Target Prepared.', 'virt-handler');
    await recordEvent(kvmi, 'Normal', 'PreparingTarget', `Migration Target is listening at ${running.status?.podIP ?? ''}, on ports: ${30000 + Math.floor(Math.random() * 10000)},${30000 + Math.floor(Math.random() * 10000)}`, 'virt-handler');
    await phase('TargetReady');
    const start = vmi.status.migrationState?.migrationUid === vmim.metadata.uid ? vmi.status.migrationState.startTimestamp : now();
    await vmiStatus(vmi, { migrationState: { migrationUid: vmim.metadata.uid, sourceNode: source, targetNode, targetPod: target.metadata.name, startTimestamp: start, mode: 'PreCopy' } });
    // KubeVirt v1.9.0 keeps the same migrationState on the migration object (VirtualMachineInstanceMigrationStatus.MigrationState).
    await phase('Running', { migrationState: { migrationUid: vmim.metadata.uid, sourceNode: source, targetNode, targetPod: target.metadata.name, startTimestamp: start, mode: 'PreCopy' } });
    await recordEvent(kvmi, 'Normal', 'Migrating', 'VirtualMachineInstance is migrating.', 'virt-handler');
    await sleep(stepMs);
    await withStateMutation(async () => {
      await unpause(running);
      await kube.merge(apiPath(KV, 'virtualmachineinstances', ns, vmi.metadata.name), { metadata: { labels: { 'kubevirt.io/nodeName': targetNode } } });
      const stableIp = addressOf(vmi) ?? running.status.podIP;
      const iface = { ...(vmi.status.interfaces?.[0] ?? {}), ipAddress: stableIp, ipAddresses: [stableIp] };
      await vmiStatus(vmi, {
        nodeName: targetNode, evacuationNodeName: null, interfaces: [iface], activePods: { [running.metadata.uid]: targetNode },
        migrationState: { migrationUid: vmim.metadata.uid, sourceNode: source, targetNode, targetPod: target.metadata.name, startTimestamp: start, endTimestamp: now(), completed: true, mode: 'PreCopy', targetNodeDomainDetected: true, targetNodeDomainReadyTimestamp: now() },
      });
      await phase('Succeeded', { migrationState: { migrationUid: vmim.metadata.uid, sourceNode: source, targetNode, targetPod: target.metadata.name, startTimestamp: start, endTimestamp: now(), completed: true, mode: 'PreCopy' } });
      await recordEvent(kvmi, 'Normal', 'Migrated', `The VirtualMachineInstance migrated to node ${targetNode}.`, 'virt-handler');
      await recordEvent(kvmi, 'Warning', 'SyncFailed', 'rpc error: code = Canceled desc = grpc: the client connection is closing', 'virt-handler');
      await recordEvent(kvmi, 'Normal', 'Deleted', 'Signaled Deletion', 'virt-handler');
      // The source launcher exits once the domain left it: the pod completes, so a drain can evict it.
      if (sourcePod) {
        const t = now();
        await kube.merge(apiPath('v1', 'pods', ns, sourcePod.metadata.name, 'status'), {
          status: {
            phase: 'Succeeded',
            conditions: [{ type: 'Ready', status: 'False', reason: 'PodCompleted', lastTransitionTime: t }, { type: 'ContainersReady', status: 'False', reason: 'PodCompleted', lastTransitionTime: t }, { type: 'Initialized', status: 'True', lastTransitionTime: t }, { type: 'PodScheduled', status: 'True', lastTransitionTime: t }],
            containerStatuses: (sourcePod.status?.containerStatuses ?? []).map((c: Obj) => ({ ...c, ready: false, started: false, state: { terminated: { exitCode: 0, reason: 'Completed', finishedAt: t } } })),
          },
        }).catch(() => {});
      }
      const h = histories.get(vmi.metadata.uid) ?? { nodes: [source], migrations: 0, interrupted: false };
      if (h.nodes.at(-1) !== targetNode) {
        h.migrations++;
        h.nodes.push(targetNode);
        const owner = ownerVm(vmi);
        if (owner) vmTotals.set(owner, (vmTotals.get(owner) ?? 0) + 1);
      }
      histories.set(vmi.metadata.uid, h);
    });
    onLog(`${ns}/${vmi.metadata.name}: live-migrated from ${source} to ${targetNode}`);
  };

  /** Waits for a migration's target pod without a deadline; reports once when the scheduler finds no node for it. */
  const waitTarget = async (vmim: Obj, pod: string): Promise<Obj | undefined> => {
    const ns = vmim.metadata.namespace;
    let reported = false;
    const since = Date.now();
    while (!stopped) {
      const p = await kube.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
      if (!p || p.metadata.deletionTimestamp) return undefined;
      if (p.status?.phase === 'Running' && p.spec?.nodeName) return p;
      const unschedulable = (p.status?.conditions ?? []).some((c: Obj) => c.type === 'PodScheduled' && c.status === 'False') || (!p.spec?.nodeName && Date.now() - since > 5000);
      if (unschedulable && !reported) {
        reported = true;
        await event(vmim, 'Warning', 'migrationTargetPodUnschedulable', `Migration target pod for VMI [${ns}/${vmim.spec.vmiName}] is currently unschedulable.`);
        onLog(`${ns}/${vmim.spec.vmiName}: migration ${vmim.metadata.name} waits in Scheduling, no node has room for ${pod}`);
      }
      await sleep(500);
    }
    return undefined;
  };

  /**
   * An event as client-go's recorder writes it: the same object, reason and message again raise the
   * count and lastTimestamp of the one event instead of adding another.
   */
  const recorded = new Map<string, { name: string; count: number }>();
  const recordEvent = async (o: Obj, type: 'Normal' | 'Warning', reason: string, message: string, component: string) => {
    const key = `${o.metadata.namespace}/${o.kind}/${o.metadata.uid}/${reason}/${message}`;
    const seen = recorded.get(key);
    if (seen) {
      seen.count++;
      const ok = await kube.merge(apiPath('v1', 'events', o.metadata.namespace, seen.name), { count: seen.count, lastTimestamp: now() }).then(() => true, () => false);
      if (ok) return;
    }
    const name = `${o.metadata.name}.${rand(8)}`;
    recorded.set(key, { name, count: 1 });
    await kube.create(apiPath('v1', 'events', o.metadata.namespace), {
      apiVersion: 'v1', kind: 'Event',
      metadata: { name, namespace: o.metadata.namespace },
      involvedObject: { apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, namespace: o.metadata.namespace, uid: o.metadata.uid },
      type, reason, message, source: { component }, firstTimestamp: now(), lastTimestamp: now(), count: 1,
    }).catch(() => {});
  };

  const event = (o: Obj, type: 'Normal' | 'Warning', reason: string, message: string) => kube.create(apiPath('v1', 'events', o.metadata.namespace), {
    apiVersion: 'v1', kind: 'Event',
    metadata: { name: `${o.metadata.name}.${rand(8)}`, namespace: o.metadata.namespace },
    involvedObject: { apiVersion: o.apiVersion ?? KV, kind: o.kind ?? 'VirtualMachineInstanceMigration', name: o.metadata.name, namespace: o.metadata.namespace, uid: o.metadata.uid },
    type, reason, message, source: { component: 'virtualmachine-controller' }, firstTimestamp: now(), lastTimestamp: now(), count: 1,
  }).catch(() => {});

  /** The VirtualMachine controller: a VMI for a running strategy, the VM's printable status. */
  const reconcileVm = async (vm: Obj) => {
    if (vm.metadata.deletionTimestamp) return;
    const ns = vm.metadata.namespace;
    const name = vm.metadata.name;
    const strategy = vm.spec?.runStrategy ?? (vm.spec?.running === false ? 'Halted' : 'Always');
    const vmiPath = apiPath(KV, 'virtualmachineinstances', ns, name);
    let vmi = await kube.getOr(vmiPath);
    if (vmi && strategy === 'Halted') {
      await kube.merge(vmiPath, { metadata: { finalizers: null } }).catch(() => {});
      await kube.del(vmiPath);
      return;
    }
    if (vmi && (vmi.status?.phase === 'Failed' || vmi.status?.phase === 'Succeeded')) {
      // The VM controller replaces a finished VMI: this one goes now, a new one comes on the next round.
      await kube.merge(vmiPath, { metadata: { finalizers: null } }).catch(() => {});
      await kube.del(vmiPath);
      return;
    }
    if (!vmi && strategy !== 'Halted' && strategy !== 'Manual') {
      // KubeVirt waits for every DataVolume before launching the domain.
      for (const volume of vm.spec?.template?.spec?.volumes ?? []) {
        if (!volume.dataVolume) continue;
        const dv = await kube.getOr(apiPath(CDI, 'datavolumes', ns, volume.dataVolume.name));
        if (dv?.status?.phase !== 'Succeeded') return;
      }
      const size = await instanceSize(vm);
      const tpl = vm.spec?.template ?? {};
      // KubeVirt v1.9.0 with LiveUpdate gives a guest of at least 1Gi a hotplug ceiling of four times its boot size
      // (maxHotplugRatio 4): goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt, guest=1Gi maxGuest=4Gi.
      const maxGuest = parseMi(size.memory) >= 1024 ? miQ(parseMi(size.memory) * MAX_HOTPLUG_RATIO) : undefined;
      const domain = { ...(tpl.spec?.domain ?? {}), cpu: { cores: size.cores, sockets: size.sockets, threads: 1, model: tpl.spec?.domain?.cpu?.model ?? 'host-model' }, memory: { guest: size.memory, ...(maxGuest ? { maxGuest } : {}) }, resources: { requests: { memory: size.memory } } };
      if (domain.devices?.disks) domain.devices = { ...domain.devices, disks: domain.devices.disks.map((d: Obj) => ({ ...d, ...(d.disk ? { disk: { bus: 'virtio', ...d.disk } } : {}), ...(d.cdrom ? { cdrom: { bus: 'sata', ...d.cdrom } } : {}) })) };
      vmi = await kube.create(apiPath(KV, 'virtualmachineinstances', ns), {
        apiVersion: KV, kind: 'VirtualMachineInstance',
        metadata: {
          name, namespace: ns, labels: { ...(tpl.metadata?.labels ?? {}), 'kubevirt.io/vm': name }, annotations: { ...(tpl.metadata?.annotations ?? {}), 'kubevirt.io/cluster-instancetype-name': vm.spec?.instancetype?.name ?? '', 'dt.cozystack-kw/boot-template': JSON.stringify(tpl.spec ?? {}), 'kubevirt.io/vm-generation': String(vm.metadata.generation ?? 1), 'kubevirt.io/latest-observed-api-version': 'v1', 'kubevirt.io/storage-observed-api-version': 'v1' },
          ownerReferences: [{ apiVersion: KV, kind: 'VirtualMachine', name, uid: vm.metadata.uid, controller: true, blockOwnerDeletion: true }],
          finalizers: ['kubevirt.io/virtualMachineControllerFinalize'],
        },
        spec: { ...(tpl.spec ?? {}), domain },
      });
      await kube.merge(`${vmiPath}/status`, { status: { phase: 'Pending', phaseTransitionTimestamps: [{ phase: 'Pending', phaseTransitionTimestamp: now() }], memory: { guestAtBoot: size.memory, guestCurrent: size.memory, guestRequested: size.memory } } });
      await kube.merge(apiPath(KV, 'virtualmachines', ns, name, 'status'), { status: { printableStatus: 'Starting', created: true, ready: false, conditions: [{ type: 'Ready', status: 'False', reason: 'GuestNotRunning', message: 'Guest VM is not reported as running', lastProbeTime: null, lastTransitionTime: now() }] } });
      void once(`vmi ${ns}/${name}`, () => startVmi(vmi!));
      return;
    }
    if (vmi && !vmi.metadata.deletionTimestamp && ['Pending', 'Scheduling', 'Scheduled', undefined].includes(vmi.status?.phase) && strategy !== 'Halted') {
      void once(`vmi ${ns}/${name}`, () => startVmi(vmi!));
    }
    // KubeVirt v1.9.0 vm.go syncRestartRequired. Cozystack enables LiveUpdate: a new instance type reaches the
    // running VMI where KubeVirt can hotplug it, and disk and firmware changes need a restart. The original boot
    // template is retained. Memory, as a live Cozystack 1.8.0 stand showed it
    // (goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt): growing and shrinking both apply live, by a
    // migration to a new virt-launcher pod, while the new size stays between the boot size and maxGuest; below
    // 1Gi or above maxGuest the VM gets RestartRequired with the messages recorded there.
    let restartRequired = false;
    let restartMessage = 'a non-live-updatable field was changed in the template spec';
    if (vmi?.status?.phase === 'Running') {
      const previous = JSON.parse(vmi.metadata.annotations?.['dt.cozystack-kw/boot-template'] ?? '{}');
      const desired = structuredClone(vm.spec?.template?.spec ?? {});
      for (const spec of [previous, desired]) {
        if (spec.domain) { delete spec.domain.cpu; delete spec.domain.resources; delete spec.domain.memory; }
      }
      restartRequired = JSON.stringify(previous) !== JSON.stringify(desired);
      const size = await instanceSize(vm);
      const typeName = vm.spec?.instancetype?.name ?? '';
      if (!restartRequired && (vmi.spec.domain.cpu.cores !== size.cores || vmi.spec.domain.cpu.sockets !== size.sockets || vmi.spec.domain.memory.guest !== size.memory || vmi.metadata.annotations?.['kubevirt.io/cluster-instancetype-name'] !== typeName)) {
        const patch: Obj = {};
        const want = parseMi(size.memory);
        if (want !== parseMi(vmi.spec.domain.memory.guest)) {
          const boot = parseMi(vmi.status?.memory?.guestAtBoot ?? vmi.spec.domain.memory.guest);
          const max = vmi.spec.domain.memory.maxGuest ? parseMi(vmi.spec.domain.memory.maxGuest) : boot;
          if (want < 1024) {
            restartRequired = true;
            restartMessage = 'memory hotplug not supported, Memory hotplug is only available for VMs with at least 1Gi of guest memory';
          } else if (want > max) {
            restartRequired = true;
            restartMessage = 'memory hotplug not supported, Guest memory is greater than the configured maxGuest memory';
          } else if (want < boot) {
            // vm.go: not reproduced on the stand, whose machines booted with 1Gi, so this message is from the code.
            restartRequired = true;
            restartMessage = 'memory updated in template spec to a value lower than what the VM started with';
          } else if (!(await liveMigratable(vmi))) {
            // vm.go: a path seen only in the code; a VMDisk claim is ReadWriteMany in every class (golden 12).
            restartRequired = true;
            restartMessage = 'memory updated in template spec. Memory-hotplug is only available for migratable VMs';
          } else {
            patch.memory = { guest: size.memory };
            patch.resources = { requests: { memory: size.memory } };
          }
        }
        if (size.sockets < Number(vmi.spec.domain.cpu.sockets ?? 1)) {
          if (!restartRequired) restartMessage = 'Reduction of CPU socket count requires a restart';
          restartRequired = true;
        } else if (size.cores !== Number(vmi.spec.domain.cpu.cores ?? 1)) {
          restartRequired = true;
        } else if (size.sockets > Number(vmi.spec.domain.cpu.sockets ?? 1)) {
          patch.cpu = { cores: size.cores, sockets: size.sockets };
        }
        if (Object.keys(patch).length || !restartRequired) {
          await kube.merge(vmiPath, { metadata: { annotations: restartRequired ? {} : { 'kubevirt.io/cluster-instancetype-name': typeName } }, spec: { domain: patch } });
          if (patch.memory) await vmiStatus(vmi, { memory: { ...(vmi.status?.memory ?? {}), guestRequested: size.memory } });
          // The workload updater applies the change by a live migration to a launcher pod of the new size.
          if (Object.keys(patch).length && await liveMigratable(vmi)) void once(`vmi ${ns}/${name}`, async () => migrate(await kube.get(vmiPath), 'workload-update'));
          vmi = await kube.get(vmiPath);
        }
      }
    }
    const running = vmi?.status?.phase === 'Running';
    const guestReady = running && ready(vmi!);
    const want = { printableStatus: running ? (vmi?.status?.migrationState && !vmi.status.migrationState.completed ? 'Migrating' : 'Running') : vmi ? 'Starting' : 'Stopped', ready: guestReady, created: !!vmi };
    if (vm.status?.printableStatus !== want.printableStatus || vm.status?.ready !== want.ready || ready(vm, 'RestartRequired') !== restartRequired) {
      let conds = setCondition(vm.status?.conditions, guestReady ? { type: 'Ready', status: 'True', reason: '', message: '' } : { type: 'Ready', status: 'False', reason: running ? 'NodeUnresponsive' : 'GuestNotRunning', message: running ? 'VMI is not ready: its node does not answer' : 'Guest VM is not reported as running' });
      conds = restartRequired ? setCondition(conds, { type: 'RestartRequired', status: 'True', reason: '', message: restartMessage }) : conds.filter(c => c.type !== 'RestartRequired');
      await kube.merge(apiPath(KV, 'virtualmachines', ns, name, 'status'), { status: { ...want, conditions: conds, runStrategy: strategy, desiredGeneration: vm.metadata.generation, observedGeneration: vm.metadata.generation } });
    }
    // KubeVirt v1.9.0 pkg/instancetype: the VM controller stores the cluster instance type it resolved in a
    // ControllerRevision and points status.instancetypeRef at it (golden stand-c2-2026-12-24/08:
    // {"controllerRevisionRef":{"name":"vm-instance-custom-x1.medium-v1beta1-<uid>-1"},"kind":"VirtualMachineClusterInstancetype","name":"x1.medium"}).
    const typeName: string | undefined = vm.spec?.instancetype?.name;
    if (typeName && vm.status?.instancetypeRef?.name !== typeName) {
      const it = await kube.getOr(apiPath(IT, 'virtualmachineclusterinstancetypes', undefined, typeName));
      if (it) await kube.merge(apiPath(KV, 'virtualmachines', ns, name, 'status'), { status: { instancetypeRef: { kind: 'VirtualMachineClusterInstancetype', name: typeName, controllerRevisionRef: { name: `${name}-${typeName}-v1beta1-${it.metadata.uid}-1` } } } });
    }
  };

  /**
   * Node checks: evacuate VMIs off nodes with the drain taint; a VMI on a node that
   * stopped answering stays where it is, not ready (virt-handler there is
   * silent, and its launcher pod still exists, Terminating once the
   * not-ready toleration of 300 s runs out); a VMI whose launcher pod is gone
   * or ended fails, and the VM controller starts another one.
   */
  const nodesTick = async () => {
    const disks = ((await kube.get(`/apis/${CDI}/datavolumes`)).items ?? []) as Obj[];
    for (const dv of disks) if (dv.status?.phase === 'CloneScheduled' && !dv.metadata.deletionTimestamp) void once(`dv ${dv.metadata.namespace}/${dv.metadata.name} ${dv.metadata.uid}`, () => importDv(dv));
    const nodes = ((await kube.get('/api/v1/nodes')).items ?? []) as Obj[];
    const byName = new Map(nodes.map((n) => [n.metadata.name, n]));
    const vmis = ((await kube.get(`/apis/${KV}/virtualmachineinstances`)).items ?? []) as Obj[];
    for (const vmi of vmis) {
      if (vmi.status?.phase !== 'Running' || vmi.metadata.deletionTimestamp) continue;
      const key = `vmi ${vmi.metadata.namespace}/${vmi.metadata.name}`;
      const node = byName.get(vmi.status.nodeName);
      if (!node || !ready(node)) {
        if (ready(vmi)) {
          await once(key, async () => {
            await vmiStatus(vmi, { conditions: setCondition(vmi.status.conditions, { type: 'Ready', status: 'False', reason: 'NodeUnresponsive', message: `virt-handler on node ${vmi.status.nodeName} is not responsive` }) });
            const h = histories.get(vmi.metadata.uid);
            if (h) h.interrupted = true;
            onLog(`${vmi.metadata.namespace}/${vmi.metadata.name}: node ${vmi.status.nodeName} stopped answering, the VMI waits for it`);
          });
        }
        continue;
      }
      const migrating0 = vmi.status?.migrationState && !vmi.status.migrationState.completed;
      if (!migrating0) {
        const pods = ((await kube.get(`/api/v1/namespaces/${vmi.metadata.namespace}/pods?labelSelector=${encodeURIComponent(`kubevirt.io/created-by=${vmi.metadata.uid}`)}`)).items ?? []) as Obj[];
        const alive = pods.some((p) => !p.metadata.deletionTimestamp && (p.status?.phase === 'Running' || p.status?.phase === 'Pending'));
        if (!alive) {
          await once(key, async () => {
            await vmiStatus(vmi, { phase: 'Failed', reason: 'PodTerminating', conditions: setCondition(vmi.status.conditions, { type: 'Ready', status: 'False', reason: 'PodTerminating', message: 'virt-launcher pod has ended' }) });
            const h = histories.get(vmi.metadata.uid);
            if (h) h.interrupted = true;
            onLog(`${vmi.metadata.namespace}/${vmi.metadata.name}: its launcher pod ended, the VMI failed`);
          });
          continue;
        }
        // The node answers again with the launcher still running (a throttled tab): the guest is ready again.
        if (!ready(vmi)) await vmiStatus(vmi, { conditions: setCondition(vmi.status.conditions, { type: 'Ready', status: 'True', reason: '', message: '' }) });
      }
      const migrating = vmi.status?.migrationState && !vmi.status.migrationState.completed;
      // Each VMI migrates on its own, as the migration controller of KubeVirt handles every VMI in
      // its own work item: a migration that waits for quota room must not hold the evacuation of
      // the other machines on the node (exam e2e 29.12.2026: a refused machine of one tenant kept
      // another tenant's machine on srv2 for twenty minutes).
      const drainTaint = (node.spec?.taints ?? []).some((t: Obj) => t.key === DRAIN_TAINT && t.effect === 'NoSchedule');
      if ((migrating || drainTaint || vmi.status?.evacuationNodeName) && ready(vmi, 'LiveMigratable')) void once(key, () => migrate(vmi, 'evacuation'));
    }
    // Finalizer of the VMI: KubeVirt removes it once the domain is gone.
    for (const vmi of vmis) {
      if (vmi.metadata.deletionTimestamp && (vmi.metadata.finalizers ?? []).length) {
        await kube.merge(apiPath(KV, 'virtualmachineinstances', vmi.metadata.namespace, vmi.metadata.name), { metadata: { finalizers: null } }).catch(() => {});
      }
    }
    const vms = ((await kube.get(`/apis/${KV}/virtualmachines`)).items ?? []) as Obj[];
    for (const vm of vms) await once(`vm ${vm.metadata.namespace}/${vm.metadata.name}`, () => reconcileVm(vm));
  };

  const stopDv = kube.informer(`/apis/${CDI}/datavolumes`, (type, dv) => {
    if (type !== 'DELETED' && !['Succeeded', 'Failed'].includes(dv.status?.phase) && !dv.metadata.deletionTimestamp) void once(`dv ${dv.metadata.namespace}/${dv.metadata.name} ${dv.metadata.uid}`, () => importDv(dv));
  });
  const stopVm = kube.informer(`/apis/${KV}/virtualmachines`, (type, vm) => {
    if (type !== 'DELETED') void once(`vm ${vm.metadata.namespace}/${vm.metadata.name}`, () => reconcileVm(vm));
  });
  // A migration someone created (kubectl apply of a VirtualMachineInstanceMigration): the migration
  // controller takes it as it is. The tab has no admission webhooks, so the checks of KubeVirt
  // v1.9.0 migration-create-admitter.go (the VMI exists, is not final, is migratable, no other
  // migration is in flight) fail the object with the webhook's message instead of refusing it.
  const stopVmim = kube.informer(`/apis/${KV}/virtualmachineinstancemigrations`, (type, m) => {
    if (type !== 'ADDED' || m.status?.phase || m.metadata.deletionTimestamp || /^kubevirt-(evacuation|workload-update)-/.test(m.metadata.name)) return;
    void once(`vmim ${m.metadata.namespace}/${m.metadata.name}`, async () => {
      const ns = m.metadata.namespace;
      const vmi = await kube.getOr(apiPath(KV, 'virtualmachineinstances', ns, m.spec?.vmiName ?? ''));
      const mPath = apiPath(KV, 'virtualmachineinstancemigrations', ns, m.metadata.name);
      const refuse = async (message: string) => {
        await kube.merge(`${mPath}/status`, { status: { phase: 'Failed', phaseTransitionTimestamps: [{ phase: 'Failed', phaseTransitionTimestamp: now() }] } }).catch(() => {});
        await event(m, 'Warning', 'FailedMigration', `admission webhook "migration-create-validator.kubevirt.io" denied the request: ${message}`);
        onLog(`${ns}/${m.metadata.name}: ${message}`);
      };
      if (!vmi) return refuse(`the VMI "${ns}/${m.spec?.vmiName}" does not exist`);
      if (['Failed', 'Succeeded'].includes(vmi.status?.phase)) return refuse('Cannot migrate VMI in finalized state.');
      const c = (vmi.status?.conditions ?? []).find((x: Obj) => x.type === 'LiveMigratable' && x.status === 'False');
      if (c) return refuse(`Cannot migrate VMI, Reason: ${c.reason}, Message: ${c.message}`);
      const others = ((await kube.get(apiPath(KV, 'virtualmachineinstancemigrations', ns))).items ?? []) as Obj[];
      const inflight = others.find((o) => o.metadata.uid !== m.metadata.uid && o.spec?.vmiName === vmi.metadata.name && o.status?.phase && !['Succeeded', 'Failed'].includes(o.status.phase));
      if (inflight) return refuse(`in-flight migration detected. Active migration job (${inflight.metadata.uid}) is currently already in progress for VMI ${vmi.metadata.name}.`);
      // Another round may hold the VMI for a moment (its status, an evacuation): wait for it, then migrate.
      while (!stopped && busy.has(`vmi ${ns}/${vmi.metadata.name}`)) await sleep(500);
      await once(`vmi ${ns}/${vmi.metadata.name}`, async () => migrate(await kube.get(apiPath(KV, 'virtualmachineinstances', ns, vmi.metadata.name)), 'manual'));
    });
  });
  let ticking = false;
  const timer = setInterval(() => {
    if (ticking) return;
    ticking = true;
    void nodesTick().catch((e) => onLog(`kubevirt: ${String(e)}`)).finally(() => { ticking = false; });
  }, 2000);

  return {
    history: (uid) => {
      const h = histories.get(uid);
      const owner = vmOf.get(uid);
      return h && { ...h, vmMigrations: owner ? vmTotals.get(owner) ?? h.migrations : h.migrations };
    },
    stop() {
      stopped = true;
      clearInterval(timer);
      stopDv();
      stopVm();
      stopVmim();
    },
  };
}

const EVICTION_WEBHOOK = 'virt-launcher-eviction-interceptor.kubevirt.io';

/**
 * KubeVirt v1.9.0's eviction webhook (virt-launcher-eviction-interceptor.kubevirt.io) for an
 * eviction of a pod: undefined lets the eviction through, a string is the message of the 429
 * refusal. The launcher of a live-migratable VMI is never evicted: the first request marks the
 * VMI for evacuation (status.evacuationNodeName, condition EvictionRequested), which starts the
 * live migration, and every later one is refused while the evacuation is in progress. Recorded
 * on the stand: goldens/1.8.0/stand-luks-2026-12-24/05-drain-quota-migration.txt.
 */
export async function launcherEvictionRefusal(kube: Kube, ns: string, name: string): Promise<string | undefined> {
  const pod = await kube.getOr(`/api/v1/namespaces/${ns}/pods/${name}`);
  if (!pod || pod.metadata?.labels?.['kubevirt.io'] !== 'virt-launcher' || pod.status?.phase !== 'Running' || pod.metadata.deletionTimestamp) return undefined;
  const owner = (pod.metadata.ownerReferences ?? []).find((o: Obj) => o.kind === 'VirtualMachineInstance');
  if (!owner) return undefined;
  const path = apiPath(KV, 'virtualmachineinstances', ns, owner.name);
  const vmi = await kube.getOr(path);
  if (!vmi || vmi.metadata.uid !== owner.uid || vmi.status?.nodeName !== pod.spec?.nodeName) return undefined;
  if (!(vmi.status?.conditions ?? []).some((c: Obj) => c.type === 'LiveMigratable' && c.status === 'True')) return undefined;
  const what = `Eviction triggered evacuation of VMI "${ns}/${owner.name}"`;
  if (vmi.status?.evacuationNodeName) return `admission webhook "${EVICTION_WEBHOOK}" denied the request: Evacuation in progress: ${what}`;
  await kube.merge(`${path}/status`, { status: { evacuationNodeName: pod.spec.nodeName, conditions: setCondition(vmi.status?.conditions, { type: 'EvictionRequested', status: 'True', reason: 'EvictionRequested', message: 'VMI is marked for eviction' }) } });
  return `admission webhook "${EVICTION_WEBHOOK}" denied the request: ${what}`;
}
