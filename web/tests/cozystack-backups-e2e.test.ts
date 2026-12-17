// Real kube.wasm + cozystack-api schemas, CNPG/Barman and backup-controller
// shapes from Cozystack v1.8.0. COZYSTACK_KW must point to the E3 bundle.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { bootCozystack, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { apiPath } from '../src/engine/cozystack-kw/client';
import { databaseFor } from '../src/engine/cozystack-kw/psql';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { collectExtensionFacts } from '../src/engine/cozystack-kw/ext';
import { newRecorder } from '../src/engine/cozystack-kw/record';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-backups-e2e');
const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && existsSync(`${DIR}/cozystack-bundle.json`);
const CNPG = 'postgresql.cnpg.io/v1';
const GROUP = 'backups.cozystack.io/v1alpha1';
const APPS = 'apps.cozystack.io/v1alpha1';
const ns = 'tenant-root';
const until = async <T>(name: string, run: () => Promise<T | false | undefined>, timeout = 120_000): Promise<T> => {
  const end = Date.now() + timeout;
  for (;;) { const value = await run(); if (value) return value; if (Date.now() > end) throw new Error(`timeout: ${name}`); await new Promise((r) => setTimeout(r, 250)); }
};

describe.skipIf(!enabled)('E3: backup and restore against real API schemas', () => {
  let tab: CozystackTab;
  const logs: string[] = [];
  afterAll(() => { tab?.stop(); console.log(logs.slice(-60).join('\n')); });
  it('boots the real platform with backup CRDs', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((name) => WebAssembly.compile(readFileSync(`${DIR}/${name}.wasm`))));
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmModule: kube, wasmExecUrl: '' }, cozy, bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')), stepMs: 200, onLog: (s) => { logs.push(s); console.log(s); } });
    await until('root tenant ready', async () => (await tab.client.get(apiPath(APPS, 'tenants', ns, 'root'))).status?.conditions?.some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True'));
    expect((await tab.kubectl(['get', 'crd', 'backups.postgresql.cnpg.io', 'scheduledbackups.postgresql.cnpg.io', 'objectstores.barmancloud.cnpg.io', 'backups.velero.io'])).code).toBe(0);
  }, 300_000);

  let beforeChange = '';
  const backupConfig = { enabled: true, schedule: '0 2 * * *', destinationPath: 's3://tenant-backups/orders/', endpointURL: 'https://seaweedfs-s3.tenant-root.svc', s3AccessKey: 'access', s3SecretKey: 'secret', retentionPolicy: '30d' };
  it('renders legacy chart backup values and stores an actual base backup plus WAL', async () => {
    s3store.ensureBucket('tenant-backups'); s3store.setCredentials('tenant-backups', 'access', 'secret');
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'orders', namespace: ns }, spec: { replicas: 1, size: '1Gi', backup: backupConfig } });
    await until('healthy cluster with barman plugin', async () => { const c = await tab.client.getOr(apiPath(CNPG, 'clusters', ns, 'postgres-orders')); return c?.status?.phase === 'Cluster in healthy state' && c.spec?.plugins?.[0]?.name === 'barman-cloud.cloudnative-pg.io'; });
    const schedule = await tab.client.get(apiPath(CNPG, 'scheduledbackups', ns, 'postgres-orders'));
    expect(schedule.spec.schedule).toBe('0 0 2 * * *');
    const object = await tab.client.get(apiPath('barmancloud.cnpg.io/v1', 'objectstores', ns, 'postgres-orders'));
    expect(object.spec.retentionPolicy).toBe('30d');
    const pg = await databaseFor(`${ns}/postgres-orders`);
    await pg.exec('CREATE TABLE orders(id int); INSERT INTO orders VALUES (1);');
    await tab.client.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name: 'base-one', namespace: ns }, spec: { cluster: { name: 'postgres-orders' }, method: 'plugin', pluginConfiguration: { name: 'barman-cloud.cloudnative-pg.io' } } });
    await until('base completed', async () => (await tab.client.get(apiPath(CNPG, 'backups', ns, 'base-one'))).status?.phase === 'completed');
    expect(s3store.list('tenant-backups').some((o) => o.key.endsWith('/data.tar.gz') && o.size > 100)).toBe(true);
    expect(s3store.list('tenant-backups').some((o) => o.key.includes('/wals/'))).toBe(true);
    await new Promise((r) => setTimeout(r, 50));
    beforeChange = new Date().toISOString();
    await new Promise((r) => setTimeout(r, 50));
    await pg.exec('INSERT INTO orders VALUES (2); DELETE FROM orders WHERE id = 1;');
  }, 180_000);

  it('bootstraps a new Postgres from a backup: to its recoveryTime, or to the end of the archive without one', async () => {
    const b = await tab.client.get(apiPath(CNPG, 'backups', ns, 'base-one'));
    // With recoveryTime before the change: the rows of the backup.
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'orders-at-backup', namespace: ns }, spec: { replicas: 1, size: '1Gi', backup: backupConfig, bootstrap: { enabled: true, oldName: 'postgres-orders', backupID: b.status.backupId, recoveryTime: beforeChange } } });
    await until('point-in-time cluster ready', async () => (await tab.client.getOr(apiPath(CNPG, 'clusters', ns, 'postgres-orders-at-backup')))?.status?.phase === 'Cluster in healthy state');
    expect((await (await databaseFor(`${ns}/postgres-orders-at-backup`)).query('SELECT * FROM orders')).rows).toEqual([{ id: 1 }]);
    // Without recoveryTime CloudNativePG sets no recovery target and replays the archived WAL to its end.
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'orders-restored', namespace: ns }, spec: { replicas: 1, size: '1Gi', backup: backupConfig, bootstrap: { enabled: true, oldName: 'postgres-orders', backupID: b.status.backupId } } });
    await until('restored cluster ready', async () => (await tab.client.getOr(apiPath(CNPG, 'clusters', ns, 'postgres-orders-restored')))?.status?.phase === 'Cluster in healthy state');
    const pg = await databaseFor(`${ns}/postgres-orders-restored`);
    expect((await pg.query('SELECT * FROM orders')).rows).toEqual([{ id: 2 }]);
  }, 240_000);

  it('a valid but wrong recovery bucket cannot produce a healthy empty target', async () => {
    s3store.ensureBucket('empty-backups'); s3store.setCredentials('empty-backups', 'access', 'secret');
    const b = await tab.client.get(apiPath(CNPG, 'backups', ns, 'base-one'));
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'bad-recovery', namespace: ns }, spec: { replicas: 1, size: '1Gi', backup: { ...backupConfig, destinationPath: 's3://empty-backups/orders/' }, bootstrap: { enabled: true, oldName: 'postgres-orders', backupID: b.status.backupId } } });
    const failed = await until('recovery failure visible on CNPG', async () => { const c = await tab.client.getOr(apiPath(CNPG, 'clusters', ns, 'postgres-bad-recovery')); return c?.status?.phaseReason?.includes('no target backup') && c; });
    expect(failed.status.phase).not.toBe('Cluster in healthy state');
    expect(failed.status.conditions).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'Ready', status: 'False' })]));
    const pods = await tab.client.get(`/api/v1/namespaces/${ns}/pods?labelSelector=cnpg.io%2Fcluster%3Dpostgres-bad-recovery`);
    expect(pods.items).toHaveLength(0);
  }, 120_000);

  it('reproduces golden 11: cozy-default has no phase and CredentialsProjectionPending', async () => {
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'orders-adhoc', namespace: ns }, spec: { applicationRef: { kind: 'Postgres', name: 'orders', apiGroup: 'apps.cozystack.io' }, backupClassName: 'cozy-default' } });
    const job = await until('golden condition', async () => { const j = await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'orders-adhoc')); return j.status?.conditions?.[0]?.reason === 'CredentialsProjectionPending' && j; });
    expect(job.status.phase).toBeUndefined();
    expect(job.status.conditions[0].message).toBe('source credentials Secret tenant-root/bucket-cozy-backups-system-credentials not found');
  });

  it('runs CNPG BackupClass/BackupJob and restores through RestoreJob', async () => {
    await tab.client.create(apiPath('strategy.backups.cozystack.io/v1alpha1', 'cnpgs'), { apiVersion: 'strategy.backups.cozystack.io/v1alpha1', kind: 'CNPG', metadata: { name: 'tenant-cnpg' }, spec: { template: { barmanObjectStore: { destinationPath: 's3://tenant-backups/orders/', endpointURL: backupConfig.endpointURL, s3Credentials: { secretRef: { name: 'postgres-orders-s3-creds' } } } } } });
    await tab.client.create(apiPath(GROUP, 'backupclasses'), { apiVersion: GROUP, kind: 'BackupClass', metadata: { name: 'tenant-backups' }, spec: { strategies: [{ application: { kind: 'Postgres' }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: 'CNPG', name: 'tenant-cnpg' } }] } });
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'class-copy', namespace: ns }, spec: { applicationRef: { kind: 'Postgres', name: 'orders' }, backupClassName: 'tenant-backups' } });
    await until('BackupJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'class-copy'))).status?.phase === 'Succeeded');
    expect((await tab.client.get(apiPath(GROUP, 'backups', ns, 'class-copy'))).status.phase).toBe('Ready');
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'class-restore', namespace: ns }, spec: { backupRef: { name: 'class-copy' }, targetApplicationRef: { kind: 'Postgres', name: 'class-restored' } } });
    await until('RestoreJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'class-restore'))).status?.phase === 'Succeeded');
    expect((await (await databaseFor(`${ns}/postgres-class-restored`)).query('SELECT * FROM orders')).rows).toEqual([{ id: 2 }]);
    const facts = await collectExtensionFacts(tab, newRecorder());
    expect(facts.backups).toEqual(expect.arrayContaining([expect.objectContaining({ app: 'orders', phase: 'completed', bucket: 'tenant-backups' })]));
    expect(facts.restores).toEqual(expect.arrayContaining([expect.objectContaining({ source: `${ns}/postgres-orders`, target: `${ns}/postgres-class-restored`, dataMatched: true })]));
  }, 180_000);
  it('fails CNPG Backup for missing buckets and incorrect S3 keys', async () => {
    const path = apiPath('barmancloud.cnpg.io/v1', 'objectstores', ns, 'postgres-orders');
    const original = (await tab.client.get(path)).spec.configuration;
    for (const [name, patch, error] of [
      ['missing-bucket', { destinationPath: 's3://missing/orders/' }, 'NoSuchBucket'],
      ['wrong-key', { s3Credentials: { accessKeyId: { name: 'bad-keys', key: 'AWS_ACCESS_KEY_ID' }, secretAccessKey: { name: 'bad-keys', key: 'AWS_SECRET_ACCESS_KEY' } } }, 'InvalidAccessKeyId'],
    ] as const) {
      await tab.client.merge(path, { spec: { configuration: { ...original, ...patch } } });
      await tab.client.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name, namespace: ns }, spec: { cluster: { name: 'postgres-orders' }, method: 'plugin', pluginConfiguration: { name: 'barman-cloud.cloudnative-pg.io' } } });
      const failed = await until(name, async () => { const b = await tab.client.get(apiPath(CNPG, 'backups', ns, name)); return b.status?.phase === 'failed' && b; });
      expect(failed.status.error).toContain(error);
    }
    await tab.client.merge(path, { spec: { configuration: original } });
  });

  it('accepts the keys of a COSI BucketAccess Secret for a bucket the store has no keys for', async () => {
    // E1's Bucket emulator writes the keys only into the BucketInfo Secret (COSI v1alpha1).
    s3store.ensureBucket('cosi-bucket');
    const info = { spec: { bucketName: 'cosi-bucket', authenticationType: 'KEY', secretS3: { endpoint: 'http://seaweedfs-s3.tenant-root.svc.cozy.local:8333', region: '', accessKeyID: 'cosi-access', accessSecretKey: 'cosi-secret' } } };
    await tab.client.create(apiPath('v1', 'secrets', ns), { apiVersion: 'v1', kind: 'Secret', metadata: { name: 'cosi-bucket-access', namespace: ns }, data: { BucketInfo: btoa(JSON.stringify(info)) } });
    await tab.client.create(apiPath('v1', 'secrets', ns), { apiVersion: 'v1', kind: 'Secret', metadata: { name: 'cosi-keys', namespace: ns }, data: { AWS_ACCESS_KEY_ID: btoa('cosi-access'), AWS_SECRET_ACCESS_KEY: btoa('cosi-secret') } });
    const path = apiPath('barmancloud.cnpg.io/v1', 'objectstores', ns, 'postgres-orders');
    const original = (await tab.client.get(path)).spec.configuration;
    await tab.client.merge(path, { spec: { configuration: { ...original, destinationPath: 's3://cosi-bucket/orders/', s3Credentials: { accessKeyId: { name: 'cosi-keys', key: 'AWS_ACCESS_KEY_ID' }, secretAccessKey: { name: 'cosi-keys', key: 'AWS_SECRET_ACCESS_KEY' } } } } });
    await tab.client.create(apiPath(CNPG, 'backups', ns), { apiVersion: CNPG, kind: 'Backup', metadata: { name: 'cosi-copy', namespace: ns }, spec: { cluster: { name: 'postgres-orders' }, method: 'plugin', pluginConfiguration: { name: 'barman-cloud.cloudnative-pg.io' } } });
    const done = await until('cosi backup', async () => { const b = await tab.client.get(apiPath(CNPG, 'backups', ns, 'cosi-copy')); return ['completed', 'failed'].includes(b.status?.phase) && b; });
    expect(done.status.error).toBeUndefined();
    expect(done.status.phase).toBe('completed');
    expect(s3store.list('cosi-bucket').some((o) => o.key.endsWith('/data.tar.gz'))).toBe(true);
    await tab.client.merge(path, { spec: { configuration: original } });
  });

  it('a Plan creates a BackupJob when its cron schedule fires', async () => {
    await tab.client.create(apiPath(GROUP, 'plans', ns), { apiVersion: GROUP, kind: 'Plan', metadata: { name: 'minute-copy', namespace: ns }, spec: { applicationRef: { kind: 'Postgres', name: 'orders' }, backupClassName: 'tenant-backups', schedule: { type: 'cron', cron: '* * * * *' } } });
    const job = await until('Plan scheduled job', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns))).items?.find((j: { spec: { planRef?: { name: string } }; status?: { phase: string } }) => j.spec.planRef?.name === 'minute-copy' && j.status?.phase === 'Succeeded'), 90_000);
    expect(job.spec.applicationRef.name).toBe('orders');
    await tab.client.del(apiPath(GROUP, 'plans', ns, 'minute-copy'));
  }, 100_000);

  it('backs up and restores VMInstance and VMDisk with Velero objects', async () => {
    await tab.client.ensure(apiPath('v1', 'namespaces'), { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-velero' } });
    await tab.client.create(apiPath('velero.io/v1', 'backupstoragelocations', 'cozy-velero'), { apiVersion: 'velero.io/v1', kind: 'BackupStorageLocation', metadata: { name: 'tenant-store', namespace: 'cozy-velero' }, spec: { provider: 'aws', objectStorage: { bucket: 'tenant-backups', prefix: 'velero' }, config: { region: 'us-east-1', s3Url: backupConfig.endpointURL } } });
    await tab.client.create(apiPath('strategy.backups.cozystack.io/v1alpha1', 'veleroes'), { apiVersion: 'strategy.backups.cozystack.io/v1alpha1', kind: 'Velero', metadata: { name: 'tenant-velero' }, spec: { template: { spec: { storageLocation: 'tenant-store' } } } });
    await tab.client.create(apiPath(GROUP, 'backupclasses'), { apiVersion: GROUP, kind: 'BackupClass', metadata: { name: 'tenant-vms' }, spec: { strategies: ['VMInstance', 'VMDisk'].map((kind) => ({ application: { kind }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: 'Velero', name: 'tenant-velero' } })) } });
    await tab.client.create(apiPath(APPS, 'vmdisks', ns), { apiVersion: APPS, kind: 'VMDisk', metadata: { name: 'cirros', namespace: ns }, spec: { source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } }, storage: '1Gi', storageClass: 'replicated' } });
    await tab.client.create(apiPath(APPS, 'vminstances', ns), { apiVersion: APPS, kind: 'VMInstance', metadata: { name: 'billing', namespace: ns }, spec: { instanceType: 'u1.small', instanceProfile: 'cirros', runStrategy: 'Always', disks: [{ name: 'cirros' }] } });
    for (const [kind, name, plural] of [['VMInstance', 'billing', 'vminstances'], ['VMDisk', 'cirros', 'vmdisks']]) {
      await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: `${name}-backup`, namespace: ns }, spec: { applicationRef: { kind, name }, backupClassName: 'tenant-vms' } });
      await until('Velero backup completed', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns, `${name}-backup`))).status?.phase === 'Succeeded');
      expect((await tab.client.get(apiPath('velero.io/v1', 'backups', 'cozy-velero', `${ns}-${name}-backup`))).status.phase).toBe('Completed');
      await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: `${name}-restore`, namespace: ns }, spec: { backupRef: { name: `${name}-backup` }, targetApplicationRef: { kind, name: `${name}-restored` } } });
      await until('Velero restore completed', async () => (await tab.client.get(apiPath(GROUP, 'restorejobs', ns, `${name}-restore`))).status?.phase === 'Succeeded');
      expect((await tab.client.get(apiPath('velero.io/v1', 'restores', 'cozy-velero', `${ns}-${name}-restore`))).status.phase).toBe('Completed');
      expect((await tab.client.get(apiPath(APPS, plural, ns, `${name}-restored`))).spec).toEqual((await tab.client.get(apiPath(APPS, plural, ns, name))).spec);
    }
    const b = await tab.client.get(apiPath(GROUP, 'backups', ns, 'billing-backup'));
    const path = b.status.artifact.uri.replace('s3://tenant-backups/', '');
    s3store.putBinary('tenant-backups', path, new Blob(['corrupt archive']));
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'corrupt-restore', namespace: ns }, spec: { backupRef: { name: 'billing-backup' }, targetApplicationRef: { kind: 'VMInstance', name: 'corrupt-target' } } });
    const failed = await until('corrupt archive rejected', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'corrupt-restore')); return j.status?.phase === 'Failed' && j; });
    expect(failed.status.message).toBe('backup archive checksum mismatch');
    expect(await tab.client.getOr(apiPath(APPS, 'vminstances', ns, 'corrupt-target'))).toBeUndefined();
  }, 180_000);

  it('disabling backup removes chart archive configuration and stops new WAL objects', async () => {
    await tab.client.merge(apiPath(APPS, 'postgreses', ns, 'orders'), { spec: { backup: { enabled: false } } });
    await until('chart archive disabled', async () => {
      const c = await tab.client.get(apiPath(CNPG, 'clusters', ns, 'postgres-orders'));
      return !c.spec.plugins?.some((p: { name: string }) => p.name === 'barman-cloud.cloudnative-pg.io') && !await tab.client.getOr(apiPath('barmancloud.cnpg.io/v1', 'objectstores', ns, 'postgres-orders'));
    });
    const before = s3store.list('tenant-backups').filter((o) => o.key.includes('/wals/')).length;
    await (await databaseFor(`${ns}/postgres-orders`)).exec('INSERT INTO orders VALUES (99);');
    expect(s3store.list('tenant-backups').filter((o) => o.key.includes('/wals/')).length).toBe(before);
  }, 60_000);

});
