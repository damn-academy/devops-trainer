import { bi, t } from '../../../core/i18n';
import type { Kube, Obj } from '../client';
import { registerCommand } from '../ext';
import { raiseLoad, samplePods, metricSeries, setWaiting } from './metrics';
import { emitActivity, emitPostgresRecord } from './logs';
import { configurePostgres, databaseFor, databaseTransactionOpen, identifier, lockHolderPid, serverSettingOf, tableLocked } from '../psql';
import { requestHttp } from '../net/curl';
/** The statement each load client sends; PostgreSQL logs it (log_statement = mod) when it starts, before it waits for a lock. */
export const LOAD_STATEMENT = 'INSERT INTO load_requests VALUES (now());';
/** A statement a backend sent in this round, as the server logs it. */
export interface LoggedStatement { pid: number; at: Date }
/**
 * A lock-wait report of a backend (PostgreSQL 18 src/backend/storage/lmgr/proc.c
 * ProcSleep with log_lock_waits = on): «still waiting» once the wait passes
 * deadlock_timeout (1s by default; neither CloudNativePG 1.30 nor the Cozystack
 * chart change it), and «acquired» when the lock is granted after such a report.
 */
export interface LockWait { pid: number; at: Date; ms: number; kind: 'waiting' | 'acquired' }
/** deadlock_timeout of PostgreSQL 18 (src/backend/utils/misc/guc_tables.c), in ms. */
export const DEADLOCK_TIMEOUT = 1000;
/** The values of a Postgres application that decide what its server logs (Cozystack v1.8.0 db.yaml passes postgresql.parameters through). */
export interface LogSettings { statements: boolean; lockWaits: boolean; holder?: number; relation?: string; queue?: () => number[] }
const on = (v: unknown) => ['on', 'true', 'yes', '1'].includes(String(v ?? '').toLowerCase());
/** log_statement = mod or all logs an INSERT; log_lock_waits logs lock waits (both off by default in PostgreSQL 18). */
export function logSettings(parameters: Record<string, unknown> | undefined): LogSettings {
  return { statements: ['mod', 'all'].includes(String(parameters?.log_statement ?? 'none').toLowerCase()), lockWaits: on(parameters?.log_lock_waits) };
}
const millis = (ms: number, pid: number) => `${Math.floor(ms)}.${String((pid * 37) % 1000).padStart(3, '0')}`;
/** The CNPG record of a lock-wait report, with the statement in `query` (LOG passes log_min_error_statement = ERROR, elog.c is_log_level_output). */
export function lockWaitRecord(w: LockWait, holder: number, relation: string, queue: number[]): { message: string; detail?: string; query: string } {
  const what = `RowExclusiveLock on ${relation} after ${millis(w.ms, w.pid)} ms`;
  if (w.kind === 'acquired') return { message: `process ${w.pid} acquired ${what}`, query: LOAD_STATEMENT };
  return { message: `process ${w.pid} still waiting for ${what}`, detail: `Process holding the lock: ${holder}. Wait queue: ${queue.join(', ')}.`, query: LOAD_STATEMENT };
}

/**
 * One acknowledged round of SQL: unavailable primaries never receive writes.
 * `write` runs the round's SQL; `logged` then names the backends whose
 * statements started in the round (one line each, with its process_id).
 */
export async function postgresLoadBatch(client: Kube, ns: string, app: string, write: (sql: string) => Promise<unknown>, logged: () => LoggedStatement[] = () => [{ pid: 28, at: new Date() }], settings: LogSettings = { statements: true, lockWaits: false }, waits: () => LockWait[] = () => []): Promise<boolean> {
  const cluster = await client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/${app}`);
  const primary = cluster?.status?.currentPrimary;
  if (!primary) return false;
  const pod = await client.getOr(`/api/v1/namespaces/${ns}/pods/${primary}`);
  if (!pod || pod.metadata.deletionTimestamp || !(pod.status?.conditions ?? []).some((c: Record<string, unknown>) => c.type === 'Ready' && c.status === 'True')) return false;
  await write(LOAD_STATEMENT);
  if (settings.statements) for (const l of logged()) emitActivity(ns, primary, 'postgres', 'postgres', { query: LOAD_STATEMENT, at: l.at, pid: l.pid });
  if (settings.lockWaits) {
    const queue = settings.queue?.() ?? [];
    for (const w of waits()) emitPostgresRecord(ns, primary, w.at, w.pid, lockWaitRecord(w, settings.holder ?? 0, settings.relation ?? 'relation 16385 of database 16384', queue));
  }
  return true;
}

/**
 * The clients of `load postgres`: each has its own connection (backend pid)
 * and sends LOAD_STATEMENT on its own schedule, so that all of them together
 * send at most ten statements a second. A client whose statement meets a
 * table lock waits: its statement is logged when it starts, and it sends
 * nothing more until the lock goes; then every waiting statement completes.
 */
export class LoadClients {
  readonly interval: number;
  private last: number;
  private readonly t0: number;
  /** Clients whose statement waits for the lock. */
  readonly waiting = new Set<number>();
  /** When each waiting client's statement began to wait, and whether its «still waiting» report is out. */
  private readonly since = new Map<number, { at: number; reported: boolean }>();
  /** The backends waiting now, in the order they queued (the «Wait queue» of a lock-wait report). */
  queue(): number[] { return [...this.since.keys()].map((c) => this.firstPid + c); }
  constructor(readonly clients: number, start = Date.now(), readonly firstPid = 4100) {
    this.interval = Math.max(1000, clients * 100);
    this.t0 = start;
    this.last = start - 1;
  }
  /** The clients whose statement is due in (last round, now], with when. */
  due(now: number): { client: number; at: number }[] {
    const out: { client: number; at: number }[] = [];
    for (let i = 0; i < this.clients; i++) {
      const phase = this.t0 + (i * this.interval) / this.clients;
      for (let k = Math.max(0, Math.ceil((this.last + 1 - phase) / this.interval)), at = phase + k * this.interval; at <= now; k++, at = phase + k * this.interval) out.push({ client: i, at });
    }
    this.last = now;
    return out.sort((a, b) => a.at - b.at);
  }
  /** One round at `now`: the rows written (0 while the table is locked) and the statements the server logs. */
  round(now: number, locked: boolean): { rows: number; logged: LoggedStatement[]; waits: LockWait[] } {
    const logged: LoggedStatement[] = [];
    const waits: LockWait[] = [];
    let rows = 0;
    if (!locked) {
      rows += this.waiting.size; this.waiting.clear();
      for (const [c, w] of this.since) if (w.reported) waits.push({ pid: this.firstPid + c, at: new Date(now), ms: now - w.at, kind: 'acquired' });
      this.since.clear();
    }
    for (const d of this.due(now)) {
      if (this.waiting.has(d.client)) continue;
      logged.push({ pid: this.firstPid + d.client, at: new Date(d.at) });
      if (locked) { this.waiting.add(d.client); this.since.set(d.client, { at: d.at, reported: false }); } else rows++;
    }
    for (const [c, w] of this.since) if (!w.reported && now - w.at >= DEADLOCK_TIMEOUT) {
      w.reported = true;
      waits.push({ pid: this.firstPid + c, at: new Date(w.at + DEADLOCK_TIMEOUT), ms: DEADLOCK_TIMEOUT, kind: 'waiting' });
    }
    waits.sort((a, b) => a.at.getTime() - b.at.getTime());
    return { rows, logged, waits };
  }
}
/**
 * The table load_requests the clients of `load postgres` write into, in the database `dbname` of the
 * cluster `key`. One PGlite serves every session of the cluster: while a psql session keeps a transaction
 * open (a lock that should jam the load), the load must not commit it with a BEGIN … COMMIT of its own, or
 * the lock goes and the clients write (personas 24.12.2026, exam task 8). The table then exists already, or
 * is created inside that transaction.
 */
export async function prepareLoadTable(key: string, values: Obj, dbname: string, exists: boolean): Promise<void> {
  const declared = Object.keys(values.databases ?? {});
  const table = dbname === 'app' ? 'load_requests' : `${identifier(`db_${dbname}`)}.load_requests`;
  const open = await databaseTransactionOpen(key);
  if (!open && dbname !== 'app') await configurePostgres(key, values);
  if (!exists) {
    const create = `CREATE TABLE IF NOT EXISTS ${table} (at timestamptz DEFAULT now());`;
    await (await databaseFor(key)).exec(dbname === 'app' ? create : open ? `SET ROLE ${identifier(`${dbname}_admin`)}; ${create} RESET ROLE;` : `BEGIN; SET LOCAL ROLE ${identifier(`${dbname}_admin`)}; ${create} COMMIT;`);
  }
  // A declared database app: the init script's grants (and its auto-grant event trigger) give the table to app_admin too.
  if (!open && dbname === 'app' && declared.includes('app')) await configurePostgres(key, values);
}
const usage = 'load postgres <app> [-d db] [--clients N] --for 60s [&] | load http <url> --for 60s [&]';
const help = bi('Создать нагрузку', 'Generate load'); // ru-review
registerCommand({ names: ['load'], help: [[usage, t(help)]], async run(ctx, args, io) {
  // `load … &` runs in the background, as a shell job would, so the terminal stays free (e.g. for psql).
  const background = args.at(-1) === '&';
  if (background) args = args.slice(0, -1);
  if (args[0] === '--help') { io.out(`${usage}\n${t(help)}\n`); return 0; }
  const fi = args.indexOf('--for'), duration = /^(\d+)(s|m)$/.exec(fi >= 0 ? args[fi + 1] ?? '' : '60s');
  if (!duration || !['postgres', 'http'].includes(args[0]) || !args[1]) { io.err(`${t(bi('Использование', 'Usage'))}: ${usage}\n`); return 2; } // ru-review
  const ms = Number(duration[1]) * (duration[2] === 'm' ? 60000 : 1000);
  if (ms <= 0 || ms > 3600000) { io.err(t(bi('load: длительность от 1s до 60m\n', 'load: duration must be between 1s and 60m\n'))); return 2; } // ru-review
  let ns = ctx.identity().groups.find((g) => /^tenant-.*-(super-admin|admin|view|use)$/.test(g))?.replace(/-(super-admin|admin|view|use)$/, '') ?? 'tenant-academy';
  if (args.includes('-n')) ns = args[args.indexOf('-n') + 1];
  const ci = args.indexOf('--clients');
  const clients = ci >= 0 ? Number(args[ci + 1]) : 1;
  if (!Number.isInteger(clients) || clients < 1 || clients > 1000) { io.err(t(bi('load: число клиентов от 1 до 1000\n', 'load: clients must be between 1 and 1000\n'))); return 2; } // ru-review
  /** The load's clients wait for a lock a psql session holds on load_requests: no rows, no CPU, waiting backends instead. */
  let blocked = false;
  let app = '', dbname = '', perform: () => Promise<boolean>;
  if (args[0] === 'postgres') {
    if (!await ctx.allowed({ verb: 'get', group: 'apps.cozystack.io', resource: 'postgreses', namespace: ns, name: args[1] })) { io.err(t(bi('load: доступ запрещён\n', 'load: forbidden\n'))); return 1; } // ru-review
    const cluster = await ctx.tab.client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/postgres-${args[1]}`);
    if (!cluster) { io.err(`${t(bi('load: Postgres не найден', 'load: Postgres not found'))}: ${args[1]}\n`); return 1; } // ru-review
    app = `postgres-${args[1]}`;
    // Cozystack v1.8.0 packages/apps/postgres/values.yaml: max_connections 100 unless postgresql.parameters raises it.
    const values = (await ctx.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${app}`))?.spec?.values ?? {};
    // The server refuses by the value its running instances loaded: a changed max_connections counts after the restart (cnpg.ts).
    const maxConnections = Number(serverSettingOf(`${ns}/${app}`, 'max_connections') ?? values.postgresql?.parameters?.max_connections ?? 100);
    if (clients > maxConnections) { io.err(`load: FATAL:  sorry, too many clients already (max_connections = ${maxConnections})\n`); return 1; }
    // The database the clients write into: --dbname, else the one that already has a table load_requests, else
    // the application's database of the same name, else its only one, else the owner's database `app` (Cozystack
    // v1.8.0 init-script.yaml: a declared database belongs to <db>_admin, whose members create tables in it; the
    // emulator keeps it in schema db_<db>).
    const declared = Object.keys(values.databases ?? {});
    const di = Math.max(args.indexOf('-d'), args.indexOf('--dbname'));
    const existing = await (await databaseFor(`${ns}/${app}`)).query<{ s: string }>("SELECT schemaname AS s FROM pg_tables WHERE tablename = 'load_requests' ORDER BY schemaname").then((r) => r.rows.map((x) => x.s)).catch(() => [] as string[]);
    const has = (db: string) => existing.includes(db === 'app' ? 'public' : `db_${db}`);
    dbname = di >= 0 ? args[di + 1] ?? '' : [...declared, 'app'].find(has) ?? (declared.includes(args[1]) ? args[1] : declared.length === 1 ? declared[0] : 'app');
    if (dbname !== 'app' && !declared.includes(dbname)) { io.err(`load: FATAL:  database "${dbname}" does not exist\n`); return 1; }
    const key = `${ns}/${app}`;
    const table = dbname === 'app' ? 'load_requests' : `${identifier(`db_${dbname}`)}.load_requests`;
    await prepareLoadTable(key, values, dbname, has(dbname));
    const pool = new LoadClients(clients);
    let logged: LoggedStatement[] = [];
    let waits: LockWait[] = [];
    const settings: LogSettings = { ...logSettings(values.postgresql?.parameters), queue: () => pool.queue() };
    perform = () => postgresLoadBatch(ctx.tab.client, ns, app, async () => {
      blocked = await tableLocked(key, 'load_requests');
      const r = pool.round(Date.now(), blocked);
      logged = r.logged; waits = r.waits;
      if (settings.lockWaits && waits.length && !settings.relation) {
        // The OIDs PostgreSQL names in a lock tag (lmgr.c DescribeLockTag): the table's and its database's.
        const ids = await (await databaseFor(key)).query<{ rel: number; db: number }>(`SELECT '${table}'::regclass::oid::int AS rel, (SELECT oid::int FROM pg_database WHERE datname = ${dbname === 'app' ? 'current_database()' : `'${dbname}'`}) AS db`).catch(() => undefined);
        const row = ids?.rows[0];
        settings.relation = `relation ${row?.rel ?? 16385} of database ${row?.db ?? 16384}`;
        settings.holder = lockHolderPid(key);
      }
      // cnpg_backends_waiting_total: the backends whose statement waits for the lock.
      setWaiting(ns, app, pool.waiting.size);
      if (!r.rows) return;
      const db = await databaseFor(key);
      await db.exec(`INSERT INTO ${table} SELECT now() FROM generate_series(1, ${r.rows});`);
    }, () => logged, settings, () => waits);
  } else {
    perform = async () => {
      const r = await requestHttp(args[1], { who: ctx.identity().id });
      const match = /pod ([^/]+)\/(.+)/.exec(r.from);
      if (match) { ns = match[1]; app = metricSeries().find((m) => m.ns === ns && m.pod === match[2])?.app ?? match[2].replace(/-[a-z0-9]+-[a-z0-9]+$/, '').replace(/-\d+$/, ''); }
      return true;
    };
  }
  try {
    // The first round connects and prepares the table, which takes a while on a busy platform: say so before it
    // (personas 24.12.2026: `load … &` stayed silent for some 40 seconds and read as a hung terminal).
    io.out(`${t(bi('load: подключаемся к', 'load: connecting to'))} ${args[1]}…\n`); // ru-review
    if (!await perform()) { io.err(t(bi('load: Postgres недоступен\n', 'load: Postgres is unavailable\n'))); return 1; } // ru-review
    let unavailable = false;
    let wasBlocked = blocked;
    const started = Date.now(), until = started + ms;
    if (app && !blocked) raiseLoad(ns, app, ms, started);
    samplePods((await ctx.tab.client.get('/api/v1/pods')).items ?? [], started);
    io.out(`${background ? '[1] ' : ''}${t(bi('Нагрузка запущена', 'Load started'))}: ${args[1]} (${ms / 1000}s${clients > 1 ? `, ${clients} ${t(bi('клиентов', 'clients'))}` : ''})${dbname ? `, ${t(bi('таблица load_requests базы', 'table load_requests of database'))} ${dbname}` : ''}\n`); // ru-review
    const w = background ? { ...io, out: () => {}, err: () => {}, signal: new AbortController().signal } : io;
    const job = async (): Promise<number> => {
      while (!w.signal.aborted && Date.now() < until) {
        await new Promise<void>((resolve) => {
          const done = () => { clearTimeout(timer); w.signal.removeEventListener('abort', done); resolve(); };
          const timer = setTimeout(done, Math.min(1000, until - Date.now()));
          w.signal.addEventListener('abort', done, { once: true });
        });
        if (!w.signal.aborted) {
          const ok = await perform();
          if (!ok && !unavailable) { w.err(t(bi('load: Postgres недоступен, повторяем подключение\n', 'load: Postgres is unavailable, retrying connection\n'))); if (app) raiseLoad(ns, app, 0); } // ru-review
          if (ok && unavailable && app) raiseLoad(ns, app, Math.max(0, until - Date.now()));
          // Waiting clients use no CPU: the load counts only while it writes.
          if (ok && args[0] === 'postgres' && app && blocked !== wasBlocked) raiseLoad(ns, app, blocked ? 0 : Math.max(0, until - Date.now()), Date.now());
          wasBlocked = blocked;
          unavailable = !ok;
        }
      }
      // Include the final boundary so a 60s run satisfies the one-minute rule.
      samplePods((await ctx.tab.client.get('/api/v1/pods')).items ?? [], w.signal.aborted ? Date.now() : until);
      if (app) raiseLoad(ns, app, 0);
      if (args[0] === 'postgres' && app) setWaiting(ns, app, 0);
      return w.signal.aborted ? 130 : 0;
    };
    if (background) { void job().catch(() => { if (app) setWaiting(ns, app, 0); }); return 0; }
    return await job();
  } catch (e) { if (app) setWaiting(ns, app, 0); io.err(`load: ${e instanceof Error ? e.message : String(e)}\n`); return 1; }
} });
