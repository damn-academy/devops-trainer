// A managed user's psql session keeps a transaction open across lines, so a
// forgotten BEGIN … LOCK TABLE holds the lock the load clients queue behind
// (capstone part 5, persona report 14-alexey).
import { describe, expect, it } from 'vitest';
import { configurePostgres, databaseFor, psqlSession, tableLocked } from '../src/engine/cozystack-kw/psql';

describe('managed psql sessions', () => {
  it('keeps BEGIN … LOCK TABLE open across lines as the user, in its database, and releases it on COMMIT', async () => {
    const c = 'tenant-academy/postgres-txorders';
    await configurePostgres(c, { users: { web: {} }, databases: { orders: { roles: { admin: ['web'] } } } });
    const s = psqlSession(c, 'web', 'orders', 'postgres-txorders-rw.tenant-academy', true);
    expect((await s.line('CREATE TABLE load_requests (at timestamptz DEFAULT now());')).out).not.toMatch(/ERROR/);
    expect((await s.line('BEGIN;')).out).toMatch(/BEGIN/);
    expect((await s.line('LOCK TABLE load_requests;')).out).not.toMatch(/ERROR/);
    expect(await tableLocked(c, 'load_requests')).toBe(true);
    expect((await s.line('SELECT current_user;')).out).toContain('web');
    // Between the lines the shared connection is back to the default role and path.
    const db = await databaseFor(c);
    expect((await db.query<{ u: string }>('SELECT current_user AS u')).rows[0].u).not.toBe('web');
    expect((await s.line('COMMIT;')).out).toMatch(/COMMIT/);
    expect(await tableLocked(c, 'load_requests')).toBe(false);
    expect((await db.query<{ n: string }>("SELECT count(*)::text AS n FROM pg_tables WHERE schemaname = 'db_orders' AND tablename = 'load_requests'")).rows[0].n).toBe('1');
    // An error inside a transaction aborts it until ROLLBACK, as in PostgreSQL.
    await s.line('BEGIN;');
    expect((await s.line('SELECT * FROM missing;')).out).toMatch(/ERROR/);
    expect((await s.line('SELECT 1;')).out).toMatch(/current transaction is aborted/);
    expect((await s.line('ROLLBACK;')).out).toMatch(/ROLLBACK/);
    expect((await s.line('SELECT 1;')).out).not.toMatch(/ERROR/);
  }, 60_000);
});
