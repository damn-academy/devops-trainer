// The C1 labs of modules 5-8 (group b) end to end on the in-tab Cozystack
// under Node, one `describe` per lab keyed by its id: the platform boots fresh for the lab (as a direct
// link does), the lab's `prepare` runs as the stage runs it, a reference
// solution goes through the learner's doors (the terminal as the chosen
// identity), every goal ticks, and a wrong path does not tick the final goal.
// Run one lab per process, under the shared lock:
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c1-labs-b-e2e.test.ts -t c1.redis-cache --maxWorkers=1

import { writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { enabled, harness, WALK } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c1-labs-b-e2e');

/** Writes the harness trace to COZYSTACK_LAB_LOG every 15 s, so a run the watchdog kills still leaves it. */
const live = (h: { log: string[] }) => {
  const file = process.env.COZYSTACK_LAB_LOG;
  if (!file) return () => {};
  const t = setInterval(() => { try { writeFileSync(file, h.log.join('\n')); } catch { /* the next tick retries */ } }, 15_000);
  return () => clearInterval(t);
};

const secretOf = (out: string) => out.trim().split('\n').at(-1)!.trim();

describe.skipIf(!enabled)('c1.redis-cache', () => {
  const h = harness('c1.redis-cache');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  it('reaches every goal through the terminal, and a wrong path does not tick the final goal', async () => {
    const lab = await h.start('c1.redis-cache');
    expect(h.home.identity).toBe('academy-admin');
    h.fill('redis-cache.yaml', { replicas: '2', size: '1Gi' });
    expect((await h.run('kubectl apply -f redis-cache.yaml')).out).toContain('redis.apps.cozystack.io/cache created');
    await h.until('cache Ready', async () => /^cache\s+True\s+True\s/m.test((await h.run('kubectl get redis.apps.cozystack.io -n tenant-academy cache')).out), 300_000);
    await h.reach(lab, 'ready');
    await h.until('five pods', async () => /rfs-redis-cache-/.test((await h.run('kubectl get pods -n tenant-academy')).out));
    await h.run('kubectl get svc -n tenant-academy');
    const pw = secretOf((await h.run("kubectl get tenantsecret -n tenant-academy redis-cache-auth -o jsonpath='{.data.password}' | base64 -d")).out);
    expect(pw.length).toBeGreaterThan(10);
    // A wrong password and no password get Redis's own replies.
    expect((await h.run('redis-cli -h rfrm-redis-cache.tenant-academy -a wrong GET stock:42')).out).toContain('WRONGPASS');
    expect((await h.run('redis-cli -h rfrm-redis-cache.tenant-academy GET stock:42')).out).toContain('NOAUTH Authentication required.');
    // The replica refuses a write.
    expect((await h.run(`redis-cli -h rfrs-redis-cache.tenant-academy -a ${pw} SET x y`)).out).toContain('READONLY');
    const session = await h.run(`redis-cli -h rfrm-redis-cache.tenant-academy -a ${pw}`, ['SET stock:42 "in stock: 7" EX 600\r', 'GET stock:42\r', 'TTL stock:42\r', 'INFO replication\r', 'quit\r']);
    expect(session.out).toContain('"in stock: 7"');
    expect(session.out).toContain('role:master');
    await h.reach(lab, 'key');
    const roles = (await h.run('kubectl get pods -n tenant-academy -L redisfailovers-role')).out;
    const master = /^(rfr-redis-cache-\d)\s.*\bmaster\s*$/m.exec(roles)?.[1];
    const replica = /^(rfr-redis-cache-\d)\s.*\bslave\s*$/m.exec(roles)?.[1];
    expect(master, roles).toBeTruthy();
    // Wrong path: deleting the replica is not losing the primary.
    expect((await h.run(`kubectl delete pod -n tenant-academy ${replica}`)).code).toBe(0);
    await new Promise((r) => setTimeout(r, 3000));
    expect(await h.holds(lab, 'killed')).toBe(false);
    await h.until('replica back', async () => new RegExp(`^${replica}\\s+2/2\\s+Running`, 'm').test((await h.run('kubectl get pods -n tenant-academy')).out));
    expect((await h.run(`kubectl delete pod -n tenant-academy ${master}`)).code).toBe(0);
    await h.until('a new primary', async () => new RegExp(`^${replica}\\s.*\\bmaster\\s*$`, 'm').test((await h.run('kubectl get pods -n tenant-academy -L redisfailovers-role')).out));
    await h.reach(lab, 'killed');
    // A wrong path for the final goal: reading through the replica Service shows no primary.
    await h.run(`redis-cli -h rfrs-redis-cache.tenant-academy -a ${pw} INFO replication`);
    expect(await h.holds(lab, 'survived')).toBe(false);
    await h.run(`redis-cli -h rfrm-redis-cache.tenant-academy -a ${pw} INFO replication`);
    await h.run(`redis-cli -h rfrm-redis-cache.tenant-academy -a ${pw} GET stock:42`);
    await h.reach(lab);
  }, 900_000);
});

describe.skipIf(!enabled)('c1.kafka-events', () => {
  const h = harness('c1.kafka-events');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  const server = '--bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092';
  it('reaches every goal through the terminal, and a topic created inside Kafka does not tick the final goal', async () => {
    const lab = await h.start('c1.kafka-events');
    h.fill('kafka-events.yaml', { replicas: '3', size: '2Gi', partitions: '3' });
    h.fill('kafka-events.yaml', { replicas: '3' });
    expect((await h.run('kubectl apply -f kafka-events.yaml')).out).toContain('kafka.apps.cozystack.io/events created');
    await h.run('kubectl get pods -n tenant-academy');
    await h.until('events Ready', async () => /^events\s+True\s+True\s/m.test((await h.run('kubectl get kafkas.apps.cozystack.io -n tenant-academy events')).out), 400_000);
    await h.run('kubectl get svc -n tenant-academy');
    await h.reach(lab, 'bootstrap');
    await h.until('topic orders in Kafka', async () => /^orders$/m.test((await h.run(`kafka-topics.sh ${server} --list`)).out));
    const p = await h.run(`kafka-console-producer.sh ${server} --topic orders --property parse.key=true --property key.separator=:`, ['1042:{"order":1042,"status":"created"}\r', '\x04']);
    expect(p.code, p.out).toBe(0);
    // The consumer waits for new messages until Ctrl+C, as kafka-console-consumer.sh does.
    const c = await h.run(`kafka-console-consumer.sh ${server} --topic orders --from-beginning --group warehouse`, [], 3000);
    expect(c.out).toContain('{"order":1042,"status":"created"}');
    await h.reach(lab, 'consumed');
    // Wrong path: a topic created by a command inside Kafka, not by the order.
    expect((await h.run(`kafka-topics.sh ${server} --create --topic payments --partitions 3 --replication-factor 3`)).out).toContain('Created topic payments.');
    expect((await h.run(`kafka-topics.sh ${server} --list`)).out).toMatch(/^payments$/m);
    expect(await h.holds(lab, 'payments')).toBe(false);
    h.home.files['kafka-events.yaml'] += '  - name: payments\n    partitions: 3\n    replicas: 3\n';
    expect((await h.run('kubectl apply -f kafka-events.yaml')).code).toBe(0);
    await h.until('payments listed', async () => /^payments$/m.test((await h.run(`kafka-topics.sh ${server} --list`)).out));
    await h.reach(lab, 'payments');
    // The last part: delete Kafka, see its claims still in the quota, and let the platform team remove them.
    expect((await h.run('kubectl delete kafkas.apps.cozystack.io -n tenant-academy events')).code).toBe(0);
    // Broker and controller pods; the pods of the chart's hook Jobs stay until their TTL.
    await h.until('Kafka pods gone', async () => !/^kafka-events-[bc]-/m.test((await h.run('kubectl get pods -n tenant-academy')).out), 600_000);
    expect((await h.run('kubectl get resourcequota -n tenant-academy')).out).toMatch(/requests\.storage: [1-9]\d*Gi\//);
    await h.reach(lab, 'deleted', 60_000);
    // Wrong path: the tenant administrator cannot delete the claims.
    expect((await h.run('kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events')).out).toMatch(/forbidden/i);
    expect(await h.holds(lab, 'claims')).toBe(false);
    h.as('platform-admin');
    expect((await h.run('kubectl delete pvc -n tenant-academy -l strimzi.io/cluster=kafka-events')).code).toBe(0);
    h.as('academy-admin');
    await h.run('kubectl get resourcequota -n tenant-academy');
    await h.reach(lab, undefined, 300_000);
  }, 1_800_000);
});

describe.skipIf(!enabled)('c1.rabbitmq-jobs', () => {
  const h = harness('c1.rabbitmq-jobs');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  const url = (user: string, pw: string) => `--url=amqp://${user}:${pw}@rabbitmq-jobs.tenant-academy:5672/invoices`;
  const password = async (user: string) => secretOf((await h.run(`kubectl get tenantsecret -n tenant-academy rabbitmq-jobs-${user}-credentials -o jsonpath='{.data.password}' | base64 -d`)).out);
  it('reaches every goal through the terminal, and a wrong password does not tick the final goal', async () => {
    const lab = await h.start('c1.rabbitmq-jobs');
    h.home.files['rabbitmq-jobs.yaml'] = h.home.files['rabbitmq-jobs.yaml'].replace('- ""', '- billing').replace('- ""', '- audit');
    expect((await h.run('kubectl apply -f rabbitmq-jobs.yaml')).out).toContain('rabbitmq.apps.cozystack.io/jobs created');
    await h.until('jobs Ready', async () => /^jobs\s+True\s+True\s/m.test((await h.run('kubectl get rabbitmqs.apps.cozystack.io -n tenant-academy jobs')).out), 400_000);
    await h.run('kubectl get svc -n tenant-academy');
    const billing = await password('billing');
    await h.reach(lab, 'password');
    await h.until('topology ready', async () => (await h.run(`amqp-declare-queue ${url('billing', billing)} -q invoices -d`)).code === 0, 120_000);
    expect((await h.run(`amqp-publish ${url('billing', billing)} -r invoices -b '{"order":1042}'`)).code).toBe(0);
    const audit = await h.run(`amqp-publish ${url('audit', await password('audit'))} -r invoices -b '{"order":1043}'`);
    expect(audit.out).toContain("write access to exchange 'amq.default' in vhost 'invoices' refused for user 'audit'");
    expect((await h.run(`amqp-get ${url('billing', billing)} -q invoices`)).out).toBe('{"order":1042}');
    await h.reach(lab, 'taken');
    // Wrong path: a wrong password is refused at login, not on the vhost.
    const wrong = await h.run(`amqp-get ${url('reports', 'wrong')} -q invoices`);
    expect(wrong.out).toContain('ACCESS_REFUSED - Login was refused');
    expect(await h.holds(lab, 'reports-refused')).toBe(false);
    const refused = await h.run(`amqp-get ${url('reports', await password('reports'))} -q invoices`);
    expect(refused.out).toContain("NOT_ALLOWED - access to vhost 'invoices' refused for user 'reports'");
    await h.reach(lab);
  }, 1_200_000);
});

describe.skipIf(!enabled)('c1.bucket-exports', () => {
  const h = harness('c1.bucket-exports');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  const key = async (user: string, field: string) => secretOf((await h.run(`kubectl get tenantsecret -n tenant-academy bucket-exports-${user}-credentials -o jsonpath='{.data.${field}}' | base64 -d`)).out);
  it('reaches every goal through the terminal, and a listing with the auditor keys does not tick the final goal', async () => {
    const lab = await h.start('c1.bucket-exports');
    h.fill('bucket-exports.yaml', { readonly: 'true' });
    expect((await h.run('kubectl apply -f bucket-exports.yaml')).out).toContain('bucket.apps.cozystack.io/exports created');
    await h.until('Ready True, WORKLOADS False', async () => /^exports\s+True\s+False\s/m.test((await h.run('kubectl get buckets.apps.cozystack.io -n tenant-academy exports')).out), 300_000);
    await h.run("kubectl get buckets.apps.cozystack.io -n tenant-academy exports -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{\"\\n\"}{end}'");
    expect((await h.run('kubectl get bucketclaims.objectstorage.k8s.io -n tenant-academy')).out).toMatch(/forbidden/i);
    await h.until('FailedCreateBucket', async () => /FailedCreateBucket/.test((await h.run('kubectl get events -n tenant-academy')).out));
    await h.reach(lab, 'cause');
    // The tenant's own administrator cannot change its Tenant object.
    expect((await h.run('kubectl patch tenants.apps.cozystack.io academy -n tenant-root --type=merge -p \'{"spec":{"seaweedfs":true}}\'')).code).not.toBe(0);
    h.as('platform-admin');
    expect((await h.run('kubectl patch tenants.apps.cozystack.io academy -n tenant-root --type=merge -p \'{"spec":{"seaweedfs":true}}\'')).code).toBe(0);
    await h.until('seaweedfs Ready', async () => / True /.test((await h.run('kubectl get hr -n tenant-academy seaweedfs')).out), 400_000);
    await h.reach(lab, 'seaweedfs');
    h.as('academy-admin');
    expect((await h.run('kubectl delete buckets.apps.cozystack.io -n tenant-academy exports')).code).toBe(0);
    await h.until('bucket gone', async () => !/^exports\s/m.test((await h.run('kubectl get buckets.apps.cozystack.io -n tenant-academy')).out));
    expect((await h.run('kubectl apply -f bucket-exports.yaml')).code).toBe(0);
    await h.until('exports Ready', async () => /^exports\s+True\s+True\s/m.test((await h.run('kubectl get buckets.apps.cozystack.io -n tenant-academy exports')).out), 300_000);
    // 1.8.0 forces only the platform bucket's -system release: if it rendered before the driver's keys,
    // the platform administrator forces it (forceAt = requestedAt), the path the lab describes.
    const hasKeys = async () => (await h.run('kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o yaml')).code === 0;
    if (!await hasKeys()) await new Promise((r) => setTimeout(r, 20_000));
    if (!await hasKeys()) {
      h.log.push('keys missing after the re-order: forcing bucket-exports-system as the platform administrator');
      h.as('platform-admin');
      // The driver's Secret bucket-exports-uploader is what the forced render reads.
      await h.until('the COSI Secret of uploader', async () => (await h.run('kubectl get secret -n tenant-academy bucket-exports-uploader')).code === 0, 180_000);
      await h.run('kubectl get hr -n tenant-academy bucket-exports-system -o yaml');
      const at = new Date().toISOString();
      expect((await h.run(`kubectl annotate hr -n tenant-academy bucket-exports-system --overwrite reconcile.fluxcd.io/requestedAt=${at} reconcile.fluxcd.io/forceAt=${at}`)).code).toBe(0);
      h.as('academy-admin');
    }
    await h.until('keys', hasKeys, 120_000).catch(async (e) => {
      h.as('platform-admin');
      await h.run('kubectl get secrets -n tenant-academy');
      await h.run('kubectl get hr -n tenant-academy bucket-exports-system -o yaml');
      await h.run('kubectl get bucketaccesses.objectstorage.k8s.io -n tenant-academy -o yaml');
      throw e;
    });
    await h.reach(lab, 'keys');
    const bucket = await key('uploader', 'bucketName'), endpoint = await key('uploader', 'endpoint');
    await h.run(`export AWS_ACCESS_KEY_ID=${await key('uploader', 'accessKey')}`);
    await h.run(`export AWS_SECRET_ACCESS_KEY=${await key('uploader', 'secretKey')}`);
    // The display name is not the bucket's name in the store.
    expect((await h.run(`aws s3 cp orders-2026-12-14.csv s3://exports/ --endpoint-url https://${endpoint}`)).code).not.toBe(0);
    expect((await h.run(`aws s3 cp orders-2026-12-14.csv s3://${bucket}/ --endpoint-url https://${endpoint}`)).out).toContain('upload:');
    await h.run(`aws s3 ls s3://${bucket}/ --endpoint-url https://${endpoint}`);
    await h.reach(lab, 'listed');
    await h.run(`export AWS_ACCESS_KEY_ID=${await key('auditor', 'accessKey')}`);
    await h.run(`export AWS_SECRET_ACCESS_KEY=${await key('auditor', 'secretKey')}`);
    // Wrong path: listing with the auditor's keys is allowed and proves nothing about writes.
    expect((await h.run(`aws s3 ls s3://${bucket}/ --endpoint-url https://${endpoint}`)).out).toContain('orders-2026-12-14.csv');
    expect(await h.holds(lab, 'readonly-refused')).toBe(false);
    // Wrong path: a refusal on a bucket the keys were not issued for is not the read-only refusal (personas C1 round 2).
    expect((await h.run(`aws s3 cp orders-2026-12-14.csv s3://exports/copy.csv --endpoint-url https://${endpoint}`)).out).toContain('AccessDenied');
    expect(await h.holds(lab, 'readonly-refused')).toBe(false);
    expect((await h.run(`aws s3 cp orders-2026-12-14.csv s3://${bucket}/copy.csv --endpoint-url https://${endpoint}`)).out).toContain('AccessDenied');
    await h.reach(lab);
  }, 1_200_000);
});

describe.skipIf(!enabled)('c1.backup-orders', () => {
  const h = harness('c1.backup-orders');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  it('reaches every goal through the terminal, and a weekly Plan does not tick the final goal', async () => {
    const lab = await h.start('c1.backup-orders');
    const classes = await h.run('kubectl get backupclasses.backups.cozystack.io');
    expect(classes.out).toContain('cozy-default');
    await h.run('kubectl get backupclasses.backups.cozystack.io cozy-default -o yaml');
    h.fill('orders.yaml', { enabled: 'true', useSystemBucket: 'true' });
    expect((await h.run('kubectl apply -f orders.yaml')).code).toBe(0);
    await h.reach(lab, 'backup-enabled', 300_000);
    expect((await h.run('psql -h postgres-orders-rw.tenant-academy app')).code).toBe(0);
    expect((await h.run('SELECT count(*) FROM orders;')).out).toContain('3');
    expect((await h.run("INSERT INTO orders (item) VALUES ('lamp'), ('desk');")).out).toContain('INSERT 0 2');
    await h.run('\\q');
    await h.reach(lab, 'rows-added');
    h.fill('backupjob-orders.yaml', { kind: 'Postgres', name: 'orders', backupClassName: 'cozy-default' });
    expect((await h.run('kubectl apply -f backupjob-orders.yaml')).out).toContain('backupjob.backups.cozystack.io/orders-adhoc created');
    // Live run 09-backup-restore.txt: while the instances restart with the plugin, the job has no phase and both
    // PluginRolledOut and Ready say WaitingForPluginRollout; then Running with WaitingForCNPGBackup; then BackupCompleted.
    const reasons = new Set<string>();
    const jobConditions = "kubectl get backupjobs.backups.cozystack.io -n tenant-academy orders-adhoc -o jsonpath='{.status.phase} {range .status.conditions[*]}{.type}={.reason} {end}'";
    await h.until('job Succeeded', async () => { const c = (await h.run(jobConditions)).out; for (const m of c.matchAll(/(\w+)=(\w+)/g)) reasons.add(`${m[1]}=${m[2]}`); return /^Succeeded\b/.test(c); }, 600_000).catch(async (e) => {
      // What the backup waits for: the CNPG Backup's phase, the cluster's phase and an open transaction in the database.
      const { databaseTransactionOpen } = await import('../src/engine/cozystack-kw/psql');
      const b = await h.tab.client.getOr('/apis/postgresql.cnpg.io/v1/namespaces/tenant-academy/backups/orders-adhoc');
      const c = await h.tab.client.getOr('/apis/postgresql.cnpg.io/v1/namespaces/tenant-academy/clusters/postgres-orders');
      const { barrierHolder } = await import('../src/engine/cozystack-kw/state/barrier');
      h.log.push(`BACKUP STUCK cnpg backup ${JSON.stringify(b?.status ?? null)}; cluster ${c?.status?.phase}; transaction open ${await databaseTransactionOpen('tenant-academy/postgres-orders')}; barrier ${JSON.stringify(barrierHolder() ?? null)}`);
      h.log.push(`DB HISTORY\n${(await import('../src/engine/cozystack-kw/psql')).databaseHistory().join('\n')}`);
      throw e;
    });
    expect([...reasons]).toEqual(expect.arrayContaining(['PluginRolledOut=WaitingForPluginRollout', 'Ready=WaitingForPluginRollout', 'PluginRolledOut=PluginRolledOut', 'Ready=BackupCompleted']));
    expect([...reasons]).not.toContain('PluginRolledOut=AttachingPlugin');
    expect((await h.run('kubectl get backupjobs.backups.cozystack.io -n tenant-academy')).out).toMatch(/^orders-adhoc\s+Succeeded\b/m);
    await h.run('kubectl get backups.backups.cozystack.io -n tenant-academy');
    await h.reach(lab, 'job-succeeded');
    // v1.8.0: status.artifact.uri is cnpg://<serverName>/<cnpg.io Backup>, the bucket address is in driverMetadata.
    const art = await h.run('kubectl get backups.backups.cozystack.io -n tenant-academy orders-adhoc -o yaml');
    expect(art.out).toMatch(/uri: cnpg:\/\/tenant-academy-orders-\S+\/orders-adhoc\b/);
    expect(art.out).toMatch(/cnpg\.io\/destination-path: s3:\/\/\S+\/tenant-academy\/orders\//);
    expect(art.out).not.toMatch(/sizeBytes/);
    await h.reach(lab, 'files-seen');
    // Wrong path: a weekly schedule.
    const plan = (cron: string) => `apiVersion: backups.cozystack.io/v1alpha1\nkind: Plan\nmetadata:\n  name: orders-daily\n  namespace: tenant-academy\nspec:\n  applicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: orders\n  backupClassName: cozy-default\n  schedule:\n    type: cron\n    cron: "${cron}"\n`;
    h.home.files['plan-orders.yaml'] = plan('0 2 * * 0');
    expect((await h.run('kubectl apply -f plan-orders.yaml')).code).toBe(0);
    await new Promise((r) => setTimeout(r, 2000));
    expect(await h.holds(lab, 'plan-daily')).toBe(false);
    h.home.files['plan-orders.yaml'] = plan('0 2 * * *');
    expect((await h.run('kubectl apply -f plan-orders.yaml')).code).toBe(0);
    await h.reach(lab);
  }, 1_500_000);
});

describe.skipIf(!enabled)('c1.restore-orders', () => {
  const h = harness('c1.restore-orders');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  it('prepares the backup itself on a direct link, reaches every goal, and a restore after the deletion does not bring the rows back', async () => {
    const lab = await h.start('c1.restore-orders');
    expect((await h.run('kubectl get backups.backups.cozystack.io -n tenant-academy')).out).toMatch(/^orders-adhoc\s/m);
    await h.run('psql -h postgres-orders-rw.tenant-academy app');
    expect((await h.run("INSERT INTO orders (item) VALUES ('after-backup');")).out).toContain('INSERT 0 1');
    await h.run('\\q');
    await new Promise((r) => setTimeout(r, 1500));
    // The time kept in a variable counts as noted (personas C1 round 2: only a printed date did).
    expect((await h.run('export T=$(date -u +%Y-%m-%dT%H:%M:%SZ)')).code).toBe(0);
    const time = (await h.run('echo $T')).out.trim();
    expect(time).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
    await new Promise((r) => setTimeout(r, 1500));
    await h.reach(lab, 'time-noted');
    await h.run('psql -h postgres-orders-rw.tenant-academy app');
    expect((await h.run("DELETE FROM orders WHERE item <> 'after-backup';")).out).toContain('DELETE 5');
    await h.run('\\q');
    await h.reach(lab, 'rows-deleted');
    h.fill('orders-restored.yaml', { name: 'orders-restored', size: '4Gi' });
    expect((await h.run('kubectl apply -f orders-restored.yaml')).code).toBe(0);
    await h.reach(lab, 'target-ready', 300_000);
    h.fill('restorejob-orders.yaml', { name: 'orders-adhoc' });
    h.fill('restorejob-orders.yaml', { name: 'orders-restored', recoveryTime: `"${time}"` });
    expect((await h.run('kubectl apply -f restorejob-orders.yaml')).code).toBe(0);
    await h.until('restore Succeeded', async () => /^orders-to-restored\s+Succeeded\b/m.test((await h.run('kubectl get restorejobs.backups.cozystack.io -n tenant-academy')).out), 600_000);
    // Live run 17-restore-owner-password.txt: the owner app of the restored database has a new password, the
    // source's fails, and the platform team puts the new one into ~/.pgpass as a line for the restored address.
    const sourceOwner = /^\*:5432:\*:app:(.*)$/m.exec(h.home.files['.pgpass'] ?? '')![1];
    await h.until('the restored owner password in ~/.pgpass', async () => /^postgres-orders-restored-rw\.tenant-academy:5432:\*:app:/m.test(h.home.files['.pgpass'] ?? ''), 60_000);
    const stale = await h.run(`PGPASSWORD='${sourceOwner}' psql -h postgres-orders-restored-rw.tenant-academy app -c 'select 1'`);
    expect(stale.code).toBe(2);
    expect(stale.out).toContain('password authentication failed for user "app"');
    await h.run('psql -h postgres-orders-restored-rw.tenant-academy app');
    const all = await h.run('SELECT * FROM orders;');
    expect(all.out).toContain('after-backup');
    expect(all.out).toContain('(6 rows)');
    await h.run('\\q');
    await h.reach(lab, 'rows-back');
    // Live run 09-backup-restore.txt: the job ends Ready=True/RestoreCompletedCredentialsPending, the restored
    // application got the backup's users with Credentials of its own in NotIssued, and web needs a fresh mint.
    const done = `kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-to-restored -o jsonpath='{.status.phase} {range .status.conditions[*]}{.type}={.status}/{.reason} {end}'`;
    expect((await h.run(done)).out.trim()).toBe('Succeeded WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged RecoveryConverged=True/RecoveryConverged Ready=True/RestoreCompletedCredentialsPending');
    const creds = await h.until('restored Credentials', async () => { const o = (await h.run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out; return /postgres-orders-restored\.web\s/.test(o) && o; }, 120_000);
    expect(creds).toMatch(/postgres-orders-restored\.web\s+Postgres\/orders-restored\s+web\s+NotIssued/);
    const mint = await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders-restored.web/mint -f credential-request.json');
    const webPassword = /"password":\s*"([^"]+)"/.exec(mint.out)![1];
    await h.until('web signs in to the restored database', async () => { const r = await h.run(`PGPASSWORD=${webPassword} psql -h postgres-orders-restored-rw.tenant-academy -U web orders`); if (r.code === 0) await h.run('\\q'); return r.code === 0; }, 120_000);
    // Personas 24.12.2026 (Leyla, Mira): web's session answers as PostgreSQL would. \l lists the owner's
    // database app next to orders, \dt lists only the tables of orders (empty on a fresh platform), and the orders
    // of the lab, which live in app, are not visible from orders, qualified or not.
    await h.run(`PGPASSWORD=${webPassword} psql -h postgres-orders-restored-rw.tenant-academy -U web orders`);
    const dbs = (await h.run('\\l')).out;
    expect(dbs).toMatch(/^ app\s+\| app\s/m);
    expect(dbs).toMatch(/^ orders\s+\|/m);
    const dt = (await h.run('\\dt')).out;
    if (WALK) {
      // In course order the restored orders database holds what web itself created there in earlier labs
      // (ticks of c1.change-app and c1.failover-service), as the step's text says, and nothing of the owner's.
      const rows = dt.split('\n').filter((l) => /^ public \|/.test(l));
      expect(rows.every((l) => /\|\s*web\s*$/.test(l)), dt).toBe(true);
    } else {
      expect(dt).toContain('Did not find any tables.');
      expect((await h.run('SELECT * FROM orders;')).out).toContain('relation "orders" does not exist');
      expect((await h.run('SELECT * FROM public.orders;')).out).toContain('relation "public.orders" does not exist');
    }
    await h.run('\\q');
    // In the owner's database web is refused on the owner's table, as PostgreSQL refuses it.
    await h.run(`PGPASSWORD=${webPassword} psql -h postgres-orders-restored-rw.tenant-academy -U web app`);
    expect((await h.run('SELECT * FROM orders;')).out).toContain('permission denied for table orders');
    await h.run('\\q');
    await h.reach(lab, 'restored-web');
    // A time past the last archived segment, into the existing target as on the stand: Running with the archive
    // checked and the target purged, then Failed with RecoveryConverged=False and RecoveryTargetUnreachable at the
    // deadline (here 60 s), never a restore of the archive's end (personas C1 round 2). The purged target stays
    // without an instance (live run 09-backup-restore.txt).
    const future = new Date(Date.now() + 8 * 3600_000).toISOString().replace(/\.\d+Z$/, 'Z');
    h.home.files['future.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: orders-to-future\n  namespace: tenant-academy\nspec:\n  backupRef:\n    name: orders-adhoc\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: orders-restored\n  options:\n    recoveryTime: "${future}"\n    restoreTimeoutSeconds: 60\n`;
    expect((await h.run('kubectl apply -f future.yaml')).code).toBe(0);
    const cond = `kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-to-future -o jsonpath='{.status.phase} {range .status.conditions[*]}{.type}={.status}/{.reason} {end}'`;
    // v1.8.0 gives no RecoveryConverged before the deadline (cnpgstrategy_controller.go:2361–2393).
    await h.until('Running, target purged', async () => /^Running WALArchiveReady=True\/ArchiveCaughtUp TargetPurged=True\/ClusterPurged\s*$/.test((await h.run(cond)).out), 60_000);
    await h.until('Failed at the deadline', async () => /^Failed .*RecoveryConverged=False\/RecoveryTargetUnreachable Ready=False\/RecoveryTargetUnreachable/.test((await h.run(cond)).out), 180_000);
    expect((await h.tab.client.getOr('/apis/postgresql.cnpg.io/v1/namespaces/tenant-academy/clusters/postgres-orders-restored'))?.status?.phase).toBe('Setting up primary');
    expect((await h.run('kubectl get pods -n tenant-academy')).out).not.toMatch(/^postgres-orders-restored-1\s/m);
    expect((await h.run('kubectl delete restorejobs.backups.cozystack.io -n tenant-academy orders-to-future')).code).toBe(0);
    // The final goal: the same backup without a time replays the deletion too.
    h.home.files['latest.yaml'] = 'apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: orders-to-latest\n  namespace: tenant-academy\nspec:\n  backupRef:\n    name: orders-adhoc\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: Postgres\n    name: orders-latest\n';
    // golden 03: the copy-restore target is ordered first.
    h.home.files['orders-latest.yaml'] = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: orders-latest\n  namespace: tenant-academy\nspec:\n  size: 4Gi\n';
    expect((await h.run('kubectl apply -f orders-latest.yaml')).code).toBe(0);
    expect((await h.run('kubectl apply -f latest.yaml')).code).toBe(0);
    await h.until('latest Succeeded', async () => /^orders-to-latest\s+Succeeded\b/m.test((await h.run('kubectl get restorejobs.backups.cozystack.io -n tenant-academy')).out), 600_000).catch(async (e) => {
      // Where the restore waits: the state barrier's holder and the databases' history.
      const { barrierHolder } = await import('../src/engine/cozystack-kw/state/barrier');
      const psql = await import('../src/engine/cozystack-kw/psql');
      const { archiveStats } = await import('../src/engine/cozystack-kw/state/backup-data');
      h.log.push(`RESTORE STUCK barrier ${JSON.stringify(barrierHolder() ?? null)}; archive ${JSON.stringify(archiveStats)}; open ${JSON.stringify(psql.databaseDebug())}`);
      h.log.push(`DB HISTORY\n${psql.databaseHistory().join('\n')}`);
      throw e;
    });
    // Wrong path: the rows are not printed yet, so the goal waits.
    expect(await h.holds(lab, 'latest-restored')).toBe(false);
    await h.until('the latest owner password in ~/.pgpass', async () => /^postgres-orders-latest-rw\.tenant-academy:5432:\*:app:/m.test(h.home.files['.pgpass'] ?? ''), 60_000);
    await h.run('psql -h postgres-orders-latest-rw.tenant-academy app');
    expect((await h.run('SELECT * FROM orders;')).out).toContain('(1 row)');
    await h.run('\\q');
    await h.reach(lab, 'latest-restored');
    // The cleanup the last step asks for is a goal too.
    expect(await h.holds(lab, 'cleaned-up')).toBe(false);
    expect((await h.run('kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored orders-latest')).code).toBe(0);
    await h.reach(lab);
  }, 1_800_000);
});

/**
 * Under Node the guest Linux (v86) does not run, so the goals that read the
 * guest's own evidence are checked on the collected facts with the evidence a
 * logged-in learner leaves (vm/runtime.ts guestFacts, record.ts vmSessions);
 * scripts/cozystack-lab-check.mjs runs the real guest in Chromium.
 */
const withGuest = (c: import('../src/engine/cozystack-kw/lab-types').CozyFacts, guest: Partial<NonNullable<import('../src/engine/cozystack-kw/lab-types').VmFact['guest']>>, typed: { line: string; out: string }[] = []) => {
  const x = structuredClone(c);
  const v = x.vms.find((m) => m.ns === 'tenant-academy' && m.name === 'billing')!;
  v.guest = { backend: 'v86', loggedIn: true, commands: [], listeningPorts: [], curlReached: false, ...guest };
  x.vmConsole.sessions.push({ ns: 'tenant-academy', vm: 'vm-instance-billing', loggedIn: true, user: 'learner', at: 1 });
  for (const t of typed) x.typed.push({ ...t, at: Number.MAX_SAFE_INTEGER, exit: 0, who: 'academy-admin' });
  return x;
};
const goal = (lab: import('../src/engine/cozystack-kw/lab-types').CozyLab, id: string) => lab.parts.flatMap((p) => p.goals).find((g) => g.id === id)!;

describe.skipIf(!enabled)('c1.billing-vm', () => {
  const h = harness('c1.billing-vm');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  it('reaches the platform goals through the terminal and the guest goals on the guest evidence; a server on another port does not tick the final goal', async () => {
    const lab = await h.start('c1.billing-vm');
    h.fill('disks.yaml', { name: 'ubuntu-24.04', storage: '20Gi' });
    h.fill('disks.yaml', { storage: '3Gi' });
    expect((await h.run('kubectl apply -f disks.yaml')).out).toContain('vmdisk.apps.cozystack.io/data created');
    // DataVolumes are not visible to the tenant (cozystack-basics clusterroles.yaml); the disks' conditions are.
    expect((await h.run('kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy')).out).toMatch(/forbidden/i);
    await h.until('disks Ready', async () => (await h.run('kubectl get vmdisks.apps.cozystack.io -n tenant-academy')).out.match(/^(system|data)\s+True\s+True\s/gm)?.length === 2, 600_000);
    h.log.push(`VMDISKS ${JSON.stringify((await h.facts()).apps.filter((a) => a.kind === 'VMDisk').map((a) => ({ name: a.name, spec: a.spec })))}`);
    await h.reach(lab, 'disks-ready', 300_000);
    h.fill('billing.yaml', { instanceType: 'u1.small' });
    h.home.files['billing.yaml'] = h.home.files['billing.yaml'].replace('- name: ""', '- name: system').replace('- name: ""', '- name: data');
    expect((await h.run('kubectl apply -f billing.yaml')).out).toContain('vminstance.apps.cozystack.io/billing created');
    await h.until('VM Running', async () => /vm-instance-billing\s.*Running/.test((await h.run('kubectl get vm -n tenant-academy')).out), 600_000);
    await h.reach(lab, 'vm-ready', 300_000);
    const c = await h.facts();
    const f = (x: typeof c) => ({ c: x, done: new Map<string, number>(), now: 0 });
    expect(goal(lab, 'guest-login').check(f(c))).toBe(false);
    expect(goal(lab, 'guest-login').check(f(withGuest(c, { commands: ['cat /tmp/cloud-init-ran'] })))).toBe(true);
    expect(goal(lab, 'disks-seen').check(f(withGuest(c, { commands: ['lsblk'] })))).toBe(true);
    const nginx = ['nginx -p /tmp/ -c /home/learner/nginx.conf', 'wget -qO- http://127.0.0.1:8080/'];
    expect(goal(lab, 'service-listens').check(f(withGuest(c, { commands: nginx, listeningPorts: [8080] })))).toBe(true);
    // Wrong path: a server on port 80 answers, but not on 8080.
    expect(goal(lab, 'service-listens').check(f(withGuest(c, { commands: ['nginx', 'wget -qO- http://127.0.0.1:80/'], listeningPorts: [80] })))).toBe(false);
  }, 1_800_000);
});

describe.skipIf(!enabled)('c1.billing-external', () => {
  const h = harness('c1.billing-external');
  let stopLive = () => {};
  beforeAll(() => { stopLive = live(h); return h.boot(); }, 300_000);
  afterAll(() => { stopLive(); h.stop(); });
  it('prepares the machine itself on a direct link, reaches the goals, and a changed type that is not live does not tick the final goal', async () => {
    const lab = await h.start('c1.billing-external');
    await h.until('VM Running', async () => /vm-instance-billing\s.*Running/.test((await h.run('kubectl get vm -n tenant-academy')).out), 900_000);
    await h.run('kubectl get svc -n tenant-academy');
    await h.reach(lab, 'svc-seen');
    h.fill('billing.yaml', { external: 'true' });
    h.home.files['billing.yaml'] = h.home.files['billing.yaml'].replace(/(externalPorts:\n  - )""/, '$18080');
    expect((await h.run('kubectl apply -f billing.yaml')).code).toBe(0);
    const ip = await h.until('external address', async () => /^vm-instance-billing\s+LoadBalancer\s+\S+\s+(\d+\.\d+\.\d+\.\d+)\s/m.exec((await h.run('kubectl get svc -n tenant-academy vm-instance-billing')).out)?.[1], 300_000);
    await h.reach(lab, 'external-on');
    // Port 22 is no longer listed: cozy-proxy drops its packets, so curl times out, and -v prints no request (personas C1 round 2).
    await h.until('the address drops port 22', async () => /Connection timed out/.test((await h.run(`curl -v http://${ip}:22/`)).out), 60_000);
    const dropped = await h.run(`curl -v http://${ip}:22/`);
    expect(dropped.out).toContain(`*   Trying ${ip}:22...`);
    expect(dropped.out).not.toContain('> GET');
    const c = await h.facts();
    const f = (x: typeof c) => ({ c: x, done: new Map<string, number>(), now: 0 });
    expect(goal(lab, 'curl-external').check(f(withGuest(c, { curlReached: true }, [{ line: `curl http://${ip}:8080/`, out: 'hello-from-billing' }])))).toBe(true);
    expect(goal(lab, 'curl-external').check(f(withGuest(c, { curlReached: true }, [{ line: `curl http://${ip}:22/`, out: '' }])))).toBe(false);
    // Wrong path: reading the VirtualMachine before changing the type.
    await h.run('kubectl get vm -n tenant-academy vm-instance-billing -o yaml');
    expect(await h.holds(lab, 'type-live')).toBe(false);
    h.home.files['billing.yaml'] = h.home.files['billing.yaml'].replace('instanceType: u1.small', 'instanceType: u1.medium');
    expect((await h.run('kubectl apply -f billing.yaml')).code).toBe(0);
    h.as('platform-admin');
    await h.until('VMI has 4Gi', async () => /guest: 4Gi/.test((await h.run('kubectl get vmi -n tenant-academy vm-instance-billing -o yaml')).out), 600_000);
    h.as('academy-admin');
    await h.run('kubectl get vm -n tenant-academy vm-instance-billing -o yaml');
    // curl-external needs the guest (checked above on its evidence), so the final goal is checked on its own.
    await h.until('type-live holds', () => h.holds(lab, 'type-live'), 300_000);
    // claim2-vm-memory-growth.txt: the VMI asks for 4Gi, and the guest, without virtio_mem, keeps the 2Gi it booted with.
    h.as('platform-admin');
    const mem = await h.run('kubectl get vmi -n tenant-academy vm-instance-billing -o yaml');
    expect(mem.out).toMatch(/guestRequested: 4Gi/);
    expect(mem.out).toMatch(/guestCurrent: 2Gi/);
    expect(mem.out).toMatch(/maxGuest: 8Gi/);
  }, 2_000_000);
});
