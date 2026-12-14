import { bi, t } from '../../../core/i18n';
import type { Kube } from '../client';
import { registerCommand } from '../ext';
import { raiseLoad, samplePods, metricSeries } from './metrics';
import { emitActivity } from './logs';
import { databaseFor } from '../psql';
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
const usage = 'load postgres <app> --for 60s | load http <url> --for 60s';
const help = bi('Создать нагрузку', 'Generate load'); // ru-review
registerCommand({ names: ['load'], help: [[usage, t(help)]], async run(ctx, args, io) {
  if (args[0] === '--help') { io.out(`${usage}\n${t(help)}\n`); return 0; }
  const fi = args.indexOf('--for'), duration = /^(\d+)(s|m)$/.exec(fi >= 0 ? args[fi + 1] ?? '' : '60s');
  if (!duration || !['postgres', 'http'].includes(args[0]) || !args[1]) { io.err(`${t(bi('Использование', 'Usage'))}: ${usage}\n`); return 2; } // ru-review
  const ms = Number(duration[1]) * (duration[2] === 'm' ? 60000 : 1000);
  if (ms <= 0 || ms > 3600000) { io.err(t(bi('load: длительность от 1s до 60m\n', 'load: duration must be between 1s and 60m\n'))); return 2; } // ru-review
  let ns = ctx.identity().groups.find((g) => /^tenant-.*-(super-admin|admin|view|use)$/.test(g))?.replace(/-(super-admin|admin|view|use)$/, '') ?? 'tenant-academy';
  if (args.includes('-n')) ns = args[args.indexOf('-n') + 1];
  let app = '', perform: () => Promise<boolean>;
  if (args[0] === 'postgres') {
    if (!await ctx.allowed({ verb: 'get', group: 'apps.cozystack.io', resource: 'postgreses', namespace: ns, name: args[1] })) { io.err(t(bi('load: доступ запрещён\n', 'load: forbidden\n'))); return 1; } // ru-review
    const cluster = await ctx.tab.client.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/${ns}/clusters/postgres-${args[1]}`);
    if (!cluster) { io.err(`${t(bi('load: Postgres не найден', 'load: Postgres not found'))}: ${args[1]}\n`); return 1; } // ru-review
    app = `postgres-${args[1]}`;
    perform = () => postgresLoadBatch(ctx.tab.client, ns, app, async (sql) => {
      const db = await databaseFor(`${ns}/${app}`);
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
    const started = Date.now(), until = started + ms;
    if (app) raiseLoad(ns, app, ms, started);
    samplePods((await ctx.tab.client.get('/api/v1/pods')).items ?? [], started);
    io.out(`${t(bi('Нагрузка запущена', 'Load started'))}: ${args[1]} (${ms / 1000}s)\n`); // ru-review
    while (!io.signal.aborted && Date.now() < until) {
      await new Promise<void>((resolve) => {
        const done = () => { clearTimeout(timer); io.signal.removeEventListener('abort', done); resolve(); };
        const timer = setTimeout(done, Math.min(1000, until - Date.now()));
        io.signal.addEventListener('abort', done, { once: true });
      });
      if (!io.signal.aborted) {
        const ok = await perform();
        if (!ok && !unavailable) { io.err(t(bi('load: Postgres недоступен, повторяем подключение\n', 'load: Postgres is unavailable, retrying connection\n'))); if (app) raiseLoad(ns, app, 0); } // ru-review
        if (ok && unavailable && app) raiseLoad(ns, app, Math.max(0, until - Date.now()));
        unavailable = !ok;
      }
    }
    // Include the final boundary so a 60s run satisfies the one-minute rule.
    samplePods((await ctx.tab.client.get('/api/v1/pods')).items ?? [], io.signal.aborted ? Date.now() : until);
    if (app) raiseLoad(ns, app, 0);
    return io.signal.aborted ? 130 : 0;
  } catch (e) { io.err(`load: ${e instanceof Error ? e.message : String(e)}\n`); return 1; }
} });
