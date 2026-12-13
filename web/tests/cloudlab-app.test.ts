// The app module of the Cloud-90 lab (engine/cloudlab/app): DuckEats serves
// only from Ready pods, the CPU model, the metrics.k8s.io handler, the HPA
// controller closing the loop (scale up under load, Pending pods when the
// nodes are full, scale down after the stabilization window), curl, hey and
// the dashboard.

import { describe, expect, it } from 'vitest';
import type { Obj } from '../src/engine/cozystack-kw/client';
import type { CmdIO, ServiceHandler } from '../src/engine/cloudlab/types';
import { DbUnavailable, DuckEatsRuntime, isReady, POD_HEADER, POD_LABEL, type SqlDb } from '../src/engine/cloudlab/app/runtime';
import { cpuMilli, podLoad, RateCounter, requestOutcome, StatsHub, RPS_CPU_MILLI, IDLE_CPU_MILLI } from '../src/engine/cloudlab/app/model';
import { metricsHandler, type MetricsSource } from '../src/engine/cloudlab/app/metrics';
import { calcReplicas, HpaController, type HpaDeps, type PodMetric } from '../src/engine/cloudlab/app/hpa';
import { curl, LoadGen, parseHey } from '../src/engine/cloudlab/app/load';
import { renderDashboard, vlen, chart, ENTER, LEAVE, type DashSnapshot } from '../src/engine/cloudlab/app/dashboard';
import { runDashboard } from '../src/engine/cloudlab/app/module';
import { HPA, DEPLOYMENT } from '../src/engine/cloudlab/app/manifests';

const T0 = Date.parse('2026-12-10T21:00:00Z');

function pod(name: string, opts: { node?: string; ready?: boolean; phase?: string; labelled?: boolean; start?: number; readyAt?: number } = {}): Obj {
  const phase = opts.phase ?? 'Running';
  const ready = opts.ready ?? phase === 'Running';
  return {
    metadata: { name, namespace: 'duckeats', labels: { app: 'duckeats', ...(opts.labelled === false ? {} : { [POD_LABEL]: name }) } },
    spec: { nodeName: phase === 'Pending' ? undefined : opts.node ?? 'srv1', containers: [{ name: 'duckeats', resources: { requests: { cpu: '300m', memory: '128Mi' }, limits: { cpu: '600m', memory: '256Mi' } } }] },
    status: {
      phase,
      startTime: new Date(opts.start ?? T0).toISOString(),
      conditions: phase === 'Pending' ? [] : [{ type: 'Ready', status: ready ? 'True' : 'False', lastTransitionTime: new Date(opts.readyAt ?? opts.start ?? T0).toISOString() }],
    },
  };
}

/** A service network like the platform's: a handler per pod, round robin over the registered ones. */
function network() {
  const handlers = new Map<string, ServiceHandler>();
  let rr = 0;
  return {
    handlers,
    serve(m: { podLabel?: Record<string, string> }, fn: ServiceHandler) {
      const key = m.podLabel?.[POD_LABEL] ?? '?';
      handlers.set(key, fn);
      return () => { if (handlers.get(key) === fn) handlers.delete(key); };
    },
    async fetch(url: string, init?: RequestInit): Promise<Response> {
      const list = [...handlers.values()];
      if (!list.length) return new Response('no healthy upstream', { status: 503 });
      return list[rr++ % list.length](new Request(url, init));
    },
  };
}

function memoryDb(): SqlDb & { rows: Obj[] } {
  const rows: Obj[] = [];
  return {
    rows,
    async exec() { return []; },
    async query<T>(sql: string, params: unknown[] = []) {
      if (sql.startsWith('INSERT')) {
        const r = { id: rows.length + 1, item: params[0], qty: params[1], pod: params[2], node: params[3], created_at: new Date() };
        rows.push(r);
        return { rows: [r as unknown as T] };
      }
      if (sql.includes('count(*)')) return { rows: [{ n: rows.length } as unknown as T] };
      if (sql.includes('to_regclass')) return { rows: [{ t: 'orders' } as unknown as T] };
      return { rows: rows.slice(-5).reverse() as unknown as T[] };
    },
  };
}

function runtimeWith(db: () => Promise<SqlDb>, down: string[] = []) {
  let now = T0;
  const net = network();
  const labelled: string[] = [];
  const stats = new StatsHub(() => now);
  const rt = new DuckEatsRuntime({
    now: () => now, serve: (m, fn) => net.serve(m, fn), labelPod: async (p) => { labelled.push(p.metadata.name); }, db, downNodes: () => down, log: () => {}, sleep: async () => {}, random: () => 0.5,
  }, stats);
  return { rt, net, labelled, stats, tick: (ms: number) => { now += ms; } };
}

describe('cloudlab app: DuckEats runtime', () => {
  it('routes requests only to Ready pods and follows their lifecycle', async () => {
    const { rt, net, labelled } = runtimeWith(async () => memoryDb());
    rt.onPod('ADDED', pod('duckeats-a', { node: 'srv1' }));
    rt.onPod('ADDED', pod('duckeats-b', { node: 'srv2' }));
    rt.onPod('ADDED', pod('duckeats-c', { node: 'srv3', ready: false }));
    rt.onPod('ADDED', pod('duckeats-d', { phase: 'Pending' }));
    rt.onPod('ADDED', pod('duckeats-e', { labelled: false }));
    expect(labelled).toEqual(['duckeats-e']);
    expect([...net.handlers.keys()].sort()).toEqual(['duckeats-a', 'duckeats-b']);
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const r = await net.fetch('http://duckeats.duckeats.svc/');
      expect(r.status).toBe(200);
      seen.add(r.headers.get(POD_HEADER)!);
      expect(await r.text()).toContain('DuckEats');
    }
    expect([...seen].sort()).toEqual(['duckeats-a', 'duckeats-b']);

    // b loses readiness, c gains it, a is deleted.
    rt.onPod('MODIFIED', pod('duckeats-b', { node: 'srv2', ready: false }));
    rt.onPod('MODIFIED', pod('duckeats-c', { node: 'srv3' }));
    rt.onPod('DELETED', pod('duckeats-a'));
    expect([...net.handlers.keys()]).toEqual(['duckeats-c']);
    const r = await net.fetch('http://duckeats.duckeats.svc/');
    expect(r.headers.get(POD_HEADER)).toBe('duckeats-c');
    expect(await r.text()).toContain('node srv3');
    expect(isReady(pod('x', { phase: 'Pending' }))).toBe(false);
  });

  it('writes orders to the database and answers 503 when it is unreachable', async () => {
    const db = memoryDb();
    let up = true;
    const { rt, net } = runtimeWith(async () => { if (!up) throw new DbUnavailable('connection to server at "orders-db-rw.duckeats", port 5432 failed: timeout expired'); return db; });
    rt.onPod('ADDED', pod('duckeats-a'));
    const created = await net.fetch('http://duckeats.duckeats.svc/orders', { method: 'POST', body: '{"item":"quackburger","qty":2}' });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ id: 1, item: 'quackburger', qty: 2, pod: 'duckeats-a' });
    expect((await net.fetch('http://duckeats.duckeats.svc/orders', { method: 'POST', body: 'item=nope' })).status).toBe(400);
    const list = await (await net.fetch('http://duckeats.duckeats.svc/orders')).json();
    expect(list.count).toBe(1);
    expect(list.last[0].item).toBe('quackburger');
    expect((await (await net.fetch('http://duckeats.duckeats.svc/menu')).json()).menu.length).toBeGreaterThan(3);
    expect(await (await net.fetch('http://duckeats.duckeats.svc/healthz')).text()).toBe('ok\n');
    up = false;
    const fail = await net.fetch('http://duckeats.duckeats.svc/orders', { method: 'POST', body: '{}' });
    expect(fail.status).toBe(503);
    expect((await fail.json()).error).toMatch(/^database unavailable: .*orders-db-rw/);
    expect(await rt.totalOrders()).toBeUndefined();
  });

  it('times out requests to a pod whose node lost power', async () => {
    const { rt, net, stats, tick } = runtimeWith(async () => memoryDb(), ['srv1']);
    rt.onPod('ADDED', pod('duckeats-a', { node: 'srv1' }));
    expect((await net.fetch('http://duckeats.duckeats.svc/')).status).toBe(504);
    tick(1000);
    expect(stats.window(1).errorRate).toBe(1);
  });
});

describe('cloudlab app: CPU model', () => {
  it('grows CPU with the request rate up to the limit, and latency with saturation', () => {
    let now = T0;
    const c = new RateCounter(() => now);
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 10; i++) c.hit();
      now += 1000;
    }
    expect(c.rps()).toBeCloseTo(10, 0);
    const l10 = podLoad(10, 600);
    expect(l10.usage).toBe(IDLE_CPU_MILLI + 10 * RPS_CPU_MILLI);
    expect(podLoad(100, 600).usage).toBe(600);
    expect(podLoad(100, 600).saturation).toBe(1);
    const idle = requestOutcome(podLoad(0, 600), 600, 0.5).latencyMs;
    const busy = requestOutcome(podLoad(14, 600), 600, 0.5).latencyMs;
    const over = requestOutcome(podLoad(40, 600), 600, 0.5);
    expect(busy).toBeGreaterThan(idle * 3);
    expect(over.latencyMs).toBeGreaterThan(busy);
    expect(over.shed).toBe(true); // 40 rps need ~1600m, the pod has 600m: most requests are dropped
    expect(requestOutcome(podLoad(10, 600), 600, 0.01).shed).toBe(false);
    expect(cpuMilli('250m')).toBe(250);
    expect(cpuMilli('2')).toBe(2000);
    expect(cpuMilli('1500000n')).toBe(1.5);
  });

  it('aggregates rate, p95 and errors per second', () => {
    let now = T0;
    const s = new StatsHub(() => now);
    for (let i = 0; i < 100; i++) s.record(i < 95 ? 10 : 500, i % 10 !== 0);
    now += 1000;
    const w = s.window(1);
    expect(w.rps).toBe(100);
    expect(w.p95).toBe(10);
    expect(w.errorRate).toBeCloseTo(0.1);
    expect(s.series(3, 'rps')).toEqual([0, 0, 100]);
  });
});

describe('cloudlab app: metrics.k8s.io', () => {
  const pods = [pod('duckeats-a', { node: 'srv1' }), pod('duckeats-b', { node: 'srv2' }), pod('duckeats-p', { phase: 'Pending' }),
    { metadata: { name: 'orders-db-1', namespace: 'duckeats', labels: { 'cnpg.io/cluster': 'orders-db' } }, spec: { nodeName: 'srv3', containers: [{ name: 'postgres' }] }, status: { phase: 'Running' } }];
  const src: MetricsSource = {
    now: () => T0, pods: () => pods, nodes: () => ['srv1', 'srv2', 'srv3'], downNodes: () => ['srv3'],
    usage: (p) => (p.metadata.labels?.app === 'duckeats' ? { cpu: 250, memory: 64 } : undefined),
  };
  const h = metricsHandler(src);
  const get = async (path: string) => (await h(new Request(`https://api${path}`))).json();

  it('serves discovery, PodMetrics and NodeMetrics', async () => {
    const disc = await get('/apis/metrics.k8s.io/v1beta1');
    expect(disc.resources.map((r: Obj) => r.kind)).toEqual(['NodeMetrics', 'PodMetrics']);
    const list = await get('/apis/metrics.k8s.io/v1beta1/namespaces/duckeats/pods?labelSelector=app%3Dduckeats');
    expect(list.kind).toBe('PodMetricsList');
    expect(list.items.map((i: Obj) => i.metadata.name)).toEqual(['duckeats-a', 'duckeats-b']);
    expect(list.items[0].containers[0].usage.cpu).toBe('250000000n');
    expect(list.items[0].containers[0].usage.memory).toBe('65536Ki');
    expect(list.items[0].window).toBe('15s');
    // srv3 is powered off: neither it nor its pods report.
    const all = await get('/apis/metrics.k8s.io/v1beta1/pods');
    expect(all.items.map((i: Obj) => i.metadata.name)).not.toContain('orders-db-1');
    const nodes = await get('/apis/metrics.k8s.io/v1beta1/nodes');
    expect(nodes.items.map((n: Obj) => n.metadata.name)).toEqual(['srv1', 'srv2']);
    expect(cpuMilli(nodes.items[0].usage.cpu)).toBeGreaterThan(250);
    expect((await h(new Request('https://api/apis/metrics.k8s.io/v1beta1/namespaces/duckeats/pods/nope'))).status).toBe(404);
    const one = await get('/apis/metrics.k8s.io/v1beta1/nodes/srv1');
    expect(one.kind).toBe('NodeMetrics');
  });
});

/**
 * A small cluster for the HPA loop: a Deployment, pods placed on three nodes
 * of 2 CPU (requests 300m, so 6 a node), a steady offered load spread over
 * the Ready pods, and metrics from the CPU model.
 */
function hpaCluster(behavior?: Obj) {
  let now = T0;
  let replicas = 2;
  let offered = 0;
  const spec = { minReplicas: 2, maxReplicas: 20, scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name: 'duckeats' }, metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: 50 } } }], ...(behavior ? { behavior } : {}) };
  const hpa: Obj = { metadata: { name: 'duckeats', namespace: 'duckeats' }, spec, status: {} };
  let pods: Obj[] = [];
  let seq = 0;
  const reconcile = () => {
    while (pods.length < replicas) {
      const perNode = new Map<string, number>();
      for (const p of pods) if (p.spec.nodeName) perNode.set(p.spec.nodeName, (perNode.get(p.spec.nodeName) ?? 0) + 1);
      const node = ['srv1', 'srv2', 'srv3'].find((n) => (perNode.get(n) ?? 0) < 6);
      pods.push(pod(`duckeats-${seq++}`, node ? { node, start: now } : { phase: 'Pending', start: now }));
    }
    // Scale down removes Pending pods first, then the newest.
    while (pods.length > replicas) {
      const i = pods.findIndex((p) => p.status.phase === 'Pending');
      pods.splice(i >= 0 ? i : pods.length - 1, 1);
    }
    // Pending pods get scheduled when room frees up.
    for (const p of pods.filter((x) => x.status.phase === 'Pending')) {
      const perNode = new Map<string, number>();
      for (const q of pods) if (q.spec.nodeName) perNode.set(q.spec.nodeName, (perNode.get(q.spec.nodeName) ?? 0) + 1);
      const node = ['srv1', 'srv2', 'srv3'].find((n) => (perNode.get(n) ?? 0) < 6);
      if (node) Object.assign(p, pod(p.metadata.name, { node, start: now }));
    }
  };
  reconcile();
  const deps: HpaDeps = {
    now: () => now,
    listHpas: async () => [hpa],
    getScale: async () => ({ replicas, selector: 'app=duckeats' }),
    setScale: async (_h, r) => { replicas = r; reconcile(); },
    listPods: async () => pods,
    podMetrics: async () => {
      const ready = pods.filter((p) => isReady(p));
      const m = new Map<string, PodMetric>();
      for (const p of ready) m.set(p.metadata.name, { cpu: podLoad(offered / ready.length, 600).usage, timestamp: now, windowMs: 15_000 });
      return m;
    },
    writeStatus: async (_h, s) => { hpa.status = s; },
    event: async () => {},
  };
  const ctl = new HpaController(deps);
  return {
    hpa, ctl,
    get replicas() { return replicas; },
    get pending() { return pods.filter((p) => p.status.phase === 'Pending').length; },
    setLoad(rps: number) { offered = rps; },
    async run(seconds: number) {
      for (let t = 0; t < seconds; t += 15) {
        now += 15_000;
        reconcile();
        await ctl.syncAll();
      }
    },
  };
}

describe('cloudlab app: HPA controller', () => {
  it('scales up under load until the nodes are full, then down after the 30 s window', async () => {
    const c = hpaCluster({ scaleDown: { stabilizationWindowSeconds: 30 } });
    await c.run(30);
    expect(c.replicas).toBe(2);
    c.setLoad(100);
    await c.run(15);
    expect(c.replicas).toBe(6); // 2 pods at 200 %: wants 8, the default policy allows +4 per 15 s
    await c.run(90);
    expect(c.replicas).toBe(20); // 100 rps need ~4000m, 27 pods at 50 %: capped by maxReplicas
    expect(c.pending).toBe(2); // three nodes of 2 CPU hold 18 pods of 300m
    expect(c.hpa.status.conditions.find((x: Obj) => x.type === 'ScalingLimited').reason).toBe('TooManyReplicas');
    expect(c.hpa.status.currentMetrics[0].resource.current.averageUtilization).toBeGreaterThan(50);
    c.setLoad(0);
    await c.run(15);
    expect(c.replicas).toBe(20); // the stabilization window holds the recent high recommendations
    expect(c.hpa.status.conditions.find((x: Obj) => x.type === 'AbleToScale').reason).toBe('ScaleDownStabilized');
    await c.run(30);
    expect(c.replicas).toBe(2);
    expect(c.pending).toBe(0);
  });

  it('keeps the default five-minute scale-down window without a behavior', async () => {
    const c = hpaCluster();
    c.setLoad(60);
    await c.run(90);
    const peak = c.replicas;
    expect(peak).toBeGreaterThan(10);
    c.setLoad(0);
    await c.run(285);
    expect(c.replicas).toBe(peak);
    await c.run(30);
    expect(c.replicas).toBe(2);
  });

  it('ignores pods that just became ready on scale up, like the real controller', () => {
    const pods = [pod('a', { start: T0, readyAt: T0 }), pod('b', { start: T0 + 50_000, readyAt: T0 + 55_000 })];
    const m = new Map<string, PodMetric>([['a', { cpu: 300, timestamp: T0 + 60_000, windowMs: 15_000 }], ['b', { cpu: 300, timestamp: T0 + 60_000, windowMs: 15_000 }]]);
    // b's metric window started before it was ready: counted as idle on scale up.
    const r = calcReplicas(2, 50, pods, m, T0 + 60_000);
    expect(r.replicas).toBe(2);
    expect(r.utilization).toBe(100);
  });

  it('ships the lab HPA with a 30 s scale-down window', () => {
    expect(HPA).toContain('stabilizationWindowSeconds: 30');
    expect(DEPLOYMENT).toContain('cpu: 300m');
  });
});

function io(cols = 120, rows = 36) {
  let out = '';
  let err = '';
  const ctrl = new AbortController();
  const o: CmdIO & { onKey?: (fn: (k: string) => void) => () => void; press?: (k: string) => void } = {
    out: (s) => { out += s; }, err: (s) => { err += s; }, signal: ctrl.signal, cols, rows,
  };
  let key: ((k: string) => void) | undefined;
  o.onKey = (fn) => { key = fn; return () => { key = undefined; }; };
  o.press = (k) => key?.(k);
  return { io: o, get out() { return out; }, get err() { return err; }, abort: () => ctrl.abort() };
}

describe('cloudlab app: curl and hey', () => {
  it('curl prints headers, body and the status code', async () => {
    const net = network();
    const { rt } = runtimeWith(async () => memoryDb());
    void rt;
    net.handlers.set('x', async (req) => new Response(`${req.method} ${await req.text()}`, { status: 201, headers: { [POD_HEADER]: 'x' } }));
    const t = io();
    expect(await curl(['-s', '-i', '-X', 'POST', '-H', 'Content-Type: application/json', '-d', '{"item":"pond-salad"}', '-w', '\\n%{http_code}\\n', 'duckeats.duckeats.svc/orders'], t.io, net.fetch)).toBe(0);
    expect(t.out).toMatch(/^HTTP\/1\.1 201 Created\n/);
    expect(t.out).toContain('POST {"item":"pond-salad"}');
    expect(t.out.trim().endsWith('201')).toBe(true);
    const t2 = io();
    expect(await curl(['http://nowhere.svc/'], t2.io, async () => { throw new Error('could not resolve nowhere.svc'); })).toBe(6);
    expect(t2.err).toContain('Could not resolve host: nowhere.svc');
  });

  it('hey parses the lab command and the load generator reports a summary', async () => {
    const spec = parseHey(['-z', '3m', '-q', '100', '-c', '1', 'http://duckeats.duckeats.svc/orders', '-m', 'POST']);
    expect(spec).toMatchObject({ rate: 100, durationMs: 180_000, method: 'POST', url: 'http://duckeats.duckeats.svc/orders' });
    expect(typeof parseHey(['-q', '1000', 'x'])).toBe('string');
    const net = network();
    const bodies: string[] = [];
    net.handlers.set('x', async (req) => { bodies.push(await req.text()); return new Response('{}', { status: 201, headers: { [POD_HEADER]: 'x' } }); });
    const stats = new StatsHub(() => Date.now());
    const gen = new LoadGen(net.fetch, () => Date.now(), stats);
    const summary = await new Promise<string>((resolve) => gen.start({ url: 'http://duckeats.duckeats.svc/orders', method: 'POST', headers: [], rate: 200, durationMs: 0, count: 20 }, resolve));
    expect(summary).toContain('Requests/sec:');
    expect(summary).toContain('[201]\t20 responses');
    expect(JSON.parse(bodies[0]).item).toBeTruthy();
  });
});

describe('cloudlab app: dashboard', () => {
  const snap: DashSnapshot = {
    time: '21:14:03', rps: 98.4, p95: 142, errorRate: 0.031,
    rpsSeries: Array.from({ length: 120 }, (_, i) => (i > 60 ? 100 : 0)), p95Series: Array.from({ length: 120 }, (_, i) => i), errSeries: Array.from({ length: 120 }, () => 0.01),
    orders: 12345,
    hpa: { name: 'duckeats', current: 12, desired: 20, min: 2, max: 20, cpu: 180, target: 50, limited: 'at maxReplicas' },
    replicas: { desired: 20, ready: 18 }, pending: 2,
    pods: Array.from({ length: 20 }, (_, i) => ({ name: `duckeats-7d9f8c6b5-${String(i).padStart(5, 'x')}`, node: `srv${(i % 3) + 1}`, phase: i >= 18 ? 'Pending' : 'Running', ready: i < 18, cpu: i < 18 ? 400 + i * 10 : 0, request: 300, limit: 600 })),
    db: { name: 'orders-db', primary: 'orders-db-2', node: 'srv2', phase: 'Cluster in healthy state', reachable: true },
    load: 'load 100 rps (1m12s left)',
    nodes: [{ name: 'srv1', ready: true, cpu: 1800, capacity: 2000 }, { name: 'srv2', ready: true, cpu: 1800, capacity: 2000 }, { name: 'srv3', ready: false, cpu: 0, capacity: 2000 }],
  };

  it('renders a full screen of the given size', () => {
    for (const [cols, rows] of [[160, 45], [120, 36], [80, 24]]) {
      const lines = renderDashboard(snap, cols, rows).split('\r\n');
      expect(lines.length).toBe(rows);
      for (const l of lines) expect(vlen(l)).toBe(cols);
      const text = lines.join('\n').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
      expect(text).toContain('Requests/s  98.4');
      expect(text).toContain('replicas 12 → wanted 20');
      expect(text).toContain('2 Pending');
      expect(text).toContain('primary orders-db-2 on srv2');
      expect(text).toContain('q quit');
      if (rows >= 36) expect(text).toMatch(/duckeats-7d9f8c6b5-xxx18 +srv[0-9] +Pending/);
    }
    expect(chart([0, 4, 8], 3, 1)).toEqual([' ▄█']);
  });

  it('runs full screen and quits on q', async () => {
    const t = io(100, 30);
    const done = runDashboard({ snapshot: async () => snap }, t.io, 20);
    await new Promise((r) => setTimeout(r, 70));
    t.io.press!('q');
    expect(await done).toBe(0);
    expect(t.out.startsWith(ENTER)).toBe(true);
    expect(t.out.endsWith(LEAVE)).toBe(true);
    expect(t.out.split('DuckEats').length).toBeGreaterThan(2);
  });
});

// ---------------------------------------------------------------------------
// The module wired to a cluster: a small in-memory API server (lists, watches,
// merge patches, the scale and status subresources, and the aggregated
// metrics.k8s.io group routed to the handler the module registers).

function fakeApi() {
  const store = new Map<string, Obj>();
  let rv = 1;
  const watchers = new Set<{ coll: string; ns?: string; push: (type: string, o: Obj) => void }>();
  let apiService: ServiceHandler | undefined;
  const parse = (path: string) => {
    const m = /^(\/api\/v1|\/apis\/[^/]+\/[^/]+)(?:\/namespaces\/([^/]+))?\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?$/.exec(path);
    return m ? { prefix: m[1], ns: m[2], plural: m[3], name: m[4], sub: m[5] } : undefined;
  };
  const k = (prefix: string, plural: string, ns: string | undefined, name: string) => `${prefix}|${plural}|${ns ?? ''}|${name}`;
  const log: { rv: number; type: string; coll: string; o: Obj }[] = [];
  const notify = (type: string, prefix: string, plural: string, o: Obj) => {
    log.push({ rv, type, coll: `${prefix}|${plural}`, o });
    for (const w of watchers) if (w.coll === `${prefix}|${plural}` && (!w.ns || w.ns === o.metadata.namespace)) w.push(type, o);
  };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const merge = (a: Obj, b: Obj): Obj => {
    const out: Obj = { ...a };
    for (const [key, v] of Object.entries(b)) out[key] = v && typeof v === 'object' && !Array.isArray(v) && a[key] && typeof a[key] === 'object' ? merge(a[key], v) : v;
    return out;
  };
  const put = (prefix: string, plural: string, o: Obj, type = 'ADDED') => {
    o.metadata.resourceVersion = String(++rv);
    o.metadata.uid ??= `uid-${rv}`;
    store.set(k(prefix, plural, o.metadata.namespace, o.metadata.name), o);
    notify(type, prefix, plural, o);
    return o;
  };
  const f = async (path: string, init: { method?: string; body?: string; signal?: AbortSignal } = {}): Promise<Response> => {
    const url = new URL(path, 'http://api');
    const method = init.method ?? 'GET';
    if (url.pathname.startsWith('/apis/metrics.k8s.io/')) return apiService ? apiService(new Request(`https://api${path}`)) : json(503, { message: 'service unavailable' });
    const p = parse(url.pathname);
    if (!p) return json(404, {});
    if (!p.name) {
      if (method === 'POST') {
        const o = JSON.parse(init.body!);
        o.metadata.namespace ??= p.ns;
        if (store.has(k(p.prefix, p.plural, p.ns, o.metadata.name))) return json(409, {});
        return json(201, put(p.prefix, p.plural, o));
      }
      const sel = url.searchParams.get('labelSelector');
      const items = [...store.entries()].filter(([key, o]) => key.startsWith(`${p.prefix}|${p.plural}|`) && (!p.ns || o.metadata.namespace === p.ns) && (!sel || sel.split(',').every((t) => { const [a, b] = t.split('='); return o.metadata.labels?.[a] === b; }))).map(([, o]) => o);
      if (url.searchParams.get('watch')) {
        let ctl!: ReadableStreamDefaultController<Uint8Array>;
        const stream = new ReadableStream<Uint8Array>({ start(c) { ctl = c; } });
        const w = { coll: `${p.prefix}|${p.plural}`, ns: p.ns, push: (type: string, o: Obj) => { try { ctl.enqueue(new TextEncoder().encode(JSON.stringify({ type, object: o }) + '\n')); } catch { watchers.delete(w); } } };
        watchers.add(w);
        // Replay what happened since the list, as the watch cache does.
        const from = Number(url.searchParams.get('resourceVersion') ?? 0);
        for (const e of log) if (e.rv > from && e.coll === w.coll && (!p.ns || e.o.metadata.namespace === p.ns)) w.push(e.type, e.o);
        init.signal?.addEventListener('abort', () => { watchers.delete(w); try { ctl.close(); } catch { /* closed */ } });
        return new Response(stream, { status: 200 });
      }
      return json(200, { items, metadata: { resourceVersion: String(rv) } });
    }
    const key = k(p.prefix, p.plural, p.ns, p.name);
    const cur = store.get(key);
    if (!cur) return json(404, {});
    if (p.sub === 'scale') {
      if (method === 'PATCH') put(p.prefix, p.plural, merge(cur, { spec: { replicas: JSON.parse(init.body!).spec.replicas } }), 'MODIFIED');
      const d = store.get(key)!;
      return json(200, { spec: { replicas: d.spec.replicas }, status: { replicas: d.spec.replicas, selector: Object.entries(d.spec.selector.matchLabels).map(([a, b]) => `${a}=${b}`).join(',') } });
    }
    if (method === 'PATCH') return json(200, put(p.prefix, p.plural, merge(cur, JSON.parse(init.body!)), 'MODIFIED'));
    return json(200, cur);
  };
  return { f, put, store, setApiService: (h: ServiceHandler) => { apiService = h; } };
}

describe('cloudlab app: the module on a cluster', () => {
  it('serves DuckEats from labelled Ready pods, writes orders, serves metrics and runs the HPA', async () => {
    const { Kube } = await import('../src/engine/cozystack-kw/client');
    const { startApp, setDatabaseResolver } = await import('../src/engine/cloudlab/app/module');
    const api = fakeApi();
    const kube = new Kube(api.f);
    const net = network();
    const down: string[] = [];
    let clock = Date.now();
    const db = memoryDb();
    setDatabaseResolver(async (ns, cluster) => { expect(`${ns}/${cluster}`).toBe('duckeats/orders-db'); return db; });
    const iso = new Date().toISOString();
    for (const n of ['srv1', 'srv2', 'srv3']) api.put('/api/v1', 'nodes', { metadata: { name: n }, status: { allocatable: { cpu: '31800m' }, conditions: [{ type: 'Ready', status: 'True' }] } });
    api.put('/apis/apps/v1', 'deployments', { metadata: { name: 'duckeats', namespace: 'duckeats' }, spec: { replicas: 2, selector: { matchLabels: { app: 'duckeats' } } } });
    for (const [i, node] of [[0, 'srv1'], [1, 'srv2']] as const) api.put('/api/v1', 'pods', pod(`duckeats-${i}`, { node, labelled: false, start: Date.now() - 600_000 }));
    for (const [i, node, role] of [[1, 'srv2', 'primary'], [2, 'srv3', 'replica']] as const) {
      api.put('/api/v1', 'pods', { metadata: { name: `orders-db-${i}`, namespace: 'duckeats', labels: { 'cnpg.io/cluster': 'orders-db', 'cnpg.io/podRole': 'instance', 'cnpg.io/instanceRole': role } }, spec: { nodeName: node, containers: [{ name: 'postgres' }] }, status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True', lastTransitionTime: iso }] } });
    }
    api.put('/apis/postgresql.cnpg.io/v1', 'clusters', { metadata: { name: 'orders-db', namespace: 'duckeats' }, status: { currentPrimary: 'orders-db-1', phase: 'Cluster in healthy state' } });
    api.put('/api/v1', 'secrets', { metadata: { name: 'orders-db-app', namespace: 'duckeats' }, data: { uri: btoa('postgresql://app:pw@orders-db-rw.duckeats:5432/app') } });
    api.put('/apis/autoscaling/v2', 'horizontalpodautoscalers', { metadata: { name: 'duckeats', namespace: 'duckeats' }, spec: { minReplicas: 2, maxReplicas: 20, scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name: 'duckeats' }, metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: 50 } } }] } });

    const lab = {
      kube, nodes: { failed: () => down, fail() {}, async recover() {}, stop() {} }, log: () => {},
      command: () => {}, facts: () => {},
      serve: (m: { podLabel?: Record<string, string> }, fn: ServiceHandler) => net.serve(m, fn),
      fetch: (u: string, i?: RequestInit) => net.fetch(u, i),
      apiService: async (_g: string, _v: string, fn: ServiceHandler) => { api.setApiService(fn); },
      clock: () => clock,
    };
    const app = await startApp(lab as never, { hpaPeriodMs: 3_600_000 });
    try {
      const until = async (cond: () => boolean) => { for (let i = 0; i < 300 && !cond(); i++) await new Promise((r) => setTimeout(r, 10)); expect(cond()).toBe(true); };
      // The module labels both pods, then serves from each; the nodes get the lab's size.
      await until(() => app.runtime.pods.size === 2);
      await until(() => net.handlers.size === 2);
      expect(api.store.get('/api/v1|pods|duckeats|duckeats-0')!.metadata.labels[POD_LABEL]).toBe('duckeats-0');
      expect(api.store.get('/api/v1|nodes||srv1')!.status.allocatable.cpu).toBe('2');

      const r = await lab.fetch('http://duckeats.duckeats.svc/orders', { method: 'POST', body: '{"item":"duck-fries"}' });
      expect(r.status).toBe(201);
      expect(db.rows.length).toBe(1);
      expect((await app.facts()).totalOrders).toBe(1);

      // Metrics through the aggregated path, as kubectl top reads them.
      const pm = await kube.get('/apis/metrics.k8s.io/v1beta1/namespaces/duckeats/pods?labelSelector=app%3Dduckeats');
      expect(pm.items.length).toBe(2);
      expect((await kube.get('/apis/metrics.k8s.io/v1beta1/nodes')).items.length).toBe(3);

      // Load: about 30 requests per second on each of the two pods saturates their 600m.
      for (let s = 0; s < 4; s++) {
        await Promise.all(Array.from({ length: 60 }, () => lab.fetch('http://duckeats.duckeats.svc/healthz')));
        clock += 1000;
      }
      await app.hpa.syncAll();
      const hpa = await kube.get('/apis/autoscaling/v2/namespaces/duckeats/horizontalpodautoscalers/duckeats');
      expect(hpa.status.currentMetrics[0].resource.current.averageUtilization).toBeGreaterThan(100);
      expect(hpa.status.desiredReplicas).toBe(6);
      expect(api.store.get('/apis/apps/v1|deployments|duckeats|duckeats')!.spec.replicas).toBe(6);
      const ev = (await kube.get('/api/v1/namespaces/duckeats/events')).items;
      expect(ev[0].reason).toBe('SuccessfulRescale');
      expect(ev[0].message).toMatch(/^New size: 6; reason: cpu resource utilization/);

      // The primary's node loses power: the pod on it times out, the other answers 503 with the reason.
      down.push('srv2');
      clock += 1500;
      let via0: Response | undefined;
      for (let i = 0; i < 4 && !via0; i++) {
        const x = await lab.fetch('http://duckeats.duckeats.svc/orders', { method: 'POST', body: '{}' });
        if (x.headers.get(POD_HEADER) === 'duckeats-0') via0 = x;
        else expect(x.status).toBe(504);
      }
      expect(via0?.status).toBe(503);
      expect((await via0!.json()).error).toMatch(/^database unavailable: .*orders-db-rw\.duckeats.*timeout/);

      const facts = await app.facts();
      expect(facts).toMatchObject({ replicas: 6, hpaDesired: 6, totalOrders: null, dbPrimary: 'orders-db-1', dbPrimaryNode: 'srv2' });
      const text = renderDashboard(await app.snapshot(), 120, 36).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
      expect(text).toContain('primary orders-db-1 on srv2');
      expect(text).toContain('srv2 powered off');
    } finally {
      app.stop();
    }
  }, 30_000);
});
