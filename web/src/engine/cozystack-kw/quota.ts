// The tenant quota controller of cozystack-controller
// (internal/controller/tenantquota, v1.8.0), which the tab runs as an
// emulator because cozystack-controller is not part of cozy.wasm. A tenant
// that declares resourceQuotas is the root of a pool; a child tenant that
// declares a resource carves it out of the nearest ancestor declaring it,
// and the namespaces drawing from the same pool share what is left. The
// controller writes that share as the ResourceQuota tenant-quota-allocated
// (transcripts 02 and 08): in tenant-academy with teama carved out it holds
// 8 − 2 CPUs, and in tenant-academy-teama it holds the academy storage that
// teama did not declare. The admission side (a child asking for more than
// its parent has left is refused) is the real cozystack-api in cozy.wasm
// (pkg/registry/apps/application/quota.go), not this file.

import { apiPath, type Kube, type Obj } from './client';
import { tenantNamespace } from './tenant';

const ALLOCATED = 'tenant-quota-allocated';
const CHART_QUOTA = 'tenant-quota';
const CHART_LIMITS = 'tenant-range-limits';
const ALLOCATED_LIMITS = 'tenant-range-limits-allocated';
const MANAGED_BY = 'quota.cozystack.io/managed-by';
const MANAGED_VALUE = 'tenant-quota-controller';

type List = Record<string, number>;

const SUFFIX: Record<string, number> = { '': 1, m: 1e-3, k: 1e3, M: 1e6, G: 1e9, T: 1e12, Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4 };

/** A quantity in milli-units, so that 200m CPU and 4Gi of memory are both whole numbers. */
export function milliOf(q: unknown): number {
  const m = /^([0-9.]+)([a-zA-Z]*)$/.exec(String(q ?? '').trim());
  if (!m || !(m[2] in SUFFIX)) return 0;
  return Math.round(Number(m[1]) * SUFFIX[m[2]] * 1000);
}

/** Formats milli-units the way the budget it came from is written: 600m, 6, 12Gi or 12884901888. */
export function formatLike(milli: number, like: string): string {
  if (milli % 1000 !== 0) return `${milli}m`;
  const units = milli / 1000;
  if (/[KMGT]i$/.test(String(like).trim())) {
    for (const s of ['Ti', 'Gi', 'Mi', 'Ki']) if (units % SUFFIX[s] === 0 && units >= SUFFIX[s]) return `${units / SUFFIX[s]}${s}`;
  }
  return String(units);
}

/** The namespace a tenant HelmRelease owns (tenantquota.ownedNamespace). */
export function ownedNamespace(hrNamespace: string, hrName: string): string {
  const name = hrName.replace(/^tenant-/, '');
  if (hrNamespace === 'tenant-root' && name === 'root') return 'tenant-root';
  return tenantNamespace(name, hrNamespace);
}

/** tenantquota.parentNamespace: the hierarchy is encoded in the namespace name. */
export function parentNamespace(ns: string): string {
  if (ns === 'tenant-root' || !ns.startsWith('tenant-')) return '';
  const seg = ns.split('-');
  return seg.length === 2 ? 'tenant-root' : seg.slice(0, -1).join('-');
}

function poolRootOf(ns: string, name: string, declared: Map<string, List>): string {
  for (let cur = ns; cur; cur = parentNamespace(cur)) if (declared.get(cur)?.[name] !== undefined) return cur;
  return '';
}

export interface Pool {
  root: string;
  budget: List;
  carvedOut: List;
  available: List;
  members: string[];
  /** Members per resource: the namespaces drawing that resource from this pool. */
  byResource: Map<string, string[]>;
}

/** tenantquota.ComputePools over the tenants' namespaces and their declared (chart-rendered) quotas. */
export function computePools(namespaces: string[], declared: Map<string, List>): Map<string, Pool> {
  const pools = new Map<string, Pool>();
  for (const [ns, d] of declared) pools.set(ns, { root: ns, budget: { ...d }, carvedOut: {}, available: {}, members: [], byResource: new Map() });
  for (const ns of [...namespaces].sort()) {
    const drawn = new Set<string>();
    for (let cur = ns; cur; cur = parentNamespace(cur)) {
      let member = false;
      for (const name of Object.keys(declared.get(cur) ?? {})) {
        if (drawn.has(name)) continue;
        drawn.add(name);
        member = true;
        const p = pools.get(cur)!;
        p.byResource.set(name, [...(p.byResource.get(name) ?? []), ns]);
      }
      if (member) pools.get(cur)!.members.push(ns);
    }
  }
  for (const [ns, d] of declared) {
    for (const [name, amount] of Object.entries(d)) {
      const parent = poolRootOf(parentNamespace(ns), name, declared);
      if (parent) {
        const p = pools.get(parent)!;
        p.carvedOut[name] = (p.carvedOut[name] ?? 0) + amount;
      }
    }
  }
  for (const p of pools.values()) {
    for (const [name, amount] of Object.entries(p.budget)) p.available[name] = Math.max(0, amount - (p.carvedOut[name] ?? 0));
    p.members.sort();
  }
  return pools;
}

/** Pool.EnforcedHard: what the pool has available minus what the other members use, for the resources ns draws from it. */
export function enforcedHard(p: Pool, ns: string, used: Map<string, List>): List {
  const hard: List = {};
  for (const [name, members] of p.byResource) {
    if (!members.includes(ns)) continue;
    let others = 0;
    for (const m of members) if (m !== ns) others += used.get(m)?.[name] ?? 0;
    hard[name] = Math.max(0, (p.available[name] ?? 0) - others);
  }
  return hard;
}

const boundsComputeLimits = (hard: List) => 'limits.cpu' in hard || 'limits.memory' in hard;

export interface QuotaController {
  sweep(): Promise<void>;
  stop(): void;
}

/** Runs the sweep every few seconds (the real controller resyncs every 60 s and on every tenant or quota change). */
export function startQuotaController(client: Kube, log: (s: string) => void, everyMs = 2000): QuotaController {
  let stopped = false;
  let running = false;
  const sweep = async () => {
    if (running) return;
    running = true;
    try {
      const [hrs, rqs, nss] = await Promise.all([
        client.get('/apis/helm.toolkit.fluxcd.io/v2/helmreleases?labelSelector=apps.cozystack.io%2Fapplication.kind%3DTenant'),
        client.get('/api/v1/resourcequotas'),
        client.get('/api/v1/namespaces'),
      ]);
      const existing = new Set<string>((nss.items ?? []).map((n: Obj) => n.metadata.name));
      const declared = new Map<string, List>();
      const like = new Map<string, Record<string, string>>();
      const used = new Map<string, List>();
      for (const rq of rqs.items ?? []) {
        const ns = rq.metadata.namespace;
        const u = used.get(ns) ?? {};
        for (const [k, v] of Object.entries(rq.status?.used ?? {})) u[k] = Math.max(u[k] ?? 0, milliOf(v));
        used.set(ns, u);
        if (rq.metadata.name === CHART_QUOTA) {
          declared.set(ns, Object.fromEntries(Object.entries(rq.spec?.hard ?? {}).map(([k, v]) => [k, milliOf(v)])));
          like.set(ns, rq.spec?.hard ?? {});
        }
      }
      const tenants = (hrs.items ?? []).map((hr: Obj) => ownedNamespace(hr.metadata.namespace, hr.metadata.name));
      const decl = new Map([...declared].filter(([ns]) => tenants.includes(ns)));
      const pools = computePools(tenants, decl);
      const desired = new Map<string, Record<string, string>>();
      const limitSources = new Map<string, string[]>();
      for (const p of pools.values()) {
        if (Object.keys(p.carvedOut).length === 0 && p.members.length <= 1) continue;
        for (const ns of p.members) {
          if (!existing.has(ns)) continue;
          const hard = enforcedHard(p, ns, used);
          const out = desired.get(ns) ?? {};
          for (const [k, v] of Object.entries(hard)) out[k] = formatLike(v, like.get(p.root)?.[k] ?? '');
          desired.set(ns, out);
          if (ns !== p.root && boundsComputeLimits(hard)) limitSources.set(ns, [...(limitSources.get(ns) ?? []), p.root]);
        }
      }
      for (const [ns, hard] of desired) {
        const path = apiPath('v1', 'resourcequotas', ns, ALLOCATED);
        const cur = await client.getOr(path);
        const labels = { [MANAGED_BY]: MANAGED_VALUE, 'internal.cozystack.io/managed-by-cozystack': '' };
        if (!cur) {
          await client.create(apiPath('v1', 'resourcequotas', ns), { apiVersion: 'v1', kind: 'ResourceQuota', metadata: { name: ALLOCATED, namespace: ns, labels }, spec: { hard } }).catch(() => undefined);
          log(`tenant-quota: ${ns}/${ALLOCATED} created`);
        } else if (JSON.stringify(Object.fromEntries(Object.entries(cur.spec?.hard ?? {}).map(([k, v]) => [k, milliOf(v)]))) !== JSON.stringify(Object.fromEntries(Object.entries(hard).map(([k, v]) => [k, milliOf(v)])))) {
          await client.req('PUT', path, { ...cur, metadata: { ...cur.metadata, labels: { ...cur.metadata.labels, ...labels } }, spec: { hard } }).catch(() => undefined);
        }
      }
      for (const rq of rqs.items ?? []) {
        if (rq.metadata.labels?.[MANAGED_BY] === MANAGED_VALUE && !desired.has(rq.metadata.namespace)) {
          await client.del(apiPath('v1', 'resourcequotas', rq.metadata.namespace, rq.metadata.name)).catch(() => undefined);
        }
      }
      for (const [ns, roots] of limitSources) {
        const limits: Obj[] = [];
        for (const root of roots.sort((a, b) => a.length - b.length)) {
          const src = await client.getOr(apiPath('v1', 'limitranges', root, CHART_LIMITS));
          if (src) limits.push(...(src.spec?.limits ?? []));
        }
        if (limits.length && !(await client.getOr(apiPath('v1', 'limitranges', ns, ALLOCATED_LIMITS)))) {
          await client.create(apiPath('v1', 'limitranges', ns), { apiVersion: 'v1', kind: 'LimitRange', metadata: { name: ALLOCATED_LIMITS, namespace: ns, labels: { [MANAGED_BY]: MANAGED_VALUE, 'internal.cozystack.io/managed-by-cozystack': '' } }, spec: { limits } }).catch(() => undefined);
        }
      }
    } catch (e) {
      log(`tenant-quota: ${(e as Error).message}`);
    } finally {
      running = false;
    }
  };
  const timer = setInterval(() => { if (!stopped) void sweep(); }, everyMs);
  return { sweep, stop() { stopped = true; clearInterval(timer); } };
}
