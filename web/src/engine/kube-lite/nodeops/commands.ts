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
  writeCert,
  type NodeOpsData,
} from './state';
import { apiserverManifest, kcmManifest, schedulerManifest } from './files';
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
const ETCD_OF: Record<number, string> = { 36: '3.6.6-0', 37: '3.6.6-0' };
const COREDNS_OF: Record<number, string> = { 36: 'v1.12.1', 37: 'v1.12.4' };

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
    if (rows.length) ctx.out(pad([['TOKEN', 'TTL', 'EXPIRES', 'USAGES', 'DESCRIPTION', 'EXTRA GROUPS'], ...rows]));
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
  ctx.out(pad([['CERTIFICATE', 'EXPIRES', 'RESIDUAL TIME', 'CERTIFICATE AUTHORITY', 'EXTERNALLY MANAGED'], ...rows]));
  ctx.out('\n');
  ctx.out(pad([['CERTIFICATE AUTHORITY', 'EXPIRES', 'RESIDUAL TIME', 'EXTERNALLY MANAGED'], ...AUTHORITIES.map((a) => [a.name, kubeadmDate(d.certs[a.name].notAfter), shortHuman(d.certs[a.name].notAfter - c.now), 'no'])]));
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
    ctx.out(names.length > 1 || ['apiserver', 'etcd-server', 'admin.conf'].includes(names[0]) ? `\nDone renewing certificates. You must restart the kube-apiserver, kube-controller-manager, kube-scheduler and etcd, so that they can use the new certificates.\n` : '');
    return 0;
  }
  ctx.err('Error: unknown command for "kubeadm certs"\nRun \'kubeadm certs --help\' for usage.\n');
  return 1;
}

function upgradePlan(ctx: CmdContext, c: Cluster, d: NodeOpsData): number {
  const cur = d.version;
  const next = LATEST[minor(d.kubeadm)];
  ctx.out(`[preflight] Running pre-flight checks.\n[upgrade/config] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...\n[upgrade/config] Use 'kubeadm init phase upload-config kubeadm --config your-config-file' to re-upload it.\n[upgrade] Running cluster health checks\n[upgrade] Fetching available versions to upgrade to\n[upgrade/versions] Cluster version: ${cur}\n[upgrade/versions] kubeadm version: ${d.kubeadm}\n[upgrade/versions] Target version: ${next}\n[upgrade/versions] Latest version in the v1.${minor(cur)} series: ${LATEST[minor(cur)]}\n\n`);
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
    ['kube-proxy', '', cur, next],
    ['CoreDNS', '', COREDNS_OF[minor(cur)] ?? 'v1.12.1', COREDNS_OF[minor(next)] ?? 'v1.12.4'],
    ['etcd', 'cp-1', etcdNow, ETCD_OF[minor(next)] ?? etcdNow],
  ];
  ctx.out(pad([['COMPONENT', 'NODE', 'CURRENT', 'TARGET'], ...rows]));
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
  if (cmpV(v, d.kubeadm) > 0) {
    ctx.out(pre);
    ctx.err(`[upgrade/version] FATAL: the --version argument is invalid due to these fatal errors:\n\n\t- Specified version to upgrade to "${v}" is higher than the kubeadm version "${d.kubeadm}". Upgrade kubeadm first using the tool you used to install kubeadm\n\nPlease fix the misalignments highlighted above and try upgrading again\nTo see the stack trace of this error execute with --v=5 or higher\n`);
    return 1;
  }
  if (minor(v) - minor(d.version) > 1) {
    ctx.out(pre);
    ctx.err(`[upgrade/version] FATAL: the --version argument is invalid due to these fatal errors:\n\n\t- Specified version to upgrade to "${v}" is too high; kubeadm can upgrade only 1 minor version at a time\n\nPlease fix the misalignments highlighted above and try upgrading again\nTo see the stack trace of this error execute with --v=5 or higher\n`);
    return 1;
  }
  const tooOld = c.nodes.filter((n) => minor(v) - minor(n.kubeadmVersion ?? d.version) > 3);
  if (tooOld.length) {
    ctx.out(pre);
    ctx.err(`[upgrade/version] FATAL: the --version argument is invalid due to these fatal errors:\n\n\t- There are kubelets in this cluster that are too old that have these versions [${tooOld.map((n) => n.kubeadmVersion).join(' ')}]\n\nPlease fix the misalignments highlighted above and try upgrading again\nTo see the stack trace of this error execute with --v=5 or higher\n`);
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
  const backup = `/etc/kubernetes/tmp/kubeadm-backup-manifests-${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}-${stamp.slice(9, 11)}-${stamp.slice(11, 13)}-${stamp.slice(13, 15)}`;
  fs.mkdir(backup, { parents: true });
  for (const [name, make] of [['kube-apiserver', apiserverManifest], ['kube-controller-manager', kcmManifest], ['kube-scheduler', schedulerManifest]] as const) {
    try {
      fs.writeFile(`${backup}/${name}.yaml`, fs.readFile(`${MANIFESTS}/${name}.yaml`));
    } catch {
      /* missing manifest */
    }
    fs.writeFile(`${MANIFESTS}/${name}.yaml`, make(v));
    fs.chmod(`${MANIFESTS}/${name}.yaml`, 0o600);
    ctx.out(`[upgrade/staticpods] Moving new manifest to "/etc/kubernetes/manifests/${name}.yaml" and backing up old manifest to "${backup}/${name}.yaml"\n[upgrade/staticpods] Waiting for the kubelet to restart the component\n[upgrade/staticpods] This can take up to 5m0s\n[apiclient] Found 1 Pods for label selector component=${name}\n[upgrade/staticpods] Component "${name}" upgraded successfully!\n`);
  }
  c.advance(3000);
  const ds = kubeProxyDs(v);
  c.apply(ds, { namespace: 'kube-system' });
  const cm = c.get('ConfigMap', 'kube-system', 'kubeadm-config');
  if (cm) c.put({ ...cm, data: { ...cm.data, ClusterConfiguration: clusterConfiguration(v) } });
  d.version = v;
  ctx.out(`[upgrade/control-plane] The control plane instance for this node was successfully upgraded!\n[upload-config] Storing the configuration used in ConfigMap "kubeadm-config" in the "kube-system" Namespace\n[kubelet] Creating a ConfigMap "kubelet-config" in namespace kube-system with the configuration for the kubelets in the cluster\n[upgrade/kubelet-config] The kubelet configuration for this node was successfully upgraded!\n[upgrade/bootstrap-token] Configuring bootstrap token and cluster-info RBAC rules\n[bootstrap-token] Configured RBAC rules to allow Node Bootstrap tokens to get nodes\n[bootstrap-token] Configured RBAC rules to allow Node Bootstrap tokens to post CSRs in order for nodes to get long term certificate credentials\n[bootstrap-token] Configured RBAC rules to allow the csrapprover controller automatically approve CSRs from a Node Bootstrap Token\n[bootstrap-token] Configured RBAC rules to allow certificate rotation for all node client certificates in the cluster\n[addons] Applied essential addon: CoreDNS\n[addons] Applied essential addon: kube-proxy\n\n[upgrade] SUCCESS! A control plane node of your cluster was upgraded to "${v}".\n\n[upgrade] Now please proceed with upgrading the rest of the nodes by following the right order.\n`);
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

const ETCD_PKI = '/etc/kubernetes/pki/etcd';
const etcdVersion = (d: NodeOpsData) => d.etcd.replace(/-0$/, '');

/** etcd's table (olekukonko/tablewriter as etcdctl configures it): centred headers, right-aligned cells. */
function etcdTable(head: string[], rows: string[][]): string {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const line = '+' + w.map((n) => '-'.repeat(n + 2)).join('+') + '+';
  const centre = (s: string, n: number) => {
    const left = Math.floor((n - s.length) / 2);
    return ' '.repeat(left) + s + ' '.repeat(n - s.length - left);
  };
  const out = [line, '|' + head.map((h, i) => ` ${centre(h, w[i])} `).join('|') + '|', line, ...rows.map((r) => '|' + r.map((x, i) => ` ${x.padStart(w[i])} `).join('|') + '|'), line];
  return out.join('\n') + '\n';
}

const humanBytes = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} kB`);
const dbSize = (objects: number) => 2_400_000 + objects * 9_000;
const totalKeys = (objects: Obj[]) => objects.length + 9;
const crc = (s: string) => hex(sha256(s)).slice(0, 8);

function etcdAuth(ctx: CmdContext, args: string[]): string | null {
  const eps = flagOf(args, 'endpoints') ?? '127.0.0.1:2379';
  const tls = /^https:/.test(eps) || eps.startsWith('127.0.0.1') || eps.startsWith(CP_IP);
  const cacert = flagOf(args, 'cacert');
  const cert = flagOf(args, 'cert');
  const key = flagOf(args, 'key');
  const fs = (ctx.machine as SimMachineApi).rootFs;
  const exists = (p?: string) => !!p && fs.exists(p);
  for (const p of [cacert, cert, key]) if (p && !exists(p)) return `Error: open ${p}: no such file or directory`;
  const ok = tls && cacert === `${ETCD_PKI}/ca.crt` && exists(cert) && exists(key) && /\/etc\/kubernetes\/pki\/(etcd\/(server|peer|healthcheck-client)|apiserver-etcd-client)\.crt$/.test(cert!) && key === cert!.replace(/\.crt$/, '.key');
  if (!ok || !/^https:\/\//.test(eps.split(',')[0])) return 'Error: context deadline exceeded';
  return null;
}

const DEADLINE = (eps: string) => `{"level":"warn","ts":"2026-12-03T10:00:05.000000Z","logger":"etcd-client","caller":"v3@v3.6.6/retry_interceptor.go:65","msg":"retrying of unary invoker failed","target":"etcd-endpoints://0xc000358000/${eps}","method":"/etcdserverpb.Maintenance/Status","attempt":0,"error":"rpc error: code = DeadlineExceeded desc = latest balancer error: last connection error: connection error: desc = \\"error reading server preface: EOF\\""}\n`;

export const etcdctlCommand: ShellCommand = {
  name: 'etcdctl',
  summary: { ru: 'клиент etcd: участники, состояние, снимок', en: 'the etcd client: members, status, snapshot' },
  help: 'NAME:\n\tetcdctl - A simple command line client for etcd3.\n\nUSAGE:\n\tetcdctl [flags]\n\nCOMMANDS:\n\tendpoint health\t\tChecks the healthiness of endpoints specified in `--endpoints` flag\n\tendpoint status\t\tPrints out the status of endpoints specified in `--endpoints` flag\n\tget\t\t\tGets the key or a range of keys\n\tmember list\t\tLists all members in the cluster\n\tsnapshot save\t\tStores an etcd node backend snapshot to a given file\n\tversion\t\t\tPrints the version of etcdctl\n\nOPTIONS:\n      --cacert=""\t\t\tverify certificates of TLS-enabled secure servers using this CA bundle\n      --cert=""\t\t\t\tidentify secure client using this TLS certificate file\n      --endpoints=[127.0.0.1:2379]\tgRPC endpoints\n      --key=""\t\t\t\tidentify secure client using this TLS key file\n  -w, --write-out="simple"\t\tset the output format (fields, json, protobuf, simple, table)\n',
  handlesHelp: true,
  run(ctx) {
    const args = ctx.argv.slice(1);
    const x = need(ctx);
    if (!x) return 1;
    const { c, d } = x;
    const words = positional(args, ['--endpoints', '--cacert', '--cert', '--key', '-w', '--write-out', '--command-timeout', '--dial-timeout']);
    const out = flagOf(args, 'write-out') ?? (args.includes('-w') ? args[args.indexOf('-w') + 1] : undefined) ?? 'simple';
    if (!words.length || args.includes('--help') || args.includes('-h')) {
      ctx.out(this.help as string);
      return 0;
    }
    if (words[0] === 'version') {
      ctx.out(`etcdctl version: ${etcdVersion(d)}\nAPI version: 3.6\n`);
      return 0;
    }
    if (words[0] === 'snapshot' && words[1] !== 'save') {
      ctx.err(`Error: unknown command "${words[1] ?? ''}" for "etcdctl snapshot"\n\nDid you mean this?\n\tsave\n\nRun 'etcdctl snapshot --help' for usage.\n`);
      return 1;
    }
    const eps = flagOf(args, 'endpoints') ?? '127.0.0.1:2379';
    const auth = etcdAuth(ctx, args);
    if (auth) {
      if (auth.includes('deadline')) ctx.err(DEADLINE(eps.replace(/^https?:\/\//, '')));
      ctx.err(`${auth}\n`);
      return 1;
    }
    if (!c.components.etcd) {
      ctx.err(DEADLINE(eps.replace(/^https?:\/\//, '')) + 'Error: context deadline exceeded\n');
      return 1;
    }
    const peer = `https://${CP_IP}:2380`;
    const client = `https://${CP_IP}:2379`;
    const objects = c.all();
    if (words[0] === 'member' && words[1] === 'list') {
      const row = [d.member, 'started', 'cp-1', peer, client, 'false'];
      ctx.out(out === 'table' ? etcdTable(['ID', 'STATUS', 'NAME', 'PEER ADDRS', 'CLIENT ADDRS', 'IS LEARNER'], [row]) : `${row.join(', ')}\n`);
      return 0;
    }
    if (words[0] === 'endpoint' && words[1] === 'status') {
      const size = humanBytes(dbSize(objects.length));
      const row = [eps.split(',')[0], d.member, etcdVersion(d), '3.6.0', size, humanBytes(dbSize(objects.length) * 0.6), 'true', 'false', '2', String(c.rv + 12), String(c.rv + 12), ''];
      ctx.out(out === 'table' ? etcdTable(['ENDPOINT', 'ID', 'VERSION', 'STORAGE VERSION', 'DB SIZE', 'IN USE', 'IS LEADER', 'IS LEARNER', 'RAFT TERM', 'RAFT INDEX', 'RAFT APPLIED INDEX', 'ERRORS'], [row]) : `${row.slice(0, 11).join(', ')}, \n`);
      return 0;
    }
    if (words[0] === 'endpoint' && words[1] === 'health') {
      ctx.out(`${eps.split(',')[0]} is healthy: successfully committed proposal: took = 9.581386ms\n`);
      return 0;
    }
    if (words[0] === 'get') {
      const prefix = words[1] ?? '';
      const keys = objects.map((o) => etcdKey(o)).filter((k) => (args.includes('--prefix') ? k.startsWith(prefix) : k === prefix)).sort();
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
      const dir = file.startsWith('/') ? file.slice(0, file.lastIndexOf('/')) || '/' : '.';
      const abs = file.startsWith('/') ? file : `${ctx.cwd.replace(/\/$/, '')}/${file}`;
      if (file.startsWith('/') && !fs.exists(dir)) {
        ctx.err(`Error: could not open ${file}.part (open ${file}.part: no such file or directory)\n`);
        return 1;
      }
      const st = saveSnapshot(ctx.machine as SimMachineApi, c, d, abs);
      const t = iso(c.now).replace('Z', '.000000Z');
      ctx.out(`{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:83","msg":"created temporary db file","path":"${file}.part"}\n{"level":"info","ts":"${t}","logger":"client","caller":"v3@v3.6.6/maintenance.go:236","msg":"opened snapshot stream; downloading"}\n{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:96","msg":"fetching snapshot","endpoint":"${eps.split(',')[0]}"}\n{"level":"info","ts":"${t}","logger":"client","caller":"v3@v3.6.6/maintenance.go:302","msg":"completed snapshot read; closing"}\n{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:111","msg":"fetched snapshot","endpoint":"${eps.split(',')[0]}","size":"${humanBytes(dbSize(st.objects.length))}","took":"now"}\n{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:120","msg":"saved","path":"${file}"}\nSnapshot saved at ${file}\nServer version ${etcdVersion(d)}\n`);
      return 0;
    }
    ctx.err(`Error: unknown command "${words.join(' ')}" for "etcdctl"\nRun 'etcdctl --help' for usage.\n`);
    return 1;
  },
};

function etcdKey(o: Obj): string {
  const ns = o.metadata?.namespace;
  const group = String(o.apiVersion ?? '').includes('/') ? String(o.apiVersion).split('/')[0] : '';
  const plural = o.kind === 'Endpoints' ? 'services/endpoints' : o.kind === 'Service' ? 'services/specs' : o.kind === 'Ingress' ? 'ingress' : o.kind.toLowerCase().replace(/y$/, 'ie') + 's';
  const res = ['apps', 'batch', 'policy', 'autoscaling', 'storage.k8s.io', 'rbac.authorization.k8s.io', 'networking.k8s.io', 'coordination.k8s.io', 'discovery.k8s.io', 'scheduling.k8s.io', 'certificates.k8s.io', ''].includes(group) ? plural : `${group}/${plural}`;
  const named = o.kind === 'Role' || o.kind === 'RoleBinding' || o.kind === 'ClusterRole' || o.kind === 'ClusterRoleBinding' ? plural : res;
  return `/registry/${named}/${ns ? `${ns}/` : ''}${o.metadata?.name}`;
}

export const etcdutlCommand: ShellCommand = {
  name: 'etcdutl',
  summary: { ru: 'утилита etcd для файлов данных: состояние снимка, восстановление', en: 'the etcd utility for data files: snapshot status, restore' },
  help: 'NAME:\n\tetcdutl - An administrative command line tool for etcd3.\n\nUSAGE:\n\tetcdutl [flags]\n\nCOMMANDS:\n\tsnapshot restore\tRestores an etcd member snapshot to an etcd directory\n\tsnapshot status\t\tGets backend snapshot status of a given file\n\tversion\t\t\tPrints the version of etcdutl\n\nOPTIONS:\n      --data-dir=""\t\tPath to the output data directory (restore)\n  -w, --write-out="simple"\tset the output format (fields, json, protobuf, simple, table)\n',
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
      const dir = flagOf(args, 'data-dir') ?? `${(flagOf(args, 'name') ?? 'default')}.etcd`;
      const target = dir.startsWith('/') ? dir.replace(/\/+$/, '') : `${ctx.cwd.replace(/\/$/, '')}/${dir}`;
      if (m.rootFs.exists(target)) {
        ctx.err(`Error: data-dir "${dir}" not empty or could not be read\n`);
        return 1;
      }
      const ids = restoreSnapshot(m, d, snap, target);
      const t = iso(c.now).replace('Z', '.000000Z');
      ctx.out(`{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:299","msg":"restoring snapshot","path":"${file}","wal-dir":"${dir}/member/wal","data-dir":"${dir}","snap-dir":"${dir}/member/snap","initial-memory-map-size":10737418240}\n{"level":"info","ts":"${t}","caller":"membership/store.go:138","msg":"Trimming membership information from the backend..."}\n{"level":"info","ts":"${t}","caller":"membership/cluster.go:424","msg":"added member","cluster-id":"${ids.cluster}","local-member-id":"0","added-peer-id":"${ids.member}","added-peer-peer-urls":["http://localhost:2380"],"added-peer-is-learner":false}\n{"level":"info","ts":"${t}","caller":"snapshot/v3_snapshot.go:327","msg":"restored snapshot","path":"${file}","wal-dir":"${dir}/member/wal","data-dir":"${dir}","snap-dir":"${dir}/member/snap","initial-memory-map-size":10737418240}\n`);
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
    const issuerCn = cert.issuer === 'self' ? cert.cn : cert.issuer === 'ca' ? 'kubernetes' : cert.issuer;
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
        i++;
        if (cert.san?.length) ctx.out(`X509v3 Subject Alternative Name: \n    ${cert.san.join(', ')}\n`);
        else ctx.out('No extensions matched with -ext subjectAltName\n');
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

export const nodePanelCommand: ShellCommand = {
  ...PANEL,
  help: `${PANEL.help}${UPGRADE_NODE_HELP}`,
  complete: (args) => [...(PANEL.complete?.(args) ?? []), ...(args.length <= 1 ? ['upgrade-node'] : [])],
  run(ctx) {
    if (ctx.argv[1] !== 'upgrade-node') {
      const r = PANEL.run(ctx);
      if (ctx.argv.length === 1 || ctx.argv[1] === 'help' || ctx.argv[1] === '--help') ctx.out(UPGRADE_NODE_HELP);
      return r;
    }
    const x = need(ctx);
    if (!x) return 1;
    return upgradeNode(ctx, x.c, x.d, ctx.argv[2], ctx.argv[3]);
  },
};

export const NODE_COMMANDS = [kubeadmCommand, etcdctlCommand, etcdutlCommand, opensslCommand, nodePanelCommand];
export { DAY };
