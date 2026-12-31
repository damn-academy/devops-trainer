// E1 integration: real chart loader, API schemas, scheduler and client commands.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { apiPath, type Obj } from '../src/engine/cozystack-kw/client';
import { IDENTITIES, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { extensionCommand, type CommandCtx } from '../src/engine/cozystack-kw/ext';
import { newRecorder } from '../src/engine/cozystack-kw/record';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c1-catalog');

const DIR = process.env.COZYSTACK_KW ?? '';
describe.skipIf(!DIR || !existsSync(`${DIR}/cozy.wasm`))('C1 catalog against real platform', () => {
  let tab: CozystackTab, ctx: CommandCtx;
  const logs: string[] = [], ns = 'tenant-c1';
  const until = async (read: () => Promise<boolean>, what: string, ms = 100_000) => {
    const end = Date.now() + ms;
    while (!await read()) { if (Date.now() > end) { console.log('PODS', (await tab.kubectl(['get', 'pods', '-n', ns, '-o', 'wide'])).stdout); console.log('EVENTS', (await tab.kubectl(['get', 'events', '-n', ns])).stdout); throw new Error(`Timed out: ${what}\n${logs.slice(-25).join('\n')}`); } await new Promise((r) => setTimeout(r, 500)); }
  };
  const app = async (kind: string, name: string, spec: Obj) => {
    const result = await tab.kubectl(['apply', '-f', '-'], JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind, metadata: { name, namespace: ns }, spec }));
    expect(result.code, result.stderr).toBe(0);
  };
  const command = async (name: string, args: string[], stdin?: string) => {
    let output = '';
    const code = await extensionCommand(name)!.run(ctx, args, { out: (s) => output += s, err: (s) => output += s, clear() {}, cols: 100, rows: 30, signal: new AbortController().signal, stdin }, {});
    return { code, output };
  };
  const secret = async (name: string, key: string) => atob((await tab.client.get(apiPath('v1', 'secrets', ns, name))).data[key]);
  const readyPods = async (instance: string, count: number) => until(async () => {
    const hr = await tab.client.getOr(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, instance));
    const failed = hr?.status?.conditions?.find((c: Obj) => c.type === 'Ready' && c.status === 'False');
    if (failed) throw new Error(failed.message);
    const pods = (await tab.client.get(apiPath('v1', 'pods', ns))).items as Obj[];
    return pods.filter((p) => p.metadata.labels?.['app.kubernetes.io/instance'] === instance && !p.metadata.deletionTimestamp && p.status?.phase === 'Running').length >= count;
  }, `${instance} pods`);
  beforeAll(async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((name) => WebAssembly.compile(readFileSync(`${DIR}/${name}.wasm`))));
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmExecUrl: '', wasmModule: kube }, cozy, bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')), stepMs: 200, onLog: (s) => { logs.push(s); if (/Error|failed|succeeded/.test(s)) console.log(s); }, onMark: (name) => console.log('BOOT', name) });
    const files: Record<string, string> = {};
    ctx = { tab, identity: () => IDENTITIES[0], files: () => files, record: newRecorder(), allowed: async () => true, kubectl: async () => 0 };
    const result = await tab.kubectl(['apply', '-f', '-'], JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'c1', namespace: 'tenant-root' }, spec: { host: 'c1.example.org' } }));
    expect(result.code, result.stderr).toBe(0);
    await until(async () => !!await tab.client.getOr(`/api/v1/namespaces/${ns}`), 'tenant');
  }, 180_000);
  afterAll(() => { tab?.stop(); console.log('C1 LOG', logs.slice(-50).join('\n')); });
  it('Postgres users, growth, refused shrink, rolling resources and external Service', async () => {
    const spec = { replicas: 2, size: '1Gi', resourcesPreset: 't1.nano', users: { writer: {} }, databases: { shop: { roles: { admin: ['writer'] } } } };
    await app('Postgres', 'shop', spec);
    await until(async () => (await tab.client.getOr(apiPath('postgresql.cnpg.io/v1', 'clusters', ns, 'postgres-shop')))?.status?.readyInstances === 2, 'postgres ready');
    await app('Postgres', 'shop', { ...spec, size: '2Gi' });
    await until(async () => (await tab.client.get(apiPath('v1', 'persistentvolumeclaims', ns, 'postgres-shop-1'))).status?.capacity?.storage === '2Gi', 'PVC expansion');
    await app('Postgres', 'shop', { ...spec, size: '1Gi' });
    await until(async () => ((await tab.client.get(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, 'postgres-shop'))).status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'False' && /can't shrink existing storage from 2Gi to 1Gi/.test(c.message)), 'shrink refused');
    expect((await tab.client.get(apiPath('v1', 'persistentvolumeclaims', ns, 'postgres-shop-1'))).spec.resources.requests.storage).toBe('2Gi');
    const before = new Map(((await tab.client.get(apiPath('v1', 'pods', ns))).items as Obj[]).filter((p) => p.metadata.labels?.['cnpg.io/cluster'] === 'postgres-shop').map((p) => [p.metadata.name, p.metadata.uid]));
    await app('Postgres', 'shop', { ...spec, size: '2Gi', resourcesPreset: 'small', external: true });
    await until(async () => {
      const pods = ((await tab.client.get(apiPath('v1', 'pods', ns))).items as Obj[]).filter((p) => p.metadata.labels?.['cnpg.io/cluster'] === 'postgres-shop' && p.status?.phase === 'Running');
      return pods.length === 2 && pods.every((p) => before.get(p.metadata.name) !== p.metadata.uid);
    }, 'rolling update', 150_000);
    const svc = await tab.client.get(apiPath('v1', 'services', ns, 'postgres-shop-external-write'));
    expect(svc.spec.type).toBe('LoadBalancer');
  }, 200_000);
  it('MariaDB users, database and client', async () => {
    await app('MariaDB', 'orders', { replicas: 1, size: '1Gi', resourcesPreset: 't1.nano', users: { writer: { maxUserConnections: 100 } }, databases: { orders: { roles: { admin: ['writer'] } } } });
    await readyPods('mariadb-orders', 1);
    const result = await command('mysql', ['-h', `mariadb-orders.${ns}`, '-u', 'writer', `-p${await secret('mariadb-orders-credentials', 'writer')}`, '-D', 'orders', '-e', 'CREATE TABLE orders (id INT); INSERT INTO orders VALUES (1); SELECT count(*) FROM orders;']);
    expect(result.code, result.output).toBe(0); expect(result.output).toContain('1');
  }, 130_000);
  it('ClickHouse hosts, user and client', async () => {
    await app('ClickHouse', 'reports', { replicas: 1, shards: 1, size: '1Gi', resourcesPreset: 't1.nano', users: { analyst: {} }, clickhouseKeeper: { enabled: false } });
    await readyPods('clickhouse-reports', 1);
    const result = await command('clickhouse-client', ['--host', `chendpoint-clickhouse-reports.${ns}`, '--user', 'analyst', '--password', await secret('clickhouse-reports-credentials', 'analyst'), '--query', 'CREATE TABLE reports (id UInt32) ENGINE=MergeTree ORDER BY id; INSERT INTO reports VALUES (1); SELECT count() FROM reports;']);
    expect(result.code, result.output).toBe(0);
  }, 130_000);
  it('Redis golden data and Sentinel pods, authentication and commands', async () => {
    await app('Redis', 'cache', { replicas: 2, size: '1Gi', resourcesPreset: 't1.nano' }); await readyPods('redis-cache', 5);
    const password = await secret('redis-cache-auth', 'password');
    const result = await command('redis-cli', ['-h', `rfrm-redis-cache.${ns}`, '-a', password, 'SET', 'order:1', 'paid']); expect(result.output).toMatch(/OK\n$/);
    expect((await command('redis-cli', ['-h', `rfrm-redis-cache.${ns}`, '-a', password, 'GET', 'order:1'])).output).toMatch(/"paid"\n$/);
    const master = (await tab.client.get(apiPath('v1', 'pods', ns))).items.find((p: Obj) => p.metadata.labels?.['app.kubernetes.io/name'] === 'redis-cache' && p.metadata.labels?.['redisfailovers-role'] === 'master');
    await tab.client.del(apiPath('v1', 'pods', ns, master.metadata.name), { gracePeriodSeconds: 0 });
    await until(async () => (await tab.client.get(apiPath('v1', 'pods', ns))).items.some((p: Obj) => p.metadata.name !== master.metadata.name && p.metadata.labels?.['app.kubernetes.io/name'] === 'redis-cache' && p.metadata.labels?.['redisfailovers-role'] === 'master'), 'Redis promotion');
  }, 130_000);
  it('Kafka hooks, KRaft pools, topics and producer/consumer', async () => {
    await app('Kafka', 'events', { kafka: { replicas: 1, size: '1Gi', resourcesPreset: 't1.nano' }, topics: [{ name: 'orders', partitions: 2, replicas: 1 }] }); await readyPods('kafka-events', 2);
    // Kafka knows a topic once Strimzi made its KafkaTopic Ready.
    await until(async () => (await command('kafka-topics.sh', ['--bootstrap-server', `kafka-events-kafka-bootstrap.${ns}:9092`, '--list'])).output.includes('orders'), 'Kafka topic orders');
    const result = await command('kafka-console-producer.sh', ['--bootstrap-server', `kafka-events-kafka-bootstrap.${ns}:9092`, '--topic', 'orders'], 'order-created\n'); expect(result.code, result.output).toBe(0);
    expect((await command('kafka-console-consumer.sh', ['--bootstrap-server', `kafka-events-kafka-bootstrap.${ns}:9092`, '--topic', 'orders', '--from-beginning'])).output).toContain('order-created');
    await app('Kafka', 'events', { kafka: { replicas: 1, size: '1Gi', resourcesPreset: 't1.nano' }, topics: [{ name: 'orders', partitions: 2, replicas: 1 }, { name: 'audit', partitions: 1, replicas: 1 }] });
    await until(async () => !!await tab.client.getOr(apiPath('kafka.strimzi.io/v1', 'kafkatopics', ns, 'kafka-events-audit')), 'new Kafka topic');
  }, 130_000);
  it('RabbitMQ topology and queue client', async () => {
    // 5Gi as in golden workshop-2026-12-23/05-rabbitmq.txt (jobsbig): a volume under about 2.3Gi raises
    // RabbitMQ's free disk space alarm (disk_free_limit 2GB), and amqp-publish then blocks (exit 130).
    await app('RabbitMQ', 'jobs', { replicas: 1, size: '5Gi', resourcesPreset: 't1.nano', users: { worker: {} }, vhosts: { orders: { roles: { admin: ['worker'] } } } });
    await until(async () => ((await tab.client.getOr(apiPath('rabbitmq.com/v1beta1', 'rabbitmqclusters', ns)))?.items ?? []).some((o: Obj) => o.status?.conditions?.some((c: Obj) => c.type === 'ClusterAvailable' && c.status === 'True')), 'rabbitmq');
    // amqp-tools over AMQP: the chart's users have no management tag, so rabbitmqadmin is refused.
    const url = `--url=amqp://worker:${encodeURIComponent(await secret('rabbitmq-jobs-worker-credentials', 'password'))}@rabbitmq-jobs.${ns}:5672/orders`;
    await until(async () => (await command('amqp-declare-queue', [url, '-q', 'orders'])).code === 0, 'rabbitmq topology');
    expect((await command('amqp-publish', [url, '-r', 'orders', '-b', 'job'])).code).toBe(0);
    expect((await command('amqp-get', [url, '-q', 'orders'])).output).toBe('job');
  }, 130_000);
  it('MongoDB minimal replica set', async () => { await app('MongoDB', 'docs', { replicas: 1, size: '1Gi', resourcesPreset: 't1.nano' }); await readyPods('mongodb-docs', 1); }, 130_000);
  it('Bucket missing SeaweedFS reproduces golden 06', async () => {
    await app('Bucket', 'artifacts', { users: { writer: {} } });
    await until(async () => (await tab.client.get(apiPath('v1', 'events', ns))).items.some((e: Obj) => e.reason === 'FailedCreateBucket' && e.message === 'bucketclasses.objectstorage.k8s.io "tenant-root" not found'), 'missing BucketClass event');
    const claim = await tab.client.get(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketclaims', ns, 'bucket-artifacts')); expect(claim.status?.bucketReady).not.toBe(true);
  }, 130_000);
  it('tenant SeaweedFS provisions inherited bucket credentials usable by aws s3', async () => {
    const changed = await tab.kubectl(['patch', 'tenants.apps.cozystack.io', 'root', '-n', 'tenant-root', '--type=merge', '-p', '{"spec":{"seaweedfs":true}}']);
    expect(changed.code, changed.stderr).toBe(0);
    await until(async () => !!await tab.client.getOr(apiPath('v1', 'secrets', ns, 'bucket-artifacts-writer')), 'BucketInfo credentials', 150_000);
    const info = JSON.parse(await secret('bucket-artifacts-writer', 'BucketInfo'));
    expect(Object.keys(info.spec.secretS3).sort()).toEqual(['accessKeyID', 'accessSecretKey', 'endpoint', 'region']);
    // system/bucket/templates/user-credentials.yaml: the learner-facing Secret. bucket-artifacts-system
    // rendered before the driver's Secret existed, and 1.8.0 forces only the platform bucket's release,
    // so the Secret stays missing until the platform team forces the upgrade (forceAt = requestedAt).
    await new Promise((r) => setTimeout(r, 5000));
    expect(await tab.client.getOr(apiPath('v1', 'secrets', ns, 'bucket-artifacts-writer-credentials'))).toBeFalsy();
    const at = new Date().toISOString();
    const forced = await tab.kubectl(['annotate', 'helmreleases.helm.toolkit.fluxcd.io', 'bucket-artifacts-system', '-n', ns, '--overwrite', `reconcile.fluxcd.io/requestedAt=${at}`, `reconcile.fluxcd.io/forceAt=${at}`]);
    expect(forced.code, forced.stderr).toBe(0);
    await until(async () => !!await tab.client.getOr(apiPath('v1', 'secrets', ns, 'bucket-artifacts-writer-credentials')), 'user credentials Secret', 60_000);
    const user = (await tab.client.get(apiPath('v1', 'secrets', ns, 'bucket-artifacts-writer-credentials')));
    expect(user.metadata.labels?.['apps.cozystack.io/user-secret']).toBe('true');
    const key = async (k: string) => secret('bucket-artifacts-writer-credentials', k);
    expect(await key('accessKey')).toBe(info.spec.secretS3.accessKeyID);
    expect(await key('bucketName')).toBe(info.spec.bucketName);
    ctx.files()['.aws/credentials'] = `[default]\naws_access_key_id=${await key('accessKey')}\naws_secret_access_key=${await key('secretKey')}\n`;
    ctx.files()['hello.txt'] = 'stored in SeaweedFS';
    const flags = ['--endpoint-url', `https://${await key('endpoint')}`, 's3'];
    const uploaded = await command('aws', [...flags, 'cp', 'hello.txt', `s3://${await key('bucketName')}/hello.txt`]);
    expect(uploaded.code, uploaded.output).toBe(0);
    expect((await command('aws', [...flags, 'ls', `s3://${await key('bucketName')}/`])).output).toContain('hello.txt');
  }, 180_000);
});
