// The cluster attached to a simulated machine (SimMachineApi.ext('k8s')),
// the kubeconfig file kubectl reads, and the TerminalSetup.ext.k8s hook.

import YAML from 'yaml';
import type { SimMachineApi, Snapshotable } from '../../core/types';
import type { AddonId } from './addons';
import { Cluster, type ClusterOptions, type Components } from './cluster';
import { parseManifests } from './manifests';
import { runKubectl } from './kubectl/index';
import { registerStaticTokens } from './authn';

export interface K8sSetup {
  /** Node names; default cp-1, worker-1, worker-2. */
  nodes?: string[];
  /**
   * Worker nodes the exercise needs on the real cluster in the tab (default
   * 1): each further one is another emulated machine (about 1.3 GB of the
   * tab's memory). The simulator always has its nodes.
   */
  workers?: number;
  components?: Partial<Components>;
  controlPlaneTaint?: boolean;
  /** Manifests (YAML, several documents allowed) applied before the learner gets the prompt. */
  manifests?: string[];
  /** Commands run with kubectl as the cluster admin before the prompt (kubectl create deployment …). */
  kubectl?: string[];
  /** Virtual time to let pass after the manifests (default 30s). */
  settle?: number;
  /** Namespace of the default context. */
  namespace?: string;
  /** Bootstrap deployment roles in scenario namespaces (default: true when namespace is set). */
  trainingDeployer?: boolean;
  /** Extra contexts in the kubeconfig: name → namespace. */
  contexts?: Record<string, string>;
  /**
   * The text of the kubeconfig the scenario hands out as the training
   * deployer's key (trainingDeployer). The simulator takes any key; a real
   * cluster replaces this text, in the terminal's files and in the forge's
   * CI variables, with a kubeconfig holding a real token of that account.
   */
  deployerKey?: string;
  /**
   * Images the scenario's registry holds before the prompt, each its base
   * image as it is (the forge registry's site:latest, deployed by hand
   * before the lesson). A real cluster pushes them to the space's registry.
   */
  images?: { ref: string; from: string }[];
  /** Node power or component changes after the manifests ("the cluster you are given is broken"). */
  after?: { power?: Record<string, boolean>; components?: Partial<Components>; kubelet?: Record<string, boolean> };
  /** Start without CoreDNS (constructor runs). */
  bare?: boolean;
  /** Add-ons installed at boot: ingress-nginx, metallb, csi-hostpath, cert-manager, metrics-server, flux, prometheus… */
  addons?: AddonId[];
  /** The CNI replaces kube-proxy (Cilium). */
  proxyReplacement?: boolean;
  /** A kubeadm cluster of this version instead of the default k3s one. */
  kubeadmVersion?: string;
  seed?: number;
}

export class K8sState implements Snapshotable {
  cluster: Cluster | null = null;
  snapshot(): unknown {
    return this.cluster ? this.cluster.snapshot() : null;
  }
  restore(s: unknown): void {
    if (!s) {
      this.cluster = null;
      return;
    }
    const c = this.cluster ?? new Cluster({ nodes: (s as { nodes: { name: string }[] }).nodes.map((n) => n.name) });
    c.restore(s);
    this.cluster = c;
  }
}

export function k8sState(m: SimMachineApi): K8sState {
  return m.ext('k8s', () => new K8sState());
}

/** The cluster of this machine; created on first use when a kubeconfig exists. */
export function clusterOf(m: SimMachineApi, opts?: ClusterOptions): Cluster {
  const st = k8sState(m);
  if (!st.cluster) st.cluster = new Cluster(opts);
  return st.cluster;
}

export function machineNow(m: SimMachineApi): number {
  const anyM = m as unknown as { now?: () => number };
  return typeof anyM.now === 'function' ? anyM.now() : Date.now();
}

export const KUBECONFIG_PATH = (home: string) => `${home}/.kube/config`;

export function kubeconfigYaml(namespace: string | undefined, contexts: Record<string, string> = {}): string {
  const ctx = (name: string, ns?: string) => ({ context: { cluster: 'default', user: 'default', ...(ns ? { namespace: ns } : {}) }, name });
  const cfg = {
    apiVersion: 'v1',
    clusters: [{ cluster: { 'certificate-authority-data': 'LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUJkekNDQVIyZ0F3SUJBZ0lCQURBS0JnZ3Foa2pPUFFRREFqQWpNU0V3SHdZRFZRUUREQmhyTTNNdGMyVnkKLS0tLS1FTkQgQ0VSVElGSUNBVEUtLS0tLQo=', server: 'https://127.0.0.1:6443' }, name: 'default' }],
    contexts: [ctx('default', namespace), ...Object.entries(contexts).map(([n, ns]) => ctx(n, ns)), ...['developer', 'deployer'].filter(name => !(name in contexts)).map(name => ({ name, context: { cluster: 'default', user: name, namespace: namespace ?? 'default' } }))],
    'current-context': 'default',
    kind: 'Config',
    preferences: {},
    users: [...['developer', 'deployer'].map(name => ({ name, user: { token: `kube-lite-user:${name}` } })), { name: 'default', user: { 'client-certificate-data': 'LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUJrVENDQVRlZ0F3SUJBZ0lJUkVEQUNURUQKLS0tLS1FTkQgQ0VSVElGSUNBVEUtLS0tLQo=', 'client-key-data': 'LS0tLS1CRUdJTiBFQyBQUklWQVRFIEtFWS0tLS0tCk1IY0NBUUVFSUhSRURBQ1RFRAotLS0tLUVORCBFQyBQUklWQVRFIEtFWS0tLS0tCg==' } }],
  };
  return YAML.stringify(cfg);
}

/** Words of a setup line as a shell splits them: single and double quotes group, a backslash escapes. */
function shellWords(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quote = '';
  let has = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = '';
      else if (ch === '\\' && quote === '"' && i + 1 < line.length) cur += line[++i];
      else cur += ch;
    } else if (ch === "'" || ch === '"') { quote = ch; has = true; }
    else if (ch === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; }
    else if (/\s/.test(ch)) { if (has || cur) out.push(cur); cur = ''; has = false; }
    else cur += ch;
  }
  if (has || cur) out.push(cur);
  return out;
}

/** The TerminalSetup.ext.k8s hook: a cluster, a kubeconfig, the scenario manifests. */
export async function applyK8sSetup(m: SimMachineApi, value: unknown): Promise<void> {
  const v = (value ?? {}) as K8sSetup;
  const st = k8sState(m);
  const c = new Cluster({ nodes: v.nodes, components: v.bare ? { ...v.components, coredns: false } : v.components, controlPlaneTaint: v.controlPlaneTaint, bare: v.bare, seed: v.seed, addons: v.addons, proxyReplacement: v.proxyReplacement, kubeadmVersion: v.kubeadmVersion });
  st.cluster = c;
  registerStaticTokens(c, v.deployerKey);
  const login = m.users.find((u) => u.name === 'learner') ?? m.users.find((u) => u.uid >= 1000);
  for (const u of [login, m.users.find((x) => x.name === 'root')]) {
    if (!u) continue;
    const dir = `${u.home}/.kube`;
    if (!m.rootFs.exists(dir)) m.rootFs.mkdir(dir, { parents: true });
    m.rootFs.writeFile(KUBECONFIG_PATH(u.home), kubeconfigYaml(v.namespace, v.contexts));
    m.rootFs.chmod(KUBECONFIG_PATH(u.home), 0o600);
    m.rootFs.chown(dir, u.uid, u.gid);
    m.rootFs.chown(KUBECONFIG_PATH(u.home), u.uid, u.gid);
  }
  for (const text of v.manifests ?? []) {
    for (const doc of parseManifests(text, 'setup.yaml')) {
      try {
        c.apply(doc, { namespace: doc.metadata?.namespace });
      } catch (e) {
        console.warn('k8s setup manifest failed', (e as Error).message);
      }
    }
  }
  // Existing CI scenarios provide a namespaced deployment identity. Its permissions
  // are ordinary objects that lessons can inspect, revoke or replace.
  const deploymentNamespaces = v.namespace && v.trainingDeployer !== false ? c.list('Namespace').map(n => n.metadata.name as string).filter(ns => ns === v.namespace || !['default', 'kube-system', 'kube-public', 'kube-node-lease'].includes(ns)) : [];
  for (const namespace of deploymentNamespaces) {
    const apiVersion = 'rbac.authorization.k8s.io/v1';
    const metadata = { name: 'training-deployer', namespace };
    if (!c.get('Role', namespace, metadata.name)) c.create({ apiVersion, kind: 'Role', metadata, rules: [
      { apiGroups: ['apps'], resources: ['deployments', 'statefulsets'], verbs: ['get', 'list', 'watch', 'create', 'update', 'patch'] },
      { apiGroups: ['apps'], resources: ['replicasets', 'controllerrevisions'], verbs: ['get', 'list', 'watch'] },
      { apiGroups: [''], resources: ['services'], verbs: ['get', 'list', 'watch', 'create', 'update', 'patch'] },
      { apiGroups: [''], resources: ['pods', 'pods/log', 'events'], verbs: ['get', 'list', 'watch'] },
    ] });
    if (!c.get('RoleBinding', namespace, metadata.name)) c.create({ apiVersion, kind: 'RoleBinding', metadata, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'Role', name: metadata.name }, subjects: [{ kind: 'User', apiGroup: 'rbac.authorization.k8s.io', name: 'deployer' }] });
  }
  if (v.kubectl?.length) {
    for (const line of v.kubectl) { const words = shellWords(line); await runKubectl(m, c, words.slice(words[0] === 'kubectl' ? 1 : 0), { quiet: true }); }
  }
  c.advance(v.settle ?? 30_000);
  if (v.after) {
    for (const [n, on] of Object.entries(v.after.power ?? {})) {
      const node = c.node(n);
      if (node) node.power = on;
    }
    for (const [n, on] of Object.entries(v.after.kubelet ?? {})) {
      const node = c.node(n);
      if (node) node.kubelet = on;
    }
    Object.assign(c.components, v.after.components ?? {});
    c.advance(1000);
  }
  c.timeline = [];
  c.lastReal = machineNow(m);
}
