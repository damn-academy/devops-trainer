// DuckEats, the lab's food-ordering service, as it runs in the pods of
// Deployment duckeats. Every Ready pod serves HTTP on the in-tab service
// network (lab.serve); the platform balances the Service's traffic across
// the registered pods. A pod stops serving the moment it is no longer Ready
// or is deleted. Orders go to the Postgres of the CloudNativePG cluster that
// the DATABASE_URL secret points to.

import type { Obj } from '../../cozystack-kw/client';
import type { ServiceHandler } from '../types';
import { cpuMilli, podLoad, RateCounter, requestOutcome, StatsHub, type PodLoad } from './model';

export const NAMESPACE = 'duckeats';
export const APP = 'duckeats';
/** A label of our own that names the pod, so each pod gets its own handler on the service network. */
export const POD_LABEL = 'duckeats.damn.academy/pod';
export const POD_HEADER = 'x-duckeats-pod';

export const MENU = [
  { id: 'quackburger', name: 'Quack Burger', price: 8.5 },
  { id: 'pond-salad', name: 'Pond Salad', price: 6.0 },
  { id: 'bread-crumbs', name: 'Bread Crumbs', price: 2.5 },
  { id: 'duck-fries', name: 'Duck Fries', price: 3.5 },
  { id: 'lake-lemonade', name: 'Lake Lemonade', price: 2.0 },
];

/** The part of PGlite the app uses. */
export interface SqlDb {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<unknown>;
}

export class DbUnavailable extends Error {}

export interface RuntimeDeps {
  now(): number;
  serve(match: { namespace: string; service?: string; podLabel?: Record<string, string> }, fn: ServiceHandler): () => void;
  /** Adds POD_LABEL to a pod. */
  labelPod(pod: Obj): Promise<void>;
  /** The orders database; throws DbUnavailable with a reason when it cannot be reached. */
  db(): Promise<SqlDb>;
  downNodes(): string[];
  log(s: string): void;
  sleep?(ms: number): Promise<void>;
  random?(): number;
}

export interface PodState {
  name: string;
  node: string;
  phase: string;
  ready: boolean;
  serving: boolean;
  requestMilli: number;
  limitMilli: number;
  counter: RateCounter;
  pod: Obj;
  unserve?: () => void;
  /** The pod's log, as kubectl logs shows it: the newest lines, at most LOG_LINES. */
  log: string[];
}

const LOG_LINES = 200;

export function isReady(pod: Obj): boolean {
  return pod.status?.phase === 'Running' && !pod.metadata.deletionTimestamp && (pod.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
}

function sumCpu(pod: Obj, kind: 'requests' | 'limits'): number {
  return (pod.spec?.containers ?? []).reduce((s: number, c: Obj) => s + cpuMilli(c.resources?.[kind]?.cpu), 0);
}

const tablesReady = new WeakSet<object>();

const json = (status: number, body: unknown, pod: string) => new Response(JSON.stringify(body, null, 2) + '\n', { status, headers: { 'Content-Type': 'application/json', [POD_HEADER]: pod } });

export class DuckEatsRuntime {
  readonly pods = new Map<string, PodState>();
  readonly orderRate: RateCounter;
  private sleep: (ms: number) => Promise<void>;
  private random: () => number;

  constructor(private deps: RuntimeDeps, readonly stats: StatsHub) {
    this.orderRate = new RateCounter(deps.now);
    this.sleep = deps.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.random = deps.random ?? Math.random;
  }

  /** Feed of pod events of the app (an informer on namespace duckeats, label app=duckeats). */
  onPod(type: 'ADDED' | 'MODIFIED' | 'DELETED', pod: Obj): void {
    const name: string = pod.metadata.name;
    if (type === 'DELETED') {
      const s = this.pods.get(name);
      s?.unserve?.();
      this.pods.delete(name);
      return;
    }
    let s = this.pods.get(name);
    if (!s) {
      s = { name, node: '', phase: '', ready: false, serving: false, requestMilli: 0, limitMilli: 0, counter: new RateCounter(this.deps.now), pod, log: [] };
      this.pods.set(name, s);
    }
    s.pod = pod;
    s.node = pod.spec?.nodeName ?? '';
    // The program starts once the scheduler has put the pod on a node, so the log names it.
    if (!s.log.length && s.node) {
      this.logLine(s, `duckeats 1.0 starting on node ${s.node}`);
      this.logLine(s, 'reading DATABASE_URL from the environment (secret orders-db-app, key uri)');
    }
    s.phase = pod.metadata.deletionTimestamp ? 'Terminating' : pod.status?.phase ?? 'Pending';
    s.requestMilli = sumCpu(pod, 'requests');
    s.limitMilli = sumCpu(pod, 'limits');
    s.ready = isReady(pod);
    const labelled = pod.metadata.labels?.[POD_LABEL] === name;
    if (!labelled && !pod.metadata.deletionTimestamp) void this.deps.labelPod(pod).catch((e) => this.deps.log(`duckeats: label ${name}: ${String(e)}`));
    const want = s.ready && labelled;
    if (want && !s.serving) {
      s.unserve = this.deps.serve({ namespace: NAMESPACE, service: APP, podLabel: { [POD_LABEL]: name } }, this.handler(name));
      s.serving = true;
      this.logLine(s, 'listening on :8080; ready (GET /healthz answers ok)');
    } else if (!want && s.serving) {
      s.unserve?.();
      s.unserve = undefined;
      s.serving = false;
    }
  }

  private logLine(s: PodState, line: string): void {
    s.log.push(`${new Date(this.deps.now()).toISOString().replace(/\.\d+Z$/, 'Z')} ${line}`);
    if (s.log.length > LOG_LINES) s.log.splice(0, s.log.length - LOG_LINES);
  }

  /** The log of a pod of the app, or undefined when there is no such pod. */
  logs(name: string): string[] | undefined {
    return this.pods.get(name)?.log;
  }

  load(name: string): PodLoad {
    const s = this.pods.get(name);
    if (!s) return podLoad(0, 0);
    return podLoad(s.counter.rps(), s.limitMilli);
  }

  /** The HTTP server of one pod. */
  handler(name: string): ServiceHandler {
    return async (req) => {
      const s = this.pods.get(name);
      const t0 = this.deps.now();
      if (!s || !s.serving) return new Response('upstream connect error or disconnect/reset before headers. reset reason: connection refused\n', { status: 503 });
      if (this.deps.downNodes().includes(s.node)) {
        // The node lost power: the endpoint is still listed until the node is marked NotReady, and connections to it time out.
        await this.sleep(2000);
        this.stats.record(2000, false);
        return new Response('upstream request timeout\n', { status: 504 });
      }
      s.counter.hit();
      const load = podLoad(s.counter.rps(), s.limitMilli);
      const fate = requestOutcome(load, s.limitMilli, this.random());
      await this.sleep(fate.latencyMs);
      let res: Response;
      if (fate.shed) res = json(503, { error: `${name} is overloaded: CPU at its limit (${s.limitMilli}m), request dropped` }, name);
      else res = await this.route(req, s).catch((e) => json(500, { error: String(e) }, name));
      const path = new URL(req.url, 'http://duckeats').pathname;
      if (path !== '/healthz') {
        let detail = '';
        if (res.status >= 400) detail = await res.clone().json().then((b: { error?: string }) => b.error ?? '', () => '');
        else if (req.method === 'POST' && path.startsWith('/orders')) detail = await res.clone().json().then((b: { id?: number; item?: string }) => `order ${b.id} (${b.item}) written to the orders table`, () => '');
        this.logLine(s, `${req.method} ${path} ${res.status} ${this.deps.now() - t0}ms${detail ? ` ${detail}` : ''}`);
      }
      this.stats.record(this.deps.now() - t0, res.status < 500);
      return res;
    };
  }

  private async route(req: Request, s: PodState): Promise<Response> {
    const url = new URL(req.url, 'http://duckeats');
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/healthz') return new Response('ok\n', { status: 200, headers: { [POD_HEADER]: s.name } });
    if (path === '/' && req.method === 'GET') {
      const banner = [
        '   __',
        ' <(o )___     DuckEats: food for hungry ducks',
        '  ( ._> /     pod  ' + s.name,
        '   `---\'      node ' + s.node,
        '',
        'GET /menu   GET /orders   POST /orders {"item":"quackburger"}',
        '',
      ].join('\n');
      return new Response(banner, { status: 200, headers: { 'Content-Type': 'text/plain', [POD_HEADER]: s.name } });
    }
    if (path === '/menu' && req.method === 'GET') return json(200, { pod: s.name, menu: MENU }, s.name);
    if (path === '/orders') {
      if (req.method === 'POST') return this.createOrder(req, s);
      if (req.method === 'GET') return this.listOrders(s);
      return json(405, { error: `method ${req.method} not allowed` }, s.name);
    }
    return json(404, { error: `no route for ${req.method} ${path}` }, s.name);
  }

  private async withDb<T>(s: PodState, fn: (db: SqlDb) => Promise<T>): Promise<T | Response> {
    let db: SqlDb;
    try {
      db = await this.deps.db();
    } catch (e) {
      return json(503, { error: `database unavailable: ${e instanceof Error ? e.message : String(e)}` }, s.name);
    }
    if (!tablesReady.has(db as object)) {
      await db.exec('CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, item text NOT NULL, qty integer NOT NULL DEFAULT 1, pod text, node text, created_at timestamptz NOT NULL DEFAULT now())');
      tablesReady.add(db as object);
    }
    return fn(db);
  }

  private async createOrder(req: Request, s: PodState): Promise<Response> {
    const text = await req.text().catch(() => '');
    let item = '';
    let qty = 1;
    if (text.trim()) {
      try {
        const o = JSON.parse(text);
        item = String(o.item ?? '');
        qty = Number(o.qty ?? 1);
      } catch {
        const p = new URLSearchParams(text);
        item = p.get('item') ?? '';
        qty = Number(p.get('qty') ?? 1);
      }
    }
    if (!item) item = MENU[Math.floor(this.random() * MENU.length)].id;
    if (!MENU.some((m) => m.id === item)) return json(400, { error: `unknown item "${item}"; see GET /menu` }, s.name);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) return json(400, { error: 'qty must be an integer from 1 to 100' }, s.name);
    const r = await this.withDb(s, async (db) => {
      const row = (await db.query<{ id: number; created_at: unknown }>('INSERT INTO orders (item, qty, pod, node) VALUES ($1, $2, $3, $4) RETURNING id, created_at', [item, qty, s.name, s.node])).rows[0];
      this.orderRate.hit();
      return json(201, { id: row.id, item, qty, pod: s.name, node: s.node }, s.name);
    });
    return r;
  }

  private async listOrders(s: PodState): Promise<Response> {
    return this.withDb(s, async (db) => {
      const count = Number((await db.query<{ n: number | string }>('SELECT count(*)::int AS n FROM orders')).rows[0]?.n ?? 0);
      const last = (await db.query('SELECT id, item, qty, pod, node, created_at FROM orders ORDER BY id DESC LIMIT 5')).rows;
      return json(200, { count, last, pod: s.name }, s.name);
    });
  }

  /** Total orders in the database, or undefined when it cannot be reached. */
  async totalOrders(): Promise<number | undefined> {
    try {
      const db = await this.deps.db();
      if (!tablesReady.has(db as object)) {
        const t = await db.query<{ t: string | null }>("SELECT to_regclass('public.orders')::text AS t");
        if (!t.rows[0]?.t) return 0;
      }
      return Number((await db.query<{ n: number | string }>('SELECT count(*)::int AS n FROM orders')).rows[0]?.n ?? 0);
    } catch {
      return undefined;
    }
  }

  stop(): void {
    for (const s of this.pods.values()) s.unserve?.();
    this.pods.clear();
  }
}
