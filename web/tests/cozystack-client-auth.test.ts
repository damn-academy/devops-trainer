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
    put(`/apis/kafka.strimzi.io/v1/namespaces/${ns}/kafkatopics`, { items: [{ metadata: { name: 'kafka-events-orders', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'orders', partitions: 2, replicas: 1 } }] });
    const flags = ['--bootstrap-server', 'kafka-events-kafka-bootstrap:9092', '--topic', 'orders'];
    expect((await run('kafka-console-producer.sh', flags, {}, 'one\ntwo\n')).code).toBe(0);
    expect((await run('kafka-console-consumer.sh', [...flags, '--group', 'worker', '--from-beginning', '--max-messages', '1'])).output).toContain('one');
    expect((await run('kafka-console-consumer.sh', [...flags, '--group', 'worker', '--from-beginning'])).output).toContain('two');
    expect((await run('kafka-topics.sh', [...flags, '--describe'])).output).toContain('PartitionCount: 2');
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
