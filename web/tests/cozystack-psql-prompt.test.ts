// psql's prompt as PostgreSQL 18's psql behaves (final browser pass, 18.12.2026):
// \q quits on the continuation prompt, Ctrl+C clears the query buffer, LOCK TABLE
// outside a transaction block is refused with PostgreSQL's text and inside one
// answers the command tag LOCK TABLE, statements of one line run one by one, and
// now() keeps its microseconds.
import { describe, expect, it } from 'vitest';
import { psqlSession, splitStatements, tableLocked } from '../src/engine/cozystack-kw/psql';

describe('psql prompt', () => {
  it('cuts a buffer into statements as psql does', () => {
    expect(splitStatements('BEGIN; LOCK TABLE t;')).toEqual(['BEGIN;', ' LOCK TABLE t;']);
    expect(splitStatements("SELECT ';'; SELECT $$a;b$$; -- x;\nSELECT 1;")).toEqual(["SELECT ';';", ' SELECT $$a;b$$;', ' -- x;\nSELECT 1;']);
  });

  it('quits with \\q on the continuation prompt and clears the buffer on Ctrl+C', async () => {
    const s = psqlSession('tenant-academy/postgres-prompt', 'app', 'app', 'postgres-prompt-rw.tenant-academy');
    expect((await s.line('SELECT 1')).out).toBe('');
    expect(s.prompt()).toBe('app-> ');
    s.cancel();
    expect(s.prompt()).toBe('app=> ');
    expect((await s.line('SELECT 2 AS two;')).out).toContain('two');
    await s.line('clear');
    expect(s.prompt()).toBe('app-> ');
    expect((await s.line('\\q')).quit).toBe(true);
  }, 60_000);

  it('refuses LOCK TABLE outside a transaction block and tags it LOCK TABLE inside one', async () => {
    const c = 'tenant-academy/postgres-lockprompt';
    const s = psqlSession(c, 'app', 'app', 'postgres-lockprompt-rw.tenant-academy');
    await s.line('CREATE TABLE load_requests (n int);');
    expect((await s.line('LOCK TABLE load_requests;')).out).toBe('ERROR:  LOCK TABLE can only be used in transaction blocks\n');
    expect(await tableLocked(c, 'load_requests')).toBe(false);
    expect((await s.line('BEGIN; LOCK TABLE load_requests;')).out).toBe('BEGIN\nLOCK TABLE\n');
    expect(await tableLocked(c, 'load_requests')).toBe(true);
    expect((await s.line('COMMIT;')).out).toBe('COMMIT\n');
    expect(await tableLocked(c, 'load_requests')).toBe(false);
  }, 60_000);

  it('prints now() with its fractional seconds', async () => {
    const s = psqlSession('tenant-academy/postgres-nowprompt', 'app', 'app', 'postgres-nowprompt-rw.tenant-academy');
    expect((await s.line('SELECT now();')).out).toMatch(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{1,6}\+00\n/);
  }, 60_000);
});
