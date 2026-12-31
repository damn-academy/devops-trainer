import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPath, Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { startExtensions, type Emulator } from '../src/engine/cozystack-kw/ext';
import '../src/engine/cozystack-kw/extensions';

const ns = 'tenant-academy';
let objects: Map<string, Obj>, watchers: Map<string, ((event: 'ADDED', obj: Obj) => void)[]>, running: Emulator[];
const merge = (base: Obj, delta: Obj): Obj => { const result = { ...base }; for (const [key, value] of Object.entries(delta)) result[key] = value && typeof value === 'object' && !Array.isArray(value) ? merge(result[key] ?? {}, value) : value; return result; };
const seed = (version: string, plural: string, kind: string, name: string, spec: Obj, labels: Obj = {}) => {
  const object = { apiVersion: version, kind, metadata: { name, namespace: ns, uid: `${kind}-${name}`, generation: 1, labels }, spec };
  objects.set(apiPath(version, plural, ns, name), object);
  for (const watch of watchers.get(apiPath(version, plural)) ?? []) watch('ADDED', object);
  return object;
};
// cozy-public holds the golden VM images a fresh platform gets at boot (vm/images.ts seedDefaultImages).
const all = (kind: string) => [...objects.values()].filter((o) => o.kind === kind && o.metadata?.namespace !== 'cozy-public');
const wait = (fn: () => boolean) => vi.waitFor(() => expect(fn()).toBe(true), { interval: 10, timeout: 1500 });
beforeEach(() => {
  objects = new Map(); watchers = new Map();
  const client = new Kube(async (path, init) => {
    const method = init?.method ?? 'GET', body = init?.body ? JSON.parse(init.body) : {};
    let value: Obj | undefined;
    if (method === 'GET') {
      value = objects.get(path);
      if (!value && !/\/[^/]+\/[^/]+$/.test(path)) value = { items: [] };
      if (!value && (/\/(pods|services|secrets|persistentvolumeclaims|kafkanodepools|users|permissions)$/.test(path))) value = { items: [...objects].filter(([p]) => p.startsWith(`${path}/`)).map(([, o]) => o) };
    } else if (method === 'POST') {
      const key = `${path}/${body.metadata.name}`;
      if (objects.has(key)) return new Response('{}', { status: 409 });
      body.metadata.uid ??= `uid-${objects.size}`;
      if (body.kind === 'Pod') body.status = { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }], podIP: `10.244.0.${objects.size + 1}` };
      objects.set(key, body); value = body;
    } else if (method === 'PATCH') {
      const key = path.replace(/\/status$/, ''); value = merge(objects.get(key) ?? {}, body); objects.set(key, value);
    } else if (method === 'DELETE') { objects.delete(path); value = {}; }
    return new Response(JSON.stringify(value ?? {}), { status: value ? 200 : 404 });
  });
  vi.spyOn(client, 'informer').mockImplementation((path, callback) => { watchers.set(path, [...(watchers.get(path) ?? []), callback as (event: 'ADDED', obj: Obj) => void]); return () => {}; });
  running = startExtensions({ client, stepMs: 20, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {} });
});
afterEach(() => { running.forEach((r) => r.stop()); vi.restoreAllMocks(); });

describe('catalog operator shapes from pinned sources and goldens', () => {
  it('MariaDB 25.10.2 reports primary, Running condition and storage PVCs', async () => {
    seed('k8s.mariadb.com/v1alpha1', 'mariadbs', 'MariaDB', 'mariadb-orders', { replicas: 2, image: 'mariadb:11.8', storage: { size: '1Gi' } });
    await wait(() => all('MariaDB')[0]?.status?.conditions?.[0]?.status === 'True');
    expect(all('MariaDB')[0].status).toMatchObject({ currentPrimary: 'mariadb-orders-0', currentPrimaryPodIndex: 0, conditions: [{ type: 'Ready', reason: 'StatefulSetReady', message: 'Running' }] });
    expect(all('PersistentVolumeClaim').map((o) => o.metadata.name)).toEqual(['storage-mariadb-orders-0', 'storage-mariadb-orders-1']);
  });
  it('Redis golden 05 has two data pods, three sentinels and master/replica services', async () => {
    seed('databases.spotahome.com/v1', 'redisfailovers', 'RedisFailover', 'redis-cache', { redis: { replicas: 2, image: 'redis:6.2.6', exporter: { enabled: true, image: 'redis-exporter' }, storage: { persistentVolumeClaim: { metadata: { name: 'redisfailover-persistent-data' }, spec: { resources: { requests: { storage: '1Gi' } } } } } }, sentinel: { replicas: 3, image: 'redis:6.2.6' } });
    await wait(() => all('Deployment').length === 1);
    expect(all('Pod').map((p) => [p.metadata.name, p.spec.containers.length])).toEqual([['rfr-redis-cache-0', 2], ['rfr-redis-cache-1', 2]]);
    expect(all('Deployment')[0].spec.replicas).toBe(3);
    expect(all('Service').map((s) => s.metadata.name)).toEqual(['rfr-redis-cache', 'rfrm-redis-cache', 'rfrs-redis-cache', 'rfs-redis-cache']);
    expect(all('WorkloadMonitor')).toEqual([]);
  });
  it('Altinity 0.25.2 expands shards and replicas and reports Completed', async () => {
    seed('clickhouse.altinity.com/v1', 'clickhouseinstallations', 'ClickHouseInstallation', 'clickhouse-reports', { defaults: { templates: { podTemplate: 'default' } }, configuration: { clusters: [{ name: 'clickhouse', layout: { shardsCount: 2, replicasCount: 1 } }] }, templates: { podTemplates: [{ name: 'default', spec: { containers: [{ name: 'clickhouse', image: 'clickhouse/clickhouse-server:25.8' }] } }], volumeClaimTemplates: [{ name: 'data-volume-template', spec: { resources: { requests: { storage: '1Gi' } } } }] } });
    await wait(() => all('ClickHouseInstallation')[0]?.status?.status === 'Completed');
    expect(all('Pod').map((p) => p.metadata.name)).toEqual(['chi-clickhouse-reports-clickhouse-0-0-0', 'chi-clickhouse-reports-clickhouse-1-0-0']);
    expect(all('ClickHouseInstallation')[0].status).toMatchObject({ shards: 2, hosts: 2, hostsCompleted: 2 });
  });
  it('Strimzi KRaft pool uses assigned node IDs and JBOD claim names', async () => {
    seed('kafka.strimzi.io/v1', 'kafkas', 'Kafka', 'kafka-events', { kafka: { version: '4.2.0' } });
    seed('kafka.strimzi.io/v1', 'kafkanodepools', 'KafkaNodePool', 'b-12345678', { replicas: 2, roles: ['broker'], storage: { volumes: [{ id: 0, size: '1Gi' }] } }, { 'strimzi.io/cluster': 'kafka-events' });
    await wait(() => all('KafkaNodePool')[0]?.status?.nodeIds?.length === 2);
    expect(all('Pod').map((p) => p.metadata.name)).toEqual(['kafka-events-b-12345678-0', 'kafka-events-b-12345678-1']);
    expect(all('PersistentVolumeClaim')[0].metadata.name).toBe('data-0-kafka-events-b-12345678-0');
  });
  it('RabbitMQ 2.9.0 uses server pod names and its four native conditions', async () => {
    seed('rabbitmq.com/v1beta1', 'rabbitmqclusters', 'RabbitmqCluster', 'rabbitmq-jobs', { replicas: 1, persistence: { storage: '1Gi' } });
    await wait(() => all('RabbitmqCluster')[0]?.status?.conditions?.length === 4);
    expect(all('Pod')[0].metadata.name).toBe('rabbitmq-jobs-server-0');
    expect(all('RabbitmqCluster')[0].status.conditions.map((c: Obj) => c.type)).toEqual(['AllReplicasReady', 'ClusterAvailable', 'NoWarnings', 'ReconcileSuccess']);
    expect(all('RabbitmqCluster')[0].status.conditions[0]).toMatchObject({ status: 'True', reason: 'AllPodsAreReady' });
  });
  it('Percona 1.22.0 reports lowercase ready and mongod claims', async () => {
    seed('psmdb.percona.com/v1', 'perconaservermongodbs', 'PerconaServerMongoDB', 'mongodb-docs', { image: 'percona/percona-server-mongodb:8.0', replsets: [{ name: 'rs0', size: 1, volumeSpec: { persistentVolumeClaim: { resources: { requests: { storage: '1Gi' } } } } }] });
    await wait(() => all('PerconaServerMongoDB')[0]?.status?.state === 'ready');
    expect(all('PersistentVolumeClaim')[0].metadata.name).toBe('mongod-data-mongodb-docs-rs0-0');
  });
  it('Bucket golden 06 emits the exact missing-class event and never provisions', async () => {
    seed('objectstorage.k8s.io/v1alpha1', 'bucketclaims', 'BucketClaim', 'bucket-artifacts', { bucketClassName: 'tenant-root', protocols: ['s3'] });
    await wait(() => all('Event').length === 1);
    expect(all('Event')[0]).toMatchObject({ reason: 'FailedCreateBucket', type: 'Warning', message: 'bucketclasses.objectstorage.k8s.io "tenant-root" not found', source: { component: 'cosi-controller-manager' } });
    expect(all('BucketClaim')[0].status?.bucketReady).not.toBe(true);
  });
});
