// psql in the lab terminal asks for the credentials a CloudNativePG server
// asks for: its default pg_hba rule is `host all all all scram-sha-256`
// (CloudNativePG 1.30 postgresql_conf), so the owner `app` needs the password
// CloudNativePG keeps in the Secret <cluster>-app, and the default user is the
// operating-system user, as in libpq (persona report 14-alexey: psql signed in
// without a password).
import { describe, expect, it } from 'vitest';
import { CozyShell, pgpass } from '../src/engine/cozystack-kw/shell';
import { splitArgs } from '../src/engine/kube-wasm/loader';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';

const erin = { id: 'academy-admin', user: 'erin@example.org', groups: ['tenant-academy-admin'] } as unknown as Identity;
function tab(): { tab: CozystackTab; paths: string[] } {
  const paths: string[] = [];
  const objects: Record<string, unknown> = {
    '/api/v1/namespaces/tenant-academy/services/postgres-orders-rw': { metadata: { name: 'postgres-orders-rw' }, spec: { type: 'ClusterIP', selector: { 'cnpg.io/cluster': 'postgres-orders', role: 'primary' } } },
    '/apis/helm.toolkit.fluxcd.io/v2/namespaces/tenant-academy/helmreleases/postgres-orders': { spec: { values: { users: { web: {} }, databases: { orders: { roles: { admin: ['web'] } } } } } },
    '/api/v1/namespaces/tenant-academy/secrets/postgres-orders-app': { data: { password: btoa('owner-secret') } },
  };
  const client = { getOr: async (p: string) => { paths.push(p); return objects[p]; } };
  const kubectl = async (args: string[]) => ({ code: 0, stderr: '', stdout: args.includes('clusters.postgresql.cnpg.io') ? '2' : '10.96.4.20' });
  return { tab: { client, kubectl } as unknown as CozystackTab, paths };
}

describe('psql credentials in the lab terminal', () => {
  it('connects as the operating-system user by default and asks for its password', async () => {
    const t = tab();
    const r = await new CozyShell(t.tab, () => erin, splitArgs).exec('psql -h postgres-orders-rw.tenant-academy orders');
    expect(r.exit).toBe(2);
    expect(r.out).toContain('fe_sendauth: no password supplied');
  });
  it('asks the owner app for the password of the Secret postgres-orders-app and resolves a bare Service name in the tenant', async () => {
    const t = tab();
    const sh = new CozyShell(t.tab, () => erin, splitArgs);
    expect((await sh.exec('psql -h postgres-orders-rw -U app app')).out).toContain('fe_sendauth: no password supplied');
    expect(t.paths).toContain('/api/v1/namespaces/tenant-academy/services/postgres-orders-rw');
    expect((await sh.exec('PGPASSWORD=guess psql -h postgres-orders-rw -U app app')).out).toContain('FATAL:  password authentication failed for user "app"');
    const ok = await sh.exec('PGPASSWORD=owner-secret psql -h postgres-orders-rw.tenant-academy -U app app -c "SELECT 1 AS one;"');
    expect(ok.exit, ok.out).toBe(0);
    expect(ok.out).toContain('(1 row)');
  }, 60_000);
  it('takes PGUSER and a password from ~/.pgpass, as libpq does', async () => {
    const t = tab();
    const files = { '.pgpass': 'other:5432:*:app:nope\n*:5432:*:app:owner-secret\n' };
    const sh = new CozyShell(t.tab, () => erin, splitArgs, { files: () => files, env: () => ({ PGUSER: 'app' }) });
    const ok = await sh.exec('psql -h postgres-orders-rw.tenant-academy app -c "SELECT 2 AS two;"');
    expect(ok.exit, ok.out).toBe(0);
    expect(pgpass('h\\:x:5432:db:u:p\\:w', 'h:x', 5432, 'db', 'u')).toBe('p:w');
    expect(pgpass('*:5433:*:*:x', 'h', 5432, 'db', 'u')).toBeUndefined();
  }, 60_000);
  it('keeps the passwordless owner for the labs of Cozystack Fundamentals, which say so', async () => {
    const t = tab();
    const ok = await new CozyShell(t.tab, () => erin, splitArgs, { trustDatabaseOwner: true }).exec('psql -h postgres-orders-rw.tenant-academy app -c "SELECT 3 AS three;"');
    expect(ok.exit, ok.out).toBe(0);
  }, 60_000);
});
