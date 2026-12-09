// The programs of a control-plane node in the simulator (module 9 of
// Kubernetes Deep Dive): kubeadm (token, certs, upgrade, version), etcdctl
// and etcdutl (members, status, snapshots, restore) and the part of openssl
// that reads a certificate. They act on the node state (state.ts) and the
// cluster of the machine; their output follows kubeadm v1.37.3, etcd 3.6
// and OpenSSL 3 as recorded on a real kubeadm cluster (deep/module-09/real/).
// The setup hook adds them to the machine of a lesson as local commands, so
// they exist only on that node.

import type { CmdContext, ShellCommand, SimMachineApi } from '../../../core/types';
import type { Cluster } from '../cluster';
import { iso, pad, parseDuration, sha256, hex, type Obj } from '../util';
import { CP_IP } from './files';
import { AUTHORITIES, DAY, kubeadmDate, LEAVES, opensslDate, serialIn, shortHuman, subject, type Cert } from './pki';
import {
  certBySerial,
  clusterConfiguration,
  createToken,
  issue,
  kubeProxyDs,
  MANIFESTS,
  nodeCluster,
  nodeOps,
  registerImages,
  restoreSnapshot,
  retire,
  saveSnapshot,
  snapIdIn,
  sync,
  writeCert,
  type NodeOpsData,
} from './state';
import { apiserverManifest, etcdManifest, kcmManifest, schedulerManifest } from './files';
import { clusterCommand } from '../trainer-cmd';
import { upgradeKubelet } from './state';

const minor = (v: string) => Number(/^v?\d+\.(\d+)/.exec(v)?.[1] ?? 0);
const vnum = (v: string) => (/^v?(\d+)\.(\d+)\.(\d+)/.exec(v) ?? []).slice(1).map(Number);
const cmpV = (a: string, b: string) => {
  const [x, y] = [vnum(a), vnum(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};

/** The newest patch release the simulated package repository has of each minor (pkgs.k8s.io on 03.12.2026). */
export const LATEST: Record<number, string> = { 35: 'v1.35.11', 36: 'v1.36.7', 37: 'v1.37.3' };
/** The etcd and CoreDNS kubeadm of each minor installs. */
const ETCD_OF: Record<number, string> = { 36: '3.6.8-0', 37: '3.7.0-0' };
const COREDNS_OF: Record<number, string> = { 36: 'v1.14.2', 37: 'v1.14.6' };

function need(ctx: CmdContext): { c: Cluster; d: NodeOpsData } | null {
  const x = nodeCluster(ctx.machine as SimMachineApi);
  if (!x) ctx.err(`${ctx.argv[0]}: this machine is not a node of a kubeadm cluster\n`);
  return x;
}

const flagOf = (args: string[], name: string): string | undefined => {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === `--${name}`) return args[i + 1];
    if (args[i].startsWith(`--${name}=`)) return args[i].slice(name.length + 3);
  }
  return undefined;
};
const hasFlag = (args: string[], ...names: string[]) => args.some((a) => names.includes(a) || names.some((n) => a.startsWith(`${n}=`) && /=(true|1)$/.test(a)));
const positional = (args: string[], withValue: string[]) => {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('-')) {
      if (!a.includes('=') && withValue.includes(a)) i++;
      continue;
    }
    out.push(a);
  }
  return out;
};

// ── kubeadm ──

const KUBEADM_HELP = `

    ┌──────────────────────────────────────────────────────────┐
    │ KUBEADM                                                  │
    │ Easily bootstrap a secure Kubernetes cluster             │
    │                                                          │
    │ Please give us feedback at:                              │
    │ https://github.com/kubernetes/kubeadm/issues             │
    └──────────────────────────────────────────────────────────┘

Usage:
  kubeadm [command]

Available Commands:
  certs       Commands related to handling Kubernetes certificates
  completion  Output shell completion code for the specified shell (bash or zsh)
  config      Manage configuration for a kubeadm cluster persisted in a ConfigMap in the cluster
  help        Help about any command
  init        Run this command in order to set up the Kubernetes control plane
  join        Run this on any machine you wish to join an existing cluster
  kubeconfig  Kubeconfig file utilities
  reset       Performs a best effort revert of changes made to this host by 'kubeadm init' or 'kubeadm join'
  token       Manage bootstrap tokens
  upgrade     Upgrade your cluster smoothly to a newer version with this command
  version     Print the version of kubeadm

Flags:
  -h, --help                     help for kubeadm
      --rootfs string            The path to the 'real' host root filesystem. This will cause kubeadm to chroot into the provided path.

Use "kubeadm [command] --help" for more information about a command.
`;

const TOKEN_ID = /^[a-z0-9]{6}$/;
const TOKEN = /^([a-z0-9]{6})\.([a-z0-9]{16})$/;

function newToken(seed: string): string {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const h = hex(sha256(seed));
  const pick = (from: number, n: number) => Array.from({ length: n }, (_, i) => abc[parseInt(h.slice((from + i) * 2, (from + i) * 2 + 2), 16) % 36]).join('');
  return `${pick(0, 6)}.${pick(6, 16)}`;
}

const unb64 = (s: string) => (typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString());
const caHash = (d: NodeOpsData) => `sha256:${hex(sha256(`ca-spki:${d.certs.ca.serial}`))}`;

/** Columns separated by three spaces, each at least `min` wide (kubeadm's tabwriter). */
function table(rows: string[][], min: number[]): string {
  const w = rows[0].map((_, i) => Math.max(min[i] ?? 0, ...rows.map((r) => (r[i] ?? '').length)));
  return rows.map((r) => r.map((x, i) => (i === r.length - 1 ? x : x.padEnd(w[i] + 3))).join('')).join('\n') + '\n';
}

function tokenRows(c: Cluster): string[][] {
  return c
    .list('Secret', 'kube-system')
    .filter((s) => s.type === 'bootstrap.kubernetes.io/token')
    .map((s) => {
      const data = Object.fromEntries(Object.entries((s.data ?? {}) as Obj).map(([k, v]) => [k, unb64(String(v))]));
      const exp = data.expiration ? Date.parse(data.expiration) : NaN;
      const usages = ['authentication', 'signing'].filter((u) => data[`usage-bootstrap-${u}`] === 'true').join(',');
      return [`${data['token-id']}.${data['token-secret']}`, Number.isNaN(exp) ? '<forever>' : shortHuman(exp - c.now - 1000), Number.isNaN(exp) ? '<never>' : data.expiration, usages, data.description ?? '<none>', data['auth-extra-groups'] ?? ''];
    });
}

function kubeadmToken(ctx: CmdContext, c: Cluster, d: NodeOpsData, args: string[]): number {
  const sub = args[0];
  if (sub === 'list') {
    const rows = tokenRows(c);
    // kubeadm sizes TTL and DESCRIPTION for their longest possible values (<forever>, the description of kubeadm init's token).
    if (rows.length) ctx.out(table([['TOKEN', 'TTL', 'EXPIRES', 'USAGES', 'DESCRIPTION', 'EXTRA GROUPS'], ...rows], [0, 9, 0, 0, 56, 0]));
    return 0;
  }
  if (sub === 'create') {
    const given = positional(args.slice(1), ['--ttl', '--description', '--usages', '--groups', '--config', '--kubeconfig'])[0];
    if (given && !TOKEN.test(given)) {
      ctx.err(`token "${given}" was not of form "\\\\A([a-z0-9]{6})\\\\.([a-z0-9]{16})\\\\z"\nTo see the stack trace of this error execute with --v=5 or higher\n`);
      return 1;
    }
    const ttlText = flagOf(args, 'ttl') ?? '24h0m0s';
    const ttl = ttlText === '0' ? 0 : parseDuration(ttlText);
    if (Number.isNaN(ttl)) {
      ctx.err(`invalid argument "${ttlText}" for "--ttl" flag: time: invalid duration "${ttlText}"\n`);
      return 1;
    }
    const token = given ?? newToken(`${c.now}:${c.rv}:${d.issued++}`);
    createToken(c, token, ttl, flagOf(args, 'description'));
    if (hasFlag(args, '--print-join-command')) ctx.out(`kubeadm join ${CP_IP}:6443 --token ${token} --discovery-token-ca-cert-hash ${caHash(d)} \n`);
    else ctx.out(`${token}\n`);
    return 0;
  }
  if (sub === 'delete') {
    for (const t of args.slice(1).filter((a) => !a.startsWith('-'))) {
      const id = TOKEN.exec(t)?.[1] ?? (TOKEN_ID.test(t) ? t : '');
      if (!id) {
        ctx.err(`given token didn't match pattern "^(?P<token_id>[a-z0-9]{6})$" or "^([a-z0-9]{6})\\\\.([a-z0-9]{16})$"\nTo see the stack trace of this error execute with --v=5 or higher\n`);
        return 1;
      }
      if (!c.get('Secret', 'kube-system', `bootstrap-token-${id}`)) {
        ctx.err(`failed to delete bootstrap token with ID "${id}": secrets "bootstrap-token-${id}" not found\nTo see the stack trace of this error execute with --v=5 or higher\n`);
        return 1;
      }
      c.delete('Secret', 'kube-system', `bootstrap-token-${id}`);
      ctx.out(`bootstrap token "${id}" deleted\n`);
    }
    return 0;
  }
  if (sub === 'generate') {
    ctx.out(`${newToken(`gen:${c.now}:${d.issued++}`)}\n`);
    return 0;
  }
  ctx.err('Error: unknown command for "kubeadm token"\nRun \'kubeadm token --help\' for usage.\n');
  return 1;
}

function checkExpiration(ctx: CmdContext, c: Cluster, d: NodeOpsData): number {
  ctx.out(`[check-expiration] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[check-expiration] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n\n`);
  const fileCert = (name: string): Cert | undefined => {
    const want = d.certs[name];
    if (!want) return undefined;
    // kubeadm reads the files: a hand-copied older file shows its own date.
    try {
      const text = (ctx.machine as SimMachineApi).rootFs.readFile(want.path);
      return certBySerial(d, serialIn(want.path.endsWith('.conf') ? (/client-certificate-data: (\S+)/.exec(text)?.[1] ?? '') : text)) ?? want;
    } catch {
      return undefined;
    }
  };
  const rows = LEAVES.map((l) => {
    const x = fileCert(l.name);
    return x ? [l.name, kubeadmDate(x.notAfter), shortHuman(x.notAfter - c.now), l.issuer, 'no'] : [l.name, '', '', l.issuer, 'no'];
  });
  // kubeadm's tabwriter pads every cell, the last one too ("no" and six spaces).
  const trail = (rs: string[][]) => rs.map((r, i) => (i === 0 ? r : [...r.slice(0, -1), r[r.length - 1].padEnd(8)]));
  ctx.out(table(trail([['CERTIFICATE', 'EXPIRES', 'RESIDUAL TIME', 'CERTIFICATE AUTHORITY', 'EXTERNALLY MANAGED'], ...rows]), []));
  ctx.out('\n');
  ctx.out(table(trail([['CERTIFICATE AUTHORITY', 'EXPIRES', 'RESIDUAL TIME', 'EXTERNALLY MANAGED'], ...AUTHORITIES.map((a) => [a.name, kubeadmDate(d.certs[a.name].notAfter), shortHuman(d.certs[a.name].notAfter - c.now), 'no'])]), []));
  return 0;
}

/** Renews leaf certificates (kubeadm certs renew, and the renewal of kubeadm upgrade apply). */
function renew(m: SimMachineApi, c: Cluster, d: NodeOpsData, names: string[]): void {
  for (const n of names) {
    const spec = LEAVES.find((l) => l.name === n)!;
    retire(d, d.certs[n]);
    writeCert(m, d, issue(d, spec, c.now));
  }
}

function kubeadmCerts(ctx: CmdContext, c: Cluster, d: NodeOpsData, args: string[]): number {
  const m = ctx.machine as SimMachineApi;
  if (args[0] === 'check-expiration') return checkExpiration(ctx, c, d);
  if (args[0] === 'renew') {
    const what = args[1];
    const names = what === 'all' ? LEAVES.map((l) => l.name) : LEAVES.some((l) => l.name === what) ? [what!] : [];
    if (!names.length) {
      ctx.err(`${what ? `unknown command "${what}" for "kubeadm certs renew"` : 'missing subcommand; "renew" is not meant to be run on its own'}\nTo see the stack trace of this error execute with --v=5 or higher\n`);
      return 1;
    }
    ctx.out(`[renew] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[renew] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n\n`);
    renew(m, c, d, names);
    const say = (n: string) => (n.endsWith('.conf') ? `certificate embedded in the kubeconfig file for ${n === 'admin.conf' ? 'the admin to use and for kubeadm itself' : n === 'super-admin.conf' ? 'the super-admin' : n === 'controller-manager.conf' ? 'the controller manager to use' : 'the scheduler manager to use'} renewed` : `certificate ${n === 'apiserver' ? 'for serving the Kubernetes API' : n === 'apiserver-etcd-client' ? 'the apiserver uses to access etcd' : n === 'apiserver-kubelet-client' ? 'for the API server to connect to kubelet' : n === 'etcd-healthcheck-client' ? 'for liveness probes to healthcheck etcd' : n === 'etcd-peer' ? 'for etcd nodes to communicate with each other' : n === 'etcd-server' ? 'for serving etcd' : 'for the front proxy client'} renewed`);
    for (const n of names) ctx.out(`${say(n)}\n`);
    if (names.length > 1) ctx.out(`\nDone renewing certificates. You must restart the kube-apiserver, kube-controller-manager, kube-scheduler and etcd, so that they can use the new certificates.\n`);
    return 0;
  }
  ctx.err('Error: unknown command for "kubeadm certs"\nRun \'kubeadm certs --help\' for usage.\n');
  return 1;
}

function upgradePlan(ctx: CmdContext, c: Cluster, d: NodeOpsData): number {
  const cur = d.version;
  const next = LATEST[minor(d.kubeadm)];
  ctx.out(`[preflight] Running pre-flight checks.\n[upgrade/config] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[upgrade/config] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n[upgrade] Running cluster health checks\n[upgrade] Fetching available versions to upgrade to\n[upgrade/versions] Cluster version: ${cur.slice(1)}\n[upgrade/versions] kubeadm version: ${d.kubeadm}\n[upgrade/versions] Target version: ${next}\n[upgrade/versions] Latest version in the v1.${minor(cur)} series: ${LATEST[minor(cur)]}\n\n`);
  if (cmpV(next, cur) <= 0) {
    ctx.out('Awesome, you\'re up-to-date! Enjoy!\n');
    return 0;
  }
  const kubelets = c.nodes.map((n) => [n.name, n.kubeadmVersion ?? cur, next]);
  ctx.out(`Components that must be upgraded manually after you have upgraded the control plane with 'kubeadm upgrade apply':\n`);
  ctx.out(pad([['COMPONENT', 'NODE', 'CURRENT', 'TARGET'], ...kubelets.map((k) => ['kubelet', ...k])]));
  ctx.out(`\nUpgrade to the latest stable version:\n\n`);
  const etcdNow = d.etcd;
  const rows = [
    ['kube-apiserver', 'cp-1', cur, next],
    ['kube-controller-manager', 'cp-1', cur, next],
    ['kube-scheduler', 'cp-1', cur, next],
    ['kube-proxy', '', cur.slice(1), next],
    ['CoreDNS', '', COREDNS_OF[minor(cur)] ?? 'v1.14.2', COREDNS_OF[minor(next)] ?? 'v1.14.6'],
    ['etcd', 'cp-1', etcdNow, ETCD_OF[minor(next)] ?? etcdNow],
  ];
  // kubeadm 1.37 pads the NODE column to the longest node name (recorded: deep/module-09/real/06a).
  const wide = Math.max(4, ...c.nodes.map((n) => n.name.length));
  ctx.out(pad([['COMPONENT', 'NODE'.padEnd(wide), 'CURRENT', 'TARGET'], ...rows.map((r) => [r[0], r[1].padEnd(wide), r[2], r[3]])]));
  ctx.out(`\nYou can now apply the upgrade by executing the following command:\n\n\tkubeadm upgrade apply ${next}\n\n_____________________________________________________________________\n\n\nThe table below shows the current state of component configs as understood by this version of kubeadm.\nConfigs that have a "yes" mark in the "MANUAL UPGRADE REQUIRED" column require manual config upgrade or\nresetting to kubeadm defaults before a successful upgrade can be performed. The version to manually\nupgrade to is denoted in the "PREFERRED VERSION" column.\n\n`);
  ctx.out(pad([['API GROUP', 'CURRENT VERSION', 'PREFERRED VERSION', 'MANUAL UPGRADE REQUIRED'], ['kubeproxy.config.k8s.io', 'v1alpha1', 'v1alpha1', 'no'], ['kubelet.config.k8s.io', 'v1beta1', 'v1beta1', 'no']]));
  ctx.out('_____________________________________________________________________\n\n');
  return 0;
}

function upgradeApply(ctx: CmdContext, c: Cluster, d: NodeOpsData, args: string[]): number {
  const m = ctx.machine as SimMachineApi;
  const target = positional(args, ['--config', '--kubeconfig'])[0];
  if (!target) {
    ctx.err('[upgrade] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\nmissing one or more required arguments. Required arguments: [version]\nTo see the stack trace of this error execute with --v=5 or higher\n');
    return 1;
  }
  const v = target.startsWith('v') ? target : `v${target}`;
  const pre = `[upgrade] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[upgrade] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n[upgrade/preflight] Running preflight checks\n[upgrade] Running cluster health checks\n[upgrade/preflight] You have chosen to upgrade the cluster version to "${v}"\n[upgrade/versions] Cluster version: ${d.version}\n[upgrade/versions] kubeadm version: ${d.kubeadm}\n`;
  // kubeadm collects every fatal error of the version check (recorded: deep/module-09/real/06a).
  const fatal: string[] = [];
  if (minor(v) - minor(d.version) > 1) fatal.push(`Specified version to upgrade to "${v}" is too high; kubeadm can upgrade only 1 minor version at a time`);
  if (minor(v) > minor(d.kubeadm)) fatal.push(`Specified version to upgrade to "${v}" is at least one minor release higher than the kubeadm minor release (${minor(v)} > ${minor(d.kubeadm)}). Such an upgrade is not supported`);
  else if (cmpV(v, d.kubeadm) > 0) fatal.push(`Specified version to upgrade to "${v}" is higher than the kubeadm version "${d.kubeadm}". Upgrade kubeadm first using the tool you used to install kubeadm`);
  const tooOld = c.nodes.filter((n) => minor(v) - minor(n.kubeadmVersion ?? d.version) > 3);
  if (tooOld.length) fatal.push(`There are kubelets in this cluster that are too old that have these versions [${tooOld.map((n) => n.kubeadmVersion).join(' ')}]`);
  if (fatal.length) {
    ctx.out(pre);
    ctx.err(`error: error execution phase preflight: the version argument is invalid due to these fatal errors:\n\n${fatal.map((f) => `\t- ${f}\n`).join('')}\nPlease fix the misalignments highlighted above and try upgrading again\nTo see the stack trace of this error execute with --v=5 or higher\n`);
    return 1;
  }
  if (!hasFlag(args, '-y', '--yes', '-f', '--force')) {
    ctx.out(`${pre}[upgrade] Are you sure you want to proceed? [y/N]: `);
    ctx.err('\nwon\'t proceed; the user didn\'t answer (Y|y) in order to continue\nTo see the stack trace of this error execute with --v=5 or higher\n');
    return 1;
  }
  ctx.out(pre);
  ctx.out(`[upgrade/preflight] Pulling images required for setting up a Kubernetes cluster\n[upgrade/preflight] This might take a minute or two, depending on the speed of your internet connection\n[upgrade/preflight] You can also perform this action beforehand using 'kubeadm config images pull'\n[upgrade/control-plane] Upgrading your static Pod-hosted control plane to version "${v}" (timeout: 5m0s)...\n`);
  registerImages([v], [ETCD_OF[minor(v)] ?? d.etcd]);
  // Renew the certificates (the default --certificate-renewal=true), then roll the static pods one by one.
  renew(m, c, d, LEAVES.map((l) => l.name));
  const fs = m.rootFs;
  const stamp = iso(c.now).replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const at = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}-${stamp.slice(9, 11)}-${stamp.slice(11, 13)}-${stamp.slice(13, 15)}`;
  const backup = `/etc/kubernetes/tmp/kubeadm-backup-manifests-${at}`;
  fs.mkdir(backup, { parents: true });
  ctx.out(`[upgrade/staticpods] Writing new Static Pod manifests to "/etc/kubernetes/tmp/kubeadm-upgraded-manifests${String(c.now % 1e10).padStart(10, '1')}"\n`);
  // kubeadm writes every manifest from the kubeadm-config ConfigMap. etcd gets a new manifest when its version
  // changes, with the data directory of the ConfigMap: a restore into another directory that was only edited into
  // etcd.yaml is dropped, and etcd starts on the old data (recorded: deep/module-09/real/05e).
  const cm = c.get('ConfigMap', 'kube-system', 'kubeadm-config');
  const dataDir = /dataDir:\s*(\S+)/.exec(String(cm?.data?.ClusterConfiguration ?? ''))?.[1] ?? '/var/lib/etcd';
  const etcd = ETCD_OF[minor(v)] ?? d.etcd;
  const renewing = (names: string[]) => names.map((n) => `[upgrade/staticpods] Renewing ${n} certificate\n`).join('');
  const move = (name: string) => `[upgrade/staticpods] Moving new manifest to "/etc/kubernetes/manifests/${name}.yaml" and backing up old manifest to "${backup}/${name}.yaml"\n[upgrade/staticpods] Waiting for the kubelet to restart the component\n[upgrade/staticpods] This can take up to 5m0s\n[apiclient] Found 1 Pods for label selector component=${name}\n[upgrade/staticpods] Component "${name}" upgraded successfully!\n`;
  const keep = (name: string) => {
    try {
      fs.writeFile(`${backup}/${name}.yaml`, fs.readFile(`${MANIFESTS}/${name}.yaml`));
    } catch {
      /* missing manifest */
    }
  };
  if (etcd !== d.etcd) {
    keep('etcd');
    fs.writeFile(`${MANIFESTS}/etcd.yaml`, etcdManifest(`registry.k8s.io/etcd:${etcd}`, dataDir, dataDir));
    fs.chmod(`${MANIFESTS}/etcd.yaml`, 0o600);
    d.etcd = etcd;
    sync(m, c);
    ctx.out(`[upgrade/staticpods] Preparing for "etcd" upgrade\n${renewing(['etcd-server', 'etcd-peer', 'etcd-healthcheck-client'])}${move('etcd')}[upgrade/etcd] Waiting for etcd to become available\n`);
  }
  const certsOf: Record<string, string[]> = {
    'kube-apiserver': ['apiserver', 'apiserver-kubelet-client', 'front-proxy-client', 'apiserver-etcd-client'],
    'kube-controller-manager': ['controller-manager.conf'],
    'kube-scheduler': ['scheduler.conf'],
  };
  for (const [name, make] of [['kube-apiserver', apiserverManifest], ['kube-controller-manager', kcmManifest], ['kube-scheduler', schedulerManifest]] as const) {
    keep(name);
    fs.writeFile(`${MANIFESTS}/${name}.yaml`, make(v));
    fs.chmod(`${MANIFESTS}/${name}.yaml`, 0o600);
    ctx.out(`[upgrade/staticpods] Preparing for "${name}" upgrade\n${renewing(certsOf[name])}${move(name)}`);
  }
  c.advance(3000);
  const ds = kubeProxyDs(v);
  c.apply(ds, { namespace: 'kube-system' });
  const cm2 = c.get('ConfigMap', 'kube-system', 'kubeadm-config');
  if (cm2) c.put({ ...cm2, data: { ...cm2.data, ClusterConfiguration: clusterConfiguration(v, dataDir) } });
  d.version = v;
  ctx.out(`[upgrade/control-plane] The control plane instance for this node was successfully upgraded!\n[upload-config] Storing the configuration used in ConfigMap "kubeadm-config" in the "kube-system" Namespace\n[kubelet] Creating a ConfigMap "kubelet-config" in namespace kube-system with the configuration for the kubelets in the cluster\n[upgrade/kubeconfig] The kubeconfig files for this node were successfully upgraded!\n[upgrade] Backing up kubelet config file to /etc/kubernetes/tmp/kubeadm-kubelet-config-${at}/config.yaml\n[kubelet-start] Writing kubelet configuration to file "/var/lib/kubelet/config.yaml"\n[upgrade/kubelet-config] The kubelet configuration for this node was successfully upgraded!\n[upgrade/bootstrap-token] Configuring bootstrap token and cluster-info RBAC rules\n[bootstrap-token] Configured RBAC rules to allow Node Bootstrap tokens to get nodes\n[bootstrap-token] Configured RBAC rules to allow Node Bootstrap tokens to post CSRs in order for nodes to get long term certificate credentials\n[bootstrap-token] Configured RBAC rules to allow the csrapprover controller automatically approve CSRs from a Node Bootstrap Token\n[bootstrap-token] Configured RBAC rules to allow certificate rotation for all node client certificates in the cluster\n[bootstrap-token] Configured RBAC rules to allow the API server kubelet client certificate to access the kubelet API\n[addons] Applied essential addon: CoreDNS\n[addons] Applied essential addon: kube-proxy\n\n[upgrade] SUCCESS! A control plane node of your cluster was upgraded to "${v}".\n\n[upgrade] Now please proceed with upgrading the rest of the nodes by following the right order.\n`);
  return 0;
}

export const kubeadmCommand: ShellCommand = {
  name: 'kubeadm',
  summary: { ru: 'kubeadm на управляющем узле: токены, сертификаты, обновление кластера', en: 'kubeadm on the control-plane node: tokens, certificates, cluster upgrade' },
  help: KUBEADM_HELP,
  handlesHelp: true,
  complete: (args) => (args.length <= 1 ? ['certs', 'token', 'upgrade', 'version'] : args[0] === 'token' ? ['create', 'delete', 'generate', 'list'] : args[0] === 'certs' ? ['check-expiration', 'renew'] : args[0] === 'upgrade' ? ['apply', 'node', 'plan'] : []),
  run(ctx) {
    const args = ctx.argv.slice(1);
    if (!args.length || args.includes('--help') || args.includes('-h') || args[0] === 'help') {
      ctx.out(KUBEADM_HELP);
      return 0;
    }
    const x = need(ctx);
    if (!x) return 1;
    const { c, d } = x;
    if (args[0] === 'version') {
      const short = flagOf(args, 'output') === 'short' || (args.includes('-o') && args[args.indexOf('-o') + 1] === 'short') || args.includes('-oshort');
      ctx.out(short ? `${d.kubeadm}\n` : `kubeadm version: &version.Info{Major:"1", Minor:"${minor(d.kubeadm)}", EmulationMajor:"", EmulationMinor:"", MinCompatibilityMajor:"", MinCompatibilityMinor:"", GitVersion:"${d.kubeadm}", GitTreeState:"clean", GoVersion:"go1.25.4", Compiler:"gc", Platform:"linux/amd64"}\n`);
      return 0;
    }
    if (ctx.user.uid !== 0 && ['upgrade', 'certs'].includes(args[0])) {
      ctx.err(`open /etc/kubernetes/admin.conf: permission denied\nTo see the stack trace of this error execute with --v=5 or higher\n`);
      return 1;
    }
    try {
      if (args[0] === 'token') return kubeadmToken(ctx, c, d, args.slice(1));
      if (args[0] === 'certs') return kubeadmCerts(ctx, c, d, args.slice(1));
      if (args[0] === 'upgrade') {
        c.reachable();
        if (args[1] === 'plan') return upgradePlan(ctx, c, d);
        if (args[1] === 'apply') return upgradeApply(ctx, c, d, args.slice(2));
        if (args[1] === 'node') {
          ctx.out(`[upgrade] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[upgrade] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n[upgrade/preflight] Running pre-flight checks\n[upgrade/preflight] Skipping prepull. Not a control plane node.\n[upgrade/control-plane] Skipping phase. Not a control plane node.\n[upgrade/kubeconfig] Skipping phase. Not a control plane node.\n[upgrade/kubelet-config] The kubelet configuration for this node was successfully upgraded!\n[upgrade/addon] Skipping the addon/coredns phase. Not a control plane node.\n[upgrade/addon] Skipping the addon/kube-proxy phase. Not a control plane node.\n`);
          return 0;
        }
      }
    } catch (e) {
      ctx.err(`${(e as Error).message}\n`);
      return 1;
    }
    ctx.err(`Error: unknown command "${args[0]}" for "kubeadm"\nRun 'kubeadm --help' for usage.\n`);
    return 1;
  },
};

// ── etcdctl and etcdutl ──
// Output as recorded from etcd 3.6.8 on a kubeadm cluster (deep/module-09/real/05-etcd-snapshot-restore.txt).

const ETCD_PKI = '/etc/kubernetes/pki/etcd';
const etcdVersion = (d: NodeOpsData) => d.etcd.replace(/-0$/, '');

/** etcd's table (olekukonko/tablewriter as etcdctl configures it): centred headers, right-aligned cells. */
function etcdTable(head: string[], rows: string[][]): string {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const line = '+' + w.map((n) => '-'.repeat(n + 2)).join('+') + '+';
  const centre = (s: string, n: number) => {
    const left = Math.ceil((n - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(n - s.length - left);
  };
  const out = [line, '|' + head.map((h, i) => ` ${centre(h, w[i])} `).join('|') + '|', line, ...rows.map((r) => '|' + r.map((x, i) => ` ${x.padStart(w[i])} `).join('|') + '|'), line];
  return out.join('\n') + '\n';
}

const humanBytes = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} kB`);
const dbSize = (objects: number) => 2_000_000 + objects * 1_500;
const totalKeys = (objects: Obj[]) => objects.length + 9;
const crc = (s: string) => hex(sha256(s)).slice(0, 8);
const jsonTs = (ms: number, us = 271552) => iso(ms).replace('Z', `.${String(us).padStart(6, '0')}Z`);

const METHOD: Record<string, string> = { member: '/etcdserverpb.Cluster/MemberList', endpoint: '/etcdserverpb.Maintenance/Status', snapshot: '/etcdserverpb.Maintenance/Snapshot', get: '/etcdserverpb.KV/Range', put: '/etcdserverpb.KV/Put' };

/** Why etcdctl cannot talk to the etcd of cp-1 with these flags, as the gRPC client reports it, or null. */
function etcdRefusal(ctx: CmdContext, args: string[]): { reason: string } | { missing: string } | null {
  const eps = flagOf(args, 'endpoints') ?? '127.0.0.1:2379';
  const ep = eps.split(',')[0];
  const cacert = flagOf(args, 'cacert');
  const cert = flagOf(args, 'cert');
  const key = flagOf(args, 'key');
  const fs = (ctx.machine as SimMachineApi).rootFs;
  for (const p of [cacert, cert, key]) if (p && !fs.exists(p)) return { missing: p };
  // etcd serves only TLS: a plain-text client reads a TLS record where it expects the HTTP/2 preface.
  if (!/^https:\/\//.test(ep)) return { reason: 'error reading server preface: EOF' };
  if (cacert !== `${ETCD_PKI}/ca.crt`) return { reason: 'transport: authentication handshake failed: tls: failed to verify certificate: x509: certificate signed by unknown authority' };
  // etcd asks for a client certificate of its own CA (--client-cert-auth=true).
  const good = !!cert && /\/etc\/kubernetes\/pki\/(etcd\/(server|peer|healthcheck-client)|apiserver-etcd-client)\.crt$/.test(cert) && key === cert.replace(/\.crt$/, '.key');
  if (!good) return { reason: 'transport: authentication handshake failed: remote error: tls: certificate required' };
  return null;
}

const SNAPSHOT_HELP = `NAME:
  snapshot - Manages etcd node snapshots

USAGE:
  etcdctl snapshot <subcommand> [flags]

API VERSION:
  3.6

Examples:
  # Save snapshot to a given file
  etcdctl snapshot save /backup/etcd-snapshot.db

  # Get snapshot from given address with certificates
  etcdctl --endpoints=https://127.0.0.1:2379 --cacert=/etc/etcd/ca.crt --cert=/etc/etcd/etcd.crt --key=/etc/etcd/etcd.key snapshot save /backup/etcd-snapshot.db

COMMANDS:
  save	Stores an etcd node backend snapshot to a given file

OPTIONS:
  -h, --help[=false]	help for snapshot

`;

export const etcdctlCommand: ShellCommand = {
  name: 'etcdctl',
  summary: { ru: 'клиент etcd: участники, состояние, снимок', en: 'the etcd client: members, status, snapshot' },
  help: 'NAME:\n\tetcdctl - A simple command line client for etcd3.\n\nUSAGE:\n\tetcdctl [flags]\n\nVERSION:\n\t3.6.8\n\nAPI VERSION:\n\t3.6\n\nCOMMANDS:\n\tendpoint health\tChecks the healthiness of endpoints specified in `--endpoints` flag\n\tendpoint status\tPrints out the status of endpoints specified in `--endpoints` flag\n\tget\t\t\tGets the key or a range of keys\n\tmember list\t\tLists all members in the cluster\n\tsnapshot save\t\tStores an etcd node backend snapshot to a given file\n\tversion\t\t\tPrints the version of etcdctl\n\nOPTIONS:\n      --cacert=""\t\t\t\tverify certificates of TLS-enabled secure servers using this CA bundle\n      --cert=""\t\t\t\t\tidentify secure client using this TLS certificate file\n      --endpoints=[127.0.0.1:2379]\t\tgRPC endpoints\n      --key=""\t\t\t\t\tidentify secure client using this TLS key file\n  -w, --write-out="simple"\t\t\tset the output format (fields, json, protobuf, simple, table)\n',
  handlesHelp: true,
  run(ctx) {
    // etcdctl takes every global flag from an ETCDCTL_<FLAG> variable too; a flag on the line wins.
    const fromEnv = ['endpoints', 'cacert', 'cert', 'key'].filter((k) => flagOf(ctx.argv, k) === undefined && ctx.env?.[`ETCDCTL_${k.toUpperCase()}`]).map((k) => `--${k}=${ctx.env[`ETCDCTL_${k.toUpperCase()}`]}`);
    const args = [...fromEnv, ...ctx.argv.slice(1)];
    const x = need(ctx);
    if (!x) return 1;
    const { c, d } = x;
    const words = positional(args, ['--endpoints', '--cacert', '--cert', '--key', '-w', '--write-out', '--command-timeout', '--dial-timeout', '--limit']);
    const out = flagOf(args, 'write-out') ?? (args.includes('-w') ? args[args.indexOf('-w') + 1] : undefined) ?? 'simple';
    if (!words.length || args.includes('--help') || args.includes('-h')) {
      ctx.out(this.help as string);
      return 0;
    }
    if (words[0] === 'version') {
      ctx.out(`etcdctl version: ${etcdVersion(d)}\nAPI version: 3.6\n`);
      return 0;
    }
    // etcd 3.6 moved snapshot status and restore to etcdutl: etcdctl prints its help.
    if (words[0] === 'snapshot' && words[1] !== 'save') {
      ctx.out(SNAPSHOT_HELP);
      return 0;
    }
    const ep = (flagOf(args, 'endpoints') ?? '127.0.0.1:2379').split(',')[0];
    const refusal = etcdRefusal(ctx, args);
    const t = c.now;
    const fail = (reason: string) => {
      ctx.err(`{"level":"warn","ts":"${jsonTs(t + 5000, 667283)}","logger":"etcd-client","caller":"v3@v3.6.8/retry_interceptor.go:65","msg":"retrying of unary invoker failed","target":"etcd-endpoints://0xc0002fa5a0/${ep.replace(/^https?:\/\//, '')}","method":"${METHOD[words[0]] ?? METHOD.get}","attempt":0,"error":"rpc error: code = DeadlineExceeded desc = latest balancer error: connection error: desc = \\"${reason.replace(/"/g, '\\\\\\"')}\\""}\nError: context deadline exceeded\n`);
      return 1;
    };
    if (refusal && 'missing' in refusal) {
      ctx.err(`Error: open ${refusal.missing}: no such file or directory\n`);
      return 1;
    }
    if (refusal) return fail(refusal.reason);
    if (!c.components.etcd) return fail('transport: Error while dialing: dial tcp 127.0.0.1:2379: connect: connection refused');
    const peer = d.peer ?? `https://${CP_IP}:2380`;
    const client = `https://${CP_IP}:2379`;
    const objects = c.all();
    // A restored member starts a new raft log; the original one has been counting since kubeadm init.
    const raft = d.raftBase ?? 2000 + (c.rv % 1000);
    if (words[0] === 'member' && words[1] === 'list') {
      const row = [d.member, 'started', 'cp-1', peer, client, 'false'];
      ctx.out(out === 'table' ? etcdTable(['ID', 'STATUS', 'NAME', 'PEER ADDRS', 'CLIENT ADDRS', 'IS LEARNER'], [row]) : `${row.join(', ')}\n`);
      return 0;
    }
    if (words[0] === 'endpoint' && words[1] === 'status') {
      const size = dbSize(objects.length);
      const inUse = Math.round(size * 0.58);
      const row = [ep, d.member, etcdVersion(d), '3.6.0', humanBytes(size), humanBytes(inUse), `${Math.round((1 - inUse / size) * 100)}%`, '2.1 GB', 'true', 'false', d.raftBase !== undefined ? '2' : '3', String(raft), String(raft), '', '', 'false'];
      ctx.out(
        out === 'table'
          ? etcdTable(['ENDPOINT', 'ID', 'VERSION', 'STORAGE VERSION', 'DB SIZE', 'IN USE', 'PERCENTAGE NOT IN USE', 'QUOTA', 'IS LEADER', 'IS LEARNER', 'RAFT TERM', 'RAFT INDEX', 'RAFT APPLIED INDEX', 'ERRORS', 'DOWNGRADE TARGET VERSION', 'DOWNGRADE ENABLED'], [row])
          : `${[row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11], row[12], row[13], row[14], row[15]].join(', ')}\n`,
      );
      return 0;
    }
    if (words[0] === 'endpoint' && words[1] === 'health') {
      ctx.out(out === 'table' ? etcdTable(['ENDPOINT', 'HEALTH', 'TOOK', 'ERROR'], [[ep, 'true', '11.858701ms', '']]) : `${ep} is healthy: successfully committed proposal: took = 11.333334ms\n`);
      return 0;
    }
    if (words[0] === 'get') {
      const prefix = words[1] ?? '';
      const limit = Number(flagOf(args, 'limit') ?? 0);
      let keys = objects.map((o) => etcdKey(o)).filter((k) => (args.includes('--prefix') ? k.startsWith(prefix) : k === prefix)).sort();
      if (limit > 0) keys = keys.slice(0, limit);
      if (args.includes('--keys-only')) ctx.out(keys.map((k) => `${k}\n\n`).join(''));
      else ctx.out(keys.map((k) => `${k}\nk8s\x00\n\x02v1\x12\x04...\n`).join(''));
      return 0;
    }
    if (words[0] === 'snapshot' && words[1] === 'save') {
      const file = words[2];
      if (!file) {
        ctx.err('Error: snapshot save expects one argument\n');
        return 1;
      }
      const fs = (ctx.machine as SimMachineApi).rootFs;
      const abs = file.startsWith('/') ? file : `${ctx.cwd.replace(/\/$/, '')}/${file}`;
      const dir = abs.slice(0, abs.lastIndexOf('/')) || '/';
      if (!fs.exists(dir)) {
        ctx.err(`{"level":"info","ts":"${jsonTs(t)}","caller":"snapshot/v3_snapshot.go:83","msg":"created temporary db file","path":"${file}.part"}\nError: could not open ${file}.part (open ${file}.part: no such file or directory)\n`);
        return 1;
      }
      const st = saveSnapshot(ctx.machine as SimMachineApi, c, d, abs);
      const size = humanBytes(dbSize(st.objects.length));
      ctx.out(`{"level":"info","ts":"${jsonTs(t, 271552)}","caller":"snapshot/v3_snapshot.go:83","msg":"created temporary db file","path":"${file}.part"}\n{"level":"info","ts":"${jsonTs(t, 279155)}","logger":"client","caller":"v3@v3.6.8/maintenance.go:236","msg":"opened snapshot stream; downloading"}\n{"level":"info","ts":"${jsonTs(t, 286107)}","caller":"snapshot/v3_snapshot.go:96","msg":"fetching snapshot","endpoint":"${ep}"}\n{"level":"info","ts":"${jsonTs(t, 330946)}","logger":"client","caller":"v3@v3.6.8/maintenance.go:302","msg":"completed snapshot read; closing"}\n{"level":"info","ts":"${jsonTs(t, 340592)}","caller":"snapshot/v3_snapshot.go:111","msg":"fetched snapshot","endpoint":"${ep}","size":"${size}","took":"68.932604ms","etcd-version":"3.6.0"}\n{"level":"info","ts":"${jsonTs(t, 340713)}","caller":"snapshot/v3_snapshot.go:121","msg":"saved","path":"${file}"}\nSnapshot saved at ${file}\nServer version 3.6.0\n`);
      return 0;
    }
    ctx.err(`Error: unknown command "${words.join(' ')}" for "etcdctl"\nRun 'etcdctl --help' for usage.\n`);
    return 1;
  },
};

function etcdKey(o: Obj): string {
  const ns = o.metadata?.namespace;
  const group = String(o.apiVersion ?? '').includes('/') ? String(o.apiVersion).split('/')[0] : '';
  const plural = o.kind === 'Endpoints' ? 'services/endpoints' : o.kind === 'Service' ? 'services/specs' : o.kind.toLowerCase().replace(/y$/, 'ie').replace(/s$/, 'se') + 's';
  const builtin = ['apps', 'batch', 'policy', 'autoscaling', 'storage.k8s.io', 'rbac.authorization.k8s.io', 'networking.k8s.io', 'coordination.k8s.io', 'discovery.k8s.io', 'scheduling.k8s.io', 'certificates.k8s.io', ''];
  const res = builtin.includes(group) ? plural : `${group}/${plural}`;
  return `/registry/${res}/${ns ? `${ns}/` : ''}${o.metadata?.name}`;
}

/** etcdutl logs with zap's console encoder: time, level, caller, message and the fields as JSON. */
const zap = (ms: number, caller: string, msg: string, fields: Obj) => `${iso(ms)}\tinfo\t${caller}\t${msg}\t${JSON.stringify(fields).replace(/":/g, '": ').replace(/,"/g, ', "')}\n`;

export const etcdutlCommand: ShellCommand = {
  name: 'etcdutl',
  summary: { ru: 'утилита etcd для файлов данных: состояние снимка, восстановление', en: 'the etcd utility for data files: snapshot status, restore' },
  help: 'NAME:\n\tetcdutl - An administrative command line tool for etcd3.\n\nUSAGE:\n\tetcdutl [flags]\n\nCOMMANDS:\n\tsnapshot restore\tRestores an etcd member snapshot to an etcd directory\n\tsnapshot status\t\tGets backend snapshot status of a given file\n\tversion\t\t\tPrints the version of etcdutl\n\nOPTIONS (snapshot restore):\n      --data-dir=""\t\t\t\tPath to the output data directory\n      --name="default"\t\t\t\tHuman-readable name for this member\n      --initial-cluster="default=http://localhost:2380"\tInitial cluster configuration for restore bootstrap\n      --initial-advertise-peer-urls="http://localhost:2380"\tList of this member\'s peer URLs to advertise to the rest of the cluster\n      --bump-revision=0\t\t\tHow much to increase the latest revision after restore\n      --mark-compacted[=false]\t\tMark the latest revision after restore as the point of scheduled compaction (required if --bump-revision > 0)\n  -w, --write-out="simple"\t\t\tset the output format (fields, json, protobuf, simple, table)\n',
  handlesHelp: true,
  run(ctx) {
    const args = ctx.argv.slice(1);
    const x = need(ctx);
    if (!x) return 1;
    const { c, d } = x;
    const m = ctx.machine as SimMachineApi;
    const words = positional(args, ['--data-dir', '-w', '--write-out', '--name', '--initial-cluster', '--initial-cluster-token', '--initial-advertise-peer-urls', '--bump-revision', '--wal-dir']);
    const out = flagOf(args, 'write-out') ?? (args.includes('-w') ? args[args.indexOf('-w') + 1] : undefined) ?? 'simple';
    if (!words.length || args.includes('--help') || args.includes('-h')) {
      ctx.out(this.help as string);
      return 0;
    }
    if (words[0] === 'version') {
      ctx.out(`etcdutl version: ${etcdVersion(d)}\nAPI version: 3.6\n`);
      return 0;
    }
    const file = words[2];
    const abs = file && (file.startsWith('/') ? file : `${ctx.cwd.replace(/\/$/, '')}/${file}`);
    const read = () => {
      try {
        return m.rootFs.readFile(abs!);
      } catch {
        return null;
      }
    };
    if (words[0] === 'snapshot' && (words[1] === 'status' || words[1] === 'restore')) {
      if (!file) {
        ctx.err(`Error: snapshot ${words[1]} requires exactly one argument\n`);
        return 1;
      }
      const text = read();
      if (text === null) {
        ctx.err(`Error: stat ${file}: no such file or directory\n`);
        return 1;
      }
      const snap = d.snaps[snapIdIn(text)];
      if (!snap) {
        ctx.err(`Error: invalid database\n`);
        return 1;
      }
      if (words[1] === 'status') {
        const row = [crc(snapIdIn(text)), String(snap.rv), String(totalKeys(snap.objects)), humanBytes(dbSize(snap.objects.length)), '3.6.0'];
        ctx.out(out === 'table' ? etcdTable(['HASH', 'REVISION', 'TOTAL KEYS', 'TOTAL SIZE', 'VERSION'], [row]) : `${row.join(', ')}\n`);
        return 0;
      }
      const dir = (flagOf(args, 'data-dir') ?? `${flagOf(args, 'name') ?? 'default'}.etcd`).replace(/\/+$/, '');
      const target = dir.startsWith('/') ? dir : `${ctx.cwd.replace(/\/$/, '')}/${dir}`;
      if (m.rootFs.exists(target)) {
        ctx.err(`Error: data-dir "${dir}" not empty or could not be read\n`);
        return 1;
      }
      const ids = restoreSnapshot(m, d, snap, target, { name: flagOf(args, 'name'), peer: flagOf(args, 'initial-advertise-peer-urls'), cluster: flagOf(args, 'initial-cluster') });
      const t = c.now;
      const where = { path: file, 'wal-dir': `${dir}/member/wal`, 'data-dir': dir, 'snap-dir': `${dir}/member/snap`, 'initial-memory-map-size': 10737418240 };
      ctx.out(
        zap(t, 'snapshot/v3_snapshot.go:305', 'restoring snapshot', where) +
          zap(t, 'schema/membership.go:138', 'Trimming membership information from the backend...', {}).replace('\t{}\n', '\n') +
          zap(t, 'membership/cluster.go:424', 'added member', { 'cluster-id': ids.cluster, 'local-member-id': '0', 'added-peer-id': ids.member, 'added-peer-peer-urls': [ids.peer], 'added-peer-is-learner': false }) +
          zap(t, 'snapshot/v3_snapshot.go:333', 'restored snapshot', where),
      );
      return 0;
    }
    ctx.err(`Error: unknown command "${words.join(' ')}" for "etcdutl"\nRun 'etcdutl --help' for usage.\n`);
    return 1;
  },
};

// ── openssl x509 ──

export const opensslCommand: ShellCommand = {
  name: 'openssl',
  summary: { ru: 'OpenSSL: прочитать сертификат (x509)', en: 'OpenSSL: read a certificate (x509)' },
  help: 'Usage: openssl x509 [options]\n -in infile         Certificate input\n -noout             No output of the certificate itself\n -subject           Print subject DN\n -issuer            Print issuer DN\n -dates             Print both notBefore and notAfter fields\n -startdate         Print the notBefore field\n -enddate           Print the notAfter field\n -serial            Print serial number value\n -ext val           Print the given extensions (subjectAltName)\n -checkend arg      Check whether cert expires in the next arg seconds\n -text              Print the certificate in text form\n',
  handlesHelp: true,
  run(ctx) {
    const args = ctx.argv.slice(1);
    if (args[0] !== 'x509') {
      ctx.err(`Invalid command '${args[0] ?? ''}'; type "help" for a list.\n`);
      return 1;
    }
    const m = ctx.machine as SimMachineApi;
    const d = nodeOps(m);
    const x = nodeCluster(m);
    const now = x?.c.now ?? Date.now();
    const inFile = args.includes('-in') ? args[args.indexOf('-in') + 1] : undefined;
    let text = ctx.stdin;
    if (inFile) {
      try {
        text = m.rootFs.readFile(inFile.startsWith('/') ? inFile : `${ctx.cwd.replace(/\/$/, '')}/${inFile}`);
      } catch {
        ctx.err(`Could not open file or uri for loading certificate from ${inFile}: No such file or directory\n`);
        return 1;
      }
    }
    const cert = d ? certBySerial(d, serialIn(text)) : undefined;
    if (!cert) {
      ctx.err('Could not find certificate from <stdin>\n40E7A9C1D27F0000:error:1608010C:STORE routines:ossl_store_handle_load_result:unsupported:../crypto/store/store_result.c:162:\nUnable to load certificate\n');
      return 1;
    }
    const issuerCn = cert.issuerCn ?? (cert.issuer === 'self' ? cert.cn : cert.issuer === 'ca' ? 'kubernetes' : cert.issuer);
    let code = 0;
    for (let i = 1; i < args.length; i++) {
      const a = args[i];
      if (a === '-subject') ctx.out(`subject=${subject(cert)}\n`);
      else if (a === '-issuer') ctx.out(`issuer=CN=${issuerCn}\n`);
      else if (a === '-dates') ctx.out(`notBefore=${opensslDate(cert.notBefore)}\nnotAfter=${opensslDate(cert.notAfter)}\n`);
      else if (a === '-startdate') ctx.out(`notBefore=${opensslDate(cert.notBefore)}\n`);
      else if (a === '-enddate') ctx.out(`notAfter=${opensslDate(cert.notAfter)}\n`);
      else if (a === '-serial') ctx.out(`serial=${cert.serial.toUpperCase()}\n`);
      else if (a === '-ext') {
        const want = (args[++i] ?? '').split(',');
        const san = cert.san ?? (cert.issuer === 'self' ? [`DNS:${cert.cn}`] : []);
        const eku = cert.issuer === 'self' ? '' : cert.name === 'apiserver' ? 'TLS Web Server Authentication' : cert.name === 'etcd-server' || cert.name === 'etcd-peer' ? 'TLS Web Server Authentication, TLS Web Client Authentication' : 'TLS Web Client Authentication';
        let shown = 0;
        if (want.includes('extendedKeyUsage') && eku) {
          ctx.out(`X509v3 Extended Key Usage: \n    ${eku}\n`);
          shown++;
        }
        if (want.includes('subjectAltName') && san.length) {
          ctx.out(`X509v3 Subject Alternative Name: \n    ${san.join(', ')}\n`);
          shown++;
        }
        if (!shown) ctx.out(`No extensions matched with -ext ${want.join(',')}\n`);
      } else if (a === '-checkend') {
        const secs = Number(args[++i]);
        const ends = cert.notAfter <= now + secs * 1000;
        ctx.out(ends ? 'Certificate will expire\n' : 'Certificate will not expire\n');
        code = ends ? 1 : 0;
      } else if (a === '-text') {
        ctx.out(`Certificate:\n    Data:\n        Version: 3 (0x2)\n        Serial Number: ${cert.serial.match(/../g)!.join(':')}\n        Signature Algorithm: sha256WithRSAEncryption\n        Issuer: CN=${issuerCn}\n        Validity\n            Not Before: ${opensslDate(cert.notBefore)}\n            Not After : ${opensslDate(cert.notAfter)}\n        Subject: ${subject(cert)}\n${cert.san?.length ? `        X509v3 extensions:\n            X509v3 Subject Alternative Name: \n                ${cert.san.join(', ')}\n` : ''}`);
      }
    }
    return code;
  },
};

// ── the trainer's panel on this node: one more verb ──

const PANEL = clusterCommand();
export const UPGRADE_NODE_HELP = `  cluster upgrade-node NODE VERSION    what an administrator does on the node
                                       itself: kubeadm upgrade node, the kubelet
                                       and kubectl packages of VERSION,
                                       systemctl restart kubelet, and a reboot
                                       for the updated system packages
`;

/** `cluster upgrade-node` stands for the work done on another node over ssh, which the course's terminal does not reach. */
function upgradeNode(ctx: CmdContext, c: Cluster, d: NodeOpsData, name?: string, version?: string): number {
  const n = name ? c.node(name) : undefined;
  if (!n || !version || !/^v\d+\.\d+\.\d+$/.test(version)) {
    ctx.err(`cluster: usage: cluster upgrade-node NODE VERSION (for example: cluster upgrade-node worker-1 ${LATEST[minor(d.version)]})\n`);
    return 2;
  }
  if (!LATEST[minor(version)] || cmpV(version, LATEST[minor(version)]) > 0) {
    ctx.err(`cluster: the package repository has no kubelet ${version}\n`);
    return 1;
  }
  if (cmpV(version, d.version) > 0) {
    ctx.err(`cluster: refused: kubelet ${version} on ${n.name} would be newer than kube-apiserver ${d.version}. The version skew policy does not allow a kubelet newer than the API server: upgrade the control plane first (kubeadm upgrade apply on cp-1).\n`);
    return 1;
  }
  const cur = n.kubeadmVersion ?? d.version;
  if (cmpV(version, cur) < 0) {
    ctx.err(`cluster: refused: ${n.name} runs kubelet ${cur}; kubeadm does not downgrade a node\n`);
    return 1;
  }
  const obj = c.get('Node', undefined, n.name);
  // Ordinary pods still on the node: not DaemonSet pods, not static pods.
  const owned = (p: Obj) => (p.metadata?.ownerReferences ?? []).some((r: Obj) => r.kind === 'DaemonSet' || r.kind === 'Node');
  const left = c.list('Pod').filter((p) => p.spec?.nodeName === n.name && !owned(p) && !p.metadata?.deletionTimestamp && !['Succeeded', 'Failed'].includes(p.status?.phase));
  ctx.out(`[${n.name}] kubeadm upgrade node\n[upgrade] The kubelet configuration for this node was successfully upgraded!\n[${n.name}] apt-get install -y kubelet='${version.slice(1)}-1.1' kubectl='${version.slice(1)}-1.1'\n[${n.name}] systemctl daemon-reload && systemctl restart kubelet\n[${n.name}] reboot (updated system packages)\n`);
  if (left.length && !obj?.spec?.unschedulable) ctx.out(`[${n.name}] the node was not cordoned or drained: ${left.length} pod(s) went down with it without a graceful stop: ${left.map((p) => `${p.metadata.namespace}/${p.metadata.name}`).join(', ')}\n`);
  else if (left.length) ctx.out(`[${n.name}] the node was cordoned but not drained: ${left.length} pod(s) went down with it: ${left.map((p) => `${p.metadata.namespace}/${p.metadata.name}`).join(', ')}\n`);
  if (left.length) (d.abrupt ??= []).push({ node: n.name, pods: left.map((p) => `${p.metadata.namespace}/${p.metadata.name}`) });
  // The reboot: the containers of the node are gone, the kubelet comes back with the new version.
  n.power = false;
  c.advance(20_000);
  upgradeKubelet(c, n.name, version);
  n.power = true;
  n.boot++;
  n.kubelet = true;
  c.renewLease(n);
  c.advance(15_000);
  ctx.out(`[${n.name}] the node is back: kubelet ${version}\n`);
  return 0;
}

export const REPLACE_NODE_HELP = `  cluster replace-node NODE VERSION   what an immutable-node controller does
                                       (Cluster API, a node pool): a new machine
                                       boots from the node image of VERSION and
                                       joins, then the old machine is deleted
`;

/** `cluster replace-node`: replace a worker with a new machine instead of upgrading it in place. */
function replaceNode(ctx: CmdContext, c: Cluster, d: NodeOpsData, name?: string, version?: string): number {
  const n = name ? c.node(name) : undefined;
  if (!n || !version || !/^v\d+\.\d+\.\d+$/.test(version)) {
    ctx.err(`cluster: usage: cluster replace-node NODE VERSION (for example: cluster replace-node worker-1 ${d.version})\n`);
    return 2;
  }
  if (n.role === 'control-plane') {
    ctx.err(`cluster: refused: ${n.name} is the only control-plane node; replacing it would take etcd with it\n`);
    return 1;
  }
  if (cmpV(version, d.version) > 0) {
    ctx.err(`cluster: refused: a node image of ${version} would run a kubelet newer than kube-apiserver ${d.version}\n`);
    return 1;
  }
  // The new machine's name: the next free worker-N (a node name is never reused).
  const taken = new Set([...c.nodes.map((x) => x.name), ...(d.gone ?? [])]);
  let i = 1;
  while (taken.has(`worker-${i}`)) i++;
  const fresh = `worker-${i}`;
  const image = { osImage: n.osImage, kernelVersion: n.kernelVersion, containerRuntimeVersion: n.containerRuntimeVersion };
  ctx.out(`[${fresh}] booting a new machine from the node image ${n.osImage ?? 'Ubuntu 24.04.3 LTS'} with kubelet ${version}\n`);
  c.addNode(fresh, { kubeadmVersion: version, ...image });
  c.advance(15_000);
  ctx.out(`[${fresh}] joined the cluster: node/${fresh} Ready\n`);
  const owned = (p: Obj) => (p.metadata?.ownerReferences ?? []).some((r: Obj) => r.kind === 'DaemonSet' || r.kind === 'Node');
  const left = c.list('Pod').filter((p) => p.spec?.nodeName === n.name && !owned(p) && !p.metadata?.deletionTimestamp && !['Succeeded', 'Failed'].includes(p.status?.phase));
  if (left.length) {
    ctx.out(`[${n.name}] the node was not drained: ${left.length} pod(s) went down with the machine without a graceful stop: ${left.map((p) => `${p.metadata.namespace}/${p.metadata.name}`).join(', ')}\n`);
    (d.abrupt ??= []).push({ node: n.name, pods: left.map((p) => `${p.metadata.namespace}/${p.metadata.name}`) });
  }
  c.removeNode(n.name);
  (d.gone ??= []).push(n.name);
  ctx.out(`[${n.name}] the machine is deleted; node/${n.name} deleted\n`);
  c.advance(15_000);
  return 0;
}

export const nodePanelCommand: ShellCommand = {
  ...PANEL,
  help: `${PANEL.help}${UPGRADE_NODE_HELP}${REPLACE_NODE_HELP}`,
  complete: (args) => [...(PANEL.complete?.(args) ?? []), ...(args.length <= 1 ? ['upgrade-node', 'replace-node'] : [])],
  run(ctx) {
    if (ctx.argv[1] !== 'upgrade-node' && ctx.argv[1] !== 'replace-node') {
      // The kubelet of cp-1 has noticed the files changed since the last command (moved manifests) before time moves on.
      nodeCluster(ctx.machine as SimMachineApi);
      const r = PANEL.run(ctx);
      if (ctx.argv.length === 1 || ctx.argv[1] === 'help' || ctx.argv[1] === '--help') ctx.out(UPGRADE_NODE_HELP + REPLACE_NODE_HELP);
      return r;
    }
    const x = need(ctx);
    if (!x) return 1;
    if (ctx.argv[1] === 'replace-node') return replaceNode(ctx, x.c, x.d, ctx.argv[2], ctx.argv[3]);
    return upgradeNode(ctx, x.c, x.d, ctx.argv[2], ctx.argv[3]);
  },
};

export const NODE_COMMANDS = [kubeadmCommand, etcdctlCommand, etcdutlCommand, opensslCommand, nodePanelCommand];
export { DAY };
