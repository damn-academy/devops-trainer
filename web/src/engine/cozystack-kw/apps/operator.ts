// Shared reconciliation plumbing. Each operator supplies its own upstream shapes.
import { ApiError, apiPath, now, type Obj } from '../client';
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
  let refused = false;
  if (desiredPods.length) {
    const actual = (await env.client.get(apiPath('v1', 'pods', desiredPods[0].metadata.namespace))).items as Obj[];
    const uid = desiredPods[0].metadata.ownerReferences[0].uid;
    const names = new Set(desiredPods.map((p) => p.metadata.name));
    const owned = actual.filter((p) => p.metadata.ownerReferences?.some((r: Obj) => r.uid === uid));
    restarted = owned.some((p) => names.has(p.metadata.name) && !ready(p));
    // Operators retain PVCs on scale-down; their owner still collects them on app deletion.
    for (const old of owned) if (!names.has(old.metadata.name)) await env.client.del(apiPath('v1', 'pods', old.metadata.namespace, old.metadata.name), { gracePeriodSeconds: 0 });
  }
  // Claims the API refused (the tenant's storage quota), by name: their pods are not created.
  const refusedClaims = new Map<string, { claim: Obj; error: ApiError }>();
  for (const obj of objects) {
    const collection = apiPath(obj.apiVersion, plurals[obj.kind], obj.metadata.namespace);
    const path = `${collection}/${obj.metadata.name}`;
    // Ordered creation as a StatefulSet's: after a refused pod (or a refused claim of a pod) the next ordinals wait.
    if (refused && (obj.kind === 'Pod' || obj.kind === 'PersistentVolumeClaim')) continue;
    if (obj.kind === 'Pod') {
      const claim = (obj.spec.volumes ?? []).map((v: Obj) => refusedClaims.get(v.persistentVolumeClaim?.claimName)).find(Boolean);
      // kube-controller-manager stateful_pod_control.go createPersistentVolumeClaims: the claim's
      // refusal is recorded on the set, and the pod is not created without its claim.
      if (claim) { await failedCreate(env, obj, claim.error, claim.claim); refused = true; continue; }
    }
    const current = await env.client.getOr(path);
    if (!current) {
      try { await env.client.ensure(collection, obj); }
      catch (e) {
        // A pod or claim the admission refuses (the tenant quota) leaves the event its controller records and the rest of the set waits.
        if (obj.kind === 'Pod' && e instanceof ApiError && e.status === 403) { await failedCreate(env, obj, e); refused = true; continue; }
        if (obj.kind === 'PersistentVolumeClaim' && e instanceof ApiError && e.status === 403) { refusedClaims.set(obj.metadata.name, { claim: obj, error: e }); continue; }
        throw e;
      }
      continue;
    }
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
/**
 * The Warning event a StatefulSet controller records when the API refuses a pod
 * or the claim of a pod (kube-controller-manager pkg/controller/statefulset/stateful_pod_control.go:
 * reason FailedCreate, "create Pod <pod> in StatefulSet <set> failed error: <admission error>",
 * recordClaimEvent "create Claim <claim> for Pod <pod> in StatefulSet <set> failed error: <admission error>").
 * The operators here create the data pods of their StatefulSets (rfr-…, the set is the pod name without its ordinal),
 * so a tenant that cannot read the set still finds the refusal among its namespace's events.
 */
export async function failedCreate(env: EmulatorEnv, pod: Obj, e: ApiError, claim?: Obj): Promise<void> {
  const ns = pod.metadata.namespace, set = String(pod.metadata.name).replace(/-\d+$/, '');
  let message = e.body;
  try { message = JSON.parse(e.body).message ?? e.body; } catch { /* plain text */ }
  const name = claim ? `${set}.failedcreate.${claim.metadata.name}` : `${set}.failedcreate.${pod.metadata.name}`;
  const path = apiPath('v1', 'events', ns, name);
  const text = claim
    ? `create Claim ${claim.metadata.name} for Pod ${pod.metadata.name} in StatefulSet ${set} failed error: ${message}`
    : `create Pod ${pod.metadata.name} in StatefulSet ${set} failed error: ${message}`;
  const old = await env.client.getOr(path);
  if (old) { await env.client.merge(path, { count: (old.count ?? 1) + 1, lastTimestamp: now(), message: text }); return; }
  await env.client.ensure(apiPath('v1', 'events', ns), { apiVersion: 'v1', kind: 'Event', metadata: { name, namespace: ns }, involvedObject: { apiVersion: 'apps/v1', kind: 'StatefulSet', name: set, namespace: ns }, type: 'Warning', reason: 'FailedCreate', message: text, source: { component: 'statefulset-controller' }, firstTimestamp: now(), lastTimestamp: now(), count: 1 });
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
