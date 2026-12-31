// The tenant tree of the course C2 and the helpers its labs share. The
// company Vellum holds the subtree tenant-vellum under tenant-root (C2-DESIGN
// «Среда лабораторных»); its children are the team Orders, the team Analytics
// and the external customer Nordline with its own child dev. The quotas follow
// goldens/1.8.0/stand-c2-2026-12-24/01-tenant-tree-quotas.txt, where the root
// of the company was c2rec and the customer acme: c2rec 44 CPU, 100Gi, 600Gi;
// orders 4/8Gi/40Gi; analytics 2/4Gi/20Gi without load balancers; acme
// 6/12Gi/60Gi with its own host; dev 2/4Gi/20Gi and ten pods. A lab continues
// the tree the learner left in earlier labs: `prepare` creates what is missing.

import { bi, t } from '../../../../core/i18n';
import type { AppFact, CozyFacts, LabSetup, TenantFact } from '../../../../engine/cozystack-kw/lab-types';

export const VELLUM = 'tenant-vellum';
export const ORDERS_NS = 'tenant-vellum-orders';
export const ANALYTICS_NS = 'tenant-vellum-analytics';
export const NORDLINE = 'tenant-vellum-nordline';
export const NORDLINE_DEV = 'tenant-vellum-nordline-dev';

const tenant = (ns: string, name: string, body: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: ${name}
  namespace: ${ns}
spec:
${body}`;

export const TENANT_VELLUM = tenant('tenant-root', 'vellum', `  resourceQuotas:
    cpu: "44"
    memory: 100Gi
    storage: 600Gi
`);
export const TENANT_ORDERS = tenant(VELLUM, 'orders', `  resourceQuotas:
    cpu: "4"
    memory: 8Gi
    storage: 40Gi
`);
export const TENANT_ANALYTICS = tenant(VELLUM, 'analytics', `  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    services.loadbalancers: "0"
`);
export const TENANT_NORDLINE = tenant(VELLUM, 'nordline', `  host: nordline.example.net
  resourceQuotas:
    cpu: "6"
    memory: 12Gi
    storage: 60Gi
`);
export const TENANT_NORDLINE_DEV = tenant(NORDLINE, 'dev', `  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
    pods: "10"
`);

/** The database of the team Orders (C2-DESIGN «Модуль 1»: tenant orders with Postgres orders). */
export const POSTGRES_ORDERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: ${ORDERS_NS}
spec:
  replicas: 2
  size: 1Gi
  resourcesPreset: t1.micro
`;

/** The tree of modules 1 and 2: vellum with orders. */
export const TREE_BASE = [TENANT_VELLUM, TENANT_ORDERS];
/** The tree the lab of module 2 leaves: vellum with orders, analytics and nordline, and nordline's dev. */
export const TREE_FULL = [TENANT_VELLUM, TENANT_ORDERS, TENANT_ANALYTICS, TENANT_NORDLINE, TENANT_NORDLINE_DEV];

export const appIn = (c: CozyFacts, kind: string, name: string, ns: string): AppFact | undefined => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns);
export const tenantFact = (c: CozyFacts, namespace: string): TenantFact | undefined => c.tenants.find((x) => x.namespace === namespace);
export const ready = (a: AppFact | undefined) => a?.ready?.status === 'True';

/** CPU of a quantity in cores: "6" → 6, "500m" → 0.5. */
export const cores = (q: unknown): number => { const s = String(q ?? '').trim(); return s.endsWith('m') ? Number(s.slice(0, -1)) / 1000 : Number(s); };

/** The JSON of `kubectl get <x> -o json` as the platform administrator, or undefined. */
export async function getJson(p: LabSetup, ...args: string[]): Promise<Record<string, any> | undefined> {
  const r = await p.kubectl(['get', ...args, '-o', 'json']);
  if (r.code !== 0) return undefined;
  try { return JSON.parse(r.stdout); } catch { return undefined; }
}

const cond = (o: Record<string, any> | undefined, type: string) => (o?.status?.conditions ?? []).find((c: { type: string }) => c.type === type)?.status;

/** Waits until an application of apps.cozystack.io is Ready. */
export async function untilAppReady(p: LabSetup, plural: string, name: string, ns: string, timeoutMs?: number): Promise<void> {
  await p.until(t(bi(`приложение ${name} становится готовым`, `waiting for application ${name} to become Ready`)), async () => cond(await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns, name), 'Ready') === 'True', timeoutMs);
}

/** Creates a manifest as the platform administrator unless its object exists. */
export async function createMissing(p: LabSetup, manifest: string): Promise<void> {
  const ns = /^\s+namespace:\s*(\S+)/m.exec(manifest)?.[1];
  for (let attempt = 0; ; attempt++) {
    const r = await p.kubectl(['create', '--save-config', '-f', '-'], manifest);
    if (r.code === 0 || /AlreadyExists|already exists/.test(r.stderr)) return;
    // cozystack-api validates a create before it looks for the object (prepare.ts runPrepare, Н-3).
    if ((await p.kubectl(['get', '-f', '-', '-o', 'name'], manifest)).code === 0) return;
    // ПРА-8/1: right after a reset the namespace of a tenant comes a while after its Tenant object.
    if (!ns || attempt > 30 || !/namespaces? "[^"]+" not found/.test(r.stderr)) throw new Error(r.stderr || r.stdout);
    if (attempt) await new Promise((res) => setTimeout(res, 1000));
    await p.until(bi(`появляется пространство имён ${ns}`, `namespace ${ns} appears`), async () => (await p.kubectl(['get', 'namespace', ns])).code === 0);
  }
}

/** Typed facts as `who` (any when omitted) whose line matches and whose output has each of `out`. */
export const typedBy = (c: CozyFacts, line: RegExp, out: (string | RegExp)[] = [], who?: string) => c.typed.filter((x) => (!who || x.who === who) && line.test(x.line) && out.every((o) => (typeof o === 'string' ? x.out.includes(o) : o.test(x.out))));

/** Typed facts since the lab was prepared (CozyStepFacts.since), so that an earlier lab's command does not count. */
export const sinceStart = (c: CozyFacts, since = 0) => c.typed.filter((x) => x.at >= since);

/** The kinds of the catalog that labs order in a tenant's namespace (plural of apps.cozystack.io, kind); node groups before their clusters. */
export const APP_KINDS: [string, string][] = [['kubernetesnodeses', 'KubernetesNodes'], ['kuberneteses', 'Kubernetes'], ['vminstances', 'VMInstance'], ['vmdisks', 'VMDisk'], ['postgreses', 'Postgres'], ['redises', 'Redis'], ['natses', 'NATS'], ['clickhouses', 'ClickHouse'], ['rabbitmqs', 'RabbitMQ'], ['kafkas', 'Kafka'], ['mariadbs', 'MariaDB'], ['mongodbs', 'MongoDB'], ['buckets', 'Bucket']];

/**
 * Deletes from a tenant's namespace the applications that other labs left on the course platform and that this lab
 * does not use (`keep` says which ones it does), waits until they are gone and returns them as «Kind name». A lab
 * that continues the learner's platform needs the room its own failure is built on: a machine of module 10 held
 * Nordline's memory, and the lab of module 3 did not start (review round 30.12.2026, Н-3, ПРА-1/1).
 */
export async function clearLeftovers(p: LabSetup, ns: string, keep: (kind: string, o: Record<string, any>) => boolean): Promise<string[]> {
  const left = async () => {
    const out: { plural: string; kind: string; name: string }[] = [];
    for (const [plural, kind] of APP_KINDS) {
      for (const o of (await getJson(p, `${plural}.apps.cozystack.io`, '-n', ns))?.items ?? []) {
        if (!o.metadata?.deletionTimestamp && keep(kind, o)) continue;
        out.push({ plural, kind, name: o.metadata.name });
      }
    }
    return out;
  };
  const gone = await left();
  for (const a of gone) await p.kubectl(['delete', `${a.plural}.apps.cozystack.io`, '-n', ns, a.name, '--ignore-not-found', '--wait=false']);
  if (gone.length) {
    await p.until(bi(`приложения прошлых лабораторных удалены из ${ns}`, `the applications of earlier labs are gone from ${ns}`), async () => !(await left()).some((a) => gone.some((g) => g.plural === a.plural && g.name === a.name)), 900_000);
    // Their pods and claims count in the quota until they are gone, and a new pod refused meanwhile waits for its retry.
    await p.until(bi(`поды и диски удалённых приложений ушли из ${ns}`, `the pods and claims of the deleted applications have left ${ns}`), async () => {
      for (const kind of ['pods', 'pvc']) if (((await getJson(p, kind, '-n', ns))?.items ?? []).some((o: { metadata?: { deletionTimestamp?: string } }) => o.metadata?.deletionTimestamp)) return false;
      return true;
    }, 600_000);
  }
  return gone.map((a) => `${a.kind} ${a.name}`);
}

/** Tells the learner what the preparation deleted for the lab's room, if anything. */
export function noticeCleared(p: LabSetup, gone: string[]): void {
  if (gone.length) p.notice(bi(`Подготовка удалила то, что осталось от других лабораторных и мешало этой: ${gone.join(', ')}. Те лабораторные закажут всё нужное заново, когда вы их откроете.`, `The preparation deleted what other labs left and what stood in this lab’s way: ${gone.join(', ')}. Those labs order what they need again when you open them.`));
}
