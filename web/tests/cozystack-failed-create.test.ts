// An operator's data pod refused by the tenant quota leaves the Warning event
// a StatefulSet controller records (stateful_pod_control.go), so a tenant
// that cannot read the StatefulSet still finds the cause among its events.

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { ensureObjects, pod, pvc } from '../src/engine/cozystack-kw/apps/operator';

describe('FailedCreate events for refused operator pods', () => {
  it('records the admission message on the StatefulSet and counts repeats', async () => {
    const events = new Map<string, Obj>();
    const refusal = 'pods "rfr-redis-sessions-0" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4, used: limits.cpu=30, limited: limits.cpu=32';
    const kube = new Kube(async (path, init) => {
      const method = init?.method ?? 'GET';
      if (path.includes('/events')) {
        const name = path.split('/events')[1]?.replace(/^\//, '');
        if (method === 'GET') return events.has(name) ? Response.json(events.get(name)) : new Response('{}', { status: 404 });
        const body = JSON.parse(String(init!.body));
        if (method === 'POST') { events.set(body.metadata.name, body); return Response.json(body); }
        events.set(name, { ...events.get(name), ...body }); return Response.json(events.get(name));
      }
      if (method === 'GET' && path.endsWith('/pods')) return Response.json({ items: [] });
      if (method === 'GET') return new Response('{}', { status: 404 });
      if (method === 'POST' && path.endsWith('/pods')) return new Response(JSON.stringify({ kind: 'Status', message: refusal }), { status: 403 });
      return Response.json({});
    });
    const owner = { apiVersion: 'databases.spotahome.com/v1', kind: 'RedisFailover', metadata: { name: 'redis-sessions', namespace: 'tenant-academy', uid: 'u1' } };
    const env = { client: kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {} };
    const objects = [pod(owner, 'rfr-redis-sessions-0', {}, [{ name: 'redis', image: 'redis' }]), pod(owner, 'rfr-redis-sessions-1', {}, [{ name: 'redis', image: 'redis' }])];
    await ensureObjects(env, objects);
    await ensureObjects(env, objects);
    const e = events.get('rfr-redis-sessions.failedcreate.rfr-redis-sessions-0')!;
    expect(e).toMatchObject({ type: 'Warning', reason: 'FailedCreate', involvedObject: { kind: 'StatefulSet', name: 'rfr-redis-sessions' }, count: 2 });
    expect(e.message).toBe(`create Pod rfr-redis-sessions-0 in StatefulSet rfr-redis-sessions failed error: ${refusal}`);
    // The set waits for its first pod: the next ordinal is not tried.
    expect(events.has('rfr-redis-sessions.failedcreate.rfr-redis-sessions-1')).toBe(false);
  });
  it('records a claim the storage quota refuses on the StatefulSet and does not create its pod', async () => {
    const events = new Map<string, Obj>();
    const posts: string[] = [];
    const refusal = 'persistentvolumeclaims "data-0-kafka-events-b-1-0" is forbidden: exceeded quota: tenant-quota-allocated, requested: requests.storage=2Gi, used: requests.storage=59Gi, limited: requests.storage=60Gi';
    const kube = new Kube(async (path, init) => {
      const method = init?.method ?? 'GET';
      if (path.includes('/events')) {
        const name = path.split('/events')[1]?.replace(/^\//, '');
        if (method === 'GET') return events.has(name) ? Response.json(events.get(name)) : new Response('{}', { status: 404 });
        const body = JSON.parse(String(init!.body));
        if (method === 'POST') { events.set(body.metadata.name, body); return Response.json(body); }
        events.set(name, { ...events.get(name), ...body }); return Response.json(events.get(name));
      }
      if (method === 'GET' && path.endsWith('/pods')) return Response.json({ items: [] });
      if (method === 'GET') return new Response('{}', { status: 404 });
      if (method === 'POST') posts.push(path);
      if (method === 'POST' && path.endsWith('/persistentvolumeclaims')) return new Response(JSON.stringify({ kind: 'Status', message: refusal }), { status: 403 });
      return Response.json({});
    });
    const owner = { apiVersion: 'kafka.strimzi.io/v1', kind: 'KafkaNodePool', metadata: { name: 'b-1', namespace: 'tenant-academy', uid: 'u2' } };
    const env = { client: kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {} };
    const objects = [0, 1].flatMap((i) => [pvc(owner, `data-0-kafka-events-b-1-${i}`, '2Gi'), pod(owner, `kafka-events-b-1-${i}`, {}, [{ name: 'kafka', image: 'kafka' }], `data-0-kafka-events-b-1-${i}`)]);
    await ensureObjects(env, objects);
    const e = events.get('kafka-events-b-1.failedcreate.data-0-kafka-events-b-1-0')!;
    expect(e).toMatchObject({ type: 'Warning', reason: 'FailedCreate', involvedObject: { kind: 'StatefulSet', name: 'kafka-events-b-1' }, count: 1 });
    expect(e.message).toBe(`create Claim data-0-kafka-events-b-1-0 for Pod kafka-events-b-1-0 in StatefulSet kafka-events-b-1 failed error: ${refusal}`);
    // No pod without its claim, and the next ordinal waits for the first.
    expect(posts.filter((p) => p.endsWith('/pods'))).toEqual([]);
    expect(posts.filter((p) => p.endsWith('/persistentvolumeclaims'))).toHaveLength(1);
  });
});

describe('etcd members in a full tenant', () => {
  it('do not try to create an existing claim or pod again (quota admission would refuse it before AlreadyExists)', async () => {
    const { reconcileEtcd } = await import('../src/engine/cozystack-kw/tenantk8s/etcd');
    const posts: string[] = [];
    const cluster = { apiVersion: 'etcd-operator.cozystack.io/v1alpha2', kind: 'EtcdCluster', metadata: { name: 'kubernetes-front-etcd', namespace: 'tenant-academy', uid: 'c1', generation: 1 }, spec: { replicas: 1, version: 'v3.5', storage: { size: '4Gi' } } };
    const member = { metadata: { name: 'kubernetes-front-etcd-abc', namespace: 'tenant-academy' }, spec: { clusterName: 'kubernetes-front-etcd' } };
    const kube = new Kube(async (path, init) => {
      const method = init?.method ?? 'GET';
      if (method === 'POST') {
        posts.push(path);
        // The tenant is full: every create is refused by the quota, existing or not.
        return path.endsWith('/services') ? new Response('{}', { status: 409 }) : new Response(JSON.stringify({ message: 'exceeded quota: tenant-quota' }), { status: 403 });
      }
      if (method === 'PATCH') return Response.json({});
      if (path.endsWith('/etcdclusters/kubernetes-front-etcd')) return Response.json(cluster);
      if (path.endsWith('/etcdmembers')) return Response.json({ items: [member] });
      if (path.endsWith('/persistentvolumeclaims/data-kubernetes-front-etcd-abc')) return Response.json({ metadata: { name: 'data-kubernetes-front-etcd-abc' } });
      if (path.endsWith('/pods/kubernetes-front-etcd-abc')) return Response.json({ metadata: { name: 'kubernetes-front-etcd-abc' }, status: { conditions: [{ type: 'Ready', status: 'True' }] } });
      return new Response('{}', { status: 404 });
    });
    expect(await reconcileEtcd(kube, 'tenant-academy', 'kubernetes-front-etcd')).toBe(true);
    expect(posts.filter((p) => !p.endsWith('/services'))).toEqual([]);
  });
  it('carry the labels the WorkloadMonitor of cozy-lib _etcd.tpl selects, also on a member made before them', async () => {
    const { reconcileEtcd } = await import('../src/engine/cozystack-kw/tenantk8s/etcd');
    const patches: { path: string; body: string }[] = [];
    const cluster = { apiVersion: 'etcd-operator.cozystack.io/v1alpha2', kind: 'EtcdCluster', metadata: { name: 'kubernetes-front-etcd', namespace: 'tenant-academy', uid: 'c1', generation: 1 }, spec: { replicas: 1, version: 'v3.5', storage: { size: '4Gi' } } };
    const member = { metadata: { name: 'kubernetes-front-etcd-abc', namespace: 'tenant-academy' }, spec: { clusterName: 'kubernetes-front-etcd' } };
    const kube = new Kube(async (path, init) => {
      const method = init?.method ?? 'GET';
      if (method === 'POST') return new Response('{}', { status: 409 });
      if (method === 'PATCH') { patches.push({ path, body: init!.body! }); return Response.json({}); }
      if (path.endsWith('/etcdclusters/kubernetes-front-etcd')) return Response.json(cluster);
      if (path.endsWith('/etcdmembers')) return Response.json({ items: [member] });
      if (path.endsWith('/persistentvolumeclaims/data-kubernetes-front-etcd-abc')) return Response.json({ metadata: { name: 'data-kubernetes-front-etcd-abc' } });
      // A member pod of an older platform, with the cluster label only.
      if (path.endsWith('/pods/kubernetes-front-etcd-abc')) return Response.json({ metadata: { name: 'kubernetes-front-etcd-abc', labels: { 'etcd-operator.cozystack.io/cluster': 'kubernetes-front-etcd' } }, status: { conditions: [{ type: 'Ready', status: 'True' }] } });
      return new Response('{}', { status: 404 });
    });
    expect(await reconcileEtcd(kube, 'tenant-academy', 'kubernetes-front-etcd')).toBe(true);
    const labels = JSON.parse(patches.find((p) => p.path.endsWith('/pods/kubernetes-front-etcd-abc'))!.body).metadata.labels;
    // cozy-lib v1.8.0 templates/_etcd.tpl, the WorkloadMonitor's selector.
    expect(labels).toMatchObject({ 'app.kubernetes.io/instance': 'kubernetes-front-etcd', 'app.kubernetes.io/managed-by': 'etcd-operator', 'app.kubernetes.io/name': 'etcd' });
  });
});

describe('Redis sentinels after a smaller preset', () => {
  it('updates the sentinel Deployment, so a set refused by the quota can roll onto the new size', async () => {
    const { ensureSentinelDeployment } = await import('../src/engine/cozystack-kw/apps/redis');
    const patches: Obj[] = [];
    const old = { metadata: { name: 'rfs-redis-sessions', namespace: 'tenant-academy' }, spec: { replicas: 3, template: { spec: { containers: [{ name: 'sentinel', image: 'redis:8', resources: { limits: { cpu: '32', memory: '16Gi' } } }] } } } };
    const kube = new Kube(async (_path, init) => {
      const method = init?.method ?? 'GET';
      if (method === 'POST') return new Response('{}', { status: 409 });
      if (method === 'PATCH') { patches.push(JSON.parse(String(init!.body))); return Response.json({}); }
      return Response.json(old);
    });
    const want = (cpu: string, memory: string) => ({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'rfs-redis-sessions', namespace: 'tenant-academy' }, spec: { replicas: 3, template: { spec: { containers: [{ name: 'sentinel', image: 'redis:8', resources: { limits: { cpu, memory } } }] } } } });
    await ensureSentinelDeployment({ client: kube }, want('32', '16Gi'));
    expect(patches).toEqual([]);
    await ensureSentinelDeployment({ client: kube }, want('250m', '256Mi'));
    expect(patches[0].spec.template.spec.containers[0].resources.limits).toEqual({ cpu: '250m', memory: '256Mi' });
  });
});
