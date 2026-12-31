// The lab facts (CozyFacts, lab-types.ts): the state of the in-tab platform
// read from the API as the platform administrator, the emulators' own
// bookkeeping (live migrations, failovers), the PGlite databases, and what
// the stage recorded (typed commands, console requests, serial consoles,
// who ordered which application and how).

import type { Obj } from './client';
import type { AppFact, Condition, CozyFacts, NodeFact } from './lab-types';
import type { CozystackTab } from './platform';
import { sqlFacts } from './psql';
import type { Recorder } from './record';
import { tenantNamespace } from './tenant';
import { collectExtensionFacts } from './ext';

/** CPU quantity in millicores. */
export function milli(q: unknown): number {
  const s = String(q ?? '0').trim();
  if (s.endsWith('m')) return Number(s.slice(0, -1)) || 0;
  return Math.round((Number(s) || 0) * 1000);
}

/** Memory quantity in MiB. */
export function mebi(q: unknown): number {
  const m = /^([0-9.e+]+)([a-zA-Z]*)$/.exec(String(q ?? '0').trim());
  if (!m) return 0;
  const mult: Record<string, number> = { '': 1, k: 1e3, M: 1e6, G: 1e9, T: 1e12, Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4 };
  return Math.round((Number(m[1]) * (mult[m[2]] ?? 1)) / 1024 ** 2);
}

const cond = (o: Obj | undefined, type: string): Condition | null => {
  const c = (o?.status?.conditions ?? []).find((x: Obj) => x.type === type);
  return c ? { status: c.status, reason: c.reason, message: c.message } : null;
};

const live = (p: Obj) => !p.metadata.deletionTimestamp && p.status?.phase !== 'Succeeded' && p.status?.phase !== 'Failed';

/** Sum of the container requests of a pod (init containers ignored, as the scheduler's sum of regular containers). */
export function podRequests(p: Obj): { cpu: number; mem: number } {
  let cpu = 0;
  let mem = 0;
  for (const c of p.spec?.containers ?? []) {
    cpu += milli(c.resources?.requests?.cpu);
    mem += mebi(c.resources?.requests?.memory);
  }
  return { cpu, mem };
}

/** The plural of an apps.cozystack.io kind, as the API names its resources. */
export function pluralOf(kind: string): string {
  const k = kind.toLowerCase();
  return k.endsWith('s') ? `${k}es` : `${k}s`;
}

// E1: keep the first four entries stable for the C0 fact collectors.
export const APP_PLURALS = ['tenants', 'postgreses', 'vmdisks', 'vminstances', 'mariadbs', 'clickhouses', 'mongodbs', 'redises', 'kafkas', 'rabbitmqs', 'buckets', 'kuberneteses', 'kubernetesnodeses', 'infos'];

export async function collectFacts(tab: CozystackTab, rec: Recorder): Promise<CozyFacts> {
  const k = tab.client;
  const list = async (path: string): Promise<Obj[]> => ((await k.get(path).catch(() => ({ items: [] }))).items ?? []) as Obj[];
  const [nodes, pods, pvs, pvcs, nss, quotas, hrs, clusters, vmis, dvs, scs, ...apps] = await Promise.all([
    list('/api/v1/nodes'), list('/api/v1/pods'), list('/api/v1/persistentvolumes'), list('/api/v1/persistentvolumeclaims'),
    list('/api/v1/namespaces'), list('/api/v1/resourcequotas'), list('/apis/helm.toolkit.fluxcd.io/v2/helmreleases'),
    list('/apis/postgresql.cnpg.io/v1/clusters'), list('/apis/kubevirt.io/v1/virtualmachineinstances'),
    list('/apis/cdi.kubevirt.io/v1beta1/datavolumes'), list('/apis/storage.k8s.io/v1/storageclasses'),
    ...APP_PLURALS.map((p) => list(`/apis/apps.cozystack.io/v1alpha1/${p}`)),
  ]);
  const failed = new Set(tab.nodes.failed());
  const replicasOf = (pv: Obj | undefined): string[] => String(pv?.metadata?.annotations?.['dt.cozystack-kw/replicas'] ?? '').split(',').filter(Boolean);

  const nodeFacts: NodeFact[] = nodes.map((n) => {
    const name = n.metadata.name;
    const on = pods.filter((p) => p.spec?.nodeName === name && live(p));
    const req = on.reduce((a, p) => { const r = podRequests(p); return { cpu: a.cpu + r.cpu, mem: a.mem + r.mem }; }, { cpu: 0, mem: 0 });
    return {
      name, ready: cond(n, 'Ready')?.status === 'True', unschedulable: !!n.spec?.unschedulable, off: failed.has(name),
      cpu: milli(n.status?.allocatable?.cpu), memoryMi: mebi(n.status?.allocatable?.memory),
      cpuRequested: req.cpu, memoryRequestedMi: req.mem, pods: on.length,
      taints: ((n.spec?.taints ?? []) as { key: string; value?: string; effect: string }[]).map((t) => ({ key: t.key, value: t.value, effect: t.effect })),
      volumes: pvs.filter((pv) => !pv.metadata.deletionTimestamp && replicasOf(pv).includes(name)).length,
    };
  });

  const nsByName = new Map(nss.map((n) => [n.metadata.name, n]));
  const [tenants, postgreses, vmdisks, vminstances] = apps;
  const tenantFacts = tenants.map((t) => {
    const parentNs: string = t.metadata.namespace;
    const namespace = t.metadata.name === 'root' && parentNs === 'tenant-root' ? 'tenant-root' : tenantNamespace(t.metadata.name, parentNs);
    const nsObj = nsByName.get(namespace);
    const q = quotas.find((x) => x.metadata.namespace === namespace && x.metadata.name === 'tenant-quota');
    const qa = quotas.find((x) => x.metadata.namespace === namespace && x.metadata.name === 'tenant-quota-allocated');
    return {
      name: t.metadata.name, parentNs, namespace, ready: cond(t, 'Ready')?.status === 'True',
      quotas: Object.fromEntries(Object.entries(t.spec?.resourceQuotas ?? {}).map(([a, b]) => [a, String(b)])),
      nsExists: !!nsObj && !nsObj.metadata.deletionTimestamp, nsLabels: nsObj?.metadata?.labels ?? {},
      quotaObject: q ? (q.status?.hard ?? q.spec?.hard ?? {}) : null,
      allocatedQuota: qa ? (qa.status?.hard ?? qa.spec?.hard ?? {}) : null,
      quotaUsed: q?.status?.used ?? {},
      allocatedUsed: qa?.status?.used ?? {},
    };
  });

  const appFact = (kind: string, a: Obj): AppFact => {
    const plural = pluralOf(kind);
    const o = [...rec.ordered].reverse().find((x) => x.plural === plural && x.name === a.metadata.name && (!x.ns || x.ns === a.metadata.namespace));
    return {
      kind, name: a.metadata.name, ns: a.metadata.namespace, ready: cond(a, 'Ready'), workloadsReady: cond(a, 'WorkloadsReady'),
      spec: a.spec ?? {}, labels: a.metadata.labels ?? {}, managers: [...new Set((a.metadata.managedFields ?? []).map((m: Obj) => String(m.manager)))] as string[],
      createdBy: o?.who, via: o?.via, deleting: !!a.metadata.deletionTimestamp,
    };
  };
  const appFacts: AppFact[] = [
    ...tenants.map((a) => appFact('Tenant', a)), ...postgreses.map((a) => appFact('Postgres', a)),
    ...vmdisks.map((a) => appFact('VMDisk', a)), ...vminstances.map((a) => appFact('VMInstance', a)),
    ...apps.slice(4).flatMap((items) => items.map((a) => appFact(a.kind, a))),
  ];
  // Applications of other kinds, from their HelmReleases.
  for (const hr of hrs) {
    const kind = hr.metadata.labels?.['apps.cozystack.io/application.kind'];
    const name = hr.metadata.labels?.['apps.cozystack.io/application.name'];
    if (!kind || !name || ['Tenant', 'Postgres', 'VMDisk', 'VMInstance', 'Info'].includes(kind)) continue;
    // Kinds listed through APP_PLURALS already have their full fact.
    if (appFacts.some((a) => a.kind === kind && a.name === name && a.ns === hr.metadata.namespace)) continue;
    appFacts.push({ kind, name, ns: hr.metadata.namespace, ready: cond(hr, 'Ready'), workloadsReady: null, spec: hr.spec?.values ?? {}, managers: [], deleting: !!hr.metadata.deletionTimestamp });
  }

  const pvByName = new Map(pvs.map((pv) => [pv.metadata.name, pv]));
  const podByName = (ns: string, name: string) => pods.find((p) => p.metadata.namespace === ns && p.metadata.name === name);
  const sql = await sqlFacts().catch(() => ({}));

  return {
    nodes: nodeFacts,
    tenants: tenantFacts,
    apps: appFacts,
    releases: hrs.map((hr) => ({ name: hr.metadata.name, ns: hr.metadata.namespace, ready: cond(hr, 'Ready') })),
    pods: pods.map((p) => {
      const ctl = (p.metadata.ownerReferences ?? []).find((o: Obj) => o.controller);
      return {
        name: p.metadata.name, ns: p.metadata.namespace, node: p.spec?.nodeName ?? '', phase: p.status?.phase ?? 'Pending',
        ready: cond(p, 'Ready')?.status === 'True', labels: p.metadata.labels ?? {}, owner: ctl ? `${ctl.kind}/${ctl.name}` : undefined, deleting: !!p.metadata.deletionTimestamp,
      };
    }),
    pvcs: pvcs.map((c) => ({
      name: c.metadata.name, ns: c.metadata.namespace, phase: c.status?.phase ?? 'Pending', storageClass: c.spec?.storageClassName ?? '',
      size: c.status?.capacity?.storage ?? c.spec?.resources?.requests?.storage ?? '', replicaNodes: replicasOf(pvByName.get(c.spec?.volumeName ?? '')),
    })),
    postgres: clusters.map((c) => {
      const inst = pods.filter((p) => p.metadata.namespace === c.metadata.namespace && p.metadata.labels?.['cnpg.io/cluster'] === c.metadata.name && p.metadata.labels?.['cnpg.io/podRole'] === 'instance');
      const primary: string = c.status?.currentPrimary ?? '';
      return {
        name: String(c.metadata.name).replace(/^postgres-/, ''), ns: c.metadata.namespace, instances: c.spec?.instances ?? 0, readyInstances: c.status?.readyInstances ?? 0,
        phase: c.status?.phase ?? '', primary, primaryNode: podByName(c.metadata.namespace, primary)?.spec?.nodeName ?? '',
        nodes: inst.filter((p) => p.status?.phase === 'Running' && !p.metadata.deletionTimestamp).map((p) => p.spec.nodeName),
        failovers: tab.cnpg.history(`${c.metadata.namespace}/${c.metadata.name}`).failovers,
        switchovers: tab.cnpg.history(`${c.metadata.namespace}/${c.metadata.name}`).switchovers,
      };
    }),
    vms: vmis.map((v) => {
      const h = tab.kubevirt.history(v.metadata.uid);
      return {
        name: String(v.metadata.name).replace(/^vm-instance-/, ''), ns: v.metadata.namespace, uid: v.metadata.uid, phase: v.status?.phase ?? 'Pending',
        ready: cond(v, 'Ready')?.status === 'True', node: v.status?.nodeName ?? '', migrations: h?.migrations ?? 0, nodesSeen: h?.nodes ?? [], interrupted: h?.interrupted ?? false, vmMigrations: h?.vmMigrations ?? h?.migrations ?? 0,
      };
    }),
    dataVolumes: dvs.map((d) => ({ name: d.metadata.name, ns: d.metadata.namespace, phase: d.status?.phase ?? '', progress: d.status?.progress ?? '' })),
    storageClasses: scs.map((s) => s.metadata.name),
    sql,
    typed: [...rec.typed],
    console: { requests: rec.console.map(({ method, path, who, at }) => ({ method, path, who, at })), pages: rec.pages.map((x) => ({ ...x })) },
    vmConsole: { sessions: rec.vmSessions.map((s) => ({ ...s })) },
    ...(await collectExtensionFacts(tab, rec)),
  };
}
