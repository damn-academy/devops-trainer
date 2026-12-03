// Giving a real cluster to the next exercise, shared by the cluster in the
// tab (kube-wasm/tab-cluster.ts) and the cluster on the company's server
// (serverlab/cluster.ts): what earlier exercises created goes, and the
// exercise's manifests and admin commands are applied. Both clusters reach
// their API server through the same kubectl, so the steps are the same;
// only the way a kubectl call travels differs.

import type { K8sSetup } from './state';
import type { Obj } from './util';

export interface KubectlResult {
  stdout: string;
  stderr: string;
  code: number;
}

/** One kubectl call as the cluster admin, given as a command line without "kubectl". */
export type AdminKubectl = (line: string, stdin?: string) => Promise<KubectlResult>;

export const SYSTEM_NAMESPACES = ['default', 'kube-system', 'kube-public', 'kube-node-lease'];
/** Objects of namespace default the cluster itself keeps there. */
const DEFAULT_KEEP = new Set(['ServiceAccount/default', 'ConfigMap/kube-root-ca.crt', 'Service/kubernetes', 'Endpoints/kubernetes', 'EndpointSlice/kubernetes']);
const NAMESPACED_RESET = 'deployments.apps,replicasets.apps,statefulsets.apps,daemonsets.apps,jobs.batch,cronjobs.batch,pods,services,configmaps,secrets,serviceaccounts,roles.rbac.authorization.k8s.io,rolebindings.rbac.authorization.k8s.io,horizontalpodautoscalers.autoscaling,persistentvolumeclaims,ingresses.networking.k8s.io,networkpolicies.networking.k8s.io';
export const CLUSTER_RESET = 'clusterroles.rbac.authorization.k8s.io,clusterrolebindings.rbac.authorization.k8s.io,persistentvolumes,storageclasses.storage.k8s.io,ingressclasses.networking.k8s.io';

/** The items of `kubectl get RESOURCES [-A] -o json`. */
export async function listItems(admin: AdminKubectl, resources: string, scope: '-A' | '' = '-A'): Promise<Obj[]> {
  const r = await admin(`get ${resources} ${scope} -o json`);
  if (r.code) throw new Error(r.stderr);
  return (JSON.parse(r.stdout).items ?? []) as Obj[];
}

/** The cluster-wide objects of a fresh cluster (system roles, the nodes' bootstrap bindings, the CRDs it came with), which stay on every reset. */
export async function clusterBaseline(admin: AdminKubectl): Promise<Set<string>> {
  return new Set((await listItems(admin, `${CLUSTER_RESET},${CRDS}`, '')).map((o) => `${o.kind}/${o.metadata.name}`));
}

const CRDS = 'customresourcedefinitions.apiextensions.k8s.io';

/**
 * Removes the CRDs earlier exercises created, with their objects. Finalizers
 * on those objects are lifted first: the operator that set them is not
 * running, and an object held by a finalizer would keep its namespace
 * Terminating and its CRD from going away.
 */
async function clearCustomKinds(admin: AdminKubectl, baseline: Set<string>): Promise<void> {
  const crds = (await listItems(admin, CRDS, '')).filter((o) => !baseline.has(`${o.kind}/${o.metadata.name}`));
  for (const crd of crds) {
    const resource = crd.metadata.name as string;
    const r = await admin(`get ${resource} -A -o json`);
    const items = r.code ? [] : ((JSON.parse(r.stdout).items ?? []) as Obj[]);
    for (const o of items.filter((x) => x.metadata.finalizers?.length)) {
      const ns = o.metadata.namespace ? ` -n ${o.metadata.namespace}` : '';
      await admin(`patch ${resource} ${o.metadata.name}${ns} --type=merge -p '{"metadata":{"finalizers":null}}'`);
    }
  }
  if (!crds.length) return;
  await admin(`delete ${crds.map((o) => `${CRDS}/${o.metadata.name}`).join(' ')} --wait=false --ignore-not-found`);
  // The next exercise may apply a CRD of the same name: wait until these are gone.
  const names = new Set(crds.map((o) => o.metadata.name as string));
  for (let i = 0; i < 60; i++) {
    if (!(await listItems(admin, CRDS, '')).some((o) => names.has(o.metadata.name))) break;
    await new Promise((r) => setTimeout(r, 500));
  }
}

/**
 * Removes what earlier exercises created: namespaces other than the
 * system ones (and those in `keep`), objects in default, cluster-wide RBAC
 * and storage objects not in the baseline (unless `keepObject` keeps them);
 * nodes cordoned or drained take pods again.
 */
export async function clearExercises(admin: AdminKubectl, baseline: Set<string>, keep: string[] = [], keepObject: (o: Obj) => boolean = () => false): Promise<void> {
  const items = (resources: string, scope: '-A' | '' = '-A') => listItems(admin, resources, scope);
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  await clearCustomKinds(admin, baseline);
  // Pods first and without a grace period: an emulated kubelet takes
  // minutes to confirm a graceful stop, and a namespace waits for them.
  const namespaces = (await items('namespaces', '')).map((o) => o.metadata.name as string).filter((n) => !SYSTEM_NAMESPACES.includes(n) && !keep.includes(n));
  const gone = (await items(NAMESPACED_RESET, '-A')).filter((o) => o.metadata.namespace === 'default' ? !DEFAULT_KEEP.has(`${o.kind}/${o.metadata.name}`) : namespaces.includes(o.metadata.namespace));
  const pods = gone.filter((o) => o.kind === 'Pod');
  for (const ns of new Set(pods.map((p) => p.metadata.namespace as string))) {
    await admin(`delete pods --all -n ${ns} --force --grace-period=0 --wait=false`);
  }
  const inDefault = gone.filter((o) => o.metadata.namespace === 'default' && o.kind !== 'Pod').map((o) => `${o.kind.toLowerCase()}/${o.metadata.name}`);
  if (inDefault.length) {
    await admin(`delete ${inDefault.join(' ')} -n default --wait=false --ignore-not-found`);
    // Their ReplicaSets go by garbage collection and meanwhile recreate the
    // pods just deleted: a Deployment of the exercise with the same name
    // and labels (the checkpoint's own web, for one) would then share its
    // selector with them. Wait until the old pods are gone.
    for (let i = 0; i < 120; i++) {
      const old = new Set(gone.map((g) => g.metadata.uid as string));
      const left = (await items('pods,replicasets.apps')).filter((o) => o.metadata.namespace === 'default' &&
        (old.has(o.metadata.uid) || (o.metadata.ownerReferences ?? []).some((r: { uid: string }) => old.has(r.uid))));
      if (!left.length) break;
      await admin('delete pods --all -n default --force --grace-period=0 --wait=false');
      await sleep(500);
    }
  }
  const clusterWide = (await items(CLUSTER_RESET, '')).filter((o) => !baseline.has(`${o.kind}/${o.metadata.name}`) && !keepObject(o)).map((o) => `${o.kind.toLowerCase()}/${o.metadata.name}`);
  if (clusterWide.length) await admin(`delete ${clusterWide.join(' ')} --wait=false --ignore-not-found`);
  if (namespaces.length) {
    await admin(`delete namespace ${namespaces.join(' ')} --wait=false`);
    for (let i = 0; i < 120; i++) {
      const left = (await items('namespaces', '')).filter((o) => namespaces.includes(o.metadata.name));
      if (!left.length) break;
      for (const ns of left) await admin(`delete pods --all -n ${ns.metadata.name} --force --grace-period=0 --wait=false`);
      await sleep(500);
    }
  }
  // Nodes an earlier exercise cordoned or drained take pods again.
  await admin('uncordon -l kubernetes.io/hostname');
}

/** Applies the exercise's manifests and admin commands. */
export async function applySetup(admin: AdminKubectl, setup: K8sSetup): Promise<void> {
  // A CRD goes first and must be established before objects of its kind
  // can be applied: in one stream kubectl would find no such kind yet.
  const isCrd = (m: string) => /^kind:\s*CustomResourceDefinition\s*$/m.test(m);
  const crds = (setup.manifests ?? []).filter(isCrd);
  const rest = (setup.manifests ?? []).filter((m) => !isCrd(m));
  for (const batch of [crds, rest]) {
    if (!batch.length) continue;
    const r = await admin('apply -f -', batch.map((m) => m.trim()).join('\n---\n') + '\n');
    if (r.code) throw new Error(`setup manifests: ${r.stderr}`);
    if (batch === crds) {
      const names = crds.map((m) => /^metadata:\s*\n\s+name:\s*(\S+)/m.exec(m)?.[1]).filter(Boolean);
      if (names.length) await admin(`wait --for=condition=Established ${names.map((n) => `${CRDS}/${n}`).join(' ')} --timeout=30s`);
    }
  }
  for (const line of setup.kubectl ?? []) await admin(line.replace(/^kubectl\s+/, ''));
}
