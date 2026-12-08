// The control-plane node of a kubeadm cluster in the simulator (module 9 of
// Kubernetes Deep Dive): what lives on cp-1 besides the API objects. The
// terminal of a lesson is a root shell on cp-1; kube-lite keeps the cluster,
// this state keeps the node: the versions of the control plane, the kubeadm
// binary and each kubelet, the certificates, the etcd data directories and
// the snapshots taken with etcdctl. `sync()` reads the static pod manifests
// on disk the way the kubelet does and switches the cluster's components on
// and off, so moving kube-apiserver.yaml out of /etc/kubernetes/manifests
// stops the API server, and pointing etcd.yaml at a restored data directory
// replaces the store.

import YAML from 'yaml';
import type { SimMachineApi, Snapshotable } from '../../../core/types';
import type { Cluster } from '../cluster';
import { nodeStatus } from '../cluster';
import { IMAGES } from '../images';
import { k8sState } from '../state';
import { clone, hex, iso, sha256, type Obj } from '../util';
import { apiserverManifest, CP_IP, ETCD_DATA, etcdManifest, kcmManifest, KUBELET_CONF, KUBELET_CONFIG, kubeconfig, schedulerManifest } from './files';
import { AUTHORITIES, b64pem, DAY, keyPem, LEAVES, pem, serialOf, YEAR, type Cert } from './pki';

export const MANIFESTS = '/etc/kubernetes/manifests';
export const STATIC = ['etcd', 'kube-apiserver', 'kube-controller-manager', 'kube-scheduler'] as const;
type Static = (typeof STATIC)[number];

/** A store of etcd at rest: the API objects and the revision, as a data directory or a snapshot file holds them. */
export interface Store {
  objects: Obj[];
  rv: number;
  /** When it was written (cluster time). */
  at: number;
  member: string;
  cluster: string;
  /** The member's peer URL as the data remembers it (a restore without --initial-advertise-peer-urls leaves http://localhost:2380). */
  peer?: string;
  /** Raft term and index right after a restore (a new cluster starts counting again). */
  raft?: number;
}

export interface NodeOpsData {
  v: 1;
  /** The control plane's version (the images of the static pods once restarted). */
  version: string;
  /** The kubeadm binary installed on cp-1. */
  kubeadm: string;
  /** The etcd image tag, e.g. 3.6.8-0. */
  etcd: string;
  /** Certificates by name (kubeadm's) and the kubelet certificates by `kubelet-client:<node>`. */
  certs: Record<string, Cert>;
  /**
   * Serials the running components loaded at their last start. etcd and the
   * client certificates embedded in controller-manager.conf and scheduler.conf
   * count only after a restart; kube-apiserver serves the file on disk (see certGate).
   */
  loaded: Record<string, string>;
  /** The etcd data directory etcd runs on (the hostPath of etcd.yaml at its last start). */
  dataDir: string;
  /** What each data directory holds: the live one is null (the cluster's store). */
  dirs: Record<string, Store | null>;
  /** Snapshot files by their id (the file names it, so copies work). */
  snaps: Record<string, Store>;
  member: string;
  clusterId: string;
  /** The peer URL of the running member. */
  peer?: string;
  /** Raft index of a freshly restored member. */
  raftBase?: number;
  /** Node names of machines replaced and deleted (never reused). */
  gone?: string[];
  /** After a restore the kubelet keeps stale state about the etcd mirror pod: it stays Pending until the kubelet restarts. */
  staleMirror?: boolean;
  /** The member ID etcd had when the scenario began: a restore makes a new one. */
  firstMember?: string;
  /** Static pod manifests as the kubelet saw them at the last sync: name → the manifest's text (absent: removed). */
  seen: Record<string, string>;
  /** Availability watch: the least ready replicas of a Deployment since the watch began. */
  watch?: { ns: string; name: string; min: number; since: number };
  issued: number;
  /** Nodes rebooted by an upgrade while ordinary pods still ran on them (not drained). */
  abrupt?: { node: string; pods: string[] }[];
  /** The kubelet of cp-1 as a systemd service: its state, its log and the static pod directory it read at start. */
  kubelet?: KubeletState;
}

export interface KubeletState {
  running: boolean;
  since: number;
  pid: number;
  staticPodPath: string;
  /** Why the last start failed (the line kubelet logs before it exits). */
  error?: string;
  restarts: number;
  log: { at: number; line: string }[];
}

export class NodeOpsState implements Snapshotable {
  data: NodeOpsData | null = null;
  snapshot(): unknown {
    return this.data ? clone(this.data) : null;
  }
  restore(s: unknown): void {
    this.data = s ? clone(s as NodeOpsData) : null;
  }
}

export const nodeOpsState = (m: SimMachineApi) => m.ext('nodeops', () => new NodeOpsState());
export const nodeOps = (m: SimMachineApi): NodeOpsData | null => nodeOpsState(m).data;

// ── images of the control plane ──

const CP_IMAGES = ['kube-apiserver', 'kube-controller-manager', 'kube-scheduler', 'kube-proxy'];
/** The images kubeadm uses become known to the simulated registry (long-running, no HTTP). */
export function registerImages(versions: string[], etcd: string[]): void {
  for (const v of versions) for (const n of CP_IMAGES) IMAGES[`registry.k8s.io/${n}:${v}`] ??= { size: 30_000_000, ports: [], logs: [`I1118 09:00:00.000000       1 server.go:150] "Starting ${n}" version="${v}"`], tools: [] };
  for (const e of etcd) IMAGES[`registry.k8s.io/etcd:${e}`] ??= { size: 23_000_000, ports: [2379, 2380], logs: [`{"level":"info","msg":"starting etcd","etcd-version":"${e.replace(/-0$/, '')}"}`], tools: ['etcdctl', 'etcdutl', 'sh'] };
}

/** The etcd mirror pod a kubelet keeps stale after a restore (a POD_HOLDS hook of kubelet.ts). */
export function heldPod(c: Cluster, pod: Obj): Obj | null {
  const m = watched.get(c);
  const d = m ? nodeOps(m) : null;
  if (!d?.staleMirror || pod.metadata?.namespace !== 'kube-system' || pod.metadata?.name !== 'etcd-cp-1') return null;
  return { phase: 'Pending', conditions: [{ type: 'PodScheduled', status: 'True', lastProbeTime: null, lastTransitionTime: pod.metadata.creationTimestamp }], qosClass: 'Burstable' };
}

// ── availability watches (a hook on every tick of the cluster) ──

const watched = new WeakMap<Cluster, SimMachineApi>();
/** Every tick: the availability watch and the kubelets' certificate rotation. */
export function nodeTick(c: Cluster): void {
  const m = watched.get(c);
  const d = m && nodeOps(m);
  if (!m || !d) return;
  rotateKubeletCerts(m, c, d);
  const w = d.watch;
  if (!w) return;
  const dep = c.get('Deployment', w.ns, w.name);
  const ready = Number(dep?.status?.readyReplicas ?? 0);
  if (ready < w.min) w.min = ready;
}

// ── certificates ──

let seq = 0;
export function issue(d: NodeOpsData, spec: { name: string; path: string; cn: string; o?: string[]; issuer: Cert['issuer']; san?: string[] }, now: number, lifetime = YEAR): Cert {
  // kubeadm backdates NotBefore by five minutes (pkiutil: certificates valid from now - 5m).
  const c: Cert = { ...spec, o: spec.o ?? [], notBefore: now - 300_000, notAfter: now + lifetime, serial: serialOf(`${spec.name}:${now}:${++seq}:${d.issued++}`) };
  d.certs[spec.name] = c;
  return c;
}

/** Writes a certificate where it lives: the .crt and .key files, or the kubeconfig it is embedded in. */
export function writeCert(m: SimMachineApi, d: NodeOpsData, c: Cert): void {
  const fs = m.rootFs;
  const ca = d.certs.ca;
  if (c.path.endsWith('.conf')) {
    const user = c.name === 'admin.conf' ? 'kubernetes-admin' : c.name === 'super-admin.conf' ? 'kubernetes-super-admin' : c.cn;
    fs.writeFile(c.path, kubeconfig(user, b64pem(pem(ca)), b64pem(pem(c)), b64pem(keyPem(c))));
    fs.chmod(c.path, 0o600);
    return;
  }
  if (c.name.startsWith('kubelet-client:')) {
    const dir = '/var/lib/kubelet/pki';
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    const stamp = iso(c.notBefore).replace(/[-:]/g, '').replace('T', '-').replace('Z', '');
    const file = `${dir}/kubelet-client-${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}-${stamp.slice(9, 11)}-${stamp.slice(11, 13)}-${stamp.slice(13, 15)}.pem`;
    fs.writeFile(file, pem(c) + keyPem(c));
    fs.chmod(file, 0o600);
    try {
      fs.unlink(`${dir}/kubelet-client-current.pem`);
    } catch {
      /* first certificate */
    }
    fs.symlink(file, `${dir}/kubelet-client-current.pem`);
    return;
  }
  const dir = c.path.slice(0, c.path.lastIndexOf('/'));
  if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
  fs.writeFile(c.path, pem(c));
  fs.chmod(c.path, 0o644);
  fs.writeFile(c.path.replace(/\.crt$/, '.key'), keyPem(c));
  fs.chmod(c.path.replace(/\.crt$/, '.key'), 0o600);
}

/** The record a PEM serial names, if this node issued it. */
export const certBySerial = (d: NodeOpsData, serial: string): Cert | undefined => Object.values(d.certs).find((c) => c.serial === serial) ?? (d as unknown as { old?: Record<string, Cert> }).old?.[serial];

/** Keeps replaced certificates findable (a kubeconfig copied before a renewal still names the old one). */
export function retire(d: NodeOpsData, c: Cert | undefined): void {
  if (!c) return;
  const x = d as unknown as { old?: Record<string, Cert> };
  (x.old ??= {})[c.serial] = c;
}

// ── setup ──

export interface NodeOpsSetup {
  /** The version kubeadm init installed (control plane and kubelets), e.g. v1.36.7. */
  version: string;
  /** The kubeadm binary on cp-1 (default: version): a newer one is installed before an upgrade. */
  kubeadm?: string;
  /** Kubelet versions that differ from `version`. */
  kubelets?: Record<string, string>;
  /** etcd image tag. */
  etcd?: string;
  /** Days since kubeadm init: the age of the certificates. */
  age?: number;
  /** Bootstrap tokens besides none: id.secret with TTL in hours (0: never expires). */
  tokens?: { token: string; ttl: number; description?: string }[];
  /** Snapshot files taken right after the scenario's manifests. */
  snapshots?: string[];
  /** Commands run as the admin after the snapshots (the disaster): kubectl lines. */
  after?: string[];
  /** Watch the ready replicas of a Deployment from the learner's start. */
  watch?: { ns?: string; name: string };
  /** The node's OS and kernel as the kubelet reports them (an immutable node image). */
  nodeInfo?: Record<string, { osImage?: string; kernelVersion?: string; containerRuntimeVersion?: string }>;
  /** /var/lib/kubelet/config.yaml as the node finds it after a reboot (the kubelet of cp-1 restarts on it). */
  kubeletConfig?: string;
}

export const DEFAULT_ETCD = '3.6.8-0';

export function setupNode(m: SimMachineApi, c: Cluster, v: NodeOpsSetup): NodeOpsData {
  const now = c.now;
  // kubeadm init ran when the nodes were created, unless the scenario says the cluster is older.
  const created = Date.parse(c.get('Node', undefined, 'cp-1')?.metadata?.creationTimestamp ?? '') || now;
  const born = v.age !== undefined ? now - v.age * DAY : created;
  const d: NodeOpsData = {
    v: 1,
    version: v.version,
    kubeadm: v.kubeadm ?? v.version,
    etcd: v.etcd ?? DEFAULT_ETCD,
    certs: {},
    loaded: {},
    dataDir: ETCD_DATA,
    dirs: { [ETCD_DATA]: null },
    snaps: {},
    member: hex(sha256(`member:cp-1:${CP_IP}`)).slice(0, 16),
    clusterId: hex(sha256('cluster:etcd-cluster')).slice(0, 16),
    seen: {},
    issued: 0,
  };
  d.firstMember = d.member;
  nodeOpsState(m).data = d;
  watched.set(c, m);
  registerImages([v.version, v.kubeadm ?? v.version], [d.etcd]);
  const fs = m.rootFs;
  for (const dir of ['/etc/kubernetes/pki/etcd', MANIFESTS, '/var/lib/kubelet/pki', `${ETCD_DATA}/member/snap`, `${ETCD_DATA}/member/wal`, '/var/backups'])
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
  // The authorities live ten years, the rest one year (kubeadm's defaults).
  for (const a of AUTHORITIES) writeCert(m, d, issue(d, { name: a.name, path: a.path, cn: a.cn, issuer: 'self' }, born, 3650 * DAY));
  for (const l of LEAVES) writeCert(m, d, issue(d, l, born));
  fs.writeFile('/etc/kubernetes/pki/sa.key', keyPem(d.certs.ca).replace('kube-lite-key', 'kube-lite-sa'));
  fs.writeFile('/etc/kubernetes/pki/sa.pub', '-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0sa0kube0lite0sa0pub0\n-----END PUBLIC KEY-----\n');
  // Kubelet client certificates: each node got one from the signer when it joined.
  for (const n of c.nodes) {
    const spec = { name: `kubelet-client:${n.name}`, path: '/var/lib/kubelet/pki/kubelet-client-current.pem', cn: `system:node:${n.name}`, o: ['system:nodes'], issuer: 'ca' } as const;
    const cert = issue(d, { ...spec, o: [...spec.o] }, born);
    if (n.name === 'cp-1') writeCert(m, d, cert);
    // In an older cluster the kubelet has already rotated it once, at 80 % of its life, while the API server still worked.
    const turn = born + Math.round(YEAR * 0.8);
    if (now > turn) {
      retire(d, cert);
      const next = issue(d, { ...spec, o: [...spec.o] }, turn);
      if (n.name === 'cp-1') writeCert(m, d, next);
    }
  }
  // The kubelet's own serving certificate, self-signed at its first start (no serverTLSBootstrap).
  const unix = Math.floor(born / 1000);
  const serve = issue(d, { name: 'kubelet-serving:cp-1', path: '/var/lib/kubelet/pki/kubelet.crt', cn: `cp-1@${unix}`, issuer: 'self', san: ['DNS:cp-1'] }, born);
  serve.issuerCn = `cp-1-ca@${unix}`;
  writeCert(m, d, serve);
  fs.writeFile('/etc/kubernetes/kubelet.conf', KUBELET_CONF(b64pem(pem(d.certs.ca))));
  fs.writeFile('/var/lib/kubelet/config.yaml', KUBELET_CONFIG);
  fs.writeFile(`${ETCD_DATA}/member/snap/db`, dbMarker('live'));
  fs.writeFile(`${ETCD_DATA}/member/wal/0000000000000000-0000000000000000.wal`, '\x00wal');
  fs.writeFile(`${MANIFESTS}/etcd.yaml`, etcdManifest(`registry.k8s.io/etcd:${d.etcd}`));
  fs.writeFile(`${MANIFESTS}/kube-apiserver.yaml`, apiserverManifest(v.version));
  fs.writeFile(`${MANIFESTS}/kube-controller-manager.yaml`, kcmManifest(v.version));
  fs.writeFile(`${MANIFESTS}/kube-scheduler.yaml`, schedulerManifest(v.version));
  for (const s of STATIC) fs.chmod(`${MANIFESTS}/${s}.yaml`, 0o600);
  // The learner's kubectl is the admin's, as `cp /etc/kubernetes/admin.conf ~/.kube/config` leaves it.
  for (const home of ['/root', ...m.users.filter((u) => u.uid >= 1000).map((u) => u.home)]) {
    if (!fs.exists(`${home}/.kube`)) fs.mkdir(`${home}/.kube`, { parents: true });
    fs.writeFile(`${home}/.kube/config`, fs.readFile('/etc/kubernetes/admin.conf'));
  }
  d.loaded = { 'kube-apiserver': d.certs.apiserver.serial, etcd: d.certs['etcd-server'].serial, 'kube-controller-manager': d.certs['controller-manager.conf'].serial, 'kube-scheduler': d.certs['scheduler.conf'].serial };
  // Versions of the nodes.
  for (const n of c.nodes) {
    n.kubeadmVersion = v.kubelets?.[n.name] ?? v.version;
    const info = v.nodeInfo?.[n.name];
    if (info) Object.assign(n as unknown as Obj, info);
    const obj = c.get('Node', undefined, n.name);
    if (obj) c.putStatus(obj, nodeStatus(n, true, c.now));
  }
  // kubeadm's objects: the cluster configuration, kube-proxy, the token RBAC.
  const cm = (name: string, data: Obj) => ({ apiVersion: 'v1', kind: 'ConfigMap', metadata: { name, namespace: 'kube-system' }, data });
  c.apply(cm('kubeadm-config', { ClusterConfiguration: clusterConfiguration(v.version) }), { namespace: 'kube-system' });
  c.apply(cm('kubelet-config', { kubelet: KUBELET_CONFIG }), { namespace: 'kube-system' });
  c.apply(kubeProxyDs(v.version), { namespace: 'kube-system' });
  for (const t of v.tokens ?? []) createToken(c, t.token, t.ttl * 3_600_000, t.description);
  d.seen = {};
  sync(m, c);
  c.advance(5000);
  for (const file of v.snapshots ?? []) saveSnapshot(m, c, d, file);
  return d;
}

const dbMarker = (id: string) => `\x00\x00etcd-bbolt kube-lite-db id=${id}\n`;
export const dbIdIn = (text: string) => /kube-lite-db id=([\w-]+)/.exec(text)?.[1] ?? '';
export const snapMarker = (id: string) => `\x00\x00etcd-bbolt kube-lite-snapshot id=${id}\n`;
export const snapIdIn = (text: string) => /kube-lite-snapshot id=([\w-]+)/.exec(text)?.[1] ?? '';

export function clusterConfiguration(version: string, dataDir = ETCD_DATA): string {
  return `apiServer: {}
apiVersion: kubeadm.k8s.io/v1beta4
caCertificateValidityPeriod: 87600h0m0s
certificateValidityPeriod: 8760h0m0s
certificatesDir: /etc/kubernetes/pki
clusterName: kubernetes
controlPlaneEndpoint: ${CP_IP}:6443
controllerManager: {}
dns: {}
encryptionAlgorithm: RSA-2048
etcd:
  local:
    dataDir: ${dataDir}
imageRepository: registry.k8s.io
kind: ClusterConfiguration
kubernetesVersion: ${version}
networking:
  dnsDomain: cluster.local
  podSubnet: 10.42.0.0/16
  serviceSubnet: 10.96.0.0/12
proxy: {}
scheduler: {}
`;
}

export function kubeProxyDs(version: string): Obj {
  return {
    apiVersion: 'apps/v1',
    kind: 'DaemonSet',
    metadata: { name: 'kube-proxy', namespace: 'kube-system', labels: { 'k8s-app': 'kube-proxy' } },
    spec: {
      selector: { matchLabels: { 'k8s-app': 'kube-proxy' } },
      template: {
        metadata: { labels: { 'k8s-app': 'kube-proxy' } },
        spec: {
          containers: [{ name: 'kube-proxy', image: `registry.k8s.io/kube-proxy:${version}`, command: ['/usr/local/bin/kube-proxy', '--config=/var/lib/kube-proxy/config.conf', '--hostname-override=$(NODE_NAME)'] }],
          hostNetwork: true,
          priorityClassName: 'system-node-critical',
          tolerations: [{ operator: 'Exists' }],
        },
      },
    },
  };
}

// ── bootstrap tokens (Secrets of type bootstrap.kubernetes.io/token, as kubeadm writes them) ──

export function createToken(c: Cluster, token: string, ttlMs: number, description?: string): Obj {
  const [id, secret] = token.split('.');
  const data: Obj = {
    'token-id': id,
    'token-secret': secret,
    'usage-bootstrap-authentication': 'true',
    'usage-bootstrap-signing': 'true',
    'auth-extra-groups': 'system:bootstrappers:kubeadm:default-node-token',
    ...(description ? { description } : {}),
    ...(ttlMs > 0 ? { expiration: iso(c.now + ttlMs) } : {}),
  };
  const b = (s: string) => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s).toString('base64'));
  return c.apply({ apiVersion: 'v1', kind: 'Secret', type: 'bootstrap.kubernetes.io/token', metadata: { name: `bootstrap-token-${id}`, namespace: 'kube-system' }, data: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, b(String(x))])) }, { namespace: 'kube-system' });
}

// ── the kubelet on cp-1: static pods ──

/** The hostPath directory of the etcd-data volume and the --data-dir of a manifest. */
function etcdPaths(text: string): { host: string; data: string; mount: string } | null {
  try {
    const pod = YAML.parse(text) as Obj;
    const vol = (pod?.spec?.volumes ?? []).find((x: Obj) => x?.name === 'etcd-data');
    const ctr = (pod?.spec?.containers ?? [])[0];
    const flag = (ctr?.command ?? []).find((a: string) => typeof a === 'string' && a.startsWith('--data-dir='));
    const mount = (ctr?.volumeMounts ?? []).find((x: Obj) => x?.name === 'etcd-data');
    if (!vol?.hostPath?.path || !flag) return null;
    return { host: String(vol.hostPath.path).replace(/\/+$/, ''), data: flag.slice('--data-dir='.length).replace(/\/+$/, ''), mount: String(mount?.mountPath ?? '').replace(/\/+$/, '') };
  } catch {
    return null;
  }
}

const imageOf = (text: string): string => {
  try {
    return (YAML.parse(text) as Obj)?.spec?.containers?.[0]?.image ?? '';
  } catch {
    return '';
  }
};

function drop(c: Cluster, name: string): void {
  try {
    c.delete('Pod', 'kube-system', name, { grace: 0, force: true });
  } catch {
    /* already gone */
  }
}

/** Mirror pods of the static pods, as the kubelet of cp-1 posts them. */
function mirror(c: Cluster, name: Static, image: string, on: boolean): void {
  const podName = `${name}-cp-1`;
  const cur = c.get('Pod', 'kube-system', podName);
  if (!on) {
    if (cur) drop(c, podName);
    return;
  }
  if (cur && cur.spec?.containers?.[0]?.image === image && !cur.metadata?.deletionTimestamp) return;
  if (cur) drop(c, podName);
  const hash = hex(sha256(`${name}:${image}`)).slice(0, 32);
  try {
    c.create(
      {
        apiVersion: 'v1',
        kind: 'Pod',
        metadata: {
          name: podName,
          namespace: 'kube-system',
          labels: { component: name, tier: 'control-plane' },
          annotations: { 'kubernetes.io/config.hash': hash, 'kubernetes.io/config.mirror': hash, 'kubernetes.io/config.source': 'file' },
          ownerReferences: [{ apiVersion: 'v1', kind: 'Node', name: 'cp-1', uid: c.get('Node', undefined, 'cp-1')?.metadata?.uid ?? '', controller: true }],
        },
        spec: { nodeName: 'cp-1', hostNetwork: true, priorityClassName: 'system-node-critical', priority: 2000001000, containers: [{ name, image, command: [name] }], tolerations: [{ operator: 'Exists', effect: 'NoExecute' }] },
      },
      { namespace: 'kube-system' },
    );
  } catch {
    /* the API server is down: the kubelet posts the mirror pod once it is back */
  }
}

/**
 * The kubelet of cp-1 reads /etc/kubernetes/manifests: a missing manifest
 * stops its component, a changed one restarts it (and the component loads
 * the certificates on disk), etcd runs on the data directory its manifest
 * names. Runs before every command of the node and before kubectl.
 */
export function sync(m: SimMachineApi, c: Cluster): void {
  const d = nodeOps(m);
  if (!d) return;
  watched.set(c, m);
  // A stopped kubelet does not watch the directory: the static pods keep running as they were.
  if (d.kubelet && !d.kubelet.running) return;
  const dir = d.kubelet?.staticPodPath ?? MANIFESTS;
  const fs = m.rootFs;
  const text = (s: Static) => {
    try {
      return fs.readFile(`${dir}/${s}.yaml`);
    } catch {
      return '';
    }
  };
  const now: Record<string, string> = Object.fromEntries(STATIC.map((s) => [s, text(s)]));
  const changed = (s: Static) => now[s] !== (d.seen[s] ?? null);
  // etcd: the data directory of its manifest.
  let etcdOk = !!now.etcd;
  if (changed('etcd') && now.etcd) {
    const p = etcdPaths(now.etcd);
    const host = p?.host ?? '';
    // The flag must point where the volume is mounted, or etcd starts on an empty directory inside the container.
    const consistent = !!p && p.data === p.mount;
    if (consistent && host !== d.dataDir) switchStore(m, c, d, host);
    d.loaded.etcd = d.certs['etcd-server'].serial;
  }
  if (now.etcd) {
    const p = etcdPaths(now.etcd);
    etcdOk = !!p && p.data === p.mount && p.host === d.dataDir;
  }
  for (const s of ['kube-apiserver', 'kube-controller-manager', 'kube-scheduler'] as Static[]) {
    if (changed(s) && now[s]) {
      if (s === 'kube-apiserver') d.loaded['kube-apiserver'] = d.certs.apiserver.serial;
      // controller-manager and scheduler read the client certificate embedded in their kubeconfig once, at start
      // (client-go keeps CertData static; only certificates given as files are reloaded).
      if (s !== 'kube-apiserver') d.loaded[s] = d.certs[`${s.replace('kube-', '')}.conf`]?.serial ?? '';
      const v = /:(v\d+\.\d+\.\d+)$/.exec(imageOf(now[s]))?.[1];
      if (s === 'kube-apiserver' && v) d.version = v;
    }
  }
  c.components.etcd = etcdOk;
  c.components.apiserver = !!now['kube-apiserver'];
  // With an expired client certificate in memory the process runs, but the API server answers it Unauthorized.
  c.components['controller-manager'] = !!now['kube-controller-manager'] && signedIn(c, d, 'kube-controller-manager');
  c.components.scheduler = !!now['kube-scheduler'] && signedIn(c, d, 'kube-scheduler');
  d.seen = now;
  if (c.components.apiserver && c.components.etcd) {
    for (const s of STATIC) mirror(c, s, imageOf(now[s]), !!now[s]);
  }
}

/**
 * A controller-manager or scheduler whose client certificate (loaded at start)
 * has expired: the process keeps running and logs Unauthorized on every call.
 */
function signedIn(c: Cluster, d: NodeOpsData, s: 'kube-controller-manager' | 'kube-scheduler'): boolean {
  const cert = certBySerial(d, d.loaded[s] ?? '');
  const ok = !cert || cert.notAfter > c.now;
  const pod = c.get('Pod', 'kube-system', `${s}-cp-1`);
  const cr = pod ? c.runtime[pod.metadata.uid]?.containers[0] : undefined;
  const line = s === 'kube-scheduler'
    ? 'E0101 00:00:00.000000       1 reflector.go:158] "Unhandled Error" err="k8s.io/client-go/informers/factory.go:160: Failed to watch *v1.Pod: failed to list *v1.Pod: Unauthorized" logger="UnhandledError"'
    : 'E0101 00:00:00.000000       1 leaderelection.go:436] error retrieving resource lock kube-system/kube-controller-manager: Unauthorized';
  if (!ok && cr && !cr.logs.some((l) => l.includes('Unauthorized'))) cr.logs.push(`${iso(c.now)} ${line}`);
  return ok;
}

/** etcd starts on another data directory: the current store is left in its directory, the other one loaded. */
function switchStore(m: SimMachineApi, c: Cluster, d: NodeOpsData, host: string): void {
  const fs = m.rootFs;
  const s = c.snapshot();
  // What etcd leaves behind in the directory it stops on.
  const leaving: Store = { objects: s.objects, rv: s.rv, at: c.now, member: d.member, cluster: d.clusterId, peer: d.peer };
  let target: Store | null | undefined;
  let id = '';
  try {
    id = dbIdIn(fs.readFile(`${host}/member/snap/db`));
  } catch {
    id = '';
  }
  const prevId = (() => {
    try {
      return dbIdIn(fs.readFile(`${d.dataDir}/member/snap/db`));
    } catch {
      return '';
    }
  })();
  if (prevId) d.dirs[prevId] = leaving;
  if (id) target = d.dirs[id];
  if (!target) {
    // An empty directory: etcd starts a new, empty cluster, and the API server finds nothing in it.
    const fresh = `fresh-${hex(sha256(host + c.now)).slice(0, 8)}`;
    if (!fs.exists(`${host}/member/snap`)) fs.mkdir(`${host}/member/snap`, { parents: true });
    fs.writeFile(`${host}/member/snap/db`, dbMarker(fresh));
    const empty: Store = { objects: s.objects.filter((o) => o.kind === 'Namespace' && ['default', 'kube-system', 'kube-public', 'kube-node-lease'].includes(o.metadata?.name)), rv: 1, at: c.now, member: d.member, cluster: hex(sha256(fresh)).slice(0, 16) };
    target = empty;
    id = fresh;
  }
  d.dirs[id] = null;
  d.dataDir = host;
  d.member = target.member;
  d.clusterId = target.cluster;
  d.peer = target.peer;
  d.raftBase = target.raft;
  // Recorded on kubeadm 1.36 (deep/module-09/real/05, 06e): the mirror pod of etcd stays Pending until `systemctl restart kubelet`.
  if (target.raft !== undefined) d.staleMirror = true;
  // The revision keeps growing past the old one, as `etcdutl snapshot restore --bump-revision` leaves it;
  // the API server's watch caches start again from a fresh list.
  c.restore({ ...s, objects: clone(target.objects), rv: Math.max(s.rv, target.rv) + 1 });
  // The kubelets keep running: they renew their leases and report their nodes again.
  for (const n of c.nodes) {
    if (!n.power || !n.kubelet) continue;
    c.renewLease(n);
    const obj = c.get('Node', undefined, n.name);
    if (obj) c.putStatus(obj, nodeStatus(n, true, c.now));
  }
  const etcdPod = c.get('Pod', 'kube-system', 'etcd-cp-1');
  const held = etcdPod && heldPod(c, etcdPod);
  if (held) c.putStatus(etcdPod, held);
}

export function saveSnapshot(m: SimMachineApi, c: Cluster, d: NodeOpsData, file: string): Store {
  const s = c.snapshot();
  const id = hex(sha256(`snap:${file}:${c.now}:${s.rv}`)).slice(0, 12);
  const st: Store = { objects: s.objects.filter((o) => o.kind !== 'Event'), rv: s.rv, at: c.now, member: d.member, cluster: d.clusterId, peer: d.peer };
  d.snaps[id] = st;
  const fs = m.rootFs;
  const dir = file.slice(0, file.lastIndexOf('/')) || '/';
  if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
  fs.writeFile(file, snapMarker(id) + '\x00'.repeat(64));
  fs.chmod(file, 0o600);
  return st;
}

/** Restores a snapshot into a new data directory (etcdutl snapshot restore). */
/**
 * Restores a snapshot into a new data directory (etcdutl snapshot restore).
 * A restore makes a new member of a new cluster: etcdutl derives both IDs
 * from --name, --initial-cluster, --initial-advertise-peer-urls and the
 * cluster token, and without them from the defaults (name "default", peer
 * http://localhost:2380), which always give the same IDs.
 */
export function restoreSnapshot(m: SimMachineApi, d: NodeOpsData, snap: Store, dir: string, o: { name?: string; peer?: string; cluster?: string } = {}): { member: string; cluster: string; peer: string } {
  const fs = m.rootFs;
  const id = `restored-${hex(sha256(dir + snap.rv + snap.at)).slice(0, 8)}`;
  fs.mkdir(`${dir}/member/snap`, { parents: true });
  fs.mkdir(`${dir}/member/wal`, { parents: true });
  fs.writeFile(`${dir}/member/snap/db`, dbMarker(id));
  fs.writeFile(`${dir}/member/wal/0000000000000000-0000000000000000.wal`, '\x00wal');
  const peer = o.peer ?? 'http://localhost:2380';
  const plain = !o.name && !o.peer && !o.cluster;
  const member = plain ? '8e9e05c52164694d' : hex(sha256(`member:${o.name ?? 'default'}:${peer}:${o.cluster ?? ''}`)).slice(0, 16);
  const cluster = plain ? 'cdf818194e3a8c32' : hex(sha256(`cluster:${o.cluster ?? ''}:${peer}`)).slice(0, 16);
  const restored: Store = { ...clone(snap), member, cluster, peer, raft: 4 };
  d.dirs[id] = restored;
  return { member, cluster, peer };
}

// ── kubelet upgrades and certificate rotation ──

/** A kubelet of a new version (what `apt-get install kubelet=…` and `systemctl restart kubelet` do on the node). */
export function upgradeKubelet(c: Cluster, node: string, version: string): boolean {
  const n = c.node(node);
  if (!n) return false;
  n.kubeadmVersion = version;
  registerImages([version], []);
  const obj = c.get('Node', undefined, n.name);
  if (obj && c.components.apiserver && c.components.etcd) c.putStatus(obj, { ...nodeStatus(n, true, c.now), conditions: obj.status?.conditions ?? nodeStatus(n, true, c.now).conditions });
  return true;
}

/** The kubelet renews its client certificate after 70–90 % of its life, while the control plane signs (rotateCertificates). */
export function rotateKubeletCerts(m: SimMachineApi, c: Cluster, d: NodeOpsData): void {
  if (!(c.components.apiserver && c.components.etcd && c.components['controller-manager'])) return;
  for (const n of c.nodes) {
    const cur = d.certs[`kubelet-client:${n.name}`];
    if (!cur || !n.power || !n.kubelet) continue;
    const life = cur.notAfter - cur.notBefore;
    if (c.now < cur.notBefore + life * 0.8 || c.now >= cur.notAfter) continue;
    retire(d, cur);
    const next = issue(d, { name: cur.name, path: cur.path, cn: cur.cn, o: cur.o, issuer: 'ca' }, c.now);
    if (n.name === 'cp-1') writeCert(m, d, next);
  }
}

/** The machine's node state, synced with the cluster (for commands of the node). */
export function nodeCluster(m: SimMachineApi): { c: Cluster; d: NodeOpsData } | null {
  const d = nodeOps(m);
  const c = k8sState(m).cluster;
  if (!d || !c) return null;
  sync(m, c);
  rotateKubeletCerts(m, c, d);
  return { c, d };
}
