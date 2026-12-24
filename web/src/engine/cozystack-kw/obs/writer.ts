// `writer`: a small client of the C1 labs that keeps writing into a Postgres
// table once a second in the background of the terminal, so a learner can
// change the database or power off its node and see what the application
// sees. Every try opens a new connection through the Service the learner
// named (as an application with connect_timeout=2 would) and inserts one row
// numbered by the try. Committed rows are real rows in the cluster's PGlite;
// a try fails when the Service's instance does not take writes at that moment:
//
//   primary's node powered off     timeout expired (libpq, connect_timeout)
//   primary being replaced          Connection refused (-rw has no pod while the replica is promoted)
//   primary pod being deleted      FATAL:  the database system is shutting down
//   primary pod not Ready yet      FATAL:  the database system is starting up
//   no primary / no such Service   Connection refused / could not translate host name
//   the -ro Service (replicas)     ERROR:  cannot execute INSERT in a read-only transaction
//
// The messages are those of libpq and PostgreSQL 18. The lab facts get every
// run with its timeline (`writer` in CozyFacts).

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../client';
import { accountName, checkPassword, wasManagedAccount } from '../credentials';
import { registerCommand, registerFacts, type CommandCtx } from '../ext';
import type { WriterRun } from '../lab-types';
import { configurePostgres, psqlSession } from '../psql';

const MAX_TRIES = 3000;
const MAX_RUNS = 6;
const runs: WriterRun[] = [];
let active: { run: WriterRun; stop: () => void; lines: string[] } | null = null;

const clock = (ms: number) => new Date(ms).toISOString().slice(11, 19);
const usage = 'writer [-U <user>] <service>.<namespace> [<database>] [<table>] | writer | writer stop';
const help = bi('Писать в Postgres раз в секунду в фоне терминала', 'Write to Postgres once a second in the background of the terminal'); // ru-review

/** The outcome of one try: null when the row is committed, else the client's error line. */
async function tryWrite(ctx: CommandCtx, run: WriterRun, n: number): Promise<{ error: string | null; primary?: string }> {
  const { client } = ctx.tab;
  const svc = await client.getOr(`/api/v1/namespaces/${run.ns}/services/${run.service}`);
  const ip = svc?.spec?.clusterIP ?? '10.96.0.10';
  const refused = `connection to server at "${run.host}" (${ip}), port 5432 failed: Connection refused`;
  if (!svc || svc.metadata?.deletionTimestamp) return { error: `could not translate host name "${run.host}" to address: Name or service not known` };
  const cluster: Obj | undefined = await client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${run.ns}/clusters/${run.cluster}`);
  const primary: string | undefined = cluster?.status?.currentPrimary;
  if (!primary) return { error: refused };
  // CloudNativePG Services: -rw selects the primary, -ro the replicas, -r any instance.
  if (/-ro$/.test(run.service)) return { error: 'ERROR:  cannot execute INSERT in a read-only transaction', primary };
  const pod = await client.getOr(`/api/v1/namespaces/${run.ns}/pods/${primary}`);
  if (!pod) return { error: refused, primary };
  // CloudNativePG relabels a lost primary «unhealthy»: -rw selects no pod until the replica is promoted.
  if (!/-r$/.test(run.service) && pod.metadata.labels?.['cnpg.io/instanceRole'] === 'unhealthy') return { error: refused, primary };
  if (ctx.tab.nodes.failed().includes(pod.spec?.nodeName)) return { error: `connection to server at "${run.host}" (${ip}), port 5432 failed: timeout expired`, primary };
  if (pod.metadata.deletionTimestamp) return { error: `connection to server at "${run.host}" (${ip}), port 5432 failed: FATAL:  the database system is shutting down`, primary };
  const ready = (pod.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
  if (!ready) return { error: `connection to server at "${run.host}" (${ip}), port 5432 failed: FATAL:  the database system is starting up`, primary };
  const session = psqlSession(`${run.ns}/${run.cluster}`, run.user, run.database, run.host, run.managed);
  const r = await session.line(`INSERT INTO ${run.table} (n) VALUES (${n});`);
  if (/^ERROR:/m.test(r.out)) return { error: r.out.trim().split('\n')[0], primary };
  return { error: null, primary };
}

function stopActive(): WriterRun | null {
  if (!active) return null;
  const { run, stop } = active;
  stop();
  active = null;
  return run;
}

const summary = (r: WriterRun) => `tries ${r.tries.length}, ok ${r.ok}, errors ${r.errors}`;

registerCommand({ names: ['writer'], help: [[usage, t(help)]], complete: ['stop'], async run(ctx, args, io, env) {
  if (args[0] === '--help') { io.out(`${usage}\n${t(help)}\n`); return 0; }
  if (args[0] === 'stop') {
    const r = stopActive();
    if (!r) { io.err(t(bi('writer: запись не запущена\n', 'writer: no writer is running\n'))); return 1; } // ru-review
    r.stopped = ctx.record.clock();
    io.out(`${summary(r)}\n`);
    return 0;
  }
  if (!args.length) {
    if (!active) { io.err(`${t(bi('writer: запись не запущена. Использование', 'writer: no writer is running. Usage'))}: ${usage}\n`); return 1; } // ru-review
    io.out(`${active.lines.slice(-10).join('\n')}\n${summary(active.run)}\n`);
    return 0;
  }
  let user = 'app';
  const pos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-U' || args[i] === '--username') user = args[++i] ?? user;
    else if (args[i].startsWith('--username=')) user = args[i].slice(11);
    else pos.push(args[i]);
  }
  const [host, database = user === 'app' ? 'app' : '', table = 'ticks'] = pos;
  if (!host || !database || !/^[a-z_][a-z0-9_]*$/.test(table)) { io.err(`${t(bi('Использование', 'Usage'))}: ${usage}\n`); return 2; } // ru-review
  if (active) { io.err(t(bi('writer: запись уже идёт; остановите её командой writer stop\n', 'writer: a writer is already running; stop it with writer stop\n'))); return 1; } // ru-review
  const [service, nsPart] = host.split('.');
  const ns = nsPart ?? 'tenant-root';
  const svc = await ctx.tab.client.getOr(`/api/v1/namespaces/${ns}/services/${service}`);
  const cluster: string = svc?.spec?.selector?.['cnpg.io/cluster'] ?? service.replace(/-(rw|ro|r)$/, '');
  if (!svc || !(await ctx.tab.client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/${cluster}`))) {
    io.err(`writer: could not translate host name "${host}" to address: Name or service not known\n`);
    return 2;
  }
  const app = cluster.replace(/^postgres-/, '');
  const template = await ctx.tab.client.getOr(`/apis/cozystack.io/v1alpha1/namespaces/${ns}/credentialtemplates/${cluster}.${accountName(user)}`);
  const managed = !!template || wasManagedAccount(ns, cluster, user);
  if (user !== 'app' || managed) {
    const password = env.PGPASSWORD;
    if (password === undefined) { io.err('writer: fe_sendauth: no password supplied (set PGPASSWORD)\n'); return 2; }
    const error = `FATAL:  password authentication failed for user "${user}"`;
    if (!(await checkPassword(ctx.tab.client, { ns, app, kind: 'Postgres', user, password, error }))) { io.err(`writer: ${error}\n`); return 2; }
  }
  const values = (await ctx.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${cluster}`))?.spec?.values ?? {};
  const declared = !!values.databases?.[database];
  if (!declared && !['app', 'postgres'].includes(database)) { io.err(`writer: FATAL:  database "${database}" does not exist\n`); return 2; }
  if (declared) await configurePostgres(`${ns}/${cluster}`, values);
  const run: WriterRun = { ns, app, cluster, service, host, user, database, table, managed: declared && user !== 'app', started: ctx.record.clock(), ok: 0, errors: 0, tries: [] };
  const created = await psqlSession(`${ns}/${cluster}`, user, database, host, run.managed).line(`CREATE TABLE IF NOT EXISTS ${table} (n integer PRIMARY KEY, at timestamptz DEFAULT now());`);
  if (/^ERROR:/m.test(created.out)) { io.err(`writer: ${created.out}`); return 1; }
  runs.push(run);
  if (runs.length > MAX_RUNS) runs.splice(0, runs.length - MAX_RUNS);
  const lines: string[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    const n = run.tries.length + 1;
    const at = ctx.record.clock();
    let res: { error: string | null; primary?: string };
    try { res = await tryWrite(ctx, run, n); }
    catch (e) { res = { error: `connection to server at "${host}" failed: ${e instanceof Error ? e.message : String(e)}` }; }
    if (stopped) return;
    run.tries.push({ n, at, ok: !res.error, primary: res.primary, error: res.error ?? undefined });
    if (run.tries.length > MAX_TRIES) run.tries.splice(0, run.tries.length - MAX_TRIES);
    if (res.error) run.errors++; else run.ok++;
    lines.push(`${clock(Date.now())} ${res.error ? `error ${n}: ${res.error}` : `ok ${n}`}`);
    if (lines.length > 50) lines.shift();
    timer = setTimeout(() => void tick(), 1000);
  };
  active = { run, lines, stop: () => { stopped = true; if (timer) clearTimeout(timer); } };
  void tick();
  io.out(t(bi(
    `writer: пишу в таблицу ${table} базы ${database} через ${host} от имени ${user} раз в секунду, в фоне. Последние строки показывает writer, остановит запись writer stop.\n`,
    `writer: writing into table ${table} of database ${database} through ${host} as ${user} once a second, in the background. writer shows the last lines, writer stop stops it.\n`,
  ))); // ru-review
  return 0;
} });

registerFacts('writer', async () => ({ writer: runs.map((r) => ({ ...r, tries: r.tries.slice(), running: active?.run === r })) }));

/**
 * A lab's start (prepare.ts): stops a writer an earlier lab left running, so
 * that one lab that ended early cannot refuse the next lab's `writer`; the
 * run stays in the facts, as no longer running and not stopped by the learner.
 */
export function stopWriter(): void { stopActive(); }

/** Tests: stop a running writer and forget the runs. */
export function resetWriter(): void { stopActive(); runs.splice(0); }
