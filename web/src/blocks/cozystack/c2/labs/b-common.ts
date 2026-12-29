// What the labs of modules 5, 9 and 10 of course C2 share (the lab task
// «labs b»): the part of the Vellum tree they run in and small readers of the
// facts. The tree follows C2-DESIGN «Среда лабораторных» and goldens/1.8.0/
// stand-c2-2026-12-24/01-tenant-tree-quotas.txt (there the company was c2rec
// and the customer acme): vellum 44 CPU, 100Gi, 600Gi under tenant-root;
// orders 4 CPU, 8Gi, 40Gi and nordline 6 CPU, 12Gi, 60Gi with its own host
// under vellum. The manifests are the same as those of the labs of modules
// 1–4, so a lab continues the tree the learner left: `prepare` creates only
// what is missing.

import { bi, t } from '../../../../core/i18n';
import type { AppFact, CozyFacts, LabSetup } from '../../../../engine/cozystack-kw/lab-types';

export const VELLUM_NS = 'tenant-vellum';
export const ORDERS = 'tenant-vellum-orders';
export const NORDLINE = 'tenant-vellum-nordline';

const tenant = (ns: string, name: string, body: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: ${name}
  namespace: ${ns}
spec:
${body}`;

export const VELLUM_TENANT = tenant('tenant-root', 'vellum', `  resourceQuotas:
    cpu: "44"
    memory: 100Gi
    storage: 600Gi
`);
export const ORDERS_TENANT = tenant(VELLUM_NS, 'orders', `  resourceQuotas:
    cpu: "4"
    memory: 8Gi
    storage: 40Gi
`);
export const NORDLINE_TENANT = tenant(VELLUM_NS, 'nordline', `  host: nordline.example.net
  resourceQuotas:
    cpu: "6"
    memory: 12Gi
    storage: 60Gi
`);
/** Nordline's quota as the tree of module 2 leaves it: the drain lab raises it for a while and checks it against this. */
export const NORDLINE_QUOTA = { cpu: '6', memory: '12Gi', storage: '60Gi' };

export const TREE = [VELLUM_TENANT, ORDERS_TENANT, NORDLINE_TENANT];

export const appOf = (c: CozyFacts, kind: string, name: string, ns: string): AppFact | undefined => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === ns);
export const isReady = (a: AppFact | undefined) => a?.ready?.status === 'True';

/** The JSON of `kubectl get … -o json` as the platform administrator, or undefined. */
export async function json(p: LabSetup, ...args: string[]): Promise<Record<string, any> | undefined> {
  const r = await p.kubectl(['get', ...args, '-o', 'json']);
  if (r.code !== 0) return undefined;
  try { return JSON.parse(r.stdout); } catch { return undefined; }
}

/** Creates a manifest as the platform administrator unless its object exists. */
export async function createIfMissing(p: LabSetup, manifest: string): Promise<void> {
  const r = await p.kubectl(['create', '--save-config', '-f', '-'], manifest);
  if (r.code !== 0 && !/AlreadyExists|already exists/.test(r.stderr)) throw new Error(r.stderr || r.stdout);
}

/** Merge-patches an object as the platform administrator; throws with kubectl's message. */
export async function patch(p: LabSetup, args: string[], body: unknown): Promise<void> {
  const r = await p.kubectl(['patch', ...args, '--type=merge', '-p', JSON.stringify(body)]);
  if (r.code !== 0) throw new Error(r.stderr || r.stdout);
}

/** Waits until an application of apps.cozystack.io is Ready. */
export async function untilAppReady(p: LabSetup, plural: string, name: string, ns: string, timeoutMs?: number): Promise<void> {
  await p.until(t(bi(`приложение ${name} становится готовым`, `application ${name} is getting ready`)), async () => {
    const o = await json(p, `${plural}.apps.cozystack.io`, '-n', ns, name);
    return (o?.status?.conditions ?? []).some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True');
  }, timeoutMs);
}

/** The words of kubectl lines typed since `since` by `who` (any when omitted) whose output passes `out`. */
export const typedSince = (c: CozyFacts, since: number, line: RegExp, out: (s: string) => boolean = () => true, who?: string) =>
  c.typed.filter((x) => x.at >= since && (!who || x.who === who) && line.test(x.line) && out(x.out));
