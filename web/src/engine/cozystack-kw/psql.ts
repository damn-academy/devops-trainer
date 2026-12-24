// A psql prompt on PGlite (Postgres compiled to WebAssembly): every
// emulated CloudNativePG cluster of the tab gets a real Postgres database in
// the page's memory, so the learner's SQL runs on a real server. The output
// follows psql's aligned format.

import type { PGlite } from '@electric-sql/pglite';
import type { Obj } from './client';
import { registerState } from './ext';
import { withStateMutation } from './state/barrier';
import { pgliteOptions } from './pglite-options';

const dbs = new Map<string, Promise<PGlite>>();
// What happened to each database (open, park, drop, restore), for a trace that asks why
// facts, backups and psql disagree; bounded.
// How many times this module was evaluated in the page or process (a second copy has its own databases).
const copies = ((globalThis as { __psqlCopies?: number }).__psqlCopies = ((globalThis as { __psqlCopies?: number }).__psqlCopies ?? 0) + 1);
const history: string[] = ((globalThis as { __psqlHistory?: string[] }).__psqlHistory ??= []);
let instances = 0;
const note = (event: string) => { history.push(`${new Date().toISOString().slice(11, 23)} [${copies}] ${event}`); if (history.length > 300) history.shift(); };
/** The latest open, park, drop and restore events of the tab's databases (diagnostics). */
export function databaseHistory(): string[] { return [...history]; }
let lastListing = '';
/** Which databases are open and parked now (diagnostics). */
export function databaseDebug(): { open: string[]; parked: string[]; counts: string[] } {
  return { open: [...dbs.keys()], parked: [...saved.keys()], counts: [...savedCounts.keys()] };
}
note(`psql.ts evaluated (copy ${copies}) at ${new Error().stack?.split('\n')[2]?.trim() ?? ''}`);
export const identifier = (name: string) => `"${name.replace(/"/g, '""')}"`;
const saved = new Map<string, Blob>();
const savedCounts = new Map<string, Record<string, number>>();
const rawExec = new Map<string, PGlite['exec']>();
const rawQuery = new Map<string, PGlite['query']>();
/** Archives a cluster's writes once (WAL observers), for a batch run on the raw methods. */
const archiveWrites = new Map<string, () => Promise<void>>();
const txOpen = new Map<string, () => Promise<boolean>>();
const closeObservers = new Set<(cluster: string) => void>();
/** Tables a psql session locked explicitly (LOCK TABLE) in its open transaction, by cluster. */
const sessionLocks = new Map<string, Set<string>>();
/** A load client blocks on this table while a session holds a LOCK TABLE on it inside an open transaction. */
export async function tableLocked(cluster: string, table: string): Promise<boolean> {
  return !!sessionLocks.get(cluster)?.has(table) && await databaseTransactionOpen(cluster);
}
/** The backend pid of the psql session that holds a LOCK TABLE on the cluster (the «Process holding the lock» of a lock-wait report); stable per cluster. */
export function lockHolderPid(cluster: string): number {
  let h = 0;
  for (const c of cluster) h = (h * 31 + c.charCodeAt(0)) % 1000;
  return 2000 + h;
}
/**
 * The value of a server parameter as the running primary of a cluster loaded
 * it (cnpg.ts: the instances restart for parameters of the postmaster
 * context); undefined leaves SHOW to PGlite. Set by the CNPG emulator so that
 * psql stays free of its imports.
 */
let serverSetting: ((cluster: string, name: string) => string | undefined) | undefined;
export function onServerSetting(fn: (cluster: string, name: string) => string | undefined): void { serverSetting = fn; }
/** The value the running primary loaded, if the CNPG emulator knows it. */
export function serverSettingOf(cluster: string, name: string): string | undefined { return serverSetting?.(cluster, name); }
/** Write checks of a full volume, set by the stage (obs/metrics.ts volumeFull) so psql stays free of metrics imports. */
let fullCheck: ((cluster: string) => boolean) | undefined;
export function onVolumeFull(fn: (cluster: string) => boolean): void { fullCheck = fn; }
export function observeDatabaseClose(fn: (cluster: string) => void): void { closeObservers.add(fn); }
const observers = new Set<(cluster: string, at: number) => Promise<void>>();
export function observeDatabaseWrites(fn: (cluster: string, at: number) => Promise<void>): () => void {
  observers.add(fn);
  return () => observers.delete(fn);
}

/** A physical PGlite data-directory archive, independent of subsequent writes. */
export async function dumpDatabase(cluster: string): Promise<Blob> {
  if (!dbs.has(cluster) && saved.has(cluster)) {
    const blob = saved.get(cluster)!;
    // A parked database may still be the plain tar (parkDatabase compresses it later).
    return await isGzip(blob) ? blob : new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }
  return (await databaseFor(cluster)).dumpDataDir('gzip');
}
async function isGzip(blob: Blob): Promise<boolean> {
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  return head[0] === 0x1f && head[1] === 0x8b;
}

/**
 * The uncompressed data directory (a tar), for the WAL archive's per-write
 * checkpoints: compressing 30 MB and decompressing it again on every write
 * kept a learner's psql waiting for minutes under load; the archive only
 * compresses the changed blocks it stores.
 */
export async function dumpDatabaseTar(cluster: string): Promise<Uint8Array> {
  if (!dbs.has(cluster) && saved.has(cluster)) {
    const blob = saved.get(cluster)!;
    return new Uint8Array(await (await isGzip(blob) ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(blob)).arrayBuffer());
  }
  return new Uint8Array(await (await (await databaseFor(cluster)).dumpDataDir('none')).arrayBuffer());
}

/** Load lazily so restoring a tab does not instantiate every database at boot. */
export async function restoreDatabase(cluster: string, archive: Blob): Promise<void> {
  const existing = dbs.get(cluster);
  note(`restore ${cluster} (open instance ${existing ? 'closed' : 'none'}, archive ${archive.size} B)`);
  dbs.delete(cluster);
  rawExec.delete(cluster); rawQuery.delete(cluster); txOpen.delete(cluster); archiveWrites.delete(cluster);
  if (existing) await (await existing).close();
  for (const closed of closeObservers) closed(cluster);
  saved.set(cluster, archive);
}

registerState('pglite', {
  async save() {
    const all = new Map(saved);
    for (const key of dbs.keys()) all.set(key, await dumpDatabase(key));
    const facts = await sqlFacts();
    // A reload loses the SQL session and rolls back its transaction. Do not
    // persist that session's uncommitted counts as lazily available lab facts.
    for (const key of dbs.keys()) if (await databaseTransactionOpen(key)) delete facts[key];
    return { archives: [...all], facts };
  },
  async load(data) {
    for (const db of dbs.values()) await (await db).close();
    dbs.clear();
    rawExec.clear(); rawQuery.clear(); txOpen.clear();
    saved.clear();
    savedCounts.clear();
    const state = data as { archives: [string, Blob][]; facts: Record<string, Record<string, number>> };
    for (const [key, archive] of state.archives) saved.set(key, archive);
    for (const [key, counts] of Object.entries(state.facts)) savedCounts.set(key, counts);
  },
});

/** Cozystack postgres/templates/init-script.yaml: database owner/admin/readonly roles. */
export async function configurePostgres(cluster: string, values: Obj): Promise<void> {
  // One batch on the raw methods under one barrier, archived once at the end:
  // archiving after each of its statements made every psql connection pay a
  // WAL checkpoint per role and grant. The database is opened inside the
  // barrier: opened before it, a park queued ahead (\q, an idle close) could
  // close it again before the batch runs.
  return withStateMutation(async () => {
  await databaseFor(cluster);
  const pg = { exec: rawExec.get(cluster)!, query: rawQuery.get(cluster)! };
  const role = async (name: string, login = false) => {
    if (!(await pg.query('SELECT 1 FROM pg_roles WHERE rolname=$1', [name])).rows.length) await pg.exec(`CREATE ROLE ${identifier(name)} ${login ? 'LOGIN' : 'NOLOGIN'}`);
  };
  for (const [name, settings] of Object.entries(values.users ?? {}) as [string, Obj][]) {
    await role(name, true);
    await pg.exec(`ALTER ROLE ${identifier(name)} ${settings.replication ? 'REPLICATION' : 'NOREPLICATION'} ${settings.bypassRls ? 'BYPASSRLS' : 'NOBYPASSRLS'}`);
  }
  for (const [name, settings] of Object.entries(values.databases ?? {}) as [string, Obj][]) {
    // A declared database app is CloudNativePG's own database app (PGlite's schema public): the init
    // script grants on it as on any other, and the database keeps its owner app.
    const admin = `${name}_admin`, reader = `${name}_readonly`, schema = schemaOf(name);
    await role(admin); await role(reader);
    if (schema !== 'public' && !(await pg.query('SELECT 1 FROM pg_database WHERE datname=$1', [name])).rows.length) await pg.exec(`CREATE DATABASE ${identifier(name)} OWNER ${identifier(admin)}`);
    // init-script.yaml of v1.8.0 at every run: ALL on the existing tables and sequences to <db>_admin, so a
    // second admin user (web2 next to web) may write the tables the first one created.
    await pg.exec(`${schema === 'public' ? '' : `CREATE SCHEMA IF NOT EXISTS ${identifier(schema)} AUTHORIZATION ${identifier(admin)}; `}GRANT USAGE ON SCHEMA ${identifier(schema)} TO ${identifier(reader)}; GRANT SELECT ON ALL TABLES IN SCHEMA ${identifier(schema)} TO ${identifier(reader)}; GRANT ALL ON SCHEMA ${identifier(schema)} TO ${identifier(admin)}; GRANT ALL ON ALL TABLES IN SCHEMA ${identifier(schema)} TO ${identifier(admin)}; GRANT ALL ON ALL SEQUENCES IN SCHEMA ${identifier(schema)} TO ${identifier(admin)}`);
    for (const user of Object.keys(values.users ?? {})) {
      await pg.exec(`REVOKE ${identifier(admin)}, ${identifier(reader)} FROM ${identifier(user)}`);
      if ((settings.roles?.admin ?? []).includes(user)) {
        await pg.exec(`GRANT ${identifier(admin)} TO ${identifier(user)}; ALTER DEFAULT PRIVILEGES FOR ROLE ${identifier(user)} IN SCHEMA ${identifier(schema)} GRANT SELECT ON TABLES TO ${identifier(reader)}; ALTER DEFAULT PRIVILEGES FOR ROLE ${identifier(user)} IN SCHEMA ${identifier(schema)} GRANT ALL ON TABLES TO ${identifier(admin)}; ALTER DEFAULT PRIVILEGES FOR ROLE ${identifier(user)} IN SCHEMA ${identifier(schema)} GRANT ALL ON SEQUENCES TO ${identifier(admin)}`);
      } else if ((settings.roles?.readonly ?? []).includes(user)) await pg.exec(`GRANT ${identifier(reader)} TO ${identifier(user)}`);
    }
  }
  await archiveWrites.get(cluster)?.();
  });
}

// Idle databases are closed. Each open PGlite takes about 100 MB of the tab
// (C1-STATUS.md, memory), and a course tenant collects several Postgres
// applications and restored copies. A database nobody used for
// IDLE_CLOSE_MS, with no statement running, no open transaction and no
// table a psql session locked, is dumped and closed like `\q` does
// (parkDatabase); its table counts stay in the facts and the next
// statement reopens it from the dump.
export const IDLE_CLOSE_MS = 60_000;
const REOPEN = Symbol('reopen');
const lastUse = new Map<string, number>();
const inflight = new Map<string, number>();
async function use<T>(cluster: string, run: () => Promise<T>): Promise<T> {
  inflight.set(cluster, (inflight.get(cluster) ?? 0) + 1);
  lastUse.set(cluster, Date.now());
  try { return await run(); } finally {
    inflight.set(cluster, (inflight.get(cluster) ?? 1) - 1);
    lastUse.set(cluster, Date.now());
  }
}
/** Closes the databases idle for idleMs; returns the clusters it closed. */
export async function closeIdleDatabases(now = Date.now(), idleMs = IDLE_CLOSE_MS): Promise<string[]> {
  const closed: string[] = [];
  for (const cluster of [...dbs.keys()]) {
    if ((inflight.get(cluster) ?? 0) > 0 || now - (lastUse.get(cluster) ?? 0) < idleMs || sessionLocks.has(cluster)) continue;
    if (await databaseTransactionOpen(cluster)) continue;
    if ((inflight.get(cluster) ?? 0) > 0) continue;
    await parkDatabase(cluster);
    closed.push(cluster);
  }
  return closed;
}
const idleSweep = setInterval(() => { void closeIdleDatabases().catch(() => {}); }, 15_000);
(idleSweep as { unref?: () => void }).unref?.();

/** The database of a cluster, created or restored lazily on first use. */
export function databaseFor(cluster: string): Promise<PGlite> {
  lastUse.set(cluster, Date.now());
  let db = dbs.get(cluster);
  if (!db) {
    db = import('@electric-sql/pglite').then(async ({ PGlite }) => {
      const archive = saved.get(cluster);
      const id = ++instances;
      note(`open ${cluster} #${id} from ${archive ? `archive ${archive.size} B` : 'nothing (new database)'}`);
      const pg = await PGlite.create({ ...await pgliteOptions(), ...(archive ? { loadDataDir: archive } : {}) });
      note(`opened ${cluster} #${id}`);
      saved.delete(cluster);
      await pg.exec(`CREATE ROLE app LOGIN; CREATE DATABASE app OWNER app;`).catch(() => {});
      // PGlite tracks the backend's BEGIN/COMMIT/ROLLBACK command tags through
      // isInTransaction() (including START TRANSACTION and statement batches). WAL position detects writes even in SELECT functions
      // and EXPLAIN ANALYZE; SQL text cannot reliably classify those operations.
      const exec = pg.exec.bind(pg);
      const query = pg.query.bind(pg);
      rawExec.set(cluster, exec);
      rawQuery.set(cluster, query);
      // PGlite's isInTransaction() only follows the BEGIN/COMMIT/ROLLBACK
      // command tags, so START TRANSACTION escapes it. A probe run outside a
      // block gets its own transaction without an xid; inside an open block
      // that wrote anything, pg_current_xact_id_if_assigned() is set
      // (PostgreSQL docs 9.28). A block that only read has nothing to hide
      // from a backup. An aborted block rejects the probe: it is open.
      const inTransaction = async () => {
        if (pg.isInTransaction()) return true;
        try {
          return (await query<{ open: boolean }>('SELECT pg_current_xact_id_if_assigned() IS NOT NULL AS open')).rows[0].open;
        } catch { return true; }
      };
      txOpen.set(cluster, inTransaction);
      const walPosition = async () => (await query<{ lsn: string }>('SELECT pg_current_wal_insert_lsn()::text AS lsn')).rows[0].lsn;
      let archivedLSN = await walPosition();
      const changed = async () => {
        if (await inTransaction()) return;
        const lsn = await walPosition();
        if (lsn === archivedLSN) return;
        archivedLSN = lsn;
        for (const observe of observers) await observe(cluster, Date.now());
      };
      archiveWrites.set(cluster, changed);
      // PGlite starts Postgres with search_path=pg_catalog on its command line
      // (its bootstrap needs it) and sets the session to public afterwards, so
      // RESET search_path (or RESET ALL, or SET … TO DEFAULT) goes back to
      // pg_catalog: the next CREATE TABLE of a lab or a learner lands in the
      // system catalog, invisible to the facts and to backups (after the
      // failover lab's setup, module 7's orders table did). The session keeps
      // PostgreSQL's own default instead.
      const keepSearchPath = async (sql: string) => {
        if (/\breset\s+(search_path|all)\b|\bsearch_path\s*(to|=)\s*default\b/i.test(sql)) await exec('SET search_path TO "$user", public').catch(() => {});
      };
      // A caller that took this instance before it was closed for idleness
      // (closeIdleDatabases) runs its statement on the reopened database.
      pg.exec = (sql, options) => use(cluster, async () => {
        const result = await withStateMutation(async () => {
          if (pg.closed) return REOPEN;
          const result = await exec(sql, options); await keepSearchPath(sql); await changed(); return result;
        });
        if (result === REOPEN) note(`exec on a closed instance of ${cluster}: reopened`);
        return result === REOPEN ? (await databaseFor(cluster)).exec(sql, options) : result;
      });
      pg.query = ((...args: Parameters<PGlite['query']>) => use(cluster, async () => {
        const result = await withStateMutation(async () => {
          if (pg.closed) return REOPEN;
          const result = await query(...args); await keepSearchPath(String(args[0])); await changed(); return result;
        });
        return result === REOPEN ? (await databaseFor(cluster)).query(...args) : result;
      })) as PGlite['query'];
      // Managed psql sessions (shell.ts) run each statement in a transaction
      // with the user's role; the backup observer must see those writes too.
      const transaction = pg.transaction.bind(pg);
      pg.transaction = ((...args: Parameters<PGlite['transaction']>) => use(cluster, async () => {
        const result = await withStateMutation(async () => {
          if (pg.closed) return REOPEN;
          const result = await transaction(...args); await changed(); return result;
        });
        return result === REOPEN ? (await databaseFor(cluster)).transaction(...args) : result;
      })) as PGlite['transaction'];
      return pg;
    });
    dbs.set(cluster, db);
  }
  return db;
}

export async function databaseTransactionOpen(cluster: string): Promise<boolean> {
  const db = dbs.get(cluster);
  if (!db) return false;
  await db;
  return txOpen.get(cluster)!();
}

/** Internal read-only inspection while the caller holds the state barrier. */
export async function inspectDatabase<T>(cluster: string, sql: string) {
  await databaseFor(cluster);
  return rawQuery.get(cluster)!<T>(sql);
}

async function compressParked(cluster: string, tar: Blob): Promise<void> {
  try {
    const gz = await new Response(tar.stream().pipeThrough(new CompressionStream('gzip'))).blob();
    if (saved.get(cluster) === tar) saved.set(cluster, gz);
  } catch { /* the tar stays: PGlite loads either */ }
}

/** Close an unused database after rollback, retaining its compressed data and facts. */
export function parkDatabase(cluster: string): Promise<void> {
  return withStateMutation(async () => {
    const promise = dbs.get(cluster);
    if (!promise) return;
    const pg = await promise;
    note(`park ${cluster}`);
    // The raw method avoids recursively acquiring the mutation barrier.
    await rawExec.get(cluster)!('ROLLBACK;');
    savedCounts.set(cluster, (await sqlFacts())[cluster] ?? {});
    // The tar as it is: compressing 30 MB under load took minutes, and every
    // database write and checkpoint waited behind the barrier meanwhile. It is
    // compressed afterwards, outside the barrier, if it is still parked then.
    const tar = await pg.dumpDataDir('none');
    saved.set(cluster, tar);
    void compressParked(cluster, tar);
    note(`parked ${cluster} (${tar.size} B)`);
    dbs.delete(cluster);
    rawExec.delete(cluster); rawQuery.delete(cluster); txOpen.delete(cluster); archiveWrites.delete(cluster);
    await pg.close();
    // Parking keeps the data as it is, so observers of a closed (replaced or
    // dropped) database are not told: the WAL archive keeps its in-memory
    // baseline, and the next write after `\q` does not replay the archive.
  });
}

/** Application deletion releases the instance; independent backup blobs remain. */
export function dropDatabase(cluster: string): Promise<void> {
  return withStateMutation(async () => {
    const promise = dbs.get(cluster);
    note(`drop ${cluster} (${promise ? 'open' : 'not open'})`);
    dbs.delete(cluster); rawExec.delete(cluster); rawQuery.delete(cluster); txOpen.delete(cluster); archiveWrites.delete(cluster); saved.delete(cluster); savedCounts.delete(cluster);
    if (promise) await (await promise).close();
    for (const closed of closeObservers) closed(cluster);
  });
}

/** Tables and their row counts in every database opened so far, by "<namespace>/<cluster>" (the lab facts). */
export async function sqlFacts(): Promise<Record<string, Record<string, number>>> {
  const out: Record<string, Record<string, number>> = Object.fromEntries(savedCounts);
  const listing = `facts: open ${[...dbs.keys()].join(',') || 'none'}; parked ${[...saved.keys()].join(',') || 'none'}`;
  if (listing !== lastListing) { note(listing); lastListing = listing; }
  for (const [key, p] of dbs) {
    const db = await p.catch(() => undefined);
    if (!db) continue;
    const tables = await rawQuery.get(key)!<{ s: string; t: string }>(`SELECT n.nspname AS s, c.relname AS t FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema')`).catch(() => ({ rows: [] as { s: string; t: string }[] }));
    const counts: Record<string, number> = {};
    for (const { s, t } of tables.rows) {
      const r = await rawQuery.get(key)!<{ n: number }>(`SELECT count(*)::int AS n FROM "${s.replace(/"/g, '""')}"."${t.replace(/"/g, '""')}"`).catch(() => ({ rows: [{ n: 0 }] }));
      counts[s === 'public' ? t : `${s}.${t}`] = Number(r.rows[0]?.n ?? 0);
    }
    out[key] = counts;
  }
  return out;
}

/** int2, int4, int8, oid, float4, float8, numeric */
const NUMERIC = new Set([21, 23, 20, 26, 700, 701, 1700]);

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().replace('T', ' ').replace(/\.\d+Z$/, '+00');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** One result in psql's aligned format, with the row count footer. */
export function formatResult(fields: { name: string; dataTypeID?: number }[], rows: Record<string, unknown>[], command?: string, affected?: number): string {
  if (!fields.length) {
    if (!command) return '';
    if (command === 'INSERT') return `INSERT 0 ${affected ?? 0}\n`;
    if (/^(UPDATE|DELETE|SELECT|MOVE|FETCH|COPY)$/.test(command)) return `${command} ${affected ?? 0}\n`;
    return `${command}\n`;
  }
  const names = fields.map((f) => f.name);
  const data = rows.map((r) => names.map((n) => cell(r[n])));
  const width = names.map((n, i) => Math.max(n.length, ...data.map((d) => d[i].length)));
  const center = (s: string, w: number) => {
    const left = Math.floor((w - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(w - s.length - left);
  };
  const lines = [
    ' ' + names.map((n, i) => center(n, width[i])).join(' | ') + ' ',
    width.map((w) => '-'.repeat(w + 2)).join('+'),
    // Numbers are right-aligned, as psql does.
    ...data.map((d) => ' ' + d.map((c, i) => (NUMERIC.has(fields[i].dataTypeID ?? 0) ? c.padStart(width[i]) : c.padEnd(width[i]))).join(' | ').replace(/\s+$/, '')),
    `(${rows.length} ${rows.length === 1 ? 'row' : 'rows'})`,
  ];
  return lines.join('\n') + '\n\n';
}

const META: Record<string, string> = {
  '\\dt': `SELECT n.nspname AS "Schema", c.relname AS "Name", 'table' AS "Type", pg_get_userbyid(c.relowner) AS "Owner" FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r' AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2`,
  '\\l': `SELECT datname AS "Name", pg_get_userbyid(datdba) AS "Owner", pg_encoding_to_char(encoding) AS "Encoding" FROM pg_database ORDER BY 1`,
  '\\du': `SELECT rolname AS "Role name", CASE WHEN rolsuper THEN 'Superuser' ELSE '' END AS "Attributes" FROM pg_roles WHERE rolname !~ '^pg_' ORDER BY 1`,
};

export interface PsqlSession {
  prompt(): string;
  /** Runs one input line; returns the output and whether the session ended. */
  line(input: string): Promise<{ out: string; quit: boolean }>;
  /** Ctrl+C at the prompt: psql clears the query buffer and prompts anew (src/bin/psql/mainloop.c). */
  cancel(): void;
}

/**
 * The statements of a query buffer, each with its semicolon, as psql's lexer
 * (src/bin/psql/psqlscan.l) cuts them: a semicolon inside quotes, a dollar
 * quote or a comment does not end a statement. psql sends each statement on
 * its own, so `LOCK TABLE t; SELECT 1;` fails the first and runs the second.
 */
export function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let start = 0;
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === "'" || c === '"') {
      const end = sql.indexOf(c, i + 1);
      i = end < 0 ? sql.length : end + 1;
      continue;
    }
    if (c === '-' && sql[i + 1] === '-') { const end = sql.indexOf('\n', i); i = end < 0 ? sql.length : end; continue; }
    if (c === '/' && sql[i + 1] === '*') { const end = sql.indexOf('*/', i + 2); i = end < 0 ? sql.length : end + 2; continue; }
    if (c === '$') {
      const tag = /^\$[A-Za-z_]*\$/.exec(sql.slice(i));
      if (tag) { const end = sql.indexOf(tag[0], i + tag[0].length); i = end < 0 ? sql.length : end + tag[0].length; continue; }
    }
    if (c === ';') {
      const stmt = sql.slice(start, i + 1);
      if (stmt.replace(/--.*$/gm, '').trim() !== ';') out.push(stmt.replace(/^\s*\n/, ''));
      start = i + 1;
    }
    i++;
  }
  const rest = sql.slice(start);
  if (rest.trim()) out.push(rest);
  return out;
}

/**
 * Dates and times as PostgreSQL prints them (with the microseconds of now()),
 * not through a JavaScript Date, which keeps milliseconds only:
 * date, timestamp, timestamptz, time, timetz.
 */
const RAW_TIMES = { parsers: Object.fromEntries([1082, 1114, 1184, 1083, 1266].map((oid) => [oid, (v: string) => v])) };

/** The schema of the PGlite that stands for a database: app and postgres are PGlite's own public schema. */
export const schemaOf = (dbname: string): string => (['app', 'postgres'].includes(dbname) ? 'public' : `db_${dbname}`);

/**
 * A psql session. `managed` runs each statement as the session's own role (SET ROLE) in the schema of
 * its database: every user but the owner app and the superuser postgres signs in this way, so a user of
 * the application gets the rights PostgreSQL would give it in that database.
 */
export function psqlSession(cluster: string, user: string, dbname: string, host: string, managed = false): PsqlSession {
  let buffer = '';
  const meta = async (t: string): Promise<{ out: string; quit: boolean }> => {
    const [cmd] = t.split(/\s+/);
    if (cmd === '\\q') { sessionLocks.delete(cluster); await parkDatabase(cluster); return { out: '', quit: true }; }
    if (cmd === '\\conninfo') return { out: `You are connected to database "${dbname}" as user "${user}" on host "${host}" at port "5432".\n`, quit: false };
    if (cmd === '\\?') return { out: 'General\n  \\q                     quit psql\n  \\conninfo              information about the current connection\nInformational\n  \\dt                    list tables\n  \\l                     list databases\n  \\du                    list roles\n', quit: false };
    // \r resets the query buffer (psql's «Query buffer reset (cleared).»).
    if (cmd === '\\r') { buffer = ''; return { out: 'Query buffer reset (cleared).\n', quit: false }; }
    const sql = META[cmd];
    if (!sql) return { out: `invalid command ${cmd}\nTry \\? for help.\n`, quit: false };
    const db = await databaseFor(cluster);
    const r = await db.query<Record<string, unknown>>(sql);
    // One PGlite holds every database of the cluster: the owner's database app is PGlite's own
    // (schema public), and each database of the application's \`databases\` is the schema db_<name>.
    // A session lists the tables of its own database only, under the schema name psql would show.
    if (cmd === '\\dt') {
      const own = schemaOf(dbname);
      const rows = r.rows.filter((row) => row.Schema === own || (own === 'public' && !/^db_/.test(String(row.Schema))))
        .map((row) => ({ ...row, Schema: row.Schema === own ? 'public' : row.Schema }));
      if (!rows.length) return { out: 'Did not find any tables.\n', quit: false };
      return { out: formatResult(r.fields, rows), quit: false };
    }
    // CloudNativePG's bootstrap creates the database app owned by app next to postgres and the templates.
    if (cmd === '\\l' && !r.rows.some((row) => row.Name === 'app')) {
      const encoding = r.rows[0]?.Encoding ?? 'UTF8';
      const rows = [...r.rows, { Name: 'app', Owner: 'app', Encoding: encoding }].sort((a, b) => String(a.Name).localeCompare(String(b.Name)));
      return { out: formatResult(r.fields, rows), quit: false };
    }
    return { out: formatResult(r.fields, r.rows), quit: false };
  };
  const statement = async (sql: string): Promise<string> => {
    const show = /^\s*show\s+"?([a-z_.]+)"?\s*;\s*$/i.exec(sql);
    const shown = show ? serverSetting?.(cluster, show[1].toLowerCase()) : undefined;
    if (show && shown !== undefined) return formatResult([{ name: show[1].toLowerCase() }], [{ [show[1].toLowerCase()]: shown }]);
    const db = await databaseFor(cluster);
    // PostgreSQL storage/smgr/md.c mdextend: a write that needs a new block on a full volume.
    if (fullCheck?.(cluster) && /^\s*(insert|update|create|copy|alter)\b/im.test(sql)) return 'ERROR:  could not extend file "base/16384/16385": No space left on device\nHINT:  Check free disk space.\n';
    const lock = /^\s*lock\s+(?:table\s+)?(?:only\s+)?(?:"?[\w]+"?\.)?"?(\w+)"?/i.exec(sql);
    if (lock) {
      // LockTableCommand calls RequireTransactionBlock (src/backend/commands/lockcmds.c):
      // outside BEGIN … COMMIT the lock would be released at once, so PostgreSQL refuses.
      if (!await databaseTransactionOpen(cluster)) return 'ERROR:  LOCK TABLE can only be used in transaction blocks\n';
      const set = sessionLocks.get(cluster) ?? new Set<string>(); set.add(lock[1].toLowerCase()); sessionLocks.set(cluster, set);
    }
    if (/^\s*(commit|rollback|end|abort)\b/im.test(sql)) sessionLocks.delete(cluster);
    try {
      // A managed user runs in its database's schema with its own role. The SET and RESET go
      // around each statement in one query string rather than in a transaction of their own,
      // so that BEGIN … LOCK TABLE … COMMIT typed over several lines keeps the transaction
      // open between them (a forgotten transaction of module 12); on an error the string's
      // implicit transaction, or the learner's ROLLBACK, undoes the SET.
      // COMMIT and ROLLBACK go alone: in an aborted transaction a SET before them would fail and keep it open.
      // In a database of the application, the schema public the learner names is that database's
      // schema; errors name it back as public.
      const schema = schemaOf(dbname);
      const text = schema === 'public' ? sql : sql.replace(/\bpublic\s*\./gi, `${schema}.`);
      const results = managed && !/^\s*(commit|rollback|end|abort)\b/i.test(sql)
        ? (await db.exec(`SET search_path TO ${identifier(schema)}; SET ROLE ${identifier(user)};\n${text}\nRESET ROLE; RESET search_path;`, RAW_TIMES)).slice(2, -2)
        : await db.exec(text, RAW_TIMES);
      return results.map((r) => formatResult(r.fields, r.rows as Record<string, unknown>[], commandOf(sql, r.fields.length), r.affectedRows)).join('');
    } catch (e) {
      const schema = schemaOf(dbname);
      const message = schema === 'public' ? (e as Error).message : (e as Error).message.split(`${schema}.`).join('public.').split(`schema "${schema}"`).join('schema "public"');
      return `ERROR:  ${message}\n`;
    }
  };
  /** psql's %x in its default PROMPT1 '%/%R%x%# ': `*` while a transaction block is open (src/bin/psql/prompt.c). */
  let inTx = false;
  const afterLine = async <T,>(r: T): Promise<T> => { inTx = await databaseTransactionOpen(cluster).catch(() => false); return r; };
  return {
    prompt: () => `${dbname}${buffer ? '-' : '='}${inTx ? '*' : ''}> `,
    cancel: () => { buffer = ''; },
    async line(input) {
      const t = input.trim();
      // psql runs a backslash command on any prompt, with or without a query in its buffer: \q quits.
      if (t.startsWith('\\')) return meta(t);
      buffer += (buffer ? '\n' : '') + input;
      if (!/;\s*$/.test(buffer)) return { out: '', quit: false };
      const sql = buffer;
      buffer = '';
      let out = '';
      for (const one of splitStatements(sql)) out += await statement(one);
      return afterLine({ out, quit: false });
    },
  };
}

function commandOf(sql: string, fields: number): string | undefined {
  if (fields) return undefined;
  const m = /^\s*(create|drop|alter)\s+(\w+)|^\s*(\w+)/i.exec(sql.replace(/^\s*--.*$/gm, ''));
  if (!m) return undefined;
  // PostgreSQL's command tag of LOCK is «LOCK TABLE» (src/backend/tcop/cmdtaglist.h).
  if (m[3] && /^lock$/i.test(m[3])) return 'LOCK TABLE';
  return (m[1] ? `${m[1]} ${m[2]}` : m[3]).toUpperCase();
}
