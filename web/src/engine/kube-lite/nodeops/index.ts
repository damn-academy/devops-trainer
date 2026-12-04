// Node operations of a kubeadm cluster in the simulator (module 9 of
// Kubernetes Deep Dive). TerminalSetup.ext.nodeops turns the machine of a
// lesson into cp-1, the control-plane node of the training cluster: the
// files kubeadm left there, the programs kubeadm, etcdctl, etcdutl and
// openssl, the TLS errors of expired certificates and the version of the
// control plane. It runs after ext.k8s, which must be present.

import type { SetupHook, SimMachineApi } from '../../../core/types';
import { TICK_HOOKS, type Cluster } from '../cluster';
import { KUBECTL_GATES, SERVER_VERSION, type KubectlGateInput } from '../kubectl/gates';
import { runKubectl } from '../kubectl/index';
import { k8sState } from '../state';
import { iso, type Obj } from '../util';
import { NODE_COMMANDS } from './commands';
import { serialIn } from './pki';
import { certBySerial, nodeOps, nodeTick, setupNode, snapIdIn, sync, type NodeOpsSetup } from './state';

export type { NodeOpsSetup } from './state';

TICK_HOOKS.push(nodeTick);
SERVER_VERSION.push((m) => nodeOps(m)?.version ?? null);

/** kubectl fails the way a real one does when a certificate on its path has expired. */
export function certGate(m: SimMachineApi, c: Cluster, k: KubectlGateInput): string | null {
  const d = nodeOps(m);
  if (!d) return null;
  sync(m, c);
  if (!c.components.apiserver) return null;
  // The API server serves the certificate it loaded at its last start.
  const serving = certBySerial(d, d.loaded['kube-apiserver'] ?? '');
  if (serving && serving.notAfter <= c.now)
    return `Unable to connect to the server: tls: failed to verify certificate: x509: certificate has expired or is not yet valid: current time ${iso(c.now)} is after ${iso(serving.notAfter)}\n`;
  // The client certificate embedded in the kubeconfig.
  const user = ((k.kubeconfig.users ?? []) as Obj[]).find((u) => u?.name === k.user)?.user ?? {};
  const data = user['client-certificate-data'];
  const cert = typeof data === 'string' ? certBySerial(d, serialIn(data)) : undefined;
  if (cert && cert.notAfter <= c.now) return 'error: You must be logged in to the server (the server has asked for the client to provide credentials)\n';
  return null;
}
KUBECTL_GATES.push(certGate);

async function applyNodeOps(m: SimMachineApi, value: unknown): Promise<void> {
  const c = k8sState(m).cluster;
  if (!c) throw new Error('ext.nodeops needs ext.k8s');
  const v = (value ?? {}) as NodeOpsSetup;
  const d = setupNode(m, c, v);
  for (const cmd of NODE_COMMANDS) m.addLocalCommand?.(cmd);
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
  /** The certificate the running API server serves is valid. */
  serving: boolean;
  /** The client certificate of root's ~/.kube/config is valid. */
  admin: boolean;
  /** Snapshot files on the node (their paths). */
  snapshots: string[];
  /** The least ready replicas of the watched Deployment since the start. */
  watchMin?: number;
  /** Nodes an upgrade rebooted while ordinary pods still ran on them. */
  abrupt: string[];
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
  const serving = certBySerial(d, d.loaded['kube-apiserver'] ?? '');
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
    admin: !!admin && admin.notAfter > c.now,
    snapshots,
    ...(d.watch ? { watchMin: d.watch.min } : {}),
    abrupt: (d.abrupt ?? []).map((a) => a.node),
  };
}
