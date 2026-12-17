// A base backup under the state barrier: in the course walk compressing the
// data directory three times under load held the barrier for ten minutes and
// the module 7 BackupJob never finished. The backup now stores the plain tar,
// compresses it afterwards, and a restore reads either form.
import { describe, expect, it } from 'vitest';
import { databaseFor } from '../src/engine/cozystack-kw/psql';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { archiveLocation } from '../src/engine/cozystack-kw/state/backups';
import { recoverDatabase, takeDatabaseBackup } from '../src/engine/cozystack-kw/state/backup-data';

describe('base backups', () => {
  it('store the data directory uncompressed first, compress it later, and restore from either form', async () => {
    s3store.ensureBucket('quick-backups'); s3store.setCredentials('quick-backups', 'key', 'secret');
    const location = archiveLocation('s3://quick-backups/orders/', 'postgres-quick');
    const source = 'tenant-quick/postgres-quick';
    await (await databaseFor(source)).exec("CREATE TABLE orders (id int); INSERT INTO orders VALUES (1), (2), (3);");
    const backup = await takeDatabaseBackup(source, location, '20261217T000001');
    const stored = s3store.get(backup.bucket, backup.key)!;
    // Before the fix this was already the gzip copy, made under the barrier.
    expect(stored.contentType).toBe('application/x-tar');
    // A restore right away reads the tar.
    await recoverDatabase(source, 'tenant-quick/postgres-copy1', { backupID: backup.id });
    expect((await (await databaseFor('tenant-quick/postgres-copy1')).query<{ n: number }>('SELECT count(*)::int AS n FROM orders')).rows[0].n).toBe(3);
    // Later the object is the gzip copy, and a restore reads that too.
    for (let i = 0; i < 100 && s3store.get(backup.bucket, backup.key)!.contentType !== 'application/gzip'; i++) await new Promise((r) => setTimeout(r, 100));
    const gz = s3store.get(backup.bucket, backup.key)!;
    expect(gz.contentType).toBe('application/gzip');
    expect(gz.size).toBeLessThan(stored.size);
    await recoverDatabase(source, 'tenant-quick/postgres-copy2', { backupID: backup.id });
    expect((await (await databaseFor('tenant-quick/postgres-copy2')).query<{ n: number }>('SELECT count(*)::int AS n FROM orders')).rows[0].n).toBe(3);
  }, 60_000);
});

describe('restores to the end of the archive', () => {
  it('use the archive baseline in memory instead of decompressing and replaying the chain', async () => {
    s3store.ensureBucket('quick-backups'); s3store.setCredentials('quick-backups', 'key', 'secret');
    const location = archiveLocation('s3://quick-backups/latest/', 'postgres-latest');
    const source = 'tenant-quick/postgres-latest';
    const { archiveDatabase } = await import('../src/engine/cozystack-kw/state/backup-data');
    const db = await databaseFor(source);
    await db.exec('CREATE TABLE orders (id int);');
    const backup = await takeDatabaseBackup(source, location, '20261217T000002');
    archiveDatabase(source, location);
    for (let i = 0; i < 3; i++) await (await databaseFor(source)).exec(`INSERT INTO orders VALUES (${i});`);
    // Let the stored base become its gzip copy, as it does a moment after the backup.
    for (let i = 0; i < 100 && s3store.get(backup.bucket, backup.key)!.contentType !== 'application/gzip'; i++) await new Promise((r) => setTimeout(r, 100));
    const Original = globalThis.DecompressionStream;
    let decompressions = 0;
    globalThis.DecompressionStream = class extends Original { constructor(f: CompressionFormat) { super(f); decompressions++; } } as typeof DecompressionStream;
    try {
      await recoverDatabase(source, 'tenant-quick/postgres-latest-copy', { backupID: backup.id, targetTime: new Date().toISOString() });
    } finally { globalThis.DecompressionStream = Original; }
    // Before the fix the base (30 MB) and every delta were decompressed and replayed.
    expect(decompressions).toBe(0);
    expect((await (await databaseFor('tenant-quick/postgres-latest-copy')).query<{ n: number }>('SELECT count(*)::int AS n FROM orders')).rows[0].n).toBe(3);
  }, 60_000);
});
