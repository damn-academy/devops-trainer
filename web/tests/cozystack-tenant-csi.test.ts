// The kubevirt CSI driver of a tenant cluster (tenantk8s/csi.ts): a PVC in
// cluster front becomes a DataVolume `pvc-<uid>` in tenant-academy, counted by
// the tenant's quota, refused with the quota's message when it does not fit,
// and deleted with the inner claim.

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { syncTenantVolumes } from '../src/engine/cozystack-kw/tenantk8s/csi';

/** Objects by path; lists by collection prefix; POST with ?dryRun=All may be refused by `refuse`. */
function api(refuse?: (path: string, body: Obj) => string | undefined) {
  const objects = new Map<string, Obj>();
  const kube = new Kube(async (path, init) => {
    const method = init?.method ?? 'GET';
    const [p, query = ''] = path.split('?');
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (method === 'GET') {
      if (objects.has(p)) return Response.json(objects.get(p));
      // A list in one namespace, or across namespaces (the key without its /namespaces/<ns> part).
      const items = [...objects.entries()].filter(([k]) => {
        const flat = k.replace(/\/namespaces\/[^/]+(?=\/[^/]+\/[^/]+$)/, '');
        return (k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes('/')) || (!p.includes('/namespaces/') && flat.startsWith(`${p}/`) && !flat.slice(p.length + 1).includes('/'));
      }).map(([, v]) => v)
        .filter((o) => !query.includes('labelSelector') || Object.entries(o.metadata.labels ?? {}).some(([k, v]) => decodeURIComponent(query).includes(`${k}=${v}`)));
      return /\/(persistentvolumeclaims|persistentvolumes|datavolumes|storageclasses|events)$/.test(p) ? Response.json({ items }) : new Response('{}', { status: 404 });
    }
    if (method === 'POST') {
      const why = refuse?.(p, body);
      if (why) return new Response(JSON.stringify({ kind: 'Status', message: why }), { status: 403 });
      if (query.includes('dryRun')) return Response.json(body);
      const key = `${p}/${body.metadata.name}`;
      if (objects.has(key)) return new Response('{}', { status: 409 });
      objects.set(key, body);
      return Response.json(body);
    }
    if (method === 'PATCH') { objects.set(p, { ...objects.get(p), ...body }); return Response.json(objects.get(p)); }
    if (method === 'DELETE') { objects.delete(p); return Response.json({}); }
    return Response.json({});
  });
  return { kube, objects };
}

const NS = 'tenant-academy';
const claim = (name: string, uid: string, size: string): Obj => ({ apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { name, namespace: 'default', uid }, spec: { accessModes: ['ReadWriteOnce'], resources: { requests: { storage: size } } }, status: { phase: 'Pending' } });

describe('volumes of a tenant cluster through kubevirt CSI', () => {
  it('gives the inner claim a DataVolume in the tenant namespace, a PV once it is bound, and removes both with the claim', async () => {
    const m = api();
    const t = api();
    t.objects.set('/api/v1/namespaces/default/persistentvolumeclaims/data', claim('data', 'u1', '3Gi'));
    await syncTenantVolumes(m.kube, t.kube, NS, 'kubernetes-front');
    expect(t.objects.get('/apis/storage.k8s.io/v1/storageclasses/replicated')).toMatchObject({ provisioner: 'csi.kubevirt.io', reclaimPolicy: 'Delete', parameters: { infraStorageClassName: 'replicated', bus: 'scsi' }, metadata: { annotations: { 'storageclass.kubernetes.io/is-default-class': 'true' } } });
    const dv = m.objects.get(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes/pvc-u1`)!;
    expect(dv).toMatchObject({ metadata: { labels: { 'cluster.x-k8s.io/cluster-name': 'kubernetes-front' } }, spec: { source: { blank: {} }, storage: { resources: { requests: { storage: '3Gi' } }, storageClassName: 'replicated' } } });
    // CDI binds the claim outside (here by hand); the provisioner then creates the PV inside.
    m.objects.set(`/api/v1/namespaces/${NS}/persistentvolumeclaims/pvc-u1`, { metadata: { name: 'pvc-u1', namespace: NS }, status: { phase: 'Bound' } });
    await syncTenantVolumes(m.kube, t.kube, NS, 'kubernetes-front');
    expect(t.objects.get('/api/v1/persistentvolumes/pvc-u1')).toMatchObject({ spec: { capacity: { storage: '3Gi' }, persistentVolumeReclaimPolicy: 'Delete', csi: { driver: 'csi.kubevirt.io', volumeHandle: 'pvc-u1' }, claimRef: { name: 'data', uid: 'u1' } } });
    t.objects.delete('/api/v1/namespaces/default/persistentvolumeclaims/data');
    await syncTenantVolumes(m.kube, t.kube, NS, 'kubernetes-front');
    expect(m.objects.has(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes/pvc-u1`)).toBe(false);
    expect(m.objects.has(`/api/v1/namespaces/${NS}/persistentvolumeclaims/pvc-u1`)).toBe(false);
    expect(t.objects.has('/api/v1/persistentvolumes/pvc-u1')).toBe(false);
  });

  it('reports the tenant quota refusal on the inner claim and creates nothing outside', async () => {
    const refusal = 'persistentvolumeclaims "pvc-u2" is forbidden: exceeded quota: tenant-quota, requested: requests.storage=500Gi, used: requests.storage=68Gi, limited: requests.storage=200Gi';
    const m = api((path) => (path.endsWith('/persistentvolumeclaims') ? refusal : undefined));
    const t = api();
    t.objects.set('/api/v1/namespaces/default/persistentvolumeclaims/big', claim('big', 'u2', '500Gi'));
    await syncTenantVolumes(m.kube, t.kube, NS, 'kubernetes-front');
    await syncTenantVolumes(m.kube, t.kube, NS, 'kubernetes-front');
    expect(m.objects.has(`/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes/pvc-u2`)).toBe(false);
    const e = t.objects.get('/api/v1/namespaces/default/events/big.provisioningfailed')!;
    expect(e).toMatchObject({ reason: 'ProvisioningFailed', type: 'Warning', count: 2 });
    expect(e.message).toBe(`failed to provision volume with StorageClass "replicated": rpc error: code = Unknown desc = ${refusal}`);
  });
});
