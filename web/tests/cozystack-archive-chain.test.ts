// The WAL archive of the in-tab Postgres stores each segment as a delta to the
// previous one. Two things kept a learner's psql waiting for many minutes in
// the capstone (a background load wrote a segment every second): leaving psql
// with `\q` dropped the archive's in-memory baseline, and the next write then
// replayed every delta since the base backup. Parking a database now keeps the
// baseline, and every 32nd segment is a full copy, so a replay is bounded.
// A connection's roles and grants are archived once, as one batch.

import { afterAll, describe, expect, it } from 'vitest';
import { configurePostgres, databaseFor, parkDatabase } from '../src/engine/cozystack-kw/psql';
import { stateParts } from '../src/engine/cozystack-kw/ext';
import { s3store } from '../src/engine/cozystack-kw/apps/s3store';
import { archiveLocation } from '../src/engine/cozystack-kw/state/backups';
import { archiveStats, hasArchiveBaseline, recoverDatabase, stopArchiving, takeDatabaseBackup, walChainDepths } from '../src/engine/cozystack-kw/state/backup-data';

const source = 'tenant-chain/postgres-orders';
afterAll(async () => { stopArchiving(source); await stateParts().get('pglite')!.load({ archives: [], facts: {} }); });

describe('WAL archive chains', () => {
  it('keeps the baseline when psql parks the database and bounds every delta chain', async () => {
    s3store.ensureBucket('chain-backups');
    s3store.setCredentials('chain-backups', 'key', 'secret');
    const location = archiveLocation('s3://chain-backups/orders/', 'postgres-orders');
    const db = await databaseFor(source);
    await db.exec('CREATE TABLE load_requests (at timestamptz DEFAULT now());');
    await takeDatabaseBackup(source, location, '20261217T000001');
    for (let i = 0; i < 70; i++) {
      await (await databaseFor(source)).exec('INSERT INTO load_requests SELECT now() FROM generate_series(1, 100);');
      // A learner leaves psql now and then: the archive must not forget its baseline.
      if (i % 10 === 5) {
        await parkDatabase(source);
        expect(hasArchiveBaseline(source)).toBe(true);
      }
    }
    const depths = walChainDepths(source);
    expect(depths.length).toBeGreaterThanOrEqual(70);
    expect(Math.max(...depths)).toBeLessThanOrEqual(32);
    expect(depths.filter((d) => d === 0).length).toBeGreaterThanOrEqual(2);
    // The last segment still restores to the rows written so far.
    const at = new Date().toISOString();
    await recoverDatabase(source, 'tenant-chain/postgres-copy', { targetTime: at });
    expect((await (await databaseFor('tenant-chain/postgres-copy')).query<{ n: number }>('SELECT count(*)::int AS n FROM load_requests')).rows[0].n).toBe(7000);
  }, 180_000);

  it('archives the roles and grants of a psql connection once, not per statement', async () => {
    const before = archiveStats.checkpoints;
    await configurePostgres(source, { users: { web: {}, report: {} }, databases: { orders: { roles: { admin: ['web'], readonly: ['report'] } } } });
    expect(archiveStats.checkpoints - before).toBe(1);
    const again = archiveStats.checkpoints;
    await configurePostgres(source, { users: { web: {}, report: {} }, databases: { orders: { roles: { admin: ['web'], readonly: ['report'] } } } });
    expect(archiveStats.checkpoints - again).toBeLessThanOrEqual(1);
  }, 60_000);
});
