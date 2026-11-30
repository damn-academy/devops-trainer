// The real cluster of a lesson page: one kube.wasm control plane and one
// worker node per browser tab (node-engine.ts), started on the learner's
// request and shared by every terminal of the page. One terminal owns the
// cluster at a time; taking it over resets the cluster to that terminal's
// starting state (its K8sSetup), so exercises never see each other's objects.

import { splitArgs, type KubectlResult, type Loaded } from './loader';
import { NODE_NAME, startNodeEngine, type NodeEngine } from './node-engine';
import { nodeIdentity, startExtraNode, type ExtraNode } from './extra-node';
import { AUDIT_ARGS, AUDIT_LOG, AUDIT_POLICY, AUDIT_POLICY_PATH, auditDecisions, realK8sFacts, RealTimeline, REAL_RESOURCES, type Decision } from '../kube-lite/real-facts';
import type { K8sFacts } from '../kube-lite/facts';
import { DNS_MANIFEST, dnsHosts } from '../kube-lite/real-dns';
import type { K8sSetup } from '../kube-lite/state';
import type { Obj } from '../kube-lite/util';

/** The published node the site serves (deploy/nginx.conf, tools/kube-wasm/publish-node.mjs). */
export const NODE_JSON = '/rv64/node/node.json';
/** The learner's kubeconfig inside kube.wasm; every kubectl call of a lesson terminal uses it. */
export const KUBECONFIG = '/root/.kube/config';

export type ClusterPhase = 'idle' | 'starting' | 'ready' | 'failed';
export interface ClusterStatus {
  phase: ClusterPhase;
  /** Moments so far (ms since start): 'apiserver ready', 'node Ready', 'fresh heartbeat'… */
  marks: Record<string, number>;
  /** The node reports to the API server (pods can start). */
  nodeUp: boolean;
  error?: string;
  /** Storage key of the terminal that owns the cluster. */
  owner?: string;
  /** Worker nodes started so far (1: the restored one). */
  workers?: number;
}

const SYSTEM_NAMESPACES = ['default', 'kube-system', 'kube-public', 'kube-node-lease'];
/** Objects of namespace default the cluster itself keeps there. */
const DEFAULT_KEEP = new Set(['ServiceAccount/default', 'ConfigMap/kube-root-ca.crt', 'Service/kubernetes', 'Endpoints/kubernetes', 'EndpointSlice/kubernetes']);
const NAMESPACED_RESET = 'deployments.apps,replicasets.apps,statefulsets.apps,daemonsets.apps,jobs.batch,cronjobs.batch,pods,services,configmaps,secrets,serviceaccounts,roles.rbac.authorization.k8s.io,rolebindings.rbac.authorization.k8s.io,horizontalpodautoscalers.autoscaling,persistentvolumeclaims,ingresses.networking.k8s.io,networkpolicies.networking.k8s.io';
const CLUSTER_RESET = 'clusterroles.rbac.authorization.k8s.io,clusterrolebindings.rbac.authorization.k8s.io,persistentvolumes,storageclasses.storage.k8s.io,ingressclasses.networking.k8s.io';

export function kubeconfigFor(namespace = 'default', contexts: Record<string, string> = {}): string {
  const ctx = (name: string, user: string, ns: string) => `- name: ${name}\n  context:\n    cluster: default\n    user: ${user}\n    namespace: ${ns}\n`;
  return `apiVersion: v1
kind: Config
clusters:
- name: default
  cluster:
    server: http://127.0.0.1:8080
users:
- name: default
  user: {}
- name: developer
  user:
    as: developer
- name: deployer
  user:
    as: deployer
contexts:
${ctx('default', 'default', namespace)}${Object.entries(contexts).map(([n, ns]) => ctx(n, 'default', ns)).join('')}${['developer', 'deployer'].filter((n) => !(n in contexts)).map((n) => ctx(n, n, namespace)).join('')}current-context: default
`;
}

class TabCluster {
  status: ClusterStatus = { phase: 'idle', marks: {}, nodeUp: false };
  private engine?: NodeEngine;
  private started?: Promise<void>;
  private listeners = new Set<(s: ClusterStatus) => void>();
  private decisions: Decision[] = [];
  private timeline = new RealTimeline();
  /** The last 64 KB the first node printed on its console (diagnostics). */
  nodeConsole = '';
  private dnsHosts?: string;
  private auditOffset = 0;
  private baseline?: Set<string>;
  private queue: Promise<unknown> = Promise.resolve();

  subscribe(fn: (s: ClusterStatus) => void): () => void {
    this.listeners.add(fn);
    fn(this.status);
    return () => this.listeners.delete(fn);
  }
  private emit(patch: Partial<ClusterStatus>) {
    this.status = { ...this.status, ...patch };
    for (const fn of this.listeners) fn(this.status);
  }

  /** Starts the control plane and the node once per tab; resolves when kubectl works. */
  start(): Promise<void> {
    this.started ??= (async () => {
      this.emit({ phase: 'starting' });
      try {
        this.engine = await startNodeEngine({
          node: NODE_JSON,
          apiserverArgs: AUDIT_ARGS,
          beforeStart: (k: Loaded) => k.memfs.writeFile(AUDIT_POLICY_PATH, AUDIT_POLICY),
          onMark: (_n, _ms, marks) => this.emit({ marks: { ...marks }, nodeUp: 'fresh heartbeat' in marks }),
          onError: (text) => console.warn(`[tab cluster] ${text}`),
          onConsole: (text) => { this.nodeConsole = (this.nodeConsole + text).slice(-65536); },
        });
        this.write(KUBECONFIG, kubeconfigFor());
        await this.applyDns();
        this.emit({ phase: 'ready' });
      } catch (e) {
        this.emit({ phase: 'failed', error: String(e) });
        throw e;
      }
    })();
    return this.started;
  }

  private get k(): Loaded {
    if (!this.engine) throw new Error('the cluster is not started');
    return this.engine.k;
  }

  write(path: string, data: string | Uint8Array) {
    this.k.memfs.writeFile(path, data);
  }
  remove(path: string) {
    this.k.memfs.remove(path);
  }

  /** One kubectl call as the learner (their kubeconfig), serialised with the trainer's own calls. */
  kubectl(args: string[], stdin = ''): Promise<KubectlResult> {
    const withConfig = args.some((a) => a === '--kubeconfig' || a.startsWith('--kubeconfig=')) ? args : [`--kubeconfig=${KUBECONFIG}`, ...args];
    return this.run(withConfig, stdin);
  }
  private run(args: string[], stdin = ''): Promise<KubectlResult> {
    const next = this.queue.then(() => this.k.api.kubectl(args, stdin));
    this.queue = next.catch(() => undefined);
    return next;
  }
  private async admin(line: string, stdin = ''): Promise<KubectlResult> {
    return this.run(splitArgs(line), stdin);
  }
  private async items(resources: string, scope: '-A' | '' = '-A'): Promise<Obj[]> {
    const r = await this.admin(`get ${resources} ${scope} -o json`);
    if (r.code) throw new Error(r.stderr);
    return (JSON.parse(r.stdout).items ?? []) as Obj[];
  }

  /** New audit events since the last call, as decisions. */
  private readAudit() {
    const bytes = this.k.memfs.readFile(AUDIT_LOG, this.auditOffset);
    if (!bytes?.length) return;
    const text = new TextDecoder().decode(bytes);
    const end = text.lastIndexOf('\n');
    if (end < 0) return;
    this.auditOffset += new TextEncoder().encode(text.slice(0, end + 1)).length;
    this.decisions.push(...auditDecisions(text.slice(0, end + 1)));
    if (this.decisions.length > 500) this.decisions.splice(0, this.decisions.length - 500);
  }

  /**
   * Every object the checks may look at: the kinds of REAL_RESOURCES and the
   * custom resources of every CRD (k8s.objects[kind=Website] of the operators
   * lesson, for one), as one List.
   */
  private async listAll(): Promise<{ items?: Obj[] } & Obj> {
    const r = await this.admin(`get ${REAL_RESOURCES},customresourcedefinitions.apiextensions.k8s.io -A -o json`);
    if (r.code) throw new Error(r.stderr);
    const list = JSON.parse(r.stdout);
    const plurals = (list.items ?? []).filter((o: Obj) => o.kind === 'CustomResourceDefinition' && o.status?.acceptedNames?.plural)
      .map((o: Obj) => `${o.status.acceptedNames.plural}.${o.spec.group}`);
    if (plurals.length) {
      const c = await this.admin(`get ${plurals.join(',')} -A -o json`);
      if (!c.code) list.items = [...(list.items ?? []), ...(JSON.parse(c.stdout).items ?? [])];
    }
    return list;
  }

  /** facts.k8s of the cluster now. */
  async facts(): Promise<K8sFacts> {
    const list = await this.listAll();
    this.readAudit();
    const ctx = await this.kubectl(['config', 'current-context']);
    this.timeline.observe(list);
    await this.syncDns(list.items ?? []);
    return realK8sFacts(list, this.decisions, ctx.stdout.trim() || 'default', this.timeline.events);
  }

  /**
   * k8s.reach of the simulator on the real cluster: an HTTP request from
   * every running pod named client to every Service by its full DNS name,
   * with curl inside the pod (trainer/client), as the simulator's probe
   * does. Status 0 when no answer came; exit is curl's exit code.
   */
  async reach(): Promise<NonNullable<K8sFacts['reach']>> {
    const objs = await this.items('pods,services');
    const clients = objs.filter((o) => o.kind === 'Pod' && o.metadata.name === 'client' && !o.metadata.deletionTimestamp && o.status?.phase === 'Running');
    const services = objs.filter((o) => o.kind === 'Service' && o.metadata.namespace !== 'kube-system' && o.metadata.name !== 'kubernetes');
    const out: NonNullable<K8sFacts['reach']> = [];
    // One exec per client (each costs seconds on the emulated node): curl
    // every Service in a loop and print "status exit" per line.
    for (const cl of clients) {
      if (!services.length) break;
      const urls = services.map((s) => `http://${s.metadata.name}.${s.metadata.namespace}.svc.cluster.local:${s.spec?.ports?.[0]?.port ?? 80}/`);
      const script = `for u in ${urls.join(' ')}; do c=$(curl -s -o /dev/null -m 4 -w %{http_code} $u); echo "$c $?"; done`;
      const r = await this.run(['exec', '-n', cl.metadata.namespace, 'client', '--request-timeout=90s', '--', 'sh', '-c', script]);
      const rows = r.stdout.trim().split('\n');
      services.forEach((s, i) => {
        const [code, exit] = (rows[i] ?? '').trim().split(/\s+/);
        out.push({ from: `${cl.metadata.namespace}/client`, to: `${s.metadata.name}.${s.metadata.namespace}`, status: Number(code) || 0, exit: rows[i] ? Number(exit) : 7 });
      });
    }
    return out;
  }

  /** The cluster DNS (real-dns.ts): a Deployment coredns and the Service kube-dns, as at the cluster's start. */
  private async applyDns() {
    const r = await this.admin('apply -f -', DNS_MANIFEST);
    if (r.code) console.warn(`[tab cluster] dns: ${r.stderr}`);
    this.dnsHosts = undefined;
  }
  /** Writes the cluster's names into coredns-hosts when they changed. */
  private async syncDns(objects: Obj[]) {
    const hosts = dnsHosts(objects);
    if (hosts === this.dnsHosts) return;
    const r = await this.run(['-n', 'kube-system', 'patch', 'configmap', 'coredns-hosts', '--type=merge', '-p', JSON.stringify({ data: { hosts } })]);
    if (!r.code) this.dnsHosts = hosts;
  }

  /** Raw lists for recording fixtures (tests of real-facts.ts). */
  async dump(): Promise<{ list: Obj; audit: string }> {
    const list = await this.listAll();
    const audit = new TextDecoder().decode(this.k.memfs.readFile(AUDIT_LOG) ?? new Uint8Array());
    return { list, audit };
  }

  /**
   * Gives the cluster to the terminal `owner`: removes what earlier
   * exercises created (namespaces, objects in default, cluster-wide RBAC and
   * storage objects) and applies the exercise's manifests and commands.
   * Returns what of the setup the real cluster cannot do (add-ons…).
   */
  async acquire(owner: string, setup: K8sSetup = {}): Promise<string[]> {
    await this.start();
    this.emit({ owner });
    const skipped: string[] = [];
    if (!this.baseline) {
      // The cluster-wide objects of a fresh cluster (system roles, the node's
      // bootstrap bindings) stay; everything added later goes on reset.
      this.baseline = new Set((await this.items(CLUSTER_RESET, '')).map((o) => `${o.kind}/${o.metadata.name}`));
    }
    // Pods first and without a grace period: the emulated kubelet takes
    // minutes to confirm a graceful stop, and a namespace waits for them.
    const namespaces = (await this.items('namespaces', '')).map((o) => o.metadata.name as string).filter((n) => !SYSTEM_NAMESPACES.includes(n));
    const gone = (await this.items(NAMESPACED_RESET, '-A')).filter((o) => o.metadata.namespace === 'default' ? !DEFAULT_KEEP.has(`${o.kind}/${o.metadata.name}`) : namespaces.includes(o.metadata.namespace));
    const pods = gone.filter((o) => o.kind === 'Pod');
    for (const ns of new Set(pods.map((p) => p.metadata.namespace as string))) {
      await this.admin(`delete pods --all -n ${ns} --force --grace-period=0 --wait=false`);
    }
    const inDefault = gone.filter((o) => o.metadata.namespace === 'default' && o.kind !== 'Pod').map((o) => `${o.kind.toLowerCase()}/${o.metadata.name}`);
    if (inDefault.length) {
      await this.admin(`delete ${inDefault.join(' ')} -n default --wait=false --ignore-not-found`);
      // Their ReplicaSets go by garbage collection and meanwhile recreate the
      // pods just deleted: a Deployment of the exercise with the same name
      // and labels (the checkpoint's own web, for one) would then share its
      // selector with them. Wait until the old pods are gone.
      for (let i = 0; i < 120; i++) {
        const old = new Set(gone.map((g) => g.metadata.uid as string));
        const left = (await this.items('pods,replicasets.apps')).filter((o) => o.metadata.namespace === 'default' &&
          (old.has(o.metadata.uid) || (o.metadata.ownerReferences ?? []).some((r: { uid: string }) => old.has(r.uid))));
        if (!left.length) break;
        await this.admin('delete pods --all -n default --force --grace-period=0 --wait=false');
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    const clusterWide = (await this.items(CLUSTER_RESET, '')).filter((o) => !this.baseline!.has(`${o.kind}/${o.metadata.name}`)).map((o) => `${o.kind.toLowerCase()}/${o.metadata.name}`);
    if (clusterWide.length) await this.admin(`delete ${clusterWide.join(' ')} --wait=false --ignore-not-found`);
    if (namespaces.length) {
      await this.admin(`delete namespace ${namespaces.join(' ')} --wait=false`);
      for (let i = 0; i < 120; i++) {
        const left = (await this.items('namespaces', '')).filter((o) => namespaces.includes(o.metadata.name));
        if (!left.length) break;
        for (const ns of left) await this.admin(`delete pods --all -n ${ns.metadata.name} --force --grace-period=0 --wait=false`);
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    // Nodes an earlier exercise cordoned or drained take pods again.
    await this.admin('uncordon -l kubernetes.io/hostname');
    this.decisions = [];
    this.readAudit();
    this.decisions = [];
    this.timeline.reset();
    this.write(KUBECONFIG, kubeconfigFor(setup.namespace, setup.contexts));
    await this.applyDns();
    // Nodes first: the exercise's pods are then spread over all of them, as
    // on the simulator, instead of all landing on the first node while the
    // others are still joining.
    if ((setup.workers ?? 1) > 1) await this.ensureWorkers(setup.workers!);
    if (setup.manifests?.length) {
      const r = await this.admin('apply -f -', setup.manifests.map((m) => m.trim()).join('\n---\n') + '\n');
      if (r.code) throw new Error(`setup manifests: ${r.stderr}`);
    }
    for (const line of setup.kubectl ?? []) await this.admin(line.replace(/^kubectl\s+/, ''));
    for (const key of ['addons', 'nodes', 'components', 'after', 'bare', 'kubeadmVersion', 'proxyReplacement'] as const) {
      if (setup[key] !== undefined && !(Array.isArray(setup[key]) && !(setup[key] as unknown[]).length)) skipped.push(key);
    }
    return skipped;
  }

  readonly extra: ExtraNode[] = [];
  private adding?: Promise<void>;
  /**
   * Makes the cluster have `n` worker nodes (extra-node.ts): boots the
   * missing ones and resolves when they report Ready. Nodes are not removed.
   */
  ensureWorkers(n: number, onMark?: (node: string, mark: string, ms: number) => void): Promise<void> {
    const run = async () => {
      await this.start();
      // A node an earlier exercise powered off (cluster power off) comes back:
      // this exercise counts on it, and a node left off is never Ready.
      for (const x of this.extra) if (!x.on) await x.power(true);
      while (this.extra.length + 1 < n) {
        const n = this.extra.length + 2;
        const node = await startExtraNode(this.engine!, n, { onMark: (m, ms) => onMark?.(nodeIdentity(n).name, m, ms), onError: (t) => console.warn(`[tab cluster] ${t}`) });
        this.extra.push(node);
        this.emit({ workers: this.extra.length + 1 });
      }
      for (;;) {
        const r = await this.run(['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.metadata.name}={.status.conditions[?(@.type=="Ready")].status}{" "}{end}']);
        const ready = r.stdout.split(' ').filter((x) => x.endsWith('=True')).length;
        if (ready >= n) break;
        await new Promise((res) => setTimeout(res, 5000));
      }
    };
    this.adding = (this.adding ?? Promise.resolve()).then(run);
    return this.adding;
  }

  /**
   * Switches a node off or on (the trainer's `cluster power` on the real
   * cluster): its emulator holds or resumes all harts. Only nodes added
   * for an exercise can be switched off; the restored first node cannot.
   */
  async power(node: string, on: boolean): Promise<string> {
    const x = this.extra.find((n) => n.name === node);
    if (!x) throw new Error(node === NODE_NAME ? `${node} is the node restored from the snapshot; only nodes added for the exercise can be switched off` : `no such node: ${node}`);
    await x.power(on);
    return x.name;
  }

  /** Node name, for a status line. */
  readonly nodeName = NODE_NAME;
}

let instance: TabCluster | undefined;
/** The page's real cluster (created on first use; started by start()). */
export function tabCluster(): TabCluster {
  return (instance ??= new TabCluster());
}
export type { TabCluster };
