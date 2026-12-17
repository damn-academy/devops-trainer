// Idle PGlite databases are closed and reopened on demand (psql.ts,
// clients/sql.ts): each open instance costs about 100 MB of the tab.
import { describe, expect, it } from 'vitest';
import { closeIdleDatabases, databaseFor, IDLE_CLOSE_MS, sqlFacts } from '../src/engine/cozystack-kw/psql';
import { clientSqlFacts, closeIdleClientDatabase, executeSql } from '../src/engine/cozystack-kw/clients/sql';
import { stateParts } from '../src/engine/cozystack-kw/ext';

const later = () => Date.now() + IDLE_CLOSE_MS + 1000;

describe('idle PGlite databases', () => {
  it('closes an idle Postgres database, keeps its facts and data, and reopens it on the next statement', async () => {
    const c = 'tenant-academy/postgres-idle';
    const held = await databaseFor(c);
    await held.exec('CREATE TABLE orders (id int); INSERT INTO orders VALUES (1), (2);');
    expect(await closeIdleDatabases(Date.now())).toEqual([]);
    expect(await closeIdleDatabases(later())).toContain(c);
    expect((await sqlFacts())[c]).toEqual({ orders: 2 });
    // A caller that kept the closed instance runs on the reopened database.
    expect((await held.query<{ n: number }>('SELECT count(*)::int AS n FROM orders')).rows[0].n).toBe(2);
    const again = await databaseFor(c);
    expect(again).not.toBe(held);
    await again.exec('INSERT INTO orders VALUES (3);');
    expect((await sqlFacts())[c]).toEqual({ orders: 3 });
    // The saved state carries the closed database too.
    await closeIdleDatabases(later());
    const part = await stateParts().get('pglite')!.save() as { archives: [string, Blob][] };
    expect(part.archives.map(([k]) => k)).toContain(c);
  }, 60_000);

  it('keeps a database with an open transaction', async () => {
    const c = 'tenant-academy/postgres-busy';
    const pg = await databaseFor(c);
    await pg.exec('CREATE TABLE t (id int); BEGIN; INSERT INTO t VALUES (1);');
    expect(await closeIdleDatabases(later())).not.toContain(c);
    await pg.exec('COMMIT;');
    expect(await closeIdleDatabases(later())).toContain(c);
    expect((await sqlFacts())[c]).toEqual({ t: 1 });
  }, 60_000);

  it('closes the MariaDB/ClickHouse client database when idle and reopens it with its data', async () => {
    await executeSql('mariadb/ns/idle/orders', 'CREATE TABLE orders (id INT); INSERT INTO orders VALUES (7);', 'mariadb');
    expect(await closeIdleClientDatabase(Date.now())).toBe(false);
    expect(await closeIdleClientDatabase(later())).toBe(true);
    expect((await clientSqlFacts())['mariadb/ns/idle/orders']).toEqual({ orders: 1 });
    const saved = await stateParts().get('client-sql')!.save();
    expect(saved).not.toBeNull();
    expect(await executeSql('mariadb/ns/idle/orders', 'SELECT id FROM orders;', 'mariadb')).toContain('7');
  }, 60_000);
});
