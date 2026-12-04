// The real cluster of a lesson terminal on the company's server
// (design/12-server-lab.md): a kuberoot node in a server-lab space, reached
// through the space's `learner` machine, where kubectl and helm run as root
// against it. To the lesson page it is the same as the real cluster in the
// tab (kube-wasm/tab-cluster.ts): one cluster shared by every terminal,
// taken over by one terminal at a time and reset to that terminal's start,
// kubectl calls that carry the files they name, and facts.k8s read with the
// same bridge (kube-lite/real-facts.ts), so one Check judges all three
// engines.
//
// Authorization decisions, which the tab reads from its API server's audit
// log, are read here from the requests the learner's own kubectl makes:
// every call runs with -v=6, whose "Response" lines name the verb, the URL
// and the status; the identity is the call's --as or its context's `as:`.
// `kubectl auth can-i` counts as the decision it asked about, and a kubectl
// run inside a pod through `kubectl exec` as that pod's service account.

import type { K8sFacts } from '../kube-lite/facts';
import { realK8sFacts, RealTimeline, REAL_RESOURCES, type Decision } from '../kube-lite/real-facts';
import { applySetup, clearExercises, clusterBaseline, listItems, type KubectlResult } from '../kube-lite/real-reset';
import type { K8sSetup } from '../kube-lite/state';
import type { Obj } from '../kube-lite/util';
import { splitArgs } from '../kube-wasm/loader';
import type { ServerLab, Space } from './client';
import { parseAllDocuments, stringify as stringifyYaml } from 'yaml';
import { BASE_ADDONS, BUILT_IN, CSI_CLASS, GATEWAY_API, TRAEFIK } from './addons';
import type { SimMachineApi, TerminalSetup } from '../../core/types';
import { ForgeProject, forgeRemote } from '../../blocks/git-cicd/git/forge';
import { jobExecutor } from '../../blocks/git-cicd/ci/run';
import { ServerForge } from './forge';
import { ServerRunner } from './ci';
import { ServerGitops } from './gitops';

export type ClusterPhase = 'idle' | 'starting' | 'ready' | 'failed';
export interface ServerClusterStatus {
  phase: ClusterPhase;
  marks: Record<string, number>;
  nodeUp: boolean;
  error?: string;
  owner?: string;
  workers?: number;
  /** The space's machines while it is being prepared: "kr-1 …, learner ✓". */
  progress?: string;
}

/**
 * The space the Kubernetes terminals of a learner share: one per number of
 * nodes, so an exercise that needs two worker nodes gets a cluster of two
 * (kr-1 and kr-2, the simulator's worker-1 and worker-2) and the others
 * keep the one-node cluster.
 */
export const spaceKey = (nodes: number) => (nodes > 1 ? `k8s/kuberoot-${nodes}` : 'k8s/kuberoot');
/** The machine kubectl runs on, and the node. */
export const CLIENT = 'learner';
/** The admin's kubeconfig the lab writes on the client; the trainer's own calls use it. */
const ADMIN = '/root/.kube/config';
/** The learner's kubeconfig: the same cluster, contexts and impersonated users as in the tab (kubeconfigFor). */
export const LEARNER = '/root/.kube/dt-learner';
/** Where the files a kubectl line names are put, relative paths below it. */
export const WORK = '/var/lib/dt-k8s/work';

const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const b64 = (data: string | Uint8Array) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

/** A kubeconfig in JSON from the admin's: user default is the admin; developer and deployer impersonate those users. */
export function learnerKubeconfig(admin: Obj, namespace = 'default', contexts: Record<string, string> = {}): Obj {
  const cluster = admin.clusters?.[0]?.cluster ?? {};
  const user = admin.users?.[0]?.user ?? {};
  const ctx = (name: string, u: string, ns: string) => ({ name, context: { cluster: 'default', user: u, namespace: ns } });
  return {
    apiVersion: 'v1',
    kind: 'Config',
    clusters: [{ name: 'default', cluster }],
    users: [{ name: 'default', user }, { name: 'developer', user: { ...user, as: 'developer' } }, { name: 'deployer', user: { ...user, as: 'deployer' } }],
    contexts: [ctx('default', 'default', namespace), ...Object.entries(contexts).map(([n, ns]) => ctx(n, 'default', ns)), ...['developer', 'deployer'].filter((n) => !(n in contexts)).map((n) => ctx(n, n, namespace))],
    'current-context': 'default',
  };
}

const KLOG = /^[IWEF]\d{4} \d\d:\d\d:\d\d\.\d+\s+\d+ [\w.-]+:\d+\] /;
const RESPONSE = /"Response" verb="(\w+)" url="([^"]+)" status="(\d+)/;

/** Splits kubectl's -v=6 stderr into what the learner sees and the requests it made. */
export function splitVerbose(stderr: string): { stderr: string; requests: { method: string; url: string; status: number }[] } {
  const keep: string[] = [];
  const requests: { method: string; url: string; status: number }[] = [];
  let inObject = false;
  for (const line of stderr.split('\n')) {
    if (inObject) {
      if (line === '}') inObject = false;
      continue;
    }
    if (KLOG.test(line) && line[0] === 'I') {
      const m = RESPONSE.exec(line);
      if (m) requests.push({ method: m[1], url: m[2], status: Number(m[3]) });
      if (/server response object: \{$/.test(line)) inObject = true;
      continue;
    }
    keep.push(line);
  }
  return { stderr: keep.join('\n'), requests };
}

/** The authorization attributes of a request URL, as the API server derives them. */
export function requestAttributes(method: string, url: string): { verb: string; resource: string; group: string; namespace?: string; name?: string } | undefined {
  let u: URL;
  try { u = new URL(url); } catch { return undefined; }
  const parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  let rest: string[];
  let group = '';
  if (parts[0] === 'api' && parts.length >= 2) rest = parts.slice(2);
  else if (parts[0] === 'apis' && parts.length >= 3) { group = parts[1]; rest = parts.slice(3); }
  else return undefined;
  let namespace: string | undefined;
  if (rest[0] === 'namespaces' && rest.length >= 3) { namespace = rest[1]; rest = rest.slice(2); }
  if (!rest.length) return undefined;
  const [resource, name, sub] = rest;
  const watch = u.searchParams.get('watch') === 'true' || u.searchParams.get('watch') === '1';
  const verb = method === 'GET' ? (watch ? 'watch' : name ? 'get' : 'list') : method === 'POST' ? 'create' : method === 'PUT' ? 'update' : method === 'PATCH' ? 'patch' : method === 'DELETE' ? (name ? 'delete' : 'deletecollection') : method.toLowerCase();
  // GET namespaces/NAME is itself a get of a namespace.
  if (resource === undefined) return undefined;
  return { verb, resource: sub ? `${resource}/${sub}` : resource, group, namespace: resource === 'namespaces' ? undefined : namespace, name };
}

/** Flags of a kubectl line that pick the identity and the kubeconfig. */
function identityFlags(args: string[]): { as?: string; flags: string[] } {
  const flags: string[] = [];
  let as: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    const eq = a.indexOf('=');
    const [flag, inline] = a.startsWith('--') && eq > 0 ? [a.slice(0, eq), a.slice(eq + 1)] : [a, undefined];
    if (!['--as', '--context', '--kubeconfig', '--user'].includes(flag)) continue;
    const value = inline ?? args[++i] ?? '';
    if (flag === '--as') as = value;
    else flags.push(`${flag}=${value}`);
  }
  return { as, flags };
}

const PSA = 'pod-security.kubernetes.io';
const PSA_MODES = ['enforce', 'warn', 'audit'] as const;
/** The annotation that lists the Pod Security labels the trainer set to privileged on a namespace. */
export const RELAXED_PSA = 'trainer.damn.academy/relaxed-pod-security';
const relaxedOf = (ns: Obj): string[] => String(ns.metadata?.annotations?.[RELAXED_PSA] ?? '').split(',').filter(Boolean);
/** A namespace's labels without the ones the trainer relaxed. */
export function withoutRelaxed(ns: Obj): Record<string, string> {
  const relaxed = new Set(relaxedOf(ns).map((m) => `${PSA}/${m}`));
  return Object.fromEntries(Object.entries((ns.metadata?.labels ?? {}) as Record<string, string>).filter(([k]) => !relaxed.has(k)));
}

export class ServerCluster {
  status: ServerClusterStatus = { phase: 'idle', marks: {}, nodeUp: false };
  readonly kind = 'server' as const;
  private listeners = new Set<(s: ServerClusterStatus) => void>();
  private started?: Promise<void>;
  private space?: Space;
  private decisions: Decision[] = [];
  private timeline = new RealTimeline();
  private baseline?: Set<string>;
  private pending = new Map<string, string | Uint8Array | null>();
  private adminConfig?: Obj;
  /** The kuberoot node's name, for diagnostics. */
  nodeName = '';
  /** The space's training forge, its pipeline runner and Argo CD (forge.ts, ci.ts, gitops.ts). */
  private forge = new ServerForge((cmd, stdin, timeout) => this.exec(cmd, stdin, timeout));
  private runner = new ServerRunner((cmd, stdin, timeout) => this.exec(cmd, stdin, timeout), this.forge);
  private gitops = new ServerGitops((line, stdin) => this.admin(line, stdin), (cmd, stdin, timeout) => this.exec(cmd, stdin, timeout), ADMIN);
  /** The real kubeconfig of the training deployer's key of the current exercise (K8sSetup.deployerKey). */
  private deployerKey?: string;

  constructor(private connect: () => Promise<ServerLab>, readonly nodes = 1) {}

  subscribe(fn: (s: ServerClusterStatus) => void): () => void {
    this.listeners.add(fn);
    fn(this.status);
    return () => this.listeners.delete(fn);
  }
  private emit(patch: Partial<ServerClusterStatus>) {
    this.status = { ...this.status, ...patch };
    for (const fn of this.listeners) fn(this.status);
  }

  private lab?: ServerLab;
  /** Signs in, creates or finds the learner's space with a kuberoot node, and waits until kubectl works. */
  start(): Promise<void> {
    this.started ??= (async () => {
      this.emit({ phase: 'starting' });
      const t0 = Date.now();
      try {
        this.lab = await this.connect();
        // A space the lab is still removing (it was idle) is asked for again until it is gone and a new one starts.
        let sp: Space | undefined;
        for (let i = 0; !sp; i++) {
          try {
            sp = await this.lab.space(spaceKey(this.nodes), { id: 'k8s.server', machines: [], cluster: { flavour: 'kuberoot', nodes: this.nodes, client: CLIENT } }, 'kubernetes');
          } catch (e) {
            if (!/being removed/.test(String((e as Error).message)) || i > 60) throw e;
            this.emit({ progress: String((e as Error).message) });
            await new Promise((res) => setTimeout(res, 5000));
          }
        }
        // A node an exercise switched off before the page was reloaded keeps the space from being ready.
        for (let n = 2; n <= this.nodes; n++) await this.lab.power(sp.id, `kr-${n}`, true).catch(() => undefined);
        this.space = await this.lab.ready(sp.id, (s) => {
          const marks = { ...this.status.marks };
          for (const m of s.machines) if (m.ready && !(`${m.name} ready` in marks)) marks[`${m.name} ready`] = Date.now() - t0;
          this.emit({ marks, progress: s.machines.map((m) => `${m.name} ${m.ready ? '✓' : '…'}`).join(', ') });
        }, 15 * 60_000);
        // The node is Ready and kubectl reaches it before an exercise takes the cluster.
        for (let i = 0; ; i++) {
          const r = await this.exec(`KUBECONFIG=${ADMIN} kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}={.status.conditions[?(@.type=="Ready")].status} {end}'`);
          const ready = r.out.trim().split(/\s+/).filter((x) => x.endsWith('=True'));
          if (ready.length >= this.nodes) { this.nodeName = ready[0].split('=')[0]; break; }
          if (i > 150) throw new Error(`the node did not become Ready: ${r.out}${r.err}`);
          await new Promise((res) => setTimeout(res, 2000));
        }
        const cfg = await this.exec(`kubectl --kubeconfig=${ADMIN} config view --raw -o json`);
        if (cfg.exit) throw new Error(cfg.err || 'no kubeconfig on the client');
        this.adminConfig = JSON.parse(cfg.out);
        await this.base();
        this.emit({ phase: 'ready', nodeUp: true, marks: { ...this.status.marks, 'node Ready': Date.now() - t0 } });
      } catch (e) {
        this.started = undefined;
        this.emit({ phase: 'failed', error: String((e as Error).message ?? e) });
        throw e;
      }
    })();
    return this.started;
  }

  /**
   * The add-ons every exercise may count on (addons.ts), applied before the
   * baseline is taken (local-path stops being the default class on every reset).
   */
  private async base() {
    const r = await this.admin('apply --server-side --force-conflicts -f -', BASE_ADDONS);
    if (r.code) throw new Error(`add-ons: ${r.stderr}`);
    // The CSI driver labels the node it registers on (topology.hostpath.csi/node): a check that the
    // learner left the node labels alone compares them with the exercise's start, so they settle first.
    // Clusters set up before the driver moved to its upstream place keep the old Deployment: remove it.
    await this.admin('delete deployment/csi-hostpathplugin serviceaccount/csi-hostpathplugin -n kube-system --ignore-not-found --wait=false');
    await this.exec(`export KUBECONFIG=${ADMIN}
kubectl -n default rollout status statefulset/csi-hostpathplugin --timeout=3m >/dev/null 2>&1
for i in $(seq 1 60); do kubectl get nodes -o jsonpath='{.items[*].metadata.labels.topology\\.hostpath\\.csi/node}' | grep -q . && break; sleep 2; done`, '', 300);
  }

  private get spaceId(): string {
    if (!this.space || !this.lab) throw new Error('the cluster is not started');
    return this.space.id;
  }

  /** A root shell command on the client machine. */
  private async exec(cmd: string, stdin = '', timeout = 120): Promise<{ out: string; err: string; exit: number }> {
    if (!this.lab || !this.space) throw new Error('the cluster is not started');
    return this.lab.exec(this.space.id, CLIENT, cmd, stdin || undefined, timeout);
  }

  /** Puts a file the next kubectl call names on the client (kept until that call). */
  write(path: string, data: string | Uint8Array) {
    this.pending.set(path, data);
  }
  remove(path: string) {
    this.pending.set(path, null);
  }
  /** Shell lines that write or remove the pending files; relative paths land under WORK. */
  private flush(): string {
    const lines: string[] = [];
    for (const [path, data] of this.pending) {
      const p = q(path);
      if (data === null) lines.push(`rm -rf ${p}`);
      else lines.push(`mkdir -p "$(dirname ${p})" && printf %s ${q(b64(data))} | base64 -d > ${p}`);
    }
    this.pending.clear();
    return lines.join('\n');
  }

  /**
   * One kubectl call as the learner (their kubeconfig), with the files it
   * names. The requests it made become authorization decisions.
   */
  async kubectl(args: string[], stdin = ''): Promise<KubectlResult> {
    await this.learnerLabelsPsa(args);
    return this.run('kubectl', args, stdin);
  }

  /** helm as the learner, against the same cluster and kubeconfig. */
  async helm(args: string[], stdin = ''): Promise<KubectlResult> {
    return this.run('helm', args, stdin);
  }

  private async run(tool: 'kubectl' | 'helm', args: string[], stdin: string): Promise<KubectlResult> {
    const own = args.some((a) => a === '--kubeconfig' || a.startsWith('--kubeconfig=')) ? '' : `KUBECONFIG=${LEARNER} `;
    if (tool === 'kubectl' && args.find((a) => !a.startsWith('-')) === 'port-forward') return this.portForward(own, args);
    const verbose = tool === 'kubectl' ? ['-v=6'] : [];
    const ident = identityFlags(args);
    const err = `/tmp/dt-k8s-err.$$`;
    const sub = args.find((a) => !a.startsWith('-'));
    const write = tool === 'kubectl' && ['scale', 'patch', 'apply', 'set', 'annotate', 'label', 'edit', 'rollout', 'replace', 'autoscale', 'create'].includes(sub ?? '');
    const script = [
      `mkdir -p ${WORK} && cd ${WORK}`,
      this.flush(),
      `${own}${tool} ${[...verbose, ...args].map(q).join(' ')} 2>${err}`,
      'rc=$?',
      // Which user the call acted as when it named none: the context's impersonated one.
      tool === 'kubectl' && !ident.as ? `printf '\\036dt-as:%s\\n' "$(${own}kubectl config view --minify ${ident.flags.map(q).join(' ')} -o jsonpath='{.users[0].user.as}' 2>/dev/null)" >&2` : ':',
      // Workloads as the write left them, before a controller may undo it (RealTimeline.observePart).
      write ? `printf '\\036dt-objs:%s\\n' "$(KUBECONFIG=${ADMIN} kubectl get deployments.apps,statefulsets.apps -A -o json 2>/dev/null | jq -c .items)" >&2` : ':',
      `cat ${err} >&2; rm -f ${err}`,
      'exit $rc',
    ].filter(Boolean).join('\n');
    const timeout = args.includes('rollout') || args.includes('wait') || args.includes('drain') || args.includes('delete') ? 300 : 120;
    const r = await this.exec(script, stdin, timeout);
    let stderr = r.err;
    let as = ident.as;
    const marker = /^\x1edt-as:([^\n]*)\n/.exec(stderr);
    if (marker) {
      as ??= marker[1].trim() || undefined;
      stderr = stderr.slice(marker[0].length);
    }
    const objs = /^\x1edt-objs:([^\n]*)\n/.exec(stderr);
    if (objs) {
      stderr = stderr.slice(objs[0].length);
      try { this.timeline.observePart(JSON.parse(objs[1] || '[]') as Obj[]); } catch { /* no list */ }
    }
    if (tool === 'kubectl') {
      const v = splitVerbose(stderr);
      stderr = v.stderr;
      this.record(as, v.requests, args, stdin, r.out, r.exit);
    }
    // Revisions of the space's forge in the names the learner's Git gives them (forge.ts).
    return { stdout: this.forge.mapText(r.out), stderr: stderr.replace(/^\n+/, ''), code: r.exit };
  }

  /**
   * kubectl port-forward keeps running on the client, as it does on a
   * learner's laptop, while the terminal goes on (in the simulator the
   * forward is kept by the cluster). A forward of the same local port
   * replaces the earlier one.
   */
  private async portForward(own: string, args: string[]): Promise<KubectlResult> {
    const ports = args.filter((a) => /^\d+(:\d+)?$/.test(a)).map((a) => a.split(':')[0]);
    const log = `/tmp/dt-k8s-pf.${ports.join('-') || 'x'}.log`;
    const script = [
      `mkdir -p ${WORK} && cd ${WORK}`,
      this.flush(),
      // [k]: the pattern must not match this script's own command line.
      ...ports.map((p) => `pkill -f '[k]ubectl port-forward.* ${p}(:| |$)' 2>/dev/null`),
      `${own}setsid nohup kubectl ${args.map(q).join(' ')} > ${log} 2>&1 < /dev/null &`,
      'for i in 1 2 3 4 5 6 7 8 9 10; do grep -q "Forwarding from" ' + log + ' 2>/dev/null && break; sleep 0.5; done',
      `cat ${log}; grep -q "Forwarding from" ${log}`,
    ].filter(Boolean).join('\n');
    const r = await this.exec(script);
    return { stdout: r.out, stderr: r.err, code: r.exit };
  }

  /**
   * The trainer's `cluster` subcommands that have a real counterpart here:
   * `open URL` loads a page through a port-forward on the client, `curl
   * ARGS URL` asks a site under .example from outside the cluster (the
   * office), through the node's port of the Service that serves it, and
   * `load DEPLOYMENT CPU` makes the Deployment's pods busy, as users'
   * requests would.
   */
  async trainer(sub: 'open' | 'curl' | 'load', args: string[]): Promise<KubectlResult> {
    const done = (r: { out: string; err: string; exit: number }) => ({ stdout: r.out, stderr: r.err, code: r.exit });
    if (sub === 'open') {
      const m = /^(?:https?:\/\/)?(?:localhost|127\.0\.0\.1):(\d+)(\/.*)?$/.exec(args[0] ?? '');
      if (!m) return { stdout: '', stderr: 'cluster: usage: cluster open http://localhost:PORT/PATH (start kubectl port-forward first)\n', code: 2 };
      const r = await this.exec(`b=/tmp/dt-k8s-open.$$; c=$(curl -s -m 10 -o $b -w '%{http_code}' ${q(`http://127.0.0.1:${m[1]}${m[2] ?? '/'}`)}); e=$?
[ $e -eq 0 ] || { echo "curl: (7) Failed to connect to localhost port ${m[1]}: Couldn't connect to server"; rm -f $b; exit 7; }
echo "Handling connection for ${m[1]}"; printf 'HTTP %s\n\n' "$c"; cat $b; echo; rm -f $b`);
      return done(r);
    }
    if (sub === 'curl') {
      const url = args.filter((x) => !x.startsWith('-')).pop() ?? '';
      let u: URL | undefined;
      try { u = new URL(/^\w+:\/\//.test(url) ? url : `http://${url}`); } catch { /* not a URL */ }
      if (!u) return { stdout: '', stderr: "curl: try 'curl --help' or 'curl --manual' for more information\n", code: 2 };
      // The office reaches the cluster's sites through the LoadBalancer Service whose port serves the URL's scheme.
      const port = Number(u.port || (u.protocol === 'https:' ? 443 : 80));
      const svcs = (await listItems(this.adminLine, 'services')).filter((s) => s.spec?.type === 'LoadBalancer');
      const svc = svcs.find((s) => (s.spec?.ports ?? []).some((p: Obj) => p.port === port && p.nodePort));
      const nodePort = svc?.spec.ports.find((p: Obj) => p.port === port)?.nodePort;
      const connect = nodePort ? ['--connect-to', `${u.hostname}:${port}:kr-1:${nodePort}`] : ['--connect-to', `${u.hostname}:${port}:192.0.2.1:${port}`, '--connect-timeout', '3'];
      return done(await this.exec(`curl ${[...connect, ...args].map(q).join(' ')}`));
    }
    const [deploy, cpu] = args;
    const ms = /^(\d+)m?$/.exec(cpu ?? '');
    if (!deploy || !ms) return { stdout: '', stderr: 'cluster: usage: cluster load DEPLOYMENT CPU (for example 900m; 0 stops the load)\n', code: 2 };
    const milli = cpu.endsWith('m') ? Number(ms[1]) : Number(ms[1]) * 1000;
    const d = await this.admin(`get deployment ${deploy} -n default -o jsonpath={.spec.selector.matchLabels}`);
    if (d.code) return { stdout: '', stderr: `cluster: no Deployment "${deploy}" in default\n`, code: 1 };
    const labels = Object.entries(JSON.parse(d.stdout || '{}') as Record<string, string>).map(([k, v]) => `${k}=${v}`).join(',');
    const pods = (await listItems(this.adminLine, 'pods')).filter((p) => p.metadata.namespace === 'default' && p.status?.phase === 'Running' && labels.split(',').every((l) => p.metadata.labels?.[l.split('=')[0]] === l.split('=')[1]));
    // Each pod gets one busy loop while there is load: as much CPU as its limit lets it take.
    const start = `kill $(cat /tmp/dt-load 2>/dev/null) 2>/dev/null; rm -f /tmp/dt-load; ${milli ? "nohup sh -c 'while :; do :; done' >/dev/null 2>&1 & echo $! > /tmp/dt-load" : ':'}`;
    for (const p of pods) await this.admin(`exec -n default ${p.metadata.name} -- sh -c ${JSON.stringify(start)}`);
    return { stdout: milli ? `${deploy}: the users' requests now cost its pods ${milli}m of CPU together\n` : `${deploy}: no load from users\n`, stderr: '', code: 0 };
  }

  private push(d: Decision) {
    this.decisions.push(d);
    if (this.decisions.length > 500) this.decisions.splice(0, this.decisions.length - 500);
  }

  /** Decisions from one call: its requests, an access review it asked, or a kubectl run inside a pod. */
  private record(as: string | undefined, requests: { method: string; url: string; status: number }[], args: string[], stdin: string, stdout: string, exit: number) {
    if (as) {
      for (const r of requests) {
        if (r.status === 401) continue;
        const a = requestAttributes(r.method, r.url);
        if (!a || (a.resource === 'selfsubjectaccessreviews' && a.group === 'authorization.k8s.io')) continue;
        this.push({ user: as, groups: [], ...a, allowed: r.status !== 403 });
      }
    }
    // An access review the trainer's `auth can-i` sent (real-engine.ts canI): the decision it asked about.
    if (args.includes('create') && /"kind":\s*"SelfSubjectAccessReview"/.test(stdin) && as) {
      try {
        const spec = JSON.parse(stdin).spec ?? {};
        const ra = spec.resourceAttributes;
        const allowed = stdout.trim();
        if (ra && (allowed === 'true' || allowed === 'false')) {
          this.push({ user: as, groups: [], verb: ra.verb, resource: ra.resource + (ra.subresource ? `/${ra.subresource}` : ''), group: ra.group ?? '', namespace: ra.namespace || undefined, name: ra.name || undefined, allowed: allowed === 'true' });
        }
      } catch { /* not a review */ }
    }
    void this.inPod(args, stdout, exit);
  }

  /**
   * `kubectl exec POD -- kubectl get …` (trainer/client's in-pod kubectl):
   * the API server's answer to the pod's service account, read from what
   * the in-pod kubectl printed.
   */
  private async inPod(args: string[], stdout: string, exit: number) {
    const dash = args.indexOf('--');
    if (dash < 0 || args[dash + 1] !== 'kubectl' || !args.slice(0, dash).includes('exec')) return;
    const own = args.slice(0, dash);
    const inner = args.slice(dash + 2);
    const ns = (() => { for (let i = 0; i < own.length; i++) { const a = own[i]; if (a === '-n' || a === '--namespace') return own[i + 1]; if (a.startsWith('--namespace=')) return a.slice(12); if (a.startsWith('-n') && a.length > 2) return a.slice(2); } return undefined; })();
    const pod = own.filter((a, i) => !a.startsWith('-') && !['-n', '--namespace', '-c', '--container'].includes(own[i - 1] ?? '') && a !== 'exec').find((a) => a !== 'kubectl');
    if (!pod) return;
    const r = await this.admin(`get pod ${pod.replace(/^pods?\//, '')} -n ${ns ?? (await this.currentNamespace())} -o json`).catch(() => undefined);
    if (!r || r.code) return;
    const p = JSON.parse(r.stdout) as Obj;
    const user = `system:serviceaccount:${p.metadata.namespace}:${p.spec?.serviceAccountName ?? 'default'}`;
    const words = inner.filter((a) => !a.startsWith('-'));
    if (words[0] !== 'get' || !words[1]) return;
    const nsIn = (() => { for (let i = 0; i < inner.length; i++) { if (inner[i] === '-n' || inner[i] === '--namespace') return inner[i + 1]; if (inner[i].startsWith('--namespace=')) return inner[i].slice(12); } return p.metadata.namespace as string; })();
    const [type, name] = words[1].split('/');
    const resource = ({ po: 'pods', pod: 'pods', svc: 'services', service: 'services', deploy: 'deployments', deployment: 'deployments', secret: 'secrets', cm: 'configmaps', configmap: 'configmaps' } as Record<string, string>)[type] ?? type;
    const allowed = exit === 0 && !/forbidden/i.test(stdout);
    this.push({ user, groups: [], verb: name || words[2] ? 'get' : 'list', resource, group: ['deployments', 'replicasets', 'statefulsets', 'daemonsets'].includes(resource) ? 'apps' : '', namespace: nsIn, name: name ?? words[2], allowed });
  }

  private async currentNamespace(): Promise<string> {
    const r = await this.exec(`KUBECONFIG=${LEARNER} kubectl config view --minify -o jsonpath='{..namespace}'`);
    return r.out.trim() || 'default';
  }

  /** kubectl as the cluster admin (the trainer's own calls, never decisions). */
  private async admin(line: string, stdin = ''): Promise<KubectlResult> {
    const r = await this.exec(`cd / && KUBECONFIG=${ADMIN} kubectl ${splitArgs(line).map(q).join(' ')}`, stdin, 300);
    return { stdout: r.out, stderr: r.err, code: r.exit };
  }
  private adminLine = (line: string, stdin = '') => this.admin(line, stdin);

  /**
   * Every object the checks may look at, the custom resources of every CRD
   * included, and the learner's current context, in one call.
   */
  private async listAll(): Promise<{ list: { items?: Obj[] } & Obj; context: string; helm: NonNullable<K8sFacts['helm']> }> {
    const script = `cd / && export KUBECONFIG=${ADMIN}
t=/tmp/dt-k8s-facts.$$
kubectl get ${REAL_RESOURCES},customresourcedefinitions.apiextensions.k8s.io -A -o json > $t.l || { rm -f $t.*; exit 1; }
p=$(jq -r '[.items[] | select(.kind == "CustomResourceDefinition" and .status.acceptedNames.plural) | "\\(.status.acceptedNames.plural).\\(.spec.group)"] | join(",")' $t.l)
if [ -n "$p" ] && kubectl get "$p" -A -o json > $t.c 2>/dev/null; then jq -c -s '.[0].items += (.[1].items // []) | .[0]' $t.l $t.c; else jq -c . $t.l; fi
printf '\\036'
KUBECONFIG=${LEARNER} kubectl config current-context 2>/dev/null
printf '\\036'
# Helm's releases: each revision's Secret holds the release gzipped and base64-encoded once more.
kubectl get secrets -A -l owner=helm -o json | jq -r '.items[] | select(.type == "helm.sh/release.v1") | .data.release' | while read -r r; do
  printf %s "$r" | base64 -d | base64 -d | gunzip 2>/dev/null | jq -c '{name, namespace, revision: .version, chart: .chart.metadata.name, status: .info.status, description: .info.description, values: (.config // {}), manifest}'
done
rm -f $t.*`;
    const r = await this.exec(script, '', 120);
    if (r.exit) throw new Error(r.err || `facts: exit ${r.exit}`);
    const [json, ctx, helm] = r.out.split('\x1e');
    const revisions: Obj[] = (helm ?? '').split('\n').filter((l) => l.trim()).flatMap((l): Obj[] => {
      try {
        const x = JSON.parse(l) as Obj;
        return [{ ...x, manifest: parseAllDocuments(String(x.manifest ?? '')).map((d) => d.toJSON()).filter((o) => o && typeof o === 'object') }];
      } catch { return []; }
    }).sort((a, b) => String(a.name).localeCompare(String(b.name)) || a.revision - b.revision);
    return { list: JSON.parse(json), context: (ctx ?? '').trim() || 'default', helm: { releases: [...new Map(revisions.map((x) => [`${x.namespace}/${x.name}`, x])).values()], revisions } };
  }

  /**
   * kuberoot enforces the baseline Pod Security level and warns at the
   * restricted one in every namespace but kube-system; the simulator and
   * the tab's cluster check neither, so a lesson's pod would be refused or
   * answered with warnings there only. Each Pod Security label a namespace
   * lacks is set to privileged, as on a cluster without Pod Security
   * admission, and the annotation RELAXED_PSA lists the labels set so. A
   * label the setup or the learner set is never touched; when the learner
   * sets one of the relaxed labels, the trainer's value goes first
   * (learnerLabelsPsa), so `kubectl label` works without --overwrite as on
   * a clean cluster, and the facts leave the trainer's labels out.
   */
  private async relaxPodSecurity(names?: string[]) {
    const all = (await listItems(this.adminLine, 'namespaces', '')).filter((o) => !names?.length || names.includes(o.metadata.name as string));
    for (const ns of all) {
      const labels = (ns.metadata?.labels ?? {}) as Record<string, string>;
      const missing = PSA_MODES.filter((m) => labels[`${PSA}/${m}`] === undefined);
      if (!missing.length) continue;
      const had = relaxedOf(ns);
      // A label the learner set in the meantime makes kubectl refuse the whole line, and the namespace waits for the next poll.
      if ((await this.admin(`label namespace ${ns.metadata.name} ${missing.map((m) => `${PSA}/${m}=privileged`).join(' ')}`)).code) continue;
      await this.admin(`annotate namespace ${ns.metadata.name} ${RELAXED_PSA}=${[...new Set([...had, ...missing])].join(',')} --overwrite`);
    }
  }

  /** Takes the trainer's privileged labels and their annotation off every namespace. */
  private async unrelaxPodSecurity() {
    for (const ns of await listItems(this.adminLine, 'namespaces', '')) {
      const had = relaxedOf(ns);
      if (!had.length) continue;
      await this.admin(`label namespace ${ns.metadata.name} ${had.map((m) => `${PSA}/${m}-`).join(' ')}`);
      await this.admin(`annotate namespace ${ns.metadata.name} ${RELAXED_PSA}-`);
    }
  }

  /**
   * Before the learner's `kubectl label namespace … pod-security.kubernetes.io/MODE=…`:
   * the relaxed labels it names leave the namespaces it names, so the
   * learner's label lands as on a namespace without Pod Security labels.
   */
  private async learnerLabelsPsa(args: string[]): Promise<void> {
    const i = args.indexOf('label');
    if (i < 0 || !['namespace', 'namespaces', 'ns'].includes(args[i + 1] ?? '')) return;
    const modes = PSA_MODES.filter((m) => args.some((a) => a.startsWith(`${PSA}/${m}=`) || a === `${PSA}/${m}-`));
    if (!modes.length || args.some((a) => a.startsWith('--dry-run'))) return;
    const named = args.slice(i + 2).filter((a) => !a.startsWith('-') && !a.includes('='));
    const every = args.includes('--all');
    for (const ns of await listItems(this.adminLine, 'namespaces', '')) {
      const name = ns.metadata.name as string;
      if (!every && !named.includes(name)) continue;
      const had = relaxedOf(ns);
      const drop = modes.filter((m) => had.includes(m));
      if (!drop.length) continue;
      await this.admin(`label namespace ${name} ${drop.map((m) => `${PSA}/${m}-`).join(' ')}`);
      const left = had.filter((m) => !(drop as string[]).includes(m));
      await this.admin(left.length ? `annotate namespace ${name} ${RELAXED_PSA}=${left.join(',')} --overwrite` : `annotate namespace ${name} ${RELAXED_PSA}-`);
    }
  }

  /** facts.k8s of the cluster now. */
  async facts(): Promise<K8sFacts> {
    const { list, context, helm } = await this.listAll();
    // A namespace the learner created since gets the same level as the others.
    const plain = (list.items ?? []).filter((o) => o.kind === 'Namespace' && PSA_MODES.some((m) => o.metadata?.labels?.[`${PSA}/${m}`] === undefined)).map((o) => o.metadata.name as string);
    if (plain.length) void this.relaxPodSecurity(plain);
    // The checks see the learner's and the setup's Pod Security labels only, as on the other engines.
    for (const o of list.items ?? []) if (o.kind === 'Namespace' && o.metadata) o.metadata.labels = withoutRelaxed(o);
    // Argo CD reports the forge's revisions: in the simulator's names, as the forge facts have them.
    for (const [i, o] of (list.items ?? []).entries()) if (o.kind === 'Application' && o.status) list.items![i] = { ...o, status: JSON.parse(this.forge.mapText(JSON.stringify(o.status))) };
    this.timeline.observe(list);
    return { ...realK8sFacts(list, this.decisions, context, this.timeline.events), helm };
  }

  /** k8s.reach, as in the tab: curl from every running pod named client to every Service by its full DNS name. */
  async reach(): Promise<NonNullable<K8sFacts['reach']>> {
    const objs = await listItems(this.adminLine, 'pods,services');
    const clients = objs.filter((o) => o.kind === 'Pod' && o.metadata.name === 'client' && !o.metadata.deletionTimestamp && o.status?.phase === 'Running');
    const services = objs.filter((o) => o.kind === 'Service' && o.metadata.namespace !== 'kube-system' && o.metadata.name !== 'kubernetes');
    const out: NonNullable<K8sFacts['reach']> = [];
    for (const cl of clients) {
      if (!services.length) break;
      const urls = services.map((s) => `http://${s.metadata.name}.${s.metadata.namespace}.svc.cluster.local:${s.spec?.ports?.[0]?.port ?? 80}/`);
      const script = `for u in ${urls.join(' ')}; do c=$(curl -s -o /dev/null -m 4 -w %{http_code} $u); echo "$c $?"; done`;
      const r = await this.admin(`exec -n ${cl.metadata.namespace} client --request-timeout=90s -- sh -c ${JSON.stringify(script)}`);
      const rows = r.stdout.trim().split('\n');
      services.forEach((s, i) => {
        const [code, exit] = (rows[i] ?? '').trim().split(/\s+/);
        out.push({ from: `${cl.metadata.namespace}/client`, to: `${s.metadata.name}.${s.metadata.namespace}`, status: Number(code) || 0, exit: rows[i] ? Number(exit) : 7 });
      });
    }
    return out;
  }

  /**
   * Gives the cluster to the terminal `owner`, as the tab's cluster does:
   * removes what earlier exercises created, writes the learner's kubeconfig
   * and the terminal's files, and applies the exercise's manifests and
   * commands. Returns what of the setup this cluster does not do.
   */
  async acquire(owner: string, setup: K8sSetup = {}, files: { path: string; content?: string }[] = [], user = 'learner'): Promise<string[]> {
    // The lab removes a space nobody used for its idle time: then this cluster starts a new one.
    if (this.space && this.lab && !(await this.lab.get(this.space.id).then(() => true, (e: { status?: number }) => e?.status !== 404))) {
      this.space = undefined;
      this.started = undefined;
      this.baseline = undefined;
      this.forge.reset();
    }
    await this.start();
    this.emit({ owner });
    const t0 = performance.now();
    const took: string[] = [];
    const mark = (what: string) => took.push(`${what} ${((performance.now() - t0) / 1000).toFixed(1)}s`);
    this.baseline ??= await clusterBaseline(this.adminLine);
    // kuberoot's own packages (metrics-server, local-path) live in namespaces of their own, which stay; so does Argo CD once installed.
    const keep = (await listItems(this.adminLine, 'namespaces', '')).filter((o) => o.metadata?.labels?.['kubepkg.dev/image-policy'] !== undefined || ServerGitops.kept(o)).map((o) => o.metadata.name as string);
    // Their cluster-wide objects (roles, the local-path class) may come after the baseline: the release that made them says whose they are.
    const system = new Set([...keep, 'kube-system']);
    if (keep.includes('argocd')) await this.gitops.clear();
    await clearExercises(this.adminLine, this.baseline, keep, (o) => system.has(o.metadata?.annotations?.['meta.helm.sh/release-namespace']) || ServerGitops.kept(o));
    // Definitions of custom resources an exercise made (the Website of the operators lesson): the baseline
    // cannot tell them, since a page that comes back to a running space takes its baseline then. kuberoot's
    // own (kuberoot.dev, kubepkg.dev), the add-ons' (Traefik, the Gateway API) and Argo CD's stay.
    const crds = (await listItems(this.adminLine, 'customresourcedefinitions.apiextensions.k8s.io', '')).filter((o) => !/(^|\.)(kuberoot\.dev|kubepkg\.dev|traefik\.io|gateway\.networking\.k8s\.io)$/.test(o.spec?.group ?? '') && !ServerGitops.kept(o) && !system.has(o.metadata?.annotations?.['meta.helm.sh/release-namespace']));
    if (crds.length) await this.admin(`delete customresourcedefinitions.apiextensions.k8s.io ${crds.map((o) => o.metadata.name).join(' ')} --timeout=60s --ignore-not-found`);
    mark('cleared');
    this.decisions = [];
    this.timeline.reset();
    const config = JSON.stringify(learnerKubeconfig(this.adminConfig ?? {}, setup.namespace, setup.contexts), null, 1);
    // The terminal's files (manifests the setup's commands apply, for one) where the simulated machine has them.
    // ~ is the simulated learner's home, as the terminal's shell expands it.
    const home = user === 'root' ? '/root' : `/home/${user}`;
    for (const f of files) if (f.content !== undefined) this.write(f.path.replace(/^~(?=\/|$)/, home), f.content);
    // The learner machine starts each exercise as the simulator's does: no Helm repositories, no port-forwards.
    const w = await this.exec(`${this.flush()}\nrm -rf ${WORK} /root/.config/helm /root/.cache/helm && pkill -f '[k]ubectl port-forward' ; mkdir -p ${WORK} && umask 077 && cat > ${LEARNER}`, config);
    if (w.exit) throw new Error(`learner kubeconfig: ${w.err}`);
    // The control plane's taint, as the simulator's cp-1 has it when the exercise asks (the node is the control plane too).
    await this.admin(`taint nodes --all node-role.kubernetes.io/control-plane:NoSchedule${setup.controlPlaneTaint ? ' --overwrite' : '-'}`);
    const skipped: string[] = [];
    for (const id of setup.addons ?? []) {
      if (id === 'csi-hostpath') {
        const r = await this.admin('apply -f -', CSI_CLASS);
        if (r.code) throw new Error(`csi-hostpath: ${r.stderr}`);
      } else if (id === 'traefik') {
        const r = await this.exec(`cd / && export KUBECONFIG=${ADMIN}
kubectl apply --server-side -f ${GATEWAY_API} >/dev/null || exit 1
helm repo add traefik ${TRAEFIK.repo} >/dev/null 2>&1; helm repo update traefik >/dev/null 2>&1
helm upgrade --install traefik traefik/traefik --version ${TRAEFIK.version} -n traefik --create-namespace ${TRAEFIK.set.map((x) => `--set ${x}`).join(' ')} >/dev/null || exit 1
# Not helm's --wait: it waits for the LoadBalancer's address, which only the simulator's MetalLB gives.
kubectl -n traefik rollout status deployment/traefik --timeout=4m`, '', 300);
        if (r.exit) throw new Error(`traefik: ${r.err || r.out}`);
      } else if (!BUILT_IN.has(id)) skipped.push(`addon:${id}`);
    }
    // The cluster's DNS as at its start: an earlier exercise may have scaled it to nothing (the tab re-applies its own).
    await this.admin('-n kube-system scale deployment coredns --replicas=1');
    // kuberoot's local-path classes, installed by its package manager in its own time, are never the default one here.
    const localPath = (await listItems(this.adminLine, 'storageclasses.storage.k8s.io', '')).filter((o) => o.provisioner === 'rancher.io/local-path').map((o) => o.metadata.name as string);
    if (localPath.length) await this.admin(`annotate storageclass ${localPath.join(' ')} storageclass.kubernetes.io/is-default-class=false --overwrite`);
    mark('add-ons');
    // The scenario's registry: images the setup's manifests run before any pipeline built one.
    if (setup.images?.length) {
      await this.runner.install();
      await this.runner.seed(setup.images);
    }
    // The setup labels namespaces as on a clean cluster: the trainer's privileged labels go first, and come back after for those it left without one.
    await this.unrelaxPodSecurity();
    await applySetup(this.adminLine, setup, (line, stdin) => this.kubectl(splitArgs(line), stdin));
    await this.relaxPodSecurity();
    this.deployerKey = setup.namespace && setup.trainingDeployer !== false ? await this.trainingDeployer(setup) : undefined;
    // A setup that breaks something (CoreDNS scaled to zero, for one) is broken before the prompt:
    // pods it stopped finish terminating first, as the simulator's settle time lets them.
    if (setup.kubectl?.length || setup.manifests?.length) await this.settle(90);
    // The simulator lets the setup's settle time pass before the prompt, so its workloads are up when the exercise starts.
    if (setup.settle) await this.waitWorkloads(Math.min(setup.settle / 1000, 150));
    mark('set up');
    // How long taking the cluster over took, for whoever reads the console.
    console.info(`[server cluster] ${owner}: ${took.join(', ')}`);
    for (const key of ['nodes', 'components', 'after', 'bare', 'kubeadmVersion', 'proxyReplacement'] as const) {
      if (setup[key] !== undefined && !(Array.isArray(setup[key]) && !(setup[key] as unknown[]).length)) skipped.push(key);
    }
    if ((setup.workers ?? 1) > this.nodes) skipped.push('workers');
    // A node an earlier exercise switched off comes back: this exercise counts on it.
    for (let n = 2; n <= this.nodes; n++) await this.lab!.power(this.spaceId, `kr-${n}`, true).catch(() => undefined);
    if (this.nodes > 1) await this.waitNodes(300);
    return skipped;
  }

  /**
   * The simulator's training deployer (kube-lite/state.ts): a Role and a
   * RoleBinding training-deployer for the user deployer in the scenario's
   * namespaces. When the scenario hands out the deployer's key, the
   * ServiceAccount deployer of its namespace is bound too, and its token
   * makes the real kubeconfig that replaces the scenario's (provide()).
   */
  private async trainingDeployer(setup: K8sSetup): Promise<string | undefined> {
    const ns = setup.namespace!;
    const system = new Set(['default', 'kube-system', 'kube-public', 'kube-node-lease']);
    const names = (await listItems(this.adminLine, 'namespaces', '')).map((o) => o.metadata.name as string).filter((n) => n === ns || (!system.has(n) && !n.startsWith('kubepkg') && !(n in {}) && n !== 'argocd'));
    // Only the scenario's own namespaces: those its manifests created (the baseline has the rest).
    const scenario = names.filter((n) => n === ns || !this.baseline?.has(`Namespace/${n}`));
    const subjects = [{ kind: 'User', apiGroup: 'rbac.authorization.k8s.io', name: 'deployer' }, ...(setup.deployerKey ? [{ kind: 'ServiceAccount', name: 'deployer', namespace: ns }] : [])];
    const docs: Obj[] = setup.deployerKey ? [{ apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: 'deployer', namespace: ns } }] : [];
    for (const n of scenario) {
      const metadata = { name: 'training-deployer', namespace: n };
      docs.push({ apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'Role', metadata, rules: [
        { apiGroups: ['apps'], resources: ['deployments', 'statefulsets'], verbs: ['get', 'list', 'watch', 'create', 'update', 'patch'] },
        { apiGroups: ['apps'], resources: ['replicasets', 'controllerrevisions'], verbs: ['get', 'list', 'watch'] },
        { apiGroups: [''], resources: ['services'], verbs: ['get', 'list', 'watch', 'create', 'update', 'patch'] },
        { apiGroups: [''], resources: ['pods', 'pods/log', 'events'], verbs: ['get', 'list', 'watch'] },
      ] });
      docs.push({ apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'RoleBinding', metadata, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'Role', name: 'training-deployer' }, subjects });
    }
    const r = await this.admin('apply -f -', JSON.stringify({ apiVersion: 'v1', kind: 'List', items: docs }));
    if (r.code) throw new Error(`training deployer: ${r.stderr}`);
    if (!setup.deployerKey) return undefined;
    const token = await this.admin(`create token deployer -n ${ns} --duration=24h`);
    if (token.code) throw new Error(`deployer token: ${token.stderr}`);
    // The scenario's kubeconfig with the real cluster's address, CA and the token; the names stay the scenario's.
    let fake: Obj = {};
    try { fake = parseAllDocuments(setup.deployerKey)[0]?.toJSON() ?? {}; } catch { /* not YAML */ }
    const cluster = this.adminConfig?.clusters?.[0]?.cluster ?? {};
    const user = fake.users?.[0]?.name ?? 'deployer';
    const ctx = fake.contexts?.[0] ?? { name: 'deployer', context: { cluster: 'default', user, namespace: ns } };
    // The user's name says whose key it is, as the scenario's token does (a key in a commit is recognised by it).
    const keyUser = `edu-sa-deployer-${ns}`;
    return stringifyYaml({
      apiVersion: 'v1',
      kind: 'Config',
      // The admin's cluster entry as it is: address, CA and the name the API server's certificate has.
      clusters: [{ name: fake.clusters?.[0]?.name ?? 'default', cluster }],
      users: [{ name: keyUser, user: { token: token.stdout.trim() } }],
      contexts: [{ name: ctx.name, context: { ...ctx.context, user: keyUser } }],
      'current-context': ctx.name,
    });
  }

  /**
   * What the exercise's terminal needs from the space beyond the cluster,
   * once its simulated machine exists: the deployer's real key in place of
   * the scenario's, the machine's forge projects on the space's forge (with
   * the machine's pushes carried there and its pipelines' jobs run by the
   * space's runner), and Argo CD with the scenario's Applications.
   */
  async provide(machine: SimMachineApi, setup: TerminalSetup): Promise<void> {
    const k8s = (setup.ext?.k8s ?? {}) as K8sSetup;
    const fake = k8s.deployerKey;
    if (fake && this.deployerKey) {
      for (const f of setup.files ?? []) if (f.content === fake) machine.rootFs.writeFile(f.path, this.deployerKey);
    }
    const projects = ForgeProject.list(machine.rootFs).map((p) => new ForgeProject(machine.rootFs, p));
    for (const f of projects) {
      if (fake && this.deployerKey) f.update((st) => { for (const v of st.variables) if (v.value === fake) v.value = this.deployerKey!; });
      await this.forge.sync(f);
    }
    const gitops = !!setup.ext?.gitops;
    if (projects.length) {
      await this.runner.install();
      jobExecutor(machine).executor = this.runner;
      forgeRemote(machine).remote = {
        sync: (f) => this.forge.sync(f),
        pushed: async () => {
          if (gitops) await this.gitops.refresh();
          return [];
        },
      };
    }
    if (gitops) {
      await this.gitops.ensure();
      const apps = ((setup.ext!.gitops as { apps?: string[] }).apps ?? []).join('\n---\n');
      if (apps.trim()) {
        const r = await this.admin('apply -n argocd -f -', apps);
        if (r.code) throw new Error(`Applications: ${r.stderr}`);
        await this.gitops.settle(150);
      }
    }
  }

  /** Waits until no pod is terminating, for at most this many seconds. */
  private async settle(seconds: number) {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const pods = await listItems(this.adminLine, 'pods');
      if (!pods.some((p) => p.metadata.deletionTimestamp)) return;
      await new Promise((res) => setTimeout(res, 2000));
    }
  }

  /** Waits until the Deployments and StatefulSets outside kube-system have all their replicas ready, for at most this many seconds. */
  private async waitWorkloads(seconds: number) {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const items = (await listItems(this.adminLine, 'deployments.apps,statefulsets.apps')).filter((o) => o.metadata.namespace !== 'kube-system' && !(o.metadata.namespace as string).startsWith('kube'));
      if (items.every((o) => (o.status?.readyReplicas ?? 0) >= (o.spec?.replicas ?? 1))) return;
      await new Promise((res) => setTimeout(res, 2000));
    }
  }

  /** Waits until every node is Ready (a node switched back on takes a while to report). */
  private async waitNodes(seconds: number) {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const r = await this.exec(`KUBECONFIG=${ADMIN} kubectl get nodes -o jsonpath='{range .items[*]}{.status.conditions[?(@.type=="Ready")].status} {end}'`);
      if (r.out.trim().split(/\s+/).filter((x) => x === 'True').length >= this.nodes) return;
      await new Promise((res) => setTimeout(res, 3000));
    }
  }

  /**
   * Switches a node off or on (the trainer's `cluster power` on the real
   * cluster): the gateway pauses or resumes its VM, so it stops answering
   * as a machine switched off does. kuberoot-00000N is kr-N; the control
   * plane kr-1 stays on.
   */
  async power(node: string, on = false): Promise<string> {
    const m = /^kuberoot-0*([0-9a-f]+)$/.exec(node);
    const n = m ? parseInt(m[1], 16) : NaN;
    if (n === 1) throw new Error(`${node} is the control plane; only the nodes added for the exercise can be switched off`);
    if (!(n >= 2 && n <= this.nodes)) throw new Error(`no such node: ${node}`);
    await this.lab!.power(this.spaceId, `kr-${n}`, on);
    return node;
  }

  /** Raw lists for recording fixtures (tests of real-facts.ts). */
  async dump(): Promise<{ list: Obj; decisions: Decision[] }> {
    return { list: (await this.listAll()).list, decisions: this.decisions };
  }

  /** Removes the learner's space with its cluster. */
  async close(): Promise<void> {
    const id = this.spaceId;
    await this.lab!.remove(id);
    this.space = undefined;
    this.started = undefined;
    this.baseline = undefined;
    this.forge.reset();
    this.emit({ phase: 'idle', owner: undefined, nodeUp: false, marks: {} });
  }
}

const instances = new Map<number, ServerCluster>();
let active: ServerCluster | undefined;
/**
 * The page's cluster on the company's server with this many nodes (created
 * on first use; started by start()). The last one asked for is the active one.
 */
export function serverCluster(connect?: () => Promise<ServerLab>, nodes = 1): ServerCluster {
  let c = instances.get(nodes);
  if (!c) {
    if (!connect) throw new Error('the server cluster needs a way to sign in');
    c = new ServerCluster(connect, nodes);
    instances.set(nodes, c);
  }
  active = c;
  return c;
}
/** The cluster on the server the last terminal took (scripts/k8s-sweep.mjs). */
export const activeServerCluster = () => active;
