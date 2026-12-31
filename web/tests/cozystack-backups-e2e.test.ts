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
    // golden 03: the copy-restore target is ordered first, an empty app with the source's values.
    const source = await tab.client.get(apiPath(APPS, 'postgreses', ns, 'orders'));
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'class-restored', namespace: ns }, spec: { ...source.spec, bootstrap: { enabled: false } } });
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
    // factory/backupjob.go: <plan>-<scheduled time in Unix minutes>.
    expect(Number(job.metadata.name.replace('minute-copy-', ''))).toBeCloseTo(Date.now() / 60_000, -1);
    await tab.client.del(apiPath(GROUP, 'plans', ns, 'minute-copy'));
  }, 100_000);

  // Cozystack v1.8.0 velerostrategy_controller.go: a VM backup goes through a
  // Velero Backup; a restore either goes back in place (suspend, halt, keep
  // the disk as -orig-<hash>) or into a child tenant through
  // options.targetNamespace; a new name in the same namespace is refused.
  it('backs up a VMInstance with Velero and restores it into a child tenant and in place', async () => {
    const VELERO = 'velero.io/v1';
    const STRATEGY = 'strategy.backups.cozystack.io/v1alpha1';
    const kv = (plural: string, namespace: string, name: string) => apiPath('kubevirt.io/v1', plural, namespace, name);
    const running = (namespace: string) => until(`VM billing running in ${namespace}`, async () => (await tab.client.getOr(kv('virtualmachineinstances', namespace, 'vm-instance-billing')))?.status?.phase === 'Running', 240_000);
    // velero-bsl.yaml and strategy-velero-{vminstance,vmdisk}-default.yaml, on the test's bucket.
    await tab.client.ensure(apiPath('v1', 'namespaces'), { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-velero' } });
    await tab.client.create(apiPath(VELERO, 'backupstoragelocations', 'cozy-velero'), { apiVersion: VELERO, kind: 'BackupStorageLocation', metadata: { name: 'tenant-store', namespace: 'cozy-velero' }, spec: { provider: 'aws', default: false, objectStorage: { bucket: 'tenant-backups', prefix: 'velero' }, config: { region: 'us-east-1', s3ForcePathStyle: 'true', s3Url: backupConfig.endpointURL } } });
    const selectors = (prefix: string) => [
      { matchLabels: { 'app.kubernetes.io/instance': `${prefix}-{{ .Application.metadata.name }}` } },
      { matchLabels: { 'apps.cozystack.io/application.kind': '{{ .Application.kind }}', 'apps.cozystack.io/application.name': '{{ .Application.metadata.name }}' } },
    ];
    const common = { includeClusterResources: false, storageLocation: 'tenant-store', snapshotVolumes: true, snapshotMoveData: true, ttl: '720h0m0s', itemOperationTimeout: '24h0m0s' };
    const vmResources = ['helmreleases.helm.toolkit.fluxcd.io', 'virtualmachines.kubevirt.io', 'virtualmachineinstances.kubevirt.io', 'pods', 'persistentvolumeclaims', 'configmaps', 'secrets', 'controllerrevisions.apps'];
    const diskResources = ['helmreleases.helm.toolkit.fluxcd.io', 'persistentvolumeclaims', 'configmaps'];
    await tab.client.create(apiPath(STRATEGY, 'veleroes'), { apiVersion: STRATEGY, kind: 'Velero', metadata: { name: 'tenant-velero-vminstance' }, spec: { template: {
      restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-instance'), includedResources: vmResources, includeClusterResources: false, excludedResources: ['datavolumes.cdi.kubevirt.io'] },
      spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-instance'), includedResources: [...vmResources.slice(0, 4), 'datavolumes.cdi.kubevirt.io', ...vmResources.slice(4)], ...common },
    } } });
    await tab.client.create(apiPath(STRATEGY, 'veleroes'), { apiVersion: STRATEGY, kind: 'Velero', metadata: { name: 'tenant-velero-vmdisk' }, spec: { template: {
      restoreSpec: { existingResourcePolicy: 'update', includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-disk'), includedResources: diskResources, includeClusterResources: false },
      spec: { includedNamespaces: ['{{ .Application.metadata.namespace }}'], orLabelSelectors: selectors('vm-disk'), includedResources: diskResources, ...common },
    } } });
    await tab.client.create(apiPath(GROUP, 'backupclasses'), { apiVersion: GROUP, kind: 'BackupClass', metadata: { name: 'tenant-vms' }, spec: { strategies: [['VMInstance', 'tenant-velero-vminstance'], ['VMDisk', 'tenant-velero-vmdisk']].map(([kind, name]) => ({ application: { apiGroup: 'apps.cozystack.io', kind }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: 'Velero', name } })) } });
    // A child tenant: its namespace carries tenant.cozystack.io/tenant-root (packages/apps/tenant/templates/_helpers.tpl).
    await tab.client.create(apiPath(APPS, 'tenants', ns), { apiVersion: APPS, kind: 'Tenant', metadata: { name: 'check', namespace: ns }, spec: {} });
    const child = await until('child tenant namespace', async () => { const n = await tab.client.getOr(apiPath('v1', 'namespaces', undefined, 'tenant-check')); return n?.metadata?.labels?.['tenant.cozystack.io/tenant-root'] !== undefined && n; }, 180_000);
    expect(child.metadata.name).toBe('tenant-check');
    await tab.client.create(apiPath(APPS, 'vmdisks', ns), { apiVersion: APPS, kind: 'VMDisk', metadata: { name: 'cirros', namespace: ns }, spec: { source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } }, storage: '1Gi', storageClass: 'replicated' } });
    await tab.client.create(apiPath(APPS, 'vminstances', ns), { apiVersion: APPS, kind: 'VMInstance', metadata: { name: 'billing', namespace: ns }, spec: { instanceType: 'u1.small', instanceProfile: 'cirros', runStrategy: 'Always', disks: [{ name: 'cirros' }] } });
    await running(ns);

    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'billing-backup', namespace: ns }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMInstance', name: 'billing' }, backupClassName: 'tenant-vms' } });
    await until('VM BackupJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'billing-backup'))).status?.phase === 'Succeeded');
    const backup = await tab.client.get(apiPath(GROUP, 'backups', ns, 'billing-backup'));
    const veleroName = backup.spec.driverMetadata['velero.io/backup-name'];
    expect(veleroName).toMatch(/^tenant-root\.billing-backup-[a-z0-9]{5}$/);
    expect(backup.status.artifact.uri).toBe(`velero://cozy-velero/${veleroName}`);
    expect(backup.status.underlyingResources.dataVolumes).toEqual([{ dataVolumeName: 'vm-disk-cirros', applicationName: 'cirros' }]);
    expect((await tab.client.get(apiPath(VELERO, 'backups', 'cozy-velero', veleroName))).status.phase).toBe('Completed');
    expect(s3store.list('tenant-backups').some((o) => o.key === `velero/backups/${veleroName}/${veleroName}.tar.gz`)).toBe(true);
    const created = await tab.kubectl(['get', 'events', '-n', ns, '--field-selector', 'involvedObject.name=billing-backup', '-o', 'jsonpath={.items[*].message}']);
    expect(created.stdout).toBe('Created Velero Backup cozy-velero/tenant-root.billing-backup-');

    // A new name in the same namespace is refused before anything changes.
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'billing-renamed', namespace: ns }, spec: { backupRef: { name: 'billing-backup' }, targetApplicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMInstance', name: 'billing-restored' } } });
    const refused = await until('rename refused', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'billing-renamed')); return j.status?.phase === 'Failed' && j; });
    expect(refused.status.message).toBe('restoring to the same namespace with a different application name is not supported due to Velero DataUpload limitations: data is always uploaded to PVCs with the original name. Use options.targetNamespace to restore into a different namespace');
    expect(await tab.client.getOr(apiPath(APPS, 'vminstances', ns, 'billing-restored'))).toBeUndefined();

    // A copy into the child tenant leaves the source running.
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'billing-check', namespace: ns }, spec: { backupRef: { name: 'billing-backup' }, options: { targetNamespace: 'tenant-check' } } });
    await until('copy RestoreJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'billing-check'))).status?.phase === 'Succeeded');
    expect((await tab.client.get(apiPath(APPS, 'vminstances', 'tenant-check', 'billing'))).spec).toEqual((await tab.client.get(apiPath(APPS, 'vminstances', ns, 'billing'))).spec);
    await running('tenant-check');
    expect((await tab.client.get(kv('virtualmachines', ns, 'vm-instance-billing'))).spec.runStrategy).toBe('Always');
    expect((await tab.client.get(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, 'vm-instance-billing'))).spec.suspend).toBeUndefined();

    // In place: the controller suspends, halts and keeps the disk aside; Velero restores it and Flux resumes the machine.
    const before = (await tab.client.get(apiPath('v1', 'persistentvolumeclaims', ns, 'vm-disk-cirros'))).metadata.uid;
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'billing-restore', namespace: ns }, spec: { backupRef: { name: 'billing-backup' } } });
    const done = await until('in-place RestoreJob Succeeded', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'billing-restore')); return ['Succeeded', 'Failed'].includes(j.status?.phase) && j; }, 240_000);
    expect(done.status.message).toBeUndefined();
    expect(done.status.phase).toBe('Succeeded');
    const prepared = await tab.kubectl(['get', 'events', '-n', ns, '--field-selector', 'involvedObject.name=billing-restore', '-o', 'jsonpath={range .items[*]}{.message}{"\\n"}{end}']);
    for (const line of ['Suspended HelmRelease vm-instance-billing', 'Suspended HelmRelease vm-disk-cirros', 'VM vm-instance-billing is halted', 'Deleted DataVolume vm-disk-cirros', 'Pre-restore preparation complete']) expect(prepared.stdout).toContain(line);
    expect(prepared.stdout).toMatch(/Keep old PVC vm-disk-cirros as vm-disk-cirros-orig-[0-9a-f]{4} \(PV: pvc-/);
    // The PV binder binds the kept claim to the original volume on its next pass.
    const orig = await until('kept claim bound', async () => ((await tab.client.get(apiPath('v1', 'persistentvolumeclaims', ns))).items as { metadata: { name: string }; spec: { volumeName?: string }; status?: { phase?: string } }[])
      .find((c) => /^vm-disk-cirros-orig-[0-9a-f]{4}$/.test(c.metadata.name) && c.status?.phase === 'Bound'));
    expect((await tab.client.get(apiPath('v1', 'persistentvolumes', undefined, orig.spec.volumeName!))).spec.persistentVolumeReclaimPolicy).toBe('Retain');
    const restoredDisk = await until('restored claim bound', async () => { const c = await tab.client.getOr(apiPath('v1', 'persistentvolumeclaims', ns, 'vm-disk-cirros')); return c?.status?.phase === 'Bound' && c; });
    expect(restoredDisk.metadata.uid).not.toBe(before);
    expect(restoredDisk.metadata.labels['velero.io/restore-name']).toMatch(/^tenant-root\.billing-restore-/);
    await running(ns);
    for (const name of ['vm-instance-billing', 'vm-disk-cirros']) expect((await tab.client.get(apiPath('helm.toolkit.fluxcd.io/v2', 'helmreleases', ns, name))).spec.suspend).toBeUndefined();
    const facts = await collectExtensionFacts(tab, newRecorder());
    expect(facts.restores).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: `${ns}/billing`, target: 'tenant-check/billing', dataMatched: true }),
      expect.objectContaining({ source: `${ns}/billing`, target: `${ns}/billing`, dataMatched: true }),
    ]));
  }, 900_000);

  it('refuses a VMDisk restore while the machine uses it, and fails on a damaged archive naming what it left', async () => {
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'cirros-backup', namespace: ns }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMDisk', name: 'cirros' }, backupClassName: 'tenant-vms' } });
    await until('VMDisk BackupJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'cirros-backup'))).status?.phase === 'Succeeded');
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'cirros-restore', namespace: ns }, spec: { backupRef: { name: 'cirros-backup' } } });
    const inUse = await until('disk in use', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'cirros-restore')); return j.status?.phase === 'Failed' && j; });
    expect(inUse.status.message).toMatch(/^pre-restore preparation failed: the disk is in use by pod\/virt-launcher-vm-instance-billing-[a-z0-9]+ \(PVC vm-disk-cirros\); stop the VM that uses it, or restore that VMInstance instead, then create a new RestoreJob; nothing was changed$/);

    const b = await tab.client.get(apiPath(GROUP, 'backups', ns, 'billing-backup'));
    const name = b.spec.driverMetadata['velero.io/backup-name'];
    s3store.putBinary('tenant-backups', `velero/backups/${name}/${name}.tar.gz`, new Blob(['corrupt archive']));
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'corrupt-restore', namespace: ns }, spec: { backupRef: { name: 'billing-backup' } } });
    const failed = await until('corrupt archive rejected', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'corrupt-restore')); return j.status?.phase === 'Failed' && j; }, 240_000);
    expect(failed.status.message).toMatch(/^Velero Restore failed with phase: PartiallyFailed; preparation suspended HelmRelease vm-instance-billing, vm-disk-cirros and kept the original data in PVC vm-disk-cirros-orig-[0-9a-f]{4}; /);
  }, 600_000);

  // Course C2, work item 4: goldens/1.8.0/stand-c2-2026-12-24/03-backups-offboarding.txt and 12-offboard-customer.txt.
  it('C2: refuses a restore into a missing app and a class without a strategy, keeps restores in the tenant, and drops backups with it', async () => {
    const VELERO = 'velero.io/v1';
    // golden 03: «Ticket: "we deleted the shop database by mistake"» — the app is gone, its Backup stays.
    await tab.client.del(apiPath(APPS, 'postgreses', ns, 'class-restored'));
    await until('class-restored gone', async () => !(await tab.client.getOr(apiPath(APPS, 'postgreses', ns, 'class-restored'))));
    expect((await tab.client.get(apiPath(GROUP, 'backups', ns, 'class-copy'))).status.phase).toBe('Ready');
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'class-back', namespace: ns }, spec: { backupRef: { name: 'class-copy' }, targetApplicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: 'class-restored' } } });
    const refused = await until('restore refused', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'class-back')); return j.status?.phase === 'Failed' && j; });
    // golden 03: «message: 'target Postgres application not found: tenant-c2rec-acme/shop (deploy it before requesting a copy restore)'», «reason: RestoreFailed», «status: "False"», «type: Ready», startedAt and completedAt set
    expect(refused.status.message).toBe(`target Postgres application not found: ${ns}/class-restored (deploy it before requesting a copy restore)`);
    expect(refused.status.conditions).toEqual([expect.objectContaining({ type: 'Ready', status: 'False', reason: 'RestoreFailed', message: refused.status.message })]);
    expect(refused.status.startedAt).toBeTruthy();
    expect(refused.status.completedAt).toBeTruthy();
    // golden 03: «kubectl get postgres -n tenant-c2rec-acme» → «No resources found» — the job did not order the app.
    expect(await tab.client.getOr(apiPath(APPS, 'postgreses', ns, 'class-restored'))).toBeUndefined();
    // golden 03: «Order an empty shop with the same values, wait for Ready, then restore into it» → the rows are back.
    const source = await tab.client.get(apiPath(APPS, 'postgreses', ns, 'orders'));
    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'class-restored', namespace: ns }, spec: { ...source.spec, backup: { enabled: false }, bootstrap: { enabled: false } } });
    await until('empty target healthy', async () => (await tab.client.getOr(apiPath(CNPG, 'clusters', ns, 'postgres-class-restored')))?.status?.phase === 'Cluster in healthy state');
    await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'class-back-2', namespace: ns }, spec: { backupRef: { name: 'class-copy' }, targetApplicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: 'class-restored' } } });
    await until('restore into the empty app Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'restorejobs', ns, 'class-back-2'))).status?.phase === 'Succeeded', 240_000);
    expect((await (await databaseFor(`${ns}/postgres-class-restored`)).query('SELECT * FROM orders')).rows).toEqual([{ id: 2 }]);

    // backupclass_resolver.go ErrNoMatchingStrategy: tenant-backups binds Postgres only.
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'cirros-wrong-class', namespace: ns }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMDisk', name: 'cirros' }, backupClassName: 'tenant-backups' } });
    const noStrategy = await until('no strategy', async () => { const j = await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'cirros-wrong-class')); return j.status?.phase === 'Failed' && j; });
    expect(noStrategy.status.message).toBe('BackupClass "tenant-backups" does not bind a strategy for Kind "VMDisk"; see https://cozystack.io/docs/v1/operations/services/backup-classes/');
    expect(noStrategy.status.conditions).toEqual([expect.objectContaining({ type: 'Ready', status: 'False', reason: 'BackupFailed' })]);

    // golden 03: a VM backup of a customer restores into its child, not into a sibling.
    const child = 'tenant-check';
    await tab.client.create(apiPath(GROUP, 'backupjobs', child), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'legacy-1', namespace: child }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'VMInstance', name: 'billing' }, backupClassName: 'tenant-vms' } });
    await until('child VM backup Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', child, 'legacy-1'))).status?.phase === 'Succeeded', 240_000);
    // backup_controller.go adds the finalizer on its own reconcile, after the BackupJob controller made the Backup.
    const backup = await until('child VM backup has its cleanup finalizer', async () => { const b = await tab.client.get(apiPath(GROUP, 'backups', child, 'legacy-1')); return (b.metadata.finalizers ?? []).includes('backups.cozystack.io/cleanup') && b; });
    const veleroName = backup.spec.driverMetadata['velero.io/backup-name'];
    expect(veleroName).toMatch(/^tenant-check\.legacy-1-[a-z0-9]{5}$/);
    await tab.client.create(apiPath(APPS, 'tenants', ns), { apiVersion: APPS, kind: 'Tenant', metadata: { name: 'side', namespace: ns }, spec: {} });
    await until('sibling namespace', async () => !!(await tab.client.getOr(apiPath('v1', 'namespaces', undefined, 'tenant-side'))), 180_000);
    await tab.client.create(apiPath(GROUP, 'restorejobs', child), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name: 'legacy-to-sib', namespace: child }, spec: { backupRef: { name: 'legacy-1' }, options: { targetNamespace: 'tenant-side' } } });
    const sib = await until('sibling refused', async () => { const j = await tab.client.get(apiPath(GROUP, 'restorejobs', child, 'legacy-to-sib')); return j.status?.phase === 'Failed' && j; });
    // golden 03: «Failed  target namespace "tenant-c2rec-orders" is not within tenant "tenant-c2rec-acme"; a cross-tenant restore is not allowed»
    expect(sib.status.message).toBe('target namespace "tenant-side" is not within tenant "tenant-check"; a cross-tenant restore is not allowed');

    // golden 12: «kubectl delete tenant -n tenant-c2rec acme» … «no velero backups of acme left»
    expect((await tab.client.get(apiPath(VELERO, 'backups', 'cozy-velero', veleroName))).status.phase).toBe('Completed');
    expect(s3store.list('tenant-backups').some((o) => o.key === `velero/backups/${veleroName}/${veleroName}.tar.gz`)).toBe(true);
    await tab.client.del(apiPath(APPS, 'tenants', ns, 'check'));
    await until('child namespace gone', async () => !(await tab.client.getOr(apiPath('v1', 'namespaces', undefined, child))), 300_000);
    expect(await tab.client.getOr(apiPath(VELERO, 'backups', 'cozy-velero', veleroName))).toBeUndefined();
    expect(s3store.list('tenant-backups').some((o) => o.key.includes(`/backups/${veleroName}/`))).toBe(false);
    // The tenant-root VM backup is not touched.
    expect((await tab.client.get(apiPath(GROUP, 'backups', ns, 'billing-backup'))).status.phase).toBe('Ready');
  }, 900_000);

  // internal/backupcontroller/redisstrategy_controller.go of v1.8.0 (reconcileRedis, createRedisBackupArtifact):
  // the job runs as batch/v1 Job <job>-backup, the Backup carries the object key <ns>/<app>/<job>.rdb
  // under redis.strategy.backups.cozystack.io/object, and the BackupJob ends Succeeded with
  // Ready=True BackupCompleted "redis backup Job completed". No golden: C2-DESIGN lists the live
  // run of a Redis backup as a missing recording.
  it('C2: backs up a Redis with a Redis strategy through a one-shot Job', async () => {
    const STRATEGY = 'strategy.backups.cozystack.io/v1alpha1';
    await until('Redis strategy CRD', async () => !!(await tab.client.getOr(apiPath('apiextensions.k8s.io/v1', 'customresourcedefinitions', undefined, 'redis.strategy.backups.cozystack.io'))));
    await until('Redis strategies served', async () => !!(await tab.client.getOr(apiPath(STRATEGY, 'redis'))));
    expect((await tab.client.get(apiPath(GROUP, 'backupclasses', undefined, 'cozy-default'))).spec.strategies).toContainEqual({ application: { apiGroup: 'apps.cozystack.io', kind: 'Redis' }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: 'Redis', name: 'cozy-default-redis' } });
    await tab.client.create(apiPath(STRATEGY, 'redis'), { apiVersion: STRATEGY, kind: 'Redis', metadata: { name: 'tenant-redis' }, spec: { template: { spec: { restartPolicy: 'Never', containers: [{ name: 'redis-backup', image: 'ghcr.io/cozystack/cozystack/redis-backup:v1.8.0', command: ['/bin/sh', '-c'], args: ['redis-cli -h rfrm-{{ .Release.Name }} --rdb /tmp/dump.rdb # {{ .Backup.ObjectKey }}'] }] } } } });
    await tab.client.create(apiPath(GROUP, 'backupclasses'), { apiVersion: GROUP, kind: 'BackupClass', metadata: { name: 'tenant-redis' }, spec: { strategies: [{ application: { apiGroup: 'apps.cozystack.io', kind: 'Redis' }, strategyRef: { apiGroup: 'strategy.backups.cozystack.io', kind: 'Redis', name: 'tenant-redis' } }] } });
    await tab.client.create(apiPath(APPS, 'redises', ns), { apiVersion: APPS, kind: 'Redis', metadata: { name: 'cache', namespace: ns }, spec: { replicas: 2, size: '1Gi' } });
    await until('Redis cache ready', async () => (await tab.client.getOr(apiPath(APPS, 'redises', ns, 'cache')))?.status?.conditions?.some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True'), 300_000);
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'cache-1', namespace: ns }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Redis', name: 'cache' }, backupClassName: 'tenant-redis' } });
    const batch = await until('the backup Job', async () => tab.client.getOr(apiPath('batch/v1', 'jobs', ns, 'cache-1-backup')));
    expect(batch.metadata.labels).toMatchObject({ 'backups.cozystack.io/owned-by.BackupJobName': 'cache-1', 'redis.strategy.backups.cozystack.io/mode': 'backup' });
    expect(batch.spec.template.spec.containers[0].args[0]).toBe(`redis-cli -h rfrm-cache --rdb /tmp/dump.rdb # ${ns}/cache/cache-1.rdb`);
    const job = await until('Redis BackupJob Succeeded', async () => { const j = await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'cache-1')); return j.status?.phase === 'Succeeded' && j; }, 120_000);
    expect(job.status.conditions).toContainEqual(expect.objectContaining({ type: 'Ready', status: 'True', reason: 'BackupCompleted', message: 'redis backup Job completed' }));
    expect(job.status.backupRef).toEqual({ name: 'cache-1' });
    const backup = await tab.client.get(apiPath(GROUP, 'backups', ns, 'cache-1'));
    expect(backup.spec.driverMetadata).toEqual({ 'redis.strategy.backups.cozystack.io/object': `${ns}/cache/cache-1.rdb` });
    expect(backup.status.phase).toBe('Ready');
    expect(backup.status.artifact.uri).toMatch(new RegExp(`^s3://[^/]+/${ns}/cache/cache-1\\.rdb$`));
  }, 600_000);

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
