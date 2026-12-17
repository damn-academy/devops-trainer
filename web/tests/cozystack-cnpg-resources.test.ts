import { describe, expect, it } from 'vitest';
import type { Kube, Obj } from '../src/engine/cozystack-kw/client';
import { sameResources } from '../src/engine/cozystack-kw/cnpg';

describe('CNPG pod resources', () => {
  it('compares quantities by value, as the API server canonicalizes them in a Pod', () => {
    expect(sameResources({ requests: { cpu: '500m', memory: '1Gi' }, limits: { cpu: '1', memory: '1Gi' } }, { requests: { cpu: 0.5, memory: '1024Mi' }, limits: { cpu: '1000m', memory: '1Gi' } })).toBe(true);
    expect(sameResources({ requests: { cpu: '500m' } }, { requests: { cpu: '1' } })).toBe(false);
    expect(sameResources({ requests: { cpu: '500m' } }, { requests: { cpu: '500m', memory: '1Gi' } })).toBe(false);
  });
});

describe('CNPG restart-context parameters (persona report 14-alexey: max_connections was never applied)', () => {
  it('restarts the replica, then the primary, and SHOW then answers the new value', async () => {
    const { startCnpg } = await import('../src/engine/cozystack-kw/cnpg');
    const { psqlSession } = await import('../src/engine/cozystack-kw/psql');
    const store = new Map<string, Obj>();
    const meta = (name: string) => ({ name, namespace: 'default', uid: name });
    const clusterPath = '/apis/postgresql.cnpg.io/v1/namespaces/default/clusters/db';
    const cluster = (max: string): Obj => ({ apiVersion: 'postgresql.cnpg.io/v1', kind: 'Cluster', metadata: meta('db'), spec: { instances: 2, storage: { size: '1Gi' }, postgresql: { parameters: { max_connections: max, log_statement: 'mod' } } }, status: { phase: 'Cluster in healthy state', currentPrimary: 'db-1', readyInstances: 2 } });
    const pod = (name: string, role: string): Obj => ({ metadata: { ...meta(name), labels: { 'cnpg.io/cluster': 'db', 'cnpg.io/podRole': 'instance', 'cnpg.io/instanceRole': role } }, spec: { nodeName: name === 'db-1' ? 'srv1' : 'srv2', containers: [{ name: 'postgres', image: 'ghcr.io/cloudnative-pg/postgresql:18', resources: {} }] }, status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] } });
    store.set(clusterPath, cluster('100'));
    store.set('/api/v1/namespaces/default/pods/db-1', pod('db-1', 'primary'));
    store.set('/api/v1/namespaces/default/pods/db-2', pod('db-2', 'replica'));
    for (const n of ['srv1', 'srv2']) store.set(`/api/v1/nodes/${n}`, { metadata: { name: n }, spec: {}, status: { conditions: [{ type: 'Ready', status: 'True' }] } });
    for (const n of ['db-1', 'db-2']) store.set(`/api/v1/namespaces/default/persistentvolumeclaims/${n}`, { metadata: meta(n), spec: { resources: { requests: { storage: '1Gi' } } } });
    const deleted: string[] = [];
    const get = async (path: string) => {
      if (store.has(path)) return structuredClone(store.get(path)!);
      const base = path.split('?')[0];
      return { items: [...store].filter(([k]) => k.startsWith(`${base}/`) && !k.slice(base.length + 1).includes('/')).map(([, v]) => structuredClone(v)) };
    };
    const kube = {
      get, getOr: async (path: string) => store.has(path) ? get(path) : undefined,
      merge: async (path: string, patch: Obj) => { const key = path.replace(/\/status$/, ''); const old = store.get(key)!; store.set(key, { ...old, ...patch, metadata: { ...old.metadata, ...patch.metadata }, status: { ...old.status, ...patch.status }, spec: { ...old.spec, ...patch.spec } }); return store.get(key); },
      create: async (path: string, obj: Obj) => { store.set(`${path}/${obj.metadata.name}`, obj); return obj; },
      ensure: async (path: string, obj: Obj) => { if (!store.has(`${path}/${obj.metadata.name}`)) store.set(`${path}/${obj.metadata.name}`, obj); },
      del: async (path: string) => { deleted.push(path.split('/').at(-1)!); store.delete(path); },
      informer: (_path: string, cb: (t: string, o: Obj) => void) => { cb('ADDED', structuredClone(store.get(clusterPath)!)); return () => {}; },
    } as unknown as Kube;
    const emulator = startCnpg(kube, undefined, 0);
    try {
      const show = async () => (await psqlSession('default/db', 'app', 'app', 'h').line('SHOW max_connections;')).out;
      await expect.poll(show, { timeout: 10_000 }).toContain('100');
      store.set(clusterPath, { ...cluster('500'), status: store.get(clusterPath)!.status });
      await expect.poll(() => deleted[0], { timeout: 10_000 }).toBe('db-2');
      expect(store.get(clusterPath)!.status.phaseReason).toBe('Restarting instance db-2, because: Postgres needs a restart to apply some configuration changes');
      expect(await show()).toContain('100');
      // The replica comes back ready with the new value; then the primary restarts in place.
      const ready = (n: string, role: string) => { if (!store.has(`/api/v1/namespaces/default/pods/${n}`)) store.set(`/api/v1/namespaces/default/pods/${n}`, pod(n, role)); };
      await expect.poll(() => { ready('db-2', 'replica'); return deleted.includes('db-1'); }, { timeout: 10_000 }).toBe(true);
      ready('db-1', 'primary');
      await expect.poll(show, { timeout: 10_000 }).toContain('500');
    } finally { emulator.stop(); }
  }, 30_000);
});
