import { bi, t } from '../../../core/i18n';
import type { Kube } from '../client';
import { registerCommand } from '../ext';
import { raiseLoad, samplePods, metricSeries, setWaiting } from './metrics';
import { emitActivity } from './logs';
import { databaseFor, tableLocked } from '../psql';
import { requestHttp } from '../net/curl';
/** One acknowledged SQL batch: unavailable primaries never receive writes. */
export async function postgresLoadBatch(client: Kube, ns: string, app: string, write: (sql: string) => Promise<unknown>): Promise<boolean> {
  const cluster = await client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/${app}`);
  const primary = cluster?.status?.currentPrimary;
  if (!primary) return false;
  const pod = await client.getOr(`/api/v1/namespaces/${ns}/pods/${primary}`);
  if (!pod || pod.metadata.deletionTimestamp || !(pod.status?.conditions ?? []).some((c: Record<string, unknown>) => c.type === 'Ready' && c.status === 'True')) return false;
  const sql = 'INSERT INTO load_requests SELECT now() FROM generate_series(1, 100);';
  await write(sql);
  emitActivity(ns, primary, 'postgres', 'postgres', { query: sql });
  return true;
}
const usage = 'load postgres <app> [--clients N] --for 60s [&] | load http <url> --for 60s [&]';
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
  let app = '', perform: () => Promise<boolean>;
  if (args[0] === 'postgres') {
    if (!await ctx.allowed({ verb: 'get', group: 'apps.cozystack.io', resource: 'postgreses', namespace: ns, name: args[1] })) { io.err(t(bi('load: доступ запрещён\n', 'load: forbidden\n'))); return 1; } // ru-review
    const cluster = await ctx.tab.client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/postgres-${args[1]}`);
    if (!cluster) { io.err(`${t(bi('load: Postgres не найден', 'load: Postgres not found'))}: ${args[1]}\n`); return 1; } // ru-review
    app = `postgres-${args[1]}`;
    // Cozystack v1.8.0 packages/apps/postgres/values.yaml: max_connections 100 unless postgresql.parameters raises it.
    const values = (await ctx.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/${app}`))?.spec?.values ?? {};
    const maxConnections = Number(values.postgresql?.parameters?.max_connections ?? 100);
    if (clients > maxConnections) { io.err(`load: FATAL:  sorry, too many clients already (max_connections = ${maxConnections})\n`); return 1; }
    perform = () => postgresLoadBatch(ctx.tab.client, ns, app, async (sql) => {
      const cluster = `${ns}/${app}`;
      blocked = await tableLocked(cluster, 'load_requests');
      setWaiting(ns, app, blocked ? clients : 0);
      if (blocked) return;
      const db = await databaseFor(cluster);
      await db.exec('CREATE TABLE IF NOT EXISTS load_requests (at timestamptz DEFAULT now());');
      await db.exec(sql);
    });
  } else {
    perform = async () => {
      const r = await requestHttp(args[1], { who: ctx.identity().id });
      const match = /pod ([^/]+)\/(.+)/.exec(r.from);
      if (match) { ns = match[1]; app = metricSeries().find((m) => m.ns === ns && m.pod === match[2])?.app ?? match[2].replace(/-[a-z0-9]+-[a-z0-9]+$/, '').replace(/-\d+$/, ''); }
      return true;
    };
  }
  try {
    if (!await perform()) { io.err(t(bi('load: Postgres недоступен\n', 'load: Postgres is unavailable\n'))); return 1; } // ru-review
    let unavailable = false;
    let wasBlocked = blocked;
    const started = Date.now(), until = started + ms;
    if (app && !blocked) raiseLoad(ns, app, ms, started);
    samplePods((await ctx.tab.client.get('/api/v1/pods')).items ?? [], started);
    io.out(`${background ? '[1] ' : ''}${t(bi('Нагрузка запущена', 'Load started'))}: ${args[1]} (${ms / 1000}s${clients > 1 ? `, ${clients} ${t(bi('клиентов', 'clients'))}` : ''})\n`); // ru-review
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
