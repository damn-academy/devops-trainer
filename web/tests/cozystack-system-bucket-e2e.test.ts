// The platform backup bucket of Cozystack 1.8.0 in the tab: the platform
// administrator turns on SeaweedFS in the root tenant and orders the Bucket
// cozy-backups with the user `system` (backupstrategy-controller
// templates/bucket.yaml); the backup controller then creates the default CNPG
// strategy and projects the bucket's keys, so a BackupJob of class
// cozy-default for a Postgres with `backup.useSystemBucket` succeeds and a
// RestoreJob brings the rows back. Without the bucket the job keeps the
// golden-11 condition (tests/cozystack-backups-e2e.test.ts).
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-system-bucket-e2e.test.ts

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { bootCozystack, type CozystackTab } from '../src/engine/cozystack-kw/platform';
import { apiPath } from '../src/engine/cozystack-kw/client';
import { databaseFor } from '../src/engine/cozystack-kw/psql';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-system-bucket-e2e');
const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && existsSync(`${DIR}/cozystack-bundle.json`);
const APPS = 'apps.cozystack.io/v1alpha1';
const GROUP = 'backups.cozystack.io/v1alpha1';
const ns = 'tenant-root';
const until = async <T>(name: string, run: () => Promise<T | false | undefined>, timeout = 180_000): Promise<T> => {
  const end = Date.now() + timeout;
  for (;;) { const value = await run(); if (value) return value; if (Date.now() > end) throw new Error(`timeout: ${name}`); await new Promise((r) => setTimeout(r, 300)); }
};

describe.skipIf(!enabled)('the platform backup bucket cozy-backups', () => {
  let tab: CozystackTab;
  const logs: string[] = [];
  afterAll(() => { tab?.stop(); console.log(logs.slice(-40).join('\n')); });

  it('boots', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kube, cozy] = await Promise.all(['kube', 'cozy'].map((name) => WebAssembly.compile(readFileSync(`${DIR}/${name}.wasm`))));
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmModule: kube, wasmExecUrl: '' }, cozy, bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')), stepMs: 200, onLog: (s) => logs.push(s) });
    await until('root tenant ready', async () => (await tab.client.get(apiPath(APPS, 'tenants', ns, 'root'))).status?.conditions?.some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True'));
  }, 300_000);

  it('lets the tenant admin level order backups and the view level only read them (golden 09)', async () => {
    type Rule = { apiGroups?: string[]; resources?: string[]; verbs?: string[] };
    const can = async (role: string, verb: string) => ((await tab.client.getOr(`/apis/rbac.authorization.k8s.io/v1/clusterroles/${encodeURIComponent(role)}`))?.rules as Rule[] | undefined ?? [])
      .some((r) => r.apiGroups?.includes('backups.cozystack.io') && r.resources?.includes('backupjobs') && r.verbs?.includes(verb));
    await until('cozy:tenant:admin aggregates cozy:backups:admin', async () => (await can('cozy:tenant:admin', 'create')) && (await can('cozy:tenant:admin', 'get')));
    expect(await can('cozy:tenant:view', 'get')).toBe(true);
    expect(await can('cozy:tenant:view', 'create')).toBe(false);
  });

  it('backs up to the system bucket and restores from it', async () => {
    const r = await tab.kubectl(['patch', 'tenants.apps.cozystack.io', 'root', '-n', ns, '--type', 'merge', '-p', '{"spec":{"seaweedfs":true}}']);
    expect(r.code, r.stderr).toBe(0);
    await tab.client.create(apiPath(APPS, 'buckets', ns), { apiVersion: APPS, kind: 'Bucket', metadata: { name: 'cozy-backups', namespace: ns }, spec: { users: { system: { readonly: false } } } });
    await until('system credentials', async () => tab.client.getOr(apiPath('v1', 'secrets', ns, 'bucket-cozy-backups-system-credentials')));
    const strategy = await until('cozy-default-cnpg', async () => tab.client.getOr(apiPath('strategy.backups.cozystack.io/v1alpha1', 'cnpgs', undefined, 'cozy-default-cnpg')));
    const claim = await tab.client.get(apiPath('objectstorage.k8s.io/v1alpha1', 'bucketclaims', ns, 'bucket-cozy-backups'));
    expect(strategy.spec.template.barmanObjectStore.destinationPath).toBe(`s3://${claim.status.bucketName}/{{ .Application.metadata.namespace }}/{{ .Application.metadata.name }}/`);
    expect(strategy.spec.template.barmanObjectStore.endpointURL).toMatch(/^https:\/\//);

    await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: 'orders', namespace: ns }, spec: { replicas: 1, size: '1Gi', backup: { enabled: true, useSystemBucket: true } } });
    await until('healthy cluster', async () => (await tab.client.getOr(apiPath('postgresql.cnpg.io/v1', 'clusters', ns, 'postgres-orders')))?.status?.phase === 'Cluster in healthy state');
    const pg = await databaseFor(`${ns}/postgres-orders`);
    await pg.exec("CREATE TABLE orders(id int, item text); INSERT INTO orders VALUES (1, 'kept'), (2, 'kept');");
    await tab.client.create(apiPath(GROUP, 'backupjobs', ns), { apiVersion: GROUP, kind: 'BackupJob', metadata: { name: 'orders-adhoc', namespace: ns }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: 'orders' }, backupClassName: 'cozy-default' } });
    await until('BackupJob Succeeded', async () => (await tab.client.get(apiPath(GROUP, 'backupjobs', ns, 'orders-adhoc'))).status?.phase === 'Succeeded');
    expect((await tab.client.get(apiPath('v1', 'secrets', ns, 'cozy-backups-creds'))).data.AWS_ACCESS_KEY_ID).toBeTruthy();
    const backup = await tab.client.get(apiPath(GROUP, 'backups', ns, 'orders-adhoc'));
    expect(backup.status.phase).toBe('Ready');
    const uid = (await tab.client.get(apiPath(APPS, 'postgreses', ns, 'orders'))).metadata.uid;
    expect(s3store.list(claim.status.bucketName).some((o) => o.key.startsWith(`${ns}/orders/${ns}-orders-${uid}/base/`))).toBe(true);

    // A restore to a time before the deletion brings the rows back; one without a time
    // replays the archive to its end, deletion included (CloudNativePG recovery).
    await new Promise((r) => setTimeout(r, 1500));
    const before = new Date().toISOString();
    await new Promise((r) => setTimeout(r, 1500));
    await pg.exec('DELETE FROM orders;');
    const restore = async (name: string, target: string, options?: { recoveryTime: string }) => {
      // golden 03: the copy-restore target is ordered first, an empty app with the source's values.
      const source = await tab.client.get(apiPath(APPS, 'postgreses', ns, 'orders'));
      await tab.client.create(apiPath(APPS, 'postgreses', ns), { apiVersion: APPS, kind: 'Postgres', metadata: { name: target, namespace: ns }, spec: { ...source.spec, bootstrap: { enabled: false } } });
      await tab.client.create(apiPath(GROUP, 'restorejobs', ns), { apiVersion: GROUP, kind: 'RestoreJob', metadata: { name, namespace: ns }, spec: { backupRef: { name: 'orders-adhoc' }, targetApplicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: target }, ...(options ? { options } : {}) } });
      await until(`RestoreJob ${name} Succeeded`, async () => (await tab.client.get(apiPath(GROUP, 'restorejobs', ns, name))).status?.phase === 'Succeeded');
      return (await (await databaseFor(`${ns}/postgres-${target}`)).query('SELECT count(*)::int AS n FROM orders')).rows;
    };
    expect(await restore('orders-back', 'orders-restored', { recoveryTime: before })).toEqual([{ n: 2 }]);
    expect(await restore('orders-latest', 'orders-latest')).toEqual([{ n: 0 }]);
  }, 400_000);
});
