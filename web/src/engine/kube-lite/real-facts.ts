// The facts bridge for the real cluster in the tab (kube.wasm and a worker
// node in the RV64 emulator): what kubectl reads from the real API server is
// mapped to the same facts.k8s shape the simulator produces (facts.ts), so
// one Check judges both engines. Authorization decisions come from the API
// server's audit log, the way kube-lite records its own.

import type { K8sFacts } from './facts';
import { summarizeObjects } from './facts';
import type { Obj } from './util';
import { summarize } from './cluster';

/** Every kind a k8s-1 check looks at, in one `kubectl get … -A -o json`. */
export const REAL_RESOURCES = [
  'nodes', 'namespaces', 'pods', 'deployments.apps', 'replicasets.apps', 'statefulsets.apps', 'daemonsets.apps', 'controllerrevisions.apps',
  'services', 'endpointslices.discovery.k8s.io', 'configmaps', 'secrets', 'serviceaccounts',
  'roles.rbac.authorization.k8s.io', 'rolebindings.rbac.authorization.k8s.io', 'clusterroles.rbac.authorization.k8s.io', 'clusterrolebindings.rbac.authorization.k8s.io',
  'jobs.batch', 'cronjobs.batch', 'horizontalpodautoscalers.autoscaling', 'persistentvolumeclaims', 'persistentvolumes',
  'storageclasses.storage.k8s.io', 'csidrivers.storage.k8s.io', 'csinodes.storage.k8s.io', 'volumeattachments.storage.k8s.io', 'ingresses.networking.k8s.io', 'ingressclasses.networking.k8s.io', 'networkpolicies.networking.k8s.io',
  'poddisruptionbudgets.policy', 'priorityclasses.scheduling.k8s.io',
  // module 7: access, identity, admission
  'certificatesigningrequests.certificates.k8s.io',
  'validatingadmissionpolicies.admissionregistration.k8s.io', 'validatingadmissionpolicybindings.admissionregistration.k8s.io',
  'mutatingadmissionpolicies.admissionregistration.k8s.io', 'mutatingadmissionpolicybindings.admissionregistration.k8s.io',
  'validatingwebhookconfigurations.admissionregistration.k8s.io', 'mutatingwebhookconfigurations.admissionregistration.k8s.io',
].join(',');

/**
 * Images the node of the tab can run: the r22 medium's offline images
 * (unpacked in the checkpoint) and every tag of the site's registry
 * (tools/trainer-images/site-registry.txt, pulled through registry.lab).
 */
export const NODE_IMAGES = [
  // offline in the medium (tools/kube-wasm/node/node-media.py)
  'docker.io/library/busybox:1.37.0',
  // the site registry; trainer/web:1.0 is offline too
  'docker.io/library/busybox:1.37', 'docker.io/library/busybox:latest',
  'docker.io/library/nginx:1.29', 'docker.io/library/nginx:latest', 'docker.io/library/nginx:1.27',
  'docker.io/library/redis:8', 'docker.io/library/redis:latest',
  'docker.io/trainer/web:1.0', 'docker.io/trainer/web:1.1', 'docker.io/trainer/web:2.0', 'docker.io/trainer/web:2.1', 'docker.io/trainer/web:8080',
  'docker.io/trainer/client:1.0', 'docker.io/trainer/client:latest',
  'docker.io/trainer/hog:1.0', 'docker.io/trainer/hog:latest',
  'docker.io/trainer/job:1.0', 'docker.io/trainer/job:latest',
];

/** docker.io/library/busybox:1.37.0 for busybox:1.37.0, as containerd names images. */
export function fullImageName(ref: string): string {
  const [first, ...rest] = ref.split('/');
  const withHost = rest.length && (first.includes('.') || first.includes(':') || first === 'localhost') ? ref : `docker.io/${rest.length ? ref : `library/${ref}`}`;
  return /:[^/]+$|@/.test(withHost) ? withHost : `${withHost}:latest`;
}

/** The images of a task that the node of the tab does not have. */
export const missingImages = (images: string[] = []) => images.filter((i) => !NODE_IMAGES.includes(fullImageName(i)));

const RBAC_KINDS = ['ServiceAccount', 'Role', 'RoleBinding', 'ClusterRole', 'ClusterRoleBinding'];

/** The audit policy of the tab's API server: requests other than the node's and the system's, with the decision; access reviews with their answer. */
export const AUDIT_POLICY = `apiVersion: audit.k8s.io/v1
kind: Policy
omitStages: [RequestReceived, ResponseStarted]
rules:
- level: None
  userGroups: [system:nodes]
- level: None
  users: [system:apiserver, system:kube-proxy, system:kube-scheduler, system:kube-controller-manager]
- level: None
  verbs: [watch]
- level: None
  resources:
  - group: ""
    resources: [events]
  - group: events.k8s.io
  - group: coordination.k8s.io
  - group: discovery.k8s.io
  - group: authentication.k8s.io
- level: None
  nonResourceURLs: ["*"]
- level: RequestResponse
  resources:
  - group: authorization.k8s.io
    resources: [selfsubjectaccessreviews]
- level: Metadata
`;
export const AUDIT_LOG = '/var/log/kube-audit.log';
export const AUDIT_POLICY_PATH = '/etc/kubernetes/audit-policy.yaml';
/** kube-apiserver flags that write the audit log above into the tab's memory. */
export const AUDIT_ARGS = [`--audit-policy-file=${AUDIT_POLICY_PATH}`, `--audit-log-path=${AUDIT_LOG}`, '--audit-log-maxsize=0', '--audit-log-mode=blocking', '--audit-log-format=json'];

export interface Decision {
  user: string;
  groups: string[];
  verb: string;
  resource: string;
  group: string;
  namespace?: string;
  name?: string;
  allowed: boolean;
}

/** Clients of the tab's own machinery (the trainer, the controllers it runs as admin, the node), not of the learner. */
const machinery = (user: string) => user === 'admin' || user.startsWith('system:node:') || user.startsWith('system:kube-') || user === 'system:apiserver' || user.startsWith('system:serviceaccount:kube-system:') || user.startsWith('system:bootstrap:');

/**
 * Authorization decisions in kube-lite's shape (rbac.ts) from audit log
 * lines (JSON, one event per line). An impersonated request (`--as`, a
 * context with `as:`) counts for the impersonated user; `kubectl auth can-i`
 * (a SelfSubjectAccessReview) counts as the decision it asked about, as in
 * the simulator.
 */
export function auditDecisions(lines: string): Decision[] {
  const out: Decision[] = [];
  for (const line of lines.split('\n')) {
    if (!line.trim()) continue;
    let ev: Obj;
    try { ev = JSON.parse(line); } catch { continue; }
    if (ev.kind !== 'Event' || ev.stage !== 'ResponseComplete') continue;
    const who = ev.impersonatedUser ?? ev.user ?? {};
    const user: string = who.username ?? '';
    if (!user || machinery(user)) continue;
    const groups: string[] = who.groups ?? [];
    const ref: Obj = ev.objectRef ?? {};
    if (ref.resource === 'selfsubjectaccessreviews' && ref.apiGroup === 'authorization.k8s.io') {
      const ra: Obj | undefined = ev.requestObject?.spec?.resourceAttributes;
      const allowed = ev.responseObject?.status?.allowed;
      if (!ra || typeof allowed !== 'boolean') continue;
      out.push({ user, groups, verb: ra.verb, resource: ra.resource + (ra.subresource ? `/${ra.subresource}` : ''), group: ra.group ?? '', namespace: ra.namespace || undefined, name: ra.name || undefined, allowed });
      continue;
    }
    if (!ref.resource) continue;
    const decision = ev.annotations?.['authorization.k8s.io/decision'];
    if (decision !== 'allow' && decision !== 'forbid') continue;
    out.push({ user, groups, verb: ev.verb, resource: ref.resource + (ref.subresource ? `/${ref.subresource}` : ''), group: ref.apiGroup ?? '', namespace: ref.namespace || undefined, name: ref.name || undefined, allowed: decision === 'allow' });
  }
  return out;
}

/** What kube-lite leaves out of facts objects: server bookkeeping that differs on every run. */
function tidy(o: Obj): Obj {
  const copy = JSON.parse(JSON.stringify(o)) as Obj;
  delete copy.metadata?.managedFields;
  if (copy.metadata?.annotations) delete copy.metadata.annotations['kubectl.kubernetes.io/last-applied-configuration'];
  return copy;
}

/**
 * facts.k8s of the real cluster from the items of `kubectl get REAL_RESOURCES
 * -A -o json` (a List; each item carries its kind) and the decisions so far.
 */
export function realK8sFacts(list: Obj, decisions: Decision[] = [], context = 'default', timeline?: K8sFacts['timeline']): K8sFacts {
  const objects = ((list.items ?? []) as Obj[]).filter((o) => o.kind && o.kind !== 'Event' && o.kind !== 'Lease').map(tidy);
  return {
    env: 'real',
    rbac: { objects: objects.filter((o) => RBAC_KINDS.includes(o.kind)), decisions: decisions.slice(-200) as unknown as Obj[] },
    statefulsets: objects.filter((o) => o.kind === 'StatefulSet').map((s) => statefulSetFact(s, objects)),
    context,
    objects,
    ...summarizeObjects(objects),
    components: { 'kube-apiserver': true, 'kube-controller-manager': true, 'kube-scheduler': true, etcd: true },
    ...(timeline ? { timeline: timeline.slice(-300) } : {}),
  };
}

/**
 * A StatefulSet as the simulator's facts have it (facts.ts): its pods by
 * ordinal with the claims they mount, and the claims of its volume claim
 * templates with their phase and volume.
 */
function statefulSetFact(s: Obj, objects: Obj[]): Obj {
  const ns = s.metadata.namespace;
  const owned = objects.filter((p) => p.kind === 'Pod' && p.metadata?.namespace === ns && (p.metadata.ownerReferences ?? []).some((r: Obj) => r.controller && r.uid === s.metadata.uid));
  const ready = (p: Obj) => !p.metadata.deletionTimestamp && (p.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True');
  const templates: string[] = (s.spec?.volumeClaimTemplates ?? []).map((t: Obj) => t.metadata?.name).filter(Boolean);
  const claims = objects.filter((c) => c.kind === 'PersistentVolumeClaim' && c.metadata?.namespace === ns && templates.some((t) => {
    const prefix = `${t}-${s.metadata.name}-`;
    return c.metadata.name.startsWith(prefix) && /^\d+$/.test(c.metadata.name.slice(prefix.length));
  }));
  return {
    ns, name: s.metadata.name, replicas: s.spec?.replicas ?? 1, ready: s.status?.readyReplicas ?? 0, currentRevision: s.status?.currentRevision, updateRevision: s.status?.updateRevision,
    ordinals: owned.map((p) => ({ name: p.metadata.name, ordinal: Number(p.metadata.labels?.['apps.kubernetes.io/pod-index'] ?? p.metadata.name.slice(s.metadata.name.length + 1)), ready: ready(p), pvcs: (p.spec?.volumes ?? []).filter((v: Obj) => v.persistentVolumeClaim).map((v: Obj) => v.persistentVolumeClaim.claimName) })),
    pvcs: claims.map((c) => ({ name: c.metadata.name, phase: c.status?.phase, volume: c.spec?.volumeName })),
  };
}

type Entry = { kind: string; ns: string; name: string; rv: string; obj: Obj };

/**
 * k8s.timeline of the real cluster: the simulator records every change in
 * its store; here successive lists (one after every command) are compared,
 * so an object that appeared, changed or disappeared between two commands
 * gives ADDED, MODIFIED or DELETED, in the simulator's shape. An object
 * created and deleted between two lists leaves no trace, which no check
 * needs: each looks at the result of the learner's commands.
 */
export class RealTimeline {
  events: NonNullable<K8sFacts['timeline']> = [];
  private last?: Map<string, Entry>;
  private rv = 0;

  /** Forget the history: the next list is the new starting point. */
  reset() {
    this.events = [];
    this.last = undefined;
  }

  /**
   * Notes objects read right after a write of the learner's, before the next
   * full list: a controller may undo the write within a second (Argo CD's
   * self-heal), and the change must not be missed. Objects missing from
   * `items` are not taken as deleted.
   */
  observePart(items: Obj[], now = Date.now()) {
    if (!this.last) return;
    for (const o of items) {
      if (!o.kind || !o.metadata?.uid) continue;
      const e: Entry = { kind: o.kind, ns: o.metadata.namespace ?? '', name: o.metadata.name, rv: o.metadata.resourceVersion ?? '', obj: o };
      const before = this.last.get(o.metadata.uid);
      if (before && before.rv === e.rv) continue;
      this.events.push({ rv: ++this.rv, at: now, type: before ? 'MODIFIED' : 'ADDED', kind: e.kind, ns: e.ns, name: e.name, summary: summarize(o) });
      this.last.set(o.metadata.uid, e);
    }
  }

  /** Compares a list of `kubectl get … -A -o json` with the previous one. */
  observe(list: Obj, now = Date.now()) {
    const next = new Map<string, Entry>();
    for (const o of (list.items ?? []) as Obj[]) {
      if (!o.kind || o.kind === 'Event' || o.kind === 'Lease' || !o.metadata?.uid) continue;
      next.set(o.metadata.uid, { kind: o.kind, ns: o.metadata.namespace ?? '', name: o.metadata.name, rv: o.metadata.resourceVersion ?? '', obj: o });
    }
    if (this.last) {
      const push = (type: string, e: Entry) => this.events.push({ rv: ++this.rv, at: now, type, kind: e.kind, ns: e.ns, name: e.name, summary: summarize(e.obj) });
      for (const [uid, e] of next) {
        const before = this.last.get(uid);
        if (!before) push('ADDED', e);
        else if (before.rv !== e.rv) push('MODIFIED', e);
      }
      for (const [uid, e] of this.last) if (!next.has(uid)) push('DELETED', e);
      if (this.events.length > 600) this.events.splice(0, this.events.length - 600);
    }
    this.last = next;
  }
}

/**
 * The simulator's worker-N as the real cluster in the tab names it: kuberoot
 * names a node after the last bytes of its MAC, and the tab's N-th node has
 * MAC …:00:00:0N (kube-wasm/extra-node.ts).
 */
export const realNodeName = (simName: string) => simName.replace(/^worker-(\d+)$/, (_, n: string) => `kuberoot-${Number(n).toString(16).padStart(6, '0')}`);
/** A text naming the simulator's worker nodes, with the real cluster's names. */
export const withRealNodeNames = (text: string) => text.replace(/\bworker-(\d+)\b/g, (w) => realNodeName(w));
/** The node a check means by the simulator's name, on the engine the facts come from. */
export const nodeNamed = (k8s: { env: string }, simName: string) => (k8s.env === 'real' ? realNodeName(simName) : simName);
