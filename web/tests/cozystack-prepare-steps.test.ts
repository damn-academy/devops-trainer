// Lab preparation steps (engine/cozystack-kw/prepare.ts, lab-types.ts
// PrepareStep): a manifest is created only when missing, a kubectl step
// changes an object that exists, a wait step polls, an sql step seeds a
// database once its primary is ready. Everything is idempotent.
import { describe, expect, it } from 'vitest';
import { prepareLab } from '../src/engine/cozystack-kw/prepare';
import { databaseFor } from '../src/engine/cozystack-kw/psql';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';

describe('prepareLab steps', () => {
  it('runs manifests and steps in order, and twice without harm', async () => {
    const calls: string[] = [];
    let polls = 0;
    const tab = {
      client: { getOr: async () => ({}) },
      kubectl: async (args: string[], stdin?: string) => {
        calls.push(`${args.join(' ')}${stdin ? ` <${stdin.split('\n')[1]}` : ''}`);
        if (args[0] === 'create') return calls.filter((c) => c.startsWith('create')).length > 1 ? { code: 1, stdout: '', stderr: 'AlreadyExists' } : { code: 0, stdout: 'created', stderr: '' };
        if (args.includes('jsonpath={.status.readyInstances}')) return { code: 0, stdout: '1', stderr: '' };
        if (args[0] === 'get') return { code: 0, stdout: ++polls > 2 ? 'orders-adhoc   Succeeded' : 'orders-adhoc   Running', stderr: '' };
        return { code: 0, stdout: '', stderr: '' };
      },
    } as unknown as CozystackTab;
    const lab = { id: 'x', title: { ru: '', en: '' }, intro: { ru: '', en: '' }, identity: 'academy-admin', parts: [], prepare: [
      'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: a\n',
      { kubectl: ['patch', 'tenants.apps.cozystack.io', 'root', '-n', 'tenant-root', '--type=merge', '-p', '{"spec":{"seaweedfs":true}}'] },
      { sql: { cluster: 'tenant-prep/postgres-orders', sql: "CREATE TABLE IF NOT EXISTS orders (id serial, item text); INSERT INTO orders (item) SELECT 'seed' WHERE NOT EXISTS (SELECT 1 FROM orders);" } },
      { wait: { args: ['backupjobs.backups.cozystack.io', '-n', 'tenant-academy'], match: '^orders-adhoc\\s+Succeeded', timeoutSec: 30 } },
    ] } as CozyLab;
    const home = { tab, files: {}, identity: 'platform-admin' as const };
    await prepareLab(home, lab);
    await prepareLab(home, lab);
    expect(calls.filter((c) => c.startsWith('patch'))).toHaveLength(2);
    expect(polls).toBeGreaterThanOrEqual(3);
    expect((await (await databaseFor('tenant-prep/postgres-orders')).query('SELECT count(*)::int AS n FROM orders')).rows).toEqual([{ n: 1 }]);
    expect(home.identity).toBe('academy-admin');
  }, 60_000);
});
