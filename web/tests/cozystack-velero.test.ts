// The Velero strategy of Cozystack v1.8.0 (state/velero.ts) on an in-memory
// API server: what internal/backupcontroller/velerostrategy_controller.go does
// to a VMInstance and a VMDisk on backup, in-place restore, a restore into a
// child tenant's namespace, and the refusals with the controller's messages;
// the Plan's job names of factory/backupjob.go. The heavy test
// cozystack-backups-e2e.test.ts runs the same path on the real API servers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { readArchive, resourceArchive } from '../src/engine/cozystack-kw/state/backup-archive';
import { veleroDriver, veleroState } from '../src/engine/cozystack-kw/state/velero';
import { startBackups } from '../src/engine/cozystack-kw/state/backups';

const NS = 'tenant-academy';
const VELERO = 'velero.io/v1';

/** A small API server: objects by path, generateName, merge patches, label selectors, finalizers. */
function memoryApi() {
  const objects = new Map<string, Obj>();
  let counter = 0;
  const parse = (url: string) => {
    const [path, query = ''] = url.split('?');
    const seg = path.split('/').filter(Boolean);
    const [group, version, rest] = seg[0] === 'api' ? ['', seg[1], seg.slice(2)] : [seg[1], seg[2], seg.slice(3)];
    const namespaced = rest[0] === 'namespaces' && rest.length >= 3;
    const [ns, plural, name, sub] = namespaced ? [rest[1], rest[2], rest[3], rest[4]] : [undefined, rest[0], rest[1], rest[2]];
    const selector = new URLSearchParams(query).get('labelSelector');
    return { group, version, ns, plural, name, sub, selector };
  };
  const key = (group: string, plural: string, ns: string | undefined, name: string) => `${group}/${plural}/${ns ?? ''}/${name}`;
  const merge = (target: Obj, patch: Obj): Obj => {
    const out: Obj = { ...target };
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) delete out[k];
      else if (typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = merge(out[k], v);
      else out[k] = v;
    }
    return out;
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const notFound = (p: ReturnType<typeof parse>) => json({ kind: 'Status', message: `${p.plural} "${p.name}" not found`, reason: 'NotFound' }, 404);
  const kube = new Kube(async (url, init) => {
    const method = init?.method ?? 'GET';
    const p = parse(url);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (method === 'GET' && !p.name) {
      const pairs = (p.selector ?? '').split(',').filter(Boolean).map((s) => s.split('='));
      const items = [...objects.entries()].filter(([k]) => k.startsWith(`${p.group}/${p.plural}/${p.ns ?? ''}`) && (p.ns !== undefined || k.startsWith(`${p.group}/${p.plural}/`)))
        .map(([, o]) => o).filter((o) => (p.ns === undefined || o.metadata.namespace === p.ns) && pairs.every(([k, v]) => o.metadata.labels?.[k] === v));
      return json({ items, metadata: { resourceVersion: String(counter) } });
    }
    const k = key(p.group, p.plural, p.ns, p.name ?? body?.metadata?.name);
    if (method === 'GET') return objects.has(k) ? json(objects.get(k)) : notFound(p);
    if (method === 'POST') {
      const name = body.metadata.name ?? `${body.metadata.generateName}${(++counter).toString(36).padStart(5, 'x')}`;
      const k2 = key(p.group, p.plural, p.ns, name);
      if (objects.has(k2)) return json({ kind: 'Status', reason: 'AlreadyExists' }, 409);
      const o = { ...body, metadata: { ...body.metadata, name, ...(p.ns ? { namespace: p.ns } : {}), uid: `uid-${++counter}`, resourceVersion: String(counter), generation: 1, creationTimestamp: new Date().toISOString() } };
      objects.set(k2, o);
      return json(o, 201);
    }
    const current = objects.get(k);
    if (!current) return notFound(p);
    if (method === 'PATCH') {
      let next = merge(current, body);
      if (JSON.stringify(next.spec) !== JSON.stringify(current.spec)) next = { ...next, metadata: { ...next.metadata, generation: current.metadata.generation + 1 } };
      if (next.metadata.deletionTimestamp && !next.metadata.finalizers?.length) { objects.delete(k); return json(next); }
      objects.set(k, next);
      return json(next);
    }
    if (method === 'DELETE') {
      if (current.metadata.finalizers?.length) objects.set(k, { ...current, metadata: { ...current.metadata, deletionTimestamp: new Date().toISOString() } });
      else objects.delete(k);
      return json({ kind: 'Status', status: 'Success' });
    }
    return json({}, 405);
  });
  return { kube, objects };
}

const strategySpec = (prefix: 'vm-instance' | 'vm-disk') => {
  // packages/system/backupstrategy-controller/templates/strategy-velero-{vminstance,vmdisk}-default.yaml
  const selectors = [
    { matchLabels: { 'app.kubernetes.io/instance': `${prefix}-{{ .Application.metadata.name }}` } },
    { matchLabels: { 'apps.cozystack.io/application.kind': '{{ .Application.kind }}', 'apps.cozystack.io/application.name': '{{ .Application.metadata.name }}' } },
  ];
  const vm = ['helmreleases.helm.toolkit.fluxcd.io', 'virtualmachines.kubevirt.io', 'virtualmachineinstances.kubevirt.io', 'pods', 'persistentvolumeclaims', 'configmaps', 'secrets', 'controllerrevisions.apps'];
  const disk = ['helmreleases.helm.toolkit.fluxcd.io', 'persistentvolumeclaims', 'configmaps'];
  const common = { includeClusterResources: false, storageLocation: 'cozy-default', snapshotVolumes: true, snapshotMoveData: true, ttl: '720h0m0s', itemOperationTimeout: '24h0m0s' };
  return prefix === 'vm-instance'
    ? { template: { restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors, includedResources: vm, includeClusterResources: false, excludedResources: ['datavolumes.cdi.kubevirt.io'] }, spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors, includedResources: [...vm.slice(0, 4), 'datavolumes.cdi.kubevirt.io', ...vm.slice(4)], ...common } } }
    : { template: { restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors, includedResources: disk, includeClusterResources: false }, spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors, includedResources: disk, ...common } } };
};

/** The objects a VMInstance `billing` with the VMDisk `cirros` has on 1.8.0, running. */
async function platform() {
  const api = memoryApi();
  const { kube } = api;
  const c = (path: string, o: Obj) => kube.create(path, o);
  for (const name of [NS, 'cozy-velero']) await c('/api/v1/namespaces', { metadata: { name } });
  await c('/api/v1/namespaces', { metadata: { name: `${NS}-check`, labels: { 'tenant.cozystack.io/tenant-root': '', [`tenant.cozystack.io/${NS}`]: '', [`tenant.cozystack.io/${NS}-check`]: '' } } });
  await c('/api/v1/namespaces', { metadata: { name: 'tenant-other', labels: { 'tenant.cozystack.io/tenant-root': '', 'tenant.cozystack.io/tenant-other': '' } } });
  s3store.ensureBucket('cozy-backups-bucket');
  await c(`/apis/${VELERO}/namespaces/cozy-velero/backupstoragelocations`, { metadata: { name: 'cozy-default' }, spec: { provider: 'aws', default: false, objectStorage: { bucket: 'cozy-backups-bucket', prefix: 'velero' } } });
  for (const prefix of ['vm-instance', 'vm-disk'] as const) await c('/apis/strategy.backups.cozystack.io/v1alpha1/veleroes', { metadata: { name: `cozy-default-velero-${prefix.replace('vm-', 'vm')}` }, spec: strategySpec(prefix) });
  const apps = `/apis/apps.cozystack.io/v1alpha1/namespaces/${NS}`;
  await c(`${apps}/vmdisks`, { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMDisk', metadata: { name: 'cirros' }, spec: { source: { http: { url: 'https://example.org/cirros.img' } }, storage: '1Gi', storageClass: 'replicated' } });
  await c(`${apps}/vminstances`, { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMInstance', metadata: { name: 'billing' }, spec: { instanceType: 'u1.small', runStrategy: 'Always', disks: [{ name: 'cirros' }] } });
  const hr = `/apis/helm.toolkit.fluxcd.io/v2/namespaces/${NS}/helmreleases`;
  await c(hr, { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: 'vm-disk-cirros', labels: { 'apps.cozystack.io/application.kind': 'VMDisk', 'apps.cozystack.io/application.name': 'cirros' } }, spec: { values: { storage: '1Gi' } } });
  await c(hr, { apiVersion: 'helm.toolkit.fluxcd.io/v2', kind: 'HelmRelease', metadata: { name: 'vm-instance-billing', labels: { 'apps.cozystack.io/application.kind': 'VMInstance', 'apps.cozystack.io/application.name': 'billing' } }, spec: { values: { runStrategy: 'Always', disks: [{ name: 'cirros' }] } } });
  await c(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes`, { apiVersion: 'cdi.kubevirt.io/v1beta1', kind: 'DataVolume', metadata: { name: 'vm-disk-cirros', labels: { 'app.kubernetes.io/instance': 'vm-disk-cirros' } }, spec: { source: { http: { url: 'https://example.org/cirros.img' } } } });
  const pvc = await c(`/api/v1/namespaces/${NS}/persistentvolumeclaims`, { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { name: 'vm-disk-cirros', labels: { 'app.kubernetes.io/instance': 'vm-disk-cirros' }, annotations: { 'cdi.kubevirt.io/storage.populatedFor': 'vm-disk-cirros', 'pv.kubernetes.io/bind-completed': 'yes' } }, spec: { accessModes: ['ReadWriteMany'], resources: { requests: { storage: '1Gi' } }, storageClassName: 'replicated', volumeMode: 'Block', volumeName: 'pvc-cirros' } });
  await c('/api/v1/persistentvolumes', { apiVersion: 'v1', kind: 'PersistentVolume', metadata: { name: 'pvc-cirros' }, spec: { persistentVolumeReclaimPolicy: 'Delete', claimRef: { kind: 'PersistentVolumeClaim', namespace: NS, name: 'vm-disk-cirros', uid: pvc.metadata.uid } } });
  await c(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachines`, { apiVersion: 'kubevirt.io/v1', kind: 'VirtualMachine', metadata: { name: 'vm-instance-billing', labels: { 'app.kubernetes.io/instance': 'vm-instance-billing' } }, spec: { runStrategy: 'Always', template: { metadata: { labels: { 'app.kubernetes.io/instance': 'vm-instance-billing' } }, spec: { volumes: [{ name: 'cirros', dataVolume: { name: 'vm-disk-cirros' } }] } } } });
  await c(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachineinstances`, { apiVersion: 'kubevirt.io/v1', kind: 'VirtualMachineInstance', metadata: { name: 'vm-instance-billing', labels: { 'app.kubernetes.io/instance': 'vm-instance-billing' }, ownerReferences: [{ kind: 'VirtualMachine', name: 'vm-instance-billing' }] } });
  await c(`/api/v1/namespaces/${NS}/pods`, { apiVersion: 'v1', kind: 'Pod', metadata: { name: 'virt-launcher-vm-instance-billing-abcde', labels: { 'app.kubernetes.io/instance': 'vm-instance-billing', 'kubevirt.io': 'virt-launcher', 'vm.kubevirt.io/name': 'vm-instance-billing' }, annotations: { 'ovn.kubernetes.io/ip_address': '10.244.0.10' } }, spec: { volumes: [{ name: 'cirros', persistentVolumeClaim: { claimName: 'vm-disk-cirros' } }] }, status: { phase: 'Running' } });
  return api;
}

describe('Velero strategy of Cozystack 1.8.0 for virtual machines', () => {
  let api: Awaited<ReturnType<typeof platform>>;
  let driver: ReturnType<typeof veleroDriver>;
  const get = (path: string) => api.kube.get(path);
  const getOr = (path: string) => api.kube.getOr(path);
  const events = async (name: string) => (await get(`/api/v1/namespaces/${NS}/events`)).items.filter((e: Obj) => e.involvedObject.name === name);
  /** KubeVirt: a halted VM loses its VMI and launcher pod. */
  const kubevirt = async () => {
    const vm = await getOr(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachines/vm-instance-billing`);
    if (vm?.spec?.runStrategy !== 'Halted') return;
    await api.kube.del(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachineinstances/vm-instance-billing`);
    await api.kube.del(`/api/v1/namespaces/${NS}/pods/virt-launcher-vm-instance-billing-abcde`);
  };
  const backup = async (name: string, kind: 'VMInstance' | 'VMDisk', app: string) => {
    await api.kube.create(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backupjobs`, { apiVersion: 'backups.cozystack.io/v1alpha1', kind: 'BackupJob', metadata: { name }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind, name: app }, backupClassName: 'cozy-default' } });
    const ref = { apiGroup: 'strategy.backups.cozystack.io', kind: 'Velero', name: kind === 'VMInstance' ? 'cozy-default-velero-vminstance' : 'cozy-default-velero-vmdisk' };
    for (let i = 0; i < 10; i++) {
      await driver.backupJob(await get(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backupjobs/${name}`), ref, {});
      await driver.server();
    }
    return get(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backupjobs/${name}`);
  };
  const restore = async (name: string, backupName: string, spec: Obj = {}) => {
    const path = `/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/restorejobs`;
    await api.kube.create(path, { apiVersion: 'backups.cozystack.io/v1alpha1', kind: 'RestoreJob', metadata: { name }, spec: { backupRef: { name: backupName }, ...spec } });
    for (let i = 0; i < 20; i++) {
      const j = await get(`${path}/${name}`);
      if (['Succeeded', 'Failed'].includes(j.status?.phase)) return j;
      await driver.restoreJob(j, await get(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backups/${backupName}`));
      await driver.server();
      await kubevirt();
    }
    return get(`${path}/${name}`);
  };

  beforeEach(async () => {
    api = await platform();
    veleroState.copies.clear(); veleroState.restores.clear();
    driver = veleroDriver(api.kube, () => {}, () => undefined);
  });

  it('backs up a VMInstance as createVeleroBackup does: generateName, owner labels, disk selectors, underlying resources', async () => {
    const job = await backup('billing-backup', 'VMInstance', 'billing');
    expect(job.status).toMatchObject({ phase: 'Succeeded', backupRef: { name: 'billing-backup' } });
    const [vb] = (await get(`/apis/${VELERO}/namespaces/cozy-velero/backups`)).items;
    expect(vb.metadata.name).toMatch(/^tenant-academy\.billing-backup-.{5}$/);
    expect(vb.metadata.labels).toEqual({ 'backups.cozystack.io/owned-by.BackupJobName': 'billing-backup', 'backups.cozystack.io/owned-by.BackupJobNamespace': NS });
    const ur = { dataVolumes: [{ dataVolumeName: 'vm-disk-cirros', applicationName: 'cirros' }], ip: '10.244.0.10' };
    expect(JSON.parse(vb.metadata.annotations['backups.cozystack.io/underlying-resources'])).toEqual(ur);
    expect(vb.spec.includedNamespaces).toEqual([NS]);
    expect(vb.spec.orLabelSelectors).toEqual([
      { matchLabels: { 'app.kubernetes.io/instance': 'vm-instance-billing' } },
      { matchLabels: { 'apps.cozystack.io/application.kind': 'VMInstance', 'apps.cozystack.io/application.name': 'billing' } },
      { matchLabels: { 'apps.cozystack.io/application.kind': 'VMDisk', 'apps.cozystack.io/application.name': 'cirros' } },
    ]);
    expect(vb.status).toMatchObject({ phase: 'Completed', backupItemOperationsAttempted: 1 });
    const b = await get(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backups/billing-backup`);
    expect(b.spec.driverMetadata).toEqual({ 'velero.io/backup-name': vb.metadata.name, 'velero.io/backup-namespace': 'cozy-velero' });
    expect(b.status).toEqual({ phase: 'Ready', artifact: { uri: `velero://cozy-velero/${vb.metadata.name}` }, underlyingResources: ur });
    expect((await events('billing-backup')).map((e: Obj) => [e.type, e.reason, e.message, e.source.component])).toEqual([['Normal', 'VeleroBackupCreated', 'Created Velero Backup cozy-velero/tenant-academy.billing-backup-', 'backup-controller']]);
    // The archive holds the selected objects and the VM's disk as additional items.
    const files = Object.keys(await readArchive(s3store.get('cozy-backups-bucket', `velero/backups/${vb.metadata.name}/${vb.metadata.name}.tar.gz`)!.data!));
    expect(files).toEqual(expect.arrayContaining([
      `resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/${NS}/vm-instance-billing.json`,
      `resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/${NS}/vm-disk-cirros.json`,
      `resources/virtualmachines.kubevirt.io/namespaces/${NS}/vm-instance-billing.json`,
      `resources/datavolumes.cdi.kubevirt.io/namespaces/${NS}/vm-disk-cirros.json`,
      `resources/persistentvolumeclaims/namespaces/${NS}/vm-disk-cirros.json`,
    ]));
  });

  it('fails a BackupJob of a missing application with the API error', async () => {
    const job = await backup('ghost-backup', 'VMInstance', 'ghost');
    expect(job.status.phase).toBe('Failed');
    expect(job.status.message).toBe('failed to create Velero Backup: vminstances.apps.cozystack.io "ghost" not found');
    expect(job.status.conditions).toEqual([expect.objectContaining({ type: 'Ready', status: 'False', reason: 'BackupFailed', message: job.status.message })]);
  });

  it('restores a VMInstance in place: suspends, halts, keeps the disk as -orig-<hash>, restores, resumes', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    const job = await restore('billing-restore', 'billing-backup');
    expect(job.status.phase).toBe('Succeeded');
    expect(job.metadata.finalizers ?? []).toEqual([]);
    expect(job.status.conditions).toEqual([expect.objectContaining({ type: 'PreparationStarted', status: 'True', reason: 'Preparing', message: "suspending the target's HelmReleases and keeping its disks aside" })]);
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('billing-restore'))), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 4);
    const kept = `vm-disk-cirros-orig-${hash}`;
    const [vr] = (await get(`/apis/${VELERO}/namespaces/cozy-velero/restores`)).items;
    expect(vr.metadata.name).toMatch(/^tenant-academy\.billing-restore-.{5}$/);
    const messages = (await events('billing-restore')).map((e: Obj) => e.message);
    expect(messages).toEqual(expect.arrayContaining([
      'Suspended HelmRelease vm-instance-billing', 'Suspended HelmRelease vm-disk-cirros',
      'Waiting for VM vm-instance-billing to shut down', 'VM vm-instance-billing is halted',
      `Keep old PVC vm-disk-cirros as ${kept} (PV: pvc-cirros)`, 'Deleted DataVolume vm-disk-cirros',
      'Pre-restore preparation complete', `Created Velero Restore cozy-velero/${vr.metadata.name}`,
    ]));
    expect(vr.spec).toMatchObject({ backupName: expect.stringMatching(/^tenant-academy\.billing-backup-/), existingResourcePolicy: 'update', includedNamespaces: [NS], excludedResources: ['datavolumes.cdi.kubevirt.io'], resourceModifier: { kind: 'ConfigMap', name: 'restore-modifiers-tenant-academy-billing-restore' } });
    expect(vr.spec.namespaceMapping).toBeUndefined();
    expect(vr.status.phase).toBe('Completed');
    // The current disk is kept on its volume, with the policy it had.
    const orig = await get(`/api/v1/namespaces/${NS}/persistentvolumeclaims/${kept}`);
    expect(orig.spec.volumeName).toBe('pvc-cirros');
    expect(orig.metadata.annotations).toMatchObject({ 'backups.cozystack.io/original-reclaim-policy': 'Delete', 'backups.cozystack.io/restore-job-uid': job.metadata.uid });
    const pv = await get('/api/v1/persistentvolumes/pvc-cirros');
    expect(pv.spec).toMatchObject({ persistentVolumeReclaimPolicy: 'Retain', claimRef: { name: kept, uid: orig.metadata.uid } });
    // Velero recreated the claim from the backup, unbound, and restored the objects.
    const disk = await get(`/api/v1/namespaces/${NS}/persistentvolumeclaims/vm-disk-cirros`);
    expect(disk.spec.volumeName).toBeUndefined();
    expect(disk.metadata.labels).toMatchObject({ 'velero.io/restore-name': vr.metadata.name });
    expect(disk.metadata.annotations['cdi.kubevirt.io/storage.populatedFor']).toBe('vm-disk-cirros');
    expect(await getOr(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes/vm-disk-cirros`)).toBeUndefined();
    for (const name of ['vm-instance-billing', 'vm-disk-cirros']) expect((await get(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${NS}/helmreleases/${name}`)).spec.suspend).toBeUndefined();
    const vm = await get(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachines/vm-instance-billing`);
    expect(vm.spec.runStrategy).toBe('Always');
    expect(vm.spec.template.metadata.annotations).toEqual({ 'ovn.kubernetes.io/ip_address': '10.244.0.10' });
    expect(await getOr(`/api/v1/namespaces/cozy-velero/configmaps/restore-modifiers-tenant-academy-billing-restore`)).toBeUndefined();
    expect(veleroState.restores.get(`${NS}/billing-restore`)).toEqual({ source: `${NS}/billing`, target: `${NS}/billing`, dataMatched: true });
  });

  it('refuses a new name in the same namespace with the controller message', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    const job = await restore('billing-copy', 'billing-backup', { targetApplicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMInstance', name: 'billing-copy' } });
    const message = 'restoring to the same namespace with a different application name is not supported due to Velero DataUpload limitations: data is always uploaded to PVCs with the original name. Use options.targetNamespace to restore into a different namespace';
    expect(job.status).toMatchObject({ phase: 'Failed', message });
    expect(job.status.conditions).toEqual([expect.objectContaining({ type: 'Ready', status: 'False', reason: 'RestoreFailed', message })]);
    expect(job.status.startedAt).toBeUndefined();
    expect((await get(`/apis/${VELERO}/namespaces/cozy-velero/restores`)).items).toEqual([]);
    expect((await get(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachines/vm-instance-billing`)).spec.runStrategy).toBe('Always');
  });

  it('restores a copy into a child tenant through options.targetNamespace, leaving the source running', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    const job = await restore('billing-check', 'billing-backup', { options: { targetNamespace: `${NS}-check` } });
    expect(job.status.phase).toBe('Succeeded');
    const [vr] = (await get(`/apis/${VELERO}/namespaces/cozy-velero/restores`)).items;
    expect(vr.spec.namespaceMapping).toEqual({ [NS]: `${NS}-check` });
    expect((await events('billing-check')).map((e: Obj) => e.message)).toContain('Restore to copy: skipping source application preparation');
    for (const name of ['vm-instance-billing', 'vm-disk-cirros']) {
      expect((await get(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${NS}-check/helmreleases/${name}`)).metadata.labels['velero.io/restore-name']).toBe(vr.metadata.name);
      expect((await get(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${NS}/helmreleases/${name}`)).spec.suspend).toBeUndefined();
    }
    expect((await get(`/api/v1/namespaces/${NS}-check/persistentvolumeclaims/vm-disk-cirros`)).spec.volumeName).toBeUndefined();
    // claim3-velero-copy-ip-mac.txt: a copy into another namespace gets new addresses; no OVN address is carried over.
    expect((await get(`/apis/kubevirt.io/v1/namespaces/${NS}-check/virtualmachines/vm-instance-billing`)).spec.template.metadata?.annotations?.['ovn.kubernetes.io/ip_address']).toBeUndefined();
    expect((await get(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachines/vm-instance-billing`)).spec.runStrategy).toBe('Always');
    expect(await getOr(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachineinstances/vm-instance-billing`)).toBeDefined();
    expect((await get(`/api/v1/namespaces/${NS}/persistentvolumeclaims`)).items.map((p: Obj) => p.metadata.name)).toEqual(['vm-disk-cirros']);
    // A second copy into the same namespace finds the application there.
    const again = await restore('billing-check-2', 'billing-backup', { options: { targetNamespace: `${NS}-check` } });
    expect(again.status.message).toBe(`target application "billing" already exists in namespace "${NS}-check"; set options.failIfTargetExists=false to overwrite`);
  });

  it('gives a copy new addresses with keepOriginalIpAndMac: false as well, as the live 1.8.0 stand did', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    const job = await restore('billing-check', 'billing-backup', { options: { targetNamespace: `${NS}-check`, keepOriginalIpAndMac: false } });
    expect(job.status.phase).toBe('Succeeded');
    const annotations = (await get(`/apis/kubevirt.io/v1/namespaces/${NS}-check/virtualmachines/vm-instance-billing`)).spec.template.metadata?.annotations ?? {};
    expect(annotations['ovn.kubernetes.io/ip_address']).toBeUndefined();
    expect(annotations['ovn.kubernetes.io/mac_address']).toBeUndefined();
  });

  it('refuses a target namespace that is missing or outside the tenant', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    expect((await restore('to-missing', 'billing-backup', { options: { targetNamespace: 'tenant-nowhere' } })).status.message).toBe('target namespace "tenant-nowhere" does not exist; create it before requesting a cross-namespace restore');
    expect((await restore('to-other', 'billing-backup', { options: { targetNamespace: 'tenant-other' } })).status.message).toBe(`target namespace "tenant-other" is not within tenant "${NS}"; a cross-tenant restore is not allowed`);
  });

  it('refuses an in-place VMDisk restore while a running VM mounts the disk, changing nothing', async () => {
    await backup('cirros-backup', 'VMDisk', 'cirros');
    const job = await restore('cirros-restore', 'cirros-backup');
    expect(job.status.message).toBe('pre-restore preparation failed: the disk is in use by pod/virt-launcher-vm-instance-billing-abcde (PVC vm-disk-cirros); stop the VM that uses it, or restore that VMInstance instead, then create a new RestoreJob; nothing was changed');
    expect((await get(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${NS}/helmreleases/vm-disk-cirros`)).spec.suspend).toBeUndefined();
  });

  it('a damaged archive ends the Velero Restore PartiallyFailed and the job names what preparation left', async () => {
    await backup('billing-backup', 'VMInstance', 'billing');
    const [vb] = (await get(`/apis/${VELERO}/namespaces/cozy-velero/backups`)).items;
    s3store.putBinary('cozy-backups-bucket', `velero/backups/${vb.metadata.name}/${vb.metadata.name}.tar.gz`, new Blob(['corrupt archive']));
    const job = await restore('broken-restore', 'billing-backup');
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('broken-restore'))), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 4);
    const message = `Velero Restore failed with phase: PartiallyFailed; preparation suspended HelmRelease vm-instance-billing, vm-disk-cirros and kept the original data in PVC vm-disk-cirros-orig-${hash}; if Velero restored the HelmRelease it is resumed and the disk may have been recreated, so check what the disk holds before relying on it`;
    expect(job.status).toMatchObject({ phase: 'Failed', message });
    expect((await events('broken-restore')).find((e: Obj) => e.reason === 'RestoreFailed')).toMatchObject({ type: 'Warning', message });
  });
});

describe('Plan jobs of Cozystack 1.8.0', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
  afterEach(() => { vi.useRealTimers(); });
  it('names the BackupJob <plan>-<scheduled minute> (factory/backupjob.go) and defaults the application group', async () => {
    const { kube } = memoryApi();
    await kube.create('/api/v1/namespaces', { metadata: { name: NS } });
    await kube.create(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/plans`, { apiVersion: 'backups.cozystack.io/v1alpha1', kind: 'Plan', metadata: { name: 'billing-nightly' }, spec: { applicationRef: { kind: 'VMInstance', name: 'billing' }, backupClassName: 'cozy-default', schedule: { type: 'cron', cron: '0 3 * * *' } } });
    const at = Date.UTC(2026, 11, 17, 3, 0, 0);
    vi.setSystemTime(at + 400);
    const emulator = startBackups({ client: kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {}, stepMs: 3_600_000 }) as ReturnType<typeof startBackups> & { tick(): Promise<void> };
    try {
      let jobs: Obj[] = [];
      for (let i = 0; i < 100 && !jobs.length; i++) {
        await emulator.tick();
        jobs = (await kube.get(`/apis/backups.cozystack.io/v1alpha1/namespaces/${NS}/backupjobs`)).items;
        if (!jobs.length) await new Promise((r) => setTimeout(r, 20));
      }
      expect(jobs.map((j: Obj) => j.metadata.name)).toEqual([`billing-nightly-${at / 60_000}`]);
      expect(jobs[0].spec).toEqual({ applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMInstance', name: 'billing' }, backupClassName: 'cozy-default', planRef: { name: 'billing-nightly' } });
    } finally { emulator.stop(); }
  });
});

// A namespace of a nested tenant makes the path of a HelmRelease longer than the
// 100 bytes of a ustar name: Go's archive/tar (Velero) splits it into the prefix field.
describe('the resource archive', () => {
  it('keeps a path longer than 100 bytes whole, in the ustar prefix and name fields', async () => {
    const long = 'resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/tenant-vellum-nordline/vm-instance-legacy.json';
    expect(long.length).toBeGreaterThan(100);
    const blob = await resourceArchive({ [long]: '{"a":1}', 'metadata/version': '1' });
    expect(await readArchive(blob)).toEqual({ [long]: '{"a":1}', 'metadata/version': '1' });
    const tar = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const field = (start: number, length: number) => new TextDecoder().decode(tar.subarray(start, start + length)).replace(/\0.*$/s, '');
    expect([field(345, 155), field(0, 100)]).toEqual(['resources/helmreleases.helm.toolkit.fluxcd.io/namespaces/tenant-vellum-nordline', 'vm-instance-legacy.json']);
  });
});

describe('the resource archive, past the ustar prefix', () => {
  it('names a path that does not split with a PAX extended header', async () => {
    const long = `resources/secrets/namespaces/tenant-vellum-nordline/${'s'.repeat(120)}`;
    expect(await readArchive(await resourceArchive({ [long]: 'x', 'metadata/version': '1' }))).toEqual({ [long]: 'x', 'metadata/version': '1' });
  });
});
