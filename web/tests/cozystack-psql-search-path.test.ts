// PGlite starts Postgres with search_path=pg_catalog on its command line and
// sets the session to public afterwards, so RESET search_path went back to
// pg_catalog. In the course walk the failover lab's setup ended with RESET
// search_path; the next lab's CREATE TABLE orders then landed in pg_catalog,
// the facts (which skip the system schemas) never saw it, and the module 7
// goal «rows added» never ticked although psql counted the rows.
import { describe, expect, it } from 'vitest';
import { databaseFor, sqlFacts } from '../src/engine/cozystack-kw/psql';

describe('psql search_path in the tab', () => {
  it('keeps PostgreSQL\'s default search_path after RESET, so new tables stay in public', async () => {
    const c = 'tenant-academy/postgres-searchpath';
    const db = await databaseFor(c);
    await db.exec('CREATE SCHEMA IF NOT EXISTS db_orders; SET search_path TO db_orders; CREATE TABLE ticks (n int); RESET search_path;');
    expect((await db.query<{ search_path: string }>('SHOW search_path')).rows[0].search_path).toBe('"$user", public');
    await db.exec("CREATE TABLE orders (id serial PRIMARY KEY, item text); INSERT INTO orders (item) VALUES ('a'), ('b'), ('c');");
    const where = await db.query<{ nspname: string }>("SELECT n.nspname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = 'orders'");
    expect(where.rows.map((r) => r.nspname)).toEqual(['public']);
    expect((await sqlFacts())[c]).toEqual({ 'db_orders.ticks': 0, orders: 3 });
    // RESET ALL and SET … TO DEFAULT too.
    await db.exec('RESET ALL;');
    expect((await db.query<{ search_path: string }>('SHOW search_path')).rows[0].search_path).toBe('"$user", public');
    await db.exec('SET search_path TO DEFAULT;');
    expect((await db.query<{ search_path: string }>('SHOW search_path')).rows[0].search_path).toBe('"$user", public');
  }, 60_000);
});
