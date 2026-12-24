import { beforeEach, describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { extensionCommand, type CommandCtx } from '../src/engine/cozystack-kw/ext';
import { collectExtensionFacts } from '../src/engine/cozystack-kw/ext';
import '../src/engine/cozystack-kw/credentials';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import '../src/engine/cozystack-kw/clients/aws';
import '../src/engine/cozystack-kw/clients/redis';
import '../src/engine/cozystack-kw/clients/kafka';
import '../src/engine/cozystack-kw/clients/rabbitmq';
import '../src/engine/cozystack-kw/clients/date';
import { formatDate } from '../src/engine/cozystack-kw/clients/date';
import { amqpTarget } from '../src/engine/cozystack-kw/clients/rabbitmq';

const ns = 'tenant-academy';
let objects: Record<string, Obj>, ctx: CommandCtx, files: Record<string, string>;
function put(path: string, obj: Obj) { objects[path] = obj; }
function service(app: string, name: string) {
  put('/api/v1/services', { items: [{ metadata: { name, namespace: ns }, spec: { selector: { 'app.kubernetes.io/instance': app } } }] });
  put(`/api/v1/namespaces/${ns}/pods`, { items: [{ metadata: { labels: { 'app.kubernetes.io/instance': app } }, status: { conditions: [{ type: 'Ready', status: 'True' }] } }] });
}
async function run(name: string, args: string[], env: Record<string, string> = {}, stdin?: string) {
  let output = '';
  const code = await extensionCommand(name)!.run(ctx, args, { out: (s) => output += s, err: (s) => output += s, cols: 80, rows: 24, clear() {}, signal: new AbortController().signal, stdin }, env);
  return { code, output };
}
beforeEach(() => {
  objects = {}; files = {};
  const client = new Kube(async (path) => /credentialtemplates$/.test(path) && !(path in objects) ? new Response('{"items":[]}') : new Response(JSON.stringify(objects[path] ?? {}), { status: path in objects ? 200 : 404 }));
  ctx = { tab: { client }, identity: () => ({ id: 'academy-admin' }), files: () => files } as unknown as CommandCtx;
});
describe('C1 clients use current credentials and permissions', () => {
  it('Redis checks the chart Secret as it is at each connection and records the refusal', async () => {
    service('redis-cache', 'rfrm-redis-cache');
    const path = `/api/v1/namespaces/${ns}/secrets/redis-cache-auth`;
    put(path, { data: { password: btoa('first') } });
    expect((await run('redis-cli', ['-h', 'rfrm-redis-cache', 'PING'], { REDISCLI_AUTH: 'first' })).output).toBe('PONG\n');
    put(path, { data: { password: btoa('rotated') } });
    const old = await run('redis-cli', ['-h', 'rfrm-redis-cache', '-a', 'first', 'PING']);
    expect(old.output).toContain('AUTH failed: WRONGPASS invalid username-password pair or user is disabled.');
    expect(old.output).toContain('(error) NOAUTH Authentication required.');
    expect((await run('redis-cli', ['-h', 'rfrm-redis-cache', '-a', 'rotated', 'PING'])).output).toMatch(/PONG\n$/);
    const facts = await collectExtensionFacts(ctx.tab, undefined as never) as { credentialConnections: { app: string; kind: string; user: string; result: string }[] };
    expect(facts.credentialConnections).toContainEqual(expect.objectContaining({ app: 'cache', kind: 'Redis', user: 'default', result: 'WRONGPASS invalid username-password pair or user is disabled.' }));
  });
  it('Kafka persists topic partitions and consumer group offsets', async () => {
    service('kafka-events', 'kafka-events-kafka-bootstrap');
    put(`/apis/kafka.strimzi.io/v1/namespaces/${ns}/kafkatopics`, { items: [{ metadata: { name: 'kafka-events-orders', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'orders', partitions: 2, replicas: 1 }, status: { conditions: [{ type: 'Ready', status: 'True' }] } }] });
    const flags = ['--bootstrap-server', 'kafka-events-kafka-bootstrap:9092', '--topic', 'orders'];
    expect((await run('kafka-console-producer.sh', flags, {}, 'one\ntwo\n')).code).toBe(0);
    expect((await run('kafka-console-consumer.sh', [...flags, '--group', 'worker', '--from-beginning', '--max-messages', '1'])).output).toContain('one');
    expect((await run('kafka-console-consumer.sh', [...flags, '--group', 'worker', '--from-beginning'])).output).toContain('two');
    expect((await run('kafka-topics.sh', [...flags, '--describe'])).output).toContain('PartitionCount: 2');
  });
  it('Kafka consumer waits at a keyboard for new messages until Ctrl+C, as ConsoleConsumer does', async () => {
    service('kafka-events', 'kafka-events-kafka-bootstrap');
    put(`/apis/kafka.strimzi.io/v1/namespaces/${ns}/kafkatopics`, { items: [{ metadata: { name: 'kafka-events-live', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'live', partitions: 1, replicas: 1 }, status: { conditions: [{ type: 'Ready', status: 'True' }] } }] });
    const flags = ['--bootstrap-server', 'kafka-events-kafka-bootstrap:9092', '--topic', 'live'];
    await run('kafka-console-producer.sh', flags, {}, 'first\n');
    let output = '';
    let press: (d: string) => void = () => {};
    let ended = false;
    const consumer = extensionCommand('kafka-console-consumer.sh')!.run(ctx, [...flags, '--from-beginning', '--group', 'live'], { out: (s: string) => output += s, err: (s: string) => output += s, cols: 80, rows: 24, clear() {}, signal: new AbortController().signal, keys: (fn: (d: string) => void) => { press = fn; return () => {}; } } as never, {}).then((code) => { ended = true; return code; });
    await new Promise((r) => setTimeout(r, 400));
    expect(output).toBe('first\n');
    expect(ended).toBe(false);
    await run('kafka-console-producer.sh', flags, {}, 'second\n');
    await new Promise((r) => setTimeout(r, 400));
    expect(output).toBe('first\nsecond\n');
    press('\x03');
    expect(await consumer).toBe(130);
    expect(output).toBe('first\nsecond\nProcessed a total of 2 messages\n');
    // --timeout-ms ends it without a key once no message came for that long.
    const timed = await extensionCommand('kafka-console-consumer.sh')!.run(ctx, [...flags, '--from-beginning', '--timeout-ms', '300'], { out: () => {}, err: (s: string) => output += s, cols: 80, rows: 24, clear() {}, signal: new AbortController().signal, keys: () => () => {} } as never, {});
    expect(timed).toBe(0);
    expect(output).toMatch(/TimeoutException\nProcessed a total of 2 messages\n$/);
  });
  it('RabbitMQ denies an authenticated user without permission on the selected vhost', async () => {
    service('rabbitmq-jobs', 'rabbitmq-jobs');
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/users`, { items: [{ metadata: { name: 'rabbitmq-jobs-reader' }, spec: { rabbitmqClusterReference: { name: 'rabbitmq-jobs' }, importCredentialsSecret: { name: 'reader-creds' } } }] });
    put(`/api/v1/namespaces/${ns}/secrets/reader-creds`, { data: { username: btoa('reader'), password: btoa('pw') } });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/permissions`, { items: [] });
    const result = await run('rabbitmqadmin', ['-H', 'rabbitmq-jobs', '-u', 'reader', '-p', 'pw', '-V', 'private', 'list', 'queues']);
    expect(result.code).toBe(1); expect(result.output).toContain('Access refused');
  });
  it('AWS reads BucketInfo and a home credential profile, allows downloads and refuses readonly uploads and mb', async () => {
    const access = { metadata: { name: 'bucket-artifacts-reader', namespace: ns }, spec: { bucketClaimName: 'bucket-artifacts', bucketAccessClassName: `${ns}-readonly`, credentialsSecretName: 's3-reader' }, status: { accessGranted: true } };
    put('/apis/objectstorage.k8s.io/v1alpha1/bucketaccesses', { items: [access] });
    put(`/api/v1/namespaces/${ns}/secrets/s3-reader`, { data: { BucketInfo: btoa(JSON.stringify({ spec: { bucketName: 'physical', secretS3: { endpoint: 'http://s3:8333', accessKeyID: 'key', accessSecretKey: 'secret' } } })) } });
    put(`/apis/objectstorage.k8s.io/v1alpha1/bucketaccessclasses/${ns}-readonly`, { parameters: { accessPolicy: 'readonly' } });
    files['.aws/credentials'] = '[default]\naws_access_key_id=key\naws_secret_access_key=secret\n';
    files['upload.txt'] = 'write'; s3store.put('physical', 'hello.txt', 'hello');
    const flags = ['--endpoint-url', 'http://s3:8333', 's3'];
    expect((await run('aws', [...flags, 'cp', 's3://physical/hello.txt', 'download.txt'])).code).toBe(0); expect(files['download.txt']).toBe('hello');
    expect((await run('aws', [...flags, 'cp', 'upload.txt', 's3://physical/upload.txt'])).output).toContain('AccessDenied');
    expect((await run('aws', [...flags, 'mb', 's3://physical'])).output).toContain('AccessDenied');
    expect(s3store.get('physical', 'upload.txt')).toBeUndefined();
  });
});

describe('C1 lab clients (labs of modules 5 and 7)', () => {
  const redisPods = (master: string) => put(`/api/v1/namespaces/${ns}/pods`, { items: ['rfr-redis-cache-0', 'rfr-redis-cache-1'].map((name, i) => ({
    metadata: { name, uid: `uid-${name}`, labels: { 'app.kubernetes.io/name': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'app.kubernetes.io/instance': 'redis-cache', 'redisfailovers-role': name === master ? 'master' : 'slave' } },
    status: { podIP: `10.244.0.${i + 10}`, conditions: [{ type: 'Ready', status: 'True' }] },
  })) });
  it('Redis answers INFO replication as the primary or a replica, and a replica refuses writes', async () => {
    put('/api/v1/services', { items: [
      { metadata: { name: 'rfrm-redis-cache', namespace: ns }, spec: { selector: { 'app.kubernetes.io/instance': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'redisfailovers-role': 'master' } } },
      { metadata: { name: 'rfrs-redis-cache', namespace: ns }, spec: { selector: { 'app.kubernetes.io/instance': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'redisfailovers-role': 'slave' } } },
    ] });
    redisPods('rfr-redis-cache-0');
    put(`/api/v1/namespaces/${ns}/secrets/redis-cache-auth`, { data: { password: btoa('pw') } });
    const master = await run('redis-cli', ['-h', 'rfrm-redis-cache', 'INFO', 'replication'], { REDISCLI_AUTH: 'pw' });
    expect(master.output).toContain('role:master');
    expect(master.output).toContain('slave0:ip=10.244.0.11,port=6379,state=online');
    const replica = await run('redis-cli', ['-h', 'rfrs-redis-cache', 'SET', 'k', 'v'], { REDISCLI_AUTH: 'pw' });
    expect(replica.output).toBe("(error) READONLY You can't write against a read only replica.\n");
    expect((await run('redis-cli', ['-h', 'rfrs-redis-cache', 'INFO', 'replication'], { REDISCLI_AUTH: 'pw' })).output).toContain('role:slave\nmaster_host:10.244.0.10');
  });
  it('redis-cli reports the closed connection when its pod goes away and reconnects to the new primary', async () => {
    put('/api/v1/services', { items: [{ metadata: { name: 'rfrm-redis-cache', namespace: ns }, spec: { selector: { 'app.kubernetes.io/instance': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'redisfailovers-role': 'master' } } }] });
    redisPods('rfr-redis-cache-0');
    put(`/api/v1/namespaces/${ns}/secrets/redis-cache-auth`, { data: { password: btoa('pw') } });
    let output = '';
    const keys: ((d: string) => void)[] = [];
    const done = extensionCommand('redis-cli')!.run(ctx, ['-h', 'rfrm-redis-cache'], { out: (s: string) => output += s, err: (s: string) => output += s, cols: 80, rows: 24, clear() {}, signal: new AbortController().signal, keys: (fn: (d: string) => void) => { keys.push(fn); return () => {}; } } as never, { REDISCLI_AUTH: 'pw' });
    const type = async (line: string) => { for (let i = 0; i < 50 && !keys.length; i++) await new Promise((r) => setTimeout(r, 10)); keys[0](`${line}\r`); await new Promise((r) => setTimeout(r, 30)); };
    await type('SET stock:42 seven');
    // Sentinel promoted the replica; the old primary's pod is gone.
    put(`/api/v1/namespaces/${ns}/pods`, { items: [{ metadata: { name: 'rfr-redis-cache-1', uid: 'uid-rfr-redis-cache-1', labels: { 'app.kubernetes.io/name': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'app.kubernetes.io/instance': 'redis-cache', 'redisfailovers-role': 'master' } }, status: { podIP: '10.244.0.11', conditions: [{ type: 'Ready', status: 'True' }] } }] });
    await type('GET stock:42');
    await type('GET stock:42');
    keys[0]('\x04'); await done;
    expect(output).toContain('Error: Server closed the connection\n');
    expect(output).toContain('"seven"');
  });
  it('Kafka console tools parse keys, list only topics Strimzi created, and create a client topic', async () => {
    service('kafka-events', 'kafka-events-kafka-bootstrap');
    const ready = { conditions: [{ type: 'Ready', status: 'True' }] };
    put(`/apis/kafka.strimzi.io/v1/namespaces/${ns}/kafkatopics`, { items: [
      { metadata: { name: 'kafka-events-orders', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'orders', partitions: 3, replicas: 3 }, status: ready },
      { metadata: { name: 'kafka-events-payments', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'payments', partitions: 3, replicas: 3 } },
    ] });
    const server = ['--bootstrap-server', 'kafka-events-kafka-bootstrap:9092'];
    // An earlier test of this file used a consumer group, so Kafka may already hold its offsets topic.
    expect((await run('kafka-topics.sh', [...server, '--list'])).output).toMatch(/^(__consumer_offsets\n)?orders\n$/);
    const flags = [...server, '--topic', 'orders'];
    expect((await run('kafka-console-producer.sh', [...flags, '--property', 'parse.key=true', '--property', 'key.separator=:'], {}, '1042:{"order":1042}\n')).code).toBe(0);
    expect((await run('kafka-console-consumer.sh', [...flags, '--from-beginning', '--group', 'keys'])).output).toContain('{"order":1042}\n');
    expect((await run('kafka-console-consumer.sh', [...flags, '--from-beginning', '--property', 'print.key=true'])).output).toContain('1042\t{"order":1042}\n');
    expect((await run('kafka-topics.sh', [...server, '--create', '--topic', 'manual', '--partitions', '1'])).output).toBe('Created topic manual.\n');
    // The consumer group above made Kafka create its internal offsets topic; the names come sorted.
    expect((await run('kafka-topics.sh', [...server, '--list'])).output).toBe('__consumer_offsets\nmanual\norders\n');
  });
  it('amqp tools publish and take a task, and the broker refuses a user without a role on the vhost', async () => {
    service('rabbitmq-jobs', 'rabbitmq-jobs');
    const user = (name: string) => ({ metadata: { name: `rabbitmq-jobs-${name}` }, spec: { rabbitmqClusterReference: { name: 'rabbitmq-jobs' }, importCredentialsSecret: { name: `rabbitmq-jobs-${name}-credentials` } } });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/users`, { items: ['billing', 'audit', 'reports'].map(user) });
    for (const name of ['billing', 'audit', 'reports']) put(`/api/v1/namespaces/${ns}/secrets/rabbitmq-jobs-${name}-credentials`, { data: { username: btoa(name), password: btoa(`${name}-pw`) } });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/vhosts`, { items: [{ metadata: { name: 'rabbitmq-jobs-invoices' }, spec: { name: 'invoices', rabbitmqClusterReference: { name: 'rabbitmq-jobs' } } }] });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/permissions`, { items: [
      { metadata: { name: 'p1' }, spec: { vhost: 'invoices', user: 'billing', permissions: { configure: '.*', write: '.*', read: '.*' }, rabbitmqClusterReference: { name: 'rabbitmq-jobs' } } },
      { metadata: { name: 'p2' }, spec: { vhost: 'invoices', user: 'audit', permissions: { read: '.*' }, rabbitmqClusterReference: { name: 'rabbitmq-jobs' } } },
    ] });
    const url = (u: string) => `--url=amqp://${u}:${u}-pw@rabbitmq-jobs:5672/invoices`;
    expect(amqpTarget(['--url', 'amqp://a:b%40c@h/v%2fx'], {})).toEqual({ host: 'h', port: '5672', vhost: 'v/x', user: 'a', password: 'b@c' });
    expect((await run('amqp-declare-queue', [url('billing'), '-q', 'invoices', '-d'])).output).toBe('invoices\n');
    expect((await run('amqp-publish', [url('billing'), '-r', 'invoices', '-b', '{"order":1042}'])).code).toBe(0);
    const audit = await run('amqp-publish', [url('audit'), '-r', 'invoices', '-b', 'x']);
    expect(audit.output).toBe("closing channel: server channel error 403, message: ACCESS_REFUSED - write access to exchange 'amq.default' in vhost 'invoices' refused for user 'audit'\n");
    expect(await run('amqp-get', [url('billing'), '-q', 'invoices'])).toEqual({ code: 0, output: '{"order":1042}' });
    expect((await run('amqp-get', [url('billing'), '-q', 'invoices'])).code).toBe(2);
    // The read permission lets `audit` take messages off the queue (live run 05-rabbitmq.txt).
    await run('amqp-publish', [url('billing'), '-r', 'invoices', '-b', '{"order":1044}']);
    expect(await run('amqp-get', [url('audit'), '-q', 'invoices'])).toEqual({ code: 0, output: '{"order":1044}' });
    const reports = await run('amqp-get', [url('reports'), '-q', 'invoices']);
    expect(reports).toEqual({ code: 1, output: "logging in to AMQP server: server connection error 530, message: NOT_ALLOWED - access to vhost 'invoices' refused for user 'reports'\n" });
    expect((await run('amqp-get', ['--url=amqp://reports:wrong@rabbitmq-jobs:5672/invoices', '-q', 'invoices'])).output).toContain('server connection error 403, message: ACCESS_REFUSED - Login was refused');
    // The management API admits no user of spec.users: the chart gives them no tags.
    expect((await run('rabbitmqadmin', ['-H', 'rabbitmq-jobs', '-u', 'billing', '-p', 'billing-pw', '-V', 'invoices', 'list', 'queues'])).output).toContain('Access refused');
    const facts = await collectExtensionFacts(ctx.tab, undefined as never) as { credentialConnections: { app: string; user: string; result: string }[] };
    expect(facts.credentialConnections).toContainEqual(expect.objectContaining({ app: 'jobs', user: 'reports', result: "NOT_ALLOWED - access to vhost 'invoices' refused for user 'reports'" }));
  });
  it('amqp-publish waits without output on a 2Gi RabbitMQ whose nodes raise the disk free alarm', async () => {
    service('rabbitmq-jobs', 'rabbitmq-jobs');
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/users`, { items: [{ metadata: { name: 'rabbitmq-jobs-billing' }, spec: { rabbitmqClusterReference: { name: 'rabbitmq-jobs' }, importCredentialsSecret: { name: 'rabbitmq-jobs-billing-credentials' } } }] });
    put(`/api/v1/namespaces/${ns}/secrets/rabbitmq-jobs-billing-credentials`, { data: { username: btoa('billing'), password: btoa('billing-pw') } });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/vhosts`, { items: [{ metadata: { name: 'rabbitmq-jobs-invoices' }, spec: { name: 'invoices', rabbitmqClusterReference: { name: 'rabbitmq-jobs' } } }] });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/permissions`, { items: [{ metadata: { name: 'p1' }, spec: { vhost: 'invoices', user: 'billing', permissions: { configure: '.*', write: '.*', read: '.*' }, rabbitmqClusterReference: { name: 'rabbitmq-jobs' } } }] });
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/rabbitmqclusters/rabbitmq-jobs`, { metadata: { name: 'rabbitmq-jobs' }, spec: { persistence: { storage: '2Gi' } } });
    const args = ['--url=amqp://billing:billing-pw@rabbitmq-jobs:5672/invoices', '-r', 'invoices', '-b', 'x'];
    let output = '', press: (d: string) => void = () => {}, ended = false;
    const publish = extensionCommand('amqp-publish')!.run(ctx, args, { out: (s: string) => output += s, err: (s: string) => output += s, cols: 80, rows: 24, clear() {}, signal: new AbortController().signal, keys: (fn: (d: string) => void) => { press = fn; return () => {}; } } as never, {}).then((code) => { ended = true; return code; });
    await new Promise((r) => setTimeout(r, 50));
    expect(ended).toBe(false);
    press('\x03');
    expect(await publish).toBe(130);
    expect(output).toBe('');
    put(`/apis/rabbitmq.com/v1beta1/namespaces/${ns}/rabbitmqclusters/rabbitmq-jobs`, { metadata: { name: 'rabbitmq-jobs' }, spec: { persistence: { storage: '5Gi' } } });
    expect((await run('amqp-publish', args)).code).toBe(0);
  });
  it('date prints the time in UTC in the format the learner asks for', async () => {
    expect(formatDate(new Date('2026-12-17T08:05:09.250Z'), '%Y-%m-%dT%H:%M:%SZ')).toBe('2026-12-17T08:05:09Z');
    expect(formatDate(new Date('2026-12-17T08:05:09Z'), '%a %b %e %H:%M:%S UTC %Y')).toBe('Thu Dec 17 08:05:09 UTC 2026');
    const r = await run('date', ['-u', '+%Y-%m-%dT%H:%M:%SZ']);
    expect(r.code).toBe(0); expect(r.output).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ\n$/);
    expect((await run('date', ['-x'])).code).toBe(1);
  });
});
