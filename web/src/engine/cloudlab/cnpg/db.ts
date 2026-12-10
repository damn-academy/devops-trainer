// The database of one CloudNativePG cluster: a real Postgres (PGlite) in the
// tab's memory, shared by all instances of the cluster, so the data survives a
// failover and disappears with the cluster. Every statement that may change
// data is recorded with its time and a sequence number, the way Postgres
// writes WAL; base backups are physical copies of the data directory, and a
// recovery replays the recorded statements on top of one, up to a target time.

import type { PGlite } from '@electric-sql/pglite';

export interface WalRecord {
  /** Sequence number: a stand-in for the LSN. */
  lsn: number;
  /** Lab time of the commit, ms. */
  t: number;
  sql: string;
  params?: unknown[];
}

export interface Result {
  command?: string;
  fields: { name: string; dataTypeID: number }[];
  rows: Record<string, unknown>[];
  affectedRows?: number;
}

/**
 * now() reads the commit time of a replayed statement from lab.now, so rows
 * with DEFAULT now() come back from a recovery with their original times.
 */
const NOW = `CREATE OR REPLACE FUNCTION pg_catalog.now() RETURNS timestamptz LANGUAGE sql STABLE PARALLEL SAFE AS $$ SELECT coalesce(nullif(current_setting('lab.now', true), '')::timestamptz, pg_catalog.transaction_timestamp()) $$`;

const READ = /^(select|show|explain|table|values)\b/i;
const SIDE = /\b(into|nextval|setval|pg_advisory|set_config|lo_)\b/i;

/** Strips comments and string literals, for statement classification. */
function bare(sql: string): string {
  return sql.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:[^']|'')*'/g, "''").trim();
}

/** True when the statements can only read. Writes are what the WAL records; recording a read is harmless, missing a write is not. */
export function readOnly(sql: string): boolean {
  const parts = bare(sql).split(';').map((s) => s.trim()).filter(Boolean);
  return parts.length > 0 && parts.every((p) => READ.test(p) && !SIDE.test(p));
}

export function commandOf(sql: string): string | undefined {
  const m = /^\s*(create|drop|alter)\s+(unique\s+index|\w+)|^\s*(\w+)/i.exec(bare(sql));
  if (!m) return undefined;
  return (m[1] ? `${m[1]} ${m[2].replace(/^unique\s+/i, '')}` : m[3]).toUpperCase();
}

/** "0/3000148": an LSN-looking position for a sequence number. */
export function lsnText(lsn: number): string {
  const v = 0x3000000 + lsn * 0x148;
  return `${Math.floor(v / 2 ** 32).toString(16).toUpperCase()}/${(v % 2 ** 32).toString(16).toUpperCase()}`;
}

const iso = (t: number) => new Date(t).toISOString();

export class Database {
  lsn = 0;
  /** Writes recorded while continuous archiving is on and not yet shipped. */
  pending: WalRecord[] = [];
  archiving = false;
  closed = false;
  private chain: Promise<unknown> = Promise.resolve();

  private constructor(private pg: PGlite, private clock: () => number) {}

  /** A new database, as initdb creates it, with the application role and database. */
  static async initdb(clock: () => number): Promise<Database> {
    const { PGlite } = await import('@electric-sql/pglite');
    const pg = await PGlite.create();
    for (const sql of [NOW, 'CREATE ROLE app LOGIN', 'CREATE DATABASE app OWNER app', 'GRANT ALL ON SCHEMA public TO app']) await pg.exec(sql);
    return new Database(pg, clock);
  }

  /** A database from a base backup (a data directory tarball) taken at sequence number lsn. */
  static async restore(data: Blob, lsn: number, clock: () => number): Promise<Database> {
    const { PGlite } = await import('@electric-sql/pglite');
    const pg = await PGlite.create({ loadDataDir: data });
    const db = new Database(pg, clock);
    db.lsn = lsn;
    return db;
  }

  /** Runs fn alone: a single connection behind the cluster's services. */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(() => {
      if (this.closed) throw new Error('the database system is shutting down');
      return fn();
    });
    this.chain = run.catch(() => {});
    return run;
  }

  private record(sql: string, params?: unknown[]) {
    const r: WalRecord = { lsn: ++this.lsn, t: this.clock(), sql, ...(params?.length ? { params } : {}) };
    if (this.archiving) this.pending.push(r);
  }

  /** One or more statements, as psql sends them; inside a read-only transaction when readOnlyTx. */
  exec(sql: string, o: { readOnlyTx?: boolean } = {}): Promise<Result[]> {
    return this.serial(async () => {
      if (o.readOnlyTx) {
        return this.pg.transaction(async (tx) => {
          await tx.exec('SET TRANSACTION READ ONLY');
          return (await tx.exec(sql)).map((r) => this.shape(r, sql));
        });
      }
      const res = await this.pg.exec(sql);
      if (!readOnly(sql)) this.record(sql);
      return res.map((r) => this.shape(r, sql));
    });
  }

  /** One statement with parameters, as an application driver sends it. */
  query(sql: string, params: unknown[] = [], o: { readOnlyTx?: boolean } = {}): Promise<Result> {
    return this.serial(async () => {
      if (o.readOnlyTx) {
        return this.pg.transaction(async (tx) => {
          await tx.exec('SET TRANSACTION READ ONLY');
          return this.shape(await tx.query(sql, params), sql);
        });
      }
      const r = await this.pg.query(sql, params);
      if (!readOnly(sql)) this.record(sql, params);
      return this.shape(r, sql);
    });
  }

  private shape(r: { fields: { name: string; dataTypeID: number }[]; rows: unknown[]; affectedRows?: number }, sql: string): Result {
    return { fields: r.fields, rows: r.rows as Record<string, unknown>[], affectedRows: r.affectedRows, command: r.fields.length ? undefined : commandOf(sql) };
  }

  /** Replays recorded writes in order, each with its original commit time. */
  replay(records: WalRecord[]): Promise<number> {
    return this.serial(async () => {
      let n = 0;
      for (const r of [...records].sort((a, b) => a.lsn - b.lsn)) {
        if (r.lsn <= this.lsn) continue;
        await this.pg.query(`SELECT set_config('lab.now', $1, false)`, [iso(r.t)]);
        try {
          if (r.params) await this.pg.query(r.sql, r.params);
          else await this.pg.exec(r.sql);
        } finally {
          await this.pg.query(`SELECT set_config('lab.now', '', false)`);
        }
        this.lsn = r.lsn;
        n++;
      }
      return n;
    });
  }

  /** A physical base backup: the data directory and the position it is consistent at. */
  baseBackup(): Promise<{ data: Blob; lsn: number }> {
    return this.serial(async () => ({ data: await this.pg.dumpDataDir('gzip'), lsn: this.lsn }));
  }

  /** Rows in a table, or null when there is no such table. */
  count(table: string): Promise<number | null> {
    return this.serial(async () => {
      const ok = await this.pg.query<{ r: string | null }>('SELECT to_regclass($1)::text AS r', [table]);
      if (!ok.rows[0]?.r) return null;
      const r = await this.pg.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`);
      return r.rows[0]?.n ?? 0;
    });
  }

  async close(): Promise<void> {
    if (this.closed) return;
    await this.chain;
    this.closed = true;
    await this.pg.close().catch(() => {});
  }
}
