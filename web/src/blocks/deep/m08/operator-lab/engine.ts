// The engine of the operator lab of module 8: the learner's reconcile(site, k)
// runs as a controller-runtime controller does, on the kube-lite simulator.
// An informer turns every change of a Website, and of a Deployment owned by
// a Website, into the key of that Website; the work queue holds each key
// once; one worker takes a key, hands reconcile the object from the cache and
// applies the writes it returns with the controller's permissions; a thrown
// error puts the key back after a growing pause. The DNS zone outside the
// cluster is the ConfigMap `zone` in the namespace `dns`.
//
// The learner's code never gets a live client: it runs in the sandbox of
// kube-lite (sandbox.ts) on a snapshot and returns actions. CLIENT_EXTRA adds
// to its client the two calls the operator needs beyond create, update and
// delete: a write of status and a helper that sets a condition the way
// meta.SetStatusCondition of apimachinery does.

import { ApiError, Cluster } from '../../../../engine/kube-lite/cluster';
import { reconcileInProcess, type ReconcileResult } from '../../../../engine/kube-lite/sandbox';
import type { Obj } from '../../../../engine/kube-lite/util';
import { WEBSITE_CRD } from '../files';
import YAML from 'yaml';

export const FINALIZER = 'web.example.com/dns-record';

export const CLIENT_EXTRA = `
k.updateStatus = (obj) => { __actions.push({ op: 'status', obj: __clone(obj) }); };
k.setCondition = (obj, c) => {
  obj.status = obj.status || {};
  const list = obj.status.conditions = obj.status.conditions || [];
  const next = Object.assign({ observedGeneration: obj.metadata.generation }, c);
  const old = list.find((x) => x.type === c.type);
  if (!old) { list.push(Object.assign(next, { lastTransitionTime: k.now() })); return true; }
  const changed = old.status !== next.status || old.reason !== next.reason || old.message !== next.message || old.observedGeneration !== next.observedGeneration;
  if (old.status !== next.status) old.lastTransitionTime = k.now();
  Object.assign(old, next);
  return changed;
};
k.now = () => __obj.__now || '2026-12-03T10:00:00Z';
`;

/** The learner's code with the extra calls of the client in front of it. */
export const withClient = (code: string) => `${CLIENT_EXTRA}\n${code}`;

export type Run = (code: string, obj: Obj, world: Obj[]) => Promise<ReconcileResult>;
export const inProcess: Run = async (code, obj, world) => reconcileInProcess(code, obj, world);

export interface LogLine { who: 'you' | 'informer' | 'queue' | 'worker' | 'api' | 'error'; text: string }

const keyOf = (o: Obj) => `${o.metadata.namespace ?? ''}/${o.metadata.name}`;

/** What the operator may touch: its ServiceAccount's RBAC. */
const GRANT: Record<string, string[]> = {
  Website: ['update', 'status'],
  Deployment: ['create', 'update', 'delete'],
  ConfigMap: ['create', 'update'],
};

export class OperatorSim {
  readonly c: Cluster;
  /** Keys waiting, in order; each at most once. */
  queue: string[] = [];
  /** Keys put back after an error: the tick when they are due and the number of failures. */
  later = new Map<string, { at: number; failures: number }>();
  /** Failures in a row per key; a success forgets them, as the rate limiter of the work queue does. */
  failures = new Map<string, number>();
  tick = 0;
  calls = 0;
  /** Writes the operator made that changed something. */
  writes = 0;
  running = true;
  log: LogLine[] = [];

  constructor(seed = 7) {
    this.c = new Cluster({ nodes: ['cp-1', 'worker-1'], seed });
    this.c.create(YAML.parse(WEBSITE_CRD));
    this.c.create({ apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'dns' } });
    this.c.create({ apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: 'zone', namespace: 'dns' }, data: {} });
    // The informer: every change of a Website or of a Deployment it owns becomes the Website's key.
    // A deleted object arrives without its body: the informer remembers the owners it last saw.
    const owners = new Map<string, string>();
    this.c.on((ch, obj) => {
      if (ch.kind === 'Website') this.enqueue(`${ch.ns}/${ch.name}`, `Website ${ch.name} ${ch.type}`);
      else if (ch.kind === 'Deployment') {
        const k = `${ch.ns}/${ch.name}`;
        const owner = obj ? (obj.metadata.ownerReferences ?? []).find((r: Obj) => r.kind === 'Website' && r.controller)?.name : owners.get(k);
        if (obj && owner) owners.set(k, owner);
        if (!obj) owners.delete(k);
        if (owner) this.enqueue(`${ch.ns}/${owner}`, `Deployment ${ch.name} ${ch.type}, owner Website ${owner}`);
      }
    });
  }

  enqueue(key: string, why: string) {
    if (!this.running) return;
    if (this.queue.includes(key)) {
      this.log.push({ who: 'informer', text: `${why} → ${key} is already in the queue` });
      return;
    }
    this.queue.push(key);
    this.log.push({ who: 'informer', text: `${why} → queue: ${key}` });
  }

  /** The cache the controller reads: every object except the noise of the cluster. */
  world(): Obj[] {
    return this.c.all().filter((o) => !['Event', 'Lease', 'Node', 'EndpointSlice', 'Endpoints'].includes(o.kind));
  }

  website(name = 'blog'): Obj | undefined {
    return this.c.get('Website', 'default', name);
  }

  /** A change of the world by the learner's button (not the operator). */
  act(label: string, fn: (c: Cluster) => void): string | null {
    this.log.push({ who: 'you', text: label });
    try {
      fn(this.c);
      return null;
    } catch (e) {
      const msg = e instanceof ApiError ? e.print() : String(e);
      this.log.push({ who: 'api', text: msg });
      return msg;
    }
  }

  /** Stop the operator: the queue and its cache are gone, as when its pod restarts. */
  stop() {
    this.running = false;
    this.queue = [];
    this.later.clear();
    this.failures.clear();
    this.log.push({ who: 'queue', text: 'operator stopped: the queue and the cache are gone' });
  }

  /** Start it again: the informer lists every Website once, so every key comes back. */
  start() {
    this.running = true;
    this.log.push({ who: 'queue', text: 'operator started: the informer lists all Websites' });
    for (const s of this.c.list('Website')) this.enqueue(keyOf(s), `list: Website ${s.metadata.name}`);
  }

  /**
   * One tick: due retries come back, the worker takes one key and runs
   * reconcile, the cluster's own controllers move one second forward.
   */
  async step(code: string, run: Run = inProcess): Promise<{ key?: string; error?: string }> {
    this.tick++;
    for (const [key, x] of [...this.later]) if (x.at <= this.tick) {
      this.later.delete(key);
      this.enqueue(key, `retry after ${x.failures} failure${x.failures > 1 ? 's' : ''}`);
    }
    const key = this.running ? this.queue.shift() : undefined;
    let error: string | undefined;
    if (key) {
      const [ns, name] = key.split('/');
      const obj = this.c.get('Website', ns, name);
      if (!obj) this.log.push({ who: 'worker', text: `${key}: not in the cache any more, nothing to do` });
      else {
        this.calls++;
        const r = await run(withClient(code), { ...obj, __now: new Date(this.c.now).toISOString() }, this.world());
        for (const l of r.logs) this.log.push({ who: 'worker', text: `console: ${l}` });
        if (!r.ok) error = r.error;
        else {
          const errs = this.apply(r.actions as Obj[]);
          if (errs.length) error = errs[0];
          if (!r.actions.length) this.log.push({ who: 'worker', text: `reconcile ${key}: nothing to change` });
        }
        if (error) {
          const failures = (this.failures.get(key) ?? 0) + 1;
          this.failures.set(key, failures);
          const delay = Math.min(2 ** (failures - 1), 8);
          this.later.set(key, { at: this.tick + delay, failures });
          this.log.push({ who: 'error', text: `reconcile ${key}: ${error} → back into the queue in ${delay} s` });
        } else this.failures.delete(key);
      }
    }
    this.c.advance(1000);
    return { key, error };
  }

  /** Apply the operator's writes with its permissions; returns the errors. */
  private apply(actions: Obj[]): string[] {
    const errs: string[] = [];
    {
      for (const a of actions.slice(0, 20)) {
        const kind: string = a.op === 'delete' ? a.kind : a.obj?.kind;
        const verb: string = a.op;
        if (!GRANT[kind]?.includes(verb)) {
          const msg = `Error from server (Forbidden): ${String(kind ?? 'unknown').toLowerCase()}s is forbidden: User "system:serviceaccount:default:website-operator" cannot ${verb === 'status' ? 'update' : verb} resource "${String(kind ?? '').toLowerCase()}s${verb === 'status' ? '/status' : ''}"`;
          this.log.push({ who: 'api', text: msg });
          errs.push(msg);
          continue;
        }
        const before = this.c.rv;
        try {
          if (a.op === 'create') {
            const o = this.c.create(a.obj);
            this.log.push({ who: 'api', text: `created ${o.kind} ${o.metadata.namespace}/${o.metadata.name}` });
          } else if (a.op === 'update') {
            const cur = this.c.get(a.obj.kind, a.obj.metadata?.namespace, a.obj.metadata?.name);
            if (!cur) throw new ApiError(404, 'NotFound', `${String(a.obj.kind).toLowerCase()}s "${a.obj.metadata?.name}" not found`);
            const next = { ...a.obj, metadata: { ...cur.metadata, ...a.obj.metadata, resourceVersion: cur.metadata.resourceVersion }, status: cur.status };
            delete next.__now;
            this.c.replace(next);
            this.log.push({ who: 'api', text: this.c.rv === before ? `update ${a.obj.kind} ${a.obj.metadata?.name}: no change` : `updated ${a.obj.kind} ${a.obj.metadata?.name}` });
          } else if (a.op === 'status') {
            this.c.patch(a.obj.kind, a.obj.metadata?.namespace, a.obj.metadata?.name, { status: a.obj.status ?? {} }, { status: true });
            this.log.push({ who: 'api', text: this.c.rv === before ? `status of ${a.obj.kind} ${a.obj.metadata?.name}: no change` : `updated the status of ${a.obj.kind} ${a.obj.metadata?.name}` });
          } else {
            this.c.delete(a.kind, a.namespace, a.name);
            this.log.push({ who: 'api', text: `deleted ${a.kind} ${a.namespace}/${a.name}` });
          }
        } catch (e) {
          const msg = e instanceof ApiError ? e.print() : String(e);
          this.log.push({ who: 'api', text: msg });
          errs.push(msg);
        }
        if (this.c.rv !== before) this.writes++;
      }
    }
    return errs;
  }

  /** Run ticks until the queue and the retries are empty (at most `max`). */
  async settle(code: string, run: Run = inProcess, max = 40) {
    for (let i = 0; i < max && (this.queue.length || this.later.size); i++) await this.step(code, run);
    // A few quiet ticks let the Deployment controller and the pods catch up, which may enqueue again.
    for (let j = 0; j < 4; j++) {
      await this.step(code, run);
      for (let i = 0; i < max && (this.queue.length || this.later.size); i++) await this.step(code, run);
    }
  }
}

// ── the world of the exercises ──

export const blog = (replicas = 2): Obj => ({ apiVersion: 'web.example.com/v1', kind: 'Website', metadata: { name: 'blog', namespace: 'default' }, spec: { image: 'trainer/web:1.0', replicas, domain: 'blog.example.com' } });

export const zoneRecord = (s: OperatorSim, name = 'blog') => s.c.get('ConfigMap', 'dns', 'zone')?.data?.[`default.${name}`];
export const deploymentOf = (s: OperatorSim, name = 'blog') => s.c.get('Deployment', 'default', name);
export const ownedBy = (d: Obj | undefined, site: Obj | undefined) => !!d && !!site && (d.metadata.ownerReferences ?? []).some((r: Obj) => r.controller && r.uid === site.metadata.uid);
export const readyCondition = (site: Obj | undefined) => (site?.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');

/** The properties the scenario of the lab checks, in order. */
export interface Property { id: string; ok: boolean }

/**
 * The perturbation scenario of the full lab (the same steps as
 * tools/deep-operator/verify.sh for the Go operator): converge; a deleted
 * Deployment comes back; the Deployment follows spec.replicas and status
 * follows the generation; a restart with nothing to change writes nothing;
 * no duplicates; deleting the Website removes the record and, through the
 * garbage collector, the Deployment.
 */
export async function scenario(code: string, run: Run = inProcess): Promise<Property[]> {
  const s = new OperatorSim(11);
  const out: Property[] = [];
  const p = (id: string, ok: boolean) => out.push({ id, ok });
  s.act('create Website blog', (c) => c.create(blog(2)));
  await s.settle(code, run);
  let site = s.website();
  p('owned', ownedBy(deploymentOf(s), site) && deploymentOf(s)?.spec.replicas === 2);
  p('finalizer', (site?.metadata.finalizers ?? []).includes(FINALIZER));
  p('record', zoneRecord(s) === 'blog.example.com');
  p('status', readyCondition(site)?.observedGeneration === site?.metadata.generation);
  s.act('delete Deployment blog', (c) => c.delete('Deployment', 'default', 'blog'));
  await s.settle(code, run);
  p('repair', ownedBy(deploymentOf(s), s.website()));
  s.act('Website blog: replicas 2 → 4', (c) => c.patch('Website', 'default', 'blog', { spec: { replicas: 4 } }));
  await s.settle(code, run);
  site = s.website();
  p('follow', deploymentOf(s)?.spec.replicas === 4);
  p('generation', readyCondition(site)?.observedGeneration === site?.metadata.generation && (site?.metadata.generation ?? 0) > 1);
  s.stop();
  s.start();
  const writes = s.writes;
  await s.settle(code, run);
  p('idle', s.writes === writes);
  p('single', s.c.list('Deployment', 'default').filter((d) => (d.metadata.ownerReferences ?? []).some((r: Obj) => r.kind === 'Website')).length === 1);
  s.act('delete Website blog', (c) => c.delete('Website', 'default', 'blog'));
  await s.settle(code, run);
  p('gone', !s.website());
  p('unrecorded', zoneRecord(s) === undefined);
  p('collected', !deploymentOf(s));
  return out;
}
