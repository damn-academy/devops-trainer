import { afterEach, describe, expect, it } from 'vitest';
import { apiPath, type Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { startCnpg } from '../src/engine/cozystack-kw/cnpg';
import { startKubevirt } from '../src/engine/cozystack-kw/kubevirt';

const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));
function fixture(objects: [string, Obj][]) {
  const store = new Map(objects);
  const created: Obj[] = [];
  const get = async (path: string) => {
    if (store.has(path)) return structuredClone(store.get(path)!);
    const base = path.split('?')[0];
    return { items: [...store].filter(([key]) => key.startsWith(base + '/') && !key.slice(base.length + 1).includes('/')).map(([, value]) => structuredClone(value)) };
  };
  const kube = {
    get, getOr: async (path: string) => store.has(path) ? get(path) : undefined,
    merge: async (path: string, patch: Obj) => {
      const key = path.replace(/\/status$/, '');
      const old = store.get(key)!;
      const next = { ...old, ...patch, metadata: { ...old?.metadata, ...patch.metadata }, status: { ...old?.status, ...patch.status }, spec: { ...old?.spec, ...patch.spec } };
      store.set(key, next); return structuredClone(next);
    },
    create: async (path: string, obj: Obj) => { created.push(obj); const saved = { ...obj, metadata: { ...obj.metadata, uid: 'new-uid' } }; store.set(`${path}/${obj.metadata.name}`, saved); return saved; },
    ensure: async (path: string, obj: Obj) => { if (store.has(`${path}/${obj.metadata.name}`)) return; return kube.create(path, obj); },
    del: async (path: string) => { store.delete(path); },
    informer: (path: string, callback: (type: string, obj: Obj) => void) => {
      for (const [key, obj] of objects) if (key.startsWith(path + '/') && !key.slice(path.length + 1).includes('/')) callback('ADDED', structuredClone(obj));
      return () => {};
    },
  };
  return { kube: kube as unknown as Kube, store, created };
}
const meta = (name: string) => ({ name, namespace: 'default', uid: name });
const pgPath = '/apis/postgresql.cnpg.io/v1/clusters/db';

describe('E3 resumes saved operations', () => {
  it('finishes a promotion interrupted between role patches', async () => {
    const cluster = { metadata: meta('db'), spec: { instances: 2 }, status: { phase: 'Failing over', currentPrimary: 'db-1', targetPrimary: 'db-2' } };
    const path = apiPath('postgresql.cnpg.io/v1', 'clusters', 'default', 'db');
    const f = fixture([[pgPath, cluster], [path, cluster], ...['db-1', 'db-2'].map((name): [string, Obj] => [`/api/v1/namespaces/default/pods/${name}`, { metadata: meta(name), status: { phase: 'Running' } }])]);
    const emulator = startCnpg(f.kube, undefined, 0); stops.push(() => emulator.stop());
    await expect.poll(() => f.store.get(path)?.status.currentPrimary).toBe('db-2');
    expect(f.store.get('/api/v1/namespaces/default/pods/db-1')?.metadata.labels.role).toBe('replica');
    expect(f.store.get('/api/v1/namespaces/default/pods/db-2')?.metadata.labels.role).toBe('primary');
  });

  it('resumes Scheduling using the existing launcher UID', async () => {
    const vm = { metadata: meta('vm'), spec: { runStrategy: 'Always' } };
    const vmi = { metadata: meta('vm'), spec: {}, status: { phase: 'Scheduling' } };
    const pod = { metadata: { ...meta('launcher'), uid: 'original-launcher', labels: {} }, spec: { nodeName: 'srv1' }, status: { phase: 'Running', podIP: '10.244.0.20' } };
    const vmiPath = apiPath('kubevirt.io/v1', 'virtualmachineinstances', 'default', 'vm');
    const f = fixture([['/apis/kubevirt.io/v1/virtualmachines/vm', vm], [apiPath('kubevirt.io/v1', 'virtualmachines', 'default', 'vm'), vm], [vmiPath, vmi], ['/api/v1/namespaces/default/pods/launcher', pod]]);
    const emulator = startKubevirt(f.kube, undefined, 0); stops.push(() => emulator.stop());
    await expect.poll(() => f.store.get(vmiPath)?.status.phase).toBe('Running');
    expect(f.created.filter((obj) => obj.kind === 'Pod')).toHaveLength(0);
    expect(f.store.get(vmiPath)?.status.activePods).toEqual({ 'original-launcher': 'srv1' });
  });

  it('continues a partially imported DataVolume', async () => {
    const dv = { metadata: meta('disk'), spec: { storage: {} }, status: { phase: 'ImportInProgress', progress: '75.00%' } };
    const path = apiPath('cdi.kubevirt.io/v1beta1', 'datavolumes', 'default', 'disk');
    const f = fixture([['/apis/cdi.kubevirt.io/v1beta1/datavolumes/disk', dv], [path, dv], ['/api/v1/namespaces/default/persistentvolumeclaims/disk', { metadata: meta('disk'), status: { phase: 'Bound' } }], ['/api/v1/namespaces/default/pods/importer-disk', { metadata: meta('importer-disk'), status: { phase: 'Running' } }]]);
    // The real create returns 409 for restored objects, as ensure expects.
    const original = f.kube.create.bind(f.kube);
    f.kube.create = async (collection, obj) => {
      if (f.store.has(`${collection}/${obj.metadata.name}`)) {
        const { ApiError } = await import('../src/engine/cozystack-kw/client'); throw new ApiError(409, 'AlreadyExists');
      }
      return original(collection, obj);
    };
    const emulator = startKubevirt(f.kube, undefined, 0); stops.push(() => emulator.stop());
    await expect.poll(() => f.store.get(path)?.status.phase).toBe('Succeeded');
    expect(f.store.get(path)?.status.progress).toBe('100.0%');
    expect(f.created).toHaveLength(0);
  });
  it('finishes a saved migration using its original target pod and VMIM', async () => {
    const vmi = { metadata: meta('migrating-vm'), spec: {}, status: { phase: 'Running', nodeName: 'srv1', conditions: [{ type: 'Ready', status: 'True' }, { type: 'LiveMigratable', status: 'True' }], interfaces: [{ ipAddress: '10.244.0.20' }], migrationState: { migrationUid: 'migration', sourceNode: 'srv1', targetNode: 'srv2', targetPod: 'target', startTimestamp: '2026-01-01T00:00:00Z' } } };
    const path = apiPath('kubevirt.io/v1', 'virtualmachineinstances', 'default', 'migrating-vm');
    const f = fixture([
      ['/apis/kubevirt.io/v1/virtualmachineinstances/migrating-vm', vmi], [path, vmi],
      ...['srv1', 'srv2'].map((name): [string, Obj] => [`/api/v1/nodes/${name}`, { metadata: { name }, spec: {}, status: { conditions: [{ type: 'Ready', status: 'True' }] } }]),
      [apiPath('kubevirt.io/v1', 'virtualmachineinstancemigrations', 'default', 'migration'), { metadata: meta('migration'), spec: { vmiName: 'migrating-vm' }, status: { phase: 'Running' } }],
      ...[['source', 'srv1'], ['target', 'srv2']].map(([name, node]): [string, Obj] => [`/api/v1/namespaces/default/pods/${name}`, { metadata: { ...meta(name), labels: name === 'target' ? { 'kubevirt.io/migrationJobUID': 'migration' } : {} }, spec: { nodeName: node }, status: { phase: 'Running', podIP: '10.244.0.20' } }]),
    ]);
    const emulator = startKubevirt(f.kube, undefined, 0); stops.push(() => emulator.stop());
    await expect.poll(() => f.store.get(path)?.status.migrationState.completed, { timeout: 5000 }).toBe(true);
    expect(f.store.get(path)?.status.nodeName).toBe('srv2');
    // The emulator records the Events virt-handler writes during a migration (kubevirt.ts recordEvent);
    // what must not be created again is the target pod or the migration object.
    expect(f.created.filter((obj) => obj.kind !== 'Event')).toHaveLength(0);
    expect(emulator.history('migrating-vm')?.migrations).toBe(1);
  });

});
