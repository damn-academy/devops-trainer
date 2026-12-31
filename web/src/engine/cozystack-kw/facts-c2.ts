// The lab facts of course C2 (C2-DESIGN.ru.md «Факты для проверок»): the
// platform's Packages and bundles, the tenant tree with its quotas and pools,
// the access questions the learner asked, the catalog customers see and the
// migrations of their machines. They are read from the API as the platform
// administrator and from what the stage recorded, like facts.ts; keycloak.ts
// adds `identities`, state/backups.ts the backup classes and restores,
// tenantk8s/facts.ts the versions and machine history of tenant clusters.
// The tickets of module 11 come from the stage's ticket queue (tickets.ts);
// this file adds what they read on the platform: the credentials Secrets of
// the tenants' buckets.

import { parse } from 'yaml';
import type { Obj } from './client';
import { registerFacts } from './ext';
import type { AccessCheckFact, CatalogFact, Condition, MigrationFact, PackageFact, TenantTreeFact, TypedFact } from './lab-types';
import { PLATFORM_PACKAGE } from './packages';
import { quantityBytes, tenantNamespace } from './tenant';

const cond = (o: Obj | undefined, type: string): Condition | null => {
  const c = (o?.status?.conditions ?? []).find((x: Obj) => x.type === type);
  return c ? { status: c.status, reason: c.reason, message: c.message } : null;
};

/** The words of a typed line, quotes removed (enough for `kubectl auth can-i` and `kubectl create`). */
export function words(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let has = false;
  let q = '';
  for (const c of line) {
    if (q) { if (c === q) q = ''; else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; has = true; continue; }
    if (/\s/.test(c)) { if (has) out.push(cur); cur = ''; has = false; continue; }
    cur += c;
    has = true;
  }
  if (has) out.push(cur);
  return out;
}

/** The simple commands of a line, split at `;`, `&&`, `||` and `|`. */
const commands = (line: string) => line.split(/;|&&|\|\|?/).map((x) => words(x.trim())).filter((w) => w.length);

/**
 * `kubectl auth can-i` questions of the typed lines: verb, resource, the
 * namespace, who the question was about (--as and --as-group, or the
 * terminal's identity) and the answer kubectl printed (yes or no, exit 0 or 1).
 */
export function canIChecks(typed: TypedFact[], userOf: (who: string) => { user: string; groups: string[] }): AccessCheckFact[] {
  const out: AccessCheckFact[] = [];
  for (const x of typed) {
    for (const w of commands(x.line)) {
      const i = w.indexOf('can-i');
      if (w[0]?.split('/').pop() !== 'kubectl' || w[i - 1] !== 'auth' || i < 0) continue;
      const rest = w.slice(i + 1);
      const pos: string[] = [];
      let ns = '';
      let as = '';
      const groups: string[] = [];
      for (let j = 0; j < rest.length; j++) {
        const a = rest[j];
        const take = (name: string) => (a === name ? rest[++j] ?? '' : a.startsWith(`${name}=`) ? a.slice(name.length + 1) : undefined);
        const n = take('-n') ?? take('--namespace');
        if (n !== undefined) { ns = n; continue; }
        const u = take('--as');
        if (u !== undefined) { as = u; continue; }
        const g = take('--as-group');
        if (g !== undefined) { groups.push(g); continue; }
        if (a === '-A' || a === '--all-namespaces') { ns = '*'; continue; }
        if (a.startsWith('-')) continue;
        pos.push(a);
      }
      if (pos.length < 2) continue;
      const answer = x.out.trim().split('\n')[0]?.trim();
      if (answer !== 'yes' && answer !== 'no') continue;
      const me = userOf(x.who);
      out.push({ via: 'can-i', user: as || me.user, groups: as ? groups : me.groups, verb: pos[0], resource: pos[1], namespace: ns, allowed: answer === 'yes', who: x.who, at: x.at });
    }
  }
  return out;
}

/** SubjectAccessReviews created from the terminal whose answer was printed (`kubectl create -f sar.yaml -o yaml`). */
export function sarChecks(typed: TypedFact[]): AccessCheckFact[] {
  const out: AccessCheckFact[] = [];
  for (const x of typed) {
    // A review created from a file: its answer as the shell remembered it, whatever the output printed.
    if (x.reviews?.length) {
      for (const r of x.reviews) {
        const a = r.resourceAttributes;
        out.push({ via: 'sar', user: r.user, groups: r.groups, verb: a.verb ?? '', resource: [a.resource, a.group].filter(Boolean).join('.') + (a.subresource ? `/${a.subresource}` : ''), namespace: a.namespace ?? '', allowed: r.allowed, who: x.who, at: x.at });
      }
      continue;
    }
    if (!/subjectaccessreview/i.test(x.out) || !/allowed/.test(x.out)) continue;
    let o: Obj | undefined;
    try { o = parse(x.out) as Obj; } catch { continue; }
    if (o?.kind !== 'SubjectAccessReview' || typeof o.status?.allowed !== 'boolean') continue;
    const r = o.spec?.resourceAttributes ?? {};
    out.push({ via: 'sar', user: o.spec?.user ?? '', groups: o.spec?.groups ?? [], verb: r.verb ?? '', resource: [r.resource, r.group].filter(Boolean).join('.') + (r.subresource ? `/${r.subresource}` : ''), namespace: r.namespace ?? '', allowed: o.status.allowed, who: x.who, at: x.at });
  }
  return out;
}

/** A quota value in canonical numbers: CPU in cores, memory and storage in bytes, counts as counts. */
export function quotaNumber(key: string, v: string): number {
  if (key === 'cpu' || key.endsWith('.cpu')) return String(v).endsWith('m') ? Number(String(v).slice(0, -1)) / 1000 : Number(v);
  return quantityBytes(String(v));
}

registerFacts('c2', async (tab, rec) => {
  const k = tab.client;
  const list = async (path: string): Promise<Obj[]> => ((await k.get(path).catch(() => ({ items: [] }))).items ?? []) as Obj[];
  const [packages, hrs, tenants, quotas, defs, types, dvs, vmims] = await Promise.all([
    list('/apis/cozystack.io/v1alpha1/packages'), list('/apis/helm.toolkit.fluxcd.io/v2/helmreleases'), list('/apis/apps.cozystack.io/v1alpha1/tenants'),
    list('/api/v1/resourcequotas'), list('/apis/cozystack.io/v1alpha1/applicationdefinitions'),
    list('/apis/instancetype.kubevirt.io/v1beta1/virtualmachineclusterinstancetypes'), list('/apis/cdi.kubevirt.io/v1beta1/namespaces/cozy-public/datavolumes'),
    list('/apis/kubevirt.io/v1/virtualmachineinstancemigrations'),
  ]);

  const packageFacts: PackageFact[] = packages.map((p) => ({
    name: p.metadata.name, variant: p.spec?.variant || 'default', ready: cond(p, 'Ready'),
    dependencies: Object.fromEntries(Object.entries(p.status?.dependencies ?? {}).map(([d, v]) => [d, !!(v as Obj)?.ready])),
    releases: hrs.filter((h) => h.metadata.labels?.['cozystack.io/package'] === p.metadata.name).map((h) => `${h.metadata.namespace}/${h.metadata.name}`),
    keep: p.metadata.annotations?.['helm.sh/resource-policy'] === 'keep',
    ownedByPlatform: p.metadata.labels?.['app.kubernetes.io/managed-by'] === 'Helm' && p.metadata.annotations?.['meta.helm.sh/release-name'] === 'cozystack-platform' && p.metadata.annotations?.['meta.helm.sh/release-namespace'] === 'cozy-system',
    values: Object.fromEntries(Object.entries(p.spec?.components ?? {}).map(([c, v]) => [c, (v as Obj)?.values ?? {}])),
  }));
  const bundles = packages.find((p) => p.metadata.name === PLATFORM_PACKAGE)?.spec?.components?.platform?.values?.bundles ?? {};

  const tenantTree: TenantTreeFact[] = tenants.map((t) => {
    const parentNs: string = t.metadata.namespace;
    const namespace = t.metadata.name === 'root' && parentNs === 'tenant-root' ? 'tenant-root' : tenantNamespace(t.metadata.name, parentNs);
    const kids = tenants.filter((c) => c.metadata.namespace === namespace && c !== t);
    const sum: Record<string, number> = {};
    for (const c of kids) for (const [key, v] of Object.entries(c.spec?.resourceQuotas ?? {})) sum[key] = (sum[key] ?? 0) + quotaNumber(key, String(v));
    const pool = quotas.find((q) => q.metadata.namespace === namespace && q.metadata.name === 'tenant-quota-allocated');
    const who = [...rec.ordered].reverse().find((o) => o.plural === 'tenants' && o.name === t.metadata.name && (!o.ns || o.ns === parentNs))?.who;
    return {
      name: t.metadata.name, namespace, parentNs,
      quota: Object.fromEntries(Object.entries(t.spec?.resourceQuotas ?? {}).map(([a, b]) => [a, String(b)])),
      pool: pool ? (pool.status?.hard ?? pool.spec?.hard ?? {}) : null,
      children: kids.map((c) => c.metadata.name), childrenSum: sum, ...(who ? { createdBy: who } : {}),
    };
  });

  const { findIdentity } = await import('./platform');
  const userOf = (who: string) => { const i = findIdentity(who); return { user: i?.user ?? who, groups: i?.groups ?? [] }; };
  const accessChecks = [...canIChecks(rec.typed, userOf), ...sarChecks(rec.typed)];

  const catalog: CatalogFact = {
    kinds: [...new Set(defs.map((d) => String(d.spec?.application?.kind ?? '')).filter(Boolean))].sort(),
    instanceTypes: types.map((it) => ({ name: it.metadata.name, cpu: Number(it.spec?.cpu?.guest ?? 0), memory: String(it.spec?.memory?.guest ?? ''), labels: it.metadata.labels ?? {} })),
    images: dvs.map((d) => ({
      name: d.metadata.name, image: d.metadata.annotations?.['vm-default-images.cozystack.io/name'] ?? String(d.metadata.name).replace(/^vm-default-images-/, ''),
      phase: d.status?.phase ?? '', progress: d.status?.progress ?? '', storage: d.spec?.storage?.resources?.requests?.storage ?? d.spec?.pvc?.resources?.requests?.storage ?? '',
    })),
  };

  const migrations: MigrationFact[] = vmims.map((m) => {
    const name: string = m.metadata.name;
    const origin: MigrationFact['origin'] = m.metadata.annotations?.['kubevirt.io/evacuationMigration'] || name.startsWith('kubevirt-evacuation-') ? 'evacuation' : name.startsWith('kubevirt-workload-update-') ? 'workload-update' : 'manual';
    const typed = rec.typed.find((x) => x.out.split('\n').some((l) => l.trim() === `virtualmachineinstancemigration.kubevirt.io/${name} created`));
    const state = m.status?.migrationState ?? {};
    return {
      name, ns: m.metadata.namespace, vmi: m.spec?.vmiName ?? '', phase: m.status?.phase ?? '',
      sourceNode: state.sourceNode ?? '', targetNode: state.targetNode ?? '',
      conditions: (m.status?.conditions ?? []).filter((c: Obj) => c.status === 'True').map((c: Obj) => String(c.type)),
      origin, ...(typed ? { createdBy: typed.who } : {}),
    };
  });

  // The keys of each user of each Bucket (system/bucket/templates/user-credentials.yaml: bucket-<name>-<user>-credentials),
  // present or not: a bucket that is Ready without them is ticket 5 of module 11.
  const buckets = await list('/apis/apps.cozystack.io/v1alpha1/buckets');
  const bucketKeys = (await Promise.all(buckets.flatMap((b) => Object.keys(b.spec?.users ?? {}).map(async (user) => {
    const name = `bucket-${b.metadata.name}-${user}-credentials`;
    const secret = await k.getOr(`/api/v1/namespaces/${b.metadata.namespace}/secrets/${name}`).catch(() => undefined);
    return { ns: b.metadata.namespace as string, bucket: b.metadata.name as string, user, secret: name, present: !!secret };
  })))).slice(0, 64);

  // The RoleBindings of the tenants' namespaces: a binding made by hand, or a subject added to the chart's cozy:tenant:*,
  // gives access past the Keycloak groups (persona p36 Ханна, 31.12.2026: such a binding after the last goal went unnoticed).
  const roleBindings = (await list('/apis/rbac.authorization.k8s.io/v1/rolebindings'))
    .filter((b) => String(b.metadata.namespace).startsWith('tenant-'))
    .map((b) => ({ ns: b.metadata.namespace as string, name: b.metadata.name as string, role: `${b.roleRef?.kind ?? ''}/${b.roleRef?.name ?? ''}`, subjects: ((b.subjects ?? []) as Obj[]).map((x) => ({ kind: String(x.kind), name: String(x.name) })) }));

  return { roleBindings, bucketKeys, packages: packageFacts, bundles: { enabled: [...(bundles.enabledPackages ?? [])], disabled: [...(bundles.disabledPackages ?? [])] }, tenantTree, accessChecks, catalog, migrations };
});
