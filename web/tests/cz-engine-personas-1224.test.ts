// @vitest-environment jsdom
// Persona round of 24.12.2026 on the Cozystack courses (cozystack/reviews/round-2026-12-24-personas):
// fixes in the lab terminal and its engines, one check per finding.

import { describe, expect, it } from 'vitest';

async function shellWith(files: Record<string, string>) {
  const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
  const { splitArgs } = await import('../src/engine/kube-wasm/loader');
  const kubectl = async () => ({ code: 0, stdout: '', stderr: '' });
  const admin = () => ({ id: 'academy-admin', user: 'erin@example.org', groups: ['tenant-academy-admin'] });
  return new CozyShell({ kubectl } as never, admin as never, splitArgs, { files: () => files });
}

describe('Jonas 1: cp of a file into an existing directory', () => {
  it('copies the file into the directory under its own name', async () => {
    const files: Record<string, string> = { 'web.yaml': 'kind: Deployment\n', 'team/front/.keep': '' };
    const shell = await shellWith(files);
    expect((await shell.exec('cp web.yaml team/front/')).exit).toBe(0);
    expect(files['team/front/web.yaml']).toBe('kind: Deployment\n');
    expect(files['team/front/']).toBeUndefined();
    expect((await shell.exec('cp web.yaml team/front')).exit).toBe(0);
    expect(files['team/front']).toBeUndefined();
    const ls = await shell.exec('ls team/front');
    expect(ls.out).toContain('web.yaml');
  });
  it('refuses a target with a slash that is not a directory, and copies to a new name otherwise', async () => {
    const files: Record<string, string> = { 'web.yaml': 'x\n' };
    const shell = await shellWith(files);
    const r = await shell.exec('cp web.yaml nothere/');
    expect(r.exit).toBe(1);
    expect(r.out).toMatch(/Not a directory/);
    expect((await shell.exec('cp web.yaml copy.yaml')).exit).toBe(0);
    expect(files['copy.yaml']).toBe('x\n');
  });
});

describe('Marko: jq after a pipe in the lab terminal', () => {
  it('reads a path, raw with -r, and iterates arrays', async () => {
    const { jqFilter } = await import('../src/engine/cozystack-kw/jq');
    const doc = JSON.stringify({ status: { password: 'S3cret', origin: 'Minted' }, items: [{ metadata: { name: 'a' } }, { metadata: { name: 'b' } }] });
    expect(jqFilter(['jq', '-r', '.status.password'], doc)).toBe('S3cret\n');
    expect(jqFilter(['jq', '.status.password'], doc)).toBe('"S3cret"\n');
    expect(jqFilter(['jq', '-r', '.items[].metadata.name'], doc)).toBe('a\nb\n');
    expect(jqFilter(['jq', '-r', '.items[1] | .metadata.name'], doc)).toBe('b\n');
    expect(jqFilter(['jq', '-r', '.missing'], doc)).toBe('null\n');
    expect(jqFilter(['grep', 'x'], doc)).toBeNull();
    // jq now runs whole filters (persona round 29.12.2026, p35 №9); an unknown function is refused as jq refuses it.
    expect(jqFilter(['jq', '-c', '.items | map(.metadata.name)'], doc)).toBe('["a","b"]\n');
    expect(() => jqFilter(['jq', 'nosuch'], doc)).toThrow(/nosuch\/0 is not defined/);
  });
  it('runs kubectl … | jq -r, and refuses an unknown command after a pipe before the first one runs', async () => {
    const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
    const { splitArgs } = await import('../src/engine/kube-wasm/loader');
    const calls: string[][] = [];
    const kubectl = async (args: string[]) => { calls.push(args); return { code: 0, stdout: '{"status":{"password":"Fresh1"}}\n', stderr: '' }; };
    const admin = () => ({ id: 'platform-admin', user: 'admin', groups: ['system:masters'] });
    const shell = new CozyShell({ kubectl } as never, admin as never, splitArgs, { files: () => ({ 'r.json': '{}' }) });
    const ok = await shell.exec('kubectl create --raw /apis/x/mint -f r.json | jq -r .status.password');
    expect(ok.exit).toBe(0);
    expect(ok.out).toBe('Fresh1\n');
    const before = calls.length;
    const refused = await shell.exec('kubectl create --raw /apis/x/mint -f r.json | python3 -c "print(1)"');
    expect(refused.exit).toBe(127);
    expect(refused.out).toMatch(/nothing was run|ничего не выполнено/);
    expect(calls.length).toBe(before);
  });
});

describe('Jonas 2: the lab MariaDB answers as MariaDB', () => {
  it('accepts a MySQL schema with DATETIME, TINYINT(1), KEY and table options, and prints NOW() without fractions', async () => {
    const { executeSql } = await import('../src/engine/cozystack-kw/clients/sql');
    const key = 'mariadb/tenant-academy/mariadb-test/invoices';
    const created = await executeSql(key, `CREATE TABLE invoices (
  id INT(11) UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(32) NOT NULL,
  paid TINYINT(1) NOT NULL DEFAULT 0,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  note LONGTEXT,
  UNIQUE KEY uniq_number (number),
  KEY idx_issued (issued_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`, 'mariadb', false, 'invoices');
    expect(created).toContain('Query OK');
    expect(await executeSql(key, "INSERT INTO invoices (number, paid) VALUES ('A-1', 1);", 'mariadb', false, 'invoices')).toContain('Query OK, 1 row affected');
    const tables = await executeSql(key, 'SHOW TABLES;', 'mariadb', false, 'invoices');
    expect(tables.split('\n')[0]).toBe('Tables_in_invoices');
    const now = await executeSql(key, 'SELECT NOW();', 'mariadb', false, 'invoices');
    expect(now.split('\n')[1]).toMatch(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
    const row = await executeSql(key, 'SELECT number, paid, issued_at FROM invoices;', 'mariadb', false, 'invoices');
    expect(row).toMatch(/A-1\t1\t\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\n/);
  });
  it('words errors as MariaDB does', async () => {
    const { mariadbError } = await import('../src/engine/cozystack-kw/clients/sql');
    expect(mariadbError('relation "payments" does not exist', 'invoices')).toBe("ERROR 1146 (42S02): Table 'invoices.payments' doesn't exist");
    expect(mariadbError('column "amount" does not exist', 'invoices')).toBe("ERROR 1054 (42S22): Unknown column 'amount' in 'field list'");
    expect(mariadbError('relation "invoices" already exists', 'invoices')).toBe("ERROR 1050 (42S01): Table 'invoices' already exists");
    expect(mariadbError('syntax error at or near "FROMM"', 'invoices')).toMatch(/^ERROR 1064 \(42000\): You have an error in your SQL syntax.*near 'FROMM'/);
  });
});

describe('Jonas 3: a VMInstance that lists one disk twice', () => {
  it('is denied by the VirtualMachine webhook instead of waiting for a machine that never starts', async () => {
    const { validateVirtualMachines } = await import('../src/engine/cozystack-kw/helm-render');
    const vm = (disks: string[]) => `apiVersion: kubevirt.io/v1
kind: VirtualMachine
metadata:
  name: vm-instance-billing
spec:
  template:
    spec:
      domain:
        devices:
          disks:
${disks.map((d) => `          - name: disk-${d}\n            disk: {}`).join('\n')}
      volumes:
${disks.map((d) => `      - name: disk-${d}\n        dataVolume:\n          name: vm-disk-${d}`).join('\n')}
`;
    expect(() => validateVirtualMachines([vm(['billing', 'billing'])])).toThrow('admission webhook "virtualmachine-validator.kubevirt.io" denied the request: spec.template.spec.domain.devices.disks[1] and spec.template.spec.domain.devices.disks[0] must not have the same Name.');
    expect(() => validateVirtualMachines([vm(['billing', 'data'])])).not.toThrow();
  });
});

describe('Marko: exam task 8, a lock held by a user of the application', () => {
  it('the load does not commit the open transaction that holds the lock', async () => {
    const { configurePostgres, psqlSession, tableLocked, databaseTransactionOpen } = await import('../src/engine/cozystack-kw/psql');
    const { prepareLoadTable } = await import('../src/engine/cozystack-kw/obs/load');
    const c = 'tenant-academy/postgres-jam';
    const values = { users: { locker: {} }, databases: { jamdb: { roles: { admin: ['locker'] } } } };
    await configurePostgres(c, values);
    const s = psqlSession(c, 'locker', 'jamdb', 'postgres-jam-rw.tenant-academy', true);
    expect((await s.line('CREATE TABLE load_requests (at timestamptz DEFAULT now());')).out).not.toMatch(/ERROR/);
    await s.line('BEGIN;');
    expect((await s.line('LOCK TABLE load_requests IN ACCESS EXCLUSIVE MODE;')).out).toContain('LOCK TABLE');
    await prepareLoadTable(c, values, 'jamdb', true);
    expect(await databaseTransactionOpen(c)).toBe(true);
    expect(await tableLocked(c, 'load_requests')).toBe(true);
    await s.line('COMMIT;');
    expect(await tableLocked(c, 'load_requests')).toBe(false);
  }, 60_000);
  it('a declared database app is the owner database: its admin users lock the table load writes into', async () => {
    const { configurePostgres, psqlSession } = await import('../src/engine/cozystack-kw/psql');
    const { prepareLoadTable } = await import('../src/engine/cozystack-kw/obs/load');
    const c = 'tenant-academy/postgres-jamapp';
    const values = { users: { locker: {} }, databases: { app: { roles: { admin: ['locker'] } } } };
    await configurePostgres(c, values);
    await prepareLoadTable(c, values, 'app', false);
    const s = psqlSession(c, 'locker', 'app', 'postgres-jamapp-rw.tenant-academy', true);
    const dt = (await s.line('\\dt')).out;
    expect(dt).toMatch(/public \| load_requests/);
    await s.line('BEGIN;');
    expect((await s.line('LOCK TABLE load_requests;')).out).toContain('LOCK TABLE');
    await s.line('ROLLBACK;');
  }, 60_000);
});
