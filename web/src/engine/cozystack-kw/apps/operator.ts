// Shared reconciliation plumbing. Each operator supplies its own upstream shapes.
import { apiPath, type Obj } from '../client';
import type { Emulator, EmulatorEnv } from '../ext';
import { quantityBytes } from '../tenant';

export const owner = (o: Obj) => [{ apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, uid: o.metadata.uid, controller: true, blockOwnerDeletion: true }];
export const ready = (o: Obj) => !o.metadata.deletionTimestamp && (o.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
export const ownedMeta = (o: Obj, name: string, labels: Obj = {}) => ({ name, namespace: o.metadata.namespace, labels: { ...o.metadata.labels, ...labels }, ownerReferences: owner(o) });

export function pod(o: Obj, name: string, labels: Obj, containers: Obj[], volume?: string, extra: Obj = {}): Obj {
  return { apiVersion: 'v1', kind: 'Pod', metadata: { ...ownedMeta(o, name, labels), annotations: { 'engine.cozystack.io/container-spec': JSON.stringify(containers.map((c) => ({ image: c.image, resources: c.resources ?? {} }))) } }, spec: {
    containers, ...(volume ? { volumes: [{ name: 'data', persistentVolumeClaim: { claimName: volume } }] } : {}),
    affinity: { podAntiAffinity: { preferredDuringSchedulingIgnoredDuringExecution: [{ weight: 100, podAffinityTerm: { topologyKey: 'kubernetes.io/hostname', labelSelector: { matchLabels: labels } } }] } },
    ...extra,
  } };
}
export function pvc(o: Obj, name: string, storage: string, storageClassName?: string): Obj {
  return { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: ownedMeta(o, name), spec: {
    accessModes: ['ReadWriteOnce'], resources: { requests: { storage } }, ...(storageClassName ? { storageClassName } : {}),
  } };
}
export function service(o: Obj, name: string, selector: Obj, port: number, type = 'ClusterIP'): Obj {
  return { apiVersion: 'v1', kind: 'Service', metadata: ownedMeta(o, name), spec: { type, selector, ports: [{ name: 'client', port, targetPort: port, protocol: 'TCP' }] } };
}
export async function ensureObjects(env: EmulatorEnv, objects: Obj[]): Promise<void> {
  const plurals: Record<string, string> = { Pod: 'pods', Service: 'services', Secret: 'secrets', PersistentVolumeClaim: 'persistentvolumeclaims' };
  const desiredPods = objects.filter((o) => o.kind === 'Pod');
  let restarted = false;
  if (desiredPods.length) {
    const actual = (await env.client.get(apiPath('v1', 'pods', desiredPods[0].metadata.namespace))).items as Obj[];
    const uid = desiredPods[0].metadata.ownerReferences[0].uid;
    const names = new Set(desiredPods.map((p) => p.metadata.name));
    const owned = actual.filter((p) => p.metadata.ownerReferences?.some((r: Obj) => r.uid === uid));
    restarted = owned.some((p) => names.has(p.metadata.name) && !ready(p));
    // Operators retain PVCs on scale-down; their owner still collects them on app deletion.
    for (const old of owned) if (!names.has(old.metadata.name)) await env.client.del(apiPath('v1', 'pods', old.metadata.namespace, old.metadata.name), { gracePeriodSeconds: 0 });
  }
  for (const obj of objects) {
    const collection = apiPath(obj.apiVersion, plurals[obj.kind], obj.metadata.namespace);
    const path = `${collection}/${obj.metadata.name}`;
    const current = await env.client.getOr(path);
    if (!current) { await env.client.ensure(collection, obj); continue; }
    if (obj.kind === 'Pod') {
      // Compare the submitted spec, not admission-defaulted LimitRange resources.
      const changed = current.metadata.annotations?.['engine.cozystack.io/container-spec'] !== obj.metadata.annotations?.['engine.cozystack.io/container-spec'];
      if (changed && !restarted && !current.metadata.deletionTimestamp) { await env.client.del(path, { gracePeriodSeconds: 0 }); restarted = true; }
    } else if (obj.kind === 'PersistentVolumeClaim') {
      const desired = obj.spec.resources.requests.storage;
      if (quantityBytes(desired) > quantityBytes(current.spec.resources.requests.storage)) await env.client.merge(path, { spec: { resources: { requests: { storage: desired } } } });
    } else if (obj.kind === 'Service') {
      if (current.spec.type !== obj.spec.type || JSON.stringify(current.spec.selector) !== JSON.stringify(obj.spec.selector)) await env.client.merge(path, { spec: { type: obj.spec.type, selector: obj.spec.selector } });
    }
  }
}
export function watchOperator(env: EmulatorEnv, name: string, version: string, plural: string, reconcile: (obj: Obj) => Promise<void>): Emulator {
  let stopped = false;
  const known = new Map<string, Obj>();
  const busy = new Set<string>();
  const run = async (o: Obj) => {
    const key = `${o.metadata.namespace}/${o.metadata.name}`;
    if (stopped || busy.has(key) || o.metadata.deletionTimestamp) return;
    busy.add(key);
    try { await reconcile(o); } catch (e) { env.log(`${name} ${key}: ${String(e)}`); } finally { busy.delete(key); }
  };
  const stop = env.client.informer(apiPath(version, plural), (event, o) => {
    const key = `${o.metadata.namespace}/${o.metadata.name}`;
    if (event === 'DELETED') known.delete(key);
    else { known.set(key, o); void run(o); }
  });
  const timer = setInterval(() => { for (const o of known.values()) void run(o); }, env.stepMs ?? 1500);
  return { name, stop() { stopped = true; clearInterval(timer); stop(); } };
}
export async function writeStatus(env: EmulatorEnv, o: Obj, plural: string, status: Obj): Promise<void> {
  if (Object.entries(status).every(([key, value]) => JSON.stringify(o.status?.[key]) === JSON.stringify(value))) return;
  await env.client.merge(apiPath(o.apiVersion, plural, o.metadata.namespace, o.metadata.name, 'status'), { status });
}
export async function ownedPods(env: EmulatorEnv, o: Obj): Promise<Obj[]> {
  return ((await env.client.get(apiPath('v1', 'pods', o.metadata.namespace))).items ?? []).filter((p: Obj) => p.metadata.ownerReferences?.some((r: Obj) => r.uid === o.metadata.uid));
}
