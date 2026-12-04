// PodDisruptionBudgets: the disruption controller (pkg/controller/disruption)
// that keeps the budget's status, and the eviction subresource
// (pkg/registry/core/pod/storage/eviction.go) that spends it. kubectl drain
// evicts through this path, so a budget at zero makes it wait and retry.

import { selects } from './admission';
import { ApiError, type Cluster } from './cluster';
import { clone, intOrPercent, iso, type Obj } from './util';

/** An eviction recorded in status.disruptedPods is forgotten after this long if the pod is still there. */
const DELETION_TIMEOUT = 2 * 60_000;

const ready = (p: Obj) => (p.status?.conditions ?? []).some((x: Obj) => x.type === 'Ready' && x.status === 'True');
const controllerRef = (o: Obj): Obj | undefined => (o.metadata.ownerReferences ?? []).find((r: Obj) => r.controller);

/** Pods a budget covers: same namespace, selector matches (an empty selector matches every pod). */
export function pdbPods(c: Cluster, pdb: Obj): Obj[] {
  const sel = pdb.spec?.selector;
  const empty = !sel || (!Object.keys(sel.matchLabels ?? {}).length && !(sel.matchExpressions ?? []).length);
  return c.list('Pod', pdb.metadata.namespace).filter((p) => (empty ? !!sel : selects(sel, p.metadata.labels)));
}

export function pdbsFor(c: Cluster, pod: Obj): Obj[] {
  return c.list('PodDisruptionBudget', pod.metadata.namespace).filter((b) => pdbPods(c, b).some((p) => p.metadata.uid === pod.metadata.uid));
}

/** The scale of the controller that owns a pod (Deployment through its ReplicaSet, StatefulSet, ReplicaSet). */
function scaleOf(c: Cluster, pod: Obj): { uid: string; scale: number } | undefined {
  const ref = controllerRef(pod);
  if (!ref) return undefined;
  const ns = pod.metadata.namespace;
  if (ref.kind === 'ReplicaSet') {
    const rs = c.get('ReplicaSet', ns, ref.name);
    if (!rs) return undefined;
    const dref = controllerRef(rs);
    if (dref?.kind === 'Deployment') {
      const d = c.get('Deployment', ns, dref.name);
      if (d) return { uid: d.metadata.uid, scale: d.spec.replicas ?? 1 };
    }
    return { uid: rs.metadata.uid, scale: rs.spec.replicas ?? 1 };
  }
  if (ref.kind === 'StatefulSet') {
    const s = c.get('StatefulSet', ns, ref.name);
    return s ? { uid: s.metadata.uid, scale: s.spec.replicas ?? 1 } : undefined;
  }
  return undefined;
}

/** One pass of the disruption controller over a budget. */
export function reconcilePdb(c: Cluster, pdb: Obj): void {
  const pods = pdbPods(c, pdb);
  const spec = pdb.spec ?? {};
  const prev: Obj = pdb.status ?? {};
  const cond = (status: string, reason: string, message = ''): Obj => {
    const p = (prev.conditions ?? []).find((x: Obj) => x.type === 'DisruptionAllowed');
    return { type: 'DisruptionAllowed', status, reason, message, observedGeneration: pdb.metadata.generation, lastTransitionTime: p && p.status === status && p.reason === reason ? p.lastTransitionTime : iso(c.now) };
  };
  // Evictions the API server recorded: kept until the pod is seen terminating or the timeout passes.
  const disrupted: Obj = {};
  for (const [name, at] of Object.entries(prev.disruptedPods ?? {})) {
    const p = pods.find((x) => x.metadata.name === name);
    if (!p || p.metadata.deletionTimestamp) continue;
    if (c.now - Date.parse(String(at)) >= DELETION_TIMEOUT) continue;
    disrupted[name] = at;
  }
  let expected: number;
  let desired: number;
  let failed: string | undefined;
  if (typeof spec.maxUnavailable !== 'undefined' || (typeof spec.minAvailable === 'string' && spec.minAvailable.endsWith('%'))) {
    // Percentages and maxUnavailable need the scale of the owning controllers.
    const seen = new Map<string, number>();
    for (const p of pods) {
      const s = scaleOf(c, p);
      if (!s) {
        failed = `found no controllers for pod "${p.metadata.name}"`;
        break;
      }
      seen.set(s.uid, s.scale);
    }
    expected = [...seen.values()].reduce((a, b) => a + b, 0);
    if (spec.maxUnavailable !== undefined) desired = Math.max(0, expected - intOrPercent(spec.maxUnavailable, expected, true));
    else desired = intOrPercent(spec.minAvailable, expected, true);
  } else {
    expected = pods.length;
    desired = typeof spec.minAvailable === 'number' ? spec.minAvailable : Number(spec.minAvailable ?? 0);
  }
  const healthy = pods.filter((p) => !p.metadata.deletionTimestamp && ready(p) && !(p.metadata.name in disrupted)).length;
  let status: Obj;
  if (failed) {
    if (!c.eventsFor(pdb).some((e) => e.reason === 'NoControllers' && e.message === failed)) c.event(pdb, 'Warning', 'NoControllers', failed, 'controllermanager');
    status = { ...prev, observedGeneration: pdb.metadata.generation, disruptionsAllowed: 0, conditions: [cond('False', 'SyncFailed', failed)] };
  } else {
    const allowed = Math.max(0, healthy - desired);
    status = {
      currentHealthy: healthy,
      desiredHealthy: desired,
      ...(Object.keys(disrupted).length ? { disruptedPods: disrupted } : {}),
      disruptionsAllowed: allowed,
      expectedPods: expected,
      observedGeneration: pdb.metadata.generation,
      conditions: [allowed > 0 ? cond('True', 'SufficientPods') : cond('False', 'InsufficientPods')],
    };
  }
  c.putStatus(pdb, status);
}

const VIOLATION = "Cannot evict pod as it would violate the pod's disruption budget.";

/** The eviction subresource. */
export function evictPod(c: Cluster, ns: string, name: string, opts: { grace?: number; dryRun?: boolean }): Obj {
  const pod = c.get('Pod', ns, name);
  if (!pod) throw new ApiError(404, 'NotFound', `pods "${name}" not found`);
  const finish = (): Obj => {
    if (opts.dryRun) return pod;
    // The API server marks the pod before deleting it (PodDisruptionConditions).
    const fresh = c.get('Pod', ns, name)!;
    if (!fresh.metadata.deletionTimestamp && fresh.status?.phase !== 'Succeeded' && fresh.status?.phase !== 'Failed') {
      const conds = (fresh.status?.conditions ?? []).filter((x: Obj) => x.type !== 'DisruptionTarget');
      c.putStatus(fresh, { ...fresh.status, conditions: [...conds, { type: 'DisruptionTarget', status: 'True', lastProbeTime: null, lastTransitionTime: iso(c.now), reason: 'EvictionByEvictionAPI', message: 'Eviction API: evicting' }] });
    }
    return c.delete('Pod', ns, name, { grace: opts.grace });
  };
  // Terminal, pending and already terminating pods are not protected by a budget.
  const phase = pod.status?.phase ?? 'Pending';
  if (phase === 'Succeeded' || phase === 'Failed' || phase === 'Pending' || pod.metadata.deletionTimestamp) return finish();
  const pdbs = pdbsFor(c, pod);
  if (!pdbs.length) return finish();
  if (pdbs.length > 1) throw new ApiError(500, 'InternalError', 'This pod has more than one PodDisruptionBudget, which the eviction subresource does not support.');
  const pdb = pdbs[0];
  const st: Obj = pdb.status ?? {};
  if ((st.observedGeneration ?? 0) < (pdb.metadata.generation ?? 1)) throw new ApiError(429, 'TooManyRequests', VIOLATION);
  if (!ready(pod)) {
    // An unhealthy pod: AlwaysAllow lets it go; IfHealthyBudget only while the budget is met.
    if (pdb.spec?.unhealthyPodEvictionPolicy === 'AlwaysAllow') return finish();
    if ((st.currentHealthy ?? 0) >= (st.desiredHealthy ?? 0) && (st.desiredHealthy ?? 0) > 0) return finish();
  }
  if ((st.disruptionsAllowed ?? 0) <= 0) throw new ApiError(429, 'TooManyRequests', VIOLATION);
  if (!opts.dryRun) {
    const allowed = st.disruptionsAllowed - 1;
    const conds = clone(st.conditions ?? []).map((x: Obj) => (x.type === 'DisruptionAllowed' && allowed === 0 ? { ...x, status: 'False', reason: 'InsufficientPods', message: '', lastTransitionTime: iso(c.now) } : x));
    c.putStatus(pdb, { ...st, disruptionsAllowed: allowed, disruptedPods: { ...(st.disruptedPods ?? {}), [name]: iso(c.now) }, conditions: conds });
  }
  return finish();
}

/** Would removing this pod violate a budget right now (for the scheduler's preemption)? */
export function violatesBudget(c: Cluster, pod: Obj, spent: Map<string, number>): boolean {
  for (const pdb of pdbsFor(c, pod)) {
    const left = (pdb.status?.disruptionsAllowed ?? 0) - (spent.get(pdb.metadata.uid) ?? 0);
    if (left <= 0) return true;
  }
  return false;
}
