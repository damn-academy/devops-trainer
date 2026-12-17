// Kafka and RabbitMQ in a full tenant, end to end on the in-tab Cozystack
// under Node, as the tenant administrator sees them (golden 08: the refused
// workload shows WorkloadsReady=False and the namespace events carry the
// FailedCreate with `exceeded quota`):
// - brokers whose volumes do not fit the storage quota leave FailedCreate
//   events, the app stays WorkloadsReady=False, and once room is made the
//   brokers come up and the topic of the order is created;
// - deleting Kafka leaves its claims (deleteClaim: false in 1.8.0), and a Kafka
//   ordered again over them crash-loops with WorkloadsReady=False;
// - a Kafka whose pods do not fit the CPU quota shows WorkloadsReady=False
//   while a monitor counts no ready pod (the WorkloadMonitor of 1.8.0 counts
//   ready broker and controller pods against minReplicas 1), and comes up
//   once the quota allows it;
// - RabbitMQ refused by the storage quota leaves the same FailedCreate.
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-kafka-quota-e2e.test.ts --maxWorkers=1

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { enabled, harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-kafka-quota-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 60 * 60_000));

const KAFKA = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: tenant-academy
spec:
  kafka:
    replicas: 3
    size: 2Gi
    resourcesPreset: t1.small
  topics:
  - name: orders
    partitions: 3
    replicas: 3
`;
const RABBIT = `apiVersion: apps.cozystack.io/v1alpha1
kind: RabbitMQ
metadata:
  name: jobs
  namespace: tenant-academy
spec:
  replicas: 3
  size: 2Gi
  resourcesPreset: t1.small
`;
const SERVER = '--bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092';

describe.skipIf(!enabled)('Kafka and RabbitMQ in a full tenant', () => {
  const h = harness('kafka-quota');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());

  const quota = async (q: Record<string, string>) => {
    h.as('platform-admin');
    expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type merge -p '${JSON.stringify({ spec: { resourceQuotas: q } })}'`)).code).toBe(0);
    await h.until(`quota ${JSON.stringify(q)}`, async () => {
      const r = await h.tab.client.getOr('/api/v1/namespaces/tenant-academy/resourcequotas/tenant-quota');
      return Object.entries({ 'limits.cpu': q.cpu, 'requests.storage': q.storage }).every(([k, v]) => !v || r?.status?.hard?.[k] === v);
    }, 300_000);
    h.as('academy-admin');
  };
  const row = async (kind: string, name: string) => new RegExp(`^${name}\\s+(\\S+)\\s+(\\S+)\\s`, 'm').exec((await h.run(`kubectl get ${kind} -n tenant-academy ${name}`)).out)?.slice(1, 3).join(' ');
  const workloads = async (kind: string, name: string) => /WorkloadsReady=(\w+)/.exec((await h.run(`kubectl get ${kind} -n tenant-academy ${name} -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'`)).out)?.[1];
  const refusals = async (what: RegExp) => (await h.run('kubectl get events -n tenant-academy --field-selector reason=FailedCreate')).out.split('\n').filter((l) => /exceeded quota/.test(l) && what.test(l));
  const brokers = async () => (await h.facts()).pods.filter((p) => p.ns === 'tenant-academy' && /^kafka-events-b-/.test(p.name) && p.ready).length;

  it('shows the storage refusal of the brokers, then creates them and the topic once there is room', async () => {
    h.as('platform-admin');
    await h.start('c1.kafka-events');
    await quota({ cpu: '8', memory: '16Gi', storage: '1Gi' });
    h.home.files['k.yaml'] = KAFKA;
    expect((await h.run('kubectl apply -f k.yaml')).out).toContain('kafka.apps.cozystack.io/events created');
    const seen = await h.until('a FailedCreate of a broker claim', async () => (await refusals(/Claim data-\d+-kafka-events-/)).length > 0, 600_000);
    expect(seen).toBe(true);
    // The monitors count the pods within a few seconds (golden 08: WorkloadsReady=False while the pods are refused).
    await h.until('WorkloadsReady=False', async () => (await workloads('kafkas.apps.cozystack.io', 'events')) === 'False', 120_000);
    expect(await brokers()).toBe(0);
    await quota({ cpu: '8', memory: '16Gi', storage: '60Gi' });
    await h.until('events True True', async () => (await row('kafkas.apps.cozystack.io', 'events')) === 'True True', 600_000);
    await h.until('topic orders in Kafka', async () => /^orders$/m.test((await h.run(`kafka-topics.sh ${SERVER} --list`)).out), 300_000);
    const p = await h.run(`kafka-console-producer.sh ${SERVER} --topic orders`, ['{"order":1}\r', '\x04']);
    expect(p.code, p.out).toBe(0);
  }, 1_800_000);

  const claims = async () => ((await h.tab.client.getOr('/api/v1/namespaces/tenant-academy/persistentvolumeclaims'))?.items ?? []).filter((c: { metadata: { name: string } }) => /kafka-events/.test(c.metadata.name)).length;
  const dropKafka = async () => {
    expect((await h.run('kubectl delete kafkas.apps.cozystack.io -n tenant-academy events')).code).toBe(0);
    // Broker and controller pods (<cluster>-<pool>-<id>); the hook Jobs' pods stay until their TTL.
    await h.until('Kafka pods gone', async () => !(await h.facts()).pods.some((p) => p.ns === 'tenant-academy' && /^kafka-events-[bc]-[0-9a-z]+-\d+$/.test(p.name)), 600_000);
  };

  it('deleting Kafka leaves its claims, and a Kafka ordered again over them does not start (deleteClaim: false)', async () => {
    await dropKafka();
    expect(await claims()).toBe(6);
    expect((await h.run('kubectl apply -f k.yaml')).out).toContain('kafka.apps.cozystack.io/events created');
    await h.until('a broker in CrashLoopBackOff', async () => /kafka-events-b-\S+\s+0\/1\s+CrashLoopBackOff/.test((await h.run('kubectl get pods -n tenant-academy')).out), 600_000);
    await h.until('WorkloadsReady=False', async () => (await workloads('kafkas.apps.cozystack.io', 'events')) === 'False', 120_000);
    for (let i = 0; i < 10; i++) {
      expect(await brokers()).toBe(0);
      expect(await workloads('kafkas.apps.cozystack.io', 'events')).toBe('False');
      await new Promise((r) => setTimeout(r, 3000));
    }
    await dropKafka();
    // The platform administrators remove the claims (lesson «Kafka», module 5).
    h.as('platform-admin');
    expect((await h.run('kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events')).code).toBe(0);
    h.as('academy-admin');
    await h.until('claims gone', async () => (await claims()) === 0, 300_000);
  }, 1_800_000);

  // The 1.8.0 WorkloadMonitor (internal/controller/workloadmonitor_controller.go) is operational
  // while availableReplicas >= minReplicas, and the Kafka chart sets minReplicas 1 on the broker
  // and the controller monitors: one CPU lets at most one of their pods start, so one monitor counts none.
  it('a Kafka ordered into a CPU quota without room stays WorkloadsReady=False until its brokers run', async () => {
    await quota({ cpu: '1', memory: '16Gi', storage: '60Gi' });
    expect((await h.run('kubectl apply -f k.yaml')).out).toContain('kafka.apps.cozystack.io/events created');
    await h.until('a FailedCreate of a Kafka pod', async () => (await refusals(/create Pod kafka-events-/)).length > 0, 600_000);
    // Let the platform settle: the release installs, the monitors count, and nothing pretends the brokers run.
    await h.until('Ready True', async () => (await row('kafkas.apps.cozystack.io', 'events'))?.startsWith('True'), 600_000);
    await h.until('WorkloadsReady=False', async () => (await workloads('kafkas.apps.cozystack.io', 'events')) === 'False', 120_000);
    for (let i = 0; i < 10; i++) {
      const running = (await h.facts()).pods.filter((p) => p.ns === 'tenant-academy' && /^kafka-events-[bc]-/.test(p.name) && p.ready).length;
      expect(running).toBeLessThanOrEqual(1);
      expect(await workloads('kafkas.apps.cozystack.io', 'events')).toBe('False');
      await new Promise((r) => setTimeout(r, 3000));
    }
    await quota({ cpu: '8', memory: '16Gi', storage: '60Gi' });
    await h.until('events True True', async () => (await row('kafkas.apps.cozystack.io', 'events')) === 'True True', 600_000);
    expect(await brokers()).toBe(3);
    await h.until('topic orders in Kafka', async () => /^orders$/m.test((await h.run(`kafka-topics.sh ${SERVER} --list`)).out), 300_000);
    await dropKafka();
    h.as('platform-admin');
    expect((await h.run('kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events')).code).toBe(0);
    h.as('academy-admin');
  }, 1_800_000);

  it('RabbitMQ refused by the storage quota leaves a FailedCreate and stays WorkloadsReady=False', async () => {
    await h.until('kafka claims released', async () => !((await h.tab.client.getOr('/api/v1/namespaces/tenant-academy/persistentvolumeclaims'))?.items ?? []).some((c: { metadata: { name: string } }) => /kafka-events/.test(c.metadata.name)), 600_000);
    await quota({ cpu: '8', memory: '16Gi', storage: '1Gi' });
    h.home.files['r.yaml'] = RABBIT;
    expect((await h.run('kubectl apply -f r.yaml')).out).toContain('created');
    await h.until('a FailedCreate of a RabbitMQ claim', async () => (await refusals(/Claim persistence-rabbitmq-jobs-server-\d/)).length > 0, 600_000);
    await h.until('WorkloadsReady=False', async () => (await workloads('rabbitmqs.apps.cozystack.io', 'jobs')) === 'False', 120_000);
    await quota({ cpu: '8', memory: '16Gi', storage: '60Gi' });
    await h.until('jobs True True', async () => (await row('rabbitmqs.apps.cozystack.io', 'jobs')) === 'True True', 600_000);
  }, 1_800_000);
});
