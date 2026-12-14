// Flux's source-controller and kustomize-controller, emulated in the tab
// against the real kube-apiserver.
//
// source-controller: for every GitRepository it fetches the branch head from
// the tab's git server and stores an artifact (a snapshot of the tree) with
// the revision main@sha1:<commit>.
//
// kustomize-controller: for every Kustomization it builds the path of the
// source artifact with kustomize, then applies each object with server-side
// apply (field manager kustomize-controller, force) after a server-side
// dry run that tells created, configured and unchanged apart, as the real
// controller does. With prune it deletes objects of the previous inventory
// that left git. It runs again every interval, so a change made by hand
// (kubectl scale, kubectl edit) is overwritten: drift correction. A field
// the manifests omit (spec.replicas under an HPA) is not owned by
// kustomize-controller and stays as the HPA set it.

import { apiPath, ApiError, Kube, now, setCondition, type Obj } from '../../cozystack-kw/client';
import { CONTROLLERS, FLUX_NS, KUSTOMIZE, SOURCE } from './crds';
import type { GitServer, Tree } from './git';
import { build } from './kustomize';

export const MANAGER = 'kustomize-controller';

export function parseDuration(s: string | undefined, def = 60_000): number {
  if (!s) return def;
  let ms = 0;
  for (const m of s.matchAll(/([0-9.]+)(ms|s|m|h)/g)) ms += Number(m[1]) * { ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[m[2] as 'ms']!;
  return ms || def;
}

export interface Artifact {
  revision: string;
  tree: Tree;
  message: string;
}

export interface GitopsStats {
  driftCorrections: number;
  lastDrift?: string;
  applies: number;
  prunes: number;
}

interface Resource { plural: string; namespaced: boolean; apiVersion: string }

const REQUESTED = 'reconcile.fluxcd.io/requestedAt';
const key = (o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`;

function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical((v as Obj)[k])]));
  return v;
}

/** The part of an object a dry run can change: everything but status and server bookkeeping. */
function comparable(o: Obj): string {
  const c = structuredClone(o);
  delete c.status;
  for (const f of ['managedFields', 'resourceVersion', 'generation', 'creationTimestamp', 'uid', 'selfLink']) delete c.metadata?.[f];
  return JSON.stringify(canonical(c));
}

/** Inventory entry id, as Flux writes it: <namespace>_<name>_<group>_<kind>. */
export function inventoryId(o: Obj): string {
  const group = String(o.apiVersion).includes('/') ? String(o.apiVersion).split('/')[0] : '';
  return `${o.metadata.namespace ?? ''}_${o.metadata.name}_${group}_${o.kind}`;
}

function objectRef(o: Obj): string {
  return o.metadata.namespace ? `${o.kind}/${o.metadata.namespace}/${o.metadata.name}` : `${o.kind}/${o.metadata.name}`;
}

const ORDER = ['CustomResourceDefinition', 'Namespace', 'ClusterRole', 'ClusterRoleBinding', 'ServiceAccount', 'Role', 'RoleBinding', 'Secret', 'ConfigMap', 'PersistentVolumeClaim', 'Service'];
const rank = (k: string) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length);

export class FluxControllers {
  readonly artifacts = new Map<string, Artifact>();
  readonly stats: GitopsStats = { driftCorrections: 0, applies: 0, prunes: 0 };
  private nextRun = new Map<string, number>();
  private resources = new WeakMap<Kube, Map<string, Resource | null>>();
  private busy = false;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private kube: Kube, private git: GitServer, private clock: () => number, private log: (s: string) => void = () => {}, private target?: (kustomization: Obj) => Promise<Kube>) {}

  start(periodMs = 1000): void {
    this.timer = setInterval(() => void this.tick().catch((e) => this.log(`Flux: ${String(e)}`)), periodMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /** Whether flux install has put the controllers in the cluster. */
  async installed(): Promise<boolean> {
    const list = await this.kube.getOr(`/apis/apps/v1/namespaces/${FLUX_NS}/deployments`);
    const names = new Set((list?.items ?? []).map((d: Obj) => d.metadata.name));
    return names.has('source-controller') && names.has('kustomize-controller');
  }

  /** One pass of both controllers over every object that is due. */
  async tick(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (!(await this.installed())) return;
      const repos = (await this.kube.getOr(`/apis/${SOURCE}/gitrepositories`))?.items ?? [];
      for (const r of repos) if (this.due(`git:${key(r)}`, r)) await this.reconcileSource(r).catch((e) => this.log(`source-controller: ${key(r)}: ${String(e)}`));
      const fresh = repos.length ? (await this.kube.getOr(`/apis/${SOURCE}/gitrepositories`))?.items ?? [] : repos;
      const kss = (await this.kube.getOr(`/apis/${KUSTOMIZE}/kustomizations`))?.items ?? [];
      for (const k of kss) {
        const src = this.sourceOf(k, fresh);
        const srcRev = src?.status?.artifact?.revision;
        const newRev = !!srcRev && srcRev !== k.status?.lastAttemptedRevision;
        if (newRev || this.due(`ks:${key(k)}`, k)) await this.reconcileKustomization(k, src).catch((e) => this.log(`kustomize-controller: ${key(k)}: ${String(e)}`));
      }
    } finally {
      this.busy = false;
    }
  }

  private due(id: string, o: Obj): boolean {
    if (o.spec?.suspend) return false;
    const req = o.metadata.annotations?.[REQUESTED];
    if (req && req !== o.status?.lastHandledReconcileAt) return true;
    if (o.metadata.generation !== o.status?.observedGeneration) return true;
    return this.clock() >= (this.nextRun.get(id) ?? 0);
  }

  private sourceOf(k: Obj, repos: Obj[]): Obj | undefined {
    const ref = k.spec?.sourceRef ?? {};
    if (ref.kind !== 'GitRepository') return undefined;
    const ns = ref.namespace ?? k.metadata.namespace;
    return repos.find((r) => r.metadata.name === ref.name && r.metadata.namespace === ns);
  }

  private async event(o: Obj, component: string, type: 'Normal' | 'Warning', reason: string, message: string): Promise<void> {
    const t = now();
    const hex = (this.clock() * 1000 + Math.floor(Math.random() * 1000)).toString(16).slice(-16);
    await this.kube.create(`/api/v1/namespaces/${o.metadata.namespace}/events`, {
      apiVersion: 'v1', kind: 'Event',
      metadata: { name: `${o.metadata.name}.${hex}`, namespace: o.metadata.namespace },
      involvedObject: { apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, namespace: o.metadata.namespace, uid: o.metadata.uid, resourceVersion: o.metadata.resourceVersion },
      reason, message, type, count: 1, firstTimestamp: t, lastTimestamp: t,
      source: { component }, reportingComponent: component, reportingInstance: `${component}-7d9f8b6c5-x2x4p`,
    }).catch(() => undefined);
    this.log(`${component}: ${o.kind}/${o.metadata.name}: ${message.split('\n').join('; ')}`);
  }

  private async setStatus(apiVersion: string, plural: string, o: Obj, status: Obj): Promise<void> {
    await this.kube.merge(apiPath(apiVersion, plural, o.metadata.namespace, o.metadata.name, 'status'), { status });
  }

  async reconcileSource(r: Obj): Promise<void> {
    const t0 = this.clock();
    const interval = parseDuration(r.spec?.interval);
    this.nextRun.set(`git:${key(r)}`, t0 + interval);
    const handled = r.metadata.annotations?.[REQUESTED];
    const base = { observedGeneration: r.metadata.generation, ...(handled ? { lastHandledReconcileAt: handled } : {}) };
    const repo = this.git.lookup(r.spec?.url ?? '');
    const branch = r.spec?.ref?.branch ?? 'main';
    const head = repo ? this.git.head(repo, branch) : undefined;
    if (!head) {
      const msg = !repo
        ? `failed to checkout and determine revision: unable to clone '${r.spec?.url}': repository not found: git repository: '${r.spec?.url}'`
        : `failed to checkout and determine revision: unable to clone '${r.spec?.url}': couldn't find remote ref "refs/heads/${branch}"`;
      let conds = setCondition(r.status?.conditions, { type: 'Ready', status: 'False', reason: 'GitOperationFailed', message: msg, observedGeneration: r.metadata.generation });
      conds = setCondition(conds, { type: 'FetchFailed', status: 'True', reason: 'GitOperationFailed', message: msg, observedGeneration: r.metadata.generation });
      if (r.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.message !== msg) await this.event(r, 'source-controller', 'Warning', 'GitOperationFailed', msg);
      await this.setStatus(SOURCE, 'gitrepositories', r, { ...base, conditions: conds });
      return;
    }
    const revision = `${branch}@sha1:${head.sha}`;
    const prev = r.status?.artifact?.revision;
    if (!this.artifacts.has(revision)) this.artifacts.set(revision, { revision, tree: new Map(head.tree), message: head.message });
    const body = [...head.tree].map(([p, c]) => `${p}\0${c}`).join('\n');
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const msg = `stored artifact for revision '${revision}'`;
    let conds = (r.status?.conditions ?? []).filter((c: Obj) => c.type !== 'FetchFailed');
    conds = setCondition(conds, { type: 'Ready', status: 'True', reason: 'Succeeded', message: msg, observedGeneration: r.metadata.generation });
    conds = setCondition(conds, { type: 'ArtifactInStorage', status: 'True', reason: 'Succeeded', message: msg, observedGeneration: r.metadata.generation });
    const file = `${head.sha}.tar.gz`;
    const artifact = prev === revision ? r.status.artifact : {
      path: `gitrepository/${r.metadata.namespace}/${r.metadata.name}/${file}`,
      url: `http://source-controller.${FLUX_NS}.svc.cluster.local./gitrepository/${r.metadata.namespace}/${r.metadata.name}/${file}`,
      revision, digest: `sha256:${digest}`, lastUpdateTime: now(), size: body.length,
    };
    await this.setStatus(SOURCE, 'gitrepositories', r, { ...base, conditions: conds, artifact });
    if (prev !== revision) await this.event(r, 'source-controller', 'Normal', 'NewArtifact', `stored artifact for commit '${head.message.split('\n')[0]}'`);
  }

  private async resource(apiVersion: string, kind: string, kube = this.kube): Promise<Resource | null> {
    const id = `${apiVersion}/${kind}`;
    let cache = this.resources.get(kube);
    if (!cache) { cache = new Map(); this.resources.set(kube, cache); }
    if (cache.get(id)) return cache.get(id)!;
    const path = apiVersion.includes('/') ? `/apis/${apiVersion}` : `/api/${apiVersion}`;
    const list = await kube.getOr(path);
    const r = (list?.resources ?? []).find((x: Obj) => x.kind === kind && !String(x.name).includes('/'));
    const res = r ? { plural: r.name, namespaced: !!r.namespaced, apiVersion } : null;
    cache.set(id, res);
    return res;
  }

  private async failK(k: Obj, base: Obj, reason: string, message: string, revision?: string): Promise<void> {
    let conds = setCondition(k.status?.conditions, { type: 'Ready', status: 'False', reason, message, observedGeneration: k.metadata.generation });
    conds = setCondition(conds, { type: 'Reconciling', status: 'True', reason: 'ProgressingWithRetry', message: `Detecting drift for revision ${revision ?? ''} with a timeout of 50s`, observedGeneration: k.metadata.generation });
    if (k.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.message !== message) await this.event(k, MANAGER, 'Warning', reason, message);
    await this.setStatus(KUSTOMIZE, 'kustomizations', k, { ...base, ...(revision ? { lastAttemptedRevision: revision } : {}), conditions: conds });
  }

  async reconcileKustomization(k: Obj, src: Obj | undefined): Promise<void> {
    const t0 = this.clock();
    const interval = parseDuration(k.spec?.interval);
    const retry = parseDuration(k.spec?.retryInterval, interval);
    this.nextRun.set(`ks:${key(k)}`, t0 + interval);
    const handled = k.metadata.annotations?.[REQUESTED];
    const base: Obj = { observedGeneration: k.metadata.generation, ...(handled ? { lastHandledReconcileAt: handled } : {}) };
    const ref = k.spec?.sourceRef ?? {};
    const refName = `${ref.kind}/${ref.namespace ?? k.metadata.namespace}/${ref.name}`;
    if (!src) return this.failK(k, base, 'ArtifactFailed', `Source '${refName}' not found`);
    const revision = src.status?.artifact?.revision;
    const art = revision ? this.artifacts.get(revision) : undefined;
    if (!art) return this.failK(k, base, 'ArtifactFailed', 'Source artifact not found, retrying in 30s');

    const failed = async (reason: string, message: string) => {
      this.nextRun.set(`ks:${key(k)}`, t0 + retry);
      await this.failK(k, base, reason, message, revision);
    };
    let objs: Obj[];
    try {
      objs = build(art.tree, k.spec?.path ?? './');
    } catch (e) {
      return failed('BuildFailed', `kustomize build failed: ${(e as Error).message}`);
    }
    const name = k.metadata.name, ns = k.metadata.namespace;
    for (const o of objs) {
      o.metadata.labels = { ...(o.metadata.labels ?? {}), 'kustomize.toolkit.fluxcd.io/name': name, 'kustomize.toolkit.fluxcd.io/namespace': ns };
      if (k.spec?.targetNamespace && o.kind !== 'Namespace') o.metadata.namespace ??= k.spec.targetNamespace;
    }
    objs.sort((a, b) => rank(a.kind) - rank(b.kind));

    let target: Kube;
    try { target = this.target ? await this.target(k) : this.kube; }
    catch (e) { return failed('ReconciliationFailed', String(e)); }
    const changes: string[] = [];
    const entries: Obj[] = [];
    const sameRevision = k.status?.lastAppliedRevision === revision;
    let drift = 0;
    for (const o of objs) {
      const res = await this.resource(o.apiVersion, o.kind, target);
      const ref = objectRef(o);
      if (!res) return failed('ReconciliationFailed', `${ref} dry-run failed: no matches for kind "${o.kind}" in version "${o.apiVersion}"`);
      if (res.namespaced && !o.metadata.namespace) o.metadata.namespace = 'default';
      if (!res.namespaced) delete o.metadata.namespace;
      const path = apiPath(o.apiVersion, res.plural, res.namespaced ? o.metadata.namespace : undefined, o.metadata.name);
      const qs = `?fieldManager=${MANAGER}&force=true`;
      try {
        const live = await target.getOr(path);
        const dry = await target.req('PATCH', `${path}${qs}&dryRun=All`, o, 'application/apply-patch+yaml');
        if (!live || comparable(live) !== comparable(dry)) {
          await target.req('PATCH', path + qs, o, 'application/apply-patch+yaml');
          this.stats.applies++;
          changes.push(`${objectRef(o)} ${live ? 'configured' : 'created'}`);
          if (sameRevision) drift++;
        }
      } catch (e) {
        const msg = e instanceof ApiError ? (() => { try { return JSON.parse(e.body).message; } catch { return e.body; } })() : String(e);
        return failed('ReconciliationFailed', `${objectRef(o)} dry-run failed (${e instanceof ApiError && e.status === 403 ? 'Forbidden' : e instanceof ApiError && e.status === 404 ? 'NotFound' : 'Invalid'}): ${msg}`);
      }
      entries.push({ id: inventoryId(o), v: o.apiVersion.includes('/') ? o.apiVersion.split('/')[1] : o.apiVersion });
    }

    if (k.spec?.prune) {
      const keep = new Set(entries.map((e) => e.id));
      const old = ((k.status?.inventory?.entries ?? []) as Obj[]).filter((e) => !keep.has(e.id));
      // namespaces last, so that objects inside them are reported first
      old.sort((a, b) => Number(a.id.endsWith('_Namespace')) - Number(b.id.endsWith('_Namespace')));
      for (const e of old) {
        const [ons, oname, group, kind] = String(e.id).split('_');
        const apiVersion = group ? `${group}/${e.v}` : e.v;
        const res = await this.resource(apiVersion, kind, target);
        if (!res) continue;
        const path = apiPath(apiVersion, res.plural, ons || undefined, oname);
        const live = await target.getOr(path);
        if (!live || live.metadata.deletionTimestamp) continue;
        const l = live.metadata.labels ?? {};
        if (l['kustomize.toolkit.fluxcd.io/name'] !== name || l['kustomize.toolkit.fluxcd.io/namespace'] !== ns) continue;
        if (live.metadata.annotations?.['kustomize.toolkit.fluxcd.io/prune'] === 'disabled') continue;
        await target.del(path, { propagationPolicy: 'Background' });
        this.stats.prunes++;
        changes.push(`${ons ? `${kind}/${ons}/${oname}` : `${kind}/${oname}`} deleted`);
      }
    }

    if (drift) {
      this.stats.driftCorrections += drift;
      this.stats.lastDrift = changes.join(', ');
    }
    const msg = `Applied revision: ${revision}`;
    let conds = (k.status?.conditions ?? []).filter((c: Obj) => c.type !== 'Reconciling');
    conds = setCondition(conds, { type: 'Ready', status: 'True', reason: 'ReconciliationSucceeded', message: msg, observedGeneration: k.metadata.generation });
    const revChanged = k.status?.lastAppliedRevision !== revision;
    if (changes.length) await this.event(k, MANAGER, 'Normal', 'Progressing', changes.join('\n'));
    if (changes.length || revChanged) await this.event(k, MANAGER, 'Normal', 'ReconciliationSucceeded', `Reconciliation finished in ${Math.max(1, this.clock() - t0)}ms, next run in ${k.spec?.interval ?? '1m0s'}`);
    await this.setStatus(KUSTOMIZE, 'kustomizations', k, { ...base, conditions: conds, lastAppliedRevision: revision, lastAttemptedRevision: revision, inventory: { entries } });
  }
}

export { CONTROLLERS };
