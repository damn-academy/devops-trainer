import { withStateMutation, withStateSnapshot } from '../src/engine/cozystack-kw/state/barrier';
import { afterAll, describe, expect, it } from 'vitest';
import { databaseFor, dumpDatabase, psqlSession, dropDatabase, restoreDatabase, sqlFacts } from '../src/engine/cozystack-kw/psql';
import { stateParts } from '../src/engine/cozystack-kw/ext';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { archiveLocation, cronDue, cronError } from '../src/engine/cozystack-kw/state/backups';
import { archiveDatabase, databaseBackups, expireDatabaseBackups, recoverDatabase, takeDatabaseBackup, stopArchiving } from '../src/engine/cozystack-kw/state/backup-data';

const source = 'tenant-test/postgres-orders';
const target = 'tenant-test/postgres-restored';
afterAll(async () => { stopArchiving(source); await stateParts().get('pglite')!.load({ archives: [], facts: {} }); });

describe('E3: physical backups and persisted databases', () => {
  it('restores backup-time rows, and PITR includes only committed rows up to the target', async () => {
    s3store.ensureBucket('tenant-backups');
    s3store.setCredentials('tenant-backups', 'key', 'secret');
    const location = archiveLocation('s3://tenant-backups/orders/', 'postgres-orders');
    const db = await databaseFor(source);
    await db.exec('CREATE TABLE orders(id int primary key, token float8); INSERT INTO orders VALUES (1, random());');
    const first = await db.query('SELECT * FROM orders ORDER BY id');
    const backup = await takeDatabaseBackup(source, location, '20261213T000001');
    await db.exec('INSERT INTO orders VALUES (2, random());');
    const at = new Date().toISOString();
    const second = await db.query('SELECT * FROM orders ORDER BY id');
    await new Promise((r) => setTimeout(r, 20));
    await db.exec('DELETE FROM orders; INSERT INTO orders VALUES (3, random());');
    await recoverDatabase(source, target, { backupID: backup.id });
    expect((await (await databaseFor(target)).query('SELECT * FROM orders ORDER BY id')).rows).toEqual(first.rows);
    await recoverDatabase(source, target, { targetTime: at });
    expect((await (await databaseFor(target)).query('SELECT * FROM orders ORDER BY id')).rows).toEqual(second.rows);
    expect(s3store.list('tenant-backups').map((o) => o.key)).toContain('orders/postgres-orders/base/20261213T000001/data.tar.gz');
    expect(s3store.list('tenant-backups').some((o) => /\/wals\/[A-F0-9]{16}\/[A-F0-9]{24}\.gz$/.test(o.key))).toBe(true);
    expect(databaseBackups()[0].id).toBe(backup.id);
    console.log('ARCHIVE_BYTES', JSON.stringify(s3store.list('tenant-backups').map(({ key, size }) => ({ key, size }))));
  }, 90_000);

  it('captures committed transactions and does not preserve rolled-back rows', async () => {
    const db = await databaseFor(source);
    await db.exec('BEGIN;');
    await db.exec('INSERT INTO orders VALUES (4, 0.5);');
    await db.exec('ROLLBACK;');
    await db.exec('BEGIN;');
    await db.exec('INSERT INTO orders VALUES (5, 0.75);');
    await db.exec('COMMIT;');
    const at = new Date().toISOString();
    await recoverDatabase(source, target, { targetTime: at });
    expect((await (await databaseFor(target)).query<{ id: number }>('SELECT id FROM orders ORDER BY id')).rows).toEqual([{ id: 3 }, { id: 5 }]);
  }, 60_000);

  it('uses actual transaction/WAL state for START TRANSACTION, batches and mutating SELECT', async () => {
    const key = 'tenant-test/postgres-protocol';
    const restore = 'tenant-test/postgres-protocol-restored';
    const location = archiveLocation('s3://tenant-backups/protocol/', 'postgres-protocol');
    const db = await databaseFor(key);
    await db.exec('CREATE TABLE sample(id int);');
    await takeDatabaseBackup(key, location, '20261213T010000');
    const before = s3store.list(location.bucket, `${location.prefix}/wals/`).length;
    await db.exec('START TRANSACTION; INSERT INTO sample VALUES (99);');
    await expect(takeDatabaseBackup(key, location, '20261213T010001')).rejects.toThrow('database has an open transaction');
    expect(s3store.list(location.bucket, `${location.prefix}/wals/`).length).toBe(before);
    await db.exec('ROLLBACK;');
    await db.exec('BEGIN; INSERT INTO sample VALUES (1); COMMIT; INSERT INTO sample VALUES (2);');
    await db.exec("CREATE FUNCTION add_row(n int) RETURNS void LANGUAGE sql AS 'INSERT INTO sample VALUES (n)';");
    await db.query('SELECT add_row(3)');
    await db.query('EXPLAIN ANALYZE INSERT INTO sample VALUES (4)');
    const at = new Date().toISOString();
    await new Promise((r) => setTimeout(r, 20));
    await db.exec('DELETE FROM sample;');
    await recoverDatabase(key, restore, { targetTime: at, location });
    expect((await (await databaseFor(restore)).query('SELECT * FROM sample ORDER BY id')).rows).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]);
    await expect(recoverDatabase(key, restore, { location: { ...location, prefix: 'wrong-prefix' } })).rejects.toThrow('no target backup');
    stopArchiving(key); await dropDatabase(key); await dropDatabase(restore);
  }, 90_000);

  it('snapshot/load during an open transaction does not expose uncommitted rows or cached facts', async () => {
    const key = 'tenant-test/postgres-open-transaction';
    const db = await databaseFor(key);
    await db.exec('CREATE TABLE example(id int); INSERT INTO example VALUES (1);');
    await db.exec('BEGIN; INSERT INTO example VALUES (2);');
    const state = await stateParts().get('pglite')!.save();
    await stateParts().get('pglite')!.load(structuredClone(state));
    expect((await sqlFacts())[key]).toBeUndefined();
    expect((await (await databaseFor(key)).query('SELECT * FROM example')).rows).toEqual([{ id: 1 }]);
    await dropDatabase(key);
  }, 60_000);

  it('disconnects free the instance, keep committed rows/facts and roll back open work', async () => {
    const key = 'tenant-test/postgres-parked';
    const session = psqlSession(key, 'app', 'app', 'postgres-parked-rw');
    await session.line('CREATE TABLE saved(id int); INSERT INTO saved VALUES (1);');
    const original = await databaseFor(key);
    await session.line('BEGIN;');
    await session.line('INSERT INTO saved VALUES (2);');
    expect(await session.line('\\q')).toEqual({ out: '', quit: true });
    expect(original.closed).toBe(true);
    expect((await sqlFacts())[key]).toEqual({ saved: 1 });
    const reopened = await databaseFor(key);
    expect(reopened).not.toBe(original);
    expect((await reopened.query('SELECT * FROM saved')).rows).toEqual([{ id: 1 }]);
    await dropDatabase(key);
    expect(reopened.closed).toBe(true);
    expect((await sqlFacts())[key]).toBeUndefined();
  }, 60_000);

  it('round-trips a StatePart and keeps facts while restored databases remain lazy', async () => {
    const state = await stateParts().get('pglite')!.save();
    const before = await sqlFacts();
    await stateParts().get('pglite')!.load(structuredClone(state));
    expect(await sqlFacts()).toEqual(before);
    expect((await (await databaseFor(target)).query('SELECT count(*)::int AS n FROM orders')).rows).toEqual([{ n: 2 }]);
    const archive = await dumpDatabase(target);
    await restoreDatabase(target, archive);
    expect((await (await databaseFor(target)).query('SELECT count(*)::int AS n FROM orders')).rows).toEqual([{ n: 2 }]);
  }, 60_000);

  it('retention keeps the newest base and never reuses a retained WAL object key', async () => {
    const location = archiveLocation('s3://tenant-backups/orders/', 'postgres-orders');
    await takeDatabaseBackup(source, location, '20261213T000002');
    const before = s3store.list(location.bucket, `${location.prefix}/wals/`).map((o) => o.key);
    expireDatabaseBackups(source, 30, Date.now() + 31 * 86400000);
    const retained = s3store.list(location.bucket, `${location.prefix}/wals/`).map((o) => o.key);
    expect(retained.length).toBeLessThan(before.length);
    const beforeBlobs = retained.map((key) => s3store.get(location.bucket, key)!.data);
    await (await databaseFor(source)).exec('INSERT INTO orders VALUES (6, 0.9);');
    expect(retained.map((key) => s3store.get(location.bucket, key)!.data)).toEqual(beforeBlobs);
    expect(s3store.list(location.bucket, `${location.prefix}/wals/`).length).toBe(retained.length + 1);
    expect(databaseBackups().filter((b) => b.cluster === source).map((b) => b.id)).toEqual(['20261213T000002']);
  }, 60_000);

  it('does not restore a backup removed from its bucket', async () => {
    const b = databaseBackups().find((b) => b.cluster === source)!;
    s3store.delete(b.bucket, b.key);
    await expect(recoverDatabase(source, target, { backupID: b.id })).rejects.toThrow('backup data not found');
  });

  it('keeps binary data and key checks through the bucket StateParts', async () => {
    const body = new Blob(['physical-data']);
    s3store.putBinary('tenant-backups', 'test.bin', body);
    const state = await stateParts().get('s3store')!.save();
    const credentials = await stateParts().get('s3credentials')!.save();
    s3store.dropBucket('tenant-backups');
    await stateParts().get('s3store')!.load(structuredClone(state));
    await stateParts().get('s3credentials')!.load(structuredClone(credentials));
    expect(await s3store.get('tenant-backups', 'test.bin')!.data!.text()).toBe('physical-data');
    expect(s3store.authenticationError('tenant-backups', 'key', 'secret')).toBeUndefined();
    expect(s3store.authenticationError('tenant-backups', 'key', 'wrong')).toBe('SignatureDoesNotMatch');
    archiveDatabase(source, { bucket: 'tenant-backups', prefix: 'orders/postgres-orders' });
  });
});

describe('E3: scheduling and Barman path shapes', () => {
  it('normalizes destination prefixes', () => {
    expect(archiveLocation('s3://backups/a/b/', 'postgres-orders')).toEqual({ bucket: 'backups', prefix: 'a/b/postgres-orders' });
    expect(() => archiveLocation('https://backups', 'server')).toThrow('invalid S3');
  });
  it('uses seconds for CNPG, five fields for Plans and OR for restricted days', () => {
    expect(cronDue('0 2 * * *', new Date('2026-12-13T02:00:00Z'))).toBe(true);
    expect(cronDue('*/5 * * * * *', new Date('2026-12-13T02:00:05Z'))).toBe(true);
    expect(cronDue('*/5 * * * * *', new Date('2026-12-13T02:00:06Z'))).toBe(false);
    expect(cronDue('0 0 1 * 0', new Date('2026-12-13T00:00:00Z'))).toBe(true);
    expect(cronDue('@daily', new Date('2026-12-13T00:00:00Z'))).toBe(true);
    expect(cronDue('0 0 * DEC SUN', new Date('2026-12-13T00:00:00Z'))).toBe(true);
    expect(cronError('61 * * * *', true)).toBe('end of range (61) above maximum (59): 61');
    expect(cronError('* * *', true)).toContain('expected exactly 5 fields');
  });
});

describe('E3: state checkpoint barrier', () => {
  it('waits for the entire asynchronous mutation before taking a snapshot', async () => {
    const state: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const mutation = withStateMutation(async () => { state.push('payload'); await gate; state.push('completed'); });
    const snapshot = withStateSnapshot(async () => [...state]);
    await Promise.resolve();
    expect(state).toEqual(['payload']);
    release();
    await mutation;
    expect(await snapshot).toEqual(['payload', 'completed']);
    await expect(withStateMutation(async () => { throw new Error('failed mutation'); })).rejects.toThrow('failed mutation');
    expect(await withStateSnapshot(async () => 'next')).toBe('next');
  });
});
