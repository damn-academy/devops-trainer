// The app module of the Cloud-90 lab: DuckEats on the in-tab service network,
// curl and a load generator, the Resource Metrics API (metrics.k8s.io), the
// HorizontalPodAutoscaler controller, the `dashboard` command and the facts
// the steps check.
//
// HPA path: kube.wasm's controller-manager is the trimmed build without the
// horizontal-pod-autoscaler controller (tools/kube-wasm, patch 0003), so the
// controller runs here, in hpa.ts, and reads its metrics through the real
// aggregation path: kube-apiserver → APIService v1beta1.metrics.k8s.io →
// the handler of metrics.ts.

import { apiPath, Kube, type Obj } from '../../cozystack-kw/client';
import { NODES } from '../../cozystack-kw/nodes';
import { databaseFor } from '../../cozystack-kw/psql';
import type { CmdIO, Lab, LabModule } from '../types';
import { ENTER, HOME, LEAVE, renderDashboard, type DashSnapshot } from './dashboard';
import { HpaController, SYNC_PERIOD_MS, type HpaDeps, type PodMetric } from './hpa';
import { curl, DEFAULT_URL, HEY_USAGE, LoadGen, parseHey, type LoadSpec } from './load';
import { cpuMilli, StatsHub } from './model';
import { matchesSelector, metricsHandler, METRICS_WINDOW_S, type MetricsSource, type Usage } from './metrics';
import { APP, DbUnavailable, DuckEatsRuntime, isReady, NAMESPACE, POD_LABEL, type SqlDb } from './runtime';

export { DEPLOYMENT, SERVICE, HPA } from './manifests';

/** The secret with DATABASE_URL and the node size of the lab. */
export const DB_SECRET = 'orders-db-app';
export const NODE_CPU = '2';
export const NODE_MEMORY = '4Gi';

/** How the app reaches a database: the default is the PGlite of the emulated CloudNativePG cluster (cozystack-kw/psql.ts). */
export type DatabaseResolver = (namespace: string, cluster: string) => Promise<SqlDb>;
let resolveDatabase: DatabaseResolver = async (ns, cluster) => (await databaseFor(`${ns}/${cluster}`)) as unknown as SqlDb;
export function setDatabaseResolver(fn: DatabaseResolver): void {
  resolveDatabase = fn;
}

/** An optional extension of CmdIO: key presses while a full-screen command runs. */
type KeyIO = CmdIO & { onKey?: (fn: (key: string) => void) => () => void };

const b64d = (s: string) => {
  try { return atob(s); } catch { return ''; }
};
const tsOf = (ms: number) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');

export interface AppState {
  runtime: DuckEatsRuntime;
  stats: StatsHub;
  load: LoadGen;
  hpa: HpaController;
  pods: Map<string, Obj>;
  snapshot(): Promise<DashSnapshot>;
  facts(): Promise<Record<string, unknown>>;
  stop(): void;
}

export async function startApp(lab: Lab, opts: { hpaPeriodMs?: number } = {}): Promise<AppState> {
  const kube: Kube = lab.kube;
  const now = () => lab.clock();
  const stats = new StatsHub(now);
  const pods = new Map<string, Obj>();
  const nodes = new Map<string, Obj>();
  const key = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`;
  const down = () => lab.nodes.failed();

  // Nodes of the lab's size: 2 CPU and 4 GiB each, so a big load runs out of room.
  const sizeNodes = async () => {
    for (const n of nodes.size ? [...nodes.values()] : NODES.map((x): Obj => ({ metadata: { name: x.name } }))) {
      if (n.status?.allocatable?.cpu === NODE_CPU && n.status?.capacity?.memory === NODE_MEMORY) continue;
      if (down().includes(n.metadata.name)) continue;
      await kube.merge(`/api/v1/nodes/${n.metadata.name}/status`, { status: { capacity: { cpu: NODE_CPU, memory: NODE_MEMORY, pods: '110' }, allocatable: { cpu: NODE_CPU, memory: NODE_MEMORY, pods: '110' } } }).catch(() => {});
    }
  };
  await sizeNodes();

  // The database behind DATABASE_URL, checked at most once a second.
  let dbCheck: { at: number; result: Promise<SqlDb> } | undefined;
  const findDb = async (): Promise<SqlDb> => {
    const secret = await kube.getOr(apiPath('v1', 'secrets', NAMESPACE, DB_SECRET));
    if (!secret) throw new DbUnavailable(`secret ${NAMESPACE}/${DB_SECRET} not found (DATABASE_URL is empty); create the database first`);
    const uri = b64d(secret.data?.uri ?? '');
    const m = /@([^:/]+)(?::(\d+))?\//.exec(uri);
    if (!m) throw new DbUnavailable(`DATABASE_URL in secret ${DB_SECRET} is not a postgresql:// URI`);
    const host = m[1];
    const [svc, ns = NAMESPACE] = host.split('.');
    const cluster = svc.replace(/-(rw|ro|r)$/, '');
    const instances = [...pods.values()].filter((p) => p.metadata.namespace === ns && p.metadata.labels?.['cnpg.io/cluster'] === cluster && p.metadata.labels?.['cnpg.io/podRole'] === 'instance');
    if (!instances.length) throw new DbUnavailable(`could not translate host name "${host}" to address: Name or service not known`);
    const primary = instances.find((p) => p.metadata.labels?.['cnpg.io/instanceRole'] === 'primary');
    if (!primary) throw new DbUnavailable(`connection to server at "${host}", port 5432 failed: Connection refused (no primary instance)`);
    if (down().includes(primary.spec?.nodeName) || !isReady(primary)) throw new DbUnavailable(`connection to server at "${host}", port 5432 failed: timeout expired (primary ${primary.metadata.name} on ${primary.spec?.nodeName} does not answer)`);
    return resolveDatabase(ns, cluster);
  };
  const db = (): Promise<SqlDb> => {
    if (!dbCheck || now() - dbCheck.at > 1000) {
      dbCheck = { at: now(), result: findDb() };
      dbCheck.result.catch(() => {});
    }
    return dbCheck.result;
  };

  const runtime = new DuckEatsRuntime({
    now,
    serve: (m, fn) => lab.serve(m, fn),
    labelPod: async (pod) => { await kube.merge(apiPath('v1', 'pods', pod.metadata.namespace, pod.metadata.name), { metadata: { labels: { [POD_LABEL]: pod.metadata.name } } }); },
    db,
    downNodes: down,
    log: (s) => lab.log(s),
  }, stats);

  const isApp = (p: Obj) => p.metadata.namespace === NAMESPACE && p.metadata.labels?.app === APP;
  const stopPods = kube.informer('/api/v1/pods', (type, p) => {
    if (type === 'DELETED') pods.delete(key(p));
    else pods.set(key(p), p);
    if (isApp(p)) runtime.onPod(type, p);
  });
  const stopNodes = kube.informer('/api/v1/nodes', (type, n) => {
    if (type === 'DELETED') nodes.delete(n.metadata.name);
    else nodes.set(n.metadata.name, n);
  });
  const sizer = setInterval(() => void sizeNodes(), 5000);

  // Resource Metrics API.
  const usage = (pod: Obj, container: Obj): Usage | undefined => {
    if (isApp(pod)) {
      if (container !== pod.spec.containers?.[0]) return { cpu: 1, memory: 8 };
      const l = runtime.load(pod.metadata.name);
      return { cpu: l.usage, memory: l.memory };
    }
    const lbl = pod.metadata.labels ?? {};
    if (lbl['cnpg.io/podRole'] === 'instance' && pod.metadata.namespace === NAMESPACE) {
      const orders = runtime.orderRate.rps();
      const primary = lbl['cnpg.io/instanceRole'] === 'primary';
      return { cpu: (primary ? 20 : 8) + orders * (primary ? 4 : 1), memory: (primary ? 180 : 150) + orders * 0.5 };
    }
    return undefined;
  };
  const source: MetricsSource = {
    now,
    pods: () => [...pods.values()],
    nodes: () => (nodes.size ? [...nodes.keys()] : NODES.map((n) => n.name)),
    downNodes: down,
    usage,
  };
  await lab.apiService('metrics.k8s.io', 'v1beta1', metricsHandler(source)).catch((e) => lab.log(`metrics.k8s.io: ${String(e)}`));

  // The HPA controller.
  const scalePath = (hpa: Obj) => {
    const ref = hpa.spec?.scaleTargetRef ?? {};
    const plural = ({ Deployment: 'deployments', StatefulSet: 'statefulsets', ReplicaSet: 'replicasets' } as Record<string, string>)[ref.kind ?? 'Deployment'] ?? 'deployments';
    return apiPath(ref.apiVersion ?? 'apps/v1', plural, hpa.metadata.namespace, ref.name, 'scale');
  };
  const events = new Map<string, { name: string; count: number }>();
  const deps: HpaDeps = {
    now,
    listHpas: async () => (await kube.get('/apis/autoscaling/v2/horizontalpodautoscalers')).items ?? [],
    getScale: async (hpa) => {
      const s = await kube.getOr(scalePath(hpa));
      return s ? { replicas: s.spec?.replicas ?? 0, selector: s.status?.selector ?? '' } : undefined;
    },
    setScale: async (hpa, replicas) => { await kube.merge(scalePath(hpa), { spec: { replicas } }); },
    listPods: async (ns, sel) => [...pods.values()].filter((p) => p.metadata.namespace === ns && matchesSelector(p.metadata.labels, sel)),
    podMetrics: async (ns, sel) => {
      const list = await kube.get(`/apis/metrics.k8s.io/v1beta1/namespaces/${ns}/pods?labelSelector=${encodeURIComponent(sel)}`);
      const out = new Map<string, PodMetric>();
      for (const m of list.items ?? []) {
        const cpu = (m.containers ?? []).reduce((s: number, c: Obj) => s + cpuMilli(c.usage?.cpu), 0);
        out.set(m.metadata.name, { cpu, timestamp: Date.parse(m.timestamp), windowMs: (parseInt(m.window, 10) || METRICS_WINDOW_S) * 1000 });
      }
      return out;
    },
    writeStatus: async (hpa, status) => { await kube.merge(apiPath('autoscaling/v2', 'horizontalpodautoscalers', hpa.metadata.namespace, hpa.metadata.name, 'status'), { status }); },
    event: async (hpa, reason, message, type = 'Normal') => {
      const k = `${key(hpa)}/${reason}/${message}`;
      const t = tsOf(now());
      const prev = events.get(k);
      if (prev) {
        prev.count++;
        await kube.merge(apiPath('v1', 'events', hpa.metadata.namespace, prev.name), { count: prev.count, lastTimestamp: t }).catch(() => {});
        return;
      }
      const name = `${hpa.metadata.name}.${Math.floor(now()).toString(16)}${Math.floor(Math.random() * 1e6).toString(16)}`;
      events.set(k, { name, count: 1 });
      await kube.create(apiPath('v1', 'events', hpa.metadata.namespace), {
        apiVersion: 'v1', kind: 'Event', metadata: { name, namespace: hpa.metadata.namespace },
        involvedObject: { apiVersion: 'autoscaling/v2', kind: 'HorizontalPodAutoscaler', name: hpa.metadata.name, namespace: hpa.metadata.namespace, uid: hpa.metadata.uid },
        reason, message, type, count: 1, firstTimestamp: t, lastTimestamp: t, source: { component: 'horizontal-pod-autoscaler' }, reportingComponent: 'horizontal-pod-autoscaler',
      }).catch(() => {});
    },
  };
  const hpa = new HpaController(deps);
  hpa.start(opts.hpaPeriodMs ?? SYNC_PERIOD_MS);

  const load = new LoadGen((u, i) => lab.fetch(u, i), now, stats);

  // Totals for the dashboard and the facts, refreshed at most every two seconds.
  let orders: { at: number; n: number | undefined } = { at: -Infinity, n: undefined };
  const totalOrders = async () => {
    if (now() - orders.at > 2000) orders = { at: now(), n: await runtime.totalOrders() };
    return orders.n;
  };

  const snapshot = async (): Promise<DashSnapshot> => {
    const w = stats.window(5);
    const hpaObj = await kube.getOr(apiPath('autoscaling/v2', 'horizontalpodautoscalers', NAMESPACE, APP)).catch(() => undefined);
    const dep = await kube.getOr(apiPath('apps/v1', 'deployments', NAMESPACE, APP)).catch(() => undefined);
    const cluster = (await kube.get(`/apis/postgresql.cnpg.io/v1/namespaces/${NAMESPACE}/clusters`).catch(() => ({ items: [] }))).items?.[0] as Obj | undefined;
    const appPods = [...pods.values()].filter(isApp);
    const rows = appPods.map((p) => {
      const s = runtime.pods.get(p.metadata.name);
      const l = runtime.load(p.metadata.name);
      return { name: p.metadata.name, node: p.spec?.nodeName ?? '', phase: p.metadata.deletionTimestamp ? 'Terminating' : p.status?.phase ?? 'Pending', ready: isReady(p) && !down().includes(p.spec?.nodeName), cpu: p.status?.phase === 'Running' ? l.usage : 0, request: s?.requestMilli ?? 0, limit: s?.limitMilli ?? 0 };
    });
    let dbInfo: DashSnapshot['db'];
    if (cluster) {
      const primaryName: string = cluster.status?.currentPrimary ?? '';
      const primary = pods.get(`${NAMESPACE}/${primaryName}`);
      const node = primary?.spec?.nodeName ?? '';
      dbInfo = { name: cluster.metadata.name, primary: primaryName, node, phase: cluster.status?.phase ?? 'Creating', reachable: !!primary && isReady(primary) && !down().includes(node) };
    }
    const nodeRows = (nodes.size ? [...nodes.values()] : []).map((n) => {
      const name = n.metadata.name;
      const capacity = cpuMilli(n.status?.allocatable?.cpu ?? NODE_CPU);
      const requested = [...pods.values()].filter((p) => p.spec?.nodeName === name && p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed').reduce((s, p) => s + (p.spec.containers ?? []).reduce((a: number, c: Obj) => a + cpuMilli(c.resources?.requests?.cpu), 0), 0);
      const ready = !down().includes(name) && (n.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
      return { name, ready, cpu: requested, capacity };
    }).sort((a, b) => a.name.localeCompare(b.name));
    const ls = load.status();
    let loadLabel: string | undefined;
    if (ls.running && ls.spec && ls.startedAt !== undefined) {
      const left = ls.spec.durationMs ? Math.max(0, Math.round((ls.spec.durationMs - (now() - ls.startedAt)) / 1000)) : undefined;
      loadLabel = `load ${ls.spec.rate} rps${left !== undefined ? ` (${Math.floor(left / 60)}m${String(left % 60).padStart(2, '0')}s left)` : ''}`;
    }
    const target = (hpaObj?.spec?.metrics ?? []).find((m: Obj) => m.resource?.name === 'cpu')?.resource?.target?.averageUtilization ?? 80;
    const limitedCond = (hpaObj?.status?.conditions ?? []).find((c: Obj) => c.type === 'ScalingLimited' && c.status === 'True');
    return {
      time: new Date(now()).toISOString().slice(11, 19),
      rps: w.rps, p95: w.p95, errorRate: w.errorRate,
      rpsSeries: stats.series(120, 'rps'), p95Series: stats.series(120, 'p95'), errSeries: stats.series(120, 'errorRate'),
      orders: await totalOrders(),
      hpa: hpaObj ? {
        name: hpaObj.metadata.name, current: hpaObj.status?.currentReplicas ?? dep?.spec?.replicas ?? 0, desired: hpaObj.status?.desiredReplicas ?? dep?.spec?.replicas ?? 0,
        min: hpaObj.spec?.minReplicas ?? 1, max: hpaObj.spec?.maxReplicas ?? 1, target,
        cpu: hpaObj.status?.currentMetrics?.[0]?.resource?.current?.averageUtilization,
        limited: limitedCond ? (limitedCond.reason === 'TooManyReplicas' ? 'at maxReplicas' : limitedCond.reason === 'TooFewReplicas' ? 'at minReplicas' : 'limited by the scaling policy') : undefined,
      } : undefined,
      replicas: { desired: dep?.spec?.replicas ?? 0, ready: rows.filter((r) => r.ready).length },
      pending: rows.filter((r) => r.phase === 'Pending').length,
      pods: rows,
      db: dbInfo,
      load: loadLabel,
      nodes: nodeRows,
    };
  };

  const facts = async (): Promise<Record<string, unknown>> => {
    const s = await snapshot();
    const servingPods = [...runtime.pods.values()].filter((p) => p.serving).length;
    return {
      rps: Math.round(s.rps * 10) / 10,
      p95: Math.round(s.p95),
      errors: Math.round(s.errorRate * 1000) / 1000,
      replicas: s.replicas.desired,
      readyReplicas: s.replicas.ready,
      servingPods,
      hpaDesired: s.hpa?.desired ?? null,
      hpaCurrent: s.hpa?.current ?? null,
      hpaCpu: s.hpa?.cpu ?? null,
      pending: s.pending,
      totalOrders: s.orders ?? null,
      dbPrimary: s.db?.primary ?? null,
      dbPrimaryNode: s.db?.node ?? null,
      loadRunning: load.status().running,
      loadSent: load.status().sent,
    };
  };

  return {
    runtime, stats, load, hpa, pods, snapshot, facts,
    stop() {
      load.stop(false);
      hpa.stop();
      clearInterval(sizer);
      stopPods();
      stopNodes();
      runtime.stop();
    },
  };
}

/** Runs the full-screen dashboard until `q`, Ctrl-C or the command's signal. */
export async function runDashboard(app: Pick<AppState, 'snapshot'>, io: KeyIO, periodMs = 1000): Promise<number> {
  const done = new Promise<void>((resolve) => {
    if (io.signal.aborted) resolve();
    io.signal.addEventListener('abort', () => resolve(), { once: true });
    const off = io.onKey?.((k) => {
      if (k === 'q' || k === 'Q' || k === '\x03' || k === '\x1b') {
        off?.();
        resolve();
      }
    });
  });
  let stopped = false;
  void done.then(() => { stopped = true; });
  io.out(ENTER);
  try {
    while (!stopped) {
      const snap = await app.snapshot().catch(() => undefined);
      if (stopped) break;
      if (snap) io.out(HOME + renderDashboard(snap, io.cols, io.rows));
      await Promise.race([done, new Promise((r) => setTimeout(r, periodMs))]);
    }
  } finally {
    io.out(LEAVE);
  }
  return 0;
}

function loadSpec(rate: number, url = DEFAULT_URL): LoadSpec {
  return { url, method: /\/orders\/?$/.test(url) ? 'POST' : 'GET', headers: [], rate, durationMs: 0, count: 0 };
}

export const startAppModule: LabModule = {
  name: 'app',
  async start(lab: Lab) {
    const app = await startApp(lab);
    const reportTo = (lab: Lab) => (summary: string) => lab.log(`hey finished\n${summary}`);

    lab.command('curl', (args, io) => curl(args, io, (u, i) => lab.fetch(u, i)),
      'curl [-s] [-i] [-X METHOD] [-H "K: V"] [-d DATA] [-w "%{http_code}"] URL   HTTP request, e.g. curl http://duckeats.duckeats.svc/menu');

    lab.command('hey', async (args, io) => {
      const spec = parseHey(args);
      if (typeof spec === 'string') { io.err(spec.endsWith('\n') ? spec : `${spec}\n`); return spec === HEY_USAGE ? 0 : 2; }
      app.load.start(spec, reportTo(lab));
      const until = spec.durationMs ? `for ${Math.round(spec.durationMs / 1000)} s` : spec.count ? `until ${spec.count} requests are sent` : 'until "load stop"';
      io.out(`Sending ${spec.rate} requests per second (${spec.method} ${spec.url}) in the background ${until}.\nWatch it with "dashboard"; the summary goes to the log when the load ends, and "load status" shows it here.\n`);
      return 0;
    }, 'hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders   background HTTP load, a real tool (see hey -h)');

    lab.command('load', async (args, io) => {
      const [sub, a1, a2] = args;
      if (sub === 'start') {
        const rate = Number(a1);
        if (!(rate > 0) || rate > 500) { io.err('usage: load start <requests per second, 1-500> [url]\n'); return 2; }
        app.load.start(loadSpec(rate, a2), reportTo(lab));
        io.out(`Sending ${rate} requests per second to ${a2 ?? DEFAULT_URL} until "load stop".\n`);
        return 0;
      }
      if (sub === 'stop') {
        const s = app.load.stop(true);
        io.out(s ? `Load stopped.\n\n${s}` : 'No load is running.\n');
        return 0;
      }
      if (sub === 'status' || sub === undefined) {
        const st = app.load.status();
        if (st.running && st.spec) io.out(`Running: ${st.spec.rate} requests per second to ${st.spec.url}; ${st.sent} sent, ${st.done} answered.\n`);
        else if (st.summary) io.out(`No load is running. The last one:\n\n${st.summary}`);
        else io.out('No load is running. Start one with "load start 100" or hey.\n');
        return 0;
      }
      io.err('usage: load start <rps> [url] | load stop | load status\n');
      return 2;
    }, 'load start <rps> | load stop | load status   simple background load on DuckEats orders');

    // kubectl logs: the pods of this lab run no containers, but DuckEats keeps a log as its program would print it.
    lab.command('kubectl-logs', async (args, io) => {
      const pos = args.filter((a, i) => !a.startsWith('-') && !['-n', '--namespace', '--tail'].includes(args[i - 1] ?? ''));
      const ni = args.findIndex((a) => a === '-n' || a === '--namespace');
      const ns = ni >= 0 ? args[ni + 1] : 'default';
      const ti = args.indexOf('--tail');
      const tail = ti >= 0 ? Number(args[ti + 1]) : Infinity;
      let name = pos[0] ?? '';
      if (!name) { io.err('error: expected a pod name: kubectl logs <pod> -n <namespace>\n'); return 1; }
      if (/^(deploy|deployment|deployments)\//.test(name) && name.endsWith(`/${APP}`)) name = [...app.runtime.pods.keys()][0] ?? '';
      name = name.replace(/^pods?\//, '');
      const lines = ns === NAMESPACE ? app.runtime.logs(name) : undefined;
      if (!lines) {
        io.err(ns === NAMESPACE || name.startsWith(APP)
          ? `error: pods "${name}" not found in namespace "${ns}"\n`
          : `${name}: the pods of this lab run no programs except DuckEats, so only the DuckEats pods have a log (kubectl logs <duckeats pod> -n duckeats)\n`);
        return 1;
      }
      const shown = Number.isFinite(tail) ? lines.slice(-tail) : lines;
      io.out(shown.length ? `${shown.join('\n')}\n` : '');
      return 0;
    }, 'kubectl logs <pod> -n <ns> [--tail N]   the log of a DuckEats pod');

    lab.command('dashboard', (_args, io) => runDashboard(app, io as KeyIO), 'dashboard   live view of traffic, latency, errors, autoscaling and the database (q to quit)');

    lab.facts('app', () => app.facts());
  },
};

