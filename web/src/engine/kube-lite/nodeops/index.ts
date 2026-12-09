// Node operations of a kubeadm cluster in the simulator (module 9 of
// Kubernetes Deep Dive). TerminalSetup.ext.nodeops turns the machine of a
// lesson into cp-1, the control-plane node of the training cluster: the
// files kubeadm left there, the programs kubeadm, etcdctl, etcdutl and
// openssl, the TLS errors of expired certificates and the version of the
// control plane. It runs after ext.k8s, which must be present.

import type { SetupHook, SimMachineApi } from '../../../core/types';
import { TICK_HOOKS, type Cluster } from '../cluster';
import { CERT_AUTHENTICATORS, principalOf } from '../authn';
import { KUBECTL_GATES, SERVER_VERSION, type KubectlGateInput } from '../kubectl/gates';
import { runKubectl } from '../kubectl/index';
import { k8sState } from '../state';
import { iso, type Obj } from '../util';
import { NODE_COMMANDS } from './commands';
import { cnIn, serialIn } from './pki';
import { CP_IP } from './files';
import { initKubelet, KUBELET_CONFIG_PATH, kubeletJournalctl, kubeletSystemctl, startKubelet, stopKubelet } from './kubelet';
import { POD_HOLDS } from '../kubelet';
import { certBySerial, heldPod, nodeOps, nodeTick, setupNode, snapIdIn, sync, type NodeOpsSetup } from './state';

export type { NodeOpsSetup } from './state';

TICK_HOOKS.push(nodeTick);
POD_HOLDS.push(heldPod);
SERVER_VERSION.push((m) => nodeOps(m)?.version ?? null);

/** kubectl fails the way a real one does when a certificate on its path has expired. */
export function certGate(m: SimMachineApi, c: Cluster, k: KubectlGateInput): string | null {
  const d = nodeOps(m);
  if (!d) return null;
  sync(m, c);
  if (!c.components.apiserver) return null;
  // kube-apiserver watches its serving certificate on disk and reloads it without a restart
  // (k8s.io/apiserver dynamiccertificates.NewDynamicServingContentFromFiles, fsnotify).
  const serving = d.certs.apiserver;
  if (serving && serving.notAfter <= c.now) {
    // kubectl retries discovery five times before it gives up (kubectl 1.37, recorded in deep/module-09/real/04-certs.txt).
    const why = `tls: failed to verify certificate: x509: certificate has expired or is not yet valid: current time ${iso(c.now)} is after ${iso(serving.notAfter)}`;
    const d0 = new Date(c.now);
    const p2 = (n: number) => String(n).padStart(2, '0');
    const stamp = (i: number) => `E${p2(d0.getUTCMonth() + 1)}${p2(d0.getUTCDate())} ${p2(d0.getUTCHours())}:${p2(d0.getUTCMinutes())}:${p2(d0.getUTCSeconds())}.${String(407528 + i * 2400)}    4613 memcache.go:265]`;
    const line = (i: number) => `${stamp(i)} "Unhandled Error" err="couldn't get current server API group list: Get \\"https://${CP_IP}:6443/api?timeout=32s\\": ${why}"\n`;
    return [0, 1, 2, 3, 4].map(line).join('') + `Unable to connect to the server: ${why}\n`;
  }
  // The client certificate embedded in the kubeconfig.
  const user = ((k.kubeconfig.users ?? []) as Obj[]).find((u) => u?.name === k.user)?.user ?? {};
  const data = user['client-certificate-data'];
  const cert = typeof data === 'string' ? certBySerial(d, serialIn(data)) : undefined;
  if (cert && cert.notAfter <= c.now) return 'error: You must be logged in to the server (Unauthorized)\n';
  return null;
}
KUBECTL_GATES.push(certGate);

// The kubeconfigs kubeadm wrote on the node carry certificates of this
// engine; their expiry is checked by certGate, so here they name the user.
CERT_AUTHENTICATORS.push((_c, certPem) => (serialIn(certPem) ? principalOf(cnIn(certPem) || 'kubernetes-admin') : null));

async function applyNodeOps(m: SimMachineApi, value: unknown): Promise<void> {
  const c = k8sState(m).cluster;
  if (!c) throw new Error('ext.nodeops needs ext.k8s');
  const v = (value ?? {}) as NodeOpsSetup;
  const d = setupNode(m, c, v);
  initKubelet(m, c, d);
  for (const cmd of [...NODE_COMMANDS, kubeletSystemctl, kubeletJournalctl]) m.addLocalCommand?.(cmd);
  // A broken kubelet configuration, applied the way a node finds it after a reboot.
  if (v.kubeletConfig !== undefined) {
    m.rootFs.writeFile(KUBELET_CONFIG_PATH, v.kubeletConfig);
    stopKubelet(c, d);
    c.advance(60_000);
    startKubelet(m, c, d);
    c.advance(5_000);
  }
  for (const line of v.after ?? []) await runKubectl(m, c, line.split(/\s+/).filter(Boolean).slice(line.startsWith('kubectl') ? 1 : 0), { quiet: true });
  if (v.after?.length) c.advance(5000);
  if (v.watch) {
    const dep = c.get('Deployment', v.watch.ns ?? 'default', v.watch.name);
    d.watch = { ns: v.watch.ns ?? 'default', name: v.watch.name, min: Number(dep?.status?.readyReplicas ?? 0), since: c.now };
  }
}

export const NODEOPS_SETUP: SetupHook = { key: 'nodeops', apply: applyNodeOps };

/** What the checks of module 9 read about the node (facts scope `node`). */
export interface NodeFacts {
  version: string;
  kubeadm: string;
  dataDir: string;
  now: number;
  /** Each leaf certificate as its file on disk holds it: valid now or expired. */
  certs: Record<string, { notAfter: number; valid: boolean }>;
  /** The certificate the running API server serves is valid (it reloads the file on disk). */
  serving: boolean;
  /** controller-manager and scheduler run with valid client certificates (the ones they loaded at start). */
  controllers: boolean;
  /** The client certificate of root's ~/.kube/config is valid. */
  admin: boolean;
  /** Snapshot files on the node (their paths). */
  snapshots: string[];
  /** The least ready replicas of the watched Deployment since the start. */
  watchMin?: number;
  /** Nodes an upgrade rebooted while ordinary pods still ran on them. */
  abrupt: string[];
  /** etcd runs as a member restored from a snapshot (its member ID is not the one it began with). */
  restored: boolean;
  /** When the kubelet of cp-1 last started (cluster time). */
  kubeletSince: number;
}

export function nodeFacts(m: SimMachineApi): NodeFacts | null {
  const d = nodeOps(m);
  const c = k8sState(m).cluster;
  if (!d || !c) return null;
  sync(m, c);
  const fs = m.rootFs;
  const fileCert = (path: string) => {
    try {
      const text = fs.readFile(path);
      return certBySerial(d, serialIn(/\.conf$|config$/.test(path) ? (/client-certificate-data: (\S+)/.exec(text)?.[1] ?? '') : text));
    } catch {
      return undefined;
    }
  };
  const certs: NodeFacts['certs'] = {};
  for (const x of Object.values(d.certs)) {
    if (x.name.startsWith('kubelet-client:')) {
      certs[x.name] = { notAfter: x.notAfter, valid: x.notAfter > c.now };
      continue;
    }
    const f = fileCert(x.path);
    if (f) certs[x.name] = { notAfter: f.notAfter, valid: f.notAfter > c.now };
  }
  const serving = d.certs.apiserver;
  const admin = fileCert('/root/.kube/config');
  const snapshots: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > 4) return;
    let names: string[] = [];
    try {
      names = fs.readdir(dir);
    } catch {
      return;
    }
    for (const n of names) {
      const p = `${dir === '/' ? '' : dir}/${n}`;
      if (fs.stat(p)?.type === 'd') {
        if (!['proc', 'sys', 'dev', 'usr', 'bin', 'sbin', 'lib', 'etc'].includes(n)) walk(p, depth + 1);
      } else {
        try {
          if (snapIdIn(fs.readFile(p))) snapshots.push(p);
        } catch {
          /* unreadable */
        }
      }
    }
  };
  walk('/', 0);
  return {
    version: d.version,
    kubeadm: d.kubeadm,
    dataDir: d.dataDir,
    now: c.now,
    certs,
    serving: !!serving && serving.notAfter > c.now,
    controllers: !!c.components['controller-manager'] && !!c.components.scheduler,
    admin: !!admin && admin.notAfter > c.now,
    snapshots,
    ...(d.watch ? { watchMin: d.watch.min } : {}),
    abrupt: (d.abrupt ?? []).map((a) => a.node),
    restored: !!d.firstMember && d.member !== d.firstMember,
    kubeletSince: d.kubelet?.since ?? 0,
  };
}
