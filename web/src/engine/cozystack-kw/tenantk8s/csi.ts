// Volumes of a tenant cluster, as the kubevirt CSI driver of Cozystack v1.8.0
// provisions them. The addon packages/system/kubevirt-csi-node gives the
// tenant cluster the StorageClasses `replicated` (default) and `kubevirt`,
// provisioner csi.kubevirt.io, parameters infraStorageClassName and bus scsi,
// allowVolumeExpansion, reclaim policy Delete (unset). Its controller
// (packages/apps/kubernetes/templates/csi/deploy.yaml) runs in the tenant's
// namespace of the platform with --infra-cluster-namespace=<that namespace>
// and --infra-cluster-labels=cluster.x-k8s.io/cluster-name=<release>; for a
// PVC of the tenant cluster it creates a blank DataVolume named after the
// volume (`pvc-<uid of the inner claim>`) in the infra class, and CDI makes the
// PVC of the same name there. That claim counts against the tenant's
// requests.storage, and when the quota refuses it, provisioning fails with the
// quota's own message. Deleting the inner claim deletes the PV (Delete) and the
// DataVolume with its claim. Hotplugging the disk into the worker VM is not
// modelled: pods inside the tab do not read their volumes.

import { ApiError, apiPath, now, type Kube, type Obj } from '../client';

const CDI = 'cdi.kubevirt.io/v1beta1';
const DRIVER = 'csi.kubevirt.io';
export const TENANT_STORAGE_CLASSES: Record<string, { infra: string; isDefault: boolean }> = {
  replicated: { infra: 'replicated', isDefault: true },
  kubevirt: { infra: 'replicated', isDefault: false },
};

const message = (e: unknown) => {
  if (e instanceof ApiError) { try { return JSON.parse(e.body).message ?? e.body; } catch { return e.body; } }
  return String(e);
};

async function provisioningFailed(tenant: Kube, pvc: Obj, sc: string, err: string): Promise<void> {
  const ns = pvc.metadata.namespace;
  const name = `${pvc.metadata.name}.provisioningfailed`;
  const path = apiPath('v1', 'events', ns, name);
  // kubernetes-csi external-provisioner controller.go: ProvisioningFailed, "failed to provision volume with StorageClass ...".
  const text = `failed to provision volume with StorageClass "${sc}": rpc error: code = Unknown desc = ${err}`;
  const old = await tenant.getOr(path);
  if (old) { await tenant.merge(path, { count: (old.count ?? 1) + 1, lastTimestamp: now(), message: text }); return; }
  await tenant.ensure(apiPath('v1', 'events', ns), { apiVersion: 'v1', kind: 'Event', metadata: { name, namespace: ns }, involvedObject: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', name: pvc.metadata.name, namespace: ns, uid: pvc.metadata.uid }, type: 'Warning', reason: 'ProvisioningFailed', message: text, source: { component: `${DRIVER}_kcsi-controller` }, firstTimestamp: now(), lastTimestamp: now(), count: 1 });
}

/** One round of the CSI controller for tenant cluster `release` whose infra namespace is `ns`. */
export async function syncTenantVolumes(management: Kube, tenant: Kube, ns: string, release: string): Promise<void> {
  for (const [name, c] of Object.entries(TENANT_STORAGE_CLASSES)) {
    if (await tenant.getOr(`/apis/storage.k8s.io/v1/storageclasses/${name}`)) continue;
    await tenant.ensure('/apis/storage.k8s.io/v1/storageclasses', { apiVersion: 'storage.k8s.io/v1', kind: 'StorageClass', metadata: { name, ...(c.isDefault ? { annotations: { 'storageclass.kubernetes.io/is-default-class': 'true' } } : {}) }, provisioner: DRIVER, allowVolumeExpansion: true, reclaimPolicy: 'Delete', volumeBindingMode: 'Immediate', parameters: { infraStorageClassName: c.infra, bus: 'scsi' } });
  }
  const claims: Obj[] = (await tenant.getOr('/api/v1/persistentvolumeclaims'))?.items ?? [];
  const wanted = new Set<string>();
  for (const pvc of claims) {
    const sc = pvc.spec?.storageClassName ?? Object.keys(TENANT_STORAGE_CLASSES).find((k) => TENANT_STORAGE_CLASSES[k].isDefault)!;
    const cls = TENANT_STORAGE_CLASSES[sc];
    if (!cls || pvc.metadata.deletionTimestamp) continue;
    const volume = `pvc-${pvc.metadata.uid}`;
    wanted.add(volume);
    const size = pvc.spec?.resources?.requests?.storage ?? '1Gi';
    const accessModes = pvc.spec?.accessModes ?? ['ReadWriteOnce'];
    const dvPath = apiPath(CDI, 'datavolumes', ns, volume);
    if (!(await management.getOr(dvPath))) {
      // The claim CDI will make for the DataVolume: ask the API first, so a quota refusal reaches the inner claim's events.
      const claim = { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { name: volume, namespace: ns }, spec: { accessModes: ['ReadWriteMany'], volumeMode: 'Block', resources: { requests: { storage: size } }, storageClassName: cls.infra } };
      try { await management.req('POST', `${apiPath('v1', 'persistentvolumeclaims', ns)}?dryRun=All`, claim); }
      catch (e) { await provisioningFailed(tenant, pvc, sc, message(e)); continue; }
      await management.ensure(apiPath(CDI, 'datavolumes', ns), { apiVersion: CDI, kind: 'DataVolume', metadata: { name: volume, namespace: ns, labels: { 'cluster.x-k8s.io/cluster-name': release } }, spec: { source: { blank: {} }, storage: { accessModes: ['ReadWriteMany'], volumeMode: 'Block', resources: { requests: { storage: size } }, storageClassName: cls.infra } } });
      continue;
    }
    if (pvc.status?.phase === 'Bound') continue;
    const infra = await management.getOr(apiPath('v1', 'persistentvolumeclaims', ns, volume));
    if (infra?.status?.phase !== 'Bound') continue;
    // The PV the external-provisioner creates; the tenant's own PV controller binds the claim to it.
    await tenant.ensure('/api/v1/persistentvolumes', { apiVersion: 'v1', kind: 'PersistentVolume', metadata: { name: volume, annotations: { 'pv.kubernetes.io/provisioned-by': DRIVER, 'volume.kubernetes.io/provisioner-deletion-secret-name': '' } }, spec: { capacity: { storage: size }, accessModes, persistentVolumeReclaimPolicy: 'Delete', storageClassName: sc, volumeMode: pvc.spec?.volumeMode ?? 'Filesystem', csi: { driver: DRIVER, volumeHandle: volume, fsType: 'ext4', volumeAttributes: { bus: 'scsi', infraStorageClassName: cls.infra } }, claimRef: { apiVersion: 'v1', kind: 'PersistentVolumeClaim', namespace: pvc.metadata.namespace, name: pvc.metadata.name, uid: pvc.metadata.uid } } });
  }
  // DeleteVolume for claims that are gone (reclaim policy Delete): the PV inside, the DataVolume and its claim outside.
  const disks: Obj[] = ((await management.getOr(`${apiPath(CDI, 'datavolumes', ns)}?labelSelector=${encodeURIComponent(`cluster.x-k8s.io/cluster-name=${release}`)}`))?.items ?? []).filter((d: Obj) => String(d.metadata.name).startsWith('pvc-'));
  for (const dv of disks) {
    if (wanted.has(dv.metadata.name) || dv.metadata.deletionTimestamp) continue;
    await tenant.del(`/api/v1/persistentvolumes/${dv.metadata.name}`);
    await management.del(apiPath(CDI, 'datavolumes', ns, dv.metadata.name));
    await management.del(apiPath('v1', 'persistentvolumeclaims', ns, dv.metadata.name));
  }
}
